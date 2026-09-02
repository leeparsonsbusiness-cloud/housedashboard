import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendWorkOrderEmailToOwner } from "@/lib/email";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const tickets = await prisma.maintenanceTicket.findMany({
      include: {
        property: true,
      },
      orderBy: [
        { urgency: "asc" }, // P1 first
        { createdAt: "desc" },
      ],
    });
    return NextResponse.json({ success: true, tickets });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || "Failed to fetch tickets." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      propertyId,
      roomNumber,
      title,
      description,
      category = "GENERAL",
      urgency = "P3_ROUTINE",
      submittedBy = "MANAGER",
    } = body;

    if (!propertyId || !title || !description) {
      return NextResponse.json({ error: "Property, title, and description are required." }, { status: 400 });
    }

    const ticket = await prisma.maintenanceTicket.create({
      data: {
        propertyId,
        roomNumber: roomNumber || null,
        title: title.trim(),
        description: description.trim(),
        category,
        urgency,
        status: "OPEN",
        submittedBy,
      },
      include: { property: true },
    });

    // If P1 Urgent, trigger an UrgentAlert
    if (urgency === "P1_URGENT") {
      await prisma.urgentAlert.create({
        data: {
          propertyId,
          title: `P1 Urgent Maintenance: ${title}`,
          message: `Reported at ${ticket.property.name} (${ticket.roomNumber || 'Common Areas'}): ${description}`,
          type: "MAINTENANCE_P1",
          referenceId: ticket.id,
        },
      });
    }

    // Automatically send email notification to the Owner
    await sendWorkOrderEmailToOwner(ticket, ticket.property.name);

    return NextResponse.json({ success: true, ticket }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || "Failed to create ticket." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, status } = body;

    if (!id) return NextResponse.json({ error: "Ticket ID required." }, { status: 400 });

    const ticket = await prisma.maintenanceTicket.update({
      where: { id },
      data: { status },
      include: { property: true },
    });

    return NextResponse.json({ success: true, ticket });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || "Failed to update ticket." }, { status: 500 });
  }
}
