import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const alerts = await prisma.urgentAlert.findMany({
      where: { isDismissed: false },
      include: { property: true },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ success: true, alerts });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || "Failed to fetch alerts." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, isDismissed, action, tenantId } = body;

    if (!id) return NextResponse.json({ error: "Alert ID required." }, { status: 400 });

    // If assigning unmatched payment
    if (action === "ASSIGN_PAYMENT" && tenantId) {
      const alert = await prisma.urgentAlert.findUnique({ where: { id } });
      if (alert?.referenceId) {
        const tenant = await prisma.tenant.findUnique({
          where: { id: tenantId },
          include: { room: true },
        });

        if (tenant) {
          await prisma.paymentTransaction.update({
            where: { id: alert.referenceId },
            data: {
              tenantId: tenant.id,
              propertyId: tenant.room?.propertyId || null,
              status: "MATCHED",
            },
          });
        }
      }

      await prisma.urgentAlert.update({
        where: { id },
        data: { isDismissed: true },
      });

      return NextResponse.json({ success: true, message: "Payment assigned and alert resolved." });
    }

    const alert = await prisma.urgentAlert.update({
      where: { id },
      data: { isDismissed: isDismissed ?? true },
    });

    return NextResponse.json({ success: true, alert });
  } catch (error: any) {
    console.error("Error updating alert:", error);
    return NextResponse.json({ error: error?.message || "Failed to update alert." }, { status: 500 });
  }
}
