import Link from "next/link";
import {
  ArrowRight,
  ChevronUp,
  MessageSquare,
  Radio,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/status-badge";

const FEATURES = [
  {
    icon: MessageSquare,
    title: "Public feedback boards",
    body: "Give customers a home for ideas. They post, you prioritize — no spreadsheets, no lost emails.",
  },
  {
    icon: ChevronUp,
    title: "Upvotes that mean something",
    body: "One vote per person, counted accurately by the database itself. See what your users actually want.",
  },
  {
    icon: Radio,
    title: "Realtime, out of the box",
    body: "Votes and status changes stream live across every open tab. The board feels alive.",
  },
  {
    icon: ShieldCheck,
    title: "Multi-tenant & secure",
    body: "Row-Level Security isolates every company's data at the database layer. Safe by default.",
  },
];

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />

      {/* Hero */}
      <section className="relative overflow-hidden border-b bg-grid">
        <div className="container flex flex-col items-center py-24 text-center">
          <div className="mb-5 inline-flex items-center gap-1.5 rounded-full border bg-background px-3 py-1 text-xs font-medium text-muted-foreground">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            Built with Next.js, Supabase &amp; Stripe
          </div>
          <h1 className="max-w-3xl text-balance text-4xl font-bold tracking-tight sm:text-6xl">
            Collect feedback your users{" "}
            <span className="text-primary">actually</span> vote on.
          </h1>
          <p className="mt-6 max-w-xl text-balance text-lg text-muted-foreground">
            A feedback board for your product. Customers post ideas and upvote
            what matters. You prioritize, set status, and ship — all in real
            time.
          </p>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <Link href="/signup">
              <Button size="lg">
                Start free <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/pricing">
              <Button size="lg" variant="outline">
                See pricing
              </Button>
            </Link>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            Free plan includes 1 board. No credit card required.
          </p>

          {/* Product preview */}
          <div className="mt-16 w-full max-w-2xl text-left">
            <div className="rounded-2xl border bg-card p-2 shadow-xl">
              <div className="rounded-xl bg-background p-4">
                {[
                  { t: "Add dark mode", v: 128, s: "planned" as const },
                  { t: "Slack integration", v: 86, s: "in_progress" as const },
                  { t: "CSV export", v: 54, s: "open" as const },
                ].map((p) => (
                  <div
                    key={p.t}
                    className="flex items-center gap-4 border-b py-3 last:border-0"
                  >
                    <div className="flex h-12 w-10 flex-col items-center justify-center rounded-lg border bg-background">
                      <ChevronUp className="h-4 w-4 text-primary" strokeWidth={2.5} />
                      <span className="text-sm font-semibold">{p.v}</span>
                    </div>
                    <span className="flex-1 font-medium">{p.t}</span>
                    <StatusBadge status={p.s} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="container py-24">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight">
            Everything a feedback tool should be
          </h2>
          <p className="mt-3 text-muted-foreground">
            Clean, fast, and honest about what your users want.
          </p>
        </div>
        <div className="mt-14 grid gap-6 sm:grid-cols-2">
          {FEATURES.map((f) => (
            <div
              key={f.title}
              className="rounded-2xl border bg-card p-6 transition-shadow hover:shadow-md"
            >
              <div className="inline-flex rounded-lg bg-primary/10 p-2.5 text-primary">
                <f.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-semibold">{f.title}</h3>
              <p className="mt-1.5 text-sm text-muted-foreground">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="border-t bg-secondary/40">
        <div className="container flex flex-col items-center py-20 text-center">
          <h2 className="text-3xl font-bold tracking-tight">
            Start collecting feedback today
          </h2>
          <p className="mt-3 max-w-md text-muted-foreground">
            Spin up your first board in under a minute. Free to start.
          </p>
          <Link href="/signup" className="mt-8">
            <Button size="lg">
              Create your board <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </section>

      <footer className="border-t py-8">
        <div className="container flex flex-col items-center justify-between gap-3 text-sm text-muted-foreground sm:flex-row">
          <span>© {2025} Feedback Board. A portfolio project.</span>
          <div className="flex gap-4">
            <Link href="/pricing" className="hover:text-foreground">
              Pricing
            </Link>
            <Link href="/login" className="hover:text-foreground">
              Log in
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
