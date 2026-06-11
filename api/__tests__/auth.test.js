import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { createRequire } from 'module';

// createRequire lets us reach into the CJS module cache — the same instance
// the routes already hold — so vi.spyOn mutations are visible to them.
const require = createRequire(import.meta.url);
const supabase = require('../lib/supabase.js');

let app;
beforeAll(async () => {
  const mod = await import('../index.js');
  app = mod.default ?? mod;
});

let signInSpy;
let getUserSpy;

beforeEach(() => {
  signInSpy = vi.spyOn(supabase.supabasePublic.auth, 'signInWithPassword');
  getUserSpy = vi.spyOn(supabase.supabasePublic.auth, 'getUser');
});

afterEach(() => {
  vi.restoreAllMocks();
});

const FAKE_TOKEN = 'eyJhbGciOiJIUzI1NiJ9.fake.token';
const FAKE_USER = { id: 'user-uuid-1', email: 'alice@example.com' };
const FAKE_SESSION = { access_token: FAKE_TOKEN };

// ── POST /api/auth/login ───────────────────────────────────────────────────────
describe('POST /api/auth/login', () => {
  it('returns 400 when body is invalid (missing password)', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'not-an-email' });

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ error: 'Validation failed' });
    expect(res.body.details).toBeDefined();
  });

  it('returns 400 when email is not a valid email', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'bademail', password: 'secret' });

    expect(res.status).toBe(400);
    expect(res.body.details.email).toBeDefined();
  });

  it('returns 401 when Supabase returns an error', async () => {
    signInSpy.mockResolvedValue({
      data: {},
      error: { message: 'Invalid login credentials' },
    });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'alice@example.com', password: 'wrong' });

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: 'Invalid email or password' });
  });

  it('returns 200 with token and user on success', async () => {
    signInSpy.mockResolvedValue({
      data: { session: FAKE_SESSION, user: FAKE_USER },
      error: null,
    });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: FAKE_USER.email, password: 'correct' });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      token: FAKE_TOKEN,
      user: { id: FAKE_USER.id, email: FAKE_USER.email },
    });
  });
});

// ── POST /api/auth/logout ─────────────────────────────────────────────────────
describe('POST /api/auth/logout', () => {
  it('always returns 200 { ok: true }', async () => {
    const res = await request(app).post('/api/auth/logout');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
  });
});

// ── requireAuth middleware (via GET /api/auth/me) ─────────────────────────────
describe('requireAuth middleware', () => {
  it('returns 401 when Authorization header is missing', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: 'Not authenticated' });
  });

  it('returns 401 when header is not Bearer format', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Basic dXNlcjpwYXNz');
    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: 'Not authenticated' });
  });

  it('returns 401 when token is invalid or expired', async () => {
    getUserSpy.mockResolvedValue({
      data: { user: null },
      error: { message: 'Invalid JWT' },
    });

    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer bad.token.here');

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: 'Session expired or invalid' });
  });

  it('returns 200 with user when token is valid', async () => {
    getUserSpy.mockResolvedValue({ data: { user: FAKE_USER }, error: null });

    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${FAKE_TOKEN}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      user: { id: FAKE_USER.id, email: FAKE_USER.email },
    });
  });
});
