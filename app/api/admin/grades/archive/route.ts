import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getTeacherProfileBySession, isClassInList } from "@/lib/teacher-helper";
import { getGradebookData } from "@/app/(admin)/admin/report/grade-calculator";
import { getHomeroomTeacher } from "@/config/school-config";
import { revalidatePath } from "next/cache";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const studentId = searchParams.get("student_id");
    const className = searchParams.get("class_name");

    const where: any = {};
    if (studentId) where.student_id = studentId;
    if (className && className !== "Semua") where.class_name = { contains: className };

    const archives = await prisma.academicReportArchive.findMany({
      where,
      orderBy: { archived_at: "desc" },
      include: {
        student: {
          select: { id: true, name: true, nis: true, classMajor: true },
        },
      },
    });

    return NextResponse.json({ success: true, archives });
  } catch (error: any) {
    console.error("GET /api/admin/grades/archive error:", error);
    return NextResponse.json(
      { success: false, error: error?.message || "Gagal mengambil data arsip rapor" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const teacherProfile = await getTeacherProfileBySession(session);
    const body = await request.json();
    const {
      academic_year = "2024/2025",
      semester = "Ganjil",
      class_name,
      student_ids,
    } = body;

    if (!academic_year || !semester) {
      return NextResponse.json(
        { success: false, error: "Tahun Ajaran dan Semester wajib diisi" },
        { status: 400 }
      );
    }

    // Jika guru, pastikan kelas yang diarsipkan adalah kelas binaan/ajarnya
    if (teacherProfile && teacherProfile.assignedClasses.length > 0) {
      if (class_name && class_name !== "Semua" && !isClassInList(class_name, teacherProfile.assignedClasses)) {
        return NextResponse.json(
          { success: false, error: "Anda hanya dapat mengarsipkan rapor untuk kelas ajar Anda" },
          { status: 403 }
        );
      }
    }

    // Ambil data kalkulasi nilai terkini untuk kelas / siswa terkait
    const gradebook = await getGradebookData(
      class_name && class_name !== "Semua" ? class_name : "",
      "",
      teacherProfile
    );

    let targetStudents = gradebook.students;
    if (student_ids && Array.isArray(student_ids) && student_ids.length > 0) {
      targetStudents = targetStudents.filter((s) => student_ids.includes(s.id));
    }

    if (targetStudents.length === 0) {
      return NextResponse.json(
        { success: false, error: "Tidak ada siswa yang memenuhi syarat untuk diarsipkan" },
        { status: 400 }
      );
    }

    const savedArchives = [];
    for (const st of targetStudents) {
      const homeroom = getHomeroomTeacher(st.classMajor);

      const saved = await prisma.academicReportArchive.upsert({
        where: {
          student_id_academic_year_semester: {
            student_id: st.id,
            academic_year: String(academic_year).trim(),
            semester: String(semester).trim(),
          },
        },
        create: {
          student_id: st.id,
          class_name: st.classMajor,
          academic_year: String(academic_year).trim(),
          semester: String(semester).trim(),
          homeroom_name: homeroom.name,
          homeroom_nip: homeroom.nip,
          attendance_summary: st.attendance as any,
          assignments_detail: st.assignments.breakdown as any,
          final_grade: st.finalGrade,
          grade_letter: st.gradeLetter,
          grade_description: st.gradeDescription,
          warning_status: st.warningStatus,
          warning_reasons: st.warningReasons as any,
        },
        update: {
          class_name: st.classMajor,
          homeroom_name: homeroom.name,
          homeroom_nip: homeroom.nip,
          attendance_summary: st.attendance as any,
          assignments_detail: st.assignments.breakdown as any,
          final_grade: st.finalGrade,
          grade_letter: st.gradeLetter,
          grade_description: st.gradeDescription,
          warning_status: st.warningStatus,
          warning_reasons: st.warningReasons as any,
          archived_at: new Date(),
        },
      });

      savedArchives.push(saved);
    }

    revalidatePath("/admin/report");
    revalidatePath("/admin/grades");
    revalidatePath("/student/grades");

    return NextResponse.json({
      success: true,
      message: `Berhasil mengunci & mengarsipkan rapor untuk ${savedArchives.length} siswa (T.A ${academic_year} - Semester ${semester})`,
      count: savedArchives.length,
      academic_year,
      semester,
    });
  } catch (error: any) {
    console.error("POST /api/admin/grades/archive error:", error);
    return NextResponse.json(
      { success: false, error: error?.message || "Gagal mengarsipkan laporan nilai" },
      { status: 500 }
    );
  }
}
