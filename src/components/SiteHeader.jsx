import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../hooks/useAuth.js";
import { SITE_NAME } from "../lib/site.js";
import "./SiteHeader.css";

// One persistent header, hidden on the landing page. See docs/NOTES.md#n165.
function SiteHeader() {
  const { user, signOut } = useAuth();
  const { pathname } = useLocation();

  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState(null);

  if (pathname === "/") return null;

  async function handleSignOut() {
    setError(null);
    setSigningOut(true);

    const { error: message } = await signOut();

    if (message) {
      setError(message);
      setSigningOut(false);
      return;
    }

    // No navigate(): the auth listener clears the session and ProtectedRoute
    // redirects.
  }

  return (
    <header className="site-header">
      <div className="site-header__bar">
        {/* Home is the dashboard when signed in, the landing page otherwise. */}
        <Link
          className="site-header__home"
          to={user ? "/dashboard" : "/"}
          aria-label={`${SITE_NAME} — home`}
        >
          <img
            className="site-header__wordmark"
            src="/brand/nest-name-web.png"
            alt={SITE_NAME}
          />
        </Link>

        {user && (
          <div className="site-header__account">
            <p className="site-header__email" title={user.email}>
              {user.email}
            </p>
            <button
              className="button button--secondary site-header__sign-out"
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
            >
              {signingOut ? "Logging out…" : "Log out"}
            </button>
          </div>
        )}
      </div>

      {/* Below the bar so an error doesn't reflow the row; role=alert so
          it's announced. */}
      {error && (
        <p className="site-header__error" role="alert">
          {error}
        </p>
      )}
    </header>
  );
}

export default SiteHeader;
