"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"

interface AdminUser {
  id: string
  name: string
  isAdmin: boolean
  createdAt: string
}

interface IssuedCode {
  name: string
  code: string
}

export function AdminUsers({ users }: { users: AdminUser[] }) {
  const router = useRouter()
  const [name, setName] = useState("")
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState("")
  const [issued, setIssued] = useState<IssuedCode | null>(null)
  const [copied, setCopied] = useState(false)

  async function createUser(e: React.FormEvent) {
    e.preventDefault()
    setBusy("create")
    setError("")
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ displayName: name }),
    })
    const data = await res.json().catch(() => ({}))
    setBusy(null)
    if (!res.ok) {
      setError(data.error ?? "Could not create the user.")
      return
    }
    setIssued({ name: data.displayName, code: data.code })
    setCopied(false)
    setName("")
    router.refresh()
  }

  async function newCode(user: AdminUser) {
    if (!window.confirm(`Make a new code for ${user.name}? Their current code will stop working right away.`)) return
    setBusy(user.id)
    setError("")
    const res = await fetch(`/api/admin/users/${user.id}/code`, { method: "POST" })
    const data = await res.json().catch(() => ({}))
    setBusy(null)
    if (!res.ok) {
      setError(data.error ?? "Could not make a new code.")
      return
    }
    setIssued({ name: user.name, code: data.code })
    setCopied(false)
  }

  async function copy() {
    if (!issued) return
    await navigator.clipboard.writeText(issued.code)
    setCopied(true)
  }

  return (
    <div className="space-y-8">
      {issued && (
        <div className="paper-card rounded-md p-6" style={{ borderLeft: "4px solid var(--gold)" }}>
          <p className="text-sm mb-2">
            Login code for <span className="font-semibold">{issued.name}</span>. Send it to them now. For safety it
            isn&apos;t shown again; if it&apos;s lost, make a new one.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <code className="rounded border px-3 py-2 text-lg font-semibold tracking-widest" style={{ borderColor: "var(--line)" }}>
              {issued.code}
            </code>
            <button type="button" onClick={copy} className="text-sm underline decoration-dotted underline-offset-4">
              {copied ? "Copied" : "Copy"}
            </button>
            <button type="button" onClick={() => setIssued(null)} className="text-sm underline decoration-dotted underline-offset-4">
              Done
            </button>
          </div>
        </div>
      )}

      <form onSubmit={createUser} className="paper-card rounded-md p-6">
        <label htmlFor="new-user-name" className="block text-sm mb-2" style={{ color: "var(--ink-soft)" }}>
          Add a person (no email needed)
        </label>
        <div className="flex gap-3">
          <input
            id="new-user-name"
            required
            maxLength={60}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Their name"
            className="flex-1 rounded-md border px-3 py-2 bg-transparent"
            style={{ borderColor: "var(--line)" }}
          />
          <button
            type="submit"
            disabled={busy === "create"}
            className="rounded-full text-[--paper] px-4 py-2 font-semibold hover:opacity-90 disabled:opacity-60"
            style={{ backgroundColor: "var(--ink)" }}
          >
            {busy === "create" ? "Creating…" : "Create and get code"}
          </button>
        </div>
        {error && (
          <p className="mt-3 text-sm" style={{ color: "var(--rust)" }}>
            {error}
          </p>
        )}
      </form>

      <section>
        <h3 className="font-display text-xl font-semibold mb-3">People</h3>
        <div className="space-y-3">
          {users.map((u) => (
            <div key={u.id} className="paper-card rounded-md p-4 flex items-center justify-between gap-4">
              <div>
                <div className="font-semibold">
                  {u.name}
                  {u.isAdmin && (
                    <span className="ml-2 rounded-full border px-2 py-0.5 text-xs stamp" style={{ borderColor: "var(--line)", color: "var(--ink-soft)" }}>
                      Admin
                    </span>
                  )}
                </div>
                <div className="text-xs" style={{ color: "var(--ink-soft)" }}>
                  Added {new Date(u.createdAt).toLocaleDateString()}
                </div>
              </div>
              <button
                type="button"
                disabled={busy === u.id}
                onClick={() => newCode(u)}
                className="text-sm rounded-full border px-3 py-1.5 hover:text-[--rust] hover:border-[--rust] transition-colors disabled:opacity-60"
                style={{ borderColor: "var(--line)" }}
              >
                {busy === u.id ? "Working…" : "New login code"}
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
