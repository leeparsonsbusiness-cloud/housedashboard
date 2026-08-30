import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { writeFile, unlink, mkdir } from "fs/promises";
import path from "path";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const tenantId = formData.get("tenantId") as string | null;
    const docType = (formData.get("docType") as string) || "OTHER";
    const customName = formData.get("customName") as string | null;

    if (!file || !tenantId) {
      return NextResponse.json(
        { error: "File and Tenant ID are required." },
        { status: 400 }
      );
    }

    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
    });

    if (!tenant) {
      return NextResponse.json({ error: "Tenant not found." }, { status: 404 });
    }

    // Ensure tenant directory exists
    const uploadsDir = path.join(process.cwd(), "public", "uploads", "tenants", tenantId);
    await mkdir(uploadsDir, { recursive: true });

    // Clean filename and write to disk
    const timestamp = Date.now();
    const originalName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const filename = `${timestamp}_${originalName}`;
    const filePath = path.join(uploadsDir, filename);

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    await writeFile(filePath, buffer);

    const publicUrl = `/uploads/tenants/${tenantId}/${filename}`;
    const fileSizeFormatted =
      file.size > 1024 * 1024
        ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
        : `${Math.round(file.size / 1024)} KB`;

    // Update tenant documents in SQLite
    let currentDocs: any[] = [];
    try {
      currentDocs = tenant.documents ? JSON.parse(tenant.documents) : [];
    } catch (e) {
      currentDocs = [];
    }

    const newDoc = {
      id: `${timestamp}`,
      name: customName || file.name,
      type: docType,
      size: fileSizeFormatted,
      verified: true,
      uploadDate: new Date().toISOString().slice(0, 10),
      url: publicUrl,
      filename,
    };

    const updatedDocs = [newDoc, ...currentDocs];

    await prisma.tenant.update({
      where: { id: tenantId },
      data: {
        documents: JSON.stringify(updatedDocs),
      },
    });

    return NextResponse.json({
      success: true,
      message: "Document uploaded successfully.",
      document: newDoc,
      documents: updatedDocs,
    });
  } catch (error: any) {
    console.error("Error uploading document:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to upload file." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const tenantId = searchParams.get("tenantId");
    const docId = searchParams.get("docId");

    if (!tenantId || !docId) {
      return NextResponse.json(
        { error: "tenantId and docId are required." },
        { status: 400 }
      );
    }

    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
    });

    if (!tenant) {
      return NextResponse.json({ error: "Tenant not found." }, { status: 404 });
    }

    let currentDocs: any[] = [];
    try {
      currentDocs = tenant.documents ? JSON.parse(tenant.documents) : [];
    } catch (e) {
      currentDocs = [];
    }

    const targetDoc = currentDocs.find((d: any) => d.id === docId || d.url === docId);
    const updatedDocs = currentDocs.filter((d: any) => d.id !== docId && d.url !== docId);

    // Delete file from disk if present
    if (targetDoc?.filename) {
      try {
        const filePath = path.join(
          process.cwd(),
          "public",
          "uploads",
          "tenants",
          tenantId,
          targetDoc.filename
        );
        await unlink(filePath);
      } catch (e) {
        // File may not exist if it was seeded mock
      }
    }

    await prisma.tenant.update({
      where: { id: tenantId },
      data: {
        documents: JSON.stringify(updatedDocs),
      },
    });

    return NextResponse.json({
      success: true,
      message: "Document deleted.",
      documents: updatedDocs,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || "Failed to delete document." },
      { status: 500 }
    );
  }
}
