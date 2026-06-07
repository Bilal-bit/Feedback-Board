import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Company } from "@/lib/types";

/**
 * Returns the signed-in user's company, creating a default one if none exists
 * (covers the email-confirmation signup path where the company couldn't be
 * created at sign-up time). Returns null if there is no authenticated user.
 */
export async function getCurrentCompany(): Promise<Company | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: existing } = await supabase
    .from("companies")
    .select("*")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (existing) return existing as Company;

  // Lazy-provision a company on first authenticated visit.
  const defaultName =
    (user.user_metadata?.company as string | undefined) ||
    user.email?.split("@")[0] ||
    "My Company";

  const { data: created, error } = await supabase
    .from("companies")
    .insert({ name: defaultName, owner_id: user.id })
    .select("*")
    .single();

  if (error) return null;
  return created as Company;
}

export const FREE_PLAN_BOARD_LIMIT = 1;
