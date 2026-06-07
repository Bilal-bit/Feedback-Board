"use client";

import { useActionState, useEffect, useRef, useTransition } from "react";
import { useFormStatus } from "react-dom";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { addComment, deleteComment, type CommentActionState } from "./actions";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { timeAgo } from "@/lib/utils";
import type { Comment } from "@/lib/types";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="sm" disabled={pending}>
      {pending ? "Posting…" : "Comment"}
    </Button>
  );
}

export function Comments({
  postId,
  slug,
  comments,
  currentUserId,
  isOwner,
}: {
  postId: string;
  slug: string;
  comments: Comment[];
  currentUserId: string | null;
  isOwner: boolean;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction] = useActionState<CommentActionState, FormData>(
    addComment,
    null,
  );

  useEffect(() => {
    if (state && "ok" in state) {
      formRef.current?.reset();
      router.refresh();
    } else if (state && "error" in state) {
      toast({ variant: "destructive", title: "Couldn't comment", description: state.error });
    }
  }, [state, router, toast]);

  return (
    <section className="space-y-6">
      <h2 className="text-sm font-semibold text-muted-foreground">
        {comments.length} comment{comments.length === 1 ? "" : "s"}
      </h2>

      {currentUserId ? (
        <form ref={formRef} action={formAction} className="space-y-2">
          <input type="hidden" name="post_id" value={postId} />
          <input type="hidden" name="slug" value={slug} />
          <Textarea
            name="body"
            placeholder="Add a comment…"
            rows={3}
            required
          />
          <div className="flex justify-end">
            <SubmitButton />
          </div>
        </form>
      ) : (
        <p className="rounded-lg border bg-muted/40 px-4 py-3 text-sm text-muted-foreground">
          Log in to join the conversation.
        </p>
      )}

      <ul className="space-y-4">
        {comments.map((c) => (
          <CommentItem
            key={c.id}
            comment={c}
            slug={slug}
            canDelete={isOwner || c.author_id === currentUserId}
          />
        ))}
      </ul>
    </section>
  );
}

function CommentItem({
  comment,
  slug,
  canDelete,
}: {
  comment: Comment;
  slug: string;
  canDelete: boolean;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();

  function onDelete() {
    startTransition(async () => {
      const res = await deleteComment(comment.id, comment.post_id, slug);
      if ("error" in res) {
        toast({ variant: "destructive", title: "Delete failed", description: res.error });
      } else {
        router.refresh();
      }
    });
  }

  return (
    <li className="rounded-lg border p-4">
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted-foreground">
          {timeAgo(comment.created_at)}
        </span>
        {canDelete && (
          <button
            onClick={onDelete}
            disabled={isPending}
            className="text-muted-foreground transition-colors hover:text-destructive disabled:opacity-50"
            title="Delete comment"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
      <p className="mt-1 whitespace-pre-wrap text-sm">{comment.body}</p>
    </li>
  );
}
