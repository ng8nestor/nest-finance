// One client for the app: it owns the session tokens and the refresh timer. The
// anon key is publishable; access is governed by RLS. See docs/NOTES.md#n259.

import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Fail at startup with a named error, not an opaque one at first login.
if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    "Missing Supabase environment variables. Copy .env.example to .env.local, " +
      "fill in VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY, then restart the dev server.",
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
