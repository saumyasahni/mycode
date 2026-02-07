import Stripe from "stripe";

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2024-11-20.acacia" as any,
});

export const PLANS = {
  free: {
    name: "Free",
    price: 0,
    invoiceLimit: 3,
    clientLimit: 5,
    features: [
      "3 invoices per month",
      "5 clients",
      "PDF export",
      "Basic dashboard",
    ],
  },
  pro: {
    name: "Pro",
    price: 12,
    priceId: process.env.STRIPE_PRO_PRICE_ID,
    invoiceLimit: Infinity,
    clientLimit: Infinity,
    features: [
      "Unlimited invoices",
      "Unlimited clients",
      "PDF export",
      "Custom branding",
      "Invoice reminders",
      "Priority support",
    ],
  },
  business: {
    name: "Business",
    price: 29,
    priceId: process.env.STRIPE_BUSINESS_PRICE_ID,
    invoiceLimit: Infinity,
    clientLimit: Infinity,
    features: [
      "Everything in Pro",
      "Expense tracking",
      "Financial reports",
      "Team members (coming soon)",
      "API access (coming soon)",
      "Dedicated support",
    ],
  },
} as const;
