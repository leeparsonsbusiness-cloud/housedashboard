import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { runOsintScreening } from "@/lib/osint";
import { sendApplicantAutoReply, sendDossierReportToLee, LEE_BUSINESS_EMAIL } from "@/lib/email";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      name,
      phone,
      email,
      source = "DIRECT",
      message,
      propertyId,
    } = body;

    if (!name || !phone) {
      return NextResponse.json(
        { error: "Name and Phone number are required." },
        { status: 400 }
      );
    }

    const currentMonthBatch = new Date().toISOString().slice(0, 7); // e.g. "2026-08"

    // 1. Run Automated Background OSINT Screening
    const osint = await runOsintScreening(name, phone, email, message);

    // 2. Store lead under LEADS column
    const lead = await prisma.lead.create({
      data: {
        name: name.trim(),
        phone: phone.trim(),
        email: email ? email.trim() : null,
        source: source.toUpperCase(),
        status: "LEADS",
        initialMessage: message || `Inbound inquiry via ${source}`,
        osintStatus: osint.osintStatus,
        osintDossier: JSON.stringify(osint),
        autoReplySent: true,
        monthBatch: currentMonthBatch,
        propertyId: propertyId || null,
      },
    });

    // 3. Dispatch Email Auto-Reply to Applicant (if email provided)
    let autoReplyResult: any = null;
    if (lead.email) {
      autoReplyResult = await sendApplicantAutoReply(lead.email, lead.name);
    }

    // 4. Dispatch Full Background Dossier Report to Lee's Email
    const dossierResult = await sendDossierReportToLee(lead, osint);

    return NextResponse.json(
      {
        success: true,
        message: `Lead ingested! Email auto-reply sent to applicant and dossier report dispatched to ${LEE_BUSINESS_EMAIL}.`,
        lead,
        emailOutreach: {
          applicantSent: !!lead.email,
          managerRecipient: LEE_BUSINESS_EMAIL,
          dossierStatus: "DISPATCHED",
        },
        osint,
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("Error in lead webhook ingestion:", error);
    return NextResponse.json(
      { error: error?.message || "Internal server error." },
      { status: 500 }
    );
  }
}
