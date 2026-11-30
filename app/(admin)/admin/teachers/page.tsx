import { prisma } from "@/lib/prisma";
import { GraduationCap } from "lucide-react";
import { CLASS_LIST } from "@/lib/constants";
import { Teacher, SubjectSummary, SubjectItem } from "./types";
import { TeachersClientContainer } from "./teachers-client-container";
import { TeacherFormDialog } from "./teacher-form-dialog";
import { ImportTeacherButton } from "./import-teacher-button";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function TeachersPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "admin") {
    redirect("/admin/dashboard");
  }
  const resolvedParams = await searchParams;
  const search = typeof resolvedParams.search === "string" ? resolvedParams.search.trim().toLowerCase() : undefined;
  const status = typeof resolvedParams.status === "string" ? resolvedParams.status : undefined;
  const category = typeof resolvedParams.category === "string" ? resolvedParams.category : undefined;
  const kelas = typeof resolvedParams.kelas === "string" ? resolvedParams.kelas : undefined;
  const subjectParam = typeof resolvedParams.subject === "string" ? resolvedParams.subject : undefined;

  // 1. Fetch raw teachers and subjects in parallel
  const [rawTeachers, dbSubjects] = await Promise.all([
    prisma.teacher.findMany({
      where: {
        isDeleted: false,
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            role: true,
            status: true,
            nis: true,
            nip: true,
          },
        },
      },
      orderBy: { name: "asc" },
    }),
    prisma.subject.findMany({
      orderBy: { name: "asc" },
    }),
  ]);

  // 2. Format teachers
  const allTeachers: Teacher[] = rawTeachers.map((t) => {
    let subjects: string[] = [];
    let assignedClasses: string[] = [];

    try {
      subjects = t.subjects ? JSON.parse(t.subjects) : [];
    } catch {
      subjects = t.subjects ? t.subjects.split(",").map((s) => s.trim()) : [];
    }

    try {
      assignedClasses = t.assignedClasses ? JSON.parse(t.assignedClasses) : [];
    } catch {
      assignedClasses = t.assignedClasses ? t.assignedClasses.split(",").map((c) => c.trim()) : [];
    }

    return {
      id: t.id,
      userId: t.userId,
      nip: t.nip,
      name: t.name,
      email: t.email,
      phone: t.phone || "-",
      gender: t.gender || "Laki-laki",
      subjects,
      assignedClasses,
      homeroomClass: t.homeroomClass || null,
      status: t.status || "Aktif",
      created_at: t.created_at,
      updated_at: t.updated_at,
      user: t.user ? { ...t.user, status: t.user.status || "Aktif" } : null,
    };
  });

  // Filter teachers based on search and parameters
  const filteredTeachers = allTeachers.filter((t) => {
    if (search) {
      const matchName = t.name.toLowerCase().includes(search);
      const matchNip = t.nip.toLowerCase().replace(/\s+/g, "").includes(search.replace(/\s+/g, ""));
      const matchEmail = t.email.toLowerCase().includes(search);
      const matchSubj = t.subjects.some((s) => s.toLowerCase().includes(search));
      const matchHomeroom = t.homeroomClass?.toLowerCase().includes(search);

      if (!matchName && !matchNip && !matchEmail && !matchSubj && !matchHomeroom) {
        return false;
      }
    }

    if (status && status !== "Semua" && t.status !== status) {
      return false;
    }

    if (kelas && kelas !== "Semua Kelas" && !t.assignedClasses.includes(kelas) && t.homeroomClass !== kelas) {
      return false;
    }

    if (subjectParam && subjectParam !== "Semua" && !t.subjects.includes(subjectParam)) {
      return false;
    }

    return true;
  });

  // 3. Build Subject Summary for "Tampilan Per Mata Pelajaran"
  const allSubjectNames = Array.from(
    new Set([
      ...dbSubjects.map((s) => s.name),
      ...allTeachers.flatMap((t) => t.subjects),
    ])
  ).sort();

  const subjectsSummary: SubjectSummary[] = allSubjectNames
    .map((subjName) => {
      const foundDbSubj = dbSubjects.find((s) => s.name.toLowerCase() === subjName.toLowerCase());
      const cat = foundDbSubj?.category || "Umum";
      const code = foundDbSubj?.code || subjName.substring(0, 4).toUpperCase();
      const description = foundDbSubj?.description || `Mata Pelajaran ${subjName}`;

      const teachersForSubj = allTeachers
        .filter((t) => t.subjects.includes(subjName))
        .map((t) => ({
          id: t.id,
          name: t.name,
          nip: t.nip,
          email: t.email,
          assignedClasses: t.assignedClasses,
          homeroomClass: t.homeroomClass,
          status: t.status,
        }));

      const classesTaught = Array.from(
        new Set(teachersForSubj.flatMap((t) => t.assignedClasses))
      ).sort();

      return {
        id: foundDbSubj?.id || subjName,
        name: subjName,
        code,
        category: cat,
        description,
        totalTeachers: teachersForSubj.length,
        totalClasses: classesTaught.length,
        teachers: teachersForSubj,
        classes: classesTaught,
      };
    })
    .filter((subj) => {
      if (search) {
        const matchName = subj.name.toLowerCase().includes(search);
        const matchCode = subj.code.toLowerCase().includes(search);
        const matchTeacher = subj.teachers.some((t) => t.name.toLowerCase().includes(search));
        if (!matchName && !matchCode && !matchTeacher) return false;
      }

      if (!category || category === "Semua") return true;
      if (category === "Mata Pelajaran Aktif") return subj.totalTeachers > 0;
      return subj.category.toLowerCase() === category.toLowerCase();
    });

  const subjectItems: SubjectItem[] = dbSubjects.map((s) => ({
    id: s.id,
    name: s.name,
    code: s.code,
    category: s.category,
    description: s.description,
  }));

  return (
    <div className="space-y-6 w-full max-w-full flex flex-col mx-auto font-sans">
      {/* Top Header Section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 mb-2">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-blue-50 text-blue-700 text-xs font-semibold mb-3">
            <GraduationCap className="w-4 h-4" />
            T.A. 2024/2025 • Semester Genap
          </div>
          <h2 className="text-[28px] font-bold text-slate-900 mb-1 tracking-tight">
            Manajemen Data Guru
          </h2>
          <p className="text-slate-500 text-sm">
            Kelola data induk pendidik, penugasan mata pelajaran, kelas ajar, dan informasi akun login secara terpusat.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <ImportTeacherButton />
          <TeacherFormDialog availableSubjects={subjectItems} />
        </div>
      </div>

      {/* Main Client Container: Tab Switcher (Per Mapel / Semua Guru) & Filters */}
      <TeachersClientContainer
        initialTeachers={filteredTeachers}
        initialSubjectsSummary={subjectsSummary}
        allSubjects={subjectItems}
        allClasses={CLASS_LIST}
        searchParams={{ search, status, category, kelas, subject: subjectParam }}
      />
    </div>
  );
}
