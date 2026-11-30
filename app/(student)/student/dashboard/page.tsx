import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  CalendarCheck, BookOpen, Award, CheckCircle2, Clock, ArrowRight,
  Sparkles, FileText, Presentation, AlertCircle, TrendingUp, CheckSquare
} from "lucide-react";

import { getGradebookData } from "@/app/(admin)/admin/report/grade-calculator";

export const dynamic = "force-dynamic";

// Helper untuk normalisasi nama kelas (menghilangkan spasi, tanda hubung, huruf kapital)
function normalizeClass(name: string | null | undefined): string {
  return (name || "").toLowerCase().replace(/[\s-_]/g, "");
}

export default async function StudentDashboard() {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    redirect("/login");
  }

  const studentId = session.user.id;

  // 1. Fetch kalkulasi Smart Gradebook dari engine yang sama persis dengan Guru
  const gradebook = await getGradebookData("", "");
  const studentRecord = gradebook.students.find((s) => s.id === studentId);

  const studentName = studentRecord?.name || session.user.name || "Siswa";
  const studentClass = studentRecord?.classMajor || session.user.classMajor || "Kelas Siswa";
  const studentNorm = normalizeClass(studentClass);

  // 2. Data Kehadiran / Presensi dari database
  const attendancePct = studentRecord ? studentRecord.attendance.score : 100;
  const hadirCount = studentRecord ? studentRecord.attendance.hadirCount : 0;
  const izinCount = studentRecord ? studentRecord.attendance.izinCount : 0;
  const sakitCount = studentRecord ? studentRecord.attendance.sakitCount : 0;
  const alfaCount = studentRecord ? studentRecord.attendance.alfaCount : 0;

  const attendances = await prisma.studentAttendance.findMany({
    where: { student_id: studentId },
    orderBy: { attendance_date: "desc" },
  });

  // 3. Fetch data Guru untuk mendapatkan guru pengampu per mapel di kelas siswa
  const allTeachers = await prisma.teacher.findMany({
    where: { status: "ACTIVE" },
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

  const findTeacherForSubject = (subjName: string | null | undefined): string | null => {
    if (!subjName) return null;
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

    return fallbackTeacher ? fallbackTeacher.name : null;
  };

  // 4. Fetch seluruh tugas & modul aktif yang ditujukan untuk kelas siswa ini
  const allAssignments = await prisma.assignment.findMany({
    where: { isDeleted: false },
    include: {
      learningMaterials: true,
      submissions: {
        where: { student_id: studentId },
      },
    },
    orderBy: { deadline: "asc" },
  });

  // Filter tugas yang relevan dengan kelas siswa (dengan normalisasi string kelas)
  const classAssignments = allAssignments.filter((a) => {
    const matClass = a.learningMaterials?.[0]?.target_class;
    const targetClass = a.targetClass || matClass;
    if (!targetClass || targetClass === "Semua Kelas" || targetClass === "ALL" || targetClass === "Semua") return true;
    const aNorm = normalizeClass(targetClass);
    return aNorm.includes(studentNorm) || studentNorm.includes(aNorm);
  });

  const totalClassTasks = classAssignments.length;
  const submittedTasks = classAssignments.filter((a) => a.submissions.length > 0);
  const submittedCount = submittedTasks.length;
  const pendingCount = Math.max(0, totalClassTasks - submittedCount);

  // 4. Nilai Akhir & Predikat Smart Gradebook
  const finalGrade = studentRecord ? studentRecord.finalGrade : 0;
  const predicate = studentRecord ? studentRecord.gradeLetter : "D";
  const isPassing = studentRecord ? !studentRecord.isWarning : true;

  // Tugas yang belum dikumpulkan
  const upcomingTasks = classAssignments.filter((a) => a.submissions.length === 0);

  return (
    <div className="space-y-7 max-w-6xl mx-auto font-sans pb-12">
      {/* 1. Header Banner Sambutan Siswa */}
      <div className="bg-gradient-to-r from-blue-700 via-indigo-700 to-blue-800 rounded-3xl p-6 sm:p-8 text-white shadow-lg relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-white/5 rounded-l-full pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-white/15 backdrop-blur-md border border-white/20 text-white">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>SISWA AKTIF • {studentClass}</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Halo, {studentName}! 👋
            </h2>
            <p className="text-blue-100 text-xs sm:text-sm max-w-xl leading-relaxed">
              Selamat datang di portal pembelajaran EduRafli. Pantau kehadiran, pelajari modul materi pembelajaran, dan kumpulkan tugas tepat waktu!
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              asChild
              className="bg-white text-blue-700 hover:bg-blue-50 font-bold text-xs h-10 px-5 rounded-xl shadow-md cursor-pointer"
            >
              <Link href="/student/study-room">
                <BookOpen className="w-4 h-4 mr-2" /> Buka Ruang Belajar
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              className="bg-white/10 hover:bg-white/20 text-white border-white/20 font-semibold text-xs h-10 px-4 rounded-xl cursor-pointer"
            >
              <Link href="/student/grades">
                <Award className="w-4 h-4 mr-2" /> Lihat E-Rapor
              </Link>
            </Button>
          </div>
        </div>
      </div>

      {/* 2. 4 Card Ringkasan Real-Time dari Database */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4.5">
        {/* Card 1: Kehadiran Saya */}
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 flex flex-col justify-between hover:shadow-md transition-all group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Kehadiran Saya</span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100 group-hover:scale-105 transition-transform">
              <CalendarCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-black text-slate-900">{attendancePct}%</span>
              <span className="text-xs font-bold text-emerald-600">Presensi</span>
            </div>
            <div className="flex items-center gap-1.5 mt-2.5 pt-2.5 border-t border-slate-100 text-[10px] font-bold">
              <span className="text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">H: {hadirCount}</span>
              <span className="text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded">I: {izinCount}</span>
              <span className="text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded">S: {sakitCount}</span>
              <span className="text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded">A: {alfaCount}</span>
            </div>
          </div>
        </div>

        {/* Card 2: Modul & Tugas Kelas */}
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 flex flex-col justify-between hover:shadow-md transition-all group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Tugas Kelas Saya</span>
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-100 group-hover:scale-105 transition-transform">
              <BookOpen className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-black text-slate-900">{totalClassTasks}</span>
              <span className="text-xs font-bold text-blue-600">Total Tugas</span>
            </div>
            <p className="text-[11px] text-slate-500 mt-2.5 pt-2.5 border-t border-slate-100 truncate">
              Khusus kelas: <strong className="text-slate-700">{studentClass}</strong>
            </p>
          </div>
        </div>

        {/* Card 3: Progres Pengumpulan Tugas */}
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 flex flex-col justify-between hover:shadow-md transition-all group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Pengumpulan Tugas</span>
            <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center border border-indigo-100 group-hover:scale-105 transition-transform">
              <CheckSquare className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-black text-slate-900">{submittedCount}/{totalClassTasks}</span>
              <span className="text-xs font-bold text-indigo-600">Dikumpulkan</span>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden mt-3">
              <div
                className="bg-indigo-600 h-full rounded-full transition-all"
                style={{ width: `${totalClassTasks > 0 ? (submittedCount / totalClassTasks) * 100 : 0}%` }}
              />
            </div>
          </div>
        </div>

        {/* Card 4: Nilai Akhir & Predikat */}
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 flex flex-col justify-between hover:shadow-md transition-all group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Nilai Akhir & Predikat</span>
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-100 group-hover:scale-105 transition-transform">
              <Award className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-black text-slate-900">{finalGrade}</span>
              <span className="px-2 py-0.5 rounded-md text-xs font-black bg-amber-100 text-amber-800">
                Predikat {predicate}
              </span>
            </div>
            <div className="flex items-center justify-between mt-2.5 pt-2.5 border-t border-slate-100 text-[11px]">
              <span className="text-slate-500">Status Kelulusan:</span>
              <span className={`font-bold ${isPassing ? "text-emerald-600" : "text-rose-600"}`}>
                {isPassing ? "✓ LULUS" : "• PERBAIKAN"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Section Daftar Tugas yang Perlu Dikerjakan & Materi Pembelajaran */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Kolom Kiri: Tugas Aktif Kelas */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between bg-white p-4.5 rounded-2xl border border-slate-200 shadow-2xs">
            <div>
              <h3 className="text-base font-bold text-slate-800">Tugas Kelas Perlu Dikerjakan</h3>
              <p className="text-xs text-slate-500">Selesaikan penugasan sebelum batas tenggat waktu berakhir.</p>
            </div>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
              {pendingCount} Tugas Tersedia
            </span>
          </div>

          {classAssignments.length === 0 ? (
            <div className="bg-white rounded-2xl p-10 border border-slate-200 text-center space-y-2">
              <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
              <h4 className="font-bold text-slate-800">Belum Ada Tugas Aktif</h4>
              <p className="text-xs text-slate-500">Guru belum menerbitkan tugas baru untuk kelas {studentClass}.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {classAssignments.map((task) => {
                const isSubmitted = task.submissions.length > 0;
                const submission = task.submissions[0];
                const deadlineDate = new Date(task.deadline);
                const isPassed = new Date() > deadlineDate;
                const teacherName = task.teacher_name || findTeacherForSubject(task.subject);

                return (
                  <div
                    key={task.id}
                    className="bg-white p-5 rounded-2xl border border-slate-200 hover:border-blue-300 hover:shadow-sm transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5 flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[10px] font-bold text-indigo-700 uppercase tracking-wider bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100">
                          {task.subject || "UMUM"}
                        </span>
                        {teacherName && (
                          <span className="text-[10.5px] font-medium text-slate-700 bg-slate-100 px-2 py-0.5 rounded border border-slate-200/80 flex items-center gap-1" title={`Pengajar: ${teacherName}`}>
                            <span>👨‍🏫</span>
                            <span className="truncate max-w-[170px]">{teacherName}</span>
                          </span>
                        )}
                        {isSubmitted ? (
                          <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 flex items-center gap-1">
                            ✓ Sudah Dikumpulkan
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200 flex items-center gap-1">
                            • Belum Dikumpulkan
                          </span>
                        )}
                      </div>

                      <h4 className="font-bold text-slate-900 text-sm truncate">{task.title}</h4>

                      <div className="flex items-center gap-3 text-xs text-slate-500">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-rose-500" />
                          Tenggat: {deadlineDate.toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                        </span>
                        {submission?.grade !== null && submission?.grade !== undefined && (
                          <span className="font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded text-[11px]">
                            Nilai: {submission.grade}/100
                          </span>
                        )}
                      </div>
                    </div>

                    <Button
                      asChild
                      size="sm"
                      className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs h-9 px-4 rounded-xl shrink-0 cursor-pointer shadow-2xs"
                    >
                      <Link href={`/student/study-room?taskId=${task.id}`}>
                        {isSubmitted ? "Buka Tugas & Nilai" : "Kerjakan Tugas"} <ArrowRight className="w-3.5 h-3.5 ml-1" />
                      </Link>
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Kolom Kanan: Info Kehadiran Singkat & Tautan Cepat */}
        <div className="space-y-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                <CalendarCheck className="w-4 h-4 text-emerald-600" /> Rekap Absensi Terakhir
              </h3>
              <Link href="/student/attendance" className="text-xs text-blue-600 font-bold hover:underline">
                Lihat Semua
              </Link>
            </div>

            {attendances.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-4">Belum ada data absensi yang dicatat Guru.</p>
            ) : (
              <div className="space-y-2">
                {attendances.slice(0, 4).map((att) => {
                  const d = new Date(att.attendance_date);
                  const isHadir = att.status.toUpperCase() === "HADIR";
                  const isIzin = att.status.toUpperCase() === "IZIN";
                  const isSakit = att.status.toUpperCase() === "SAKIT";

                  return (
                    <div
                      key={att.id}
                      className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs"
                    >
                      <span className="font-medium text-slate-700">
                        {d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}
                      </span>
                      <span
                        className={`font-bold px-2 py-0.5 rounded text-[10px] ${
                          isHadir
                            ? "bg-emerald-100 text-emerald-800"
                            : isIzin
                            ? "bg-blue-100 text-blue-800"
                            : isSakit
                            ? "bg-amber-100 text-amber-800"
                            : "bg-rose-100 text-rose-800"
                        }`}
                      >
                        {att.status.toUpperCase()}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="bg-gradient-to-br from-indigo-50 to-blue-50 p-5 rounded-2xl border border-blue-100 space-y-3">
            <h4 className="font-bold text-indigo-900 text-xs uppercase tracking-wider">Tips Sukses Belajar:</h4>
            <p className="text-xs text-indigo-800/80 leading-relaxed">
              Pastikan Anda membaca seluruh modul E-Modul sebelum mengerjakan penugasan untuk mendapatkan pemahaman optimal dan nilai terbaik!
            </p>
            <Button
              asChild
              variant="outline"
              size="sm"
              className="w-full bg-white hover:bg-slate-50 text-indigo-700 font-bold text-xs border-indigo-200"
            >
              <Link href="/student/study-room">Jelajahi E-Modul Pembelajaran</Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
