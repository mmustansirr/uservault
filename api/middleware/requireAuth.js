const { supabasePublic } = require('../lib/supabase');

async function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Not authenticated' });
  }

  const token = authHeader.slice(7);

  try {
    const { data, error } = await supabasePublic.auth.getUser(token);

    if (error || !data.user) {
      return res.status(401).json({ error: 'Session expired or invalid' });
    }

    req.user = { id: data.user.id, email: data.user.email };
    next();
  } catch {
    return res.status(401).json({ error: 'Session expired or invalid' });
  }
}

module.exports = requireAuth;
