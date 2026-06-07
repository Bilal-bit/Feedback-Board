import "server-only";
import Stripe from "stripe";

/**
 * Server-only Stripe client. Instantiated lazily so the app can boot (and the
 * landing/board pages can render) without Stripe keys configured — only the
 * billing/checkout/webhook paths require it.
 */
let _stripe: Stripe | null = null;

export function getStripe(): Stripe {
  if (_stripe) return _stripe;
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY is not set");
  _stripe = new Stripe(key, {
    apiVersion: "2025-02-24.acacia",
    typescript: true,
  });
  return _stripe;
}
