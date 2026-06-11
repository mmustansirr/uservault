const { Router } = require('express');
const { z } = require('zod');
const { supabasePublic } = require('../lib/supabase');
const requireAuth = require('../middleware/requireAuth');

const router = Router();

const loginSchema = z.object({
  email: z.string().email({ message: 'Must be a valid email' }),
  password: z.string().min(1, { message: 'Password is required' }),
});

router.post('/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      error: 'Validation failed',
      details: parsed.error.flatten().fieldErrors,
    });
  }

  const { email, password } = parsed.data;

  try {
    const { data, error } = await supabasePublic.auth.signInWithPassword({ email, password });

    if (error || !data.session) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    return res.status(200).json({
      token: data.session.access_token,
      user: { id: data.user.id, email: data.user.email },
    });
  } catch {
    return res.status(401).json({ error: 'Invalid email or password' });
  }
});

router.post('/logout', (_req, res) => {
  return res.status(200).json({ ok: true });
});

router.get('/me', requireAuth, (req, res) => {
  return res.status(200).json({ user: req.user });
});

module.exports = router;
