import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const tenants = await prisma.tenant.findMany({
      include: {
        room: {
          include: {
            property: true,
          },
        },
      },
      orderBy: { name: "asc" },
    });
    return NextResponse.json({ success: true, tenants });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || "Failed to fetch tenants." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, notes, status, moveOutDate } = body;

    if (!id) {
      return NextResponse.json({ error: "Tenant ID is required." }, { status: 400 });
    }

    const data: any = {};
    if (notes !== undefined) data.notes = notes;
    if (status !== undefined) data.status = status;
    if (moveOutDate !== undefined) data.moveOutDate = moveOutDate ? new Date(moveOutDate) : null;

    const tenant = await prisma.tenant.update({
      where: { id },
      data,
      include: { room: true },
    });

    // If status changed to NOTICE_GIVEN or ACTIVE, sync with room status
    if (tenant.roomId && (status === "NOTICE_GIVEN" || status === "ACTIVE")) {
      await prisma.room.update({
        where: { id: tenant.roomId },
        data: { status },
      });
    }

    return NextResponse.json({ success: true, tenant });
  } catch (error: any) {
    console.error("Error updating tenant:", error);
    return NextResponse.json({ error: error?.message || "Failed to update tenant." }, { status: 500 });
  }
}
