import { prisma } from "@/lib/prisma";
import { 
  Users, ClipboardList, Plus, Calendar, TrendingUp, AlertCircle, 
  CheckCircle2, ArrowRight, Clock, Sparkles, BarChart3, ShieldCheck, 
  Activity, ChevronRight, UserCheck 
} from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { SubmissionChart } from "./submission-chart";
import { DashboardBannerActions } from "./dashboard-banner-actions";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getTeacherProfileBySession, isAssignmentForTeacher, isClassInList } from "@/lib/teacher-helper";

export const dynamic = "force-dynamic";

function timeAgo(dateString: Date) {
  const date = new Date(dateString);
  const now = new Date();
  const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);
  
  if (seconds < 60) return "Baru saja";
  let interval = seconds / 31536000;
  if (interval > 1) return Math.floor(interval) + " tahun yang lalu";
  interval = seconds / 2592000;
  if (interval > 1) return Math.floor(interval) + " bulan yang lalu";
  interval = seconds / 86400;
  if (interval > 1) return Math.floor(interval) + " hari yang lalu";
  interval = seconds / 3600;
  if (interval > 1) return Math.floor(interval) + " jam yang lalu";
  interval = seconds / 60;
  return Math.floor(interval) + " menit yang lalu";
}

export default async function AdminDashboard() {
  const session = await getServerSession(authOptions);
  const teacherProfile = await getTeacherProfileBySession(session);
  const role = session?.user?.role || "admin";
  const isTeacher = Boolean(teacherProfile);
  const userName = session?.user?.name || (isTeacher ? "Bapak/Ibu Guru" : "Admin");

  // Fetch all active assignments with un-graded submissions
  const allAssignments = await prisma.assignment.findMany({
    where: { isDeleted: false },
    include: {
      submissions: {
        where: { grade: null },
      },
    },
    orderBy: { created_at: "desc" },
  });

  const myAssignments = isTeacher && teacherProfile
    ? allAssignments.filter((a) => isAssignmentForTeacher(a, teacherProfile))
    : allAssignments;

  const myAssignmentIds = myAssignments.map((a) => a.id);

  // 1. Top Summary Cards
  const allStudents = await prisma.user.findMany({
    where: { role: "student", isDeleted: false },
    select: { id: true, classMajor: true },
  });

  const totalSiswa = isTeacher && teacherProfile
    ? allStudents.filter((s) => isClassInList(s.classMajor, teacherProfile.assignedClasses)).length
    : allStudents.length;

  const totalGuru = await prisma.teacher.count({
    where: { isDeleted: false },
  });

  const totalTugas = myAssignments.length;
  
  const belumDinilai = await prisma.submission.count({
    where: {
      grade: null,
      assignment: {
        isDeleted: false,
        ...(isTeacher ? { id: { in: myAssignmentIds.length > 0 ? myAssignmentIds : ["none"] } } : {}),
      },
    },
  });

  // 2. Chart Data Logic (Grouping submissions)
  const submissionsForChart = await prisma.submission.findMany({
    where: {
      assignment: {
        isDeleted: false,
        ...(isTeacher ? { id: { in: myAssignmentIds.length > 0 ? myAssignmentIds : ["none"] } } : {}),
      },
    },
    include: { assignment: true },
  });
  
  const chartData = [
    { name: "Minggu 1", tepatWaktu: 0, terlambat: 0 },
    { name: "Minggu 2", tepatWaktu: 0, terlambat: 0 },
    { name: "Minggu 3", tepatWaktu: 0, terlambat: 0 },
    { name: "Minggu 4", tepatWaktu: 0, terlambat: 0 },
  ];

  let totalTepat = 0;
  let totalTelat = 0;

  submissionsForChart.forEach(sub => {
    const date = new Date(sub.submitted_at);
    const day = date.getDate();
    let weekIndex = Math.floor((day - 1) / 7);
    if (weekIndex > 3) weekIndex = 3;

    const isLate = sub.assignment.deadline && date > new Date(sub.assignment.deadline);
    if (isLate) {
      chartData[weekIndex].terlambat += 1;
      totalTelat++;
    } else {
      chartData[weekIndex].tepatWaktu += 1;
      totalTepat++;
    }
  });

  const totalChartSub = totalTepat + totalTelat;
  const pctTepat = totalChartSub > 0 ? Math.round((totalTepat / totalChartSub) * 100) : 0;
  const pctTelat = totalChartSub > 0 ? Math.round((totalTelat / totalChartSub) * 100) : 0;

  // 3. Tugas Membutuhkan Review
  const assignmentsToReview = myAssignments
    .filter((a) => a.submissions.length > 0)
    .slice(0, 5);

  // 4. Aktivitas Terkini Siswa
  const recentActivities = await prisma.submission.findMany({
    where: {
      assignment: {
        isDeleted: false,
        ...(isTeacher ? { id: { in: myAssignmentIds.length > 0 ? myAssignmentIds : ["none"] } } : {}),
      },
    },
    orderBy: { submitted_at: 'desc' },
    take: 5,
    include: {
      student: true,
      assignment: true
    }
  });

  const currentMonthName = new Date().toLocaleString('id-ID', { month: 'long', year: 'numeric' });

  return (
    <div className="space-y-4 sm:space-y-5 max-w-[1400px] mx-auto font-sans pb-8">
      {/* 1. Hero Welcome Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-blue-700 via-indigo-700 to-slate-900 p-5 sm:p-6 text-white shadow-lg shadow-blue-950/15">
        {/* Soft decorative background circles */}
        <div className="absolute -right-16 -top-16 w-80 h-80 rounded-full bg-white/10 blur-3xl pointer-events-none" />
        <div className="absolute right-36 -bottom-16 w-64 h-64 rounded-full bg-blue-400/20 blur-2xl pointer-events-none" />
        <div className="absolute top-0 right-0 bottom-0 w-1/3 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.15),transparent_70%)] pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-white/15 backdrop-blur-md border border-white/20 text-white shadow-2xs">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>Tahun Ajaran 2024/2025 • Semester Genap</span>
            </div>
            
            <h1 className="text-xl sm:text-2xl md:text-[26px] font-extrabold tracking-tight text-white leading-tight">
              Selamat Datang, {userName} 👋
            </h1>
            
            <p className="text-blue-100/90 text-xs sm:text-[13px] leading-relaxed max-w-xl">
              {isTeacher && teacherProfile
                ? `Kelola aktivitas tugas & materi Anda, periksa kiriman siswa, dan pantau pembelajaran kelas ajar resmi (${teacherProfile.assignedClasses.join(", ")}).`
                : "Kelola master data institusi, pantau keaktifan siswa dan guru, serta evaluasi hasil belajar semester ini secara akurat dan terpadu."}
            </p>
          </div>

          <DashboardBannerActions />
        </div>
      </div>

      {/* 2. Primary Metric Statistic Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 sm:gap-4">
        {isTeacher ? (
          /* ================= TAMPILAN KARTU METRIK UNTUK GURU ================= */
          <>
            {/* Card 1: Tugas Belum Dinilai (Highlight Prioritas Guru) */}
            <div className="group bg-white p-4 sm:p-4.5 rounded-xl border border-slate-200/80 shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 relative overflow-hidden flex flex-col justify-between">
              <div className="flex justify-between items-start">
                <div className="space-y-0.5">
                  <p className="text-[10px] font-bold text-slate-400 tracking-wider uppercase">
                    TUGAS PERLU REVIEW
                  </p>
                  <h3 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                    {belumDinilai}
                  </h3>
                </div>
                <div className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center shadow-md group-hover:scale-105 transition-transform duration-300 ${
                  belumDinilai > 0
                    ? "bg-gradient-to-br from-amber-500 to-rose-600 text-white shadow-rose-500/25"
                    : "bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-emerald-500/25"
                }`}>
                  <AlertCircle className="w-5 h-5" />
                </div>
              </div>
              
              <div className="flex items-center gap-2 pt-3 border-t border-slate-100 mt-3">
                {belumDinilai > 0 ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200/60">
                    <AlertCircle className="w-3 h-3 stroke-[2.5]" /> Perlu Diperiksa
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200/60">
                    <CheckCircle2 className="w-3 h-3 stroke-[2.5]" /> Selesai Dinilai
                  </span>
                )}
                <span className="text-[11px] text-slate-500 font-medium truncate">
                  {belumDinilai > 0 ? "kiriman siswa menunggu review" : "semua tugas telah dinilai"}
                </span>
              </div>
            </div>

            {/* Card 2: Total Penugasan Guru */}
            <div className="group bg-white p-4 sm:p-4.5 rounded-xl border border-slate-200/80 shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 relative overflow-hidden flex flex-col justify-between">
              <div className="flex justify-between items-start">
                <div className="space-y-0.5">
                  <p className="text-[10px] font-bold text-slate-400 tracking-wider uppercase">
                    TOTAL PENUGASAN AKTIF
                  </p>
                  <h3 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                    {totalTugas}
                  </h3>
                </div>
                <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-700 text-white flex items-center justify-center shadow-md shadow-indigo-500/25 group-hover:scale-105 transition-transform duration-300">
                  <ClipboardList className="w-5 h-5" />
                </div>
              </div>
              
              <div className="flex items-center gap-2 pt-3 border-t border-slate-100 mt-3">
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200/60">
                  <CheckCircle2 className="w-3 h-3 stroke-[2.5]" /> Aktif
                </span>
                <span className="text-[11px] text-slate-500 font-medium truncate">
                  modul tugas diterbitkan ke kelas
                </span>
              </div>
            </div>

            {/* Card 3: Total Siswa */}
            <div className="group bg-white p-4 sm:p-4.5 rounded-xl border border-slate-200/80 shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 relative overflow-hidden flex flex-col justify-between">
              <div className="flex justify-between items-start">
                <div className="space-y-0.5">
                  <p className="text-[10px] font-bold text-slate-400 tracking-wider uppercase">
                    TOTAL SISWA TERDAFTAR
                  </p>
                  <h3 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                    {totalSiswa}
                  </h3>
                </div>
                <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 text-white flex items-center justify-center shadow-md shadow-blue-500/25 group-hover:scale-105 transition-transform duration-300">
                  <Users className="w-5 h-5" />
                </div>
              </div>
              
              <div className="flex items-center gap-2 pt-3 border-t border-slate-100 mt-3">
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200/60">
                  <TrendingUp className="w-3 h-3 stroke-[2.5]" /> Semester Genap
                </span>
                <span className="text-[11px] text-slate-500 font-medium truncate">
                  siswa aktif di seluruh kelas
                </span>
              </div>
            </div>
          </>
        ) : (
          /* ================= TAMPILAN KARTU METRIK UNTUK ADMIN ================= */
          <>
            {/* Card 1: Total Siswa */}
            <div className="group bg-white p-4 sm:p-4.5 rounded-xl border border-slate-200/80 shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 relative overflow-hidden flex flex-col justify-between">
              <div className="flex justify-between items-start">
                <div className="space-y-0.5">
                  <p className="text-[10px] font-bold text-slate-400 tracking-wider uppercase">
                    TOTAL DATA SISWA
                  </p>
                  <h3 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                    {totalSiswa}
                  </h3>
                </div>
                <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 text-white flex items-center justify-center shadow-md shadow-blue-500/25 group-hover:scale-105 transition-transform duration-300">
                  <Users className="w-5 h-5" />
                </div>
              </div>
              
              <div className="flex items-center gap-2 pt-3 border-t border-slate-100 mt-3">
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200/60">
                  <TrendingUp className="w-3 h-3 stroke-[2.5]" /> Master Data
                </span>
                <span className="text-[11px] text-slate-500 font-medium truncate">
                  siswa terdaftar aktif di sistem
                </span>
              </div>
            </div>

            {/* Card 2: Total Guru */}
            <div className="group bg-white p-4 sm:p-4.5 rounded-xl border border-slate-200/80 shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 relative overflow-hidden flex flex-col justify-between">
              <div className="flex justify-between items-start">
                <div className="space-y-0.5">
                  <p className="text-[10px] font-bold text-slate-400 tracking-wider uppercase">
                    TOTAL GURU & PENDIDIK
                  </p>
                  <h3 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                    {totalGuru}
                  </h3>
                </div>
                <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 text-white flex items-center justify-center shadow-md shadow-emerald-500/25 group-hover:scale-105 transition-transform duration-300">
                  <UserCheck className="w-5 h-5" />
                </div>
              </div>
              
              <div className="flex items-center gap-2 pt-3 border-t border-slate-100 mt-3">
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200/60">
                  <CheckCircle2 className="w-3 h-3 stroke-[2.5]" /> Terverifikasi
                </span>
                <span className="text-[11px] text-slate-500 font-medium truncate">
                  guru & pengampu mata pelajaran
                </span>
              </div>
            </div>

            {/* Card 3: Total Modul Tugas */}
            <div className="group bg-white p-4 sm:p-4.5 rounded-xl border border-slate-200/80 shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 relative overflow-hidden flex flex-col justify-between">
              <div className="flex justify-between items-start">
                <div className="space-y-0.5">
                  <p className="text-[10px] font-bold text-slate-400 tracking-wider uppercase">
                    TOTAL PENUGASAN
                  </p>
                  <h3 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                    {totalTugas}
                  </h3>
                </div>
                <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-700 text-white flex items-center justify-center shadow-md shadow-indigo-500/25 group-hover:scale-105 transition-transform duration-300">
                  <ClipboardList className="w-5 h-5" />
                </div>
              </div>
              
              <div className="flex items-center gap-2 pt-3 border-t border-slate-100 mt-3">
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200/60">
                  <CheckCircle2 className="w-3 h-3 stroke-[2.5]" /> Aktif
                </span>
                <span className="text-[11px] text-slate-500 font-medium truncate">
                  modul tugas di seluruh kelas
                </span>
              </div>
            </div>
          </>
        )}
      </div>

      {/* 3. Elegant Chart Section */}
      <div className="bg-white p-4 sm:p-5 rounded-xl shadow-2xs border border-slate-200/80">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md mb-1">
              <BarChart3 className="w-3.5 h-3.5" /> STATISTIK PENGUMPULAN
            </div>
            <h3 className="text-base font-extrabold text-slate-900 tracking-tight">
              Statistik Pengumpulan Tugas per Minggu
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Rasio ketepatan waktu pengumpulan siswa terhadap batas waktu tugas
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2.5 text-[11px] font-bold text-slate-600 bg-slate-50 border border-slate-200 px-2.5 py-1 rounded-lg">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-blue-600 shadow-2xs"></span>
                <span>Tepat Waktu ({pctTepat}%)</span>
              </div>
              <span className="text-slate-300">|</span>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-sky-300 shadow-2xs"></span>
                <span>Terlambat ({pctTelat}%)</span>
              </div>
            </div>

            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg border border-slate-200">
              <Calendar className="w-3 h-3 text-slate-500" />
              <span>Bulan Ini ({currentMonthName})</span>
            </div>
          </div>
        </div>

        <SubmissionChart data={chartData} />
      </div>

      {/* 4. Bottom Section: Tasks to Review & Recent Activities Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-4">
        {/* Left Panel: Tugas Membutuhkan Review (~58%) */}
        <div className="lg:col-span-7 bg-white p-4 sm:p-5 rounded-xl shadow-2xs border border-slate-200/80 flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center mb-5 pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <ClipboardList className="w-5 h-5 text-blue-600" /> Tugas Membutuhkan Review
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Pengumpulan terbaru yang belum diverifikasi pengajar
                </p>
              </div>
              <Link 
                href="/admin/assignments" 
                className="text-xs font-bold text-blue-600 hover:text-blue-700 hover:underline flex items-center gap-1"
              >
                Lihat Semua <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {assignmentsToReview.length === 0 ? (
              <div className="py-12 px-4 text-center rounded-2xl bg-slate-50/70 border border-dashed border-slate-200 my-auto">
                <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-200/60 flex items-center justify-center mx-auto mb-3 shadow-sm">
                  <ShieldCheck className="w-7 h-7" />
                </div>
                <h4 className="text-sm font-bold text-slate-800">Semua Tugas Telah Dinilai</h4>
                <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1 leading-relaxed">
                  Luar biasa! Tidak ada antrean tugas siswa yang menunggu penilaian saat ini. Semua kiriman telah diperiksa.
                </p>
                <div className="mt-4">
                  <Link href="/admin/assignments">
                    <Button variant="outline" size="sm" className="text-xs font-semibold rounded-xl h-8 text-slate-600">
                      Kelola Penugasan
                    </Button>
                  </Link>
                </div>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="text-[11px] font-bold text-slate-500 uppercase bg-slate-50 border-b border-slate-200">
                    <tr>
                      <th className="px-3.5 py-3 rounded-l-lg">JUDUL TUGAS</th>
                      <th className="px-3.5 py-3 text-center">STATUS ANTREAN</th>
                      <th className="px-3.5 py-3 rounded-r-lg text-right">AKSI</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {assignmentsToReview.map((assignment) => (
                      <tr key={assignment.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-3.5 py-3.5">
                          <p className="font-bold text-slate-900 text-xs line-clamp-1">{assignment.title}</p>
                          <p className="text-slate-500 text-[11px] mt-0.5 line-clamp-1">{assignment.description || "-"}</p>
                        </td>
                        <td className="px-3.5 py-3.5 text-center">
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                            {assignment.submissions.length} belum dinilai
                          </span>
                        </td>
                        <td className="px-3.5 py-3.5 text-right">
                          <Button asChild size="sm" className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-xs h-8 text-xs font-bold px-3.5 cursor-pointer">
                            <Link href={`/admin/assignments/${assignment.id}`}>Nilai <ArrowRight className="w-3.5 h-3.5 ml-1" /></Link>
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Right Panel: Aktivitas Terkini Siswa (~42%) */}
        <div className="lg:col-span-5 bg-white p-4 sm:p-5 rounded-xl shadow-2xs border border-slate-200/80 flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center mb-5 pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <Activity className="w-5 h-5 text-indigo-600" /> Aktivitas Terkini Siswa
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">Pengumpulan tugas realtime</p>
              </div>
              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span> Live
              </span>
            </div>

            <div className="space-y-3.5">
              {recentActivities.length === 0 ? (
                <div className="text-center py-12 text-slate-400 text-xs">
                  Belum ada aktivitas pengumpulan tugas baru.
                </div>
              ) : (
                recentActivities.map((activity) => (
                  <div 
                    key={activity.id} 
                    className="flex gap-3.5 items-start p-3 rounded-xl bg-slate-50/70 border border-slate-100 hover:border-blue-200 hover:bg-blue-50/40 transition-all duration-200 group"
                  >
                    <div className="w-11 h-11 rounded-xl bg-white overflow-hidden shrink-0 border border-slate-200 shadow-2xs flex items-center justify-center ring-2 ring-slate-100 group-hover:ring-blue-100 transition-all">
                      <img 
                        src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${activity.student.name}`} 
                        alt={activity.student.name} 
                        className="w-full h-full object-cover" 
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-slate-700 leading-snug">
                        <span className="font-extrabold text-slate-900">{activity.student.name}</span> mengumpulkan tugas{" "}
                        <span className="font-bold text-blue-600 bg-blue-100/60 px-1.5 py-0.5 rounded text-[11px] inline-block my-0.5">
                          {activity.assignment.title}
                        </span>
                      </p>
                      <div className="flex items-center gap-1.5 mt-1.5 text-[11px] text-slate-400">
                        <Clock className="w-3 h-3 text-slate-400" />
                        <span>{timeAgo(activity.submitted_at)}</span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <Button 
            variant="ghost" 
            asChild 
            className="w-full mt-5 text-blue-600 hover:text-blue-700 hover:bg-blue-50 font-bold text-xs rounded-lg h-9 cursor-pointer border border-blue-100/80"
          >
            {isTeacher ? (
              <Link href="/admin/assignments" className="flex items-center justify-center gap-1.5">
                Buka Ruang Tugas & Penilaian <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            ) : (
              <Link href="/admin/activities" className="flex items-center justify-center gap-1.5">
                Lihat Log Seluruh Aktivitas <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
