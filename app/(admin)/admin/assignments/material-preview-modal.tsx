"use client";

import { useState, useEffect } from "react";
import {
  X, FileText, Presentation, Download, CheckCircle2,
  Clock, AlertCircle, ExternalLink, UserCheck, Eye, Sparkles, RefreshCw
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { LearningMaterialItem, StudentProgressItem } from "./materials-types";
import { toast } from "sonner";

interface MaterialPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  material: LearningMaterialItem | null;
  onProgressUpdated: () => void;
}

export function MaterialPreviewModal({
  isOpen,
  onClose,
  material,
  onProgressUpdated,
}: MaterialPreviewModalProps) {
  const [students, setStudents] = useState<StudentProgressItem[]>([]);
  const [isLoadingProgress, setIsLoadingProgress] = useState(false);
  const [updatingStudentId, setUpdatingStudentId] = useState<string | null>(null);

  // Fetch progress data from backend
  const fetchProgress = async (matId: string) => {
    setIsLoadingProgress(true);
    try {
      const res = await fetch(`/api/admin/materials/${matId}/progress`);
      const data = await res.json();
      if (data.success) {
        setStudents(data.students);
      }
    } catch (err) {
      console.error("Error loading progress:", err);
    } finally {
      setIsLoadingProgress(false);
    }
  };

  useEffect(() => {
    if (isOpen && material) {
      fetchProgress(material.id);
    }
  }, [isOpen, material]);

  if (!isOpen || !material) return null;

  // Extract YouTube embed link
  const getYoutubeEmbedUrl = (url: string | null) => {
    if (!url) return null;
    const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/);
    return match && match[1] ? `https://www.youtube.com/embed/${match[1]}?autoplay=0&rel=0` : null;
  };

  const youtubeEmbedUrl = getYoutubeEmbedUrl(material.youtube_url);

  // Toggle or Update Student Progress
  const handleToggleStatus = async (studentId: string, currentStatus: string) => {
    const newStatus = currentStatus === "SUDAH_DIBACA" || currentStatus === "SUDAH_DIUNDUH"
      ? "BELUM_DIAKSES"
      : "SUDAH_DIBACA";

    setUpdatingStudentId(studentId);
    try {
      const res = await fetch(`/api/admin/materials/${material.id}/progress`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          student_id: studentId,
          status: newStatus,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Gagal mengubah status baca");
      }

      toast.success(newStatus === "SUDAH_DIBACA" ? "Siswa ditandai Sudah Membaca" : "Status baca siswa di-reset");
      await fetchProgress(material.id);
      onProgressUpdated();
    } catch (err: any) {
      toast.error(err?.message || "Terjadi kesalahan");
    } finally {
      setUpdatingStudentId(null);
    }
  };

  const readCount = students.filter((s) => s.status === "SUDAH_DIBACA" || s.status === "SUDAH_DIUNDUH").length;
  const progressPct = students.length > 0 ? Math.round((readCount / students.length) * 100) : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl my-6 overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 px-6 py-4 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/10 rounded-xl backdrop-blur-md">
              <Eye className="w-5 h-5 text-blue-200" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-500/30 text-blue-200 border border-blue-400/30">
                  {material.meeting_number}
                </span>
                <span className="text-xs text-blue-200 font-semibold">• {material.subject_name}</span>
              </div>
              <h3 className="text-base sm:text-lg font-bold tracking-tight text-white line-clamp-1">
                {material.title}
              </h3>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10 cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-6 overflow-y-auto space-y-6 text-xs font-sans">
          {/* ==================================================== */}
          {/* BAGIAN 1: PREVIEW MATERI LANGSUNG DI BROWSER */}
          {/* ==================================================== */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-blue-600" /> 1. Preview Konten E-Modul Pembelajaran
              </h4>
              <span className="text-[11px] font-bold text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-full">
                Kelas Sasaran: {material.target_class}
              </span>
            </div>

            {/* Video Player Embed (Jika YouTube) */}
            {material.material_type === "VIDEO_YOUTUBE" && youtubeEmbedUrl ? (
              <div className="rounded-xl overflow-hidden border border-slate-200 shadow-xs bg-black aspect-video max-h-[360px] w-full">
                <iframe
                  src={youtubeEmbedUrl}
                  title={material.title}
                  className="w-full h-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            ) : (
              /* Dokumen PDF / PPT Preview Card */
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-xl bg-white border border-slate-200 flex items-center justify-center shrink-0 shadow-2xs">
                    {material.material_type === "PDF" ? (
                      <FileText className="w-6 h-6 text-rose-600" />
                    ) : (
                      <Presentation className="w-6 h-6 text-amber-600" />
                    )}
                  </div>
                  <div>
                    <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-white text-slate-700 border border-slate-200 uppercase mb-1">
                      {material.material_type === "PDF" ? "Dokumen PDF Siap Baca" : "Slide Presentasi PPT"}
                    </span>
                    <p className="font-bold text-slate-900 text-sm">{material.title}</p>
                    <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                      File: {material.file_url || "/uploads/modul_materi.pdf"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    size="sm"
                    asChild
                    className="h-8.5 px-3.5 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white cursor-pointer shadow-2xs"
                  >
                    <a href={material.file_url || "#"} target="_blank" rel="noopener noreferrer">
                      <Download className="w-3.5 h-3.5 mr-1.5" /> Unduh Dokumen
                    </a>
                  </Button>
                </div>
              </div>
            )}

            {/* Ringkasan Silabus & Catatan Belajar */}
            <div className="p-3.5 rounded-xl border border-slate-200/80 bg-white space-y-1">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                SILABUS & RINGKASAN MATERI
              </p>
              <p className="text-xs text-slate-700 leading-relaxed">
                {material.description}
              </p>
            </div>

            {/* Terhubung ke Tugas */}
            {material.assignment && (
              <div className="flex items-center justify-between p-3 rounded-lg bg-indigo-50/70 border border-indigo-100 text-xs text-indigo-900">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-indigo-600 shrink-0" />
                  <span>
                    Materi ini merupakan bahan prasyarat untuk mengerjakan tugas:{" "}
                    <strong className="underline">{material.assignment.title}</strong>
                  </span>
                </div>
                <span className="text-[11px] font-bold text-indigo-700 bg-white px-2 py-0.5 rounded border border-indigo-200 shrink-0">
                  Tenggat: {material.assignment.deadline ? new Date(material.assignment.deadline).toLocaleDateString("id-ID", { day: "numeric", month: "short" }) : "-"}
                </span>
              </div>
            )}
          </div>

          {/* ==================================================== */}
          {/* BAGIAN 2: PROGRESS TRACKING SISWA KELAS TUJUAN */}
          {/* ==================================================== */}
          <div className="space-y-3 pt-3 border-t border-slate-200">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4 text-emerald-600" /> 2. Progress Tracking Siswa ({material.target_class})
                </h4>
                <p className="text-[11px] text-slate-500">
                  Monitoring siswa yang sudah membuka materi dan kesiapan mengerjakan tugas.
                </p>
              </div>

              {/* Progress Bar Badge */}
              <div className="flex items-center gap-2 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200">
                <span className="text-[11px] font-bold text-slate-700">
                  Progres Kelas: {readCount}/{students.length} Siswa ({progressPct}%)
                </span>
                <div className="w-20 bg-slate-200 rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-emerald-500 h-full rounded-full transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Table of Students in Target Class */}
            <div className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-2xs">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                  <tr>
                    <th className="py-2.5 px-3 w-10 text-center">No</th>
                    <th className="py-2.5 px-3">Nama Siswa & NIS</th>
                    <th className="py-2.5 px-3 text-center">Status Akses Modul</th>
                    <th className="py-2.5 px-3 text-center">Waktu Akses</th>
                    <th className="py-2.5 px-3 text-center">Kesiapan Tugas</th>
                    <th className="py-2.5 px-3 text-center w-36">Aksi Cepat</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  {students.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-slate-400">
                        {isLoadingProgress ? "Memuat data progres siswa..." : "Belum ada siswa terdaftar pada kelas ini."}
                      </td>
                    </tr>
                  ) : (
                    students.map((st, idx) => {
                      const isRead = st.status === "SUDAH_DIBACA" || st.status === "SUDAH_DIUNDUH";

                      return (
                        <tr key={st.id} className="hover:bg-slate-50/60 transition-colors">
                          <td className="py-2.5 px-3 text-center text-slate-400 font-bold">{idx + 1}</td>

                          <td className="py-2.5 px-3">
                            <div className="flex items-center gap-2">
                              <div className="w-7 h-7 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center font-bold text-[10px] border border-slate-200 shrink-0">
                                {st.name.substring(0, 2).toUpperCase()}
                              </div>
                              <div>
                                <p className="font-bold text-slate-900 leading-tight">{st.name}</p>
                                <p className="text-[10px] text-slate-400 font-mono">NIS: {st.nis}</p>
                              </div>
                            </div>
                          </td>

                          {/* Status Akses */}
                          <td className="py-2.5 px-3 text-center">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                                isRead
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                  : "bg-slate-100 text-slate-500 border-slate-200"
                              }`}
                            >
                              {isRead ? (
                                <>
                                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                  {st.status === "SUDAH_DIUNDUH" ? "Sudah Diunduh" : "Sudah Membaca"}
                                </>
                              ) : (
                                "• Belum Membuka"
                              )}
                            </span>
                          </td>

                          {/* Waktu Akses */}
                          <td className="py-2.5 px-3 text-center text-slate-500 text-[11px]">
                            {st.accessed_at ? (
                              <span className="flex items-center justify-center gap-1">
                                <Clock className="w-3 h-3 text-slate-400" />
                                {new Date(st.accessed_at).toLocaleTimeString("id-ID", {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}{" "}
                                WIB
                              </span>
                            ) : (
                              "-"
                            )}
                          </td>

                          {/* Kesiapan Tugas */}
                          <td className="py-2.5 px-3 text-center">
                            {st.assignmentSubmitted ? (
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                                Tugas Dikumpulkan {st.assignmentGrade !== null ? `(${st.assignmentGrade})` : ""}
                              </span>
                            ) : isRead ? (
                              <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                                Sedang Mengerjakan
                              </span>
                            ) : (
                              <span className="text-[10px] text-slate-400">Belum Mulai</span>
                            )}
                          </td>

                          {/* Aksi Cepat Simulasi */}
                          <td className="py-2.5 px-3 text-center">
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={updatingStudentId === st.id}
                              onClick={() => handleToggleStatus(st.id, st.status)}
                              className={`h-7 px-2.5 text-[10px] font-bold cursor-pointer transition-all ${
                                isRead
                                  ? "text-slate-600 border-slate-200 hover:bg-slate-100"
                                  : "text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border-emerald-200"
                              }`}
                              title={isRead ? "Klik untuk reset status" : "Klik untuk tandai sudah membaca"}
                            >
                              {updatingStudentId === st.id ? (
                                "Menyimpan..."
                              ) : isRead ? (
                                "Reset Status"
                              ) : (
                                "✓ Tandai Sudah Baca"
                              )}
                            </Button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-slate-50 px-6 py-3 border-t border-slate-200 flex items-center justify-between shrink-0">
          <p className="text-[11px] text-slate-400">
            Sistem Progress Tracking EduRafli • Sinkronisasi basis data real-time
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={onClose}
            className="h-8 px-4 text-xs font-semibold text-slate-600"
          >
            Tutup Preview
          </Button>
        </div>
      </div>
    </div>
  );
}
