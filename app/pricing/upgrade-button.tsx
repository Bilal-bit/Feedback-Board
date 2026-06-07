"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { startCheckout } from "@/app/dashboard/billing/actions";

/**
 * Routes anonymous visitors to sign up; authenticated users straight into
 * Stripe Checkout via the billing server action (which redirects).
 */
export function UpgradeButton({
  isAuthenticated,
}: {
  isAuthenticated: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function onClick() {
    if (!isAuthenticated) {
      router.push("/signup?next=/dashboard/billing");
      return;
    }
    startTransition(() => {
      // Server action redirects to Stripe; the thrown NEXT_REDIRECT is
      // expected and handled by Next.
      void startCheckout();
    });
  }

  return (
    <Button className="w-full" onClick={onClick} disabled={isPending}>
      {isPending ? "Redirecting…" : "Upgrade to Pro"}
    </Button>
  );
}
