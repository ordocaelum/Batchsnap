import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createStripeClient } from "@/lib/stripe";
import { CREDIT_PACKAGES, type CreditPackageId } from "@/lib/types";

/**
 * Module A — pay-per-project package framework.
 * Creates a Stripe Hosted Checkout session for the selected credit package.
 * Credits are granted by the webhook only after payment settles.
 */
export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  let body: { pack?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const packId = body.pack as CreditPackageId | undefined;
  if (!packId || !(packId in CREDIT_PACKAGES)) {
    return NextResponse.json({ error: "Unknown credit package." }, { status: 400 });
  }

  const pack = CREDIT_PACKAGES[packId];
  const origin = process.env.NEXT_PUBLIC_APP_URL ?? new URL(request.url).origin;

  const stripe = createStripeClient();
  const checkout = await stripe.checkout.sessions.create({
    mode: "payment",
    customer_email: user.email ?? undefined,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: pack.amountCents,
          product_data: {
            name: pack.name,
            description: `${pack.credits} BatchSnap project ledger credit${
              pack.credits === 1 ? "" : "s"
            }`,
          },
        },
      },
    ],
    metadata: {
      contractor_id: user.id,
      credits: String(pack.credits),
    },
    success_url: `${origin}/dashboard?purchase=success`,
    cancel_url: `${origin}/dashboard?purchase=cancelled`,
  });

  if (!checkout.url) {
    return NextResponse.json(
      { error: "Stripe did not return a checkout URL." },
      { status: 502 }
    );
  }

  return NextResponse.json({ url: checkout.url });
}
