// Pure, so the demo normalises edits exactly as the real write path does.

// Explicit copy so stray fields never reach the table; blank optional text
// becomes null. See docs/NOTES.md#n200.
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
