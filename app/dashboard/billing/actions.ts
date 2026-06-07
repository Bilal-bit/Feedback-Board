"use server";

import { redirect } from "next/navigation";
import { getStripe } from "@/lib/stripe";
import { createClient } from "@/lib/supabase/server";
import { getCurrentCompany } from "@/lib/data";

function siteUrl() {
  return process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
}

/**
 * Start a Stripe Checkout session for the Pro plan. We pass the company id in
 * `client_reference_id` (and metadata) so the webhook knows which company to
 * upgrade. Reuses an existing Stripe customer when we have one.
 */
export async function startCheckout() {
  const company = await getCurrentCompany();
  if (!company) redirect("/login");

  if (company.plan === "pro") redirect("/dashboard/billing");

  const priceId = process.env.STRIPE_PRO_PRICE_ID;
  if (!priceId) throw new Error("STRIPE_PRO_PRICE_ID is not set");

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const stripe = getStripe();
  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    line_items: [{ price: priceId, quantity: 1 }],
    client_reference_id: company.id,
    customer: company.stripe_customer_id ?? undefined,
    customer_email: company.stripe_customer_id ? undefined : user?.email,
    metadata: { company_id: company.id },
    subscription_data: { metadata: { company_id: company.id } },
    success_url: `${siteUrl()}/dashboard/billing?checkout=success`,
    cancel_url: `${siteUrl()}/dashboard/billing?checkout=cancelled`,
    allow_promotion_codes: true,
  });

  if (!session.url) throw new Error("Failed to create checkout session");
  redirect(session.url);
}

/** Open the Stripe Billing Portal so a Pro customer can manage their plan. */
export async function openBillingPortal() {
  const company = await getCurrentCompany();
  if (!company) redirect("/login");
  if (!company.stripe_customer_id) redirect("/dashboard/billing");

  const stripe = getStripe();
  const portal = await stripe.billingPortal.sessions.create({
    customer: company.stripe_customer_id,
    return_url: `${siteUrl()}/dashboard/billing`,
  });

  redirect(portal.url);
}
