"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { UserSummary, VisitShare } from "@/types"

interface SharePanelProps {
  // null = all of my visits; otherwise one visit id
  visitId: string | null
  people: UserSummary[]
  // current shares for exactly this scope
  shares: VisitShare[]
  title: string
  help: string
}

export function SharePanel({ visitId, people, shares, title, help }: SharePanelProps) {
  const router = useRouter()
  const [pick, setPick] = useState("")
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState("")

  const sharedIds = new Set(shares.map((s) => s.granteeId))
  const available = people.filter((p) => !sharedIds.has(p.id))

  async function share() {
    if (!pick) return
    setBusy("share")
    setError("")
    const res = await fetch("/api/shares", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ granteeId: pick, visitId }),
    })
    const data = await res.json().catch(() => ({}))
    setBusy(null)
    if (!res.ok) {
      setError(data.error ?? "Could not share.")
      return
    }
    setPick("")
    router.refresh()
  }

  async function revoke(shareId: string) {
    setBusy(shareId)
    setError("")
    const res = await fetch(`/api/shares/${shareId}`, { method: "DELETE" })
    const data = await res.json().catch(() => ({}))
    setBusy(null)
    if (!res.ok) {
      setError(data.error ?? "Could not revoke.")
      return
    }
    router.refresh()
  }

  return (
    <section className="paper-card rounded-md p-6">
      <h3 className="font-display text-xl font-semibold">{title}</h3>
      <p className="text-sm mt-1 mb-4" style={{ color: "var(--ink-soft)" }}>
        {help}
      </p>

      {shares.length > 0 ? (
        <ul className="mb-4 space-y-2">
          {shares.map((s) => (
            <li key={s.id} className="flex items-center justify-between gap-3 text-sm">
              <span>{s.granteeName}</span>
              <button
                type="button"
                disabled={busy === s.id}
                onClick={() => revoke(s.id)}
                className="rounded-full border px-3 py-1 hover:text-[--rust] hover:border-[--rust] transition-colors disabled:opacity-60"
                style={{ borderColor: "var(--line)" }}
              >
                {busy === s.id ? "Removing…" : "Stop sharing"}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm mb-4 italic" style={{ color: "var(--ink-soft)" }}>
          Not shared with anyone.
        </p>
      )}

      {available.length > 0 ? (
        <div className="flex gap-3">
          <select
            value={pick}
            onChange={(e) => setPick(e.target.value)}
            className="flex-1 rounded-md border px-3 py-2 bg-transparent"
            style={{ borderColor: "var(--line)" }}
            aria-label="Choose a person to share with"
          >
            <option value="">Choose a person…</option>
            {available.map((p) => (
              <option key={p.id} value={p.id}>
                {p.displayName}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={!pick || busy === "share"}
            onClick={share}
            className="rounded-full text-[--paper] px-4 py-2 font-semibold hover:opacity-90 disabled:opacity-60"
            style={{ backgroundColor: "var(--ink)" }}
          >
            {busy === "share" ? "Sharing…" : "Share"}
          </button>
        </div>
      ) : (
        <p className="text-xs" style={{ color: "var(--ink-soft)" }}>
          {people.length === 0 ? "There is nobody else to share with yet." : "Everyone available already has access."}
        </p>
      )}

      {error ? (
        <p className="mt-3 text-sm" style={{ color: "var(--rust)" }}>
          {error}
        </p>
      ) : null}
    </section>
  )
}
