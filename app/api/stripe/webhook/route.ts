import { NextResponse, type NextRequest } from "next/server";
import type Stripe from "stripe";
import { getStripe } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";

// Stripe needs the raw, unparsed body to verify the signature.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json(
      { error: "Webhook secret not configured" },
      { status: 500 },
    );
  }

  const signature = req.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  const body = await req.text();
  const stripe = getStripe();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, signature, secret);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Invalid signature";
    return NextResponse.json(
      { error: `Webhook verification failed: ${message}` },
      { status: 400 },
    );
  }

  const supabase = createAdminClient();

  try {
    switch (event.type) {
      // Successful checkout → upgrade the company to Pro.
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const companyId =
          session.client_reference_id ??
          (session.metadata?.company_id as string | undefined);
        const customerId =
          typeof session.customer === "string"
            ? session.customer
            : session.customer?.id ?? null;

        if (companyId) {
          await supabase
            .from("companies")
            .update({ plan: "pro", stripe_customer_id: customerId })
            .eq("id", companyId);
        }
        break;
      }

      // Subscription cancelled / ended → downgrade back to Free.
      case "customer.subscription.deleted": {
        const sub = event.data.object as Stripe.Subscription;
        const companyId = sub.metadata?.company_id as string | undefined;
        const customerId =
          typeof sub.customer === "string" ? sub.customer : sub.customer.id;

        // Prefer the explicit company id; fall back to matching the customer.
        const query = supabase.from("companies").update({ plan: "free" });
        if (companyId) {
          await query.eq("id", companyId);
        } else if (customerId) {
          await query.eq("stripe_customer_id", customerId);
        }
        break;
      }

      default:
        // Unhandled events are acknowledged so Stripe stops retrying.
        break;
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : "handler error";
    return NextResponse.json({ error: message }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
