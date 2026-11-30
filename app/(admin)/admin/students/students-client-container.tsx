"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { FolderKanban, Users, Search, Download } from "lucide-react";
import { StudentWithAttendance, ClassSummary } from "./types";
import { ClassCardsView } from "./class-cards-view";
import { ClassDetailView } from "./class-detail-view";
import { StudentFilters } from "./student-filters";
import { StudentRowActions } from "./student-row-actions";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { toast } from "sonner";

interface StudentsClientContainerProps {
  initialStudents: StudentWithAttendance[];
  initialClassesSummary: ClassSummary[];
  totalStudents: number;
  page: number;
  limit: number;
  searchParams: {
    search?: string;
    status?: string;
    kelas?: string;
    jurusan?: string;
    tab?: string;
  };
  isTeacher?: boolean;
}

export function StudentsClientContainer({
  initialStudents,
  initialClassesSummary,
  totalStudents,
  page,
  limit,
  searchParams,
  isTeacher = false,
}: StudentsClientContainerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // Mode Tampilan: default 'classes' (Tampilan Per Kelas / Presensi)
  const [activeTab, setActiveTab] = useState<"classes" | "all">("classes");
  const [selectedClass, setSelectedClass] = useState<string | null>(null);

  const [students, setStudents] = useState<StudentWithAttendance[]>(initialStudents);
  const [classesSummary, setClassesSummary] = useState<ClassSummary[]>(initialClassesSummary);

  const todayStr = new Date().toISOString().split("T")[0];

  // Refresh data from API
  const handleRefresh = async () => {
    try {
      const res = await fetch("/api/admin/students");
      const data = await res.json();
      if (data.success) {
        setStudents(data.students);
        setClassesSummary(data.classesSummary);
      }
      startTransition(() => {
        router.refresh();
      });
    } catch (err) {
      console.error("Refresh error:", err);
    }
  };

  // Quick attendance in "Semua Siswa" table
  const handleQuickAttendance = async (studentId: string, status: "HADIR" | "IZIN" | "SAKIT" | "ALFA") => {
    try {
      const res = await fetch("/api/admin/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          student_id: studentId,
          attendance_date: todayStr,
          status,
          notes: `Presensi cepat tanggal ${todayStr}`,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Gagal menyimpan presensi");
      }

      toast.success(`Presensi ${status} berhasil disimpan`);
      handleRefresh();
    } catch (err: any) {
      toast.error(err?.message || "Gagal menyimpan presensi cepat");
    }
  };

  // Students for the currently selected class
  const classStudents = selectedClass
    ? students.filter((s) => s.classMajor === selectedClass)
    : [];

  const currentClassSummary = selectedClass
    ? classesSummary.find((c) => c.className === selectedClass)
    : undefined;

  const { search, status, kelas, jurusan } = searchParams;

  return (
    <div className="space-y-6">
      {/* View Switcher Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => {
            setActiveTab("classes");
            setSelectedClass(null);
          }}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs transition-all cursor-pointer ${
            activeTab === "classes"
              ? "bg-[#1e3a8a] text-white shadow-xs"
              : "bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50 border border-slate-200"
          }`}
        >
          <FolderKanban className="w-4 h-4" />
          <span>📁 {isTeacher ? "Presensi Per Kelas" : "Tampilan Per Kelas"}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab("all");
            setSelectedClass(null);
          }}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs transition-all cursor-pointer ${
            activeTab === "all"
              ? "bg-[#1e3a8a] text-white shadow-xs"
              : "bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50 border border-slate-200"
          }`}
        >
          <Users className="w-4 h-4" />
          <span>👥 Semua Siswa</span>
        </button>
      </div>

      {/* Content Area */}
      {activeTab === "classes" ? (
        selectedClass ? (
          <ClassDetailView
            classNameTitle={selectedClass}
            classSummary={currentClassSummary}
            students={classStudents}
            onBack={() => setSelectedClass(null)}
            onRefresh={handleRefresh}
          />
        ) : (
          <ClassCardsView
            classes={classesSummary}
            onSelectClass={(cls) => setSelectedClass(cls)}
          />
        )
      ) : (
        /* Tab "Semua Siswa" (Tampilan Tabel Gabungan dengan Filter & Presensi Lengkap) */
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden w-full">
          {/* Filter Bar */}
          <StudentFilters />

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-[11px] text-slate-500 font-bold uppercase tracking-wider bg-slate-50/80">
                <tr>
                  <th className="px-5 py-4 border-b border-slate-100">NO</th>
                  <th className="px-5 py-4 border-b border-slate-100">NIS</th>
                  <th className="px-5 py-4 border-b border-slate-100">NAMA LENGKAP</th>
                  <th className="px-5 py-4 border-b border-slate-100">EMAIL</th>
                  <th className="px-5 py-4 border-b border-slate-100 text-center">KELAS / JURUSAN</th>
                  <th className="px-5 py-4 border-b border-slate-100 text-center">REKAP KEHADIRAN</th>
                  <th className="px-5 py-4 border-b border-slate-100 text-center">PERSENTASE</th>
                  <th className="px-5 py-4 border-b border-slate-100 text-center">STATUS</th>
                  <th className="px-5 py-4 border-b border-slate-100 text-center">
                    {isTeacher ? "PRESENSI HARI INI" : "AKSI & PRESENSI"}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {students.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="text-center py-12 text-slate-500">
                      Belum ada data siswa yang cocok dengan filter.
                    </td>
                  </tr>
                ) : (
                  students.map((student, index) => {
                    const absoluteIndex = (page - 1) * limit + index + 1;
                    const nis = student.nis || `-`;
                    const kelasName = student.classMajor || "Umum";
                    const gender = student.gender || "Laki-laki";
                    const batch = student.batch || "-";
                    const statusVal = student.status || "Aktif";
                    const seed = student.name.replace(/\s+/g, "").toLowerCase();
                    const pct = student.attendance_percentage ?? 100;

                    // Today's attendance
                    const todayAtt = student.attendances?.find((a) => {
                      const aDate = typeof a.attendance_date === "string" 
                        ? a.attendance_date.split("T")[0] 
                        : new Date(a.attendance_date).toISOString().split("T")[0];
                      return aDate === todayStr;
                    });

                    return (
                      <tr key={student.id} className="hover:bg-slate-50/50 transition-colors group">
                        <td className="px-5 py-4 font-medium text-slate-500 text-xs">{absoluteIndex}</td>
                        <td className="px-5 py-4 font-bold text-[#1e3a8a] text-[13px]">{nis}</td>
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-full bg-slate-200 overflow-hidden shrink-0 border border-slate-200">
                              <img
                                src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${seed}`}
                                alt="avatar"
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div>
                              <p className="font-bold text-slate-900 text-[13px]">{student.name}</p>
                              <p className="text-slate-500 text-[11px] mt-0.5">
                                {gender} • {batch}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-4 text-slate-600 text-xs">{student.email}</td>
                        <td className="px-5 py-4 text-center">
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600 border border-slate-200/60">
                            {kelasName}
                          </span>
                        </td>

                        {/* Rekap Kehadiran Badges */}
                        <td className="px-5 py-4 text-center">
                          <div className="inline-flex items-center gap-1.5 bg-slate-50 p-1 rounded-lg border border-slate-100">
                            <span
                              title="Hadir"
                              className="px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/50"
                            >
                              H: {student.total_hadir}
                            </span>
                            <span
                              title="Izin"
                              className="px-2 py-0.5 rounded text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200/50"
                            >
                              I: {student.total_izin}
                            </span>
                            <span
                              title="Sakit"
                              className="px-2 py-0.5 rounded text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200/50"
                            >
                              S: {student.total_sakit}
                            </span>
                            <span
                              title="Alfa"
                              className="px-2 py-0.5 rounded text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200/50"
                            >
                              A: {student.total_alfa}
                            </span>
                          </div>
                        </td>

                        {/* Persentase Kehadiran */}
                        <td className="px-5 py-4 text-center">
                          <div className="flex flex-col items-center justify-center gap-1 min-w-[75px]">
                            <span
                              className={`text-xs font-bold ${
                                pct >= 85
                                  ? "text-emerald-600"
                                  : pct >= 70
                                  ? "text-amber-600"
                                  : "text-rose-600"
                              }`}
                            >
                              {pct}%
                            </span>
                            <div className="w-16 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  pct >= 85
                                    ? "bg-emerald-500"
                                    : pct >= 70
                                    ? "bg-amber-500"
                                    : "bg-rose-500"
                                }`}
                                style={{ width: `${Math.min(pct, 100)}%` }}
                              />
                            </div>
                          </div>
                        </td>

                        {/* Status */}
                        <td className="px-5 py-4 text-center">
                          {statusVal === "Aktif" ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200/50">
                              <span className="w-1.5 h-1.5 rounded-full bg-blue-600"></span> Aktif
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200/50">
                              <span className="w-1.5 h-1.5 rounded-full bg-rose-600"></span> Non-Aktif
                            </span>
                          )}
                        </td>

                        {/* Aksi & Quick Attendance */}
                        <td className="px-5 py-4 text-center">
                          <div className="flex items-center justify-center gap-2">
                            {/* Quick buttons H / I / S / A for today */}
                            <div className="flex items-center gap-1 bg-slate-50 p-1 rounded-md border border-slate-200">
                              {(["HADIR", "IZIN", "SAKIT", "ALFA"] as const).map((code) => {
                                const isTodayStatus = todayAtt?.status === code;
                                const label = code[0];

                                let activeBg = "";
                                let hoverColor = "";
                                if (code === "HADIR") {
                                  activeBg = "bg-emerald-600 text-white";
                                  hoverColor = "hover:bg-emerald-50 hover:text-emerald-700";
                                } else if (code === "IZIN") {
                                  activeBg = "bg-blue-600 text-white";
                                  hoverColor = "hover:bg-blue-50 hover:text-blue-700";
                                } else if (code === "SAKIT") {
                                  activeBg = "bg-amber-500 text-white";
                                  hoverColor = "hover:bg-amber-50 hover:text-amber-700";
                                } else if (code === "ALFA") {
                                  activeBg = "bg-rose-600 text-white";
                                  hoverColor = "hover:bg-rose-50 hover:text-rose-700";
                                }

                                return (
                                  <button
                                    key={code}
                                    type="button"
                                    onClick={() => handleQuickAttendance(student.id, code)}
                                    title={`Tandai ${code} untuk hari ini (${todayStr})`}
                                    className={`w-6 h-6 rounded text-[11px] font-bold flex items-center justify-center transition-all cursor-pointer ${
                                      isTodayStatus
                                        ? activeBg
                                        : `text-slate-600 bg-white border border-slate-200 ${hoverColor}`
                                    }`}
                                  >
                                    {label}
                                  </button>
                                );
                              })}
                            </div>

                            <StudentRowActions student={student} />
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between py-4 px-6 border-t border-slate-100 bg-white">
            <span className="text-sm text-slate-500">
              Menampilkan data {(page - 1) * limit + (students.length > 0 ? 1 : 0)} hingga{" "}
              {Math.min(page * limit, totalStudents)} dari {totalStudents} siswa
            </span>
            <div className="flex items-center gap-2">
              {page <= 1 ? (
                <Button variant="outline" disabled size="sm">
                  Sebelumnya
                </Button>
              ) : (
                <Link
                  href={`?page=${page - 1}${search ? `&search=${search}` : ""}${
                    status ? `&status=${status}` : ""
                  }${kelas ? `&kelas=${kelas}` : ""}${jurusan ? `&jurusan=${jurusan}` : ""}`}
                >
                  <Button variant="outline" size="sm">
                    Sebelumnya
                  </Button>
                </Link>
              )}

              {page >= Math.ceil(totalStudents / limit) ? (
                <Button variant="outline" disabled size="sm">
                  Selanjutnya
                </Button>
              ) : (
                <Link
                  href={`?page=${page + 1}${search ? `&search=${search}` : ""}${
                    status ? `&status=${status}` : ""
                  }${kelas ? `&kelas=${kelas}` : ""}${jurusan ? `&jurusan=${jurusan}` : ""}`}
                >
                  <Button variant="outline" size="sm">
                    Selanjutnya
                  </Button>
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
