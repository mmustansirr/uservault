const { Router } = require('express');
const { z } = require('zod');
const { supabaseAdmin } = require('../lib/supabase');
const requireAuth = require('../middleware/requireAuth');

const router = Router();

const userSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(50, 'Name cannot exceed 50 characters'),
  email: z.string().email('Must be a valid email'),
  role: z.enum(['admin', 'editor', 'viewer']),
  status: z.enum(['active', 'invited', 'suspended']),
});

router.get('/', requireAuth, async (req, res) => {
  try {
    const { search } = req.query;
    let query = supabaseAdmin.from('users').select('*');
    if (search) {
      const s = search.trim();
      query = query.or(`name.ilike.%${s}%,email.ilike.%${s}%,role.ilike.%${s}%`);
    }
    query = query.order('created_at', { ascending: false });
    const { data, error } = await query;
    if (error) return res.status(500).json({ error: error.message });
    return res.json({ users: data });
  } catch {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/', requireAuth, async (req, res) => {
  const parsed = userSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: 'Validation failed',
      details: parsed.error.flatten().fieldErrors,
    });
  }
  try {
    const { data, error } = await supabaseAdmin
      .from('users')
      .insert([parsed.data])
      .select('*')
      .single();
    if (error) {
      if (error.code === '23505') {
        return res.status(409).json({ error: 'A user with this email already exists.' });
      }
      return res.status(500).json({ error: error.message });
    }
    return res.status(201).json({ user: data });
  } catch {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/:id', requireAuth, async (req, res) => {
  const parsed = userSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: 'Validation failed',
      details: parsed.error.flatten().fieldErrors,
    });
  }
  try {
    const { data, error } = await supabaseAdmin
      .from('users')
      .update(parsed.data)
      .eq('id', req.params.id)
      .select('*')
      .single();
    if (error) {
      if (error.code === '23505') {
        return res.status(409).json({ error: 'A user with this email already exists.' });
      }
      if (error.code === 'PGRST116') {
        return res.status(404).json({ error: 'User not found' });
      }
      return res.status(500).json({ error: error.message });
    }
    return res.status(200).json({ user: data });
  } catch {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('users')
      .delete()
      .eq('id', req.params.id)
      .select('id');
    if (error) return res.status(500).json({ error: error.message });
    if (!data || data.length === 0) return res.status(404).json({ error: 'User not found' });
    return res.status(200).json({ ok: true });
  } catch {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
