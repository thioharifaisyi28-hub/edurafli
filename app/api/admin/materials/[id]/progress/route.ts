import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const material = await prisma.learningMaterial.findUnique({
      where: { id },
      include: {
        assignment: true,
        progress: true,
      },
    });

    if (!material) {
      return NextResponse.json(
        { success: false, error: "Modul materi tidak ditemukan" },
        { status: 404 }
      );
    }

    // Find all active students in the target class
    const targetClassLower = (material.target_class || "").toLowerCase().replace(/[\s-_]/g, "");
    const allStudents = await prisma.user.findMany({
      where: { role: "student", isDeleted: false },
      include: {
        submissions: material.related_assignment_id
          ? {
              where: { assignment_id: material.related_assignment_id },
            }
          : false,
      },
      orderBy: { name: "asc" },
    });

    const classStudents = allStudents.filter((s) => {
      if (!material.target_class || material.target_class === "ALL" || material.target_class === "Semua Kelas") {
        return true;
      }
      const sClass = (s.classMajor || "").toLowerCase().replace(/[\s-_]/g, "");
      return sClass.includes(targetClassLower) || targetClassLower.includes(sClass);
    });

    const studentsProgress = classStudents.map((s) => {
      const prog = material.progress.find((p) => p.student_id === s.id);
      const sub = s.submissions && s.submissions.length > 0 ? s.submissions[0] : null;

      return {
        id: s.id,
        name: s.name,
        nis: s.nis || "-",
        gender: s.gender || "Laki-laki",
        classMajor: s.classMajor || material.target_class,
        status: prog?.status || "BELUM_DIAKSES",
        accessed_at: prog?.accessed_at || null,
        assignmentSubmitted: !!sub,
        assignmentGrade: sub?.grade !== undefined ? sub.grade : null,
      };
    });

    const readCount = studentsProgress.filter(
      (sp) => sp.status === "SUDAH_DIBACA" || sp.status === "SUDAH_DIUNDUH"
    ).length;

    const percentage = studentsProgress.length > 0
      ? Math.round((readCount / studentsProgress.length) * 100)
      : 0;

    return NextResponse.json({
      success: true,
      material: {
        id: material.id,
        title: material.title,
        subject_name: material.subject_name,
        target_class: material.target_class,
        meeting_number: material.meeting_number,
        description: material.description,
        material_type: material.material_type,
        file_url: material.file_url,
        youtube_url: material.youtube_url,
        related_assignment: material.assignment
          ? {
              id: material.assignment.id,
              title: material.assignment.title,
              deadline: material.assignment.deadline,
            }
          : null,
        stats: {
          totalStudents: studentsProgress.length,
          readStudentsCount: readCount,
          progressPercentage: percentage,
        },
      },
      students: studentsProgress,
    });
  } catch (error: any) {
    console.error("GET /api/admin/materials/[id]/progress error:", error);
    return NextResponse.json(
      { success: false, error: error?.message || "Gagal mengambil data progress" },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { student_id, status = "SUDAH_DIBACA" } = body;

    if (!student_id) {
      return NextResponse.json(
        { success: false, error: "ID Siswa wajib disertakan" },
        { status: 400 }
      );
    }

    const accessed_at = status !== "BELUM_DIAKSES" ? new Date() : null;

    const updated = await prisma.materialProgress.upsert({
      where: {
        material_id_student_id: {
          material_id: id,
          student_id,
        },
      },
      update: {
        status,
        accessed_at,
      },
      create: {
        material_id: id,
        student_id,
        status,
        accessed_at,
      },
    });

    return NextResponse.json({
      success: true,
      message: `Status materi siswa berhasil diubah menjadi ${status}`,
      progress: updated,
    });
  } catch (error: any) {
    console.error("POST /api/admin/materials/[id]/progress error:", error);
    return NextResponse.json(
      { success: false, error: error?.message || "Gagal memperbarui status materi" },
      { status: 500 }
    );
  }
}
