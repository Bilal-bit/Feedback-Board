import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getCurrentCompany } from "@/lib/data";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { BoardSettingsForm } from "./board-settings-form";
import { DeleteBoardButton } from "./delete-board-button";
import type { Board } from "@/lib/types";

export const metadata = { title: "Board settings" };

export default async function BoardSettingsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const company = await getCurrentCompany();
  if (!company) notFound();

  const supabase = await createClient();
  const { data: board } = await supabase
    .from("boards")
    .select("*")
    .eq("id", id)
    .eq("company_id", company.id) // ownership; RLS also enforces this
    .maybeSingle<Board>();

  if (!board) notFound();

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <div className="flex items-center justify-between">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Back to dashboard
        </Link>
        <Link href={`/b/${board.slug}`} target="_blank">
          <Button variant="outline" size="sm">
            View public board <ArrowUpRight className="h-4 w-4" />
          </Button>
        </Link>
      </div>

      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          {board.name}
        </h1>
        <p className="text-sm text-muted-foreground">Board settings</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">General</CardTitle>
          <CardDescription>
            Update the board name and visibility.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <BoardSettingsForm board={board} />
        </CardContent>
      </Card>

      <Card className="border-destructive/30">
        <CardHeader>
          <CardTitle className="text-base text-destructive">
            Danger zone
          </CardTitle>
          <CardDescription>
            Deleting a board permanently removes all of its posts, votes, and
            comments. This cannot be undone.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <DeleteBoardButton boardId={board.id} boardName={board.name} />
        </CardContent>
      </Card>
    </div>
  );
}
