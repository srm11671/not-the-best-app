"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"

export function CodeLoginForm({ next }: { next: string }) {
  const router = useRouter()
  const [code, setCode] = useState("")
  const [status, setStatus] = useState<"idle" | "sending" | "error">("idle")
  const [errorMessage, setErrorMessage] = useState("")

  // Only follow same-site paths after login.
  const target = next.startsWith("/") && !next.startsWith("//") ? next : "/"

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setStatus("sending")
    setErrorMessage("")
    try {
      const res = await fetch("/api/login-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setStatus("error")
        setErrorMessage(data.error ?? "That code didn't work.")
        return
      }
      router.push(target)
      router.refresh()
    } catch {
      setStatus("error")
      setErrorMessage("Something went wrong. Please try again.")
    }
  }

  return (
    <form onSubmit={handleSubmit} className="paper-card rounded-md p-6">
      <label htmlFor="login-code" className="block text-sm mb-2" style={{ color: "var(--ink-soft)" }}>
        Your login code
      </label>
      <input
        id="login-code"
        type="text"
        required
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        value={code}
        onChange={(e) => setCode(e.target.value)}
        placeholder="XXXX-XXXX-XXXX-XXXX-XXXX"
        className="w-full rounded-md border px-3 py-2 mb-4 bg-transparent font-mono tracking-wider"
        style={{ borderColor: "var(--line)" }}
      />
      <button
        type="submit"
        disabled={status === "sending"}
        className="w-full rounded-full text-[--paper] px-4 py-2 font-semibold hover:opacity-90 transition-opacity disabled:opacity-60"
        style={{ backgroundColor: "var(--ink)" }}
      >
        {status === "sending" ? "Signing in…" : "Sign in"}
      </button>
      {status === "error" && (
        <p className="mt-3 text-sm" style={{ color: "var(--rust)" }}>
          {errorMessage}
        </p>
      )}
    </form>
  )
}
