import { Link } from "react-router-dom";
import Wordmark from "../components/Wordmark.jsx";
import { SITE_NAME } from "../lib/site.js";
import "./Landing.css";

const FEATURES = [
  {
    title: "Every card's interest, added up",
    body: "One number for what your balances cost you this month, and the year.",
  },
  {
    title: "Which card to pay first",
    body: "Avalanche or snowball, ranked card by card.",
  },
  {
    title: "What an extra payment changes",
    body: "Your debt-free date, and the interest you'd stop paying.",
  },
];

function Landing() {
  return (
    <div className="landing">
      {/* The landing page has its own bar: the app header is for inside. */}
      <header className="landing__bar">
        <Link
          className="landing__home"
          to="/"
          aria-label={`${SITE_NAME} — home`}
        >
          <Wordmark className="landing__wordmark" />
        </Link>
        <Link className="landing__login" to="/login">
          Log in
        </Link>
      </header>

      <main className="landing__main">
        {/* The one focal element: type does the work, as on the portfolio. */}
        <h1 className="landing__headline">
          See what your debt <em className="landing__accent">costs you</em>{" "}
          every month.
        </h1>
        <p className="landing__lede">
          A debt dashboard that adds up the interest on every card, then shows
          how an extra payment moves your debt-free date.
        </p>

        {/* Try the demo is primary: most first-time visitors want to look
            before signing up. */}
        <nav className="landing__actions" aria-label="Get started">
          <Link className="button button--primary" to="/demo">
            Try the demo
          </Link>
          <Link className="landing__link" to="/signup">
            Sign up
          </Link>
        </nav>
        <p className="landing__note">Sample cards, no account needed.</p>

        <ol className="landing__features" aria-label="What you'll see">
          {FEATURES.map((feature, index) => (
            <li className="landing__feature" key={feature.title}>
              <span className="landing__feature-index" aria-hidden="true">
                {String(index + 1).padStart(2, "0")}
              </span>
              <h2 className="landing__feature-title">{feature.title}</h2>
              <p className="landing__feature-body">{feature.body}</p>
            </li>
          ))}
        </ol>
      </main>

      <footer className="landing__footer">
        <p>
          Built by{" "}
          <a href="https://nestor-gonzalez-portfolio.vercel.app/">
            Nestor Gonzalez
          </a>
          {" · "}
          <a href="https://github.com/ng8nestor/nest-finance">
            Source on GitHub
          </a>
        </p>
      </footer>
    </div>
  );
}

export default Landing;
