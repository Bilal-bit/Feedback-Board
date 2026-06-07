"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { PostStatus } from "@/lib/types";

export type PostActionState = { error: string } | { ok: true } | null;

/** Submit a new feedback post on a public board. Requires authentication. */
export async function createPost(
  _prev: PostActionState,
  formData: FormData,
): Promise<PostActionState> {
  const boardId = String(formData.get("board_id") ?? "");
  const slug = String(formData.get("slug") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();

  if (!boardId || !title) return { error: "A title is required." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You must be logged in to submit feedback." };

  const { error } = await supabase.from("posts").insert({
    board_id: boardId,
    author_id: user.id,
    title,
    description: description || null,
  });

  if (error) return { error: error.message };

  revalidatePath(`/b/${slug}`);
  return { ok: true };
}

/**
 * Toggle the current user's vote on a post. Insert if absent, delete if
 * present. The vote_count trigger keeps posts.vote_count accurate; Realtime
 * propagates the change to other open tabs.
 */
export async function toggleVote(
  postId: string,
  slug: string,
): Promise<{ voted: boolean } | { error: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You must be logged in to vote." };

  const { data: existing } = await supabase
    .from("votes")
    .select("id")
    .eq("post_id", postId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase.from("votes").delete().eq("id", existing.id);
    if (error) return { error: error.message };
    revalidatePath(`/b/${slug}`);
    return { voted: false };
  }

  const { error } = await supabase
    .from("votes")
    .insert({ post_id: postId, user_id: user.id });
  if (error) return { error: error.message };
  revalidatePath(`/b/${slug}`);
  return { voted: true };
}

/** Board-owner-only: change a post's status. Enforced by RLS + DB trigger. */
export async function updatePostStatus(
  postId: string,
  status: PostStatus,
  slug: string,
): Promise<{ ok: true } | { error: string }> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("posts")
    .update({ status })
    .eq("id", postId);

  if (error) return { error: error.message };
  revalidatePath(`/b/${slug}`);
  return { ok: true };
}

/** Author-or-owner: delete a post. Enforced by RLS. */
export async function deletePost(
  postId: string,
  slug: string,
): Promise<{ ok: true } | { error: string }> {
  const supabase = await createClient();
  const { error } = await supabase.from("posts").delete().eq("id", postId);
  if (error) return { error: error.message };
  revalidatePath(`/b/${slug}`);
  return { ok: true };
}
