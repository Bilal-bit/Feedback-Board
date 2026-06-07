"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { createPost, type PostActionState } from "./actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending ? "Submitting…" : "Submit feedback"}
    </Button>
  );
}

export function SubmitPostDialog({
  boardId,
  slug,
  isAuthenticated,
}: {
  boardId: string;
  slug: string;
  isAuthenticated: boolean;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction] = useActionState<PostActionState, FormData>(
    createPost,
    null,
  );

  useEffect(() => {
    if (state && "ok" in state) {
      setOpen(false);
      formRef.current?.reset();
      toast({ title: "Thanks!", description: "Your feedback was posted." });
      router.refresh();
    }
  }, [state, router, toast]);

  if (!isAuthenticated) {
    return (
      <Button
        onClick={() => router.push(`/login?redirect=/b/${slug}`)}
      >
        <Plus /> Submit feedback
      </Button>
    );
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus /> Submit feedback
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form ref={formRef} action={formAction}>
          <input type="hidden" name="board_id" value={boardId} />
          <input type="hidden" name="slug" value={slug} />
          <DialogHeader>
            <DialogTitle>Share your feedback</DialogTitle>
            <DialogDescription>
              Suggest a feature or improvement. Others can upvote it.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="title">Title</Label>
              <Input
                id="title"
                name="title"
                placeholder="Add dark mode"
                required
                autoFocus
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Details (optional)</Label>
              <Textarea
                id="description"
                name="description"
                placeholder="Why would this help? Any context is useful."
                rows={4}
              />
            </div>
            {state && "error" in state && (
              <p className="text-sm text-destructive">{state.error}</p>
            )}
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <SubmitButton />
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
