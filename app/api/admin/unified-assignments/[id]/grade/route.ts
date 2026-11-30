import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export const dynamic = "force-dynamic";

export async function POST(
  request: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  try {
    const { id: assignmentId } = await props.params;
    const body = await request.json();
    const { submissionId, grade, studentId, assignmentTitle } = body;

    if (!submissionId || grade === undefined || grade === null) {
      return NextResponse.json(
        { success: false, error: "Submission ID dan Nilai wajib dikirim." },
        { status: 400 }
      );
    }

    const numGrade = parseInt(grade, 10);
    if (isNaN(numGrade) || numGrade < 0 || numGrade > 100) {
      return NextResponse.json(
        { success: false, error: "Nilai harus berupa angka 0 - 100." },
        { status: 400 }
      );
    }

    // Update grade in database
    const feedbackMsg = body.feedback ? ` Catatan Evaluasi: "${body.feedback}"` : "";
    await prisma.$transaction([
      prisma.submission.update({
        where: { id: submissionId },
        data: { grade: numGrade },
      }),
      prisma.notification.create({
        data: {
          userId: studentId,
          message: `Tugas ${assignmentTitle || "Pembelajaran"} telah dinilai. Kamu mendapat nilai ${numGrade}.${feedbackMsg}`,
        },
      }),
    ]);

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
      message: `Nilai berhasil disimpan: ${numGrade}`,
      grade: numGrade,
    });
  } catch (error: any) {
    console.error("POST /api/admin/unified-assignments/[id]/grade error:", error);
    return NextResponse.json(
      { success: false, error: error?.message || "Gagal menyimpan nilai" },
      { status: 500 }
    );
  }
}
