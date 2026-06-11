import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const supabase = require('../lib/supabase.js');

let app;
beforeAll(async () => {
  const mod = await import('../index.js');
  app = mod.default ?? mod;
});

const FAKE_TOKEN = 'eyJhbGciOiJIUzI1NiJ9.fake.token';
const FAKE_USER = { id: 'user-uuid-1', email: 'alice@example.com' };
const AUTH = { Authorization: `Bearer ${FAKE_TOKEN}` };

const SAMPLE_USERS = [
  {
    id: 'a1', name: 'Alice', email: 'alice@example.com',
    role: 'admin', status: 'active',
    created_at: '2024-01-01T00:00:00Z', updated_at: '2024-01-01T00:00:00Z',
  },
  {
    id: 'b2', name: 'Bob', email: 'bob@example.com',
    role: 'viewer', status: 'active',
    created_at: '2024-01-02T00:00:00Z', updated_at: '2024-01-02T00:00:00Z',
  },
];

const VALID_BODY = { name: 'Charlie', email: 'charlie@example.com', role: 'editor', status: 'active' };

// Returns a thenable fluent mock — all chain methods return `this`, then() resolves with `result`.
function makeBuilder(result) {
  const builder = {
    select: vi.fn().mockReturnThis(),
    or: vi.fn().mockReturnThis(),
    order: vi.fn().mockReturnThis(),
    insert: vi.fn().mockReturnThis(),
    update: vi.fn().mockReturnThis(),
    delete: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    single: vi.fn().mockReturnThis(),
    then(resolve, reject) {
      return Promise.resolve(result).then(resolve, reject);
    },
  };
  return builder;
}

let fromSpy;

beforeEach(() => {
  vi.spyOn(supabase.supabasePublic.auth, 'getUser').mockResolvedValue({
    data: { user: FAKE_USER },
    error: null,
  });
  fromSpy = vi.spyOn(supabase.supabaseAdmin, 'from');
});

afterEach(() => {
  vi.restoreAllMocks();
});

// ── GET /api/users ────────────────────────────────────────────────────────────

describe('GET /api/users', () => {
  it('returns { users } ordered by created_at desc', async () => {
    fromSpy.mockReturnValue(makeBuilder({ data: SAMPLE_USERS, error: null }));
    const res = await request(app).get('/api/users').set(AUTH);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ users: SAMPLE_USERS });
  });

  it('passes ?search to .or() with ilike filter', async () => {
    const builder = makeBuilder({ data: [SAMPLE_USERS[0]], error: null });
    fromSpy.mockReturnValue(builder);
    const res = await request(app).get('/api/users?search=alice').set(AUTH);
    expect(res.status).toBe(200);
    expect(builder.or).toHaveBeenCalledWith(
      'name.ilike.%alice%,email.ilike.%alice%,role.ilike.%alice%'
    );
  });
});

// ── POST /api/users ───────────────────────────────────────────────────────────

describe('POST /api/users', () => {
  it('creates a user and returns 201 { user }', async () => {
    const created = { ...VALID_BODY, id: 'c3', created_at: '2024-01-03T00:00:00Z', updated_at: '2024-01-03T00:00:00Z' };
    fromSpy.mockReturnValue(makeBuilder({ data: created, error: null }));
    const res = await request(app).post('/api/users').set(AUTH).send(VALID_BODY);
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ user: created });
  });

  it('returns 409 on duplicate email (Postgres code 23505)', async () => {
    fromSpy.mockReturnValue(makeBuilder({ data: null, error: { code: '23505', message: 'duplicate key' } }));
    const res = await request(app).post('/api/users').set(AUTH).send(VALID_BODY);
    expect(res.status).toBe(409);
    expect(res.body).toEqual({ error: 'A user with this email already exists.' });
  });

  it('returns 400 on invalid body', async () => {
    const res = await request(app).post('/api/users').set(AUTH).send({ email: 'bad' });
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ error: 'Validation failed', details: expect.any(Object) });
  });
});

// ── PUT /api/users/:id ────────────────────────────────────────────────────────

describe('PUT /api/users/:id', () => {
  it('updates and returns 200 { user }', async () => {
    const updated = { ...VALID_BODY, id: 'a1', created_at: '2024-01-01T00:00:00Z', updated_at: '2024-01-04T00:00:00Z' };
    fromSpy.mockReturnValue(makeBuilder({ data: updated, error: null }));
    const res = await request(app).put('/api/users/a1').set(AUTH).send(VALID_BODY);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ user: updated });
  });

  it('returns 404 when id does not exist', async () => {
    fromSpy.mockReturnValue(makeBuilder({ data: null, error: { code: 'PGRST116', message: 'Row not found' } }));
    const res = await request(app).put('/api/users/missing').set(AUTH).send(VALID_BODY);
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'User not found' });
  });
});

// ── DELETE /api/users/:id ─────────────────────────────────────────────────────

describe('DELETE /api/users/:id', () => {
  it('deletes and returns 200 { ok: true }', async () => {
    fromSpy.mockReturnValue(makeBuilder({ data: [{ id: 'a1' }], error: null }));
    const res = await request(app).delete('/api/users/a1').set(AUTH);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
  });

  it('returns 404 when id does not exist', async () => {
    fromSpy.mockReturnValue(makeBuilder({ data: [], error: null }));
    const res = await request(app).delete('/api/users/missing').set(AUTH);
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'User not found' });
  });
});

// ── unauthenticated ───────────────────────────────────────────────────────────

describe('unauthenticated', () => {
  it('returns 401 on GET /api/users without a token', async () => {
    const res = await request(app).get('/api/users');
    expect(res.status).toBe(401);
    expect(res.body).toMatchObject({ error: expect.any(String) });
  });
});
