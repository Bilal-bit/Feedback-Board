"use client";

import { useActionState, useEffect } from "react";
import { useFormStatus } from "react-dom";
import { updateBoard, type BoardActionState } from "@/app/dashboard/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import type { Board } from "@/lib/types";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending ? "Saving…" : "Save changes"}
    </Button>
  );
}

export function BoardSettingsForm({ board }: { board: Board }) {
  const [state, formAction] = useActionState<BoardActionState, FormData>(
    updateBoard,
    null,
  );
  const { toast } = useToast();

  useEffect(() => {
    if (state === null) return;
    if (state.error) {
      toast({ variant: "destructive", title: "Couldn't save", description: state.error });
    }
  }, [state, toast]);

  return (
    <form action={formAction} className="space-y-5">
      <input type="hidden" name="id" value={board.id} />

      <div className="space-y-2">
        <Label htmlFor="name">Board name</Label>
        <Input id="name" name="name" defaultValue={board.name} required />
      </div>

      <div className="space-y-2">
        <Label>Public URL</Label>
        <p className="text-sm text-muted-foreground">/b/{board.slug}</p>
      </div>

      <div className="flex items-center gap-3 rounded-lg border p-4">
        <input
          id="is_public"
          name="is_public"
          type="checkbox"
          defaultChecked={board.is_public}
          className="h-4 w-4 rounded border-input"
        />
        <div>
          <Label htmlFor="is_public">Public board</Label>
          <p className="text-sm text-muted-foreground">
            Anyone with the link can view and vote. Turn off to keep it private.
          </p>
        </div>
      </div>

      <SubmitButton />
    </form>
  );
}
