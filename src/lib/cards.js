import { supabase } from "./supabase.js";
import { describeCardError } from "./cardErrors.js";
import { toRow } from "./cardRow.js";

// Every read and write of credit_cards. Returns { data, error } with error as a
// display-ready sentence; user_id is filled by the database (default
// auth.uid()), never sent. See docs/NOTES.md#n201.

// Explicit columns rather than select("*"); user_id is never returned.
const COLUMNS =
  "id, name, issuer, balance, apr_pct, credit_limit, min_due, due_date, created_at";

// No user_id filter: RLS adds it inside Postgres, where the browser can't
// remove it.
export async function listCards() {
  const { data, error } = await supabase
    .from("credit_cards")
    .select(COLUMNS)
    .order("created_at", { ascending: false });

  if (error) return { cards: [], error: describeCardError(error) };

  // `data` is [] for a user with no cards — an empty list, not an error, and
  // the caller's empty state depends on being able to tell those apart.
  return { cards: data, error: null };
}

// Select the row back to get the database-filled fields.
export async function createCard(fields) {
  const { data, error } = await supabase
    .from("credit_cards")
    .insert(toRow(fields))
    .select(COLUMNS)
    .single();

  if (error) return { card: null, error: describeCardError(error) };

  return { card: data, error: null };
}

// .single() turns "matched no row" into an error instead of a silent success.
export async function updateCard(id, fields) {
  const { data, error } = await supabase
    .from("credit_cards")
    .update(toRow(fields))
    .eq("id", id)
    .select(COLUMNS)
    .single();

  if (error) return { card: null, error: describeCardError(error) };

  return { card: data, error: null };
}

// .select().single() distinguishes "deleted" from "nothing was there".
export async function deleteCard(id) {
  const { error } = await supabase
    .from("credit_cards")
    .delete()
    .eq("id", id)
    .select("id")
    .single();

  return { error: error ? describeCardError(error) : null };
}
