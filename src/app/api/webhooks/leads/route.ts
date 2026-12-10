import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { runOsintScreening } from "@/lib/osint";
import { sendApplicantAutoReply, LEE_BUSINESS_EMAIL } from "@/lib/email";

export const dynamic = "force-dynamic";

function isInternalLeadEmail(email?: string | null) {
  const e = String(email || "")
    .trim()
    .toLowerCase();
  return (
    e === "leeparsonsbusiness@gmail.com" || e === "bohemianoasislodge@gmail.com"
  );
}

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

    if (isInternalLeadEmail(email)) {
      return NextResponse.json(
        {
          error:
            "Skipped: management inbox addresses cannot be ingested as applicant leads.",
        },
        { status: 400 }
      );
    }

    const currentMonthBatch = new Date().toISOString().slice(0, 7); // e.g. "2026-08"

    // 1. Run Automated Background OSINT Screening (local/prisma path only)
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

    // 3. Dispatch Email Auto-Reply to Applicant only (if email provided)
    let autoReplyResult: any = null;
    if (lead.email && !isInternalLeadEmail(lead.email)) {
      autoReplyResult = await sendApplicantAutoReply(lead.email, lead.name);
    }

    // 4. Do NOT email management here.
    // Sheet bots set BackgroundStatus → "Summary Ready"; Apps Script
    // checkAndNotifyReadyLeads() sends exactly one alert and stamps notified=Yes.

    return NextResponse.json(
      {
        success: true,
        message:
          "Lead ingested. Applicant auto-reply sent when email present. Management is NOT emailed until BackgroundStatus is Summary Ready (Apps Script).",
        lead,
        emailOutreach: {
          applicantSent: !!(lead.email && autoReplyResult),
          managerRecipient: LEE_BUSINESS_EMAIL,
          dossierStatus: "DEFERRED_UNTIL_SUMMARY_READY",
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
