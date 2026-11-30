"use client";

import { useState, useEffect, useMemo } from "react";
import { 
  ArrowLeft, Plus, Search, Calendar, CheckCircle2, Clock, 
  Printer, Download, Save, Check, FileSpreadsheet, AlertCircle, 
  Info, UserCheck, ShieldCheck, Sparkles
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StudentWithAttendance, ClassSummary } from "./types";
import { StudentRowActions } from "./student-row-actions";
import { ClassAttendanceModal } from "./class-attendance-modal";
import Swal from "sweetalert2";
import withReactContent from "sweetalert2-react-content";
import { toast } from "sonner";

const MySwal = withReactContent(Swal);

interface ClassDetailViewProps {
  classNameTitle: string;
  classSummary?: ClassSummary;
  students: StudentWithAttendance[];
  onBack: () => void;
  onRefresh: () => void;
}

const MONTH_NAMES = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember"
];

const MONTH_SHORT = [
  "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
  "Jul", "Agu", "Sep", "Okt", "Nov", "Des"
];

const DAY_NAMES = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

function formatIndonesianDate(dateStr: string) {
  if (!dateStr) return "";
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return dateStr;
  return `${d} ${MONTH_NAMES[m - 1]} ${y}`;
}

function formatShortDate(dateStr: string) {
  if (!dateStr) return "";
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return dateStr;
  return `${d} ${MONTH_SHORT[m - 1]} ${y}`;
}

function formatDayWithDate(dateStr: string) {
  if (!dateStr) return "";
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return dateStr;
  const dateObj = new Date(Date.UTC(y, m - 1, d));
  const dayName = DAY_NAMES[dateObj.getUTCDay()];
  return `${dayName}, ${d} ${MONTH_NAMES[m - 1]} ${y}`;
}

