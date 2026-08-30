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
      const noticeGivenCount = allTenants.filter((t) => t.status === "NOTICE_GIVEN").length;
      const totalPotentialRent = prop.rooms.reduce((acc, r) => acc + r.monthlyRent, 0);
      const totalCollectedRent = prop.paymentTransactions
        .filter((p) => p.status === "PAID" || p.status === "MATCHED")
        .reduce((acc, p) => acc + p.amount, 0);

      return {
        ...prop,
        stats: {
          totalRooms: prop.rooms.length,
          totalTenants: allTenants.length,
          occupiedCount: prop.rooms.filter((r) => r.status === "OCCUPIED").length,
          vacantCount: prop.rooms.filter((r) => r.status === "VACANT").length,
          noticeGivenCount,
          activeTenantsCount,
          occupancyRate: prop.rooms.length > 0 ? Math.round(((prop.rooms.length - prop.rooms.filter((r) => r.status === "VACANT").length) / prop.rooms.length) * 100) : 100,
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
