import { createClient as createSupabaseClient } from "@supabase/supabase-js"

// This client bypasses Row Level Security entirely. Only use it in trusted
// server-only code, and never to read or write anyone's visits. The only
// places it is used:
//   - app/api/webhooks/stripe: after Stripe's signature is verified
//   - app/api/login-code: to find which account a login-code hash belongs to
//   - app/api/admin/users, app/admin: after an is_admin check, to create people
//     and issue login codes (names and codes only)
// Everything a signed-in person does with their own data goes through the
// per-request client in lib/supabase/server.ts, so the database enforces privacy.
export function createAdminClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } }
  )
}
