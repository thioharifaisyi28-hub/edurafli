"use client";

import { useState, useMemo } from "react";
import {
  GraduationCap, Sliders, FileSpreadsheet, Search, Filter,
  ArrowLeft, CheckCircle2, AlertTriangle, ShieldCheck, Award,
  Users, Layers, ArrowRight, Printer, FileText, Check, ChevronRight,
  TrendingUp, Sparkles, BookOpen, Lock, Archive
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { GradeSettings, StudentGradeRecord, GlobalGradeSummary, ClassGradeSummary } from "./types";
import { GradeSettingsModal } from "./grade-settings-modal";
import { StudentTranscriptModal } from "./student-transcript-modal";
import { ArchiveReportModal } from "./archive-report-modal";
import { toast } from "sonner";

interface ReportClientContainerProps {
  initialSettings: GradeSettings;
  initialStudents: StudentGradeRecord[];
  initialSummary: GlobalGradeSummary;
  initialClassesSummary: ClassGradeSummary[];
  isTeacher?: boolean;
}

export function ReportClientContainer({
  initialSettings,
  initialStudents,
  initialSummary,
  initialClassesSummary,
  isTeacher = false,
}: ReportClientContainerProps) {
  const [settings, setSettings] = useState<GradeSettings>(initialSettings);
  const [students, setStudents] = useState<StudentGradeRecord[]>(initialStudents);
  const [summary, setSummary] = useState<GlobalGradeSummary>(initialSummary);
  const [classesSummary, setClassesSummary] = useState<ClassGradeSummary[]>(initialClassesSummary);

  const [activeTab, setActiveTab] = useState<"classes" | "all">("classes");
  const [selectedClass, setSelectedClass] = useState<string | null>(null);
  const [classMajorFilter, setClassMajorFilter] = useState<string>("Semua");
  const [statusFilter, setStatusFilter] = useState<string>("Semua");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [selectedStudentForTranscript, setSelectedStudentForTranscript] = useState<StudentGradeRecord | null>(null);
  const [isArchiveModalOpen, setIsArchiveModalOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  // Reload data from backend API
  const refreshData = async () => {
    try {
      const res = await fetch("/api/admin/grades");
      const data = await res.json();
      if (data.success) {
        setSettings(data.settings);
        setStudents(data.students);
        setSummary(data.summary);
        setClassesSummary(data.classesSummary);
      }
    } catch (err) {
      console.error("Refresh grades data error:", err);
    }
  };

  // Filtered Class Cards
  const filteredClasses = useMemo(() => {
    return classesSummary.filter((cls) => {
      if (classMajorFilter === "Semua") return true;
      return cls.major === classMajorFilter;
    });
  }, [classesSummary, classMajorFilter]);

  // Filtered Students for the active table
  const displayedStudents = useMemo(() => {
    return students.filter((s) => {
      // Class filter if in detail view
      if (activeTab === "classes" && selectedClass) {
        const normStudentClass = (s.classMajor || "").toLowerCase().replace(/[\s-_]/g, "");
        const normSelectedClass = (selectedClass || "").toLowerCase().replace(/[\s-_]/g, "");
        if (normStudentClass !== normSelectedClass && !normStudentClass.includes(normSelectedClass) && !normSelectedClass.includes(normStudentClass)) {
          return false;
        }
      }

      // Status filter
      if (statusFilter === "AMAN" && s.isWarning) return false;
      if (statusFilter === "RAWAN" && !s.isWarning) return false;

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = s.name.toLowerCase().includes(q);
        const matchNis = s.nis.toLowerCase().includes(q);
        const matchClass = s.classMajor.toLowerCase().includes(q);
        if (!matchName && !matchNis && !matchClass) return false;
      }

      return true;
    });
  }, [students, activeTab, selectedClass, statusFilter, searchQuery]);

  // Selected Class Metadata
  const currentClassMeta = useMemo(() => {
    if (!selectedClass) return null;
    return classesSummary.find((c) => c.className === selectedClass) || null;
  }, [selectedClass, classesSummary]);

  // Export to Excel (.xlsx)
  const handleExportExcel = async () => {
    if (displayedStudents.length === 0) {
      toast.error("Tidak ada data siswa untuk diekspor");
      return;
    }

    setIsExporting(true);
    toast.info("Menyiapkan file Excel Smart Gradebook resmi...");

    try {
      const payload = {
        className: selectedClass || (activeTab === "all" ? "Semua Siswa" : "Rekapitulasi"),
        settings,
        summary,
        students: displayedStudents,
      };

      const res = await fetch("/api/admin/grades/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) throw new Error("Gagal mengunduh file Excel");

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      const safeName = (selectedClass || "Semua_Siswa").replace(/[^a-zA-Z0-9_-]/g, "_");
      link.setAttribute("download", `Rekap_Nilai_${safeName}_${new Date().toISOString().split("T")[0]}.xlsx`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast.success("File Excel Smart Gradebook berhasil diunduh dengan tabel, warna status, dan formula rapi!");
    } catch (err: any) {
      toast.error(err?.message || "Terjadi kesalahan saat ekspor");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto font-sans pb-12">
      {/* 1. Header Section */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4 print:hidden">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-bold mb-2 border border-blue-100">
            <GraduationCap className="w-3.5 h-3.5 text-blue-600" />
            Smart Gradebook & E-Rapor Akademik • T.A 2024/2025
          </div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">
            Laporan Nilai Siswa & E-Rapor
          </h2>
          <p className="text-slate-500 text-xs sm:text-sm mt-0.5">
            Integrasi nilai tugas & absensi database secara otomatis dengan formula dinamis dan peringatan dini.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!isTeacher && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsSettingsOpen(true)}
              className="h-9 px-3.5 text-xs font-bold text-slate-700 bg-white hover:bg-slate-50 border-slate-200 shadow-2xs cursor-pointer transition-all"
            >
              <Sliders className="w-3.5 h-3.5 mr-1.5 text-blue-600" />
              Atur Bobot Penilaian ({settings.attendance_weight}% / {settings.assignment_weight}%)
            </Button>
          )}

          <Button
            size="sm"
            onClick={() => setIsArchiveModalOpen(true)}
            className="h-9 px-3.5 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-2xs cursor-pointer transition-all flex items-center gap-1.5"
          >
            <Lock className="w-3.5 h-3.5" />
            Kunci & Arsipkan Rapor
          </Button>

          <Button
            size="sm"
            onClick={handleExportExcel}
            disabled={isExporting}
            className="h-9 px-3.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs cursor-pointer transition-all"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 mr-1.5 text-white" />
            {isExporting ? "Menyiapkan..." : "Ekspor Rekap Nilai (Excel)"}
          </Button>
        </div>
      </div>

      {/* 2. Top 4 Executive KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 print:hidden">
        {/* Card 1: Rata-rata Nilai */}
        <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">RATA-RATA NILAI</p>
            <p className="text-2xl font-black text-blue-900 mt-0.5">{summary.overallAverageGrade}</p>
            <p className="text-[11px] text-blue-600 font-semibold mt-0.5">KKM Sekolah: {settings.min_passing_grade}</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Award className="w-6 h-6" />
          </div>
        </div>

        {/* Card 2: Rata-rata Kehadiran */}
        <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">RATA-RATA KEHADIRAN</p>
            <p className="text-2xl font-black text-emerald-700 mt-0.5">{summary.overallAverageAttendance}%</p>
            <p className="text-[11px] text-emerald-600 font-semibold mt-0.5">Batas Minimal: {settings.min_attendance_pct}%</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>

        {/* Card 3: Siswa Aman / Lulus */}
        <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">SISWA AMAN / LULUS</p>
            <p className="text-2xl font-black text-emerald-800 mt-0.5">{summary.passedStudentsCount} Siswa</p>
            <p className="text-[11px] text-slate-500 font-medium mt-0.5">Memenuhi kriteria KKM</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
            <ShieldCheck className="w-6 h-6" />
          </div>
        </div>

        {/* Card 4: Early Warning / Rawan */}
        <div className="bg-white p-4 rounded-2xl border border-rose-100 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold text-rose-500 uppercase tracking-wider">EARLY WARNING (RAWAN)</p>
            <p className="text-2xl font-black text-rose-700 mt-0.5">{summary.warningStudentsCount} Siswa</p>
            <p className="text-[11px] text-rose-600 font-semibold mt-0.5">Perlu perhatian / remedi</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
            <AlertTriangle className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* 3. Tab Switcher (Laporan Per Kelas & Semua Siswa) */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 print:hidden">
        <button
          onClick={() => {
            setActiveTab("classes");
            setSelectedClass(null);
          }}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === "classes"
              ? "bg-blue-600 text-white shadow-sm"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <Layers className="w-4 h-4" /> Laporan Per Kelas
        </button>

        <button
          onClick={() => {
            setActiveTab("all");
            setSelectedClass(null);
          }}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === "all"
              ? "bg-blue-600 text-white shadow-sm"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <Users className="w-4 h-4" /> Semua Siswa ({students.length})
        </button>
      </div>

      {/* 4A. TAB 1: GRID CARDS PER KELAS (Saat tidak sedang membuka detail kelas) */}
      {activeTab === "classes" && !selectedClass && (
        <div className="space-y-4">
          {/* Major Filter */}
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              Pilih Kelas Untuk Melihat Rekapitulasi Rapor
            </h4>
            <div className="flex items-center gap-1.5 bg-white p-1 rounded-lg border border-slate-200 shadow-2xs">
              {["Semua", "IPA", "IPS"].map((m) => (
                <button
                  key={m}
                  onClick={() => setClassMajorFilter(m)}
                  className={`px-3 py-1 text-xs font-bold rounded-md transition-all cursor-pointer ${
                    classMajorFilter === m
                      ? "bg-blue-600 text-white shadow-2xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          {/* Grid of Class Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredClasses.map((cls) => {
              const hasStudents = cls.studentCount > 0;
              return (
                <div
                  key={cls.className}
                  onClick={() => {
                    if (hasStudents) setSelectedClass(cls.className);
                    else toast.info(`Belum ada siswa terdaftar di ${cls.className}`);
                  }}
                  className={`bg-white rounded-2xl p-5 border transition-all duration-200 shadow-xs flex flex-col justify-between ${
                    hasStudents
                      ? "border-slate-200/80 hover:border-blue-400 hover:shadow-md cursor-pointer group"
                      : "border-slate-100 opacity-60 cursor-not-allowed"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-100">
                        {cls.major}
                      </span>
                      {cls.warningCount > 0 ? (
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3" /> {cls.warningCount} Rawan
                        </span>
                      ) : hasStudents ? (
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                          <Check className="w-3 h-3" /> Semua Aman
                        </span>
                      ) : (
                        <span className="text-[11px] font-medium text-slate-400">Kosong</span>
                      )}
                    </div>

                    <h3 className="text-base font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                      Kelas {cls.className}
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {cls.studentCount} Siswa Terdaftar
                    </p>

                    {/* Stats Metric */}
                    <div className="grid grid-cols-2 gap-2 mt-4 pt-3 border-t border-slate-100 text-xs">
                      <div>
                        <p className="text-[10px] text-slate-400 font-bold uppercase">RATA NILAI</p>
                        <p className="text-base font-black text-slate-800">
                          {hasStudents ? cls.averageGrade : "-"}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-400 font-bold uppercase">KEHADIRAN</p>
                        <p className="text-base font-black text-emerald-700">
                          {hasStudents ? `${cls.averageAttendance}%` : "-"}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100/60 flex items-center justify-between text-xs font-bold text-blue-600 group-hover:translate-x-0.5 transition-transform">
                    <span>Lihat Nilai & Rapor</span>
                    <ChevronRight className="w-4 h-4" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 4B. DETAIL KELAS ATAU TAB "SEMUA SISWA" (Tabel Smart Gradebook) */}
      {(selectedClass || activeTab === "all") && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden space-y-4">
          {/* Header Card for Detail View */}
          <div className="p-5 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {activeTab === "classes" && selectedClass && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedClass(null)}
                  className="h-9 px-3 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border-slate-200 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4 mr-1.5" /> Kembali
                </Button>
              )}
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-bold text-slate-900 tracking-tight">
                    {selectedClass ? `Smart Gradebook — Kelas ${selectedClass}` : "Semua Data Siswa"}
                  </h3>
                  {currentClassMeta && (
                    <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                      Rata-rata Kelas: {currentClassMeta.averageGrade}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Menampilkan {displayedStudents.length} siswa • Evaluasi Kehadiran ({settings.attendance_weight}%) & Tugas ({settings.assignment_weight}%)
                </p>
              </div>
            </div>

            {/* Controls: Search & Status Filter */}
            <div className="flex items-center gap-2.5 flex-wrap">
              <div className="relative w-full sm:w-56">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <Input
                  placeholder="Cari siswa atau NIS..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="h-9 pl-8 text-xs bg-slate-50/70 border-slate-200 font-medium"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-9 px-3 bg-slate-50/70 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 outline-none cursor-pointer"
              >
                <option value="Semua">Filter Status: Semua</option>
                <option value="AMAN">✓ Aman / Lulus Saja</option>
                <option value="RAWAN">⚠️ Rawan Tidak Lulus Saja</option>
              </select>
            </div>
          </div>

          {/* Smart Gradebook Data Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                  <th className="py-3 px-3 text-center w-12">NO</th>
                  <th className="py-3 px-3 text-center w-24">NIS</th>
                  <th className="py-3 px-4 min-w-[200px]">NAMA SISWA</th>
                  <th className="py-3 px-3 text-center min-w-[140px]">
                    KEHADIRAN ({settings.attendance_weight}%)
                  </th>
                  <th className="py-3 px-3 text-center min-w-[170px]">
                    TUGAS & PROGRES ({settings.assignment_weight}%)
                  </th>
                  <th className="py-3 px-3 text-center w-28">NILAI AKHIR</th>
                  <th className="py-3 px-3 text-center w-20">PREDIKAT</th>
                  <th className="py-3 px-4 min-w-[200px]">STATUS AKADEMIK</th>
                  <th className="py-3 px-3 text-center w-32 print:hidden">E-RAPOR</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {displayedStudents.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-12 text-center text-slate-400">
                      <BookOpen className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                      <p className="font-semibold text-slate-600">Tidak ada data siswa ditemukan</p>
                      <p className="text-xs text-slate-400 mt-0.5">Coba sesuaikan kata kunci pencarian atau filter status</p>
                    </td>
                  </tr>
                ) : (
                  displayedStudents.map((s, idx) => {
                    const isPassing = s.finalGrade >= settings.min_passing_grade;

                    // Predicate styling
                    let predColor = "bg-emerald-50 text-emerald-700 border-emerald-200";
                    if (s.gradeLetter === "B") predColor = "bg-blue-50 text-blue-700 border-blue-200";
                    if (s.gradeLetter === "C") predColor = "bg-amber-50 text-amber-700 border-amber-200";
                    if (s.gradeLetter === "D") predColor = "bg-rose-50 text-rose-700 border-rose-200";

                    return (
                      <tr key={s.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3.5 px-3 text-center text-slate-400 font-semibold">{idx + 1}</td>

                        <td className="py-3.5 px-3 text-center font-mono font-bold text-blue-900">
                          {s.nis}
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center font-bold text-xs shrink-0 border border-slate-200">
                              {s.name.substring(0, 2).toUpperCase()}
                            </div>
                            <div>
                              <p className="font-bold text-slate-900 leading-tight">{s.name}</p>
                              <p className="text-[11px] text-slate-400 mt-0.5">
                                {s.classMajor} • {s.gender}
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* Kehadiran */}
                        <td className="py-3.5 px-3 text-center">
                          <div className="inline-flex flex-col items-center">
                            <span className="font-bold text-slate-800">
                              {s.attendance.score}% Hadir
                            </span>
                            <span className="text-[10px] text-emerald-700 font-semibold">
                              (+{s.attendance.points} poin)
                            </span>
                          </div>
                        </td>

                        {/* Tugas & Progres */}
                        <td className="py-3.5 px-3 text-center">
                          <div className="inline-flex flex-col items-center">
                            <div className="flex items-center gap-1.5">
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                                {s.assignments.completedCount}/{s.assignments.totalCount} Tugas
                              </span>
                              <span className="font-mono font-bold text-slate-900">
                                Rata: {s.assignments.average}
                              </span>
                            </div>
                            <span className="text-[10px] text-indigo-700 font-semibold mt-0.5">
                              (+{s.assignments.points} poin)
                            </span>
                          </div>
                        </td>

                        {/* Nilai Akhir */}
                        <td className="py-3.5 px-3 text-center">
                          <span
                            className={`text-base font-black ${
                              isPassing ? "text-slate-900" : "text-rose-600"
                            }`}
                          >
                            {s.finalGrade}
                          </span>
                        </td>

                        {/* Predikat */}
                        <td className="py-3.5 px-3 text-center">
                          <span className={`inline-block px-2.5 py-0.5 rounded-md text-xs font-black border ${predColor}`}>
                            {s.gradeLetter}
                          </span>
                        </td>

                        {/* Status Akademik */}
                        <td className="py-3.5 px-4">
                          <div>
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                                !s.isWarning
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                  : "bg-rose-50 text-rose-700 border-rose-200"
                              }`}
                            >
                              {!s.isWarning ? (
                                <>
                                  <Check className="w-3 h-3 text-emerald-600" /> Aman / Lulus
                                </>
                              ) : (
                                <>
                                  <AlertTriangle className="w-3 h-3 text-rose-600" /> Rawan Tidak Lulus
                                </>
                              )}
                            </span>
                            {s.isWarning && (
                              <p className="text-[10px] text-rose-600 font-medium mt-1 leading-tight">
                                {s.warningReasons.join(" • ")}
                              </p>
                            )}
                          </div>
                        </td>

                        {/* Aksi E-Rapor */}
                        <td className="py-3.5 px-3 text-center print:hidden">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setSelectedStudentForTranscript(s)}
                            className="h-8 px-2.5 text-xs font-bold text-blue-700 bg-blue-50/70 hover:bg-blue-100 hover:text-blue-800 border-blue-200 shadow-2xs cursor-pointer"
                          >
                            <FileText className="w-3 h-3 mr-1 text-blue-600" /> Cetak E-Rapor
                          </Button>
                          {s.archives && s.archives.length > 0 && (
                            <div className="mt-1">
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-100 px-1.5 py-0.5 rounded">
                                <Archive className="w-2.5 h-2.5 text-indigo-600" /> {s.archives.length} Riwayat Arsip
                              </span>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. Modals */}
      <GradeSettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={settings}
        onSaved={refreshData}
      />

      <StudentTranscriptModal
        isOpen={!!selectedStudentForTranscript}
        onClose={() => setSelectedStudentForTranscript(null)}
        student={selectedStudentForTranscript}
        settings={settings}
      />

      <ArchiveReportModal
        isOpen={isArchiveModalOpen}
        onClose={() => setIsArchiveModalOpen(false)}
        selectedClassName={selectedClass}
        totalStudents={displayedStudents.length}
        onArchiveSuccess={refreshData}
      />
    </div>
  );
}
