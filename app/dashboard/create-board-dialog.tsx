"use client";

import { useActionState, useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import { Plus } from "lucide-react";
import { createBoard, type BoardActionState } from "./actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending ? "Creating…" : "Create board"}
    </Button>
  );
}

export function CreateBoardDialog({
  canCreate,
}: {
  canCreate: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [state, formAction] = useActionState<BoardActionState, FormData>(
    createBoard,
    null,
  );

  // The server action redirects on success; if it returns (error) we keep the
  // dialog open. Nothing to close manually because success navigates away.
  useEffect(() => {
    if (state === null) return;
  }, [state]);

  if (!canCreate) {
    return (
      <Link href="/dashboard/billing">
        <Button>
          <Plus /> Upgrade to add boards
        </Button>
      </Link>
    );
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus /> New board
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form action={formAction}>
          <DialogHeader>
            <DialogTitle>Create a board</DialogTitle>
            <DialogDescription>
              A board collects feedback for one product or area. Its name
              becomes a public URL.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-4">
            <Label htmlFor="name">Board name</Label>
            <Input
              id="name"
              name="name"
              placeholder="Product Roadmap"
              required
              autoFocus
            />
            {state?.error && (
              <p className="text-sm text-destructive">{state.error}</p>
            )}
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <SubmitButton />
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
