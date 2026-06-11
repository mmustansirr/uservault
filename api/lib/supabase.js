const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const publishableKey = process.env.SUPABASE_PUBLISHABLE_KEY;
const secretKey = process.env.SUPABASE_SECRET_KEY;

// Fail fast with a clear message naming exactly which var is missing, instead of
// Supabase's cryptic "supabaseUrl is required."
const missing = Object.entries({
  SUPABASE_URL: supabaseUrl,
  SUPABASE_PUBLISHABLE_KEY: publishableKey,
  SUPABASE_SECRET_KEY: secretKey,
})
  .filter(([, value]) => !value)
  .map(([key]) => key);

if (missing.length > 0) {
  throw new Error(
    `Missing required environment variable(s): ${missing.join(', ')}. ` +
      'Check that .env exists at the project root and that dotenv is loaded before this module.'
  );
}

// Public client — for verifying user JWTs passed in from the frontend
const supabasePublic = createClient(supabaseUrl, publishableKey);

// Admin client — service-role key, for privileged table operations
const supabaseAdmin = createClient(supabaseUrl, secretKey);

module.exports = { supabasePublic, supabaseAdmin };
