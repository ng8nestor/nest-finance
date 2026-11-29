import { toRow } from "./cardRow.js";

// Sample cards for /demo, chosen so every dashboard feature has something to
// show (see demo.test.js). Issuers are invented.

// Calendar arithmetic, not days × 24h, which lands a day early across a DST
// change.
function dueIn(today, days) {
  const day = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate() + days,
  );
  const month = String(day.getMonth() + 1).padStart(2, "0");
  const date = String(day.getDate()).padStart(2, "0");
  return `${day.getFullYear()}-${month}-${date}`;
}

export function sampleCards(today = new Date()) {
  return [
    {
      id: "demo-travel",
      name: "Travel Rewards",
      issuer: "Harbor Bank",
      balance: 6840.25,
      apr_pct: 27.49,
      credit_limit: 12000,
      min_due: 205,
      due_date: dueIn(today, 9),
      created_at: "2026-01-04T15:00:00.000Z",
    },
    {
      id: "demo-cashback",
      name: "Everyday Cash Back",
      issuer: "Summit Credit Union",
      balance: 2315.6,
      apr_pct: 22.99,
      credit_limit: 5000,
      min_due: 69,
      due_date: dueIn(today, 16),
      created_at: "2026-01-03T15:00:00.000Z",
    },
    {
      // The "Balance growing" card: at 31.99% a month's interest on $1,180 is
      // about $31.46, more than the $25 minimum.
      id: "demo-store",
      name: "Department Store Card",
      issuer: "Meridian Retail Credit",
      balance: 1180,
      apr_pct: 31.99,
      credit_limit: 1500,
      min_due: 25,
      due_date: dueIn(today, 4),
      created_at: "2026-01-02T15:00:00.000Z",
    },
    {
      id: "demo-transfer",
      name: "Balance Transfer",
      issuer: "Northfield Federal",
      balance: 3900,
      apr_pct: 12.9,
      credit_limit: 8000,
      min_due: 78,
      due_date: null,
      created_at: "2026-01-01T15:00:00.000Z",
    },
  ];
}

// A card added or edited in the demo, shaped like the row Supabase would
// return: the same normalisation as the real write path (see cardRow.js),
// plus the fields the database would otherwise fill in.
export function toDemoCard(fields, { id, createdAt }) {
  return { id, ...toRow(fields), created_at: createdAt };
}
