import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const properties = await prisma.property.findMany({
      include: {
        rooms: {
          include: {
            tenants: {
              orderBy: { name: "asc" },
            },
            tickets: true,
          },
          orderBy: {
            roomNumber: "asc",
          },
        },
        maintenanceTickets: {
          where: {
            status: { not: "RESOLVED" },
          },
          orderBy: {
            createdAt: "desc",
          },
        },
        paymentTransactions: {
          orderBy: {
            transactionDate: "desc",
          },
        },
        urgentAlerts: {
          where: {
            isDismissed: false,
          },
          orderBy: {
            createdAt: "desc",
          },
        },
      },
      orderBy: {
        name: "asc",
      },
    });

    const enriched = properties.map((prop) => {
      const allTenants = prop.rooms.flatMap((r) => r.tenants);
      const activeTenantsCount = allTenants.filter((t) => t.status === "ACTIVE").length;
      // Count by room status so Notice Given rooms (e.g. Victory Room 6) are not
      // double-counted as Occupied and are not missed when tenants stay ACTIVE.
      const occupiedCount = prop.rooms.filter((r) => r.status === "OCCUPIED").length;
      const vacantCount = prop.rooms.filter((r) => r.status === "VACANT").length;
      const noticeGivenCount = prop.rooms.filter((r) => r.status === "NOTICE_GIVEN").length;
      const totalPotentialRent = prop.rooms.reduce((acc, r) => acc + r.monthlyRent, 0);
      const totalCollectedRent = prop.paymentTransactions
        .filter((p) => p.status === "PAID" || p.status === "MATCHED")
        .reduce((acc, p) => acc + p.amount, 0);

      return {
        ...prop,
        stats: {
          totalRooms: prop.rooms.length,
          totalTenants: allTenants.length,
          occupiedCount,
          vacantCount,
          noticeGivenCount,
          activeTenantsCount,
          occupancyRate:
            prop.rooms.length > 0
              ? Math.round(((occupiedCount + noticeGivenCount) / prop.rooms.length) * 100)
              : 100,
          totalPotentialRent,
          totalCollectedRent,
        },
      };
    });

    return NextResponse.json({ success: true, properties: enriched });
  } catch (error: any) {
    console.error("Error fetching properties:", error);
    return NextResponse.json({ error: error?.message || "Failed to load properties." }, { status: 500 });
  }
}
