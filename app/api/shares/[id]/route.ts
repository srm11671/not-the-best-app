import { NextResponse } from "next/server"
import { revokeShare } from "@/lib/store"

export const dynamic = "force-dynamic"

// Take access back. Only the owner of a share can delete it (database policy).
export async function DELETE(_request: Request, { params }: { params: { id: string } }) {
  try {
    await revokeShare(params.id)
    return NextResponse.json({ ok: true })
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not revoke."
    return NextResponse.json({ error: message }, { status: message === "Not authenticated" ? 401 : 400 })
  }
}
