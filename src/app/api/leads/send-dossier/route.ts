import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendDossierReportToLee, LEE_BUSINESS_EMAIL } from "@/lib/email";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { leadId } = body;

    if (!leadId) {
      return NextResponse.json({ error: "Lead ID is required." }, { status: 400 });
    }

    const lead = await prisma.lead.findUnique({
      where: { id: leadId },
    });

    if (!lead) {
      return NextResponse.json({ error: "Lead not found." }, { status: 404 });
    }

    const result = await sendDossierReportToLee(lead);

    return NextResponse.json({
      success: true,
      message: `Applicant dossier report dispatched to ${LEE_BUSINESS_EMAIL}.`,
      result,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || "Failed to dispatch dossier." },
      { status: 500 }
    );
  }
}
