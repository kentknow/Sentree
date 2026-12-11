import { createBrowserClient } from "@supabase/ssr";

// Browser-side Supabase client. Uses the public anon key; what each user can
// read or change is decided by the row-level security policies in Supabase.
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
