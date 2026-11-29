import { useEffect, useMemo, useState } from "react";
import { AuthContext } from "./authContext.js";
import { supabase } from "../lib/supabase.js";
import { describeAuthError } from "../lib/authErrors.js";

// The single source of truth for who is signed in. `loading` separates "don't
// know yet" from "signed out": both have session === null but need opposite
// behaviour. See docs/NOTES.md#n012.

// The context object lives in authContext.js; see that file for why the
// provider, the context, and the hook are three separate modules.

export function AuthProvider({ children }) {
  // The session as we last saw it. null means signed out — or not yet known,
  // which is what `loading` disambiguates.
  const [session, setSession] = useState(null);

  // True until the first restore or auth event reports; never set back to true.
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Guards against the StrictMode double-run resolving into state after
    // cleanup.
    let cancelled = false;

    // Path 1: restore the stored session (refreshing it if expired). A null
    // session is a normal answer, not an error.
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (cancelled) return;
        setSession(data.session);
        setLoading(false);
      })
      .catch(() => {
        // A rejected restore must still end loading, or ProtectedRoute renders
        // a blank page forever; treat it as signed out.
        if (cancelled) return;
        setSession(null);
        setLoading(false);
      });

    // Path 2: every later change (sign in/out, token refresh, sign-out in
    // another tab). Keep this callback synchronous: awaiting supabase.auth.*
    // inside it can deadlock. See docs/NOTES.md#n017.
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (cancelled) return;
      setSession(nextSession);
      setLoading(false);
    });

    // Unsubscribe, or listeners pile up and keep writing state after unmount.
    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, []); // Empty deps: subscribe once for the life of the provider.

  // Memoised so that components consuming this context re-render when the
  // session actually changes, rather than on every render of this provider —
  // a fresh object literal is a new value to React every time.
  const value = useMemo(() => {
    // Each action below returns { error } where error is either null or a
    // sentence already safe to render. Raw Supabase errors stop here and never
    // reach a component; see lib/authErrors.js for why.

    async function signUp(email, password) {
      const { data, error } = await supabase.auth.signUp({ email, password });

      if (error) {
        return { error: describeAuthError(error), needsConfirmation: false };
      }

      // With email confirmation on, sign-up succeeds without a session.
      // Supabase answers the same way for an existing address on purpose, so
      // "check your inbox" is the right reply either way. See
      // docs/NOTES.md#n019.
      return { error: null, needsConfirmation: data.session === null };
    }

    async function signIn(email, password) {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      // On success the returned session is deliberately discarded: the listener
      // above is already firing with that same session, and keeping one writer
      // for `session` means the two can never race or disagree.
      return { error: error ? describeAuthError(error) : null };
    }

    async function signOut() {
      // Clears the tokens from localStorage and revokes the refresh token
      // server-side. The listener above then fires with null, which is what
      // actually flips the app back to its signed-out state.
      const { error } = await supabase.auth.signOut();
      return { error: error ? describeAuthError(error) : null };
    }

    return {
      session,
      // Derived from the session rather than stored, so it can't fall out of
      // step.
      user: session?.user ?? null,
      loading,
      signUp,
      signIn,
      signOut,
    };
  }, [session, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
