// The one definition of what a card row looks like on its way into storage.
//
// Split out of lib/cards.js so that the demo, which keeps its cards in memory
// instead of in Supabase, normalises an edited card exactly the way the real
// write path does. It imports nothing, which is also what lets it be tested
// without a Supabase client.

// Builds the row payload from a caller's fields, one property at a time.
//
// The explicit copy is the point. Spreading the caller's object straight into
// the request would let anything it happens to be carrying — a user_id, an id,
// a leftover form key like `confirmDelete` — travel to the database, where an
// unknown column is an error and a known one is worse. Listing the fields means
// only these fields can ever be written.
//
// Text is trimmed, and an empty issuer becomes null rather than "". The column
// is nullable precisely so "no issuer recorded" has a representation; an empty
// string would be a second way to say the same thing, and every reader would
// then have to handle both. due_date is nulled the same way, for the same
// reason — and because Postgres rejects "" as a date outright, so the empty
// string is not merely redundant here, it is an error waiting to be sent.
//
// The numeric fields are passed through as given. Callers validate before they
// get here (see components/CardForm.jsx); coercing in this layer would turn a
// blank field into a confident 0, which is a far worse outcome than the error a
// blank field earns.
export function toRow(fields) {
  return {
    name: fields.name.trim(),
    issuer: fields.issuer?.trim() ? fields.issuer.trim() : null,
    balance: fields.balance,
    apr_pct: fields.apr_pct,
    credit_limit: fields.credit_limit,
    min_due: fields.min_due,
    // An <input type="date"> hands over "YYYY-MM-DD" — already the wire format
    // Postgres wants for a `date`, so there is nothing to convert. Optional, so
    // an untouched field goes across as null.
    due_date: fields.due_date?.trim() ? fields.due_date.trim() : null,
  };
}
