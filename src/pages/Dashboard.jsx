import { useCards } from "../hooks/useCards.js";
import DebtCommandCenter from "../components/DebtCommandCenter.jsx";
import PayoffStrategy from "../components/PayoffStrategy.jsx";
import CardList from "../components/CardList.jsx";
import PayoffSimulator from "../components/PayoffSimulator.jsx";
import { usePayoffStrategy } from "../hooks/usePayoffStrategy.js";
import { orderCards } from "../lib/payoff.js";
import "./Dashboard.css";

// Layout for /dashboard (Supabase cards) and /demo (sample cards). cardsState
// has useCards()'s shape.
export function DashboardView({ cardsState, notice = null }) {
  const {
    cards,
    loading,
    error: cardsError,
    retry,
    create,
    update,
    remove,
  } = cardsState;

  // Strategy lives on the page because the toggle and the list both need it.
  const [strategy, setStrategy] = usePayoffStrategy();

  // Only the list gets the ordered copy; the summary's totals don't depend on
  // order.
  const ordered = orderCards(cards, strategy);

  return (
    <main className="dashboard">
      <h1 className="dashboard__title">Dashboard</h1>

      {notice}

      <DebtCommandCenter cards={cards} loading={loading} error={cardsError} />

      <PayoffStrategy
        cards={cards}
        loading={loading}
        error={cardsError}
        strategy={strategy}
        onChange={setStrategy}
      />

      <CardList
        cards={ordered}
        loading={loading}
        error={cardsError}
        onRetry={retry}
        onCreate={create}
        onUpdate={update}
        onDelete={remove}
      />

      <PayoffSimulator
        cards={cards}
        loading={loading}
        error={cardsError}
        strategy={strategy}
      />
    </main>
  );
}

// The page at "/dashboard", rendered only inside <ProtectedRoute>: the same
// layout, fed by the signed-in user's cards.
function Dashboard() {
  return <DashboardView cardsState={useCards()} />;
}

export default Dashboard;
