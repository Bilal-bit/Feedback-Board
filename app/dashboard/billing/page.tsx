import Link from "next/link";
import { ArrowLeft, Check } from "lucide-react";
import { getCurrentCompany } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { startCheckout, openBillingPortal } from "./actions";

export const metadata = { title: "Billing" };

const PRO_FEATURES = [
  "Unlimited boards",
  "Unlimited posts & votes",
  "Live realtime updates",
  "Public changelog",
  "Status management",
];

export default async function BillingPage({
  searchParams,
}: {
  searchParams: Promise<{ checkout?: string }>;
}) {
  const { checkout } = await searchParams;
  const company = await getCurrentCompany();
  if (!company) {
    return <p className="text-muted-foreground">Unable to load billing.</p>;
  }

  const supabase = await createClient();
  const { count } = await supabase
    .from("boards")
    .select("id", { count: "exact", head: true })
    .eq("company_id", company.id);

  const isPro = company.plan === "pro";

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> Back to dashboard
      </Link>

      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Billing</h1>
        <p className="text-sm text-muted-foreground">
          Manage your plan and subscription.
        </p>
      </div>

      {checkout === "success" && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          🎉 You&apos;re on Pro now. It may take a moment to reflect — refresh
          if needed.
        </div>
      )}
      {checkout === "cancelled" && (
        <div className="rounded-lg border bg-muted/40 px-4 py-3 text-sm text-muted-foreground">
          Checkout cancelled. No charge was made.
        </div>
      )}

      {/* Current plan */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base">Current plan</CardTitle>
              <CardDescription>
                {count ?? 0} board{(count ?? 0) === 1 ? "" : "s"} in use
              </CardDescription>
            </div>
            <Badge variant={isPro ? "default" : "secondary"} className="text-sm">
              {isPro ? "Pro" : "Free"}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          {isPro ? (
            <form action={openBillingPortal}>
              <Button type="submit" variant="outline">
                Manage subscription
              </Button>
            </form>
          ) : (
            <p className="text-sm text-muted-foreground">
              You&apos;re on the free plan (1 board). Upgrade for unlimited
              boards.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Upgrade card */}
      {!isPro && (
        <Card className="border-primary/30">
          <CardHeader>
            <div className="flex items-baseline justify-between">
              <CardTitle>Pro</CardTitle>
              <div className="text-right">
                <span className="text-3xl font-bold">$12</span>
                <span className="text-sm text-muted-foreground">/mo</span>
              </div>
            </div>
            <CardDescription>Everything you need to scale.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <ul className="space-y-2">
              {PRO_FEATURES.map((f) => (
                <li key={f} className="flex items-center gap-2 text-sm">
                  <Check className="h-4 w-4 text-primary" /> {f}
                </li>
              ))}
            </ul>
            <form action={startCheckout}>
              <Button type="submit" className="w-full">
                Upgrade to Pro
              </Button>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
