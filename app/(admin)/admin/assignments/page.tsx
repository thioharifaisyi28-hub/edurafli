import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { UnifiedAssignmentsView } from "./unified-assignments-view";
import { UnifiedLearningItem } from "./unified-types";
import { getTeacherProfileBySession, isAssignmentForTeacher, isClassInList } from "@/lib/teacher-helper";

export const dynamic = "force-dynamic";

export default async function AssignmentsPage({
  searchParams
}: {
  searchParams: Promise<{ targetClass?: string }>
}) {
  const session = await getServerSession(authOptions);
  const teacherProfile = await getTeacherProfileBySession(session);

  const resolvedParams = await searchParams;
  const targetClass = resolvedParams?.targetClass;

  const whereClause: any = { isDeleted: false };
  if (targetClass && targetClass !== "ALL" && targetClass !== "Semua") {
    whereClause.targetClass = { contains: targetClass };
  }

  // 1. Fetch active assignments with attached learning materials, submissions, and discussion replies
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

  // Jika yang login adalah guru, filter tugas hanya untuk kelas & mapel yang ditugaskan
  const filteredAssignments = teacherProfile
    ? assignments.filter((assign) => isAssignmentForTeacher(assign, teacherProfile))
    : assignments;

  // 2. Fetch all active students to calculate class percentages
  const allStudents = await prisma.user.findMany({
    where: { role: "student", isDeleted: false },
    select: { id: true, name: true, nis: true, classMajor: true },
  });

  // 3. Map into UnifiedLearningItem structure
  const unifiedItems: UnifiedLearningItem[] = filteredAssignments.map((assign) => {
    const mat = assign.learningMaterials?.[0];

    // Identify target class students
    const targetClassRaw = assign.targetClass || mat?.target_class || "Semua Kelas";
    const targetClassLower = targetClassRaw.toLowerCase().replace(/[\s-_]/g, "");

    const classStudents = allStudents.filter((s) => {
      if (targetClassRaw === "Semua Kelas" || targetClassRaw === "ALL") return true;
      const sClassLower = (s.classMajor || "").toLowerCase().replace(/[\s-_]/g, "");
      return sClassLower.includes(targetClassLower) || targetClassLower.includes(sClassLower);
    });

    const totalStudents = classStudents.length > 0 ? classStudents.length : 4;

    // Student readings mapping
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
      fileUrl: s.file_url || s.file_path || null,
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

  return (
    <UnifiedAssignmentsView
      initialItems={unifiedItems}
      currentUserId={session?.user?.id || "admin"}
      teacherProfile={teacherProfile ? {
        id: teacherProfile.id,
        name: teacherProfile.name,
        subjects: teacherProfile.subjects,
        assignedClasses: teacherProfile.assignedClasses,
      } : undefined}
    />
  );
}


