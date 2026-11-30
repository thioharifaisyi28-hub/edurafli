"use client";

import { useState, useEffect, useRef } from "react";
import { X, Upload, FileText, Presentation, BookOpen, CloudUpload, CheckCircle2, Loader2, Trash2, File } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { UnifiedLearningItem } from "./unified-types";
import { YoutubeIcon } from "./youtube-icon";
import { toast } from "sonner";

export interface TeacherProfileProp {
  id: string;
  name: string;
  subjects: string[];
  assignedClasses: string[];
}

interface UnifiedCreateModalProps {
  isOpen: boolean;
  onClose: () => void;
  itemToEdit?: UnifiedLearningItem | null;
  onSaved: () => void;
  teacherProfile?: TeacherProfileProp;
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
  "MATEMATIKA",
  "IPA",
  "IPS",
  "SISTEM INFORMASI MANAJEMEN",
  "AGAMA ISLAM",
  "BAHASA INDONESIA",
  "BAHASA INGGRIS",
];

interface TeacherOption {
  id: string;
  name: string;
  nip: string;
  subjects: string[];
  assignedClasses: string[];
}

function normalizeClass(name: string | null | undefined): string {
  return (name || "").toLowerCase().replace(/[\s-_]/g, "");
}

export function UnifiedCreateModal({
  isOpen,
  onClose,
  itemToEdit,
  onSaved,
  teacherProfile,
}: UnifiedCreateModalProps) {
  const classOptions = teacherProfile?.assignedClasses?.length
    ? teacherProfile.assignedClasses
    : CLASS_OPTIONS;

  const subjectOptions = teacherProfile?.subjects?.length
    ? teacherProfile.subjects
    : SUBJECT_OPTIONS;

  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState(subjectOptions[0]);
  const [targetClass, setTargetClass] = useState(classOptions[0]);
  const [teacherId, setTeacherId] = useState(teacherProfile ? teacherProfile.id : "");
  const [teacherName, setTeacherName] = useState(teacherProfile ? teacherProfile.name : "");
  const [isAutoMatched, setIsAutoMatched] = useState(Boolean(teacherProfile));
  const [teachers, setTeachers] = useState<TeacherOption[]>([]);
  const [meetingNumber, setMeetingNumber] = useState("Pertemuan 1 • Bab 1");
  const [materialType, setMaterialType] = useState<"PDF" | "PPT" | "VIDEO_YOUTUBE">("PDF");
  const [fileUrl, setFileUrl] = useState("");
  const [uploadedFileName, setUploadedFileName] = useState("");
  const [uploadedFileSize, setUploadedFileSize] = useState<number | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadMode, setUploadMode] = useState<"file" | "manual">("file");
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [deadline, setDeadline] = useState("");
  const [description, setDescription] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch all active teachers when modal opens
  useEffect(() => {
    if (isOpen) {
      fetch("/api/admin/teachers")
        .then((res) => res.json())
        .then((data) => {
          if (data.success && Array.isArray(data.teachers)) {
            setTeachers(data.teachers);
          }
        })
        .catch((err) => console.error("Failed to load teachers", err));
    }
  }, [isOpen]);

  useEffect(() => {
    if (itemToEdit) {
      setTitle(itemToEdit.title || "");
      setSubject(itemToEdit.subject || SUBJECT_OPTIONS[0]);
      setTargetClass(itemToEdit.targetClass || CLASS_OPTIONS[0]);
      setTeacherId(itemToEdit.teacherId || "");
      setTeacherName(itemToEdit.teacherName || "");
      setIsAutoMatched(false);
      setMeetingNumber(itemToEdit.meetingNumber || "Pertemuan 1 • Bab 1");
      setMaterialType((itemToEdit.materialType as any) || "PDF");
      setFileUrl(itemToEdit.fileUrl || "");
      setUploadedFileName(itemToEdit.fileUrl ? itemToEdit.fileUrl.split("/").pop() || "" : "");
      setUploadedFileSize(null);
      setYoutubeUrl(itemToEdit.youtubeUrl || "");
      setDescription(itemToEdit.description || "");

      if (itemToEdit.deadline) {
        const d = new Date(itemToEdit.deadline);
        const pad = (n: number) => String(n).padStart(2, "0");
        const formatted = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
        setDeadline(formatted);
      } else {
        setDeadline("");
      }
    } else {
      // Defaults for create new
      setTitle("");
      setSubject(SUBJECT_OPTIONS[0]);
      setTargetClass(CLASS_OPTIONS[0]);
      setTeacherId("");
      setTeacherName("");
      setIsAutoMatched(false);
      setMeetingNumber("Pertemuan 1 • Bab 1");
      setMaterialType("PDF");
      setFileUrl("");
      setUploadedFileName("");
      setUploadedFileSize(null);
      setYoutubeUrl("");
      setDescription("");

      // Default deadline: 7 days from now
      const in7Days = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
      const pad = (n: number) => String(n).padStart(2, "0");
      setDeadline(`${in7Days.getFullYear()}-${pad(in7Days.getMonth() + 1)}-${pad(in7Days.getDate())}T23:59`);
    }
  }, [itemToEdit, isOpen]);

  // Otomatis mencocokkan Guru Pengajar ketika Kelas atau Mata Pelajaran dipilih
  useEffect(() => {
    if (!teachers.length) return;

    const normClass = normalizeClass(targetClass);
    const normSubj = (subject || "").trim().toUpperCase();

    // Prioritas 1: Cari guru yang mengajar kelas tersebut dan mengampu mapel tersebut
    const matched = teachers.find((t) => {
      const matchCls = t.assignedClasses.some((c) => {
        const nc = normalizeClass(c);
        return nc === normClass || nc.includes(normClass) || normClass.includes(nc);
      });
      const matchSubj = t.subjects.some((s) => s.toUpperCase() === normSubj);
      return matchCls && matchSubj;
    });

    if (matched) {
      setTeacherId(matched.id);
      setTeacherName(matched.name);
      setIsAutoMatched(true);
    } else {
      // Prioritas 2: Cari guru yang mengampu mapel tersebut secara umum
      const fallback = teachers.find((t) =>
        t.subjects.some((s) => s.toUpperCase() === normSubj)
      );
      if (fallback) {
        setTeacherId(fallback.id);
        setTeacherName(fallback.name);
        setIsAutoMatched(false);
      } else if (!itemToEdit) {
        setTeacherId("");
        setTeacherName("");
        setIsAutoMatched(false);
      }
    }
  }, [targetClass, subject, teachers]);

  const handleFileUpload = async (file: File) => {
    if (file.size > 25 * 1024 * 1024) {
      toast.error("Ukuran file melebihi batas maksimal 25MB");
      return;
    }

    const ext = file.name.split('.').pop()?.toLowerCase();
    if (ext === "ppt" || ext === "pptx") {
      setMaterialType("PPT");
    } else if (ext === "pdf") {
      setMaterialType("PDF");
    }

    setIsUploading(true);
    setUploadedFileName(file.name);
    setUploadedFileSize(file.size);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/admin/upload-material", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Gagal mengunggah file dokumen");
      }

      setFileUrl(data.fileUrl);
      toast.success(`Dokumen "${file.name}" berhasil diunggah!`);
    } catch (err: any) {
      toast.error(err?.message || "Gagal mengunggah file dokumen");
      setUploadedFileName("");
      setUploadedFileSize(null);
      setFileUrl("");
    } finally {
      setIsUploading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  };

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim()) {
      toast.error("Judul modul & tugas wajib diisi");
      return;
    }
    if (!deadline) {
      toast.error("Tenggat waktu pengumpulan (deadline) wajib diisi");
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        title,
        subject,
        targetClass,
        teacherId: teacherId || null,
        teacherName: teacherName || null,
        meetingNumber,
        materialType,
        fileUrl: materialType !== "VIDEO_YOUTUBE" ? fileUrl : null,
        youtubeUrl: materialType === "VIDEO_YOUTUBE" ? youtubeUrl : null,
        deadline,
        description,
      };

      const url = itemToEdit
        ? `/api/admin/unified-assignments/${itemToEdit.id}`
        : "/api/admin/unified-assignments";
      const method = itemToEdit ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Gagal menyimpan data modul & tugas");
      }

      toast.success(itemToEdit ? "Modul & tugas berhasil diperbarui!" : "Modul & tugas baru berhasil diterbitkan!");
      onSaved();
      onClose();
    } catch (err: any) {
      toast.error(err?.message || "Terjadi kesalahan saat menyimpan");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header Modal */}
        <div className="bg-gradient-to-r from-blue-700 via-indigo-700 to-blue-800 px-6 py-4.5 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/10 rounded-xl backdrop-blur-md">
              <BookOpen className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold tracking-tight">
                {itemToEdit ? "Edit Modul Pembelajaran & Tugas" : "Buat Modul Pembelajaran & Tugas Baru"}
              </h3>
              <p className="text-xs text-blue-100">
                Terbitkan bahan ajar terstruktur dan slot penugasan dalam satu langkah.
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
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 text-xs font-sans flex-1">
          {/* Judul Modul & Tugas */}
          <div className="space-y-1.5">
            <label className="font-bold text-slate-700 uppercase tracking-wider text-[11px]">
              Judul Modul Materi & Penugasan *
            </label>
            <Input
              required
              placeholder="Contoh: Video Tutorial: State Management & Real-time Database"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="h-9.5 text-xs font-semibold"
            />
          </div>

          {/* Grid: Mapel, Tujuan Kelas, Pertemuan */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <label className="font-bold text-slate-700 uppercase tracking-wider text-[11px]">
                Mata Pelajaran *
              </label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full h-9.5 px-3 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 outline-none cursor-pointer"
              >
                {subjectOptions.map((sub) => (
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
                {classOptions.map((cls) => (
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

          {/* Guru Pengajar */}
          {teacherProfile ? (
            <div className="space-y-1.5 p-3 rounded-xl bg-blue-50/80 border border-blue-200">
              <div className="flex flex-wrap items-center justify-between gap-1">
                <label className="font-bold text-blue-900 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                  <span>👨‍🏫 Guru Pengampu</span>
                  <span className="text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 font-bold">
                    ✓ Akun Terautentikasi
                  </span>
                </label>
                <span className="text-[11px] text-blue-950 font-extrabold">
                  {teacherProfile.name}
                </span>
              </div>
              <p className="text-[11px] text-blue-700 font-medium">
                Tugas ini otomatis diterbitkan resmi oleh Anda untuk kelas ajar Anda: {teacherProfile.assignedClasses.join(", ")}.
              </p>
            </div>
          ) : (
            /* Guru Pengajar Sinkronisasi Otomatis (Untuk Admin) */
            <div className="space-y-1.5 p-3 rounded-xl bg-slate-50 border border-slate-200">
              <div className="flex flex-wrap items-center justify-between gap-1">
                <label className="font-bold text-slate-700 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                  <span>👨‍🏫 Guru Pengajar / Pengampu</span>
                  {isAutoMatched && (
                    <span className="text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 font-bold">
                      ✓ Terhubung Otomatis Sesuai Kelas & Mapel
                    </span>
                  )}
                </label>
                {teacherName && (
                  <span className="text-[10.5px] text-slate-600 font-medium">
                    Pengajar: <strong className="text-slate-900">{teacherName}</strong>
                  </span>
                )}
              </div>
              <select
                value={teacherId}
                onChange={(e) => {
                  const selectedId = e.target.value;
                  setTeacherId(selectedId);
                  const found = teachers.find((t) => t.id === selectedId);
                  setTeacherName(found ? found.name : "");
                  setIsAutoMatched(false);
                }}
                className="w-full h-9.5 px-3 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 outline-none cursor-pointer focus:border-blue-500"
              >
                <option value="">-- Pilih Guru Pengajar (Otomatis Ditentukan jika Kosong) --</option>
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} (NIP: {t.nip}) — Mapel: {t.subjects.join(", ") || "-"} — Kelas: {t.assignedClasses.join(", ") || "-"}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Pilihan Tipe Bahan Ajar */}
          <div className="space-y-2 pt-1">
            <label className="font-bold text-slate-700 uppercase tracking-wider text-[11px]">
              Tipe Bahan Ajar E-Modul *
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
                <FileText className="w-4 h-4 text-rose-600" /> Modul PDF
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

          {/* Conditional Media Inputs */}
          {materialType === "VIDEO_YOUTUBE" ? (
            <div className="space-y-1.5 bg-red-50/50 p-3.5 rounded-xl border border-red-200">
              <label className="font-bold text-red-800 flex items-center gap-1.5 text-xs">
                <YoutubeIcon className="w-4 h-4 text-red-600" /> Link URL YouTube Pembelajaran
              </label>
              <Input
                placeholder="https://www.youtube.com/watch?v=wm5gMKuwSYk"
                value={youtubeUrl}
                onChange={(e) => setYoutubeUrl(e.target.value)}
                className="h-9.5 bg-white text-xs font-mono"
              />
              <p className="text-[11px] text-red-600/80">
                Video akan langsung otomatis disematkan (embed) pada ruang belajar siswa.
              </p>
            </div>
          ) : (
            <div className="space-y-2 bg-slate-50/80 p-3.5 rounded-xl border border-slate-200">
              <div className="flex items-center justify-between">
                <label className="font-bold text-slate-700 flex items-center gap-1.5 text-xs">
                  <CloudUpload className="w-4 h-4 text-blue-600" /> Upload File Dokumen Materi / Tugas
                </label>
                <button
                  type="button"
                  onClick={() => setUploadMode(uploadMode === "file" ? "manual" : "file")}
                  className="text-[11px] font-semibold text-blue-600 hover:text-blue-700 hover:underline cursor-pointer"
                >
                  {uploadMode === "file" ? "Gunakan URL/Path Manual" : "Upload File dari Komputer"}
                </button>
              </div>

              {uploadMode === "file" ? (
                <div>
                  <input
                    type="file"
                    ref={fileInputRef}
                    accept=".pdf,.ppt,.pptx,.doc,.docx,.xls,.xlsx,.zip,.rar"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        handleFileUpload(e.target.files[0]);
                      }
                    }}
                  />

                  {fileUrl ? (
                    <div className="bg-white border-2 border-emerald-200/80 rounded-xl p-3 flex items-center justify-between gap-3 shadow-2xs">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-100">
                          {materialType === "PDF" ? (
                            <FileText className="w-5 h-5 text-rose-500" />
                          ) : materialType === "PPT" ? (
                            <Presentation className="w-5 h-5 text-amber-500" />
                          ) : (
                            <File className="w-5 h-5 text-blue-500" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-800 truncate">
                            {uploadedFileName || fileUrl.split("/").pop()}
                          </p>
                          <div className="flex items-center gap-2 mt-0.5">
                            {uploadedFileSize && (
                              <span className="text-[11px] text-slate-400">
                                {(uploadedFileSize / (1024 * 1024)).toFixed(2)} MB
                              </span>
                            )}
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                              <CheckCircle2 className="w-3 h-3" /> File Tersimpan Siap Diterbitkan
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => fileInputRef.current?.click()}
                          className="h-8 text-xs font-semibold px-2.5 rounded-lg border-slate-200 hover:bg-slate-50 cursor-pointer"
                        >
                          Ganti
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setFileUrl("");
                            setUploadedFileName("");
                            setUploadedFileSize(null);
                          }}
                          className="h-8 w-8 p-0 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        setIsDragging(true);
                      }}
                      onDragLeave={() => setIsDragging(false)}
                      onDrop={handleDrop}
                      onClick={() => !isUploading && fileInputRef.current?.click()}
                      className={`border-2 border-dashed rounded-xl p-4 flex flex-col items-center justify-center text-center cursor-pointer transition-all ${
                        isDragging
                          ? "border-blue-500 bg-blue-50/70 scale-[0.99]"
                          : "border-blue-200 bg-white hover:border-blue-400 hover:bg-blue-50/30"
                      }`}
                    >
                      {isUploading ? (
                        <div className="flex flex-col items-center gap-2 py-2">
                          <Loader2 className="w-6 h-6 text-blue-600 animate-spin" />
                          <p className="text-xs font-bold text-slate-700">
                            Mengunggah dokumen materi ({uploadedFileName})...
                          </p>
                          <p className="text-[11px] text-slate-400">Harap tunggu beberapa saat</p>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center gap-1.5 py-1">
                          <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-100 mb-0.5">
                            <CloudUpload className="w-5 h-5" />
                          </div>
                          <p className="text-xs font-bold text-slate-800">
                            Pilih Dokumen dari Komputer{" "}
                            <span className="font-normal text-slate-500">atau tarik & lepas ke sini</span>
                          </p>
                          <p className="text-[11px] text-slate-400">
                            Mendukung PDF, PPT, PPTX, DOC, DOCX, XLS, XLSX, ZIP (Maks. 25MB)
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-1.5">
                  <Input
                    placeholder={materialType === "PDF" ? "/uploads/materials/modul.pdf" : "/uploads/materials/slide.pptx"}
                    value={fileUrl}
                    onChange={(e) => setFileUrl(e.target.value)}
                    className="h-9 bg-white text-xs font-mono"
                  />
                  <p className="text-[11px] text-slate-500">
                    Masukkan path file di folder public atau link URL dokumen online yang dapat diunduh siswa.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Tenggat Waktu (Deadline) */}
          <div className="space-y-1.5">
            <label className="font-bold text-slate-700 uppercase tracking-wider text-[11px]">
              Tenggat Waktu Pengumpulan Tugas (Deadline) *
            </label>
            <Input
              type="datetime-local"
              required
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="h-9.5 text-xs font-semibold cursor-pointer"
            />
          </div>

          {/* Deskripsi & Instruksi */}
          <div className="space-y-1.5">
            <label className="font-bold text-slate-700 uppercase tracking-wider text-[11px]">
              Deskripsi Silabus, Ringkasan Materi & Instruksi Tugas *
            </label>
            <textarea
              required
              rows={4}
              placeholder="Tuliskan petunjuk pembelajaran, silabus pertemuan, dan instruksi penugasan untuk siswa..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 outline-none focus:bg-white focus:border-blue-400 focus:ring-1 focus:ring-blue-400 transition-all"
            />
          </div>

          {/* Submit Action */}
          <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-slate-100">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isSubmitting}
              className="h-9 px-4 text-xs font-semibold border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Batal
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="h-9 px-5 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white cursor-pointer shadow-sm"
            >
              {isSubmitting ? "Menyimpan..." : itemToEdit ? "Simpan Perubahan" : "+ Terbitkan Modul & Tugas"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
