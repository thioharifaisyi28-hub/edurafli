import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import path from "path";
import fs from "fs/promises";
import { randomUUID } from "crypto";

export const dynamic = "force-dynamic";

const ALLOWED_EXTENSIONS = [".pdf", ".doc", ".docx", ".xls", ".xlsx", ".zip"];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const contentType = request.headers.get("content-type") || "";

    let assignmentId = "";
    let fileUrl: string | null = null;
    let notes: string | null = null;
    let uploadedFile: File | null = null;

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      assignmentId = (formData.get("assignmentId") as string) || "";
      fileUrl = (formData.get("fileUrl") as string)?.trim() || null;
      notes = (formData.get("notes") as string)?.trim() || null;
      uploadedFile = formData.get("file") as File | null;
    } else {
      const body = await request.json();
      assignmentId = body.assignmentId || "";
      fileUrl = body.fileUrl?.trim() || null;
      notes = body.notes?.trim() || null;
    }

    if (!assignmentId) {
      return NextResponse.json(
        { success: false, error: "assignmentId wajib disertakan" },
        { status: 400 }
      );
    }

    // Must have at least a link OR an uploaded file
    const hasFile = uploadedFile && uploadedFile.size > 0 && uploadedFile.name;
    if (!fileUrl && !hasFile) {
      return NextResponse.json(
        { success: false, error: "Harap unggah file dokumen atau masukkan tautan tugas" },
        { status: 400 }
      );
    }

    let savedFilePath: string | null = null;
    let savedFileName: string | null = null;

    if (hasFile) {
      // 1. Validate file extension
      const ext = path.extname(uploadedFile!.name).toLowerCase();
      if (!ALLOWED_EXTENSIONS.includes(ext)) {
        return NextResponse.json(
          {
            success: false,
            error: `Format file ${ext} tidak diizinkan. Gunakan format: ${ALLOWED_EXTENSIONS.join(", ")}`,
          },
          { status: 400 }
        );
      }

      // 2. Validate file size (max 5MB)
      if (uploadedFile!.size > MAX_FILE_SIZE) {
        return NextResponse.json(
          {
            success: false,
            error: "Ukuran file melebihi batas maksimal 5MB",
          },
          { status: 400 }
        );
      }

      // 3. Prepare target directory
      const uploadDir = path.join(process.cwd(), "public", "uploads", "tugas");
      await fs.mkdir(uploadDir, { recursive: true });

      // 4. Generate safe unique filename
      const sanitizedBaseName = path
        .basename(uploadedFile!.name, ext)
        .replace(/[^a-zA-Z0-9_-]/g, "_")
        .substring(0, 40);
      const uniqueFileName = `${Date.now()}-${randomUUID().substring(0, 8)}-${sanitizedBaseName}${ext}`;
      const fullPath = path.join(uploadDir, uniqueFileName);

      // 5. Save buffer to disk
      const bytes = await uploadedFile!.arrayBuffer();
      const buffer = Buffer.from(bytes);
      await fs.writeFile(fullPath, buffer);

      savedFilePath = `/uploads/tugas/${uniqueFileName}`;
      savedFileName = uploadedFile!.name;
    }

    const studentId = session.user.id;

    // Check assignment deadline
    const assignment = await prisma.assignment.findUnique({
      where: { id: assignmentId },
      select: { id: true, title: true, deadline: true },
    });

    const isLate = assignment?.deadline ? new Date() > new Date(assignment.deadline) : false;

    const existing = await prisma.submission.findFirst({
      where: {
        assignment_id: assignmentId,
        student_id: studentId,
      },
    });

    // Fallback file_url for backward compatibility with existing views
    const effectiveFileUrl = fileUrl || savedFilePath || "";

    let submission;
    if (existing) {
      submission = await prisma.submission.update({
        where: { id: existing.id },
        data: {
          file_url: effectiveFileUrl,
          file_path: savedFilePath || existing.file_path,
          file_name: savedFileName || existing.file_name,
          notes: notes || existing.notes,
          submitted_at: new Date(),
        },
      });
    } else {
      submission = await prisma.submission.create({
        data: {
          assignment_id: assignmentId,
          student_id: studentId,
          file_url: effectiveFileUrl,
          file_path: savedFilePath,
          file_name: savedFileName,
          notes: notes,
          submitted_at: new Date(),
        },
      });
    }

    // Auto post message to discussion
    const notesText = notes ? `\n\nCatatan Siswa: "${notes}"` : "";
    const lateText = isLate ? " (Status: Pengumpulan Terlambat)" : " (Status: Tepat Waktu)";
    
    let submissionSummary = "";
    if (savedFileName && fileUrl) {
      submissionSummary = `Saya telah mengumpulkan tugas dengan lampiran dokumen: ${savedFileName} dan tautan berkas: ${fileUrl}`;
    } else if (savedFileName) {
      submissionSummary = `Saya telah mengumpulkan tugas dengan lampiran dokumen: ${savedFileName}`;
    } else {
      submissionSummary = `Saya telah mengumpulkan tugas dengan tautan berkas:\n${fileUrl}`;
    }

    await prisma.discussionReply.create({
      data: {
        content: `${submissionSummary}${lateText}${notesText}`,
        assignmentId,
        userId: studentId,
      },
    });

    revalidatePath("/admin/assignments");
    revalidatePath(`/admin/assignments/${assignmentId}`);
    revalidatePath("/admin/dashboard");
    revalidatePath("/admin/grades");
    revalidatePath("/admin/report");
    revalidatePath("/student/study-room");
    revalidatePath("/student/dashboard");
    revalidatePath("/student/grades");

    return NextResponse.json({
      success: true,
      message: "Tugas berhasil dikumpulkan ke Guru!",
      isLate,
      submission,
    });
  } catch (error: any) {
    console.error("POST /api/student/submissions error:", error);
    return NextResponse.json(
      { success: false, error: error?.message || "Gagal mengumpulkan tugas" },
      { status: 500 }
    );
  }
}

