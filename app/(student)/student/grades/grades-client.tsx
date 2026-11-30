"use client";

import { useState } from "react";
import { Award, Printer, CheckCircle2, AlertCircle, FileText, ExternalLink, CalendarCheck, Lock, Archive } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getPrincipal, getHomeroomTeacher } from "@/config/school-config";
import { ArchiveReportRecord } from "@/app/(admin)/admin/report/types";

interface StudentGradeItem {
  id: string;
  assignmentTitle: string;
  subject: string;
  teacherName?: string | null;
  submittedAt: string | null;
  fileUrl: string | null;
  grade: number | null;
}

export function GradesClient({
  studentName,
  studentNis,
  studentClass,
  attendancePct,
  avgTaskGrade,
  finalGrade,
  predicate,
  isPassing,
  gradeItems,
  attendanceWeight = 20,
  assignmentWeight = 80,
  archives = [],
}: {
  studentName: string;
  studentNis: string;
  studentClass: string;
  attendancePct: number;
  avgTaskGrade: number;
  finalGrade: number;
  predicate: string;
  isPassing: boolean;
  gradeItems: StudentGradeItem[];
  attendanceWeight?: number;
  assignmentWeight?: number;
  archives?: ArchiveReportRecord[];
}) {
  const [selectedPeriod, setSelectedPeriod] = useState<string>("live");

  const handlePrint = () => {
    window.print();
  };

  const currentDate = new Date().toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const principal = getPrincipal();

  const isArchiveSelected = selectedPeriod !== "live";
  const selectedArchive = archives.find((a) => a.id === selectedPeriod) || null;

  const currentClass = isArchiveSelected && selectedArchive ? selectedArchive.class_name : studentClass;
  const currentAcademicYear = isArchiveSelected && selectedArchive ? selectedArchive.academic_year : "2024/2025";
  const currentSemester = isArchiveSelected && selectedArchive ? selectedArchive.semester : "Semester Ganjil";
  const currentAttendancePct = isArchiveSelected && selectedArchive ? selectedArchive.attendance_summary.score : attendancePct;
  const currentFinalGrade = isArchiveSelected && selectedArchive ? selectedArchive.final_grade : finalGrade;
  const currentPredicate = isArchiveSelected && selectedArchive ? selectedArchive.grade_letter : predicate;
  const currentIsPassing = isArchiveSelected && selectedArchive
    ? selectedArchive.warning_status === "AMAN / LULUS"
    : isPassing;

  const currentHomeroom = isArchiveSelected && selectedArchive
    ? {
        name: selectedArchive.homeroom_name,
        nip: selectedArchive.homeroom_nip || "-",
        title: `Wali Kelas ${selectedArchive.class_name}`,
      }
    : getHomeroomTeacher(studentClass);

  const currentGradeItems = isArchiveSelected && selectedArchive
    ? selectedArchive.assignments_detail.map((b) => ({
        id: b.assignmentId,
        assignmentTitle: b.title,
        subject: b.subject || "UMUM",
        teacherName: b.teacherName || null,
        submittedAt: b.submittedAt,
        fileUrl: b.fileUrl || null,
        grade: b.grade,
      }))
    : gradeItems;

  const currentAvgTaskGrade = isArchiveSelected && selectedArchive
    ? (selectedArchive.assignments_detail.filter((i) => i.grade !== null).length > 0
        ? Math.round(
            (selectedArchive.assignments_detail.reduce((sum, item) => sum + (item.grade || 0), 0) /
              selectedArchive.assignments_detail.filter((i) => i.grade !== null).length) *
              10
          ) / 10
        : 0)
    : avgTaskGrade;

  return (
    <div className="space-y-6 max-w-5xl mx-auto font-sans pb-12">
      {/* Header & Print Button */}
      <div className="bg-white p-6 sm:p-8 rounded-2xl shadow-sm border border-slate-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="inline-flex items-center gap-2 mb-1.5 text-xs font-bold text-blue-700 bg-blue-50 px-3 py-1 rounded-full border border-blue-200">
            <Award className="w-3.5 h-3.5" /> SMART GRADEBOOK & E-RAPOR SISWA
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-800 tracking-tight">
            Transkrip Nilai & Hasil Belajar
          </h2>
          <p className="text-slate-500 text-xs sm:text-sm mt-1">
            Evaluasi capaian belajar terpadu dari pengumpulan tugas dan presensi kehadiran.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 print:hidden">
          {archives.length > 0 && (
            <div className="flex items-center gap-1.5">
              <select
                value={selectedPeriod}
                onChange={(e) => setSelectedPeriod(e.target.value)}
                className="h-10 px-3 text-xs font-bold rounded-xl border border-slate-200 bg-white text-slate-800 shadow-2xs focus:ring-2 focus:ring-blue-500 cursor-pointer"
              >
                <option value="live">🟢 Kelas Aktif ({studentClass})</option>
                {archives.map((arc) => (
                  <option key={arc.id} value={arc.id}>
                    📁 T.A {arc.academic_year} - {arc.semester} ({arc.class_name})
                  </option>
                ))}
              </select>
            </div>
          )}

          <Button
            onClick={handlePrint}
            className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs h-10 px-5 rounded-xl cursor-pointer shadow-sm flex items-center gap-2"
          >
            <Printer className="w-4 h-4" /> Cetak / Unduh E-Rapor
          </Button>
        </div>
      </div>

      {/* Banner Notifikasi Arsip Terpilih */}
      {isArchiveSelected && selectedArchive && (
        <div className="p-4 bg-amber-50 rounded-2xl border border-amber-200 flex items-center justify-between text-xs text-amber-900 print:border print:border-amber-300">
          <div className="flex items-center gap-2.5">
            <Lock className="w-5 h-5 text-amber-700 shrink-0" />
            <div>
              <p className="font-bold">
                Menampilkan Salinan Arsip Rapor Terkunci • Kelas {selectedArchive.class_name}
              </p>
              <p className="text-[11px] text-amber-700 mt-0.5">
                Tahun Ajaran: {selectedArchive.academic_year} • Semester: {selectedArchive.semester} • Wali Kelas: {selectedArchive.homeroom_name}
              </p>
            </div>
          </div>
          <span className="text-[11px] text-amber-700 bg-white/70 px-2.5 py-1 rounded-md border border-amber-200">
            Diarsipkan: {new Date(selectedArchive.archived_at).toLocaleDateString("id-ID")}
          </span>
        </div>
      )}

      {/* 4 Card Evaluasi Nilai */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {/* Card 1: Nilai Tugas */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
            Rata-Rata Tugas ({assignmentWeight}%)
          </span>
          <div className="flex items-baseline gap-1.5 mt-2">
            <span className="text-3xl font-black text-slate-900">{currentAvgTaskGrade}</span>
            <span className="text-xs font-bold text-blue-600">Poin</span>
          </div>
        </div>

        {/* Card 2: Kehadiran */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
            Presensi Kehadiran ({attendanceWeight}%)
          </span>
          <div className="flex items-baseline gap-1.5 mt-2">
            <span className="text-3xl font-black text-emerald-600">{currentAttendancePct}%</span>
            <span className="text-xs font-bold text-emerald-600">Hadir</span>
          </div>
        </div>

        {/* Card 3: Nilai Akhir & Predikat */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
            Nilai Akhir Kumulatif
          </span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-3xl font-black text-slate-900">{currentFinalGrade}</span>
            <span className="px-2 py-0.5 rounded-md text-xs font-black bg-amber-100 text-amber-800">
              Predikat {currentPredicate}
            </span>
          </div>
        </div>

        {/* Card 4: Status Kelulusan */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
            Status Kelulusan
          </span>
          <div className="mt-2.5">
            {currentIsPassing ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-black bg-emerald-100 text-emerald-800 border border-emerald-200">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> LULUS KOMPETENSI
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-black bg-rose-100 text-rose-800 border border-rose-200">
                <AlertCircle className="w-3.5 h-3.5 text-rose-600" /> PERLU REMEDIAL
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Tabel Transkrip Nilai */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-5 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
              <FileText className="w-4 h-4 text-blue-600" /> Rincian Transkrip Nilai per Tugas Pembelajaran
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Siswa: <strong>{studentName}</strong> (NIS: {studentNis}) • Kelas: <strong>{currentClass}</strong> • T.A: <strong>{currentAcademicYear} ({currentSemester})</strong>
            </p>
          </div>
          <span className="text-xs font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-lg border border-blue-200">
            {currentGradeItems.length} Penugasan
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-slate-100 text-[11px] font-bold text-slate-700 border-b border-slate-200">
              <tr>
                <th className="py-3 px-4 w-12 text-center">NO</th>
                <th className="py-3 px-4">MATA PELAJARAN</th>
                <th className="py-3 px-4">JUDUL PENUGASAN</th>
                <th className="py-3 px-4">WAKTU KUMPUL</th>
                <th className="py-3 px-4">BERKAS TUGAS</th>
                <th className="py-3 px-4 text-center w-36">NILAI GURU</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {currentGradeItems.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400">
                    Belum ada riwayat tugas atau penilaian untuk periode ini.
                  </td>
                </tr>
              ) : (
                currentGradeItems.map((item, idx) => {
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 text-center font-bold text-slate-400">{idx + 1}</td>
                      <td className="py-3.5 px-4">
                        <span className="font-bold text-indigo-700 uppercase bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100 text-[10px]">
                          {item.subject}
                        </span>
                        {item.teacherName && (
                          <p className="text-[10px] text-slate-500 font-medium mt-0.5">Guru: {item.teacherName}</p>
                        )}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-slate-800">{item.assignmentTitle}</td>
                      <td className="py-3.5 px-4 text-slate-500">
                        {item.submittedAt
                          ? new Date(item.submittedAt).toLocaleDateString("id-ID", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : "-"}
                      </td>
                      <td className="py-3.5 px-4">
                        {item.fileUrl ? (
                          <a
                            href={item.fileUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-800 underline font-semibold text-xs"
                          >
                            <ExternalLink className="w-3 h-3" /> Berkas Jawaban
                          </a>
                        ) : (
                          <span className="text-slate-400 italic">Belum Mengumpulkan</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        {item.grade !== null ? (
                          <span className="font-black text-lg text-blue-700 bg-blue-50 px-3 py-1 rounded-lg border border-blue-200">
                            {item.grade}
                          </span>
                        ) : item.submittedAt ? (
                          <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-1 rounded border border-amber-200">
                            Menunggu Penilaian
                          </span>
                        ) : (
                          <span className="text-slate-400 text-xs">-</span>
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

      {/* 5. Signatures Block (E-Rapor Penandatangan) */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs">
        <div className="grid grid-cols-2 text-center text-xs text-slate-700">
          <div>
            <p className="text-slate-400">Mengetahui,</p>
            <p className="font-bold text-slate-900 mt-1">{principal.title}</p>
            <div className="h-16"></div>
            <p className="font-bold text-slate-900 underline">{principal.name}</p>
            <p className="text-[11px] text-slate-500">NIP. {principal.nip}</p>
          </div>
          <div>
            <p className="text-slate-400">Jakarta, {currentDate}</p>
            <p className="font-bold text-slate-900 mt-1">
              {currentHomeroom.title}
            </p>
            <div className="h-16"></div>
            <p className="font-bold text-slate-900 underline">{currentHomeroom.name}</p>
            <p className="text-[11px] text-slate-500">NIP. {currentHomeroom.nip}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
