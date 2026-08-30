import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const transactions = await prisma.paymentTransaction.findMany({
      include: {
        tenant: {
          include: { room: true },
        },
        property: true,
      },
      orderBy: { transactionDate: "desc" },
    });
    return NextResponse.json({ success: true, transactions });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || "Failed to fetch payments." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, tenantId } = body;

    if (!id || !tenantId) {
      return NextResponse.json({ error: "Transaction ID and Tenant ID required." }, { status: 400 });
    }

    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      include: { room: true },
    });

    if (!tenant) {
      return NextResponse.json({ error: "Tenant not found." }, { status: 404 });
    }

    const transaction = await prisma.paymentTransaction.update({
      where: { id },
      data: {
        tenantId,
        propertyId: tenant.room?.propertyId || null,
        status: "MATCHED",
      },
      include: {
        tenant: true,
        property: true,
      },
    });

    return NextResponse.json({ success: true, transaction });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || "Failed to assign payment." }, { status: 500 });
  }
}
