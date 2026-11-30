import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getTeacherProfileBySession, isAssignmentForTeacher, isClassInList } from "@/lib/teacher-helper";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const teacherProfile = await getTeacherProfileBySession(session);

    const { searchParams } = new URL(request.url);
    const targetClass = searchParams.get("targetClass") || "";
    const contentType = searchParams.get("contentType") || "";
    const search = searchParams.get("search") || "";

    const whereClause: any = { isDeleted: false };
    if (targetClass && targetClass !== "ALL" && targetClass !== "Semua") {
      whereClause.targetClass = { contains: targetClass };
    }
    if (search) {
      whereClause.OR = [
        { title: { contains: search } },
        { subject: { contains: search } },
        { description: { contains: search } },
      ];
    }

    const assignments = await prisma.assignment.findMany({
      where: whereClause,
      include: {
        learningMaterials: {
          include: {
            progress: {
              include: {
                student: {
                  select: { id: true, name: true, nis: true, classMajor: true },
                },
              },
            },
          },
        },
        submissions: {
          include: {
            student: {
              select: { id: true, name: true, nis: true },
            },
          },
          orderBy: { submitted_at: "desc" },
        },
        discussionReplies: {
          include: {
            user: {
              select: { id: true, name: true, role: true },
            },
          },
          orderBy: { createdAt: "asc" },
        },
      },
      orderBy: { created_at: "desc" },
    });

    // Jika user adalah guru, filter tugas hanya untuk kelas & mapel yang diampu
    const filteredAssignments = teacherProfile
      ? assignments.filter((assign) => isAssignmentForTeacher(assign, teacherProfile))
      : assignments;

    // All active students for accurate class denominators
    const allStudents = await prisma.user.findMany({
      where: { role: "student", isDeleted: false },
      select: { id: true, name: true, nis: true, classMajor: true },
    });

    const unifiedList = filteredAssignments.map((assign) => {
      const mat = assign.learningMaterials?.[0];

      // Identify students for target class
      const targetClassRaw = assign.targetClass || mat?.target_class || "Semua Kelas";
      const targetClassLower = targetClassRaw.toLowerCase().replace(/[\s-_]/g, "");

      const classStudents = allStudents.filter((s) => {
        if (targetClassRaw === "Semua Kelas" || targetClassRaw === "ALL") return true;
        const sClassLower = (s.classMajor || "").toLowerCase().replace(/[\s-_]/g, "");
        return sClassLower.includes(targetClassLower) || targetClassLower.includes(sClassLower);
      });

      const totalStudents = classStudents.length > 0 ? classStudents.length : 4;

      // Reading progress mapping
      const studentReadings = classStudents.map((cs) => {
        const foundProgress = mat?.progress?.find((p) => p.student_id === cs.id);
        return {
          studentId: cs.id,
          studentName: cs.name,
          studentNis: cs.nis || "-",
          status: (foundProgress?.status as any) || "BELUM_DIAKSES",
          accessedAt: foundProgress?.accessed_at ? foundProgress.accessed_at.toISOString() : null,
        };
      });

      const readStudentsCount = studentReadings.filter(
        (r) => r.status === "SUDAH_DIBACA" || r.status === "SUDAH_DIUNDUH"
      ).length;

      const readPercentage = totalStudents > 0
        ? Math.min(100, Math.round((readStudentsCount / totalStudents) * 100))
        : 0;

      // Submissions mapping
      const submittedCount = assign.submissions.length;
      const gradedCount = assign.submissions.filter((s) => s.grade !== null).length;

      const formattedSubmissions = assign.submissions.map((s) => ({
        id: s.id,
        studentId: s.student.id,
        studentName: s.student.name,
        studentNis: s.student.nis || "-",
        submittedAt: s.submitted_at.toISOString(),
        fileUrl: s.file_url,
        grade: s.grade,
      }));

      return {
        id: assign.id,
        materialId: mat?.id || null,
        title: mat?.title || assign.title,
        subject: assign.subject || mat?.subject_name || "Mata Pelajaran",
        targetClass: targetClassRaw,
        meetingNumber: mat?.meeting_number || "Pertemuan 1 • Bab 1",
        materialType: mat?.material_type || "PDF",
        fileUrl: mat?.file_url || null,
        youtubeUrl: mat?.youtube_url || null,
        description: mat?.description || assign.description,
        deadline: assign.deadline.toISOString(),
        createdAt: assign.created_at.toISOString(),
        teacherId: assign.teacher_id || mat?.teacher_id || null,
        teacherName: assign.teacher_name || mat?.teacher_name || null,
        readingStats: {
          totalStudents,
          readStudentsCount,
          progressPercentage: readPercentage,
        },
        submissionStats: {
          totalStudents,
          submittedCount,
          gradedCount,
        },
        discussionRepliesCount: assign.discussionReplies.length,
        discussionReplies: assign.discussionReplies.map((r) => ({
          id: r.id,
          content: r.content,
          createdAt: r.createdAt.toISOString(),
          user: r.user,
        })),
        submissions: formattedSubmissions,
        studentReadings,
      };
    });

    // Content Type Filter
    const filtered = contentType && contentType !== "Semua"
      ? unifiedList.filter((item) => {
          if (contentType === "PDF") return item.materialType === "PDF";
          if (contentType === "PPT") return item.materialType === "PPT";
          if (contentType === "VIDEO") return item.materialType === "VIDEO_YOUTUBE";
          return true;
        })
      : unifiedList;

    return NextResponse.json({
      success: true,
      items: filtered,
    });
  } catch (error: any) {
    console.error("GET /api/admin/unified-assignments error:", error);
    return NextResponse.json(
      { success: false, error: error?.message || "Gagal mengambil data modul & tugas" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      title,
      subject,
      targetClass,
      meetingNumber = "Pertemuan 1 • Bab 1",
      materialType = "PDF",
      fileUrl = null,
      youtubeUrl = null,
      deadline,
      description,
      teacherId,
      teacherName,
    } = body;

    if (!title || !subject || !targetClass || !deadline || !description) {
      return NextResponse.json(
        { success: false, error: "Mohon isi semua data wajib (Judul, Mapel, Kelas, Deadline, Deskripsi)" },
        { status: 400 }
      );
    }

    // 1. Resolve Teacher & validasi hak akses kelas/mapel jika yang membuat adalah guru
    const session = await getServerSession(authOptions);
    const teacherProfile = await getTeacherProfileBySession(session);

    let finalTeacherId = teacherId || null;
    let finalTeacherName = teacherName || null;

    if (teacherProfile) {
      finalTeacherId = teacherProfile.id;
      finalTeacherName = teacherProfile.name;

      // Validasi: pastikan kelas target sesuai dengan kelas ajar resmi guru
      if (!isClassInList(targetClass, teacherProfile.assignedClasses)) {
        return NextResponse.json(
          {
            success: false,
            error: `Akses ditolak: Anda hanya ditugaskan mengajar di kelas: ${teacherProfile.assignedClasses.join(", ")}`,
          },
          { status: 403 }
        );
      }
    } else if (!finalTeacherName) {
      const teachers = await prisma.teacher.findMany({ where: { isDeleted: false } });
      const matchedTeacher = teachers.find((t) => {
        try {
          const subjs: string[] = t.subjects ? JSON.parse(t.subjects) : [];
          const classes: string[] = t.assignedClasses ? JSON.parse(t.assignedClasses) : [];
          const matchSubj = subjs.some((s) => s.toUpperCase() === subject.toUpperCase());
          const matchClass = classes.some((c) => c.toUpperCase() === targetClass.toUpperCase() || targetClass.toUpperCase().includes(c.toUpperCase()));
          return matchSubj && matchClass;
        } catch {
          return false;
        }
      }) || teachers.find((t) => {
        try {
          const subjs: string[] = t.subjects ? JSON.parse(t.subjects) : [];
          return subjs.some((s) => s.toUpperCase() === subject.toUpperCase());
        } catch {
          return false;
        }
      });

      if (matchedTeacher) {
        finalTeacherId = matchedTeacher.id;
        finalTeacherName = matchedTeacher.name;
      }
    }

    // 2. Clean YouTube URL if applicable
    let cleanYoutubeUrl = youtubeUrl;
    if (materialType === "VIDEO_YOUTUBE" && youtubeUrl) {
      const match = youtubeUrl.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/);
      if (match && match[1]) {
        cleanYoutubeUrl = `https://www.youtube.com/watch?v=${match[1]}`;
      }
    }

    // 3. Create Assignment in Database
    const assignment = await prisma.assignment.create({
      data: {
        title,
        subject,
        targetClass,
        deadline: new Date(deadline),
        description,
        teacher_id: finalTeacherId,
        teacher_name: finalTeacherName,
      },
    });

    // 4. Create LearningMaterial linked to assignment
    const material = await prisma.learningMaterial.create({
      data: {
        title,
        subject_name: subject,
        target_class: targetClass,
        meeting_number: meetingNumber,
        description,
        material_type: materialType,
        file_url: fileUrl,
        youtube_url: cleanYoutubeUrl,
        related_assignment_id: assignment.id,
        teacher_id: finalTeacherId,
        teacher_name: finalTeacherName,
      },
    });

    // 5. Initialize Student Reading Progress
    const targetClassLower = targetClass.toLowerCase().replace(/[\s-_]/g, "");
    const allStudents = await prisma.user.findMany({
      where: { role: "student", isDeleted: false },
    });

    const relevantStudents = allStudents.filter((s) => {
      if (targetClass === "Semua Kelas" || targetClass === "ALL") return true;
      const sClass = (s.classMajor || "").toLowerCase().replace(/[\s-_]/g, "");
      return sClass.includes(targetClassLower) || targetClassLower.includes(sClass);
    });

    for (const student of relevantStudents) {
      await prisma.materialProgress.create({
        data: {
          material_id: material.id,
          student_id: student.id,
          status: "BELUM_DIAKSES",
        },
      });
    }

    return NextResponse.json({
      success: true,
      message: "Modul pembelajaran & penugasan berhasil dibuat!",
      assignment,
      material,
    });
  } catch (error: any) {
    console.error("POST /api/admin/unified-assignments error:", error);
    return NextResponse.json(
      { success: false, error: error?.message || "Gagal menyimpan modul & penugasan" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      id,
      title,
      subject,
      targetClass,
      meetingNumber,
      materialType,
      fileUrl,
      youtubeUrl,
      deadline,
      description,
      teacherId,
      teacherName,
    } = body;

    if (!id) {
      return NextResponse.json({ success: false, error: "ID tugas wajib disertakan" }, { status: 400 });
    }

    // 1. Auto-resolve teacher if not given
    let finalTeacherId = teacherId || null;
    let finalTeacherName = teacherName || null;

    if (!finalTeacherName && subject && targetClass) {
      const teachers = await prisma.teacher.findMany({ where: { isDeleted: false } });
      const matchedTeacher = teachers.find((t) => {
        try {
          const subjs: string[] = t.subjects ? JSON.parse(t.subjects) : [];
          const classes: string[] = t.assignedClasses ? JSON.parse(t.assignedClasses) : [];
          return subjs.some((s) => s.toUpperCase() === subject.toUpperCase()) &&
                 classes.some((c) => c.toUpperCase() === targetClass.toUpperCase() || targetClass.toUpperCase().includes(c.toUpperCase()));
        } catch {
          return false;
        }
      });
      if (matchedTeacher) {
        finalTeacherId = matchedTeacher.id;
        finalTeacherName = matchedTeacher.name;
      }
    }

    // Update assignment
    const updatedAssign = await prisma.assignment.update({
      where: { id },
      data: {
        title: title || undefined,
        subject: subject || undefined,
        targetClass: targetClass || undefined,
        deadline: deadline ? new Date(deadline) : undefined,
        description: description || undefined,
        teacher_id: finalTeacherId !== undefined ? finalTeacherId : undefined,
        teacher_name: finalTeacherName !== undefined ? finalTeacherName : undefined,
      },
    });

    // Update learning material if linked
    const linkedMat = await prisma.learningMaterial.findFirst({
      where: { related_assignment_id: id },
    });

    if (linkedMat) {
      await prisma.learningMaterial.update({
        where: { id: linkedMat.id },
        data: {
          title: title || undefined,
          subject_name: subject || undefined,
          target_class: targetClass || undefined,
          meeting_number: meetingNumber || undefined,
          material_type: materialType || undefined,
          file_url: fileUrl !== undefined ? fileUrl : undefined,
          youtube_url: youtubeUrl !== undefined ? youtubeUrl : undefined,
          description: description || undefined,
          teacher_id: finalTeacherId !== undefined ? finalTeacherId : undefined,
          teacher_name: finalTeacherName !== undefined ? finalTeacherName : undefined,
        },
      });
    }

    return NextResponse.json({
      success: true,
      message: "Modul pembelajaran & penugasan berhasil diperbarui!",
      assignment: updatedAssign,
    });
  } catch (error: any) {
    console.error("PUT /api/admin/unified-assignments error:", error);
    return NextResponse.json(
      { success: false, error: error?.message || "Gagal memperbarui data" },
      { status: 500 }
    );
  }
}
