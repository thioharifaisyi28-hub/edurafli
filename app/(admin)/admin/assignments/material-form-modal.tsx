"use client";

import { useState, useEffect } from "react";
import { X, Upload, FileText, Presentation, Link as LinkIcon, BookOpen, Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LearningMaterialItem } from "./materials-types";
import { YoutubeIcon } from "./youtube-icon";
import { toast } from "sonner";

interface MaterialFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  materialToEdit?: LearningMaterialItem | null;
  availableAssignments: Array<{ id: string; title: string; targetClass?: string | null }>;
  onSaved: () => void;
}

const CLASS_OPTIONS = [
  "XII - IPA 1",
  "X - IPA 1",
  "X - IPA 2",
  "X - IPA 3",
  "XI - IPS 2",
  "XII - IPS 3",
  "XI - IPA 1",
  "XI - IPA 2",
  "Semua Kelas",
];

const SUBJECT_OPTIONS = [
  "PEMOGRAMAN WEB II",
  "SISTEM INFORMASI MANAJEMEN",
  "MATEMATIKA",
  "IPA",
  "IPS",
  "KOPI JANJIW",
  "SUNAH NABI",
  "Umum",
];

export function MaterialFormModal({
  isOpen,
  onClose,
  materialToEdit,
  availableAssignments,
  onSaved,
}: MaterialFormModalProps) {
  const [title, setTitle] = useState("");
  const [subjectName, setSubjectName] = useState(SUBJECT_OPTIONS[0]);
  const [targetClass, setTargetClass] = useState(CLASS_OPTIONS[0]);
  const [meetingNumber, setMeetingNumber] = useState("Pertemuan 1 • Bab 1");
  const [materialType, setMaterialType] = useState<"PDF" | "PPT" | "VIDEO_YOUTUBE" | "LINK">("PDF");
  const [fileUrl, setFileUrl] = useState("");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [relatedAssignmentId, setRelatedAssignmentId] = useState("");
  const [description, setDescription] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (materialToEdit) {
      setTitle(materialToEdit.title || "");
      setSubjectName(materialToEdit.subject_name || SUBJECT_OPTIONS[0]);
      setTargetClass(materialToEdit.target_class || CLASS_OPTIONS[0]);
      setMeetingNumber(materialToEdit.meeting_number || "Pertemuan 1 • Bab 1");
      setMaterialType((materialToEdit.material_type as any) || "PDF");
      setFileUrl(materialToEdit.file_url || "");
      setYoutubeUrl(materialToEdit.youtube_url || "");
      setRelatedAssignmentId(materialToEdit.related_assignment_id || "");
      setDescription(materialToEdit.description || "");
    } else {
      setTitle("");
      setSubjectName(SUBJECT_OPTIONS[0]);
      setTargetClass(CLASS_OPTIONS[0]);
      setMeetingNumber("Pertemuan 1 • Bab 1");
      setMaterialType("PDF");
      setFileUrl("");
      setYoutubeUrl("");
      setRelatedAssignmentId("");
      setDescription("");
    }
  }, [materialToEdit, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      toast.error("Judul dan Deskripsi materi wajib diisi");
      return;
    }

    if (materialType === "VIDEO_YOUTUBE" && !youtubeUrl.trim()) {
      toast.error("Link video YouTube wajib diisi untuk tipe Video");
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        title,
        subject_name: subjectName,
        target_class: targetClass,
        meeting_number: meetingNumber,
        description,
        material_type: materialType,
        file_url: fileUrl || (materialType === "PDF" ? "/uploads/modul_materi.pdf" : materialType === "PPT" ? "/uploads/slide_materi.pptx" : null),
        youtube_url: youtubeUrl || null,
        related_assignment_id: relatedAssignmentId && relatedAssignmentId !== "none" ? relatedAssignmentId : null,
      };

      const url = materialToEdit ? `/api/admin/materials/${materialToEdit.id}` : "/api/admin/materials";
      const method = materialToEdit ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Gagal menyimpan modul materi");
      }

      toast.success(materialToEdit ? "Modul materi berhasil diperbarui!" : "Modul materi baru berhasil dibuat!");
      onSaved();
      onClose();
    } catch (err: any) {
      toast.error(err?.message || "Terjadi kesalahan sistem");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl my-8 overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-900 to-indigo-900 px-6 py-4.5 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/10 rounded-xl backdrop-blur-md">
              <BookOpen className="w-5 h-5 text-blue-200" />
            </div>
            <div>
              <h3 className="text-lg font-bold tracking-tight">
                {materialToEdit ? "Edit E-Modul Pembelajaran" : "Upload E-Modul & Silabus Baru"}
              </h3>
              <p className="text-xs text-blue-200/80">
                Lengkapi rincian materi agar siswa dapat belajar terstruktur
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10 cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 text-xs font-sans">
          {/* Judul Materi */}
          <div className="space-y-1.5">
            <label className="font-bold text-slate-700 uppercase tracking-wider text-[11px]">
              Judul Materi / Bab Pembelajaran *
            </label>
            <Input
              required
              placeholder="Contoh: Modul Bab 1: Arsitektur Next.js & Database Prisma"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="h-9.5 text-xs font-medium"
            />
          </div>

          {/* Grid: Mapel, Kelas, Pertemuan */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <label className="font-bold text-slate-700 uppercase tracking-wider text-[11px]">
                Mata Pelajaran *
              </label>
              <select
                value={subjectName}
                onChange={(e) => setSubjectName(e.target.value)}
                className="w-full h-9.5 px-3 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 outline-none cursor-pointer"
              >
                {SUBJECT_OPTIONS.map((sub) => (
                  <option key={sub} value={sub}>{sub}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-slate-700 uppercase tracking-wider text-[11px]">
                Tujuan Kelas *
              </label>
              <select
                value={targetClass}
                onChange={(e) => setTargetClass(e.target.value)}
                className="w-full h-9.5 px-3 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 outline-none cursor-pointer"
              >
                {CLASS_OPTIONS.map((cls) => (
                  <option key={cls} value={cls}>{cls}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-slate-700 uppercase tracking-wider text-[11px]">
                Pertemuan / Bab *
              </label>
              <Input
                required
                placeholder="Pertemuan 1 • Bab 1"
                value={meetingNumber}
                onChange={(e) => setMeetingNumber(e.target.value)}
                className="h-9.5 text-xs font-medium"
              />
            </div>
          </div>

          {/* Jenis Materi Tabs */}
          <div className="space-y-2 pt-1">
            <label className="font-bold text-slate-700 uppercase tracking-wider text-[11px]">
              Tipe Konten Materi *
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setMaterialType("PDF")}
                className={`flex items-center justify-center gap-1.5 p-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                  materialType === "PDF"
                    ? "bg-rose-50 text-rose-700 border-rose-300 shadow-2xs ring-1 ring-rose-200"
                    : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                }`}
              >
                <FileText className="w-4 h-4 text-rose-600" /> Dokumen PDF
              </button>

              <button
                type="button"
                onClick={() => setMaterialType("PPT")}
                className={`flex items-center justify-center gap-1.5 p-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                  materialType === "PPT"
                    ? "bg-amber-50 text-amber-700 border-amber-300 shadow-2xs ring-1 ring-amber-200"
                    : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                }`}
              >
                <Presentation className="w-4 h-4 text-amber-600" /> Slide PPT
              </button>

              <button
                type="button"
                onClick={() => setMaterialType("VIDEO_YOUTUBE")}
                className={`flex items-center justify-center gap-1.5 p-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                  materialType === "VIDEO_YOUTUBE"
                    ? "bg-red-50 text-red-700 border-red-300 shadow-2xs ring-1 ring-red-200"
                    : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                }`}
              >
                <YoutubeIcon className="w-4 h-4 text-red-600" /> Video YouTube
              </button>
            </div>
          </div>

          {/* Conditional Input based on Type */}
          {materialType === "VIDEO_YOUTUBE" ? (
            <div className="space-y-1.5 bg-red-50/50 p-3.5 rounded-xl border border-red-200">
              <label className="font-bold text-red-800 flex items-center gap-1.5">
                <YoutubeIcon className="w-4 h-4 text-red-600" /> URL Link Video YouTube
              </label>
              <Input
                placeholder="https://www.youtube.com/watch?v=wm5gMKuwSYk atau https://youtu.be/..."
                value={youtubeUrl}
                onChange={(e) => setYoutubeUrl(e.target.value)}
                className="h-9 bg-white text-xs"
              />
              <p className="text-[11px] text-red-600/80">
                Video akan langsung otomatis disematkan (embed) pada browser siswa.
              </p>
            </div>
          ) : (
            <div className="space-y-1.5 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <label className="font-bold text-slate-700 flex items-center gap-1.5">
                <Upload className="w-3.5 h-3.5 text-blue-600" /> Lokasi / Path File Dokumen
              </label>
              <Input
                placeholder={materialType === "PDF" ? "/uploads/modul_materi.pdf" : "/uploads/slide_materi.pptx"}
                value={fileUrl}
                onChange={(e) => setFileUrl(e.target.value)}
                className="h-9 bg-white text-xs font-mono"
              />
              <p className="text-[11px] text-slate-500">
                Siswa dapat langsung mengunduh atau membuka materi dokumen ini.
              </p>
            </div>
          )}

          {/* Link ke Tugas Terkait (Optional) */}
          <div className="space-y-1.5">
            <label className="font-bold text-slate-700 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-indigo-600" /> Terhubung dengan Tugas Tertentu (Opsional)
            </label>
            <select
              value={relatedAssignmentId}
              onChange={(e) => setRelatedAssignmentId(e.target.value)}
              className="w-full h-9.5 px-3 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 outline-none cursor-pointer"
            >
              <option value="">-- Tidak Terhubung dengan Tugas --</option>
              {availableAssignments.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.title} ({a.targetClass || "Semua Kelas"})
                </option>
              ))}
            </select>
            <p className="text-[11px] text-slate-400">
              Jika dipilih, materi ini akan ditandai sebagai bahan bacaan sebelum mengerjakan tugas tersebut.
            </p>
          </div>

          {/* Deskripsi & Ringkasan Silabus */}
          <div className="space-y-1.5">
            <label className="font-bold text-slate-700 uppercase tracking-wider text-[11px]">
              Ringkasan Materi & Panduan Belajar Siswa *
            </label>
            <textarea
              required
              rows={3}
              placeholder="Tuliskan petunjuk belajar, kompetensi dasar, atau ringkasan topik pertemuan ini..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full p-3 rounded-lg border border-slate-200 text-xs text-slate-800 bg-white outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          {/* Actions */}
          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              className="h-9 px-4 text-xs font-semibold text-slate-600"
            >
              Batal
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={isSubmitting}
              className="h-9 px-5 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white cursor-pointer shadow-sm"
            >
              {isSubmitting ? "Menyimpan..." : materialToEdit ? "Simpan Perubahan" : "Publikasikan E-Modul"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
