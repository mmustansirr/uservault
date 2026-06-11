// Load .env BEFORE anything that reads process.env (the auth router transitively
// requires ./lib/supabase, which reads SUPABASE_* at module-load time).
// Resolve the path relative to this file, not process.cwd(), so it works no
// matter which directory the process is started from.
require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });

console.log('env loaded:', {
  SUPABASE_URL: !!process.env.SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY: !!process.env.SUPABASE_PUBLISHABLE_KEY,
  SUPABASE_SECRET_KEY: !!process.env.SUPABASE_SECRET_KEY,
});

const express = require('express');
const cors = require('cors');
const authRouter = require('./routes/auth');
const usersRouter = require('./routes/users');

const app = express();

// CORS configuration: allow localhost:5173 (dev) and production URL from env
const allowedOrigins = ['http://localhost:5173'];
if (process.env.ALLOWED_ORIGIN) {
  allowedOrigins.push(process.env.ALLOWED_ORIGIN);
}
const corsOptions = {
  origin: process.env.ALLOWED_ORIGIN ? allowedOrigins : true,
  allowedHeaders: ['Content-Type', 'Authorization'],
};
app.use(cors(corsOptions));
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.use('/api/auth', authRouter);
app.use('/api/users', usersRouter);

// Global error handler — never leaks stack traces
app.use((err, _req, res) => {
  const status = err.status || err.statusCode || 500;
  res.status(status).json({ error: err.message || 'Internal server error' });
});

// Local dev server — skip in test and production environments
if (process.env.NODE_ENV === 'development') {
  const PORT = process.env.PORT || 3001;
  app.listen(PORT, () => {
    console.log(`API server running on http://localhost:${PORT}`);
  });
}

module.exports = app;
