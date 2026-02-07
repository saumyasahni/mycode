import { NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import prisma from "@/lib/prisma";
import Stripe from "stripe";

export async function POST(req: Request) {
  const body = await req.text();
  const signature = req.headers.get("stripe-signature");

  if (!signature) {
    return NextResponse.json({ error: "No signature" }, { status: 400 });
  }

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (err: any) {
    console.error("Webhook signature verification failed:", err.message);
    return NextResponse.json(
      { error: "Invalid signature" },
      { status: 400 }
    );
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const subscription = await stripe.subscriptions.retrieve(
          session.subscription as string
        );

        const priceId = subscription.items.data[0]?.price.id;
        const plan =
          priceId === process.env.STRIPE_PRO_PRICE_ID
            ? "pro"
            : priceId === process.env.STRIPE_BUSINESS_PRICE_ID
              ? "business"
              : "pro";

        await prisma.user.update({
          where: { stripeCustomerId: session.customer as string },
          data: {
            plan,
            stripeSubId: subscription.id,
            stripePriceId: priceId,
            subStatus: subscription.status,
          },
        });
        break;
      }

      case "customer.subscription.updated": {
        const subscription = event.data.object as Stripe.Subscription;
        const priceId = subscription.items.data[0]?.price.id;
        const plan =
          priceId === process.env.STRIPE_PRO_PRICE_ID
            ? "pro"
            : priceId === process.env.STRIPE_BUSINESS_PRICE_ID
              ? "business"
              : "free";

        await prisma.user.updateMany({
          where: { stripeSubId: subscription.id },
          data: {
            plan: subscription.status === "active" ? plan : "free",
            subStatus: subscription.status,
            stripePriceId: priceId,
          },
        });
        break;
      }

      case "customer.subscription.deleted": {
        const subscription = event.data.object as Stripe.Subscription;

        await prisma.user.updateMany({
          where: { stripeSubId: subscription.id },
          data: {
            plan: "free",
            subStatus: "canceled",
            stripeSubId: null,
            stripePriceId: null,
          },
        });
        break;
      }

      default:
        break;
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Webhook handler error:", error);
    return NextResponse.json(
      { error: "Webhook handler failed" },
      { status: 500 }
    );
  }
}
