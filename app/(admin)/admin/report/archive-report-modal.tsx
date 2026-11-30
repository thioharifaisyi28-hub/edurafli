"use client";

import { useState } from "react";
import { Lock, Archive, Calendar, CheckCircle2, AlertCircle, Loader2, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import Swal from "sweetalert2";

interface ArchiveReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedClassName?: string | null;
  totalStudents: number;
  onArchiveSuccess: () => void;
}

export function ArchiveReportModal({
  isOpen,
  onClose,
  selectedClassName,
  totalStudents,
  onArchiveSuccess,
}: ArchiveReportModalProps) {
  const [academicYear, setAcademicYear] = useState("2024/2025");
  const [semester, setSemester] = useState("Ganjil");
  const [isLoading, setIsLoading] = useState(false);

  if (!isOpen) return null;

  const handleArchive = async () => {
    const confirm = await Swal.fire({
      title: "Kunci & Bekukan Rapor?",
      html: `
        <div style="text-align: left; font-size: 13px; line-height: 1.5; color: #475569;">
          <p>Anda akan mengarsipkan nilai untuk: <b>${selectedClassName ? `Kelas ${selectedClassName}` : "Seluruh Kelas Aktif"}</b> (${totalStudents} siswa).</p>
          <p style="margin-top: 8px;"><b>Tahun Ajaran:</b> ${academicYear} • <b>Semester:</b> ${semester}</p>
          <div style="margin-top: 10px; padding: 10px; background-color: #f8fafc; border-radius: 8px; border-left: 4px solid #3b82f6;">
            Seluruh rincian tugas, nama guru pengajar, kehadiran, dan wali kelas saat ini akan dibekukan sebagai arsip historis permanen.
          </div>
        </div>
      `,
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Ya, Kunci & Arsipkan",
      cancelButtonText: "Batal",
      confirmButtonColor: "#2563eb",
      cancelButtonColor: "#94a3b8",
    });

    if (!confirm.isConfirmed) return;

    setIsLoading(true);
    toast.info("Sedang memproses pembekuan dan pengarsipan rapor...");

    try {
      const res = await fetch("/api/admin/grades/archive", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          academic_year: academicYear,
          semester,
          class_name: selectedClassName || "Semua",
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Gagal mengarsipkan rapor");
      }

      await Swal.fire({
        title: "Arsip Berhasil Dibekukan!",
        text: data.message,
        icon: "success",
        confirmButtonColor: "#10b981",
      });

      onArchiveSuccess();
      onClose();
    } catch (err: any) {
      console.error("Archive error:", err);
      toast.error(err.message || "Terjadi kesalahan saat mengarsipkan rapor");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 px-6 py-5 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center text-blue-300 border border-white/15">
              <Archive className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold tracking-tight">Kunci & Arsipkan Rapor Semester</h3>
              <p className="text-xs text-blue-200/80">Snapshot permanen sebelum siswa naik kelas / semester baru</p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isLoading}
            className="p-1 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4 text-slate-800">
          <div className="p-3.5 rounded-xl bg-blue-50/80 border border-blue-100 flex items-start gap-3">
            <Lock className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
            <div className="text-xs text-blue-900 leading-relaxed">
              <p className="font-bold">Perlindungan Riwayat Lintas Kelas:</p>
              <p className="mt-0.5 text-blue-700">
                Fitur ini membekukan snapshot nilai tugas, nama guru pengajar, kehadiran, dan wali kelas untuk{" "}
                <b className="text-blue-900">{selectedClassName ? `Kelas ${selectedClassName}` : "Seluruh Kelas Aktif"}</b> ({totalStudents} siswa).
                Saat siswa naik kelas nanti, arsip ini tetap aman dan bisa dibuka kembali.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">
                Tahun Ajaran
              </label>
              <select
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                disabled={isLoading}
                className="w-full h-10 px-3 text-xs font-semibold rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-2xs"
              >
                <option value="2024/2025">2024/2025</option>
                <option value="2025/2026">2025/2026</option>
                <option value="2026/2027">2026/2027</option>
                <option value="2027/2028">2027/2028</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">
                Semester
              </label>
              <select
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                disabled={isLoading}
                className="w-full h-10 px-3 text-xs font-semibold rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-2xs"
              >
                <option value="Ganjil">Semester Ganjil</option>
                <option value="Genap">Semester Genap</option>
              </select>
            </div>
          </div>

          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80 text-xs text-slate-600">
            <p className="font-semibold text-slate-800">Cakupan Data yang Diarsipkan:</p>
            <ul className="mt-1.5 space-y-1 text-slate-500 list-disc list-inside">
              <li>Nama Wali Kelas penandatangan saat ini</li>
              <li>Daftar tugas, nilai, mata pelajaran, & nama guru pengajar</li>
              <li>Rekapitulasi total pertemuan, hadir, izin, sakit, alfa, & poin kehadiran</li>
              <li>Nilai akhir, predikat huruf, dan status kelulusan (Aman / Rawan)</li>
            </ul>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-slate-50 px-6 py-4 border-t border-slate-100 flex items-center justify-between">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            disabled={isLoading}
            className="h-9 px-4 text-xs font-bold text-slate-600"
          >
            Batal
          </Button>

          <Button
            type="button"
            size="sm"
            onClick={handleArchive}
            disabled={isLoading}
            className="h-9 px-4 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-xs flex items-center gap-2 cursor-pointer"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" /> Mengarsipkan...
              </>
            ) : (
              <>
                <Lock className="w-3.5 h-3.5" /> Kunci & Arsipkan Rapor
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
