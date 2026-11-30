import { prisma } from "@/lib/prisma";
import { CreateStudentDialog } from "./create-student-dialog";
import { GraduationCap } from "lucide-react";
import { Prisma } from "@prisma/client";
import { ImportStudentButton } from "./import-student-button";
import { StudentsClientContainer } from "./students-client-container";
import { CLASS_LIST } from "@/lib/constants";
import { StudentWithAttendance, ClassSummary } from "./types";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getTeacherProfileBySession, isClassInList } from "@/lib/teacher-helper";

export const dynamic = "force-dynamic";

export default async function StudentsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const session = await getServerSession(authOptions);
  const teacherProfile = await getTeacherProfileBySession(session);
  const isTeacher = Boolean(teacherProfile);

  const resolvedParams = await searchParams;
  const search = typeof resolvedParams.search === "string" ? resolvedParams.search : undefined;
  const status = typeof resolvedParams.status === "string" ? resolvedParams.status : undefined;
  const kelas = typeof resolvedParams.kelas === "string" ? resolvedParams.kelas : undefined;
  const jurusan = typeof resolvedParams.jurusan === "string" ? resolvedParams.jurusan : undefined;
  const tab = typeof resolvedParams.tab === "string" ? resolvedParams.tab : undefined;

  const page = typeof resolvedParams.page === "string" ? parseInt(resolvedParams.page, 10) : 1;
  const limit = typeof resolvedParams.limit === "string" ? parseInt(resolvedParams.limit, 10) : 10;
  const skip = (page - 1) * limit;

  const where: Prisma.UserWhereInput = {
    role: "student",
    isDeleted: false,
    AND: [],
  };

  // Batasi filter data jika yang mengakses adalah Guru (hanya kelas ajar guru)
  if (isTeacher && teacherProfile && teacherProfile.assignedClasses.length > 0) {
    (where.AND as any[]).push({
      OR: teacherProfile.assignedClasses.map((cls) => ({
        classMajor: { contains: cls.replace(/\s+/g, "") },
      })).concat(
        teacherProfile.assignedClasses.map((cls) => ({
          classMajor: { contains: cls },
        }))
      ),
    });
  }

  if (search) {
    (where.AND as any[]).push({
      OR: [
        { name: { contains: search } },
        { nis: { contains: search } },
        { email: { contains: search } },
      ],
    });
  }

  if (status && status !== "Semua") {
    (where.AND as any[]).push({ status });
  }

  if (kelas && kelas !== "Semua Kelas") {
    (where.AND as any[]).push({ classMajor: { contains: kelas } });
  }

  if (jurusan && jurusan !== "Semua Jurusan") {
    (where.AND as any[]).push({ classMajor: { contains: jurusan } });
  }

  if ((where.AND as any[]).length === 0) {
    delete where.AND;
  }

  // Fetch paginated students for "Semua Siswa" tab and all active students for class cards
  const [paginatedRawStudents, totalStudents, allActiveStudents] = await Promise.all([
    prisma.user.findMany({
      where,
      skip,
      take: limit,
      include: {
        attendances: {
          orderBy: { attendance_date: "desc" },
        },
      },
      orderBy: { created_at: "desc" },
    }),
    prisma.user.count({ where }),
    prisma.user.findMany({
      where: {
        role: "student",
        isDeleted: false,
        ...(isTeacher && teacherProfile && teacherProfile.assignedClasses.length > 0
          ? {
              OR: teacherProfile.assignedClasses.map((cls) => ({
                classMajor: { contains: cls.replace(/\s+/g, "") },
              })).concat(
                teacherProfile.assignedClasses.map((cls) => ({
                  classMajor: { contains: cls },
                }))
              ),
            }
          : {}),
      },
      include: {
        attendances: {
          orderBy: { attendance_date: "desc" },
        },
      },
      orderBy: [{ classMajor: "asc" }, { name: "asc" }],
    }),
  ]);

  const mapStudentWithAttendance = (student: any): StudentWithAttendance => {
    let total_hadir = 0;
    let total_izin = 0;
    let total_sakit = 0;
    let total_alfa = 0;

    student.attendances?.forEach((att: any) => {
      const s = att.status?.toUpperCase();
      if (s === "HADIR") total_hadir++;
      else if (s === "IZIN") total_izin++;
      else if (s === "SAKIT") total_sakit++;
      else if (s === "ALFA") total_alfa++;
    });

    const total_records = total_hadir + total_izin + total_sakit + total_alfa;
    const attendance_percentage = total_records > 0
      ? Math.round((total_hadir / total_records) * 100)
      : 100;

    return {
      id: student.id,
      name: student.name,
      email: student.email,
      nis: student.nis,
      gender: student.gender,
      batch: student.batch,
      classMajor: student.classMajor || "Umum",
      status: student.status || "Aktif",
      total_hadir,
      total_izin,
      total_sakit,
      total_alfa,
      total_records,
      attendance_percentage,
      attendances: student.attendances || [],
    };
  };

  const paginatedStudents = paginatedRawStudents.map(mapStudentWithAttendance);
  const allStudents = allActiveStudents.map(mapStudentWithAttendance);

  // Compute classesSummary: jika guru, batasi HANYA pada kelas ajar resmi guru tersebut
  const allClasses: string[] = isTeacher && teacherProfile && teacherProfile.assignedClasses.length > 0
    ? teacherProfile.assignedClasses
    : Array.from(
        new Set([
          ...CLASS_LIST,
          ...allStudents.map((s) => s.classMajor).filter((c): c is string => Boolean(c)),
        ])
      ).sort();

  const classesSummary: ClassSummary[] = allClasses.map((className) => {
    const classStudents = allStudents.filter((s) => s.classMajor === className);
    const totalStudentsInClass = classStudents.length;

    let sumPercentage = 0;
    let classHadir = 0;
    let classIzin = 0;
    let classSakit = 0;
    let classAlfa = 0;

    classStudents.forEach((cs) => {
      sumPercentage += cs.attendance_percentage;
      classHadir += cs.total_hadir;
      classIzin += cs.total_izin;
      classSakit += cs.total_sakit;
      classAlfa += cs.total_alfa;
    });

    const averageAttendance = totalStudentsInClass > 0
      ? Math.round(sumPercentage / totalStudentsInClass)
      : 100;

    let major = "Umum";
    if (className.includes("IPA")) major = "IPA";
    else if (className.includes("IPS")) major = "IPS";

    return {
      className,
      major,
      totalStudents: totalStudentsInClass,
      averageAttendance,
      totalHadir: classHadir,
      totalIzin: classIzin,
      totalSakit: classSakit,
      totalAlfa: classAlfa,
    };
  });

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
            {isTeacher ? "Presensi & Kehadiran Siswa" : "Manajemen Data Siswa"}
          </h2>
          <p className="text-slate-500 text-sm">
            {isTeacher 
              ? "Pantau dan rekap kehadiran siswa, kelola presensi harian per rombel kelas, serta unduh rekap absensi."
              : "Kelola data induk siswa, status keaktifan akademik, dan informasi akun secara terpusat."}
          </p>
        </div>
        {!isTeacher ? (
          <div className="flex items-center gap-3">
            <ImportStudentButton />
            <CreateStudentDialog />
          </div>
        ) : (
          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-indigo-50 border border-indigo-200/80 text-indigo-700 text-xs font-bold shadow-2xs">
            <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse"></span>
            Mode Presensi & Jurnal Kelas
          </div>
        )}
      </div>

      {/* Main Client Container: Tab Switcher (Per Kelas / Semua Siswa) & Presensi */}
      <StudentsClientContainer
        initialStudents={allStudents}
        initialClassesSummary={classesSummary}
        totalStudents={totalStudents}
        page={page}
        limit={limit}
        searchParams={{ search, status, kelas, jurusan, tab }}
        isTeacher={isTeacher}
      />
    </div>
  );
}

