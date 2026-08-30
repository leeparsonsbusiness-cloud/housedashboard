import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const nextMonthStr = new Date().toISOString().slice(0, 7);

    // Delete or archive completed approved/denied leads to reset active pipeline
    const result = await prisma.lead.deleteMany({
      where: {
        status: { in: ["APPROVED", "DENIED"] },
      },
    });

    // Move any old LEADS / TOUR_SCHEDULED to current month batch
    await prisma.lead.updateMany({
      where: {
        status: { in: ["LEADS", "TOUR_SCHEDULED"] },
      },
      data: {
        monthBatch: nextMonthStr,
      },
    });

    return NextResponse.json({
      success: true,
      message: `1st of Month Pipeline Reset completed. Archived/cleared ${result.count} processed leads (Approved & Denied). Active pipeline refreshed for ${nextMonthStr}.`,
      clearedCount: result.count,
    });
  } catch (error: any) {
    console.error("Error executing pipeline reset:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to reset pipeline." },
      { status: 500 }
    );
  }
}
