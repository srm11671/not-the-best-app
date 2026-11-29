import { NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { getAdminUser } from "@/lib/admin"
import { formatLoginCode, generateLoginCode, hashLoginCode } from "@/lib/login-code"

export const dynamic = "force-dynamic"

// Admin only: issue a fresh login code for an existing user. The old code stops
// working immediately. Also how someone who lost their code gets back in.
export async function POST(_request: Request, { params }: { params: { id: string } }) {
  if (!(await getAdminUser())) {
    return NextResponse.json({ error: "Admins only" }, { status: 403 })
  }

  const admin = createAdminClient()
  const { data: profile } = await admin.from("profiles").select("user_id").eq("user_id", params.id).maybeSingle()
  if (!profile) return NextResponse.json({ error: "No such user" }, { status: 404 })

  const code = generateLoginCode()
  const { error: pwError } = await admin.auth.admin.updateUserById(params.id, { password: code })
  if (pwError) return NextResponse.json({ error: "Could not set the new code." }, { status: 500 })

  const { error: codeError } = await admin
    .from("login_codes")
    .upsert({ user_id: params.id, code_hash: hashLoginCode(code), created_at: new Date().toISOString() }, { onConflict: "user_id" })
  if (codeError) return NextResponse.json({ error: "Could not save the new code." }, { status: 500 })

  return NextResponse.json({ code: formatLoginCode(code) })
}
