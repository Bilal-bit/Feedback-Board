"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type AuthState = { error: string } | null;

/** Sign in with email + password. */
export async function login(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const redirectTo = String(formData.get("redirect") ?? "/dashboard");

  if (!email || !password) {
    return { error: "Email and password are required." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/", "layout");
  redirect(redirectTo);
}

/**
 * Sign up with email + password. On success we provision the user's first
 * company so the dashboard always has a tenant to work with.
 */
export async function signup(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const companyName =
    String(formData.get("company") ?? "").trim() || "My Company";

  if (!email || !password) {
    return { error: "Email and password are required." };
  }
  if (password.length < 6) {
    return { error: "Password must be at least 6 characters." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({ email, password });

  if (error) {
    return { error: error.message };
  }

  // If email confirmation is disabled (default for local dev), a session
  // exists immediately and we can create the company as the new user.
  if (data.session && data.user) {
    const { error: companyError } = await supabase.from("companies").insert({
      name: companyName,
      owner_id: data.user.id,
    });
    if (companyError) {
      return { error: `Account created, but: ${companyError.message}` };
    }
    revalidatePath("/", "layout");
    redirect("/dashboard");
  }

  // Email confirmation is enabled — tell the user to check their inbox. The
  // company is provisioned lazily on first dashboard load (see dashboard).
  redirect("/login?confirm=1");
}

/** Sign out and return to the landing page. */
export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/");
}
