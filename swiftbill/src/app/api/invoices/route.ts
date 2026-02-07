import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { PLANS } from "@/lib/stripe";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const userId = (session.user as any).id;

  const invoices = await prisma.invoice.findMany({
    where: { userId },
    include: { client: true, items: true },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(invoices);
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const userId = (session.user as any).id;

  const user = await prisma.user.findUnique({ where: { id: userId } });
  const plan = (user?.plan as keyof typeof PLANS) || "free";

  // Check invoice limit for free plan
  if (plan === "free") {
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const monthlyCount = await prisma.invoice.count({
      where: { userId, createdAt: { gte: startOfMonth } },
    });

    if (monthlyCount >= PLANS.free.invoiceLimit) {
      return NextResponse.json(
        {
          error: `Free plan allows ${PLANS.free.invoiceLimit} invoices per month. Upgrade to Pro for unlimited invoices.`,
        },
        { status: 403 }
      );
    }
  }

  try {
    const body = await req.json();

    // Generate invoice number
    const count = await prisma.invoice.count({ where: { userId } });
    const number = `INV-${String(count + 1).padStart(4, "0")}`;

    const items = body.items || [];
    const subtotal = items.reduce(
      (sum: number, item: any) => sum + item.quantity * item.rate,
      0
    );
    const tax = body.taxRate ? subtotal * (body.taxRate / 100) : 0;
    const total = subtotal + tax;

    const invoice = await prisma.invoice.create({
      data: {
        number,
        status: body.status || "draft",
        issueDate: body.issueDate ? new Date(body.issueDate) : new Date(),
        dueDate: new Date(body.dueDate),
        notes: body.notes || null,
        subtotal,
        tax,
        total,
        userId,
        clientId: body.clientId,
        items: {
          create: items.map((item: any) => ({
            description: item.description,
            quantity: item.quantity,
            rate: item.rate,
            amount: item.quantity * item.rate,
          })),
        },
      },
      include: { items: true, client: true },
    });

    return NextResponse.json(invoice);
  } catch (error) {
    console.error("Create invoice error:", error);
    return NextResponse.json({ error: "Failed to create invoice" }, { status: 500 });
  }
}
