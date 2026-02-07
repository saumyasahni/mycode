import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const userId = (session.user as any).id;

  const invoice = await prisma.invoice.findFirst({
    where: { id: params.id, userId },
    include: { client: true, items: true, user: true },
  });

  if (!invoice) {
    return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
  }

  return NextResponse.json(invoice);
}

export async function PATCH(
  req: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const userId = (session.user as any).id;

  const existing = await prisma.invoice.findFirst({
    where: { id: params.id, userId },
  });

  if (!existing) {
    return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
  }

  try {
    const body = await req.json();

    // If items are provided, recalculate totals
    let updateData: any = {};

    if (body.status) updateData.status = body.status;
    if (body.notes !== undefined) updateData.notes = body.notes;
    if (body.dueDate) updateData.dueDate = new Date(body.dueDate);
    if (body.issueDate) updateData.issueDate = new Date(body.issueDate);

    if (body.items) {
      // Delete old items and create new ones
      await prisma.invoiceItem.deleteMany({
        where: { invoiceId: params.id },
      });

      const subtotal = body.items.reduce(
        (sum: number, item: any) => sum + item.quantity * item.rate,
        0
      );
      const tax = body.taxRate
        ? subtotal * (body.taxRate / 100)
        : existing.tax;
      const total = subtotal + tax;

      updateData.subtotal = subtotal;
      updateData.tax = tax;
      updateData.total = total;

      await prisma.invoiceItem.createMany({
        data: body.items.map((item: any) => ({
          invoiceId: params.id,
          description: item.description,
          quantity: item.quantity,
          rate: item.rate,
          amount: item.quantity * item.rate,
        })),
      });
    }

    if (body.clientId) updateData.clientId = body.clientId;

    const invoice = await prisma.invoice.update({
      where: { id: params.id },
      data: updateData,
      include: { client: true, items: true },
    });

    return NextResponse.json(invoice);
  } catch (error) {
    console.error("Update invoice error:", error);
    return NextResponse.json({ error: "Failed to update invoice" }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const userId = (session.user as any).id;

  const existing = await prisma.invoice.findFirst({
    where: { id: params.id, userId },
  });

  if (!existing) {
    return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
  }

  await prisma.invoice.delete({ where: { id: params.id } });

  return NextResponse.json({ success: true });
}
