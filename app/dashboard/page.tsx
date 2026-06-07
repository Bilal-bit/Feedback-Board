import Link from "next/link";
import { ArrowUpRight, MessageSquare, Settings, Sparkles } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getCurrentCompany, FREE_PLAN_BOARD_LIMIT } from "@/lib/data";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CreateBoardDialog } from "./create-board-dialog";
import type { Board } from "@/lib/types";

export const metadata = { title: "Dashboard" };

type BoardRow = Board & { posts: { count: number }[] };

export default async function DashboardPage() {
  const company = await getCurrentCompany();
  if (!company) {
    // Middleware should prevent this, but guard anyway.
    return (
      <p className="text-muted-foreground">Unable to load your company.</p>
    );
  }

  const supabase = await createClient();
  const { data: boards } = await supabase
    .from("boards")
    .select("*, posts(count)")
    .eq("company_id", company.id)
    .order("created_at", { ascending: true })
    .returns<BoardRow[]>();

  const boardList = boards ?? [];
  const isPro = company.plan === "pro";
  const canCreate = isPro || boardList.length < FREE_PLAN_BOARD_LIMIT;

  return (
    <div className="space-y-10">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight">
              {company.name}
            </h1>
            <Badge variant={isPro ? "default" : "secondary"}>
              {isPro ? "Pro" : "Free"}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {boardList.length} board{boardList.length === 1 ? "" : "s"}
            {!isPro && ` · ${FREE_PLAN_BOARD_LIMIT} on the free plan`}
          </p>
        </div>
        <CreateBoardDialog canCreate={canCreate} />
      </div>

      {/* Boards */}
      {boardList.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {boardList.map((board) => {
            const postCount = board.posts?.[0]?.count ?? 0;
            return (
              <Card key={board.id} className="flex flex-col">
                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="truncate">{board.name}</CardTitle>
                    {!board.is_public && (
                      <Badge variant="outline">Private</Badge>
                    )}
                  </div>
                  <CardDescription className="truncate">
                    /b/{board.slug}
                  </CardDescription>
                </CardHeader>
                <CardContent className="mt-auto flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                    <MessageSquare className="h-4 w-4" />
                    {postCount} post{postCount === 1 ? "" : "s"}
                  </span>
                  <div className="flex gap-1">
                    <Link href={`/dashboard/boards/${board.id}`}>
                      <Button variant="ghost" size="icon" title="Settings">
                        <Settings className="h-4 w-4" />
                      </Button>
                    </Link>
                    <Link href={`/b/${board.slug}`} target="_blank">
                      <Button variant="ghost" size="icon" title="View public board">
                        <ArrowUpRight className="h-4 w-4" />
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Billing teaser */}
      {!isPro && (
        <Card className="border-primary/20 bg-primary/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Sparkles className="h-4 w-4 text-primary" />
              Upgrade to Pro
            </CardTitle>
            <CardDescription>
              Unlimited boards and room to grow. Manage your plan in billing.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/dashboard/billing">
              <Button>View billing</Button>
            </Link>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function EmptyState() {
  return (
    <Card className="border-dashed">
      <CardContent className="flex flex-col items-center gap-3 py-16 text-center">
        <div className="rounded-full bg-secondary p-3">
          <MessageSquare className="h-6 w-6 text-muted-foreground" />
        </div>
        <div>
          <p className="font-medium">No boards yet</p>
          <p className="text-sm text-muted-foreground">
            Create your first board to start collecting feedback.
          </p>
        </div>
        <CreateBoardDialog canCreate />
      </CardContent>
    </Card>
  );
}
