// Set fake env vars before any module loads, so supabase client initialises
// without throwing "supabaseUrl is required"
process.env.SUPABASE_URL = 'https://test.supabase.co';
process.env.SUPABASE_PUBLISHABLE_KEY = 'test-anon-key';
process.env.SUPABASE_SECRET_KEY = 'test-service-role-key';
process.env.NODE_ENV = 'test';
