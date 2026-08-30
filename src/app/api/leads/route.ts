import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { runOsintScreening } from "@/lib/osint";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const leads = await prisma.lead.findMany({
      include: {
        property: true,
      },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ success: true, leads });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || "Failed to fetch leads." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, phone, email, source = "DIRECT", message, propertyId } = body;

    if (!name || !phone) {
      return NextResponse.json({ error: "Name and phone are required." }, { status: 400 });
    }

    const currentMonth = new Date().toISOString().slice(0, 7);
    const osint = await runOsintScreening(name, phone, email, message);

    const lead = await prisma.lead.create({
      data: {
        name: name.trim(),
        phone: phone.trim(),
        email: email ? email.trim() : null,
        source: source.toUpperCase(),
        status: "LEADS",
        initialMessage: message || null,
        osintStatus: osint.osintStatus,
        osintDossier: JSON.stringify(osint),
        autoReplySent: true,
        monthBatch: currentMonth,
        propertyId: propertyId || null,
      },
      include: { property: true },
    });

    return NextResponse.json({ success: true, lead }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || "Failed to create lead." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, status, notes } = body;

    if (!id) {
      return NextResponse.json({ error: "Lead ID is required." }, { status: 400 });
    }

    const data: any = {};
    if (status !== undefined) data.status = status;

    const lead = await prisma.lead.update({
      where: { id },
      data,
      include: { property: true },
    });

    return NextResponse.json({ success: true, lead });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || "Failed to update lead." }, { status: 500 });
  }
}
