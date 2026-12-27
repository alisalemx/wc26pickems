import { describe, expect, it } from "vitest"
import { authErrorKind } from "./authError"

describe("authErrorKind", () => {
  it("says nothing on an ordinary visit", () => {
    expect(authErrorKind("", "")).toBeNull()
    expect(authErrorKind("?day=2026-07-19", "#top")).toBeNull()
  })

  it("spots a refused new account in the query or the hash", () => {
    const refused =
      "error=server_error&error_code=unexpected_failure&error_description=Sign-ups+are+closed"
    expect(authErrorKind(`?${refused}`, "")).toBe("closed")
    expect(authErrorKind("", `#${refused}`)).toBe("closed")
  })

  it("spots it when Supabase hides the database's message", () => {
    expect(
      authErrorKind(
        "?error=server_error&error_description=Database+error+saving+new+user",
        ""
      )
    ).toBe("closed")
  })

  it("stays quiet when the visitor cancels at Google", () => {
    expect(authErrorKind("?error=access_denied", "")).toBeNull()
  })

  it("reports any other failure", () => {
    expect(
      authErrorKind("?error=server_error&error_description=Timed+out", "")
    ).toBe("failed")
  })
})
