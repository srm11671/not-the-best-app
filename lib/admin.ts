import { createClient } from "@/lib/supabase/server"

// Returns the signed-in user only if their own profile row says is_admin.
// is_admin cannot be edited by users (profiles has no insert/update policy),
// so this can't be talked into returning true.
export async function getAdminUser() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null
  const { data: profile } = await supabase
    .from("profiles")
    .select("is_admin")
    .eq("user_id", user.id)
    .maybeSingle()
  return profile?.is_admin ? user : null
}
