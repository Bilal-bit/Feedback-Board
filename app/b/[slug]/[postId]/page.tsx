import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { getBoardContext } from "@/lib/board";
import { createClient } from "@/lib/supabase/server";
import { Logo } from "@/components/logo";
import { StatusBadge } from "@/components/status-badge";
import { OwnerStatusSelect } from "@/app/b/[slug]/owner-status-select";
import { VoteButton } from "@/app/b/[slug]/vote-button";
import { DeletePostButton } from "./delete-post-button";
import { Comments } from "./comments";
import { timeAgo } from "@/lib/utils";
import type { Comment, Post } from "@/lib/types";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; postId: string }>;
}): Promise<Metadata> {
  const { postId } = await params;
  const supabase = await createClient();
  const { data } = await supabase
    .from("posts")
    .select("title")
    .eq("id", postId)
    .maybeSingle<{ title: string }>();
  return { title: data?.title ?? "Post" };
}

export default async function PostDetailPage({
  params,
}: {
  params: Promise<{ slug: string; postId: string }>;
}) {
  const { slug, postId } = await params;

  const ctx = await getBoardContext(slug);
  if (!ctx) notFound();
  const { board, isOwner, isAuthenticated, votedPostIds } = ctx;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: post } = await supabase
    .from("posts")
    .select("*")
    .eq("id", postId)
    .eq("board_id", board.id)
    .maybeSingle<Post>();

  if (!post) notFound();

  const { data: comments } = await supabase
    .from("comments")
    .select("*")
    .eq("post_id", postId)
    .order("created_at", { ascending: true })
    .returns<Comment[]>();

  const canDeletePost = isOwner || (user?.id && post.author_id === user.id);

  return (
    <div className="flex min-h-screen flex-col bg-grid">
      <header className="border-b bg-background/80 backdrop-blur">
        <div className="container flex h-16 items-center gap-3">
          <Logo className="h-6 w-6" />
          <Link href={`/b/${slug}`} className="font-semibold hover:underline">
            {board.name}
          </Link>
        </div>
      </header>

      <main className="container max-w-3xl flex-1 py-8">
        <Link
          href={`/b/${slug}`}
          className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> All feedback
        </Link>

        <article className="flex gap-5">
          <VoteButton
            postId={post.id}
            slug={slug}
            count={post.vote_count}
            initialVoted={votedPostIds.includes(post.id)}
            isAuthenticated={isAuthenticated}
          />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <h1 className="text-2xl font-semibold tracking-tight">
                {post.title}
              </h1>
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
            <p className="mt-1 text-xs text-muted-foreground">
              {timeAgo(post.created_at)}
            </p>
            {post.description ? (
              <p className="mt-4 whitespace-pre-wrap leading-relaxed">
                {post.description}
              </p>
            ) : (
              <p className="mt-4 text-sm italic text-muted-foreground">
                No additional details provided.
              </p>
            )}
            {canDeletePost && (
              <div className="mt-4">
                <DeletePostButton postId={post.id} slug={slug} />
              </div>
            )}
          </div>
        </article>

        <hr className="my-8" />

        <Comments
          postId={post.id}
          slug={slug}
          comments={comments ?? []}
          currentUserId={user?.id ?? null}
          isOwner={isOwner}
        />
      </main>
    </div>
  );
}
