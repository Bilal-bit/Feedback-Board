import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { getBoardContext, getBoardPosts } from "@/lib/board";
import { Logo } from "@/components/logo";
import { timeAgo } from "@/lib/utils";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const ctx = await getBoardContext(slug);
  return { title: ctx ? `${ctx.board.name} — Changelog` : "Changelog" };
}

export default async function ChangelogPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const ctx = await getBoardContext(slug);
  if (!ctx) notFound();

  const { board } = ctx;
  const shipped = await getBoardPosts(board.id, "done");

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

      <main className="container max-w-2xl flex-1 py-8">
        <Link
          href={`/b/${slug}`}
          className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Back to board
        </Link>

        <div className="mb-8">
          <h1 className="text-2xl font-semibold tracking-tight">Changelog</h1>
          <p className="text-sm text-muted-foreground">
            Everything we&apos;ve shipped.
          </p>
        </div>

        {shipped.length === 0 ? (
          <div className="rounded-xl border border-dashed py-16 text-center text-sm text-muted-foreground">
            Nothing shipped yet — check back soon.
          </div>
        ) : (
          <ol className="space-y-4">
            {shipped.map((post) => (
              <li
                key={post.id}
                className="flex gap-3 rounded-xl border bg-card p-5"
              >
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                <div>
                  <Link
                    href={`/b/${slug}/${post.id}`}
                    className="font-medium hover:underline"
                  >
                    {post.title}
                  </Link>
                  {post.description && (
                    <p className="mt-1 text-sm text-muted-foreground">
                      {post.description}
                    </p>
                  )}
                  <p className="mt-2 text-xs text-muted-foreground">
                    Shipped · {timeAgo(post.created_at)} · {post.vote_count} votes
                  </p>
                </div>
              </li>
            ))}
          </ol>
        )}
      </main>
    </div>
  );
}
