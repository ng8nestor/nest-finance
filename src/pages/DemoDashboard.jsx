import { Link } from "react-router-dom";
import { DashboardView } from "./Dashboard.jsx";
import { useDemoCards } from "../hooks/useDemoCards.js";

// The page at "/demo": the real dashboard, running on sample cards held in
// memory. No sign-in and no Supabase reads or writes, so anyone with the link
// can see the product before deciding to make an account.
function DemoDashboard() {
  return (
    <DashboardView
      cardsState={useDemoCards()}
      notice={
        // An <aside> with its own label so a screen reader announces it as
        // separate from the dashboard's content, and it sits right under the
        // title so nobody reads the figures before learning they are samples.
        <aside className="demo-notice" aria-label="Demo notice">
          <p className="demo-notice__text">
            <strong className="demo-notice__label">Demo data.</strong> These are
            sample cards, not a real account. Add, edit or delete as you like;
            changes stay in this tab and reset when you reload.
          </p>
          <Link className="demo-notice__link" to="/signup">
            Track your own cards
          </Link>
        </aside>
      }
    />
  );
}

export default DemoDashboard;
