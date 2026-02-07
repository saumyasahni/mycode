import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { PLANS } from "@/lib/stripe";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const userId = (session.user as any).id;

  const clients = await prisma.client.findMany({
    where: { userId },
    include: { _count: { select: { invoices: true } } },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(clients);
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const userId = (session.user as any).id;

  const user = await prisma.user.findUnique({ where: { id: userId } });
  const plan = (user?.plan as keyof typeof PLANS) || "free";

  // Check client limit for free plan
  if (plan === "free") {
    const clientCount = await prisma.client.count({ where: { userId } });
    if (clientCount >= PLANS.free.clientLimit) {
      return NextResponse.json(
        {
          error: `Free plan allows ${PLANS.free.clientLimit} clients. Upgrade to Pro for unlimited clients.`,
        },
        { status: 403 }
      );
    }
  }

  try {
    const body = await req.json();

    const client = await prisma.client.create({
      data: {
        name: body.name,
        email: body.email,
        phone: body.phone || null,
        company: body.company || null,
        address: body.address || null,
        notes: body.notes || null,
        userId,
      },
    });

    return NextResponse.json(client);
  } catch (error) {
    console.error("Create client error:", error);
    return NextResponse.json({ error: "Failed to create client" }, { status: 500 });
  }
}
