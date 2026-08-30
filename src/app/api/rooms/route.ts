import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const propertyId = searchParams.get("propertyId");

    const where: any = {};
    if (propertyId && propertyId !== "all") {
      where.propertyId = propertyId;
    }

    const rooms = await prisma.room.findMany({
      where,
      include: {
        property: true,
        tenants: true,
      },
      orderBy: {
        roomNumber: "asc",
      },
    });

    return NextResponse.json({ success: true, rooms });
  } catch (error: any) {
    console.error("Error fetching rooms:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to fetch rooms." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { roomId, status, monthlyRent } = body;

    if (!roomId) {
      return NextResponse.json({ error: "Room ID is required." }, { status: 400 });
    }

    const data: any = {};
    if (status !== undefined) data.status = status;
    if (monthlyRent !== undefined) data.monthlyRent = parseFloat(monthlyRent);

    const room = await prisma.room.update({
      where: { id: roomId },
      data,
      include: {
        tenants: true,
        property: true,
      },
    });

    return NextResponse.json({ success: true, room });
  } catch (error: any) {
    console.error("Error updating room:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to update room." },
      { status: 500 }
    );
  }
}
