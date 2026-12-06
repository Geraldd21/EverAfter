
import { createClient } from "@supabase/supabase-js";

// Supabase project credentials
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  throw new Error("Missing Supabase environment variables");
}

// Connect to Supabase
export const supabase = createClient(
  supabaseUrl,
  supabaseKey
);
