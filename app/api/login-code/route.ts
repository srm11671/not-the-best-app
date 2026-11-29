import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { hashLoginCode, isWellFormedCode, normalizeLoginCode } from "@/lib/login-code"

export const dynamic = "force-dynamic"

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
const DENIED = { error: "That code didn't work. Check it and try again." }

// Sign in with a login code. The service-role client is used for exactly one
// thing here: finding which account a code hash belongs to (login_codes is not
// readable by users). The session itself is created by a normal password
// sign-in, so everything after login runs under that user's own permissions.
export async function POST(request: Request) {
  let raw = ""
  try {
    raw = String((await request.json())?.code ?? "")
  } catch {
    return NextResponse.json(DENIED, { status: 400 })
  }

  const code = normalizeLoginCode(raw)
  if (!isWellFormedCode(code)) {
    await sleep(400)
    return NextResponse.json(DENIED, { status: 401 })
  }

  const admin = createAdminClient()
  const { data: row } = await admin
    .from("login_codes")
    .select("user_id")
    .eq("code_hash", hashLoginCode(code))
    .maybeSingle()
  if (!row) {
    await sleep(400)
    return NextResponse.json(DENIED, { status: 401 })
  }

  const { data: found } = await admin.auth.admin.getUserById(row.user_id)
  const email = found?.user?.email
  if (!email) {
    await sleep(400)
    return NextResponse.json(DENIED, { status: 401 })
  }

  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword({ email, password: code })
  if (error) {
    await sleep(400)
    return NextResponse.json(DENIED, { status: 401 })
  }
  return NextResponse.json({ ok: true })
}
