import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { Masthead } from "@/components/masthead"
import { VisitDetail } from "@/components/visit-detail"
import { getExampleVisit } from "@/lib/example-visit"

export const dynamic = "force-dynamic"

// A full read-only sample of what a logged visit looks like. Nothing here is
// saved, and it is the same layout your own visits use.
export default function ExamplePage() {
  return (
    <div className="mx-auto max-w-4xl px-6 py-10">
      <Masthead />

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link href="/" className="inline-flex items-center gap-1 text-sm hover:text-[--rust]">
          <ArrowLeft className="h-4 w-4" /> Back to timeline
        </Link>
        <Link
          href="/visit/new"
          className="rounded-full text-[--paper] px-4 py-2 text-sm hover:opacity-90 transition-opacity font-semibold"
          style={{ backgroundColor: "var(--ink)" }}
        >
          Log your own visit
        </Link>
      </div>

      <p className="mb-4 text-sm italic" style={{ color: "var(--ink-soft)" }}>
        This is an example of a logged visit. Nothing here is saved to your account.
      </p>

      <VisitDetail visit={getExampleVisit()} />
    </div>
  )
}
