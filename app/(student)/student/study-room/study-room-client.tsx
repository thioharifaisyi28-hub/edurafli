"use client";

import { useState, useRef } from "react";
import {
  BookOpen, FileText, Presentation, ExternalLink, CheckCircle2,
  Clock, Award, Send, MessageSquare, X, Play, Link as LinkIcon,
  Sparkles, CheckSquare, AlertCircle, Upload, UploadCloud, Download
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { DiscussionBoard } from "@/components/discussion-board";
import { toast } from "sonner";

export interface StudentStudyItem {
  id: string; // assignment id
  materialId: string | null;
  title: string;
  subject: string;
  targetClass: string;
  meetingNumber: string;
  materialType: "PDF" | "PPT" | "VIDEO_YOUTUBE" | string;
  fileUrl: string | null;
  youtubeUrl: string | null;
  description: string;
  deadline: string;
  teacherName?: string | null;

  // Student specific states
  isRead: boolean;
  isSubmitted: boolean;
  submission: {
    id: string;
    fileUrl: string | null;
    filePath?: string | null;
    fileName?: string | null;
    notes?: string | null;
    grade: number | null;
    submittedAt: string;
  } | null;

  discussionReplies: any[];
}

export function StudyRoomClient({
  items,
  currentUserId,
  currentUserName,
  studentClass,
  initialTaskId,
  availableSubjects = [],
}: {
  items: StudentStudyItem[];
  currentUserId: string;
  currentUserName: string;
  studentClass: string;
  initialTaskId?: string;
  availableSubjects?: string[];
}) {
  const [studyItems, setStudyItems] = useState<StudentStudyItem[]>(items);
  const [selectedSubject, setSelectedSubject] = useState("Semua");
  const [search, setSearch] = useState("");

  const initialSelected = initialTaskId ? items.find((i) => i.id === initialTaskId) : null;

  // Modal Terpadu & Active Tab state: 'materi' | 'tugas' | 'diskusi'
  const [activeItem, setActiveItem] = useState<StudentStudyItem | null>(initialSelected || null);
  const [isModalOpen, setIsModalOpen] = useState(!!initialSelected);
  const [activeTab, setActiveTab] = useState<"materi" | "tugas" | "diskusi">(initialTaskId ? "tugas" : "materi");
  const [isMarkingRead, setIsMarkingRead] = useState(false);

  // Form Pengumpulan Tugas state
  const [submissionUrl, setSubmissionUrl] = useState("");
  const [submissionNotes, setSubmissionNotes] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [isSubmittingTask, setIsSubmittingTask] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Konfigurasi Validasi File Dokumen
  const ALLOWED_EXTENSIONS = [".pdf", ".doc", ".docx", ".xls", ".xlsx", ".zip"];
  const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(2) + " MB";
  };

  const validateAndSetFile = (file: File) => {
    setFileError(null);
    const ext = "." + (file.name.split(".").pop()?.toLowerCase() || "");
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      const errMsg = `Format berkas "${ext}" tidak didukung. Format yang diizinkan: ${ALLOWED_EXTENSIONS.join(", ")}`;
      setFileError(errMsg);
      toast.error(errMsg);
      return false;
    }

    if (file.size > MAX_FILE_SIZE) {
      const sizeMB = (file.size / (1024 * 1024)).toFixed(2);
      const errMsg = `Ukuran berkas melebihi batas (${sizeMB} MB). Maksimal ukuran adalah 5 MB.`;
      setFileError(errMsg);
      toast.error(errMsg);
      return false;
    }

    setSelectedFile(file);
    return true;
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      validateAndSetFile(file);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      validateAndSetFile(file);
    }
  };

  const handleRemoveFile = () => {
    setSelectedFile(null);
    setFileError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // Extract unique subjects including class subjects
  const subjects = [
    "Semua",
    ...Array.from(
      new Set([
        ...(availableSubjects || []),
        ...studyItems.map((i) => i.subject),
      ])
    ).filter(Boolean),
  ];

  // Filtered items
  const filtered = studyItems.filter((item) => {
    if (selectedSubject !== "Semua") {
      const s1 = (item.subject || "").trim().toUpperCase();
      const s2 = selectedSubject.trim().toUpperCase();
      if (s1 !== s2) return false;
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      const matchTitle = item.title.toLowerCase().includes(q);
      const matchSub = item.subject.toLowerCase().includes(q);
      const matchTeacher = (item.teacherName || "").toLowerCase().includes(q);
      const matchDesc = item.description.toLowerCase().includes(q);
      if (!matchTitle && !matchSub && !matchTeacher && !matchDesc) return false;
    }
    return true;
  });

  // Extract YouTube embed URL
  const getEmbedUrl = (url: string | null) => {
    if (!url) return null;
    const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/);
    return match ? `https://www.youtube.com/embed/${match[1]}?rel=0` : null;
  };

  // Buka modal dengan tab tertentu
  const openModal = (item: StudentStudyItem, tab: "materi" | "tugas" | "diskusi" = "materi") => {
    setActiveItem(item);
    setActiveTab(tab);
    setIsModalOpen(true);
    setSubmissionUrl("");
    setSubmissionNotes("");
    setSelectedFile(null);
    setFileError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }

    // Jika membuka materi dan belum dibaca, langsung tandai sudah dipelajari
    if (tab === "materi" && !item.isRead) {
      handleMarkAsRead(item);
    }
  };

  // Navigasi tab di dalam modal
  const handleTabChange = (tab: "materi" | "tugas" | "diskusi") => {
    setActiveTab(tab);
    if (tab === "materi" && activeItem && !activeItem.isRead) {
      handleMarkAsRead(activeItem);
    }
  };

  // Tandai materi sudah dipelajari
  const handleMarkAsRead = async (item: StudentStudyItem) => {
    if (!item.materialId) {
      toast.info("Materi ini tidak memerlukan pencatatan progres khusus.");
      return;
    }

    setIsMarkingRead(true);
    try {
      const res = await fetch("/api/student/materials/read", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          materialId: item.materialId,
          status: "SUDAH_DIBACA",
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Gagal mencatat progres");
      }

      toast.success("✓ Modul materi berhasil ditandai telah dipelajari!");
      // Update local state
      setStudyItems((prev) =>
        prev.map((x) => (x.id === item.id ? { ...x, isRead: true } : x))
      );
      setActiveItem((prev) => (prev?.id === item.id ? { ...prev, isRead: true } : prev));
    } catch (err: any) {
      toast.error(err?.message || "Terjadi kesalahan");
    } finally {
      setIsMarkingRead(false);
    }
  };

  // Kumpul tugas (Mendukung upload file dokumen, URL link, atau keduanya)
  const handleSubmitTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeItem) return;

    if (!selectedFile && !submissionUrl.trim()) {
      toast.error("Harap unggah berkas dokumen atau masukkan tautan berkas tugas Anda!");
      return;
    }

    setIsSubmittingTask(true);
    try {
      const formData = new FormData();
      formData.append("assignmentId", activeItem.id);
      if (selectedFile) {
        formData.append("file", selectedFile);
      }
      if (submissionUrl.trim()) {
        formData.append("fileUrl", submissionUrl.trim());
      }
      if (submissionNotes.trim()) {
        formData.append("notes", submissionNotes.trim());
      }

      const res = await fetch("/api/student/submissions", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Gagal mengumpulkan tugas");
      }

      toast.success("✓ Tugas Anda berhasil dikirimkan ke Guru!");

      // Update local state
      const updatedSub = {
        id: data.submission.id,
        fileUrl: data.submission.fileUrl || submissionUrl.trim() || data.submission.filePath || "",
        filePath: data.submission.filePath || null,
        fileName: data.submission.fileName || selectedFile?.name || null,
        notes: data.submission.notes || submissionNotes.trim() || null,
        grade: activeItem.submission?.grade ?? null,
        submittedAt: data.submission.submittedAt || new Date().toISOString(),
      };

      setStudyItems((prev) =>
        prev.map((x) =>
          x.id === activeItem.id
            ? { ...x, isSubmitted: true, submission: updatedSub }
            : x
        )
      );

      setActiveItem((prev) =>
        prev ? { ...prev, isSubmitted: true, submission: updatedSub } : null
      );
      setSubmissionUrl("");
      setSubmissionNotes("");
      setSelectedFile(null);
      setFileError(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    } catch (err: any) {
      toast.error(err?.message || "Terjadi kesalahan saat mengirim");
    } finally {
      setIsSubmittingTask(false);
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto font-sans pb-12">
      {/* 1. Header Bar */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-4 border-b border-slate-100">
          <div>
            <div className="inline-flex items-center gap-2 mb-1 text-xs font-bold text-blue-700 bg-blue-50 px-3 py-1 rounded-full border border-blue-200">
              <BookOpen className="w-3.5 h-3.5" /> RUANG BELAJAR & PENUGASAN • {studentClass}
            </div>
            <h2 className="text-2xl font-extrabold text-slate-800 tracking-tight">
              Materi & Tugas Kelas Saya
            </h2>
            <p className="text-slate-500 text-xs sm:text-sm mt-0.5">
              Pelajari E-Modul materi semester ini, tonton video tutorial, dan kumpulkan tugas sebelum batas waktu.
            </p>
          </div>
        </div>

        {/* Filter Pills & Search */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3 pt-4">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 max-w-full">
            {subjects.map((sub) => (
              <button
                key={sub}
                type="button"
                onClick={() => setSelectedSubject(sub)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  selectedSubject === sub
                    ? "bg-blue-600 text-white shadow-sm shadow-blue-500/20"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {sub === "Semua" ? "Semua Pelajaran" : sub}
              </button>
            ))}
          </div>

          <div className="w-full sm:w-64">
            <Input
              placeholder="Cari materi atau tugas..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-9.5 text-xs bg-slate-50 border-slate-200 font-medium"
            />
          </div>
        </div>
      </div>

      {/* 2. Grid Card E-Modul & Tugas */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-slate-200 shadow-2xs space-y-3">
          <BookOpen className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="text-base font-bold text-slate-800">Belum Ada Materi Ditemukan</h3>
          <p className="text-xs text-slate-500">
            Tidak ada materi pembelajaran atau tugas yang cocok dengan filter Anda.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((item) => {
            const deadlineDate = new Date(item.deadline);

            return (
              <div
                key={item.id}
                className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md hover:border-blue-300 transition-all flex flex-col justify-between overflow-hidden group"
              >
                {/* Card Top */}
                <div className="p-5 space-y-3.5">
                  {/* Badges Row */}
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-md text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                      {item.meetingNumber}
                    </span>

                    {item.materialType === "VIDEO_YOUTUBE" ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-red-50 text-red-700 border border-red-200">
                        🎬 Video YouTube
                      </span>
                    ) : item.materialType === "PPT" ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                        📊 Slide PPT
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                        📄 Modul PDF
                      </span>
                    )}
                  </div>

                  {/* Subject & Title */}
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5 flex-wrap">
                      <span className="text-[11px] font-bold text-indigo-700 uppercase tracking-wider">
                        {item.subject}
                      </span>
                      {item.teacherName && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200/80 max-w-[200px] truncate" title={`Guru Pengajar: ${item.teacherName}`}>
                          <span className="text-blue-600">👨‍🏫</span>
                          <span className="truncate">{item.teacherName}</span>
                        </span>
                      )}
                    </div>
                    <h4 className="text-base font-bold text-slate-900 group-hover:text-blue-700 transition-colors line-clamp-2 leading-snug">
                      {item.title}
                    </h4>
                  </div>

                  {/* Deadline & Description */}
                  <div className="space-y-1.5 text-xs text-slate-500">
                    <div className="flex items-center gap-1.5 text-[11px]">
                      <Clock className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                      <span>
                        Tenggat:{" "}
                        <strong className="text-slate-700">
                          {deadlineDate.toLocaleString("id-ID", {
                            day: "numeric",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </strong>
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed pt-1">
                      {item.description}
                    </p>
                  </div>

                  {/* Status Badges */}
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 text-[11px]">
                    {/* Status Baca */}
                    <div>
                      {item.isRead ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Sudah Dipelajari
                        </span>
                      ) : (
                        <span className="text-slate-500 font-medium bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                          • Belum Membuka
                        </span>
                      )}
                    </div>

                    {/* Status Tugas */}
                    <div>
                      {item.isSubmitted ? (
                        <span className="inline-flex items-center gap-1 text-blue-700 font-bold bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                          {item.submission?.grade !== null && item.submission?.grade !== undefined ? (
                            <span>✓ Nilai: {item.submission?.grade}/100</span>
                          ) : (
                            <span>✓ Terkumpul (Menunggu Dinilai)</span>
                          )}
                        </span>
                      ) : (
                        <span className="text-amber-700 font-bold bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                          • Belum Dikumpul
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Card Actions Bottom: 3 Tombol Terpisah Sejajar */}
                <div className="p-2.5 bg-slate-50/70 border-t border-slate-100 grid grid-cols-3 gap-1.5">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => openModal(item, "materi")}
                    className="h-8.5 text-[11px] font-bold text-blue-700 bg-white hover:bg-blue-50 border-blue-200 cursor-pointer shadow-2xs flex items-center justify-center px-1 truncate"
                    title="Pelajari Materi"
                  >
                    <BookOpen className="w-3.5 h-3.5 mr-1 shrink-0 text-blue-600" />
                    <span className="truncate">Pelajari Materi</span>
                  </Button>

                  <Button
                    size="sm"
                    onClick={() => openModal(item, "tugas")}
                    className="h-8.5 text-[11px] font-bold bg-blue-600 hover:bg-blue-700 text-white cursor-pointer shadow-2xs flex items-center justify-center px-1 truncate"
                    title="Tugas Saya"
                  >
                    <Upload className="w-3.5 h-3.5 mr-1 shrink-0" />
                    <span className="truncate">Tugas Saya</span>
                  </Button>

                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => openModal(item, "diskusi")}
                    className="h-8.5 text-[11px] font-bold text-indigo-700 bg-indigo-50/70 hover:bg-indigo-100/80 hover:text-indigo-800 border-indigo-200 cursor-pointer shadow-2xs flex items-center justify-center px-1 truncate"
                    title="Forum Diskusi"
                  >
                    <MessageSquare className="w-3.5 h-3.5 mr-1 shrink-0 text-indigo-600" />
                    <span className="truncate">Diskusi</span>
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* MODAL TERPADU BERBASIS TAB (MATERI, TUGAS, DISKUSI) */}
      {isModalOpen && activeItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-indigo-900 via-blue-900 to-slate-900 px-6 py-4.5 text-white flex items-center justify-between shrink-0">
              <div className="min-w-0 pr-4">
                <div className="flex flex-wrap items-center gap-2 mb-1.5">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-500/30 text-blue-200 border border-blue-400/30">
                    {activeItem.meetingNumber}
                  </span>
                  <span className="text-xs text-blue-200 font-bold uppercase tracking-wider">
                    {activeItem.subject}
                  </span>
                  {activeItem.teacherName && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-white/15 text-white border border-white/20">
                      <span>👨‍🏫 Pengajar:</span>
                      <strong className="font-semibold text-blue-100">{activeItem.teacherName}</strong>
                    </span>
                  )}
                </div>
                <h3 className="text-base sm:text-lg font-bold tracking-tight text-white line-clamp-1">
                  {activeItem.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10 cursor-pointer transition-colors shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Tab Navigation */}
            <div className="bg-slate-100/90 border-b border-slate-200 px-6 pt-2.5 flex items-center gap-2 overflow-x-auto shrink-0">
              {/* Tab 1: Modul Materi */}
              <button
                type="button"
                onClick={() => handleTabChange("materi")}
                className={`pb-2.5 px-3.5 text-xs font-bold transition-all border-b-2 flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                  activeTab === "materi"
                    ? "border-blue-600 text-blue-700 bg-white rounded-t-lg shadow-2xs pt-2"
                    : "border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300 pt-2"
                }`}
              >
                <BookOpen className="w-4 h-4 text-blue-600 shrink-0" />
                <span>Modul Materi</span>
                {activeItem.isRead ? (
                  <span className="inline-flex items-center text-[10px] bg-emerald-50 text-emerald-700 font-bold px-1.5 py-0.2 rounded border border-emerald-200">
                    ✓ Selesai
                  </span>
                ) : (
                  <span className="w-2 h-2 rounded-full bg-slate-300" title="Belum Dipelajari" />
                )}
              </button>

              {/* Tab 2: Tugas */}
              <button
                type="button"
                onClick={() => handleTabChange("tugas")}
                className={`pb-2.5 px-3.5 text-xs font-bold transition-all border-b-2 flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                  activeTab === "tugas"
                    ? "border-blue-600 text-blue-700 bg-white rounded-t-lg shadow-2xs pt-2"
                    : "border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300 pt-2"
                }`}
              >
                <Upload className="w-4 h-4 text-blue-600 shrink-0" />
                <span>Tugas</span>
                {activeItem.isSubmitted ? (
                  activeItem.submission?.grade !== null && activeItem.submission?.grade !== undefined ? (
                    <span className="text-[10px] bg-blue-100 text-blue-700 px-1.5 py-0.2 rounded font-extrabold border border-blue-200">
                      Nilai: {activeItem.submission.grade}
                    </span>
                  ) : (
                    <span className="text-[10px] bg-emerald-100 text-emerald-700 px-1.5 py-0.2 rounded font-bold border border-emerald-200">
                      ✓ Terkumpul
                    </span>
                  )
                ) : (
                  <span className="text-[10px] bg-amber-100 text-amber-700 px-1.5 py-0.2 rounded font-bold border border-amber-200">
                    Belum Kumpul
                  </span>
                )}
              </button>

              {/* Tab 3: Diskusi */}
              <button
                type="button"
                onClick={() => handleTabChange("diskusi")}
                className={`pb-2.5 px-3.5 text-xs font-bold transition-all border-b-2 flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                  activeTab === "diskusi"
                    ? "border-blue-600 text-blue-700 bg-white rounded-t-lg shadow-2xs pt-2"
                    : "border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300 pt-2"
                }`}
              >
                <MessageSquare className="w-4 h-4 text-indigo-600 shrink-0" />
                <span>Diskusi</span>
                {(activeItem.discussionReplies?.length || 0) > 0 && (
                  <span className="text-[10px] bg-indigo-100 text-indigo-700 px-1.5 py-0.2 rounded-full font-bold">
                    {activeItem.discussionReplies.length}
                  </span>
                )}
              </button>
            </div>

            {/* Modal Body: Active Tab Content */}
            <div className="p-6 overflow-y-auto space-y-5 text-xs font-sans flex-1">
              {/* TAB 1: MODUL MATERI */}
              {activeTab === "materi" && (
                <div className="space-y-5">
                  {/* Media Viewer */}
                  {activeItem.materialType === "VIDEO_YOUTUBE" && getEmbedUrl(activeItem.youtubeUrl) ? (
                    <div className="rounded-xl overflow-hidden border border-slate-200 shadow-xs bg-black aspect-video max-h-[380px] w-full">
                      <iframe
                        src={getEmbedUrl(activeItem.youtubeUrl)!}
                        title={activeItem.title}
                        className="w-full h-full border-0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    </div>
                  ) : (
                    <div className="p-5 rounded-2xl border border-slate-200 bg-slate-50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-blue-600 shadow-2xs">
                          {activeItem.materialType === "PDF" ? (
                            <FileText className="w-6 h-6 text-rose-600" />
                          ) : (
                            <Presentation className="w-6 h-6 text-amber-600" />
                          )}
                        </div>
                        <div>
                          <span className="text-[10px] font-bold uppercase text-slate-500 block">
                            {activeItem.materialType === "PDF" ? "Modul Bacaan PDF" : "Slide Materi PPT"}
                          </span>
                          <p className="font-bold text-slate-900 text-sm">{activeItem.title}</p>
                          <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                            {activeItem.fileUrl || "/uploads/modul_materi.pdf"}
                          </p>
                        </div>
                      </div>

                      <Button
                        size="sm"
                        asChild
                        className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs h-9 px-4 rounded-xl cursor-pointer shadow-2xs"
                      >
                        <a href={activeItem.fileUrl || "#"} target="_blank" rel="noopener noreferrer">
                          <ExternalLink className="w-3.5 h-3.5 mr-1" /> Buka / Unduh Berkas
                        </a>
                      </Button>
                    </div>
                  )}

                  {/* Ringkasan Materi */}
                  <div className="p-4 rounded-xl bg-blue-50/50 border border-blue-100 space-y-1.5">
                    <span className="font-bold text-blue-900 uppercase tracking-wider text-[11px]">
                      Petunjuk & Silabus Materi:
                    </span>
                    <p className="text-slate-700 leading-relaxed whitespace-pre-line text-xs">
                      {activeItem.description}
                    </p>
                  </div>

                  {/* Status & Action */}
                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-700">Status Belajar Anda:</span>
                      {activeItem.isRead ? (
                        <span className="text-emerald-700 font-bold bg-emerald-100 px-2 py-0.5 rounded text-xs flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Sudah Dipelajari
                        </span>
                      ) : (
                        <span className="text-slate-500 bg-slate-200 px-2 py-0.5 rounded text-xs font-semibold">
                          Belum Ditandai
                        </span>
                      )}
                    </div>

                    {!activeItem.isRead && (
                      <Button
                        size="sm"
                        disabled={isMarkingRead}
                        onClick={() => handleMarkAsRead(activeItem)}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs h-8.5 px-3.5 cursor-pointer shadow-2xs"
                      >
                        ✓ Tandai Sudah Dipelajari
                      </Button>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 2: PENGUMPULAN TUGAS */}
              {activeTab === "tugas" && (
                <div className="space-y-4">
                  <div className="p-5 rounded-2xl border border-slate-200 bg-slate-50 space-y-4">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 pb-3 border-b border-slate-200">
                      <div>
                        <h4 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                          <Upload className="w-4 h-4 text-blue-600" /> Form Pengumpulan Tugas Siswa
                        </h4>
                        {activeItem.teacherName && (
                          <p className="text-[11px] text-slate-600 mt-1 flex items-center gap-1.5">
                            <span className="text-blue-600 font-bold">👨‍🏫 Dinilai oleh:</span>
                            <span className="font-semibold text-slate-800">{activeItem.teacherName}</span>
                            <span className="text-slate-400">({activeItem.subject})</span>
                          </p>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {activeItem.isSubmitted ? (
                          activeItem.submission?.grade !== null && activeItem.submission?.grade !== undefined ? (
                            <span className="text-blue-700 font-extrabold bg-blue-100 px-2.5 py-0.5 rounded text-xs border border-blue-200">
                              ✓ Sudah Dinilai: {activeItem.submission.grade}/100
                            </span>
                          ) : (
                            <span className="text-emerald-700 font-bold bg-emerald-100 px-2.5 py-0.5 rounded text-xs border border-emerald-200">
                              ✓ Sudah Dikumpulkan (Menunggu Penilaian Guru)
                            </span>
                          )
                        ) : (
                          <span className="text-amber-700 font-bold bg-amber-100 px-2.5 py-0.5 rounded text-xs border border-amber-200">
                            • Belum Mengumpulkan
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Jika Sudah Dikumpulkan, Tampilkan Status Kiriman Sebelumnya */}
                    {activeItem.isSubmitted && activeItem.submission && (
                      <div className="p-3.5 bg-white rounded-xl border border-slate-200 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">
                            Berkas Tugas yang Telah Dikirim:
                          </span>
                          <span className="text-[10px] text-slate-400 font-medium">
                            {new Date(activeItem.submission.submittedAt).toLocaleDateString("id-ID", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>

                        <div className="flex flex-col sm:flex-row flex-wrap gap-2">
                          {/* File Document Link jika ada */}
                          {(activeItem.submission.filePath || (activeItem.submission.fileUrl && !activeItem.submission.fileUrl.startsWith("http"))) && (
                            <a
                              href={activeItem.submission.filePath || activeItem.submission.fileUrl || undefined}
                              target="_blank"
                              rel="noreferrer"
                              download
                              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-blue-50 border border-blue-200 text-blue-700 text-xs font-semibold hover:bg-blue-100 transition-colors"
                            >
                              <FileText className="w-4 h-4 text-blue-600 shrink-0" />
                              <span className="truncate max-w-[200px]">
                                {activeItem.submission.fileName || "Dokumen Tugas Terunggah"}
                              </span>
                              <Download className="w-3.5 h-3.5 ml-1 text-blue-500 shrink-0" />
                            </a>
                          )}

                          {/* URL Link jika ada */}
                          {activeItem.submission.fileUrl && activeItem.submission.fileUrl.startsWith("http") && (
                            <a
                              href={activeItem.submission.fileUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-blue-600 text-xs font-semibold hover:bg-slate-100 transition-colors"
                            >
                              <LinkIcon className="w-4 h-4 text-slate-500 shrink-0" />
                              <span className="truncate max-w-[240px]">{activeItem.submission.fileUrl}</span>
                              <ExternalLink className="w-3.5 h-3.5 ml-1 text-slate-400 shrink-0" />
                            </a>
                          )}
                        </div>

                        {activeItem.submission.notes && (
                          <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-600">
                            <span className="font-semibold text-slate-700">Catatan Anda: </span>
                            {activeItem.submission.notes}
                          </div>
                        )}
                      </div>
                    )}

                    <form onSubmit={handleSubmitTask} className="space-y-4 pt-1">
                      {/* 1. Drag and Drop File Upload Area */}
                      <div className="space-y-1.5">
                        <label className="font-bold text-slate-700 text-[11px] flex items-center justify-between">
                          <span>
                            Upload Dokumen Tugas (.pdf, .doc, .docx, .xls, .xlsx, .zip):
                          </span>
                          <span className="text-[10px] text-slate-400 font-normal">Maks. 5 MB</span>
                        </label>

                        {/* Hidden File Input */}
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept=".pdf,.doc,.docx,.xls,.xlsx,.zip"
                          onChange={handleFileChange}
                          className="hidden"
                          id="task-file-input"
                        />

                        {/* Drop Zone / Selected File Card */}
                        {!selectedFile ? (
                          <div
                            onDragOver={handleDragOver}
                            onDragLeave={handleDragLeave}
                            onDrop={handleDrop}
                            onClick={() => fileInputRef.current?.click()}
                            className={`border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-all ${
                              isDragging
                                ? "border-blue-500 bg-blue-50/70 shadow-inner"
                                : "border-slate-300 bg-white hover:border-blue-400 hover:bg-slate-50/70"
                            }`}
                          >
                            <div className="flex flex-col items-center gap-2">
                              <div className="w-10 h-10 rounded-full bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600">
                                <UploadCloud className="w-5 h-5" />
                              </div>
                              <div>
                                <p className="text-xs font-semibold text-slate-700">
                                  Tarik & letakkan file di sini, atau{" "}
                                  <span className="text-blue-600 underline font-bold">pilih berkas</span>
                                </p>
                                <p className="text-[10px] text-slate-400 mt-0.5">
                                  Format yang didukung: PDF, Word (DOC/DOCX), Excel (XLS/XLSX), ZIP (Maks. 5MB)
                                </p>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div className="p-3 bg-white rounded-xl border border-blue-200 flex items-center justify-between gap-3 shadow-2xs">
                            <div className="flex items-center gap-3 overflow-hidden">
                              <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 border border-blue-200 flex items-center justify-center shrink-0">
                                <FileText className="w-5 h-5" />
                              </div>
                              <div className="truncate">
                                <p className="font-bold text-slate-800 text-xs truncate">
                                  {selectedFile.name}
                                </p>
                                <p className="text-[10px] text-slate-400">
                                  {formatFileSize(selectedFile.size)} • Siap diunggah
                                </p>
                              </div>
                            </div>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={handleRemoveFile}
                              className="text-slate-400 hover:text-rose-600 hover:bg-rose-50 h-8 w-8 p-0 rounded-lg cursor-pointer"
                              title="Hapus file terpilih"
                            >
                              <X className="w-4 h-4" />
                            </Button>
                          </div>
                        )}

                        {/* Error Message */}
                        {fileError && (
                          <div className="flex items-center gap-2 text-rose-600 bg-rose-50 p-2.5 rounded-lg border border-rose-200 text-xs">
                            <AlertCircle className="w-4 h-4 shrink-0" />
                            <span>{fileError}</span>
                          </div>
                        )}
                      </div>

                      {/* Divider */}
                      <div className="relative flex py-1 items-center">
                        <div className="flex-grow border-t border-slate-200"></div>
                        <span className="flex-shrink mx-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                          Atau / Tambahan Tautan URL
                        </span>
                        <div className="flex-grow border-t border-slate-200"></div>
                      </div>

                      {/* 2. Link Input */}
                      <div className="space-y-1">
                        <label className="font-bold text-slate-700 text-[11px] block">
                          Tautan Berkas Tugas (Google Drive / GitHub / URL Dokumen):
                        </label>
                        <div className="relative">
                          <LinkIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <Input
                            type="url"
                            placeholder="https://drive.google.com/... atau https://github.com/..."
                            value={submissionUrl}
                            onChange={(e) => setSubmissionUrl(e.target.value)}
                            className="h-10 pl-9 text-xs bg-white border-slate-300 font-medium"
                          />
                        </div>
                        <p className="text-[10px] text-slate-400">
                          *Boleh diisi tautan saja, file saja, atau keduanya.
                        </p>
                      </div>

                      {/* 3. Notes Input */}
                      <div className="space-y-1">
                        <label className="font-bold text-slate-700 text-[11px] block">
                          Catatan Pengumpulan / Komentar untuk Guru (Opsional):
                        </label>
                        <Input
                          type="text"
                          placeholder="Contoh: Sudah selesai dikerjakan sesuai petunjuk modul..."
                          value={submissionNotes}
                          onChange={(e) => setSubmissionNotes(e.target.value)}
                          className="h-9 text-xs bg-white border-slate-300 font-medium"
                        />
                      </div>

                      {/* Submit Button */}
                      <div className="flex justify-end pt-1">
                        <Button
                          type="submit"
                          disabled={isSubmittingTask}
                          className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs h-9 px-5 rounded-xl cursor-pointer shadow-sm"
                        >
                          {isSubmittingTask
                            ? "Mengunggah & Menyimpan..."
                            : activeItem.isSubmitted
                            ? "Perbarui Kiriman Tugas"
                            : "Kirim Jawaban Tugas"}
                        </Button>
                      </div>
                    </form>
                  </div>
                </div>
              )}

              {/* TAB 3: FORUM DISKUSI */}
              {activeTab === "diskusi" && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between pb-1 border-b border-slate-100">
                    <div>
                      <h4 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                        <MessageSquare className="w-4 h-4 text-indigo-600" /> Forum Diskusi Bersama Guru & Teman Kelas
                      </h4>
                      {activeItem.teacherName && (
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Dipandu oleh Pengajar: <span className="font-semibold text-slate-700">{activeItem.teacherName}</span>
                        </p>
                      )}
                    </div>
                    <span className="text-[11px] text-slate-500 font-medium">
                      {(activeItem.discussionReplies || []).length} Pesan
                    </span>
                  </div>

                  <div className="border border-slate-200 rounded-2xl p-4 bg-slate-50/50">
                    <DiscussionBoard
                      assignmentId={activeItem.id}
                      currentUserId={currentUserId}
                      currentUserName={currentUserName}
                      currentUserRole="student"
                      replies={activeItem.discussionReplies || []}
                      pathToRevalidate="/student/study-room"
                      onReplyAdded={(newReply) => {
                        setActiveItem((prev) =>
                          prev
                            ? {
                                ...prev,
                                discussionReplies: [...(prev.discussionReplies || []), newReply],
                              }
                            : null
                        );
                        setStudyItems((prev) =>
                          prev.map((item) =>
                            item.id === activeItem.id
                              ? {
                                  ...item,
                                  discussionReplies: [...(item.discussionReplies || []), newReply],
                                }
                              : item
                          )
                        );
                      }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