export function ClassDetailView({
  classNameTitle,
  classSummary,
  students,
  onBack,
  onRefresh,
}: ClassDetailViewProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [dailyRecords, setDailyRecords] = useState<Record<string, { status: string; notes: string }>>({});
  const [savingBulk, setSavingBulk] = useState(false);
  const [isExportingExcel, setIsExportingExcel] = useState(false);

  // Sync daily records when selectedDate or students change
  useEffect(() => {
    const records: Record<string, { status: string; notes: string }> = {};
    students.forEach((s) => {
      const match = s.attendances?.find((a) => {
        const aDate = typeof a.attendance_date === "string"
          ? a.attendance_date.split("T")[0]
          : new Date(a.attendance_date).toISOString().split("T")[0];
        return aDate === selectedDate;
      });

      records[s.id] = {
        status: match?.status || "HADIR",
        notes: match?.notes || "",
      };
    });
    setDailyRecords(records);
  }, [selectedDate, students]);

  // Check if attendance already exists in DB for this class on selected date
  const hasAttendanceRecord = useMemo(() => {
    return students.some((s) =>
      s.attendances?.some((a) => {
        const aDate = typeof a.attendance_date === "string"
          ? a.attendance_date.split("T")[0]
          : new Date(a.attendance_date).toISOString().split("T")[0];
        return aDate === selectedDate;
      })
    );
  }, [students, selectedDate]);

  // Compute Daily Final Report Stats
  const dailyReportStats = useMemo(() => {
    let hadir = 0;
    let izin = 0;
    let sakit = 0;
    let alfa = 0;

    const excusedStudents: Array<{
      id: string;
      name: string;
      nis: string | null;
      status: string;
      notes: string;
    }> = [];

    const presentStudents: Array<{
      id: string;
      name: string;
      nis: string | null;
    }> = [];

    students.forEach((s) => {
      // Prioritize existing saved attendance if available, else current state
      const savedAtt = s.attendances?.find((a) => {
        const aDate = typeof a.attendance_date === "string"
          ? a.attendance_date.split("T")[0]
          : new Date(a.attendance_date).toISOString().split("T")[0];
        return aDate === selectedDate;
      });

      const currentStatus = savedAtt?.status || dailyRecords[s.id]?.status || "HADIR";
      const currentNotes = savedAtt?.notes || dailyRecords[s.id]?.notes || "";

      if (currentStatus === "HADIR") {
        hadir++;
        presentStudents.push({ id: s.id, name: s.name, nis: s.nis });
      } else if (currentStatus === "IZIN") {
        izin++;
        excusedStudents.push({ id: s.id, name: s.name, nis: s.nis, status: "IZIN", notes: currentNotes });
      } else if (currentStatus === "SAKIT") {
        sakit++;
        excusedStudents.push({ id: s.id, name: s.name, nis: s.nis, status: "SAKIT", notes: currentNotes });
      } else if (currentStatus === "ALFA") {
        alfa++;
        excusedStudents.push({ id: s.id, name: s.name, nis: s.nis, status: "ALFA", notes: currentNotes });
      }
    });

    const total = students.length;
    const percentage = total > 0 ? Math.round((hadir / total) * 100) : 100;

    return {
      total,
      hadir,
      izin,
      sakit,
      alfa,
      percentage,
      excusedStudents,
      presentStudents,
    };
  }, [students, selectedDate, dailyRecords]);

  // Filter students by search term
  const filteredStudents = students.filter((s) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      s.name.toLowerCase().includes(q) ||
      (s.nis && s.nis.toLowerCase().includes(q)) ||
      s.email.toLowerCase().includes(q)
    );
  });

  // Handler: Set status for individual student
  const handleSetStudentStatus = (studentId: string, status: "HADIR" | "IZIN" | "SAKIT" | "ALFA") => {
    setDailyRecords((prev) => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        status,
      },
    }));
  };

  // Handler: Update notes for individual student
  const handleSetStudentNotes = (studentId: string, notes: string) => {
    setDailyRecords((prev) => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        notes,
      },
    }));
  };

  // Handler: Mark All Present
  const handleMarkAllPresent = () => {
    setDailyRecords((prev) => {
      const updated = { ...prev };
      students.forEach((s) => {
        updated[s.id] = {
          status: "HADIR",
          notes: updated[s.id]?.notes || "",
        };
      });
      return updated;
    });
    toast.success(`Seluruh siswa (${students.length}) ditandai Hadir untuk ${formatShortDate(selectedDate)}`);
  };

  // Handler: Save Daily Attendance to Database
  const handleSaveDailyAttendance = async () => {
    if (students.length === 0) {
      MySwal.fire("Info", "Tidak ada siswa di kelas ini.", "info");
      return;
    }

    setSavingBulk(true);
    try {
      const payload = {
        attendance_date: selectedDate,
        attendances: students.map((s) => ({
          student_id: s.id,
          status: dailyRecords[s.id]?.status || "HADIR",
          notes: dailyRecords[s.id]?.notes || null,
        })),
      };

      const res = await fetch("/api/admin/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Gagal menyimpan presensi");
      }

      MySwal.fire({
        title: "Presensi Berhasil Disimpan!",
        text: `Data presensi kelas ${classNameTitle} tanggal ${formatIndonesianDate(selectedDate)} telah diperbarui di database.`,
        icon: "success",
        timer: 2200,
        showConfirmButton: false,
      });

      onRefresh();
    } catch (err: any) {
      MySwal.fire("Gagal", err?.message || "Terjadi kesalahan sistem", "error");
    } finally {
      setSavingBulk(false);
    }
  };

  // Helper: Prepare export payload with current screen states
  const prepareExportPayload = () => {
    const studentRows = students.map((s, idx) => {
      const savedAtt = s.attendances?.find((a) => {
        const aDate = new Date(a.attendance_date).toISOString().split("T")[0];
        return aDate === selectedDate;
      });
      const st = (savedAtt?.status || dailyRecords[s.id]?.status || "HADIR").toUpperCase();
      const nt = savedAtt?.notes || dailyRecords[s.id]?.notes || "-";
      return {
        no: idx + 1,
        nis: s.nis || "-",
        name: s.name,
        email: s.email,
        gender: s.gender || "-",
        classMajor: s.classMajor || classNameTitle,
        status: st,
        notes: nt,
        rekap: `H: ${s.total_hadir || 0} | I: ${s.total_izin || 0} | S: ${s.total_sakit || 0} | A: ${s.total_alfa || 0}`,
        percentage: s.attendance_percentage ?? 100,
      };
    });

    return {
      className: classNameTitle,
      attendance_date: selectedDate,
      students: studentRows,
      summary: {
        total: dailyReportStats.total,
        hadir: dailyReportStats.hadir,
        izin: dailyReportStats.izin,
        sakit: dailyReportStats.sakit,
        alfa: dailyReportStats.alfa,
        percentage: dailyReportStats.percentage,
      },
    };
  };

  // Handler: Export Professional Excel (.xlsx)
  const handleExportExcel = async () => {
    if (students.length === 0) {
      toast.error("Tidak ada data siswa untuk diekspor");
      return;
    }
    setIsExportingExcel(true);
    toast.info("Menyiapkan dokumen Excel (.xlsx) resmi...");

    try {
      const payload = prepareExportPayload();
      const res = await fetch("/api/admin/attendance/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        throw new Error("Gagal mengunduh file Excel");
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute(
        "download",
        `Rekap_Presensi_${classNameTitle.replace(/\s+/g, "_")}_${selectedDate}.xlsx`
      );
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast.success("File Excel (.xlsx) presensi berhasil diunduh dengan tabel, warna status, dan ringkasan rapi!");
    } catch (err: any) {
      toast.error(err?.message || "Terjadi kesalahan saat mengekspor Excel");
    } finally {
      setIsExportingExcel(false);
    }
  };

  // Handler: Print
  const handlePrint = () => {
    window.print();
  };

  const major = classNameTitle.includes("IPA")
    ? "IPA"
    : classNameTitle.includes("IPS")
    ? "IPS"
    : "Umum";

  return (
    <div className="space-y-6">
      {/* 1. Header Navigation Bar */}
      <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4 print:hidden">
        <div className="flex items-center gap-4">
          <Button
            variant="outline"
            size="sm"
            onClick={onBack}
            className="h-10 px-3.5 text-slate-700 bg-slate-50 hover:bg-slate-100 border-slate-200 font-semibold cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 mr-1.5" /> Kembali ke Daftar Kelas
          </Button>

          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xl font-bold text-slate-900 tracking-tight">Kelas {classNameTitle}</h3>
              <span
                className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                  major === "IPA"
                    ? "bg-blue-50 text-blue-700 border-blue-200/60"
                    : major === "IPS"
                    ? "bg-amber-50 text-amber-700 border-amber-200/60"
                    : "bg-slate-50 text-slate-600 border-slate-200/60"
                }`}
              >
                {major}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Total {students.length} Siswa Terdaftar • Rata-rata Kehadiran Semester Ini:{" "}
              <strong className="text-slate-800">{classSummary?.averageAttendance ?? 100}%</strong>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Button
            onClick={() => setModalOpen(true)}
            className="bg-[#1e3a8a] hover:bg-blue-900 text-white font-semibold text-xs h-10 px-4 rounded-lg shadow-xs flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Input Presensi Kelas
          </Button>
        </div>
      </div>

      {/* 2. DATE PICKER & CONTROL BAR */}
      <div className="bg-white p-4 md:p-5 rounded-2xl shadow-sm border border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4 print:hidden">
        {/* Left: Date Picker & Status Badge */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-2 bg-slate-50 border border-slate-200 px-3.5 py-2 rounded-xl shadow-xs">
            <Calendar className="w-4 h-4 text-blue-600" />
            <span className="text-xs font-bold text-slate-700">Tanggal Presensi:</span>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="bg-transparent text-sm font-bold text-slate-900 outline-none cursor-pointer border-b border-transparent focus:border-blue-600"
            />
          </div>

          {/* Status Indicator Badge */}
          {hasAttendanceRecord ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/60 shadow-xs">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              ✓ Presensi Tanggal {formatShortDate(selectedDate)} Sudah Tersimpan
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200/60 shadow-xs">
              <Clock className="w-3.5 h-3.5 text-amber-600" />
              • Belum Ada Presensi di Tanggal Ini
            </span>
          )}
        </div>

        {/* Right: Quick Batch Actions & Save Button */}
        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleMarkAllPresent}
            className="h-10 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border-slate-200 cursor-pointer"
          >
            <Check className="w-3.5 h-3.5 mr-1 text-emerald-600" />
            Tandai Semua Hadir
          </Button>

          <Button
            type="button"
            disabled={savingBulk || students.length === 0}
            onClick={handleSaveDailyAttendance}
            className="h-10 px-4 text-xs font-bold bg-[#1e3a8a] hover:bg-blue-900 text-white shadow-xs flex items-center gap-2 cursor-pointer transition-all"
          >
            <Save className="w-4 h-4" />
            {savingBulk ? "Menyimpan..." : `Simpan Presensi (${formatShortDate(selectedDate)})`}
          </Button>
        </div>
      </div>

      {/* 3. REPORT HASIL FINAL PRESENSI PER TANGGAL (Daily Attendance Summary Report) */}
      {(hasAttendanceRecord || dailyReportStats.hadir > 0 || dailyReportStats.izin > 0 || dailyReportStats.sakit > 0 || dailyReportStats.alfa > 0) && (
        <div className="bg-gradient-to-br from-white to-slate-50/60 p-6 rounded-2xl shadow-sm border border-slate-200/80 space-y-5">
          {/* Report Header */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200/70 pb-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-blue-100/70 text-[#1e3a8a] text-xs font-bold mb-1.5">
                <ShieldCheck className="w-3.5 h-3.5" />
                Laporan Hasil Final Presensi
              </div>
              <h4 className="text-lg font-bold text-slate-900 tracking-tight">
                Rekap Kehadiran Kelas {classNameTitle} — {formatDayWithDate(selectedDate)}
              </h4>
              <p className="text-xs text-slate-500 mt-0.5">
                Ringkasan resmi data kehadiran siswa pada tanggal terpilih yang telah tersimpan di sistem.
              </p>
            </div>

            {/* Print & Export Excel Buttons */}
            <div className="flex items-center gap-2 print:hidden">
              <Button
                variant="outline"
                size="sm"
                onClick={handleExportExcel}
                disabled={isExportingExcel}
                className="h-9 px-3.5 text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 hover:text-emerald-800 border-emerald-300 shadow-2xs cursor-pointer transition-all"
                title="Unduh file Excel (.xlsx) resmi dengan tabel bergaris rapi, warna status, dan ringkasan"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 mr-1.5 text-emerald-600" />
                {isExportingExcel ? "Menyiapkan Excel..." : "Ekspor Excel (.xlsx)"}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handlePrint}
                className="h-9 px-3.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border-slate-200 shadow-2xs cursor-pointer transition-all"
              >
                <Printer className="w-3.5 h-3.5 mr-1.5 text-slate-600" /> Cetak Report
              </Button>
            </div>
          </div>

          {/* 3a. Ringkasan Angka Stat Cards Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div className="bg-white p-3.5 rounded-xl border border-slate-200/70 shadow-2xs">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">TOTAL SISWA</p>
              <p className="text-2xl font-black text-slate-800 mt-0.5">{dailyReportStats.total}</p>
              <p className="text-[11px] text-slate-500 mt-1">Terdaftar di kelas</p>
            </div>

            <div className="bg-white p-3.5 rounded-xl border border-emerald-100 shadow-2xs">
              <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider">HADIR (H)</p>
              <p className="text-2xl font-black text-emerald-700 mt-0.5">{dailyReportStats.hadir}</p>
              <p className="text-[11px] text-emerald-600/80 mt-1">
                {dailyReportStats.total > 0 ? Math.round((dailyReportStats.hadir / dailyReportStats.total) * 100) : 0}% hadir
              </p>
            </div>

            <div className="bg-white p-3.5 rounded-xl border border-blue-100 shadow-2xs">
              <p className="text-[10px] font-bold text-blue-600 uppercase tracking-wider">IZIN (I)</p>
              <p className="text-2xl font-black text-blue-700 mt-0.5">{dailyReportStats.izin}</p>
              <p className="text-[11px] text-blue-600/80 mt-1">Siswa izin resmi</p>
            </div>

            <div className="bg-white p-3.5 rounded-xl border border-amber-100 shadow-2xs">
              <p className="text-[10px] font-bold text-amber-600 uppercase tracking-wider">SAKIT (S)</p>
              <p className="text-2xl font-black text-amber-700 mt-0.5">{dailyReportStats.sakit}</p>
              <p className="text-[11px] text-amber-600/80 mt-1">Izin sakit</p>
            </div>

            <div className="bg-white p-3.5 rounded-xl border border-rose-100 shadow-2xs">
              <p className="text-[10px] font-bold text-rose-600 uppercase tracking-wider">ALFA (A)</p>
              <p className="text-2xl font-black text-rose-700 mt-0.5">{dailyReportStats.alfa}</p>
              <p className="text-[11px] text-rose-600/80 mt-1">Tanpa keterangan</p>
            </div>

            <div className="bg-white p-3.5 rounded-xl border border-slate-200/70 shadow-2xs">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">PERSENTASE HARI INI</p>
              <p
                className={`text-2xl font-black mt-0.5 ${
                  dailyReportStats.percentage >= 85
                    ? "text-emerald-600"
                    : dailyReportStats.percentage >= 70
                    ? "text-amber-600"
                    : "text-rose-600"
                }`}
              >
                {dailyReportStats.percentage}%
              </p>
              <span
                className={`inline-block text-[10px] font-bold px-1.5 py-0.2 rounded mt-1 ${
                  dailyReportStats.percentage >= 85
                    ? "bg-emerald-50 text-emerald-700"
                    : dailyReportStats.percentage >= 70
                    ? "bg-amber-50 text-amber-700"
                    : "bg-rose-50 text-rose-700"
                }`}
              >
                {dailyReportStats.percentage === 100
                  ? "Sempurna"
                  : dailyReportStats.percentage >= 85
                  ? "Sangat Baik"
                  : dailyReportStats.percentage >= 70
                  ? "Cukup"
                  : "Perlu Perhatian"}
              </span>
            </div>
          </div>

          {/* 3b. Detail Siswa & Highlight Khusus */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
            {/* Highlight Siswa Berhalangan (Izin / Sakit / Alfa) */}
            <div className="bg-white p-4 rounded-xl border border-slate-200/70 shadow-2xs">
              <div className="flex items-center gap-2 mb-2.5">
                <AlertCircle className="w-4 h-4 text-amber-600" />
                <h5 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Siswa Berhalangan ({dailyReportStats.excusedStudents.length} Siswa)
                </h5>
              </div>

              {dailyReportStats.excusedStudents.length === 0 ? (
                <div className="flex items-center gap-2 text-xs text-emerald-700 bg-emerald-50/70 p-3 rounded-lg border border-emerald-100">
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                  <span>Seluruh siswa hadir lengkap tanpa catatan ketidakhadiran pada tanggal ini.</span>
                </div>
              ) : (
                <div className="space-y-2">
                  {dailyReportStats.excusedStudents.map((exc) => {
                    let badgeStyle = "bg-rose-50 text-rose-700 border-rose-200";
                    if (exc.status === "IZIN") badgeStyle = "bg-blue-50 text-blue-700 border-blue-200";
                    if (exc.status === "SAKIT") badgeStyle = "bg-amber-50 text-amber-700 border-amber-200";

                    return (
                      <div
                        key={exc.id}
                        className="flex items-start justify-between p-2.5 rounded-lg bg-slate-50/60 border border-slate-100 text-xs"
                      >
                        <div>
                          <p className="font-bold text-slate-900">{exc.name}</p>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            NIS: {exc.nis || "-"} • Keterangan:{" "}
                            <span className="italic text-slate-700 font-medium">
                              {exc.notes || "Tidak ada catatan"}
                            </span>
                          </p>
                        </div>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold border uppercase shrink-0 ${badgeStyle}`}>
                          {exc.status}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Siswa Hadir Ringkas */}
            <div className="bg-white p-4 rounded-xl border border-slate-200/70 shadow-2xs">
              <div className="flex items-center gap-2 mb-2.5">
                <UserCheck className="w-4 h-4 text-emerald-600" />
                <h5 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Siswa Hadir ({dailyReportStats.presentStudents.length} Siswa)
                </h5>
              </div>

              {dailyReportStats.presentStudents.length === 0 ? (
                <p className="text-xs text-slate-400 py-2">Belum ada siswa yang ditandai hadir.</p>
              ) : (
                <div className="flex flex-wrap gap-1.5 max-h-[140px] overflow-y-auto">
                  {dailyReportStats.presentStudents.map((prs) => (
                    <span
                      key={prs.id}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-50 text-slate-700 border border-slate-200/80 text-[11px] font-medium"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      {prs.name}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 4. MAIN STUDENTS TABLE CARD */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        {/* Search Bar within class */}
        <div className="p-4 border-b border-slate-100 flex flex-wrap gap-3 items-center justify-between bg-white print:hidden">
          <div className="relative w-full md:w-[320px]">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <Input
              placeholder="Cari siswa di kelas ini..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 bg-slate-50/50 border-slate-200 h-9 text-xs"
            />
          </div>

          <div className="text-xs text-slate-500 font-medium">
            Menampilkan {filteredStudents.length} dari {students.length} siswa
          </div>
        </div>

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
                <th className="px-5 py-4 border-b border-slate-100 text-center bg-blue-50/40 text-blue-900">
                  PRESENSI ({formatShortDate(selectedDate)})
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-12 text-slate-400">
                    Tidak ada siswa ditemukan di kelas {classNameTitle}.
                  </td>
                </tr>
              ) : (
                filteredStudents.map((student, index) => {
                  const seed = student.name.replace(/\s+/g, "").toLowerCase();
                  const pct = student.attendance_percentage ?? 100;

                  // Current status on the selected date
                  const currentStatus = dailyRecords[student.id]?.status || "HADIR";
                  const currentNotes = dailyRecords[student.id]?.notes || "";

                  return (
                    <tr key={student.id} className="hover:bg-slate-50/50 transition-colors group">
                      <td className="px-5 py-4 font-medium text-slate-500 text-xs">{index + 1}</td>
                      <td className="px-5 py-4 font-bold text-[#1e3a8a] text-[13px]">{student.nis || "-"}</td>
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
                              {student.gender || "Laki-laki"} • {student.batch || "Angkatan 2026"}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-slate-600 text-xs">{student.email}</td>
                      <td className="px-5 py-4 text-center">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600 border border-slate-200/60">
                          {student.classMajor || classNameTitle}
                        </span>
                      </td>

                      {/* Rekap Kehadiran Kumulatif Badges (TETAP UTUH & KONSISTEN) */}
                      <td className="px-5 py-4 text-center">
                        <div className="inline-flex items-center gap-1.5 bg-slate-50 p-1 rounded-lg border border-slate-100">
                          <span
                            title="Hadir Kumulatif"
                            className="px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/50"
                          >
                            H: {student.total_hadir}
                          </span>
                          <span
                            title="Izin Kumulatif"
                            className="px-2 py-0.5 rounded text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200/50"
                          >
                            I: {student.total_izin}
                          </span>
                          <span
                            title="Sakit Kumulatif"
                            className="px-2 py-0.5 rounded text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200/50"
                          >
                            S: {student.total_sakit}
                          </span>
                          <span
                            title="Alfa Kumulatif"
                            className="px-2 py-0.5 rounded text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200/50"
                          >
                            A: {student.total_alfa}
                          </span>
                        </div>
                      </td>

                      {/* Persentase Kehadiran Kumulatif */}
                      <td className="px-5 py-4 text-center">
                        <div className="flex flex-col items-center justify-center gap-1 min-w-[80px]">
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
                              className={`h-full rounded-full transition-all ${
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

                      {/* Status Keaktifan */}
                      <td className="px-5 py-4 text-center">
                        {student.status === "Aktif" ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200/50">
                            <span className="w-1.5 h-1.5 rounded-full bg-blue-600"></span> Aktif
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200/50">
                            <span className="w-1.5 h-1.5 rounded-full bg-rose-600"></span> Non-Aktif
                          </span>
                        )}
                      </td>

                      {/* 2. PENYEMPURNAAN KOLOM PRESENSI TANGGAL TERPILIH (H / I / S / A DENGAN HIGHLIGHT WARNA SOLID) */}
                      <td className="px-5 py-4 text-center bg-blue-50/20">
                        <div className="flex items-center justify-center gap-2">
                          {/* Segmented Quick Attendance Buttons with Active Colors */}
                          <div className="inline-flex items-center gap-1 bg-white p-1 rounded-lg border border-slate-200 shadow-2xs">
                            {(["HADIR", "IZIN", "SAKIT", "ALFA"] as const).map((code) => {
                              const isActive = currentStatus === code;
                              const label = code[0]; // H, I, S, A

                              let activeClass = "";
                              let hoverClass = "";

                              if (code === "HADIR") {
                                activeClass = "bg-emerald-600 text-white shadow-xs ring-2 ring-emerald-600/30 font-bold";
                                hoverClass = "hover:bg-emerald-50 hover:text-emerald-700";
                              } else if (code === "IZIN") {
                                activeClass = "bg-blue-600 text-white shadow-xs ring-2 ring-blue-600/30 font-bold";
                                hoverClass = "hover:bg-blue-50 hover:text-blue-700";
                              } else if (code === "SAKIT") {
                                activeClass = "bg-amber-500 text-white shadow-xs ring-2 ring-amber-500/30 font-bold";
                                hoverClass = "hover:bg-amber-50 hover:text-amber-700";
                              } else if (code === "ALFA") {
                                activeClass = "bg-rose-600 text-white shadow-xs ring-2 ring-rose-600/30 font-bold";
                                hoverClass = "hover:bg-rose-50 hover:text-rose-700";
                              }

                              return (
                                <button
                                  key={code}
                                  type="button"
                                  onClick={() => handleSetStudentStatus(student.id, code)}
                                  title={`Tandai ${code} untuk tanggal ${formatShortDate(selectedDate)}`}
                                  className={`w-7 h-7 rounded-md text-xs transition-all cursor-pointer flex items-center justify-center ${
                                    isActive
                                      ? activeClass
                                      : `text-slate-600 bg-transparent ${hoverClass}`
                                  }`}
                                >
                                  {label}
                                </button>
                              );
                            })}
                          </div>

                          {/* Inline Notes for Izin/Sakit/Alfa */}
                          {currentStatus !== "HADIR" && (
                            <Input
                              type="text"
                              placeholder="Keterangan..."
                              value={currentNotes}
                              onChange={(e) => handleSetStudentNotes(student.id, e.target.value)}
                              className="h-8 text-xs bg-white border-slate-200 w-[130px] hidden sm:block"
                            />
                          )}

                          {/* Student Standard Row Actions (Edit / Delete) */}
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
      </div>

      {/* Bulk Attendance Modal */}
      <ClassAttendanceModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        classNameTitle={classNameTitle}
        students={students}
        initialDate={selectedDate}
        onSuccess={onRefresh}
      />
    </div>
  );
}
