import { NextResponse } from "next/server";
import { postSheetAction } from "@/lib/sheetsApi";

export const dynamic = "force-dynamic";

/**
 * Asks Apps Script to email any leads with BackgroundStatus = Summary Ready
 * that are not yet notified=Yes. Safe to call repeatedly.
 */
export async function POST() {
  try {
    const result = await postSheetAction({ action: "checkLeadNotifications" });
    return NextResponse.json(result ?? { status: "success" });
  } catch (error: any) {
    console.error("notify-ready failed:", error);
    return NextResponse.json(
      { status: "error", error: error?.message || "Failed to notify ready leads" },
      { status: 500 }
    );
  }
}
