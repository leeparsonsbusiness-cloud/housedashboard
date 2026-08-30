import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// Simple robust string similarity helper for fuzzy matching
function calculateSimilarity(str1: string, str2: string): number {
  const s1 = str1.toLowerCase().trim().replace(/[^a-z0-9 ]/g, "");
  const s2 = str2.toLowerCase().trim().replace(/[^a-z0-9 ]/g, "");

  if (s1 === s2) return 1.0;
  if (s1.includes(s2) || s2.includes(s1)) return 0.85;

  const words1 = s1.split(" ").filter(Boolean);
  const words2 = s2.split(" ").filter(Boolean);

  let matchCount = 0;
  for (const w1 of words1) {
    if (words2.some((w2) => w1 === w2 || (w1.length > 2 && (w2.includes(w1) || w1.includes(w2))))) {
      matchCount++;
    }
  }

  return (matchCount * 2) / (words1.length + words2.length);
}

// Automated parser for raw bank / payment notification email snippets
function parseRawPaymentEmail(rawText: string): {
  senderName: string;
  amount: number;
  paymentMethod: string;
} {
  let senderName = "";
  let amount = 0;
  let paymentMethod = "ZELLE";

  // 1. Detect Platform
  const lower = rawText.toLowerCase();
  if (lower.includes("venmo")) paymentMethod = "VENMO";
  else if (lower.includes("cash app") || lower.includes("square")) paymentMethod = "CASH_APP";
  else if (lower.includes("apple pay") || lower.includes("apple cash")) paymentMethod = "APPLE_PAY";
  else if (lower.includes("zelle") || lower.includes("chase quickpay") || lower.includes("bank of america") || lower.includes("wells fargo")) paymentMethod = "ZELLE";

  // 2. Extract Amount ($X,XXX.XX or $XXX)
  const amountMatch = rawText.match(/\$([0-9]{1,3}(?:,[0-9]{3})*(?:\.[0-9]{2})?|\b[0-9]+(?:\.[0-9]{2})?)/);
  if (amountMatch) {
    amount = parseFloat(amountMatch[1].replace(/,/g, ""));
  }

  // 3. Extract Sender Name
  // Patterns like: "received $1,150.00 from Marcus Vance", "Marcus Vance sent you $1,150", "from: Jane Doe"
  const fromMatch =
    rawText.match(/(?:from|sent by|received from)\s+([A-Za-z]+(?:\s+[A-Za-z]+)+)/i) ||
    rawText.match(/^([A-Za-z]+(?:\s+[A-Za-z]+)+)\s+sent you/i) ||
    rawText.match(/Sender:\s*([A-Za-z]+(?:\s+[A-Za-z]+)+)/i);

  if (fromMatch) {
    senderName = fromMatch[1].trim();
  }

  return { senderName, amount, paymentMethod };
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    let {
      rawSenderName,
      amount,
      paymentMethod = "ZELLE",
      rawEmailSnippet,
      rawEmailText,
      month = new Date().toISOString().slice(0, 7), // "2026-08"
    } = body;

    // If a raw email body is passed, parse it automatically
    if (rawEmailText && (!rawSenderName || !amount)) {
      const parsed = parseRawPaymentEmail(rawEmailText);
      if (parsed.senderName) rawSenderName = parsed.senderName;
      if (parsed.amount) amount = parsed.amount;
      if (parsed.paymentMethod) paymentMethod = parsed.paymentMethod;
      rawEmailSnippet = rawEmailText;
    }

    if (!rawSenderName || !amount) {
      return NextResponse.json(
        { error: "Could not determine Sender Name and Amount from payload." },
        { status: 400 }
      );
    }

    const parsedAmount = typeof amount === "string" ? parseFloat(amount) : amount;

    // Fetch all active/notice tenants
    const tenants = await prisma.tenant.findMany({
      where: { status: { in: ["ACTIVE", "NOTICE_GIVEN"] } },
      include: { room: { include: { property: true } } },
    });

    let bestMatch: (typeof tenants)[0] | null = null;
    let highestScore = 0;

    for (const tenant of tenants) {
      const score = calculateSimilarity(rawSenderName, tenant.name);
      if (score > highestScore) {
        highestScore = score;
        bestMatch = tenant;
      }
    }

    const isMatch = highestScore >= 0.65 && bestMatch !== null;

    if (isMatch && bestMatch) {
      // 1. Matched Transaction -> Save as PAID
      const transaction = await prisma.paymentTransaction.create({
        data: {
          tenantId: bestMatch.id,
          propertyId: bestMatch.room?.propertyId || null,
          rawSenderName: rawSenderName.trim(),
          amount: parsedAmount,
          paymentMethod: paymentMethod.toUpperCase(),
          status: "PAID",
          month,
          rawEmailSnippet: rawEmailSnippet || `Payment verified from ${rawSenderName} for ${bestMatch.name}`,
        },
        include: {
          tenant: { include: { room: { include: { property: true } } } },
          property: true,
        },
      });

      return NextResponse.json({
        success: true,
        matched: true,
        status: "PAID",
        message: `Fuzzy matched '${rawSenderName}' to active tenant '${bestMatch.name}' in ${bestMatch.room?.property?.name} (${bestMatch.room?.roomNumber}). Marked as Paid.`,
        transaction,
        tenant: bestMatch,
      });
    } else {
      // 2. Unmatched Transaction -> Save as NOT_PAID and trigger UrgentAlert
      const transaction = await prisma.paymentTransaction.create({
        data: {
          tenantId: null,
          propertyId: null,
          rawSenderName: rawSenderName.trim(),
          amount: parsedAmount,
          paymentMethod: paymentMethod.toUpperCase(),
          status: "NOT_PAID",
          month,
          rawEmailSnippet: rawEmailSnippet || `Unmatched inbound payment from '${rawSenderName}'.`,
        },
      });

      const alert = await prisma.urgentAlert.create({
        data: {
          title: `Unmatched Inbound Payment: $${parsedAmount.toLocaleString()} via ${paymentMethod}`,
          message: `Unmatched $${parsedAmount.toLocaleString()} payment received via ${paymentMethod} from '${rawSenderName}' — Click to assign to room.`,
          type: "UNMATCHED_PAYMENT",
          referenceId: transaction.id,
          isDismissed: false,
        },
      });

      return NextResponse.json({
        success: true,
        matched: false,
        status: "NOT_PAID",
        message: `No active tenant matched for '${rawSenderName}'. Alert generated for internal review.`,
        transaction,
        alert,
      });
    }
  } catch (error: any) {
    console.error("Error ingesting payment webhook:", error);
    return NextResponse.json(
      { error: error?.message || "Payment webhook ingestion error." },
      { status: 500 }
    );
  }
}
