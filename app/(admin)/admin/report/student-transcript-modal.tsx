"use client";

import { useState } from "react";
import { X, Printer, Building2, BadgeCheck, ShieldAlert, Award, Calendar, User, FileText, Archive, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StudentGradeRecord, GradeSettings, AssignmentItemBreakdown } from "./types";
import { getPrincipal, getHomeroomTeacher } from "@/config/school-config";

interface StudentTranscriptModalProps {
  isOpen: boolean;
  onClose: () => void;
  student: StudentGradeRecord | null;
  settings: GradeSettings;
}

export function StudentTranscriptModal({
  isOpen,
  onClose,
  student,
  settings,
}: StudentTranscriptModalProps) {
  const [selectedPeriod, setSelectedPeriod] = useState<string>("live");

  if (!isOpen || !student) return null;

  const handlePrint = () => {
    window.print();
  };

  const currentDate = new Date().toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const principal = getPrincipal();

  // Handle archives selection
  const archives = student.archives || [];
  const isArchiveSelected = selectedPeriod !== "live";
  const selectedArchive = archives.find((a) => a.id === selectedPeriod) || null;

  // Resolving display data based on live vs archive
  const displayClass = isArchiveSelected && selectedArchive ? selectedArchive.class_name : student.classMajor;
  const displayAcademicYear = isArchiveSelected && selectedArchive ? selectedArchive.academic_year : "2024/2025";
  const displaySemester = isArchiveSelected && selectedArchive ? selectedArchive.semester : "Semester Ganjil";
  const displayHomeroom = isArchiveSelected && selectedArchive
    ? {
        name: selectedArchive.homeroom_name,
        nip: selectedArchive.homeroom_nip || "-",
        title: `Wali Kelas ${selectedArchive.class_name}`,
      }
    : getHomeroomTeacher(student.classMajor);

  const displayAttendance = isArchiveSelected && selectedArchive
    ? selectedArchive.attendance_summary
    : student.attendance;

  const displayAssignments = (isArchiveSelected && selectedArchive
    ? selectedArchive.assignments_detail
    : student.assignments.breakdown) as AssignmentItemBreakdown[];

  const displayFinalGrade = isArchiveSelected && selectedArchive ? selectedArchive.final_grade : student.finalGrade;
  const displayGradeLetter = isArchiveSelected && selectedArchive ? selectedArchive.grade_letter : student.gradeLetter;
  const displayGradeDesc = isArchiveSelected && selectedArchive
    ? (selectedArchive.grade_description || "Baik")
    : student.gradeDescription;
  const displayWarningStatus = isArchiveSelected && selectedArchive
    ? selectedArchive.warning_status
    : student.warningStatus;

  const isWarning = displayWarningStatus === "RAWAN TIDAK LULUS" ||
    Boolean(isArchiveSelected && selectedArchive?.warning_reasons && selectedArchive.warning_reasons.length > 0) ||
    (!isArchiveSelected && student.isWarning);

  const displayWarningReasons = isArchiveSelected && selectedArchive
    ? (selectedArchive.warning_reasons || [])
    : student.warningReasons;

  // Calculate task counts and average
  const totalTasks = displayAssignments.length;
  const completedTasks = displayAssignments.filter((a) => a.grade !== null).length;
  const sumTaskGrades = displayAssignments.reduce((acc, curr) => acc + (curr.grade || 0), 0);
  const taskAverage = completedTasks > 0 ? Math.round((sumTaskGrades / completedTasks) * 10) / 10 : 0;
  const taskPoints = Math.round((taskAverage * (settings.assignment_weight / 100)) * 10) / 10;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl my-8 overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
        {/* Navigation Action Bar (Hidden on Print) */}
        <div className="bg-slate-900 px-6 py-3.5 text-white flex items-center justify-between shrink-0 print:hidden">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-blue-400" />
            <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
              Preview E-Rapor Akademik Siswa
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              onClick={handlePrint}
              className="h-8 px-3.5 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white cursor-pointer shadow-xs"
            >
              <Printer className="w-3.5 h-3.5 mr-1.5" /> Print / Simpan PDF
            </Button>
            <button
              onClick={onClose}
              className="p-1 rounded-lg text-white/70 hover:text-white hover:bg-white/10 cursor-pointer transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Period Selector (Archive vs Live) (Hidden on Print) */}
        <div className="bg-slate-100 px-6 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0 print:hidden">
          <div className="flex items-center gap-2.5">
            <span className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
              <Archive className="w-3.5 h-3.5 text-blue-600" /> Pilih Periode Rapor:
            </span>
            <select
              value={selectedPeriod}
              onChange={(e) => setSelectedPeriod(e.target.value)}
              className="h-8.5 px-3 text-xs font-bold rounded-xl border border-slate-300 bg-white text-slate-900 shadow-2xs focus:ring-2 focus:ring-blue-500 cursor-pointer"
            >
              <option value="live">
                🟢 Kelas Aktif Saat Ini ({student.classMajor}) • Kalkulasi Berjalan
              </option>
              {archives.map((arc) => (
                <option key={arc.id} value={arc.id}>
                  📁 T.A {arc.academic_year} - {arc.semester} (Kelas {arc.class_name}) • Terkunci
                </option>
              ))}
            </select>
          </div>

          {isArchiveSelected ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
              <Lock className="w-3 h-3 text-amber-800" /> Salinan Arsip Resmi (Terkunci)
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
              <BadgeCheck className="w-3 h-3 text-blue-600" /> Data Live Realtime
            </span>
          )}
        </div>

        {/* Printable Transcript Body */}
        <div className="p-8 md:p-10 overflow-y-auto space-y-6 text-slate-800 font-sans print:p-0 print:m-0 print:overflow-visible" id="printable-transcript">
          {/* Banner Informasi Arsip jika dipilih */}
          {isArchiveSelected && selectedArchive && (
            <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-900 flex items-center justify-between print:border print:border-amber-300">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-amber-700 shrink-0" />
                <span>
                  <b>Arsip Rapor Historis:</b> Kelas <b>{selectedArchive.class_name}</b> • Wali Kelas: <b>{selectedArchive.homeroom_name}</b>
                </span>
              </div>
              <span className="text-[11px] text-amber-700">
                Diarsipkan pada: {new Date(selectedArchive.archived_at).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}
              </span>
            </div>
          )}

          {/* 1. Official School Kop Surat */}
          <div className="border-b-2 border-slate-900 pb-4 text-center relative">
            <div className="flex items-center justify-center gap-4">
              <div className="w-14 h-14 rounded-xl bg-blue-900 text-white flex items-center justify-center shrink-0 print:border print:border-black">
                <Building2 className="w-8 h-8 text-blue-300" />
              </div>
              <div className="text-center">
                <p className="text-[11px] font-bold tracking-widest text-slate-600 uppercase">
                  Pemerintah Provinsi Daerah Khusus Jakarta • Dinas Pendidikan
                </p>
                <h2 className="text-xl md:text-2xl font-black text-slate-900 tracking-tight uppercase">
                  SMA PRESTASI BANGSA JAKARTA
                </h2>
                <p className="text-xs text-slate-500 font-medium">
                  Jl. Pendidikan No. 45, Jakarta Selatan • Telp: (021) 7890123 • info@smaprestasibangsa.sch.id
                </p>
              </div>
            </div>
          </div>

          {/* 2. Document Title */}
          <div className="text-center space-y-1">
            <h3 className="text-base md:text-lg font-black text-slate-900 uppercase tracking-wide">
              Laporan Hasil Belajar & Transkrip Akademik Siswa
            </h3>
            <p className="text-xs text-slate-500 font-semibold">
              Tahun Ajaran {displayAcademicYear} • {displaySemester} • Kurikulum Merdeka
            </p>
          </div>

          {/* 3. Student Biodata Grid */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase">NAMA SISWA</p>
              <p className="font-bold text-slate-900 mt-0.5">{student.name}</p>
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase">NIS</p>
              <p className="font-mono font-bold text-blue-800 mt-0.5">{student.nis}</p>
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase">KELAS / JURUSAN</p>
              <p className="font-bold text-slate-900 mt-0.5">{displayClass}</p>
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase">STATUS SISWA</p>
              <p className="font-bold text-emerald-700 mt-0.5">{student.status}</p>
            </div>
          </div>

          {/* 4. Attendance Detail Table */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-blue-600" /> A. Rekapitulasi Kehadiran Siswa
            </h4>
            <div className="border border-slate-200 rounded-lg overflow-hidden text-xs">
              <table className="w-full text-center">
                <thead className="bg-slate-100 font-bold text-slate-700 border-b border-slate-200">
                  <tr>
                    <th className="py-2 px-3">Total Pertemuan</th>
                    <th className="py-2 px-3 text-emerald-700">Hadir (H)</th>
                    <th className="py-2 px-3 text-blue-700">Izin (I)</th>
                    <th className="py-2 px-3 text-amber-700">Sakit (S)</th>
                    <th className="py-2 px-3 text-rose-700">Alfa (A)</th>
                    <th className="py-2 px-3 bg-blue-50 text-blue-900 font-black">Persentase</th>
                    <th className="py-2 px-3 bg-blue-100 text-blue-950 font-black">Poin Kontribusi ({settings.attendance_weight}%)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-semibold text-slate-800">
                  <tr>
                    <td className="py-2.5 px-3">{displayAttendance.totalMeetings} Kali</td>
                    <td className="py-2.5 px-3 text-emerald-600">{displayAttendance.hadirCount}</td>
                    <td className="py-2.5 px-3 text-blue-600">{displayAttendance.izinCount}</td>
                    <td className="py-2.5 px-3 text-amber-600">{displayAttendance.sakitCount}</td>
                    <td className="py-2.5 px-3 text-rose-600">{displayAttendance.alfaCount}</td>
                    <td className="py-2.5 px-3 bg-blue-50/50 font-bold text-blue-800">{displayAttendance.score}%</td>
                    <td className="py-2.5 px-3 bg-blue-100/50 font-black text-blue-900">{displayAttendance.points}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* 5. Assignment Submissions Detail Table */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-indigo-600" /> B. Evaluasi & Pengumpulan Tugas
            </h4>
            <div className="border border-slate-200 rounded-lg overflow-hidden text-xs">
              <table className="w-full text-left">
                <thead className="bg-slate-100 font-bold text-slate-700 border-b border-slate-200">
                  <tr>
                    <th className="py-2 px-3 text-center w-10">No</th>
                    <th className="py-2 px-3">Nama Tugas / Aktivitas</th>
                    <th className="py-2 px-3">Mata Pelajaran & Pengajar</th>
                    <th className="py-2 px-3 text-center">Status</th>
                    <th className="py-2 px-3 text-center">Nilai Tugas</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  {displayAssignments.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-3 text-center text-slate-400">
                        Belum ada tugas tercatat untuk periode ini
                      </td>
                    </tr>
                  ) : (
                    displayAssignments.map((item, idx) => (
                      <tr key={item.assignmentId || idx} className="hover:bg-slate-50/50">
                        <td className="py-2 px-3 text-center font-bold text-slate-500">{idx + 1}</td>
                        <td className="py-2 px-3 font-semibold text-slate-900">{item.title}</td>
                        <td className="py-2 px-3">
                          <p className="font-semibold text-slate-800">{item.subject || "Umum"}</p>
                          {item.teacherName && (
                            <p className="text-[10px] text-slate-500 font-medium">Guru: {item.teacherName}</p>
                          )}
                        </td>
                        <td className="py-2 px-3 text-center">
                          {item.grade !== null ? (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              Selesai
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                              Belum Dikumpulkan
                            </span>
                          )}
                        </td>
                        <td className="py-2 px-3 text-center font-mono font-bold text-slate-900">
                          {item.grade !== null ? item.grade : "-"}
                        </td>
                      </tr>
                    ))
                  )}
                  {/* Summary row for assignments */}
                  <tr className="bg-slate-50 font-bold text-slate-900 border-t border-slate-200">
                    <td colSpan={3} className="py-2 px-3 text-right">
                      Rata-rata Tugas ({completedTasks}/{totalTasks} Selesai):
                    </td>
                    <td className="py-2 px-3 text-center font-mono font-black text-indigo-700">
                      {taskAverage}
                    </td>
                    <td className="py-2 px-3 text-center bg-indigo-50 font-black text-indigo-950">
                      Poin ({settings.assignment_weight}%): {taskPoints}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* 6. Final Calculation Summary & Predicate Card */}
          <div className="bg-gradient-to-r from-blue-900 to-indigo-950 p-5 rounded-2xl text-white shadow-md flex flex-col sm:flex-row items-center justify-between gap-4 print:bg-none print:text-black print:border print:border-black">
            <div className="space-y-1 text-center sm:text-left">
              <p className="text-xs font-bold text-blue-200 uppercase tracking-widest">
                Rekapitulasi Nilai Akhir & E-Rapor
              </p>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-black">{displayFinalGrade}</span>
                <span className="text-xs text-blue-200">
                  = ({displayAttendance.points} Kehadiran + {taskPoints} Tugas)
                </span>
              </div>
              <p className="text-xs text-blue-200/90 mt-1">
                KKM Minimum: <span className="font-bold text-white">{settings.min_passing_grade}</span> • 
                Batas Kehadiran: <span className="font-bold text-white">{settings.min_attendance_pct}%</span>
              </p>
            </div>

            <div className="flex items-center gap-3">
              {/* Grade Letter Badge */}
              <div className="w-16 h-16 rounded-2xl bg-white/10 border border-white/20 flex flex-col items-center justify-center backdrop-blur-md">
                <span className="text-2xl font-black">{displayGradeLetter}</span>
                <span className="text-[10px] font-bold text-blue-200">{displayGradeDesc}</span>
              </div>

              {/* Graduation / Early Warning Status */}
              <div className="text-center sm:text-right">
                <span
                  className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold border ${
                    !isWarning
                      ? "bg-emerald-500/20 text-emerald-200 border-emerald-400/40"
                      : "bg-rose-500/20 text-rose-200 border-rose-400/40"
                  }`}
                >
                  {!isWarning ? (
                    <BadgeCheck className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <ShieldAlert className="w-4 h-4 text-rose-400" />
                  )}
                  {displayWarningStatus}
                </span>
                {isWarning && displayWarningReasons.length > 0 && (
                  <p className="text-[11px] text-rose-300 mt-1 max-w-[220px]">
                    {displayWarningReasons.join("; ")}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* 7. Signatures Block */}
          <div className="pt-6 grid grid-cols-2 text-center text-xs text-slate-700">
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
                {displayHomeroom.title}
              </p>
              <div className="h-16"></div>
              <p className="font-bold text-slate-900 underline">{displayHomeroom.name}</p>
              <p className="text-[11px] text-slate-500">NIP. {displayHomeroom.nip}</p>
            </div>
          </div>
        </div>

        {/* Modal Footer (Hidden on Print) */}
        <div className="bg-slate-50 px-6 py-3.5 border-t border-slate-200 flex items-center justify-between shrink-0 print:hidden">
          <p className="text-xs text-slate-400">
            {isArchiveSelected
              ? "Dokumen Arsip Resmi EduRafli • Data historis terkunci"
              : "Dokumen resmi EduRafli • Terverifikasi otomatis dari basis data akademik"}
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={onClose}
            className="h-8 px-4 text-xs font-semibold text-slate-600"
          >
            Tutup
          </Button>
        </div>
      </div>
    </div>
  );
}
