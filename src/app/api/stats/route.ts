import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const properties = await prisma.property.findMany({
      include: {
        rooms: {
          include: { tenants: true },
        },
        paymentTransactions: true,
        urgentAlerts: true,
        maintenanceTickets: true,
      },
    });

    const totalRooms = properties.reduce((acc, p) => acc + p.rooms.length, 0);
    const allRooms = properties.flatMap((p) => p.rooms);
    const allTenants = allRooms.flatMap((r) => r.tenants);
    const occupiedRooms = allRooms.filter((r) => r.status === "OCCUPIED").length;
    const vacantRooms = allRooms.filter((r) => r.status === "VACANT").length;
    const noticeGivenRooms = allRooms.filter((r) => r.status === "NOTICE_GIVEN").length;

    const totalTargetRent = allRooms.reduce((acc, r) => acc + r.monthlyRent, 0);
    const allTransactions = properties.flatMap((p) => p.paymentTransactions);
    const matchedTransactions = allTransactions.filter((t) => t.status === "PAID" || t.status === "MATCHED");
    const totalCollected = matchedTransactions.reduce((acc, t) => acc + t.amount, 0);

    const alerts = await prisma.urgentAlert.findMany({ where: { isDismissed: false } });

    return NextResponse.json({
      success: true,
      overview: {
        totalRooms,
        totalTenants: allTenants.length,
        occupiedRooms,
        vacantRooms,
        noticeGivenRooms,
        occupancyRate: totalRooms > 0 ? Math.round(((occupiedRooms + noticeGivenRooms) / totalRooms) * 100) : 0,
        totalTargetRent,
        totalCollected,
        activeAlertsCount: alerts.length,
      },
    });
  } catch (error: any) {
    console.error("Error fetching stats:", error);
    return NextResponse.json({ error: error?.message || "Failed to fetch stats." }, { status: 500 });
  }
}
