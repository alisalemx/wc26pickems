// When Google sign-in is refused, Supabase sends the player back to the app
// with the reason in the URL's query or hash, and no session.

export type AuthErrorKind = "closed" | "failed"

// The first is raised by block_signups() (migration 0020). The second is the
// wording Supabase uses when it hides the database's own message.
const CLOSED = ["sign-ups are closed", "database error saving new user"]

/** Which message a returning visitor needs, or null when there's nothing to say
 *  (no error, or they backed out of Google's screen themselves). */
export function authErrorKind(
  search: string,
  hash: string
): AuthErrorKind | null {
  const query = new URLSearchParams(search)
  const fragment = new URLSearchParams(hash.replace(/^#/, ""))
  const get = (key: string) => query.get(key) ?? fragment.get(key)

  const error = get("error")
  const description = (get("error_description") ?? "").toLowerCase()
  if (!error && !description && !get("error_code")) return null
  if (CLOSED.some((text) => description.includes(text))) return "closed"
  return error === "access_denied" ? null : "failed"
}
