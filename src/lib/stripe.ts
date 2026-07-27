import Stripe from "stripe";

/** Server-side Stripe client (pay-per-project package framework). */
export function createStripeClient(): Stripe {
  return new Stripe(process.env.STRIPE_SECRET_KEY!);
}
