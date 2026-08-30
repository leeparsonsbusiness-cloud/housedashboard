import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { runOsintScreening } from "@/lib/osint";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { leadId, name, phone, email, message } = body;

    let targetName = name;
    let targetPhone = phone;
    let targetEmail = email;
    let targetMessage = message;

    if (leadId) {
      const lead = await prisma.lead.findUnique({ where: { id: leadId } });
      if (!lead) return NextResponse.json({ error: "Lead not found." }, { status: 404 });
      targetName = lead.name;
      targetPhone = lead.phone;
      targetEmail = lead.email;
      targetMessage = lead.initialMessage;
    }

    if (!targetName || !targetPhone) {
      return NextResponse.json(
        { error: "Name and Phone number are required for screening." },
        { status: 400 }
      );
    }

    const osint = await runOsintScreening(targetName, targetPhone, targetEmail, targetMessage);

    if (leadId) {
      await prisma.lead.update({
        where: { id: leadId },
        data: {
          osintStatus: osint.osintStatus,
          osintDossier: JSON.stringify(osint),
        },
      });
    }

    return NextResponse.json({ success: true, osint });
  } catch (error: any) {
    console.error("Error screening applicant:", error);
    return NextResponse.json({ error: error?.message || "Screening failed." }, { status: 500 });
  }
}
