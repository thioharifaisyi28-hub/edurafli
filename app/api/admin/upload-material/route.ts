import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import path from "path";
import fs from "fs/promises";
import { randomUUID } from "crypto";

export const dynamic = "force-dynamic";

const ALLOWED_EXTENSIONS = [
  ".pdf",
  ".ppt",
  ".pptx",
  ".doc",
  ".docx",
  ".xls",
  ".xlsx",
  ".zip",
  ".rar",
  ".txt",
];
const MAX_FILE_SIZE = 25 * 1024 * 1024; // 25MB

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user || session.user.role !== "admin") {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    if (!file || file.size === 0) {
      return NextResponse.json({ success: false, error: "Tidak ada file yang diunggah" }, { status: 400 });
    }

    const ext = path.extname(file.name).toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      return NextResponse.json(
        {
          success: false,
          error: `Format file ${ext} tidak diizinkan. Gunakan format dokumen yang didukung (${ALLOWED_EXTENSIONS.join(", ")})`,
        },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { success: false, error: "Ukuran file melebihi batas maksimal 25MB" },
        { status: 400 }
      );
    }

    const uploadDir = path.join(process.cwd(), "public", "uploads", "materials");
    await fs.mkdir(uploadDir, { recursive: true });

    const sanitizedBase = path
      .basename(file.name, ext)
      .replace(/[^a-zA-Z0-9_-]/g, "_")
      .substring(0, 50);
    const uniqueSuffix = `${Date.now()}_${randomUUID().substring(0, 6)}`;
    const finalFileName = `${sanitizedBase}_${uniqueSuffix}${ext}`;
    const destination = path.join(uploadDir, finalFileName);

    const buffer = Buffer.from(await file.arrayBuffer());
    await fs.writeFile(destination, buffer);

    const fileUrl = `/uploads/materials/${finalFileName}`;

    return NextResponse.json({
      success: true,
      fileUrl,
      fileName: file.name,
      fileSize: file.size,
      message: "File dokumen materi berhasil diunggah!",
    });
  } catch (err: any) {
    console.error("Upload error:", err);
    if (err?.code === "EROFS") {
      return NextResponse.json(
        {
          success: false,
          error:
            "Penyimpanan file lokal tidak didukung pada hosting serverless (Vercel). Silakan gunakan tipe materi Video YouTube atau Link Eksternal.",
        },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, error: err?.message || "Terjadi kesalahan saat mengunggah file" },
      { status: 500 }
    );
  }
}
