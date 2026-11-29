// Maps database error codes (SQLSTATE / PostgREST) to plain sentences; server
// messages are never shown. See docs/NOTES.md#n194.

const MESSAGES = {
  23514:
    "Those figures aren't valid: balance and minimum due can't be negative, " +
    "the credit limit must be above zero, and the APR must be under 100%.",

  23502: "Something went wrong saving that. Please try again.",

  // The row's user_id points at an auth.users row that no longer exists.
  23503: "That account no longer exists. Try logging out and back in.",

  // RLS refusal here can only mean no session, so it's worded as an expired
  // session, not an accusation.
  42501: "Your session has expired. Log in again to continue.",

  // A number too large for the column: numeric(12,2) tops out just under ten
  // billion, numeric(6,3) just under a thousand.
  22003: "That number is too large. Check the amount and try again.",

  // Text sent where the column wanted a number or a date. The form parses
  // before it submits, so this means something got past that.
  "22P02":
    "Those figures aren't in a format we can save. Check them and try again.",

  PGRST116: "That card isn't there any more. Refresh to see the current list.",

  // PostgREST: the JWT was missing, malformed, or expired by the time it
  // reached the API.
  PGRST301: "Your session has expired. Log in again to continue.",
};

const NETWORK =
  "Couldn't reach the server. Check your internet connection and try again.";

const UNKNOWN = "Something went wrong on our end. Please try again.";

export function describeCardError(error) {
  if (!error) return null;

  const known = MESSAGES[error.code];
  if (known) return known;

  // No code at all means the request never arrived — the same reasoning as in
  // authErrors.js, and worth keeping separate from UNKNOWN because "check your
  // connection" is something the reader can actually act on.
  if (
    error.message === "Failed to fetch" ||
    error.message === "Load failed" || // Safari's wording for the same thing
    error.message === "NetworkError when attempting to fetch resource." // Firefox's
  ) {
    return NETWORK;
  }

  return UNKNOWN;
}
