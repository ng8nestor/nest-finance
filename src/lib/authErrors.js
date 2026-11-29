// Maps Supabase auth error codes to plain sentences; server messages are never
// shown. See docs/NOTES.md#n191.

const MESSAGES = {
  // Sign in
  // Confirmed against the live project.
  invalid_credentials:
    "That email and password don't match an account. Check them and try again.",
  email_not_confirmed:
    "Confirm your email address before logging in — check your inbox for the link we sent.",

  // Sign up
  user_already_exists:
    "An account with that email already exists. Try logging in instead.",
  email_exists:
    "An account with that email already exists. Try logging in instead.",
  weak_password:
    "That password is too easy to guess. Use at least six characters.",
  signup_disabled: "New accounts aren't being accepted right now.",

  // The empty sign-in and empty sign-up forms produce different codes.
  validation_failed: "Enter a valid email address and a password.",
  anonymous_provider_disabled: "Enter an email address and a password.",
  email_address_invalid: "That doesn't look like a valid email address.",

  // Rate limiting. Two separate codes, one situation as far as the user is
  // concerned: they pressed the button too many times.
  over_request_rate_limit: "Too many attempts. Wait a minute, then try again.",
  over_email_send_rate_limit:
    "Too many emails sent to that address. Wait a few minutes, then try again.",
};

const NETWORK =
  "Couldn't reach the server. Check your internet connection and try again.";

const UNKNOWN = "Something went wrong on our end. Please try again.";

export function describeAuthError(error) {
  if (!error) return null;

  const known = MESSAGES[error.code];
  if (known) return known;

  // No code means the request never arrived: a network message the reader can
  // act on.
  if (
    error.name === "AuthRetryableFetchError" ||
    error.message === "Failed to fetch" ||
    error.message === "Load failed" // Safari's wording for the same thing
  ) {
    return NETWORK;
  }

  return UNKNOWN;
}
