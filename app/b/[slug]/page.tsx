import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Settings, Sparkles } from "lucide-react";
import { getBoardContext, getBoardPosts } from "@/lib/board";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Logo } from "@/components/logo";
import { BoardFeed } from "./board-feed";
import { SubmitPostDialog } from "./submit-post-dialog";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const ctx = await getBoardContext(slug);
  return { title: ctx ? ctx.board.name : "Board not found" };
}

export default async function PublicBoardPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const ctx = await getBoardContext(slug);
  if (!ctx) notFound();

  const { board, isOwner, isAuthenticated, votedPostIds } = ctx;
  const posts = await getBoardPosts(board.id);

  return (
    <div className="flex min-h-screen flex-col bg-grid">
      {/* Board header */}
      <header className="border-b bg-background/80 backdrop-blur">
        <div className="container flex h-16 items-center justify-between">
          <div className="flex items-center gap-3">
            <Logo className="h-6 w-6" />
            <div className="flex items-center gap-2">
              <h1 className="font-semibold">{board.name}</h1>
              {!board.is_public && <Badge variant="outline">Private</Badge>}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href={`/b/${slug}/changelog`}
              className="text-sm text-muted-foreground hover:text-foreground"
            >
              Changelog
            </Link>
            {isOwner && (
              <Link href={`/dashboard/boards/${board.id}`}>
                <Button variant="ghost" size="sm">
                  <Settings className="h-4 w-4" /> Manage
                </Button>
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="container max-w-3xl flex-1 py-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">Feedback</h2>
            <p className="text-sm text-muted-foreground">
              Vote on ideas or share your own.
            </p>
          </div>
          <SubmitPostDialog
            boardId={board.id}
            slug={slug}
            isAuthenticated={isAuthenticated}
          />
        </div>

        <BoardFeed
          slug={slug}
          boardId={board.id}
          initialPosts={posts}
          votedPostIds={votedPostIds}
          isAuthenticated={isAuthenticated}
          isOwner={isOwner}
        />
      </main>

      <footer className="border-t py-6">
        <div className="container flex items-center justify-center gap-1.5 text-sm text-muted-foreground">
          <Sparkles className="h-3.5 w-3.5" />
          Powered by{" "}
          <Link href="/" className="font-medium text-foreground hover:underline">
            Feedback Board
          </Link>
        </div>
      </footer>
    </div>
  );
}
