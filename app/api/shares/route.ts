import { NextResponse } from "next/server"
import { addShare } from "@/lib/store"

export const dynamic = "force-dynamic"

// Share one of my visits (visitId) or all of them (visitId omitted) with one
// specific person, read-only. The database policy re-checks that the visit is
// mine, so this can't be used to share someone else's data.
export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}))
  const granteeId = typeof body?.granteeId === "string" ? body.granteeId : ""
  const visitId = typeof body?.visitId === "string" && body.visitId ? body.visitId : null
  if (!granteeId) return NextResponse.json({ error: "Choose who to share with." }, { status: 400 })

  try {
    await addShare(granteeId, visitId)
    return NextResponse.json({ ok: true }, { status: 201 })
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not share."
    return NextResponse.json({ error: message }, { status: message === "Not authenticated" ? 401 : 400 })
  }
}
