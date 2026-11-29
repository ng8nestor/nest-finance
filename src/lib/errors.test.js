import { describe, expect, test } from "vitest";

import { describeAuthError } from "./authErrors.js";
import { describeCardError } from "./cardErrors.js";

const NETWORK =
  "Couldn't reach the server. Check your internet connection and try again.";
const UNKNOWN = "Something went wrong on our end. Please try again.";

// Both translators share one contract: no error in, null out; a known code
// maps to its sentence; a request that never arrived reads as a network
// problem; anything else gets the blameless fallback. And never, in any branch,
// does the server's own message reach the screen.
describe.each([
  ["describeAuthError", describeAuthError],
  ["describeCardError", describeCardError],
])("%s — shared contract", (_name, translate) => {
  test("returns null when there is no error", () => {
    expect(translate(null)).toBeNull();
    expect(translate(undefined)).toBeNull();
  });

  test.each(["Failed to fetch", "Load failed"])(
    "treats %j as a network failure",
    (message) => {
      expect(translate({ message })).toBe(NETWORK);
    },
  );

  test("falls back to a blameless sentence for an unknown code", () => {
    expect(translate({ code: "something_new", message: "x" })).toBe(UNKNOWN);
  });

  test("never renders the server's own message", () => {
    const leaky = "duplicate key value violates unique constraint secret_idx";
    expect(translate({ code: "nope", message: leaky })).not.toContain("secret");
    expect(translate({ message: leaky })).toBe(UNKNOWN);
  });
});

describe("describeAuthError", () => {
  test.each([
    ["invalid_credentials", /don't match an account/],
    ["email_not_confirmed", /Confirm your email/],
    ["user_already_exists", /already exists/],
    ["email_exists", /already exists/],
    ["weak_password", /too easy to guess/],
    ["over_request_rate_limit", /Too many attempts/],
  ])("maps %s to a plain-language sentence", (code, expected) => {
    expect(describeAuthError({ code, message: "raw" })).toMatch(expected);
  });

  test("recognises the client's retryable fetch error by name", () => {
    expect(describeAuthError({ name: "AuthRetryableFetchError" })).toBe(
      NETWORK,
    );
  });
});

describe("describeCardError", () => {
  test.each([
    ["23514", /aren't valid/], // CHECK constraint
    ["42501", /session has expired/], // RLS refused, no session
    ["PGRST301", /session has expired/], // bad JWT
    ["PGRST116", /isn't there any more/], // update/delete matched no row
    ["22003", /too large/],
    ["22P02", /format we can save/],
  ])("maps %s to a plain-language sentence", (code, expected) => {
    expect(describeCardError({ code, message: "raw" })).toMatch(expected);
  });

  test("reads Firefox's network wording as a network failure", () => {
    expect(
      describeCardError({
        message: "NetworkError when attempting to fetch resource.",
      }),
    ).toBe(NETWORK);
  });

  // An RLS refusal is worded as an expired session, never as an accusation
  // of reaching for someone else's data — see the note in cardErrors.js.
  test("does not accuse the user when row-level security refuses", () => {
    expect(describeCardError({ code: "42501" })).not.toMatch(
      /permission|other/i,
    );
  });
});
