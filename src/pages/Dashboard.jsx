import { useCards } from "../hooks/useCards.js";
import DebtCommandCenter from "../components/DebtCommandCenter.jsx";
import PayoffStrategy from "../components/PayoffStrategy.jsx";
import CardList from "../components/CardList.jsx";
import PayoffSimulator from "../components/PayoffSimulator.jsx";
import { usePayoffStrategy } from "../hooks/usePayoffStrategy.js";
import { orderCards } from "../lib/payoff.js";
import "./Dashboard.css";

// The dashboard's layout, given the cards and the ways to change them.
//
// Split from where the cards come from so the same screen can run on two
// sources: the signed-in user's rows from Supabase (Dashboard, below) and the
// in-memory sample set at /demo (pages/DemoDashboard.jsx). `cardsState` is the
// object useCards() returns; useDemoCards() returns the same shape.
//
// `notice` is an optional element rendered under the title — the demo uses it
// to say the figures are sample data.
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

  // Which order the list is in, remembered between visits — see
  // hooks/usePayoffStrategy.js for why that lives in localStorage rather than
  // in a table. It is state on the page rather than inside either component
  // below because both need it: the toggle shows it, and the list is sorted by
  // it. Owning it here is what stops those two from being able to disagree.
  const [strategy, setStrategy] = usePayoffStrategy();

  // The same rows the summary is adding up, in payoff order. A copy — see the
  // note in lib/finance.js on why neither sort touches the array the hook is
  // holding.
  //
  // Only the list is given the ordered copy. The summary above totals every
  // card and the order of a sum is not a thing, so handing it the sorted array
  // would suggest it depended on something it does not.
  const ordered = orderCards(cards, strategy);

  return (
    <main className="dashboard">
      {/* The page's own title, not the cards' — the section below names itself,
          and two headings both reading "Your cards" would be one heading and an
          echo.

          No wordmark above it any more. The persistent header carries the mark
          on every screen now, and a second one here would be the same brand
          twice in the top two hundred pixels of the page. */}
      <h1 className="dashboard__title">Dashboard</h1>

      {notice}

      {/* Above the list, and first on the page after its title, because it is
          the answer to the question someone opens this screen with. The list
          below is the detail behind it.

          Both sections are handed the same loading and error state rather than
          this page rendering one spinner over the pair of them. They are the
          same request, but they are not the same statement: the list says "we
          are still fetching your cards" and the summary says "we are still
          adding up what they cost", and a single generic message in place of
          both would be less true than either. */}
      <DebtCommandCenter cards={cards} loading={loading} error={cardsError} />

      {/* Between the two, because it belongs to both: it is a decision made
          about the figure above and answered by the order of the list below.
          It renders nothing until there are at least two cards to put in an
          order — see the component. */}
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

      {/* Below the list, because it is the only thing on this page that is not
          a fact. The panels above report what is true — what the debt costs,
          what the cards are, which order to pay them in — and this one asks a
          question about it, which is a thing to do after reading them rather
          than instead of it.

          It takes the strategy but not a setter: the choice is made once, by
          the control above, and a second place to change it would be two
          controls for one preference. The extra payment it does own is state
          of its own — see the component on why that one is not lifted. */}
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
