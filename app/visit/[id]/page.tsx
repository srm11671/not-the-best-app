import { getVisit, getMyShares, getShareTargets } from "@/lib/store"
import { Masthead } from "@/components/masthead"
import { VisitDetail } from "@/components/visit-detail"
import { SharePanel } from "@/components/share-panel"
import { notFound } from "next/navigation"
import Link from "next/link"
import { ArrowLeft, Pencil } from "lucide-react"

export const dynamic = "force-dynamic"
export const revalidate = 0
export const fetchCache = "force-no-store"

export default async function VisitDetailPage({ params }: { params: { id: string } }) {
  let visit
  try {
    visit = await getVisit(params.id)
  } catch {
    notFound()
  }
  if (!visit) notFound()

  // Sharing needs a signed-in user; if that isn't available, just hide it.
  let people: Awaited<ReturnType<typeof getShareTargets>> = []
  let shares: Awaited<ReturnType<typeof getMyShares>> = []
  let canShare = true
  try {
    ;[people, shares] = await Promise.all([getShareTargets(), getMyShares()])
  } catch {
    canShare = false
  }
  const thisVisitShares = shares.filter((s) => s.visitId === visit.id)
  const everythingShares = shares.filter((s) => s.visitId === null)

  return (
    <div className="mx-auto max-w-4xl px-6 py-10">
      <Masthead />

      <div className="mb-6 flex items-center justify-between">
        <Link href="/" className="inline-flex items-center gap-1 text-sm hover:text-[--rust]">
          <ArrowLeft className="h-4 w-4" /> Back to timeline
        </Link>
        <Link
          href={`/visit/${visit.id}/edit`}
          className="inline-flex items-center gap-1 text-sm rounded-full border px-3 py-1.5 hover:text-[--rust] hover:border-[--rust] transition-colors"
          style={{ borderColor: "var(--line)" }}
        >
          <Pencil className="h-3.5 w-3.5" /> Edit
        </Link>
      </div>

      <VisitDetail visit={visit} />

      {canShare ? (
        <div className="mt-8 space-y-3">
          <SharePanel
            visitId={visit.id}
            people={people}
            shares={thisVisitShares}
            title="Share this visit"
            help="Private to you unless you add someone here. They can view it, not change it, and never see your private notes."
          />
          {everythingShares.length > 0 ? (
            <p className="text-xs" style={{ color: "var(--ink-soft)" }}>
              You also share all of your visits with {everythingShares.map((s) => s.granteeName).join(", ")}.{" "}
              <Link href="/sharing" className="underline decoration-dotted underline-offset-4">
                Manage
              </Link>
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
