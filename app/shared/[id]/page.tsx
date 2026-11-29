import { getSharedVisit } from "@/lib/store"
import { Masthead } from "@/components/masthead"
import { VisitDetail } from "@/components/visit-detail"
import { notFound } from "next/navigation"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"

export const dynamic = "force-dynamic"
export const revalidate = 0
export const fetchCache = "force-no-store"

// A visit someone shared with me. Read-only. If the owner stops sharing, or
// the id isn't shared with me, the database returns nothing and this is a 404.
export default async function SharedVisitPage({ params }: { params: { id: string } }) {
  let visit
  try {
    visit = await getSharedVisit(params.id)
  } catch {
    notFound()
  }
  if (!visit) notFound()

  return (
    <div className="mx-auto max-w-4xl px-6 py-10">
      <Masthead />

      <div className="mb-6 flex items-center justify-between">
        <Link href="/" className="inline-flex items-center gap-1 text-sm hover:text-[--rust]">
          <ArrowLeft className="h-4 w-4" /> Back to timeline
        </Link>
        <span className="text-sm italic" style={{ color: "var(--ink-soft)" }}>
          Shared with you by {visit.ownerName} · view only
        </span>
      </div>

      <VisitDetail visit={visit} />
    </div>
  )
}
