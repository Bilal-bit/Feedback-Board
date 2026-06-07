"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type CommentActionState = { error: string } | { ok: true } | null;

/** Add a comment to a post. Requires authentication; RLS enforces ownership. */
export async function addComment(
  _prev: CommentActionState,
  formData: FormData,
): Promise<CommentActionState> {
  const postId = String(formData.get("post_id") ?? "");
  const slug = String(formData.get("slug") ?? "");
  const body = String(formData.get("body") ?? "").trim();

  if (!postId || !body) return { error: "Comment can't be empty." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You must be logged in to comment." };

  const { error } = await supabase.from("comments").insert({
    post_id: postId,
    author_id: user.id,
    body,
  });

  if (error) return { error: error.message };

  revalidatePath(`/b/${slug}/${postId}`);
  return { ok: true };
}

/** Delete a comment. Author or board owner only (enforced by RLS). */
export async function deleteComment(
  commentId: string,
  postId: string,
  slug: string,
): Promise<{ ok: true } | { error: string }> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("comments")
    .delete()
    .eq("id", commentId);
  if (error) return { error: error.message };
  revalidatePath(`/b/${slug}/${postId}`);
  return { ok: true };
}
