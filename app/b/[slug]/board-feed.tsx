"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MessageSquare } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { VoteButton } from "./vote-button";
import { StatusBadge } from "@/components/status-badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { OwnerStatusSelect } from "./owner-status-select";
import { POST_STATUSES, STATUS_LABEL, type Post, type PostStatus } from "@/lib/types";
import { timeAgo } from "@/lib/utils";

type SortKey = "votes" | "newest";
type StatusFilter = PostStatus | "all";

export function BoardFeed({
  slug,
  boardId,
  initialPosts,
  votedPostIds,
  isAuthenticated,
  isOwner,
}: {
  slug: string;
  boardId: string;
  initialPosts: Post[];
  votedPostIds: string[];
  isAuthenticated: boolean;
  isOwner: boolean;
}) {
  const router = useRouter();
  const [posts, setPosts] = useState<Post[]>(initialPosts);
  const [status, setStatus] = useState<StatusFilter>("all");
  const [sort, setSort] = useState<SortKey>("votes");

  // Keep local posts in sync when the server component re-renders (e.g. after
  // a new post is submitted and the route revalidates).
  useEffect(() => {
    setPosts(initialPosts);
  }, [initialPosts]);

  // ── Realtime: live vote counts + status changes across tabs ──
  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`board-posts-${slug}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "posts",
          filter: `board_id=eq.${boardId}`,
        },
        (payload) => {
          const updated = payload.new as Post;
          setPosts((prev) =>
            prev.map((p) =>
              p.id === updated.id
                ? { ...p, vote_count: updated.vote_count, status: updated.status }
                : p,
            ),
          );
        },
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "posts",
          filter: `board_id=eq.${boardId}`,
        },
        () => {
          // A new post arrived on this board elsewhere; pull the list.
          router.refresh();
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [slug, boardId, router]);

  const voted = useMemo(() => new Set(votedPostIds), [votedPostIds]);

  const visible = useMemo(() => {
    let list = posts;
    if (status !== "all") list = list.filter((p) => p.status === status);
    list = [...list].sort((a, b) =>
      sort === "votes"
        ? b.vote_count - a.vote_count
        : new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
    );
    return list;
  }, [posts, status, sort]);

  return (
    <div className="space-y-4">
      {/* Controls */}
      <div className="flex flex-wrap items-center gap-3">
        <Select value={status} onValueChange={(v) => setStatus(v as StatusFilter)}>
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="Filter status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {POST_STATUSES.map((s) => (
              <SelectItem key={s} value={s}>
                {STATUS_LABEL[s]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={sort} onValueChange={(v) => setSort(v as SortKey)}>
          <SelectTrigger className="w-[140px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="votes">Top voted</SelectItem>
            <SelectItem value="newest">Newest</SelectItem>
          </SelectContent>
        </Select>

        <span className="ml-auto text-sm text-muted-foreground">
          {visible.length} post{visible.length === 1 ? "" : "s"}
        </span>
      </div>

      {/* List */}
      {visible.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed py-16 text-center">
          <MessageSquare className="h-6 w-6 text-muted-foreground" />
          <p className="font-medium">No posts yet</p>
          <p className="text-sm text-muted-foreground">
            Be the first to share an idea.
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {visible.map((post) => (
            <li key={post.id}>
              <div className="flex gap-4 rounded-xl border bg-card p-4 transition-colors hover:border-primary/30">
                <VoteButton
                  postId={post.id}
                  slug={slug}
                  count={post.vote_count}
                  initialVoted={voted.has(post.id)}
                  isAuthenticated={isAuthenticated}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <Link
                      href={`/b/${slug}/${post.id}`}
                      className="font-medium hover:underline"
                    >
                      {post.title}
                    </Link>
                    {isOwner ? (
                      <OwnerStatusSelect
                        postId={post.id}
                        slug={slug}
                        status={post.status}
                      />
                    ) : (
                      <StatusBadge status={post.status} />
                    )}
                  </div>
                  {post.description && (
                    <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                      {post.description}
                    </p>
                  )}
                  <p className="mt-2 text-xs text-muted-foreground">
                    {timeAgo(post.created_at)}
                  </p>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
