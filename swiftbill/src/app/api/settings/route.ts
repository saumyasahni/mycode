import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const userId = (session.user as any).id;

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

  return NextResponse.json({
    name: user.name || "",
    email: user.email,
    businessName: user.businessName || "",
    businessEmail: user.businessEmail || "",
    businessPhone: user.businessPhone || "",
    businessAddr: user.businessAddr || "",
    plan: user.plan,
  });
}

export async function PATCH(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const userId = (session.user as any).id;

  try {
    const body = await req.json();

    const user = await prisma.user.update({
      where: { id: userId },
      data: {
        name: body.name,
        businessName: body.businessName,
        businessEmail: body.businessEmail,
        businessPhone: body.businessPhone,
        businessAddr: body.businessAddr,
      },
    });

    return NextResponse.json({
      name: user.name || "",
      email: user.email,
      businessName: user.businessName || "",
      businessEmail: user.businessEmail || "",
      businessPhone: user.businessPhone || "",
      businessAddr: user.businessAddr || "",
      plan: user.plan,
    });
  } catch (error) {
    console.error("Update settings error:", error);
    return NextResponse.json({ error: "Failed to update settings" }, { status: 500 });
  }
}
