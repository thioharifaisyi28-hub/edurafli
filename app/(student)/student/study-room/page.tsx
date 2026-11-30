import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { StudyRoomClient, StudentStudyItem } from "./study-room-client";

export const dynamic = "force-dynamic";

function normalizeClass(name: string | null | undefined): string {
  return (name || "").toLowerCase().replace(/[\s-_]/g, "");
}

export default async function StudyRoomPage({
  searchParams,
}: {
  searchParams: Promise<{ taskId?: string }>;
}) {
  const resolvedParams = await searchParams;
  const initialTaskId = resolvedParams?.taskId;

  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    redirect("/login");
  }

  const studentId = session.user.id;

  // 1. Fetch data profil siswa
  const student = await prisma.user.findUnique({
    where: { id: studentId },
    select: { id: true, name: true, nis: true, classMajor: true },
  });

  const studentClass = student?.classMajor || "Kelas Siswa";
  const studentNorm = normalizeClass(studentClass);

  // 2. Fetch seluruh data guru untuk sinkronisasi pengajar di kelas siswa
  const allTeachers = await prisma.teacher.findMany({
    where: { isDeleted: false },
  });

  const classTeachers = allTeachers.filter((t) => {
    try {
      const classes: string[] = t.assignedClasses ? JSON.parse(t.assignedClasses) : [];
      return classes.some((c) => {
        const cNorm = normalizeClass(c);
        return cNorm === studentNorm || cNorm.includes(studentNorm) || studentNorm.includes(cNorm);
      });
    } catch {
      return false;
    }
  });

  const findTeacherForSubject = (subjName: string | null | undefined): string => {
    if (!subjName) return "Guru Pengampu";
    const sName = subjName.trim().toUpperCase();

    // Prioritas 1: Guru yang mengajar kelas siswa
    const matchedClassTeacher = classTeachers.find((t) => {
      try {
        const subjs: string[] = t.subjects ? JSON.parse(t.subjects) : [];
        return subjs.some((s) => s.toUpperCase() === sName);
      } catch {
        return false;
      }
    });

    if (matchedClassTeacher) return matchedClassTeacher.name;

    // Prioritas 2: Guru pengampu mapel secara umum
    const fallbackTeacher = allTeachers.find((t) => {
      try {
        const subjs: string[] = t.subjects ? JSON.parse(t.subjects) : [];
        return subjs.some((s) => s.toUpperCase() === sName);
      } catch {
        return false;
      }
    });

    return fallbackTeacher ? fallbackTeacher.name : "Guru Pengampu";
  };

  // 3. Fetch seluruh tugas aktif beserta materi pembelajaran, progres baca, dan balasan diskusi
  const allAssignments = await prisma.assignment.findMany({
    where: { isDeleted: false },
    include: {
      learningMaterials: {
        include: {
          progress: {
            where: { student_id: studentId },
          },
        },
      },
      submissions: {
        where: { student_id: studentId },
      },
      discussionReplies: {
        include: { user: true },
        orderBy: { createdAt: "asc" },
      },
    },
    orderBy: { created_at: "desc" },
  });

  // Filter tugas & modul yang ditujukan untuk kelas siswa (dengan normalisasi nama kelas)
  const classAssignments = allAssignments.filter((a) => {
    const matClass = a.learningMaterials?.[0]?.target_class;
    const targetClass = a.targetClass || matClass;
    if (!targetClass || targetClass === "Semua Kelas" || targetClass === "ALL" || targetClass === "Semua") return true;
    const aNorm = normalizeClass(targetClass);
    return aNorm.includes(studentNorm) || studentNorm.includes(aNorm);
  });

  // Kumpulkan seluruh mata pelajaran aktif yang diajarkan di kelas siswa ini
  const classSubjects = Array.from(
    new Set([
      ...classTeachers.flatMap((t) => {
        try {
          return t.subjects ? JSON.parse(t.subjects) : [];
        } catch {
          return [];
        }
      }),
      ...classAssignments.map((a) => a.subject).filter((s): s is string => Boolean(s)),
    ])
  ).sort();

  // Map ke format StudentStudyItem dengan informasi Guru Pengajar
  const studyItems: StudentStudyItem[] = classAssignments.map((assign) => {
    const mat = assign.learningMaterials?.[0];
    const userProgress = mat?.progress?.[0];
    const isRead =
      userProgress?.status === "SUDAH_DIBACA" || userProgress?.status === "SUDAH_DIUNDUH";

    const userSub = assign.submissions?.[0] || null;
    const itemSubject = assign.subject || mat?.subject_name || "Mata Pelajaran";
    const itemTeacher = assign.teacher_name || mat?.teacher_name || findTeacherForSubject(itemSubject);

    return {
      id: assign.id,
      materialId: mat?.id || null,
      title: mat?.title || assign.title,
      subject: itemSubject,
      teacherName: itemTeacher,
      targetClass: assign.targetClass || mat?.target_class || studentClass,
      meetingNumber: mat?.meeting_number || "Pertemuan 1 • Bab 1",
      materialType: mat?.material_type || "PDF",
      fileUrl: mat?.file_url || null,
      youtubeUrl: mat?.youtube_url || null,
      description: mat?.description || assign.description,
      deadline: assign.deadline.toISOString(),
      isRead,
      isSubmitted: !!userSub,
      submission: userSub
        ? {
            id: userSub.id,
            fileUrl: userSub.file_url,
            filePath: userSub.file_path,
            fileName: userSub.file_name,
            notes: userSub.notes,
            grade: userSub.grade,
            submittedAt: userSub.submitted_at.toISOString(),
          }
        : null,
      discussionReplies: assign.discussionReplies.map((r) => ({
        id: r.id,
        content: r.content,
        createdAt: r.createdAt.toISOString(),
        user: {
          id: r.user.id,
          name: r.user.name,
          role: r.user.role,
        },
      })),
    };
  });

  return (
    <StudyRoomClient
      items={studyItems}
      currentUserId={studentId}
      currentUserName={student?.name || "Siswa"}
      studentClass={studentClass}
      initialTaskId={initialTaskId}
      availableSubjects={classSubjects}
    />
  );
}
