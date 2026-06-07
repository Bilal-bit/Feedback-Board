"use client";

import { useTransition } from "react";
import { updatePostStatus } from "./actions";
import { useToast } from "@/hooks/use-toast";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { POST_STATUSES, STATUS_LABEL, type PostStatus } from "@/lib/types";

/** Inline status changer shown to the board owner on each post. */
export function OwnerStatusSelect({
  postId,
  slug,
  status,
}: {
  postId: string;
  slug: string;
  status: PostStatus;
}) {
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();

  function onChange(value: string) {
    const next = value as PostStatus;
    if (next === status) return;
    startTransition(async () => {
      const res = await updatePostStatus(postId, next, slug);
      if ("error" in res) {
        toast({
          variant: "destructive",
          title: "Couldn't update status",
          description: res.error,
        });
      } else {
        toast({ title: "Status updated", description: STATUS_LABEL[next] });
      }
    });
  }

  return (
    <Select value={status} onValueChange={onChange} disabled={isPending}>
      <SelectTrigger className="h-7 w-[140px] text-xs">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {POST_STATUSES.map((s) => (
          <SelectItem key={s} value={s} className="text-xs">
            {STATUS_LABEL[s]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
