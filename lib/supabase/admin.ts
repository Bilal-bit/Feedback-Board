import { createClient as createSupabaseClient } from "@supabase/supabase-js";

/**
 * Service-role Supabase client. **Server-only.** Bypasses Row Level Security.
 *
 * Use this exclusively in trusted server contexts where RLS would otherwise
 * block a legitimate operation — specifically the Stripe webhook, which must
 * flip a company's plan without an authenticated user session.
 *
 * Never import this into a client component or expose the service-role key.
 */
export function createAdminClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY is not set");
  }
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    key,
    {
      auth: { persistSession: false, autoRefreshToken: false },
    },
  );
}
