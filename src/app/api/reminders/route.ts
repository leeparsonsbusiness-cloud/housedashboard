import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendWeeklyMgmtRemindersEmail } from "@/lib/email";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const reminders = await prisma.mgmtReminder.findMany({
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ success: true, reminders });
  } catch (error: any) {
    console.error("Error fetching reminders:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to fetch management reminders." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    // If triggering manual email dispatch
    if (body.action === "send_now") {
      const activeReminders = await prisma.mgmtReminder.findMany({
        where: { isActive: true },
      });

      if (activeReminders.length === 0) {
        return NextResponse.json(
          { error: "No active management reminders to send." },
          { status: 400 }
        );
      }

      const emailResult = await sendWeeklyMgmtRemindersEmail(
        activeReminders,
        body.targetEmail || "leeparsonsbusiness@gmail.com"
      );

      // Update lastSentAt on active reminders
      await prisma.mgmtReminder.updateMany({
        where: { isActive: true },
        data: { lastSentAt: new Date() },
      });

      return NextResponse.json({
        success: true,
        message: `Weekly management checklist dispatched to ${body.targetEmail || "leeparsonsbusiness@gmail.com"}`,
        emailResult,
      });
    }

    const { title, description, frequency, dayOfWeek, targetEmail } = body;

    if (!title) {
      return NextResponse.json(
        { error: "Title is required for management reminder." },
        { status: 400 }
      );
    }

    const reminder = await prisma.mgmtReminder.create({
      data: {
        title,
        description: description || null,
        frequency: frequency || "WEEKLY",
        dayOfWeek: dayOfWeek || "MONDAY",
        targetEmail: targetEmail || "leeparsonsbusiness@gmail.com",
        isActive: true,
      },
    });

    return NextResponse.json({ success: true, reminder });
  } catch (error: any) {
    console.error("Error creating reminder:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to create reminder." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, isActive, title, description, frequency, dayOfWeek } = body;

    if (!id) {
      return NextResponse.json({ error: "Reminder ID is required." }, { status: 400 });
    }

    const data: any = {};
    if (isActive !== undefined) data.isActive = isActive;
    if (title !== undefined) data.title = title;
    if (description !== undefined) data.description = description;
    if (frequency !== undefined) data.frequency = frequency;
    if (dayOfWeek !== undefined) data.dayOfWeek = dayOfWeek;

    const reminder = await prisma.mgmtReminder.update({
      where: { id },
      data,
    });

    return NextResponse.json({ success: true, reminder });
  } catch (error: any) {
    console.error("Error updating reminder:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to update reminder." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Reminder ID is required." }, { status: 400 });
    }

    await prisma.mgmtReminder.delete({
      where: { id },
    });

    return NextResponse.json({ success: true, message: "Reminder deleted." });
  } catch (error: any) {
    console.error("Error deleting reminder:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to delete reminder." },
      { status: 500 }
    );
  }
}
