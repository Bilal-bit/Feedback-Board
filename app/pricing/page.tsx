import Link from "next/link";
import { Check, X } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import { UpgradeButton } from "./upgrade-button";

export const metadata = { title: "Pricing" };

const PLANS = [
  {
    name: "Free",
    price: "$0",
    period: "forever",
    description: "Everything you need to get started.",
    features: [
      { label: "1 board", included: true },
      { label: "Unlimited posts & votes", included: true },
      { label: "Realtime updates", included: true },
      { label: "Public changelog", included: true },
      { label: "Unlimited boards", included: false },
    ],
  },
  {
    name: "Pro",
    price: "$12",
    period: "per month",
    description: "For teams running multiple products.",
    highlighted: true,
    features: [
      { label: "Unlimited boards", included: true },
      { label: "Unlimited posts & votes", included: true },
      { label: "Realtime updates", included: true },
      { label: "Public changelog", included: true },
      { label: "Status management", included: true },
    ],
  },
];

export default async function PricingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const isAuthenticated = !!user;

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />

      <main className="container flex-1 py-20">
        <div className="mx-auto max-w-2xl text-center">
          <h1 className="text-4xl font-bold tracking-tight">
            Simple, honest pricing
          </h1>
          <p className="mt-3 text-muted-foreground">
            Start free. Upgrade when you outgrow one board.
          </p>
        </div>

        <div className="mx-auto mt-14 grid max-w-4xl gap-8 md:grid-cols-2">
          {PLANS.map((plan) => (
            <div
              key={plan.name}
              className={
                "relative flex flex-col rounded-2xl border bg-card p-8 " +
                (plan.highlighted ? "border-primary shadow-lg" : "")
              }
            >
              {plan.highlighted && (
                <span className="absolute -top-3 left-8 rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground">
                  Most popular
                </span>
              )}
              <h2 className="text-lg font-semibold">{plan.name}</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {plan.description}
              </p>
              <div className="mt-6 flex items-baseline gap-1.5">
                <span className="text-4xl font-bold">{plan.price}</span>
                <span className="text-sm text-muted-foreground">
                  {plan.period}
                </span>
              </div>

              <ul className="mt-8 space-y-3">
                {plan.features.map((f) => (
                  <li
                    key={f.label}
                    className="flex items-center gap-2.5 text-sm"
                  >
                    {f.included ? (
                      <Check className="h-4 w-4 shrink-0 text-primary" />
                    ) : (
                      <X className="h-4 w-4 shrink-0 text-muted-foreground/50" />
                    )}
                    <span
                      className={
                        f.included ? "" : "text-muted-foreground/60"
                      }
                    >
                      {f.label}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="mt-8">
                {plan.name === "Free" ? (
                  <Link href={isAuthenticated ? "/dashboard" : "/signup"}>
                    <Button variant="outline" className="w-full">
                      {isAuthenticated ? "Go to dashboard" : "Get started free"}
                    </Button>
                  </Link>
                ) : (
                  <UpgradeButton isAuthenticated={isAuthenticated} />
                )}
              </div>
            </div>
          ))}
        </div>
      </main>

      <footer className="border-t py-8">
        <div className="container text-center text-sm text-muted-foreground">
          Questions? This is a portfolio demo — payments run in Stripe test
          mode.
        </div>
      </footer>
    </div>
  );
}
