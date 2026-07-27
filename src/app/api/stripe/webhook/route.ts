import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { createStripeClient } from "@/lib/stripe";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

/**
 * Stripe fulfillment webhook. On checkout.session.completed, credits the
 * contractor's project ledger via the service-role `add_credits` function.
 *
 * Configure the endpoint in Stripe as:
 *   {APP_URL}/api/stripe/webhook  →  event: checkout.session.completed
 */
export async function POST(request: Request) {
  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing signature." }, { status: 400 });
  }

  const stripe = createStripeClient();
  const rawBody = await request.text();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      rawBody,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch {
    return NextResponse.json({ error: "Invalid signature." }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object;
    const contractorId = session.metadata?.contractor_id;
    const credits = Number.parseInt(session.metadata?.credits ?? "", 10);

    if (
      session.payment_status === "paid" &&
      contractorId &&
      Number.isInteger(credits) &&
      credits > 0
    ) {
      const admin = createSupabaseAdminClient();
      const { error } = await admin.rpc("add_credits", {
        p_user: contractorId,
        p_amount: credits,
      });

      if (error) {
        // Non-2xx makes Stripe retry the delivery, so fulfillment is not lost.
        return NextResponse.json(
          { error: "Credit fulfillment failed." },
          { status: 500 }
        );
      }
    }
  }

  return NextResponse.json({ received: true });
}
