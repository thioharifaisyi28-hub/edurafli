"use client";

import { useState } from "react";
import Link from "next/link";
import {
  X, FileText, Presentation, ExternalLink, Users, Sparkles,
  Eye, CheckCircle2, Clock, AlertCircle, RefreshCw, MessageSquare,
  Award, Send, BookOpen
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { UnifiedLearningItem } from "./unified-types";
import { YoutubeIcon } from "./youtube-icon";
import { DiscussionBoard } from "@/components/discussion-board";
import { toast } from "sonner";

interface UnifiedWorkspaceModalProps {
  isOpen: boolean;
  onClose: () => void;
  item: UnifiedLearningItem | null;
  onDataChanged: () => void;
  currentUserId?: string;
}

export function UnifiedWorkspaceModal({
  isOpen,
  onClose,
  item,
  onDataChanged,
  currentUserId = "admin",
}: UnifiedWorkspaceModalProps) {
  const [activeTab, setActiveTab] = useState<"material" | "submissions" | "discussion">("material");
  const [gradingScores, setGradingScores] = useState<Record<string, string>>({});
  const [gradingFeedbacks, setGradingFeedbacks] = useState<Record<string, string>>({});
  const [isSavingGrade, setIsSavingGrade] = useState<string | null>(null);
  const [isTogglingRead, setIsTogglingRead] = useState<string | null>(null);

  if (!isOpen || !item) return null;

  // Extract YouTube embed URL if applicable
  const getEmbedUrl = (url: string | null) => {
    if (!url) return null;
    const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/);
    return match ? `https://www.youtube.com/embed/${match[1]}?rel=0` : null;
  };

  const youtubeEmbedUrl = getEmbedUrl(item.youtubeUrl);
  const deadlineDate = new Date(item.deadline);

  // Handle grade submission
  const handleSaveGrade = async (submissionId: string, studentId: string, studentName: string) => {
    const rawVal = gradingScores[submissionId];
    if (rawVal === undefined || rawVal === "") {
      toast.error("Masukkan nilai 0 - 100 terlebih dahulu");
      return;
    }

    const num = parseInt(rawVal, 10);
    if (isNaN(num) || num < 0 || num > 100) {
      toast.error("Nilai harus berupa angka 0 sampai 100");
      return;
    }

    setIsSavingGrade(submissionId);
    try {
      const res = await fetch(`/api/admin/unified-assignments/${item.id}/grade`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          submissionId,
          grade: num,
          studentId,
          assignmentTitle: item.title,
          feedback: gradingFeedbacks[submissionId]?.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Gagal menyimpan nilai");
      }

      toast.success(`Nilai untuk ${studentName} berhasil disimpan: ${num}`);
      onDataChanged();
    } catch (err: any) {
      toast.error(err?.message || "Terjadi kesalahan saat menyimpan nilai");
    } finally {
      setIsSavingGrade(null);
    }
  };

  // Handle toggling student read status
  const handleToggleReadStatus = async (studentId: string, currentStatus: string, studentName: string) => {
    const nextStatus = currentStatus === "SUDAH_DIBACA" || currentStatus === "SUDAH_DIUNDUH" ? "BELUM_DIAKSES" : "SUDAH_DIBACA";
    setIsTogglingRead(studentId);

    try {
      const res = await fetch(`/api/admin/unified-assignments/${item.id}/toggle-read`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId,
          status: nextStatus,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Gagal mengubah status baca");
      }

      toast.success(`Status baca ${studentName} diperbarui: ${nextStatus === "SUDAH_DIBACA" ? "Sudah Membaca" : "Belum Membuka"}`);
      onDataChanged();
    } catch (err: any) {
      toast.error(err?.message || "Terjadi kesalahan saat mengubah status baca");
    } finally {
      setIsTogglingRead(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Top Header */}
        <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 px-6 py-4.5 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shrink-0">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-500/30 text-blue-200 border border-blue-400/30">
                {item.meetingNumber}
              </span>
              <span className="text-xs text-blue-200 font-bold uppercase tracking-wider">
                • {item.subject}
              </span>
              <span className="text-xs text-slate-300">
                • Kelas: <strong>{item.targetClass}</strong>
              </span>
              {item.teacherName && (
                <span className="text-xs text-blue-200 bg-white/10 px-2 py-0.5 rounded-md border border-white/20">
                  👨‍🏫 Guru: <strong>{item.teacherName}</strong>
                </span>
              )}
            </div>
            <h3 className="text-lg sm:text-xl font-bold tracking-tight text-white line-clamp-1">
              {item.title}
            </h3>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            <Button
              asChild
              size="sm"
              variant="outline"
              className="h-8.5 px-3 text-xs font-semibold bg-white/10 hover:bg-white/20 text-white border-white/20 cursor-pointer shadow-sm"
            >
              <Link href={`/admin/assignments/${item.id}`} target="_blank">
                <ExternalLink className="w-3.5 h-3.5 mr-1.5" /> Buka Halaman Penuh
              </Link>
            </Button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10 cursor-pointer transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Workspace Tab Switcher */}
        <div className="flex items-center gap-2 px-6 pt-3 bg-slate-50 border-b border-slate-200 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab("material")}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-all cursor-pointer ${
              activeTab === "material"
                ? "border-blue-600 text-blue-700 bg-white rounded-t-lg shadow-2xs"
                : "border-transparent text-slate-600 hover:text-slate-900"
            }`}
          >
            <BookOpen className="w-4 h-4 text-blue-600" />
            <span>1. Bahan Ajar & Progres Baca ({item.readingStats.readStudentsCount}/{item.readingStats.totalStudents})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("submissions")}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-all cursor-pointer ${
              activeTab === "submissions"
                ? "border-blue-600 text-blue-700 bg-white rounded-t-lg shadow-2xs"
                : "border-transparent text-slate-600 hover:text-slate-900"
            }`}
          >
            <Award className="w-4 h-4 text-indigo-600" />
            <span>2. Pengumpulan Tugas & Nilai ({item.submissionStats.submittedCount}/{item.submissionStats.totalStudents})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("discussion")}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-all cursor-pointer ${
              activeTab === "discussion"
                ? "border-blue-600 text-blue-700 bg-white rounded-t-lg shadow-2xs"
                : "border-transparent text-slate-600 hover:text-slate-900"
            }`}
          >
            <MessageSquare className="w-4 h-4 text-emerald-600" />
            <span>3. Forum Diskusi Kelas ({item.discussionRepliesCount})</span>
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div className="p-6 overflow-y-auto space-y-6 text-xs font-sans flex-1">
          {/* TAB 1: BAHAN AJAR & PROGRES BACA */}
          {activeTab === "material" && (
            <div className="space-y-6">
              {/* Media Preview Player / Document Card */}
              <div>
                <h4 className="font-bold text-slate-800 uppercase tracking-wider text-[11px] mb-2.5 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-blue-600" /> Preview Konten Pembelajaran
                </h4>

                {item.materialType === "VIDEO_YOUTUBE" && youtubeEmbedUrl ? (
                  <div className="rounded-xl overflow-hidden border border-slate-200 shadow-xs bg-black aspect-video max-h-[360px] w-full">
                    <iframe
                      src={youtubeEmbedUrl}
                      title={item.title}
                      className="w-full h-full border-0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                ) : (
                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5">
                      <div className="w-12 h-12 rounded-xl bg-white border border-slate-200 flex items-center justify-center shrink-0 shadow-2xs">
                        {item.materialType === "PDF" ? (
                          <FileText className="w-6 h-6 text-rose-600" />
                        ) : (
                          <Presentation className="w-6 h-6 text-amber-600" />
                        )}
                      </div>
                      <div>
                        <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-white text-slate-700 border border-slate-200 uppercase mb-1">
                          {item.materialType === "PDF" ? "Dokumen PDF Silabus & Materi" : "Slide Presentasi PPT"}
                        </span>
                        <p className="font-bold text-slate-900 text-sm">{item.title}</p>
                        <p className="text-[11px] text-slate-500 font-mono mt-0.5">
                          File: {item.fileUrl || "/uploads/modul_materi.pdf"}
                        </p>
                      </div>
                    </div>

                    <Button
                      size="sm"
                      asChild
                      className="h-8.5 px-3.5 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white cursor-pointer shadow-2xs"
                    >
                      <a href={item.fileUrl || "#"} target="_blank" rel="noopener noreferrer">
                        <ExternalLink className="w-3.5 h-3.5 mr-1" /> Unduh / Buka Dokumen
                      </a>
                    </Button>
                  </div>
                )}
              </div>

              {/* Ringkasan & Instruksi */}
              <div className="p-4 rounded-xl border border-blue-100 bg-blue-50/40 space-y-1">
                <span className="font-bold text-blue-900 text-[11px] uppercase tracking-wider block">
                  Ringkasan & Panduan Materi:
                </span>
                <p className="text-slate-700 leading-relaxed whitespace-pre-line text-xs">
                  {item.description}
                </p>
              </div>

              {/* Tabel Progres Baca Siswa */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-slate-800 uppercase tracking-wider text-[11px] flex items-center gap-2">
                    <Users className="w-4 h-4 text-emerald-600" /> Real-time Progres Baca Siswa Kelas {item.targetClass}
                  </h4>
                  <span className="font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200 text-xs">
                    Tercapai: {item.readingStats.readStudentsCount} dari {item.readingStats.totalStudents} Siswa ({item.readingStats.progressPercentage}%)
                  </span>
                </div>

                <div className="rounded-xl border border-slate-200 overflow-hidden shadow-2xs">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-slate-100 text-[11px] font-bold text-slate-700 border-b border-slate-200">
                      <tr>
                        <th className="py-2.5 px-3.5">NAMA SISWA</th>
                        <th className="py-2.5 px-3.5">NIS</th>
                        <th className="py-2.5 px-3.5">STATUS BACA</th>
                        <th className="py-2.5 px-3.5">WAKTU AKSES</th>
                        <th className="py-2.5 px-3.5 text-right">AKSI CEPAT</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {item.studentReadings.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-6 text-center text-slate-400">
                            Tidak ada data siswa untuk kelas ini.
                          </td>
                        </tr>
                      ) : (
                        item.studentReadings.map((sr) => {
                          const isRead = sr.status === "SUDAH_DIBACA" || sr.status === "SUDAH_DIUNDUH";

                          return (
                            <tr key={sr.studentId} className="hover:bg-slate-50 transition-colors">
                              <td className="py-2.5 px-3.5 font-bold text-slate-800">{sr.studentName}</td>
                              <td className="py-2.5 px-3.5 font-mono text-slate-500">{sr.studentNis}</td>
                              <td className="py-2.5 px-3.5">
                                {isRead ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                    <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Sudah Membaca
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
                                    • Belum Membuka
                                  </span>
                                )}
                              </td>
                              <td className="py-2.5 px-3.5 text-slate-500">
                                {sr.accessedAt
                                  ? new Date(sr.accessedAt).toLocaleString("id-ID", {
                                      day: "numeric",
                                      month: "short",
                                      hour: "2-digit",
                                      minute: "2-digit",
                                    })
                                  : "-"}
                              </td>
                              <td className="py-2.5 px-3.5 text-right">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  disabled={isTogglingRead === sr.studentId}
                                  onClick={() => handleToggleReadStatus(sr.studentId, sr.status, sr.studentName)}
                                  className="h-7 px-2.5 text-[11px] font-medium border-slate-200 hover:bg-slate-100 cursor-pointer"
                                >
                                  {isRead ? "Tandai Belum" : "Tandai Selesai"}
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
          )}

          {/* TAB 2: PENGUMPULAN TUGAS & PENILAIAN */}
          {activeTab === "submissions" && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div>
                  <h4 className="font-bold text-slate-800 text-sm">Status Pengumpulan Tugas Siswa</h4>
                  <p className="text-slate-500 text-xs">
                    Tenggat Pengumpulan:{" "}
                    <strong>
                      {deadlineDate.toLocaleString("id-ID", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </strong>
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-3 py-1 rounded-lg text-xs font-bold bg-blue-100 text-blue-800 border border-blue-200">
                    📥 {item.submissionStats.submittedCount} Siswa Mengumpulkan
                  </span>
                  <span className="px-3 py-1 rounded-lg text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                    ⭐ {item.submissionStats.gradedCount} Dinilai
                  </span>
                </div>
              </div>

              {/* Tabel Pengumpulan */}
              <div className="rounded-xl border border-slate-200 overflow-hidden shadow-2xs">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-slate-100 text-[11px] font-bold text-slate-700 border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-3.5">NAMA SISWA</th>
                      <th className="py-2.5 px-3.5">WAKTU KUMPUL</th>
                      <th className="py-2.5 px-3.5">FILE JAWABAN</th>
                      <th className="py-2.5 px-3.5 w-60">NILAI (0 - 100)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {item.submissions.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-8 text-center text-slate-400">
                          Belum ada siswa yang mengumpulkan tugas ini.
                        </td>
                      </tr>
                    ) : (
                      item.submissions.map((sub) => {
                        const isLate = new Date(sub.submittedAt) > deadlineDate;

                        return (
                          <tr key={sub.id} className="hover:bg-slate-50 transition-colors">
                            <td className="py-3 px-3.5">
                              <span className="font-bold text-slate-800 block">{sub.studentName}</span>
                              <span className="text-[10px] text-slate-400 font-mono">NIS: {sub.studentNis}</span>
                            </td>
                            <td className="py-3 px-3.5 text-slate-600">
                              <div>
                                {new Date(sub.submittedAt).toLocaleString("id-ID", {
                                  day: "numeric",
                                  month: "short",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                              </div>
                              <span
                                className={`inline-block mt-0.5 text-[9px] font-bold px-1.5 py-0.2 rounded border ${
                                  isLate
                                    ? "bg-rose-50 text-rose-700 border-rose-200"
                                    : "bg-emerald-50 text-emerald-700 border-emerald-200"
                                }`}
                              >
                                {isLate ? "Terlambat" : "Tepat Waktu"}
                              </span>
                            </td>
                            <td className="py-3 px-3.5">
                              <a
                                href={sub.fileUrl || undefined}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-800 font-bold underline underline-offset-4"
                              >
                                <FileText className="w-3.5 h-3.5" /> Lihat File Jawaban
                              </a>
                            </td>
                            <td className="py-3 px-3.5">
                              <div className="space-y-1.5">
                                <div className="flex items-center gap-2">
                                  <Input
                                    type="number"
                                    min={0}
                                    max={100}
                                    placeholder={sub.grade !== null ? String(sub.grade) : "0"}
                                    value={gradingScores[sub.id] !== undefined ? gradingScores[sub.id] : sub.grade !== null ? String(sub.grade) : ""}
                                    onChange={(e) =>
                                      setGradingScores((prev) => ({ ...prev, [sub.id]: e.target.value }))
                                    }
                                    className="w-16 h-8 text-xs font-bold text-center"
                                  />
                                  <Input
                                    type="text"
                                    placeholder="Catatan Guru (Opsional)"
                                    value={gradingFeedbacks[sub.id] || ""}
                                    onChange={(e) =>
                                      setGradingFeedbacks((prev) => ({ ...prev, [sub.id]: e.target.value }))
                                    }
                                    className="h-8 text-xs font-medium w-44"
                                  />
                                  <Button
                                    size="sm"
                                    disabled={isSavingGrade === sub.id}
                                    onClick={() => handleSaveGrade(sub.id, sub.studentId, sub.studentName)}
                                    className="h-8 px-3 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white cursor-pointer shadow-2xs shrink-0"
                                  >
                                    {isSavingGrade === sub.id ? "Menyimpan..." : "Simpan"}
                                  </Button>
                                </div>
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
          )}

          {/* TAB 3: FORUM DISKUSI INTERAKTIF */}
          {activeTab === "discussion" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <div>
                  <h4 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-indigo-600" /> Forum Diskusi Bersama Siswa
                  </h4>
                  <p className="text-xs text-slate-500">Tanya jawab langsung dua arah dengan siswa kelas {item.targetClass}.</p>
                </div>
                <Button
                  asChild
                  size="sm"
                  variant="outline"
                  className="h-8 text-xs font-semibold"
                >
                  <Link href={`/admin/assignments/${item.id}`} target="_blank">
                    <ExternalLink className="w-3.5 h-3.5 mr-1" /> Halaman Penuh
                  </Link>
                </Button>
              </div>

              <div className="border border-slate-200 rounded-2xl p-4 bg-slate-50/50">
                <DiscussionBoard
                  assignmentId={item.id}
                  currentUserId={currentUserId}
                  currentUserName="Guru Pengampu"
                  currentUserRole="admin"
                  replies={item.discussionReplies || []}
                  pathToRevalidate="/admin/assignments"
                  allowAttachment={false}
                  onReplyAdded={(newReply) => {
                    if (item) {
                      item.discussionReplies = [...(item.discussionReplies || []), newReply];
                      item.discussionRepliesCount = (item.discussionRepliesCount || 0) + 1;
                    }
                    if (onDataChanged) {
                      onDataChanged();
                    }
                  }}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
