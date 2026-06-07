import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Board, Post } from "@/lib/types";

export interface BoardContext {
  board: Board;
  isOwner: boolean;
  isAuthenticated: boolean;
  /** Post ids the current viewer has upvoted (empty when anonymous). */
  votedPostIds: string[];
}

/**
 * Loads a board by slug along with the viewer's relationship to it. Returns
 * null when the board doesn't exist or isn't visible to the viewer (RLS hides
 * private boards from non-owners). Does NOT load posts — callers fetch those
 * separately so they can scope the query (e.g. only `done` for the changelog).
 */
export async function getBoardContext(
  slug: string,
): Promise<BoardContext | null> {
  const supabase = await createClient();

  const { data: board } = await supabase
    .from("boards")
    .select("*")
    .eq("slug", slug)
    .maybeSingle<Board>();

  if (!board) return null;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  let isOwner = false;
  let votedPostIds: string[] = [];

  if (user) {
    const { data: company } = await supabase
      .from("companies")
      .select("id")
      .eq("id", board.company_id)
      .eq("owner_id", user.id)
      .maybeSingle();
    isOwner = !!company;

    const { data: votes } = await supabase
      .from("votes")
      .select("post_id")
      .eq("user_id", user.id);
    votedPostIds = (votes ?? []).map((v) => v.post_id);
  }

  return {
    board,
    isOwner,
    isAuthenticated: !!user,
    votedPostIds,
  };
}

/** Load all posts for a board, optionally filtered to one status. */
export async function getBoardPosts(
  boardId: string,
  status?: Post["status"],
): Promise<Post[]> {
  const supabase = await createClient();
  let query = supabase
    .from("posts")
    .select("*")
    .eq("board_id", boardId)
    .order("vote_count", { ascending: false });
  if (status) query = query.eq("status", status);
  const { data } = await query.returns<Post[]>();
  return data ?? [];
}
