import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// Helper to parse CSV string into array of objects
function parseCsv(csvText: string): any[] {
  const lines = csvText.trim().split("\n").filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];

  const headers = lines[0].split(",").map((h) => h.trim().replace(/^["']|["']$/g, ""));
  const rows: any[] = [];

  for (let i = 1; i < lines.length; i++) {
    const regex = /(?:,|\n|^)("(?:(?:"")*[^"]*)*"|[^",\n]*|(?:\n|$))/g;
    const matches: string[] = [];
    let match;
    while ((match = regex.exec(lines[i])) !== null) {
      if (match.index === regex.lastIndex) regex.lastIndex++;
      let val = match[1] ? match[1].trim() : "";
      if (val.startsWith('"') && val.endsWith('"')) {
        val = val.slice(1, -1).replace(/""/g, '"');
      }
      matches.push(val);
      if (matches.length > headers.length) break;
    }

    const rowObj: any = {};
    headers.forEach((h, idx) => {
      rowObj[h] = matches[idx] || "";
    });
    rows.push(rowObj);
  }

  return rows;
}

export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get("content-type") || "";
    let rows: any[] = [];
    let replaceExisting = false;

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const file = formData.get("file") as File | null;
      replaceExisting = formData.get("replaceExisting") === "true";

      if (!file) {
        return NextResponse.json({ error: "CSV file is required." }, { status: 400 });
      }

      const text = await file.text();
      rows = parseCsv(text);
    } else {
      const body = await req.json();
      replaceExisting = body.replaceExisting === true;
      if (body.csvText) {
        rows = parseCsv(body.csvText);
      } else if (Array.isArray(body.rows)) {
        rows = body.rows;
      }
    }

    if (rows.length === 0) {
      return NextResponse.json(
        { error: "No valid rows found in CSV. Please verify column headers." },
        { status: 400 }
      );
    }

    // Fetch existing properties
    const properties = await prisma.property.findMany();
    const victory = properties.find((p) => p.name.toLowerCase().includes("victory") || p.name.toLowerCase().includes("oakwood")) || properties[0];
    const westAdams = properties.find((p) => p.name.toLowerCase().includes("adams") || p.name.toLowerCase().includes("magnolia")) || properties[1];

    let importedCount = 0;
    const errors: string[] = [];

    // If replaceExisting, reset tenants and rooms
    if (replaceExisting) {
      await prisma.paymentTransaction.deleteMany();
      await prisma.tenant.deleteMany();
      await prisma.room.updateMany({
        data: {
          status: "VACANT",
        },
      });
    }

    for (const [idx, row] of rows.entries()) {
      try {
        const rowNum = idx + 1;
        const houseName = (row.house || row.House || row.property || row.Property || "").toLowerCase();
        const roomNumStr = (row.roomNumber || row.room || row.Room || row.RoomNumber || `Room ${rowNum}`).trim();
        const formattedRoomNumber = roomNumStr.toLowerCase().startsWith("room") ? roomNumStr : `Room ${roomNumStr}`;
        const name = (row.name || row.Name || row.tenantName || "").trim();
        const phone = (row.phone || row.Phone || "(818) 555-0000").trim();
        const email = (row.email || row.Email || "").trim() || `${name.toLowerCase().replace(/\s+/g, ".")}@coliving.internal`;
        const rentStr = row.monthlyRent || row.rent || row.Rent || row.MonthlyRent || "1000";
        const monthlyRent = parseFloat(String(rentStr).replace(/[^0-9.]/g, "")) || 1000;
        const moveInStr = row.moveInDate || row.moveIn || row.MoveInDate || "2026-01-01";
        const notes = row.notes || row.Notes || "Imported tenant via bulk CSV.";
        const emergencyContact = row.emergencyContact || row.EmergencyContact || null;

        // Identify property
        const targetProperty = houseName.includes("adams") || houseName.includes("west") || houseName.includes("magnolia") ? westAdams : victory;
        if (!targetProperty) {
          errors.push(`Row ${rowNum}: Target property not found.`);
          continue;
        }

        // Find or create room
        let room = await prisma.room.findFirst({
          where: {
            propertyId: targetProperty.id,
            roomNumber: formattedRoomNumber,
          },
        });

        if (!room) {
          room = await prisma.room.create({
            data: {
              propertyId: targetProperty.id,
              roomNumber: formattedRoomNumber,
              monthlyRent,
              status: name ? "OCCUPIED" : "VACANT",
            },
          });
        } else {
          await prisma.room.update({
            where: { id: room.id },
            data: {
              monthlyRent,
              status: name ? "OCCUPIED" : "VACANT",
            },
          });
        }

        if (name) {
          // Create tenant linked to room
          const tenant = await prisma.tenant.create({
            data: {
              roomId: room.id,
              name,
              phone,
              email,
              moveInDate: new Date(moveInStr),
              status: "ACTIVE",
              notes,
              emergencyContact,
            },
          });

          // Create active month payment record
          const currentMonth = new Date().toISOString().slice(0, 7);
          const isPaid = (row.paid || row.Paid || row.status || "").toLowerCase().includes("paid");

          await prisma.paymentTransaction.create({
            data: {
              tenantId: tenant.id,
              propertyId: targetProperty.id,
              rawSenderName: name,
              amount: monthlyRent,
              paymentMethod: "ZELLE",
              status: isPaid ? "PAID" : "NOT_PAID",
              month: currentMonth,
              rawEmailSnippet: `Imported roster record for ${name} (${targetProperty.name})`,
            },
          });

          importedCount++;
        }
      } catch (err: any) {
        errors.push(`Row ${idx + 1}: ${err?.message || "Unknown import error"}`);
      }
    }

    return NextResponse.json({
      success: true,
      message: `Successfully imported and synced ${importedCount} tenants into SQLite database across Victory House & West Adams House.`,
      importedCount,
      errors: errors.length > 0 ? errors : undefined,
    });
  } catch (error: any) {
    console.error("Error processing CSV import:", error);
    return NextResponse.json(
      { error: error?.message || "CSV Import processing error." },
      { status: 500 }
    );
  }
}
