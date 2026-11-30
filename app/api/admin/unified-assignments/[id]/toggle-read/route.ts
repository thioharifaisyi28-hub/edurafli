import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function POST(
  request: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  try {
    const { id: assignmentId } = await props.params;
    const body = await request.json();
    const { studentId, status } = body;

    if (!studentId) {
      return NextResponse.json(
        { success: false, error: "studentId wajib dikirim" },
        { status: 400 }
      );
    }

    // Find linked material
    const material = await prisma.learningMaterial.findFirst({
      where: { related_assignment_id: assignmentId },
    });

    if (!material) {
      return NextResponse.json(
        { success: false, error: "Materi pembelajaran tidak ditemukan untuk tugas ini." },
        { status: 404 }
      );
    }

    const nextStatus = status || "SUDAH_DIBACA";

    const progress = await prisma.materialProgress.upsert({
      where: {
        material_id_student_id: {
          material_id: material.id,
          student_id: studentId,
        },
      },
      update: {
        status: nextStatus,
        accessed_at: nextStatus === "BELUM_DIAKSES" ? null : new Date(),
      },
      create: {
        material_id: material.id,
        student_id: studentId,
        status: nextStatus,
        accessed_at: nextStatus === "BELUM_DIAKSES" ? null : new Date(),
      },
    });

    return NextResponse.json({
      success: true,
      message: `Status membaca siswa berhasil diubah menjadi: ${nextStatus}`,
      progress,
    });
  } catch (error: any) {
    console.error("POST /api/admin/unified-assignments/[id]/toggle-read error:", error);
    return NextResponse.json(
      { success: false, error: error?.message || "Gagal mengubah status baca" },
      { status: 500 }
    );
  }
}
