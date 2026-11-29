import { Link } from "react-router-dom";
import { SITE_NAME, SITE_TAGLINE } from "../lib/site.js";
import "./Landing.css";

function Landing() {
  return (
    <main className="landing">
      <h1 className="landing__mark">
        <img
          className="landing__wordmark"
          src="/brand/nest-name-web.png"
          alt={SITE_NAME}
        />
      </h1>
      <p className="landing__tagline">{SITE_TAGLINE}</p>

      {/* Try the demo is primary: most first-time visitors want to look
          before signing up. */}
      <nav className="landing__actions" aria-label="Get started">
        <Link className="button button--primary" to="/demo">
          Try the demo
        </Link>
        <Link className="button button--secondary" to="/signup">
          Sign up
        </Link>
        <Link className="button button--secondary" to="/login">
          Log in
        </Link>
      </nav>
      <p className="landing__note">Sample cards, no account needed.</p>
    </main>
  );
}

export default Landing;
