"use client";

import { useState, useMemo } from "react";
import {
  BookOpen, Plus, Search, Filter, FileText, Presentation,
  ExternalLink, Users, Sparkles, Layers, Eye,
  Pencil, Trash2, Loader2, CheckCircle2, Clock
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LearningMaterialItem } from "./materials-types";
import { YoutubeIcon } from "./youtube-icon";
import { MaterialFormModal } from "./material-form-modal";
import { MaterialPreviewModal } from "./material-preview-modal";
import Swal from "sweetalert2";
import withReactContent from "sweetalert2-react-content";
import { toast } from "sonner";

const MySwal = withReactContent(Swal);

interface MaterialsTabViewProps {
  initialMaterials: LearningMaterialItem[];
  availableAssignments: Array<{ id: string; title: string; targetClass?: string | null }>;
}

export function MaterialsTabView({
  initialMaterials,
  availableAssignments,
}: MaterialsTabViewProps) {
  const [materials, setMaterials] = useState<LearningMaterialItem[]>(initialMaterials);
  const [targetClassFilter, setTargetClassFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("Semua");
  const [search, setSearch] = useState("");

  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [materialToEdit, setMaterialToEdit] = useState<LearningMaterialItem | null>(null);

  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
  const [selectedMaterialForPreview, setSelectedMaterialForPreview] = useState<LearningMaterialItem | null>(null);

  const [isDeletingId, setIsDeletingId] = useState<string | null>(null);

  // Reload materials from API
  const refreshMaterials = async () => {
    try {
      const res = await fetch("/api/admin/materials");
      const data = await res.json();
      if (data.success) {
        setMaterials(data.materials);
      }
    } catch (err) {
      console.error("Refresh materials error:", err);
    }
  };

  // Filtered materials
  const filteredMaterials = useMemo(() => {
    return materials.filter((m) => {
      // Class filter
      if (targetClassFilter !== "ALL") {
        const normTarget = targetClassFilter.toLowerCase().replace(/[\s-_]/g, "");
        const normMatClass = (m.target_class || "").toLowerCase().replace(/[\s-_]/g, "");
        if (!normMatClass.includes(normTarget) && !normTarget.includes(normMatClass)) {
          return false;
        }
      }

      // Type filter
      if (typeFilter !== "Semua") {
        if (typeFilter === "PDF" && m.material_type !== "PDF") return false;
        if (typeFilter === "PPT" && m.material_type !== "PPT") return false;
        if (typeFilter === "VIDEO" && m.material_type !== "VIDEO_YOUTUBE") return false;
      }

      // Search filter
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchTitle = m.title.toLowerCase().includes(q);
        const matchSubject = m.subject_name.toLowerCase().includes(q);
        const matchDesc = m.description.toLowerCase().includes(q);
        if (!matchTitle && !matchSubject && !matchDesc) return false;
      }

      return true;
    });
  }, [materials, targetClassFilter, typeFilter, search]);

  // Handle Delete Material
  const handleDeleteMaterial = (mat: LearningMaterialItem) => {
    MySwal.fire({
      title: "Hapus Modul Materi?",
      text: `Modul "${mat.title}" beserta data progres baca siswa akan dihapus permanen.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      cancelButtonColor: "#3085d6",
      confirmButtonText: "Ya, Hapus!",
      cancelButtonText: "Batal",
    }).then(async (result) => {
      if (result.isConfirmed) {
        setIsDeletingId(mat.id);
        try {
          const res = await fetch(`/api/admin/materials/${mat.id}`, {
            method: "DELETE",
          });
          const data = await res.json();
          if (!res.ok || !data.success) {
            throw new Error(data.error || "Gagal menghapus materi");
          }

          toast.success("Modul materi berhasil dihapus!");
          await refreshMaterials();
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
      {/* 1. Filter & Action Bar */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
        <div>
          <h3 className="text-lg font-bold text-slate-800 tracking-tight flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-blue-600" />
            E-Modul & Silabus Pembelajaran ({filteredMaterials.length})
          </h3>
          <p className="text-slate-500 text-xs mt-0.5">
            Publikasikan bahan ajar terstruktur dan pantau siswa yang telah mempelajari materi.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
          {/* Search */}
          <div className="relative w-full sm:w-52">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <Input
              placeholder="Cari modul atau topik..."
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
            <option value="ALL">Semua Kelas</option>
            <option value="XII - IPA 1">XII - IPA 1</option>
            <option value="X - IPA 1">X - IPA 1</option>
            <option value="X - IPA 2">X - IPA 2</option>
            <option value="X - IPA 3">X - IPA 3</option>
            <option value="XI - IPS 2">XI - IPS 2</option>
            <option value="XII - IPS 3">XII - IPS 3</option>
          </select>

          {/* Filter Tipe Materi */}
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

          {/* Button Upload Baru */}
          <Button
            size="sm"
            onClick={() => {
              setMaterialToEdit(null);
              setIsFormModalOpen(true);
            }}
            className="h-9.5 px-4 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white cursor-pointer shadow-sm ml-auto sm:ml-0"
          >
            <Plus className="w-4 h-4 mr-1.5" /> + Upload E-Modul Baru
          </Button>
        </div>
      </div>

      {/* 2. Grid Cards E-Modul */}
      {filteredMaterials.length === 0 ? (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-12 flex flex-col items-center justify-center text-center">
          <BookOpen className="w-12 h-12 text-slate-300 mb-3" />
          <h3 className="text-base font-bold text-slate-800 mb-1">Belum Ada E-Modul Ditemukan</h3>
          <p className="text-slate-500 text-xs mb-5">
            Belum ada materi pembelajaran yang cocok dengan filter atau pencarian Anda.
          </p>
          <Button
            size="sm"
            onClick={() => {
              setMaterialToEdit(null);
              setIsFormModalOpen(true);
            }}
            className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
          >
            <Plus className="w-4 h-4 mr-1.5" /> Upload E-Modul Pertama
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filteredMaterials.map((mat) => {
            const stats = mat.stats || {
              totalStudents: 4,
              readStudentsCount: 0,
              progressPercentage: 0,
            };

            return (
              <div
                key={mat.id}
                className="bg-white rounded-2xl shadow-sm border border-slate-200 hover:shadow-md hover:border-blue-300 transition-all flex flex-col justify-between group overflow-hidden"
              >
                {/* Card Top Section */}
                <div className="p-5 space-y-3.5">
                  {/* Badge Header Row */}
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                      {mat.meeting_number}
                    </span>

                    {mat.material_type === "VIDEO_YOUTUBE" ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-red-50 text-red-700 border border-red-200">
                        <YoutubeIcon className="w-3 h-3 text-red-600" /> Video YouTube
                      </span>
                    ) : mat.material_type === "PPT" ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                        <Presentation className="w-3 h-3 text-amber-600" /> Slide PPT
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                        <FileText className="w-3 h-3 text-rose-600" /> Modul PDF
                      </span>
                    )}
                  </div>

                  {/* Subject & Title */}
                  <div>
                    <span className="block text-[11px] font-bold text-indigo-700 uppercase tracking-wider mb-1">
                      {mat.subject_name}
                    </span>
                    <h4 className="text-base font-bold text-slate-900 group-hover:text-blue-700 transition-colors line-clamp-2 leading-snug">
                      {mat.title}
                    </h4>
                  </div>

                  {/* Target Class Info */}
                  <div className="flex items-center gap-2 text-xs text-slate-500 pt-1">
                    <Users className="w-4 h-4 text-slate-400 shrink-0" />
                    <span className="text-[11px]">
                      Tujuan: <strong className="text-slate-800">{mat.target_class}</strong>
                    </span>
                  </div>

                  {/* Description preview */}
                  <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                    {mat.description}
                  </p>

                  {/* Related Assignment Badge (If Any) */}
                  {mat.assignment && (
                    <div className="p-2 rounded-lg bg-indigo-50/60 border border-indigo-100 flex items-center gap-1.5 text-[11px] text-indigo-900">
                      <Sparkles className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                      <span className="truncate">
                        Tugas: <strong>{mat.assignment.title}</strong>
                      </span>
                    </div>
                  )}

                  {/* Progress Bar Siswa Membaca */}
                  <div className="space-y-1.5 pt-2 border-t border-slate-100">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-slate-600">Progres Baca Siswa</span>
                      <span className="font-bold text-emerald-700">
                        {stats.readStudentsCount}/{stats.totalStudents} Siswa ({stats.progressPercentage}%)
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-emerald-500 h-full rounded-full transition-all duration-300"
                        style={{ width: `${stats.progressPercentage}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Card Actions Bottom */}
                <div className="p-3.5 bg-slate-50/70 border-t border-slate-100 flex items-center justify-between gap-1.5">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setSelectedMaterialForPreview(mat);
                      setIsPreviewModalOpen(true);
                    }}
                    className="h-8.5 px-3 text-xs font-bold text-blue-700 bg-white hover:bg-blue-50 border-blue-200 cursor-pointer shadow-2xs flex-1 justify-center"
                  >
                    <Eye className="w-3.5 h-3.5 mr-1 text-blue-600" /> Preview & Progres
                  </Button>

                  <Button
                    size="icon"
                    variant="outline"
                    onClick={() => {
                      setMaterialToEdit(mat);
                      setIsFormModalOpen(true);
                    }}
                    className="h-8.5 w-8.5 text-amber-600 border-amber-200 hover:bg-amber-50 cursor-pointer shadow-2xs shrink-0"
                    title="Edit Modul Materi"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </Button>

                  <Button
                    size="icon"
                    variant="outline"
                    disabled={isDeletingId === mat.id}
                    onClick={() => handleDeleteMaterial(mat)}
                    className="h-8.5 w-8.5 text-rose-600 border-rose-200 hover:bg-rose-50 cursor-pointer shadow-2xs shrink-0"
                    title="Hapus Modul Materi"
                  >
                    {isDeletingId === mat.id ? (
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

      {/* Modals */}
      <MaterialFormModal
        isOpen={isFormModalOpen}
        onClose={() => setIsFormModalOpen(false)}
        materialToEdit={materialToEdit}
        availableAssignments={availableAssignments}
        onSaved={refreshMaterials}
      />

      <MaterialPreviewModal
        isOpen={isPreviewModalOpen}
        onClose={() => setIsPreviewModalOpen(false)}
        material={selectedMaterialForPreview}
        onProgressUpdated={refreshMaterials}
      />
    </div>
  );
}
