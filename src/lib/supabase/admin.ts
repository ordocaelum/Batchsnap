import { createClient } from "@supabase/supabase-js";

/**
 * Service-role client for privileged server-side operations: storage writes,
 * credit ledger mutations, and Stripe webhook fulfillment.
 *
 * SERVER ONLY — never import from client components.
 */
export function createSupabaseAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    }
  );
}
