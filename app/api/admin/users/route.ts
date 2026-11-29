import { NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { getAdminUser } from "@/lib/admin"
import { formatLoginCode, generateLoginCode, hashLoginCode } from "@/lib/login-code"

export const dynamic = "force-dynamic"

// Admin only: create a person who has no email. They get a private account and
// one login code, shown once in the response so the admin can send it to them.
export async function POST(request: Request) {
  if (!(await getAdminUser())) {
    return NextResponse.json({ error: "Admins only" }, { status: 403 })
  }

  const body = await request.json().catch(() => ({}))
  const displayName = String(body?.displayName ?? "").trim()
  if (!displayName || displayName.length > 60) {
    return NextResponse.json({ error: "Enter a name (up to 60 characters)." }, { status: 400 })
  }

  const code = generateLoginCode()
  const admin = createAdminClient()

  // Supabase accounts need an email-shaped identifier. This one is a
  // placeholder that is never emailed; the person signs in with the code.
  const email = `${crypto.randomUUID()}@users.nottb.invalid`
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: code,
    email_confirm: true,
    user_metadata: { display_name: displayName, created_by_admin: true },
  })
  if (error || !data.user) {
    return NextResponse.json({ error: error?.message ?? "Could not create the user." }, { status: 500 })
  }
  const userId = data.user.id

  // A profile row is created by a trigger on signup. Name them, and mark them
  // paid so the free-trial paywall never locks out someone the admin added.
  const { error: profileError } = await admin
    .from("profiles")
    .upsert({ user_id: userId, display_name: displayName, paid: true }, { onConflict: "user_id" })
  const { error: codeError } = await admin
    .from("login_codes")
    .insert({ user_id: userId, code_hash: hashLoginCode(code) })

  if (profileError || codeError) {
    await admin.auth.admin.deleteUser(userId) // don't leave a half-made account
    return NextResponse.json({ error: "Could not finish creating the user. Nothing was saved." }, { status: 500 })
  }

  return NextResponse.json({ id: userId, displayName, code: formatLoginCode(code) }, { status: 201 })
}
