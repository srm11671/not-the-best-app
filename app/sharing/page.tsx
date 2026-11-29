import { getMyShares, getShareTargets, getVisits } from "@/lib/store"
import { Masthead } from "@/components/masthead"
import { SharePanel } from "@/components/share-panel"
import Link from "next/link"

export const dynamic = "force-dynamic"
export const revalidate = 0
export const fetchCache = "force-no-store"

export default async function SharingPage() {
  let people: Awaited<ReturnType<typeof getShareTargets>> = []
  let shares: Awaited<ReturnType<typeof getMyShares>> = []
  let visits: Awaited<ReturnType<typeof getVisits>> = []
  let signedIn = true
  try {
    ;[people, shares, visits] = await Promise.all([getShareTargets(), getMyShares(), getVisits()])
  } catch {
    signedIn = false
  }

  const names = new Map(visits.map((v) => [v.id, v.restaurant]))
  const allShares = shares.filter((s) => s.visitId === null)
  const oneShares = shares.filter((s) => s.visitId !== null)

  return (
    <div className="mx-auto max-w-4xl px-6 py-10">
      <Masthead />
      <h2 className="font-display text-2xl font-semibold mb-2">Sharing</h2>
      <p className="text-sm mb-8" style={{ color: "var(--ink-soft)" }}>
        Everything you log is private to you. Here you choose who else may read it. They can only view, never
        change, and they never see your private notes. You can stop sharing at any time.
      </p>

      {signedIn ? (
        <div className="space-y-8">
          <SharePanel
            visitId={null}
            people={people}
            shares={allShares}
            title="Share everything"
            help="These people can read all of your visits, including ones you log later."
          />

          <section>
            <h3 className="font-display text-xl font-semibold mb-3">Shared one visit at a time</h3>
            {oneShares.length > 0 ? (
              <div className="space-y-3">
                {oneShares.map((s) => (
                  <div key={s.id} className="paper-card rounded-md p-4 flex items-center justify-between gap-4 text-sm">
                    <span>
                      <Link href={`/visit/${s.visitId}`} className="font-semibold underline decoration-dotted underline-offset-4">
                        {names.get(s.visitId as string) ?? "A visit"}
                      </Link>{" "}
                      with {s.granteeName}
                    </span>
                    <Link href={`/visit/${s.visitId}`} className="underline decoration-dotted underline-offset-4">
                      Manage
                    </Link>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm italic" style={{ color: "var(--ink-soft)" }}>
                Nothing is shared one visit at a time. Open any visit to share just that one.
              </p>
            )}
          </section>
        </div>
      ) : (
        <div className="paper-card rounded-md p-10 text-center">
          <p className="text-sm">
            <Link href="/login" className="underline decoration-dotted underline-offset-4">
              Sign in
            </Link>{" "}
            to manage sharing.
          </p>
        </div>
      )}
    </div>
  )
}
