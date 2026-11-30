import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getTeacherProfileBySession, isClassInList } from "@/lib/teacher-helper";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const teacherProfile = await getTeacherProfileBySession(session);
    const isTeacher = Boolean(teacherProfile && teacherProfile.assignedClasses.length > 0);

    const { searchParams } = new URL(request.url);
    const targetClass = searchParams.get("targetClass") || "";
    const subject = searchParams.get("subject") || "";
    const search = searchParams.get("search") || "";

    const whereClause: any = {};
    if (targetClass && targetClass !== "ALL" && targetClass !== "Semua") {
      whereClause.target_class = { contains: targetClass };
    }
    if (subject && subject !== "Semua") {
      whereClause.subject_name = { contains: subject };
    }
    if (search) {
      whereClause.OR = [
        { title: { contains: search } },
        { subject_name: { contains: search } },
        { description: { contains: search } },
        { meeting_number: { contains: search } },
      ];
    }

    const rawMaterials = await prisma.learningMaterial.findMany({
      where: whereClause,
      include: {
        assignment: {
          select: {
            id: true,
            title: true,
            deadline: true,
            subject: true,
          },
        },
        progress: {
          include: {
            student: {
              select: {
                id: true,
                name: true,
                nis: true,
                classMajor: true,
              },
            },
          },
        },
      },
      orderBy: { created_at: "desc" },
    });

    const materials = isTeacher && teacherProfile
      ? rawMaterials.filter((m) => {
          const classMatch = isClassInList(m.target_class, teacherProfile.assignedClasses);
          const subjMatch = teacherProfile.subjects.some(
            (s) => s.toLowerCase() === (m.subject_name || "").toLowerCase()
          );
          return classMatch && subjMatch;
        })
      : rawMaterials;

    // Also fetch students per class to compute accurate progress percentages
    const allStudents = await prisma.user.findMany({
      where: { role: "student", isDeleted: false },
      select: { id: true, name: true, nis: true, classMajor: true },
    });

    const materialsWithStats = materials.map((m) => {
      // Find students belonging to this material's target class
      const targetClassLower = (m.target_class || "").toLowerCase().replace(/[\s-_]/g, "");
      const classStudents = allStudents.filter((s) => {
        if (!m.target_class || m.target_class === "Semua Kelas" || m.target_class === "ALL") return true;
        const sClassLower = (s.classMajor || "").toLowerCase().replace(/[\s-_]/g, "");
        return sClassLower.includes(targetClassLower) || targetClassLower.includes(sClassLower);
      });

      const totalClassStudents = classStudents.length > 0 ? classStudents.length : 4; // fallback minimum reasonable count

      const readStudentsCount = m.progress.filter(
        (p) => p.status === "SUDAH_DIBACA" || p.status === "SUDAH_DIUNDUH"
      ).length;

      const progressPercentage = totalClassStudents > 0
        ? Math.min(100, Math.round((readStudentsCount / totalClassStudents) * 100))
        : 0;

      return {
        ...m,
        stats: {
          totalStudents: totalClassStudents,
          readStudentsCount,
          progressPercentage,
        },
      };
    });

    return NextResponse.json({
      success: true,
      materials: materialsWithStats,
    });
  } catch (error: any) {
    console.error("GET /api/admin/materials error:", error);
    return NextResponse.json(
      { success: false, error: error?.message || "Gagal mengambil modul materi" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      title,
      subject_name,
      target_class,
      meeting_number,
      description,
      material_type = "PDF",
      file_url = null,
      youtube_url = null,
      related_assignment_id = null,
    } = body;

    if (!title || !subject_name || !target_class || !meeting_number || !description) {
      return NextResponse.json(
        { success: false, error: "Semua kolom wajib diisi lengkap." },
        { status: 400 }
      );
    }

    const session = await getServerSession(authOptions);
    const teacherProfile = await getTeacherProfileBySession(session);
    if (teacherProfile && teacherProfile.assignedClasses.length > 0) {
      if (!isClassInList(target_class, teacherProfile.assignedClasses)) {
        return NextResponse.json(
          {
            success: false,
            error: `Akses ditolak: Anda hanya mengajar di kelas: ${teacherProfile.assignedClasses.join(", ")}`,
          },
          { status: 403 }
        );
      }
      const teachesSubject = teacherProfile.subjects.some(
        (s) => s.toLowerCase() === (subject_name || "").toLowerCase()
      );
      if (!teachesSubject) {
        return NextResponse.json(
          {
            success: false,
            error: `Akses ditolak: Anda tidak ditugaskan untuk mengampu mata pelajaran ${subject_name}`,
          },
          { status: 403 }
        );
      }
    }

    // Clean YouTube URL if provided
    let cleanYoutubeUrl = youtube_url;
    if (material_type === "VIDEO_YOUTUBE" && youtube_url) {
      const match = youtube_url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/);
      if (match && match[1]) {
        cleanYoutubeUrl = `https://www.youtube.com/watch?v=${match[1]}`;
      }
    }

    const created = await prisma.learningMaterial.create({
      data: {
        title,
        subject_name,
        target_class,
        meeting_number,
        description,
        material_type,
        file_url,
        youtube_url: cleanYoutubeUrl,
        related_assignment_id: related_assignment_id && related_assignment_id !== "none" ? related_assignment_id : null,
      },
    });

    // Auto initialize progress for all students in target class
    const targetClassLower = target_class.toLowerCase().replace(/[\s-_]/g, "");
    const matchingStudents = await prisma.user.findMany({
      where: { role: "student", isDeleted: false },
    });

    const relevantStudents = matchingStudents.filter((s) => {
      const sClass = (s.classMajor || "").toLowerCase().replace(/[\s-_]/g, "");
      return sClass.includes(targetClassLower) || targetClassLower.includes(sClass);
    });

    for (const student of relevantStudents) {
      await prisma.materialProgress.create({
        data: {
          material_id: created.id,
          student_id: student.id,
          status: "BELUM_DIAKSES",
        },
      });
    }

    return NextResponse.json({
      success: true,
      message: "Modul materi baru berhasil disimpan!",
      material: created,
    });
  } catch (error: any) {
    console.error("POST /api/admin/materials error:", error);
    return NextResponse.json(
      { success: false, error: error?.message || "Gagal menyimpan modul materi" },
      { status: 500 }
    );
  }
}
