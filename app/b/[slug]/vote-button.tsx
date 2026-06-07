"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ChevronUp } from "lucide-react";
import { toggleVote } from "./actions";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

/**
 * Upvote control. Optimistically updates the local count/voted state, then
 * calls the server action. The displayed count is driven by `count`, which the
 * parent keeps live via Realtime; local optimism only nudges it between the
 * click and the next authoritative value.
 */
export function VoteButton({
  postId,
  slug,
  count,
  initialVoted,
  isAuthenticated,
  size = "md",
}: {
  postId: string;
  slug: string;
  count: number;
  initialVoted: boolean;
  isAuthenticated: boolean;
  size?: "sm" | "md";
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [voted, setVoted] = useState(initialVoted);
  const [optimisticDelta, setOptimisticDelta] = useState(0);
  const [isPending, startTransition] = useTransition();

  const displayCount = count + optimisticDelta;

  function onClick() {
    if (!isAuthenticated) {
      toast({
        title: "Log in to vote",
        description: "Create a free account to upvote feedback.",
      });
      router.push(`/login?redirect=/b/${slug}`);
      return;
    }

    // Optimistic flip
    const nextVoted = !voted;
    setVoted(nextVoted);
    setOptimisticDelta((d) => d + (nextVoted ? 1 : -1));

    startTransition(async () => {
      const res = await toggleVote(postId, slug);
      if ("error" in res) {
        // revert
        setVoted(voted);
        setOptimisticDelta((d) => d - (nextVoted ? 1 : -1));
        toast({ variant: "destructive", title: "Vote failed", description: res.error });
      } else {
        // Reconcile to server truth; Realtime/refresh will settle `count`.
        setVoted(res.voted);
        setOptimisticDelta(0);
        router.refresh();
      }
    });
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={isPending}
      aria-pressed={voted}
      className={cn(
        "flex shrink-0 flex-col items-center justify-center rounded-lg border transition-colors",
        size === "md" ? "h-14 w-12" : "h-11 w-10",
        voted
          ? "border-primary bg-primary/10 text-primary"
          : "border-input bg-background text-foreground hover:border-primary/50 hover:bg-accent",
        isPending && "opacity-60",
      )}
    >
      <ChevronUp
        className={cn(size === "md" ? "h-4 w-4" : "h-3.5 w-3.5")}
        strokeWidth={2.5}
      />
      <span className={cn("font-semibold", size === "md" ? "text-sm" : "text-xs")}>
        {Math.max(0, displayCount)}
      </span>
    </button>
  );
}
