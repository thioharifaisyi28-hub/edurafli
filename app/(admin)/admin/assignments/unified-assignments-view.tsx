"use client";

import { useState, useMemo, useEffect } from "react";
import {
  BookOpen, Plus, Search, FileText, Presentation, Users, Clock,
  Eye, Pencil, Trash2, Loader2, Award, Sparkles, Filter
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { UnifiedLearningItem } from "./unified-types";
import { UnifiedWorkspaceModal } from "./unified-workspace-modal";
import { UnifiedCreateModal } from "./unified-create-modal";
import { YoutubeIcon } from "./youtube-icon";
import Swal from "sweetalert2";
import withReactContent from "sweetalert2-react-content";
import { toast } from "sonner";

const MySwal = withReactContent(Swal);

export interface TeacherProfileProp {
  id: string;
  name: string;
  subjects: string[];
  assignedClasses: string[];
}

interface UnifiedAssignmentsViewProps {
  initialItems: UnifiedLearningItem[];
  currentUserId?: string;
  teacherProfile?: TeacherProfileProp;
}

export function UnifiedAssignmentsView({ initialItems, currentUserId, teacherProfile }: UnifiedAssignmentsViewProps) {
  const [items, setItems] = useState<UnifiedLearningItem[]>(initialItems);
  const [targetClassFilter, setTargetClassFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("Semua");
  const [search, setSearch] = useState("");

  const availableClasses = teacherProfile?.assignedClasses?.length
    ? teacherProfile.assignedClasses
    : [
        "XII - IPA 1", "X - IPA 1", "X - IPA 2", "X - IPA 3",
        "XI - IPS 2", "XII - IPS 3", "XI - IPA 1", "XI - IPA 2"
      ];

  const [selectedItemForWorkspace, setSelectedItemForWorkspace] = useState<UnifiedLearningItem | null>(null);
  const [isWorkspaceOpen, setIsWorkspaceOpen] = useState(false);

  const [itemToEdit, setItemToEdit] = useState<UnifiedLearningItem | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  const [isDeletingId, setIsDeletingId] = useState<string | null>(null);

  // Open modal if redirected with ?create=true
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("create") === "true" || params.get("openCreate") === "true") {
        setIsCreateModalOpen(true);
      }
    }
  }, []);

  // Reload data from backend API
  const refreshItems = async () => {
    try {
      const res = await fetch("/api/admin/unified-assignments");
      const data = await res.json();
      if (data.success) {
        setItems(data.items);
        // If workspace is open, update selected item too
        if (selectedItemForWorkspace) {
          const updated = data.items.find((x: UnifiedLearningItem) => x.id === selectedItemForWorkspace.id);
          if (updated) setSelectedItemForWorkspace(updated);
        }
      }
    } catch (err) {
      console.error("Refresh unified items error:", err);
    }
  };

  // Filtered Items
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      // 1. Class filter
      if (targetClassFilter !== "ALL") {
        const normTarget = targetClassFilter.toLowerCase().replace(/[\s-_]/g, "");
        const normItemClass = (item.targetClass || "").toLowerCase().replace(/[\s-_]/g, "");
        if (!normItemClass.includes(normTarget) && !normTarget.includes(normItemClass)) {
          return false;
        }
      }

      // 2. Type filter
      if (typeFilter !== "Semua") {
        if (typeFilter === "PDF" && item.materialType !== "PDF") return false;
        if (typeFilter === "PPT" && item.materialType !== "PPT") return false;
        if (typeFilter === "VIDEO" && item.materialType !== "VIDEO_YOUTUBE") return false;
      }

      // 3. Search query
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchTitle = item.title.toLowerCase().includes(q);
        const matchSubject = item.subject.toLowerCase().includes(q);
        const matchDesc = item.description.toLowerCase().includes(q);
        const matchClass = item.targetClass.toLowerCase().includes(q);
        if (!matchTitle && !matchSubject && !matchDesc && !matchClass) return false;
      }

      return true;
    });
  }, [items, targetClassFilter, typeFilter, search]);

  // Handle Delete
  const handleDeleteItem = (item: UnifiedLearningItem) => {
    MySwal.fire({
      title: "Hapus Modul & Tugas Pembelajaran?",
      text: `Modul "${item.title}" beserta data progres baca siswa dan penugasan terkait akan diarsipkan.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      cancelButtonColor: "#3085d6",
      confirmButtonText: "Ya, Hapus!",
      cancelButtonText: "Batal",
    }).then(async (result) => {
      if (result.isConfirmed) {
        setIsDeletingId(item.id);
        try {
          const res = await fetch(`/api/admin/unified-assignments/${item.id}`, {
            method: "DELETE",
          });
          const data = await res.json();
          if (!res.ok || !data.success) {
            throw new Error(data.error || "Gagal menghapus");
          }

          toast.success("Modul & tugas berhasil dihapus!");
          await refreshItems();
        } catch (err: any) {
          toast.error(err?.message || "Terjadi kesalahan saat menghapus");
        } finally {
          setIsDeletingId(null);
        }
      }
    });
  };

  return (
    <div className="space-y-6">
      {/* 1. Header Utama EduRafli */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        <h2 className="text-2xl font-bold text-slate-800 tracking-tight">
          Manajemen Tugas & Pembelajaran
        </h2>
        <p className="text-slate-600 text-sm mt-1">
          Kelola silabus materi, pantau keterbacaan e-modul, dan nilai penugasan siswa dalam satu alur terpadu.
        </p>
      </div>

      {/* 2. Control Bar Terpadu (Satu-satunya kontrol tanpa tab terpisah) */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
        <div>
          <h3 className="text-lg font-bold text-slate-800 tracking-tight flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-blue-600" />
            Modul Pembelajaran, Silabus & Penugasan Terpadu ({filteredItems.length})
          </h3>
          <p className="text-slate-500 text-xs mt-0.5">
            Satu tampilan terintegrasi untuk E-Modul, progres baca siswa, pengumpulan tugas, dan forum diskusi.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
          {/* Input Pencarian */}
          <div className="relative w-full sm:w-60">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <Input
              placeholder="Cari modul, mata pelajaran, atau topik..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-9.5 pl-8 text-xs bg-slate-50 border-slate-200 font-medium"
            />
          </div>

          {/* Filter Kelas */}
          <select
            value={targetClassFilter}
            onChange={(e) => setTargetClassFilter(e.target.value)}
            className="h-9.5 px-3 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 outline-none cursor-pointer"
          >
            <option value="ALL">{teacherProfile ? "Semua Kelas Ajar Saya" : "Semua Kelas"}</option>
            {availableClasses.map((cls) => (
              <option key={cls} value={cls}>{cls}</option>
            ))}
          </select>

          {/* Filter Tipe Konten */}
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="h-9.5 px-3 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 outline-none cursor-pointer"
          >
            <option value="Semua">Semua Tipe Konten</option>
            <option value="PDF">📄 Modul PDF</option>
            <option value="PPT">📊 Slide PPT</option>
            <option value="VIDEO">🎬 Video YouTube</option>
          </select>

          {/* Tombol Utama: + Buat Modul & Tugas Baru */}
          <Button
            size="sm"
            onClick={() => {
              setItemToEdit(null);
              setIsCreateModalOpen(true);
            }}
            className="h-9.5 px-4 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white cursor-pointer shadow-sm ml-auto sm:ml-0"
          >
            <Plus className="w-4 h-4 mr-1.5" /> + Buat Modul & Tugas Baru
          </Button>
        </div>
      </div>

      {/* 3. Grid Card Terpadu */}
      {filteredItems.length === 0 ? (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-12 flex flex-col items-center justify-center text-center">
          <BookOpen className="w-12 h-12 text-slate-300 mb-3" />
          <h3 className="text-base font-bold text-slate-800 mb-1">Belum Ada Modul & Tugas Ditemukan</h3>
          <p className="text-slate-500 text-xs mb-5">
            Belum ada item pembelajaran yang cocok dengan filter atau kata kunci pencarian Anda.
          </p>
          <Button
            size="sm"
            onClick={() => {
              setItemToEdit(null);
              setIsCreateModalOpen(true);
            }}
            className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
          >
            <Plus className="w-4 h-4 mr-1.5" /> Buat Modul & Tugas Pertama
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filteredItems.map((item) => {
            const deadlineDate = new Date(item.deadline);

            return (
              <div
                key={item.id}
                className="bg-white rounded-2xl shadow-sm border border-slate-200 hover:shadow-md hover:border-blue-300 transition-all flex flex-col justify-between group overflow-hidden"
              >
                {/* Bagian Atas Card */}
                <div className="p-5 space-y-3.5">
                  {/* Badge Header Row */}
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                      {item.meetingNumber}
                    </span>

                    {item.materialType === "VIDEO_YOUTUBE" ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-red-50 text-red-700 border border-red-200">
                        <YoutubeIcon className="w-3 h-3 text-red-600" /> Video YouTube
                      </span>
                    ) : item.materialType === "PPT" ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                        <Presentation className="w-3 h-3 text-amber-600" /> Slide PPT
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                        <FileText className="w-3 h-3 text-rose-600" /> Modul PDF
                      </span>
                    )}
                  </div>

                  {/* Mata Pelajaran & Judul */}
                  <div>
                    <div className="flex items-center justify-between gap-1 mb-1 flex-wrap">
                      <span className="text-[11px] font-bold text-indigo-700 uppercase tracking-wider">
                        {item.subject}
                      </span>
                      {item.teacherName && (
                        <span className="inline-flex items-center gap-1 text-[10.5px] font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded border border-slate-200" title={`Guru Pengajar: ${item.teacherName}`}>
                          <span>👨‍🏫</span>
                          <span className="truncate max-w-[170px]">{item.teacherName}</span>
                        </span>
                      )}
                    </div>
                    <h4 className="text-base font-bold text-slate-900 group-hover:text-blue-700 transition-colors line-clamp-2 leading-snug">
                      {item.title}
                    </h4>
                  </div>

                  {/* Info Kelas & Tenggat Waktu */}
                  <div className="space-y-1.5 pt-1 text-xs text-slate-500">
                    <div className="flex items-center gap-2">
                      <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="text-[11px]">
                        Tujuan Kelas: <strong className="text-slate-800">{item.targetClass}</strong>
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                      <span className="text-[11px]">
                        Tenggat Tugas:{" "}
                        <strong className="text-slate-800">
                          {deadlineDate.toLocaleString("id-ID", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </strong>
                      </span>
                    </div>
                  </div>

                  {/* Deskripsi Singkat */}
                  <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                    {item.description}
                  </p>

                  {/* 2 Indikator Progress Real-Time */}
                  <div className="space-y-2.5 pt-2 border-t border-slate-100">
                    {/* 1. Progres Baca Siswa */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-slate-600">Progres Baca Siswa</span>
                        <span className="font-bold text-emerald-700">
                          {item.readingStats.readStudentsCount}/{item.readingStats.totalStudents} Siswa ({item.readingStats.progressPercentage}%)
                        </span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                        <div
                          className="bg-emerald-500 h-full rounded-full transition-all duration-300"
                          style={{ width: `${item.readingStats.progressPercentage}%` }}
                        />
                      </div>
                    </div>

                    {/* 2. Pengumpulan Tugas & Nilai */}
                    <div className="flex items-center justify-between text-[11px] bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-100">
                      <span className="font-semibold text-slate-600 flex items-center gap-1">
                        <Award className="w-3.5 h-3.5 text-indigo-500" /> Pengumpulan:
                      </span>
                      <span className="font-bold text-indigo-700">
                        {item.submissionStats.submittedCount}/{item.submissionStats.totalStudents} Siswa ({item.submissionStats.gradedCount} Dinilai)
                      </span>
                    </div>
                  </div>
                </div>

                {/* Tombol Aksi di Bagian Bawah Card */}
                <div className="p-3 bg-slate-50/70 border-t border-slate-100 flex items-center justify-between gap-1.5">
                  {/* Tombol Utama */}
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setSelectedItemForWorkspace(item);
                      setIsWorkspaceOpen(true);
                    }}
                    className="h-9 px-2.5 text-xs font-bold text-blue-700 bg-white hover:bg-blue-50 border-blue-200 cursor-pointer shadow-2xs flex-1 justify-center whitespace-nowrap"
                  >
                    <BookOpen className="w-3.5 h-3.5 mr-1 text-blue-600" /> Buka Modul, Nilai & Diskusi
                  </Button>

                  {/* Tombol Edit Kuning */}
                  <Button
                    size="icon"
                    variant="outline"
                    onClick={() => {
                      setItemToEdit(item);
                      setIsCreateModalOpen(true);
                    }}
                    className="h-9 w-9 text-amber-600 border-amber-200 hover:bg-amber-50 cursor-pointer shadow-2xs shrink-0"
                    title="Edit Modul & Tugas"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </Button>

                  {/* Tombol Hapus Merah */}
                  <Button
                    size="icon"
                    variant="outline"
                    disabled={isDeletingId === item.id}
                    onClick={() => handleDeleteItem(item)}
                    className="h-9 w-9 text-rose-600 border-rose-200 hover:bg-rose-50 cursor-pointer shadow-2xs shrink-0"
                    title="Hapus Modul & Tugas"
                  >
                    {isDeletingId === item.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="w-3.5 h-3.5" />
                    )}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Workspace Modal (Preview Materi, Nilai Tugas & Diskusi) */}
      <UnifiedWorkspaceModal
        isOpen={isWorkspaceOpen}
        onClose={() => setIsWorkspaceOpen(false)}
        item={selectedItemForWorkspace}
        onDataChanged={refreshItems}
        currentUserId={currentUserId}
      />

      {/* Modal Form Buat / Edit Modul & Tugas */}
      <UnifiedCreateModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        itemToEdit={itemToEdit}
        onSaved={refreshItems}
        teacherProfile={teacherProfile}
      />
    </div>
  );
}
