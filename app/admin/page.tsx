import { notFound } from "next/navigation"
import { Masthead } from "@/components/masthead"
import { AdminUsers } from "@/components/admin-users"
import { createAdminClient } from "@/lib/supabase/admin"
import { getAdminUser } from "@/lib/admin"

export const dynamic = "force-dynamic"
export const revalidate = 0
export const fetchCache = "force-no-store"

export default async function AdminPage() {
  // Not an admin (or not signed in): act as if the page doesn't exist.
  if (!(await getAdminUser())) notFound()

  // Admin-only listing of names. The service-role client is used only after the
  // admin check above, and only to read names, never anyone's visits.
  const admin = createAdminClient()
  const { data } = await admin
    .from("profiles")
    .select("user_id, display_name, is_admin, created_at")
    .order("created_at", { ascending: true })

  const users = (data ?? []).map((p) => ({
    id: p.user_id as string,
    name: (p.display_name as string | null) ?? "User",
    isAdmin: !!p.is_admin,
    createdAt: p.created_at as string,
  }))

  return (
    <div className="mx-auto max-w-4xl px-6 py-10">
      <Masthead />
      <h2 className="font-display text-2xl font-semibold mb-6">Admin: people and login codes</h2>
      <AdminUsers users={users} />
    </div>
  )
}
