import { createHash, randomInt } from "crypto"

// Login codes are 20 characters from a 32-letter alphabet with no look-alikes
// (no 0/O/1/I): about 100 bits, so a code cannot be guessed. The code is also
// the account's password; only a SHA-256 hash of it is kept for lookup.
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
export const LOGIN_CODE_LENGTH = 20

export function generateLoginCode(): string {
  let code = ""
  for (let i = 0; i < LOGIN_CODE_LENGTH; i++) code += ALPHABET[randomInt(ALPHABET.length)]
  return code
}

// Accept dashes, spaces and lowercase when someone types or pastes a code.
export function normalizeLoginCode(input: string): string {
  return input.toUpperCase().replace(/[^A-Z0-9]/g, "")
}

export function isWellFormedCode(normalized: string): boolean {
  return normalized.length === LOGIN_CODE_LENGTH && [...normalized].every((c) => ALPHABET.includes(c))
}

// ABCD-EFGH-JKLM-NPQR-STUV, for showing to the admin.
export function formatLoginCode(normalized: string): string {
  return normalized.match(/.{1,4}/g)?.join("-") ?? normalized
}

export function hashLoginCode(normalized: string): string {
  return createHash("sha256").update(normalized).digest("hex")
}
