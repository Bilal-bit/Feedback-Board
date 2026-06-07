"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentCompany, FREE_PLAN_BOARD_LIMIT } from "@/lib/data";
import { slugify } from "@/lib/utils";

export type BoardActionState = { error: string } | null;

/**
 * Create a board for the current user's company. Enforces the free-plan limit
 * server-side (the UI also hides the button, but never trust the client).
 */
export async function createBoard(
  _prev: BoardActionState,
  formData: FormData,
): Promise<BoardActionState> {
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return { error: "Board name is required." };

  const company = await getCurrentCompany();
  if (!company) return { error: "Not authenticated." };

  const supabase = await createClient();

  // Plan enforcement: free plan may have at most FREE_PLAN_BOARD_LIMIT boards.
  const { count } = await supabase
    .from("boards")
    .select("id", { count: "exact", head: true })
    .eq("company_id", company.id);

  if (
    company.plan === "free" &&
    (count ?? 0) >= FREE_PLAN_BOARD_LIMIT
  ) {
    return {
      error:
        "Free plan is limited to 1 board. Upgrade to Pro to create more.",
    };
  }

  // Build a unique slug.
  const base = slugify(name) || "board";
  let slug = base;
  for (let i = 0; i < 50; i++) {
    const { data: clash } = await supabase
      .from("boards")
      .select("id")
      .eq("slug", slug)
      .maybeSingle();
    if (!clash) break;
    slug = `${base}-${i + 2}`;
  }

  const { error } = await supabase.from("boards").insert({
    company_id: company.id,
    name,
    slug,
  });

  if (error) return { error: error.message };

  revalidatePath("/dashboard");
  redirect("/dashboard");
}

/** Update a board's name / public visibility. Owner-only via RLS. */
export async function updateBoard(
  _prev: BoardActionState,
  formData: FormData,
): Promise<BoardActionState> {
  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const isPublic = formData.get("is_public") === "on";
  if (!id || !name) return { error: "Board name is required." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("boards")
    .update({ name, is_public: isPublic })
    .eq("id", id);

  if (error) return { error: error.message };

  revalidatePath("/dashboard");
  revalidatePath(`/dashboard/boards/${id}`);
  return null;
}

/** Delete a board (cascades to posts/votes/comments). Owner-only via RLS. */
export async function deleteBoard(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const supabase = await createClient();
  await supabase.from("boards").delete().eq("id", id);

  revalidatePath("/dashboard");
  redirect("/dashboard");
}
