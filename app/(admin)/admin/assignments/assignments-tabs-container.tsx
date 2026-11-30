"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Plus, Clock, CalendarDays, BookOpen, Users, ClipboardList, Sparkles } from "lucide-react";
import { AssignmentRowActions } from "./assignment-row-actions";
import { ClassFilter } from "./class-filter";
import { MaterialsTabView } from "./materials-tab-view";
import { LearningMaterialItem } from "./materials-types";

interface SerializedAssignment {
  id: string;
  title: string;
  targetClass: string | null;
  deadline: string;
  created_at: string;
  learningMaterials?: Array<{
    id: string;
    title: string;
    meeting_number: string;
    material_type: string;
  }>;
}

interface AssignmentsTabsContainerProps {
  assignments: SerializedAssignment[];
  initialMaterials: LearningMaterialItem[];
  availableAssignments: Array<{ id: string; title: string; targetClass?: string | null }>;
}

export function AssignmentsTabsContainer({
  assignments,
  initialMaterials,
  availableAssignments,
}: AssignmentsTabsContainerProps) {
  const [activeTab, setActiveTab] = useState<"assignments" | "materials">("assignments");

  return (
    <div className="space-y-6">
      {/* Header Utama EduRafli */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-5 border-b border-slate-100">
          <div>
            <h2 className="text-2xl font-bold text-slate-800 tracking-tight">Manajemen Tugas & Pembelajaran</h2>
            <p className="text-slate-600 text-sm mt-1">
              Rancang tugas belajar terstruktur, publikasikan E-Modul materi, dan pantau progres capaian belajar siswa.
            </p>
          </div>
        </div>

        {/* Dual-Tab Navigation Bar */}
        <div className="flex items-center gap-3 pt-4">
          <button
            type="button"
            onClick={() => setActiveTab("assignments")}
            className={`flex items-center gap-2.5 px-5 py-2.5 rounded-xl text-sm font-bold transition-all cursor-pointer ${
              activeTab === "assignments"
                ? "bg-blue-600 text-white shadow-md shadow-blue-500/20"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900"
            }`}
          >
            <ClipboardList className="w-4 h-4" />
            <span>📋 Daftar Tugas Belajar ({assignments.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("materials")}
            className={`flex items-center gap-2.5 px-5 py-2.5 rounded-xl text-sm font-bold transition-all cursor-pointer ${
              activeTab === "materials"
                ? "bg-blue-600 text-white shadow-md shadow-blue-500/20"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900"
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>📚 E-Modul & Silabus Materi ({initialMaterials.length})</span>
          </button>
        </div>
      </div>

      {/* Konten Berdasarkan Tab yang Dipilih */}
      {activeTab === "assignments" ? (
        <div className="space-y-6">
          {/* Action Bar Khusus Tugas */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-4.5 rounded-2xl shadow-sm border border-slate-200">
            <div>
              <h3 className="text-base font-bold text-slate-800">Daftar Tugas Aktif</h3>
              <p className="text-xs text-slate-500">Filter kelas dan kelola tugas belajar siswa.</p>
            </div>
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <ClassFilter />
              <Button
                asChild
                className="flex items-center justify-center gap-2 bg-blue-600 text-white hover:bg-blue-700 rounded-lg transition-colors shadow-sm px-5 py-2.5 h-10 text-sm font-medium whitespace-nowrap cursor-pointer"
              >
                <Link href="/admin/assignments/create">
                  <Plus className="w-4 h-4" />
                  <span className="hidden sm:inline">Buat Tugas Baru</span>
                  <span className="sm:hidden">Buat Tugas</span>
                </Link>
              </Button>
            </div>
          </div>

          {/* Grid Card Tugas (Persis Desain & Tombol Lama) */}
          {assignments.length === 0 ? (
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-12 flex flex-col items-center justify-center text-center">
              <BookOpen className="w-12 h-12 text-slate-300 mb-4" />
              <h3 className="text-lg font-bold text-slate-800 mb-1">Belum Ada Tugas</h3>
              <p className="text-slate-500 mb-6">Anda belum membuat tugas apa pun untuk siswa pada kelas ini.</p>
              <Button asChild variant="outline" className="text-blue-600 border-blue-200 hover:bg-blue-50">
                <Link href="/admin/assignments/create">Buat Tugas Pertama</Link>
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {assignments.map((assignment) => {
                const targetClasses = assignment.targetClass ? assignment.targetClass.split(",").map((c) => c.trim()) : [];
                const displayClass =
                  targetClasses.length > 2
                    ? `${targetClasses.length} Kelas`
                    : targetClasses.length > 0
                    ? targetClasses.join(", ")
                    : "Semua Kelas";

                const deadlineDate = new Date(assignment.deadline);
                const createdDate = new Date(assignment.created_at);

                return (
                  <div
                    key={assignment.id}
                    className="bg-white rounded-2xl shadow-sm border border-gray-200 hover:shadow-md transition-all flex flex-col h-full group"
                  >
                    <div className="pt-5 px-5">
                      <h3 className="text-lg font-bold text-slate-800 line-clamp-2 leading-tight group-hover:text-blue-700 transition-colors">
                        {assignment.title}
                      </h3>
                    </div>

                    <div className="flex flex-col gap-3 px-5 py-4 mt-2">
                      <div className="flex items-start gap-2.5 text-sm text-slate-500">
                        <Users className="w-4 h-4 mt-0.5 text-indigo-400 shrink-0" />
                        <div>
                          <span className="block font-medium text-slate-700 text-xs uppercase tracking-wider mb-0.5">
                            Tujuan Kelas
                          </span>
                          <span>{displayClass}</span>
                        </div>
                      </div>
                      <div className="flex items-start gap-2.5 text-sm text-slate-500">
                        <Clock className="w-4 h-4 mt-0.5 text-rose-400 shrink-0" />
                        <div>
                          <span className="block font-medium text-slate-700 text-xs uppercase tracking-wider mb-0.5">
                            Tenggat Waktu
                          </span>
                          <span>
                            {deadlineDate.toLocaleString("id-ID", {
                              day: "numeric",
                              month: "long",
                              year: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-start gap-2.5 text-sm text-slate-500">
                        <CalendarDays className="w-4 h-4 mt-0.5 text-blue-400 shrink-0" />
                        <div>
                          <span className="block font-medium text-slate-700 text-xs uppercase tracking-wider mb-0.5">
                            Dibuat Pada
                          </span>
                          <span>
                            {createdDate.toLocaleDateString("id-ID", {
                              day: "numeric",
                              month: "long",
                              year: "numeric",
                            })}
                          </span>
                        </div>
                      </div>

                      {/* Badge Elegan jika Tugas terhubung dengan E-Modul Materi */}
                      {assignment.learningMaterials && assignment.learningMaterials.length > 0 && (
                        <div className="mt-1 pt-2.5 border-t border-slate-100 flex items-center gap-1.5 text-[11px] text-blue-700 bg-blue-50/80 px-2.5 py-1.5 rounded-lg border border-blue-200">
                          <BookOpen className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                          <span className="truncate font-semibold">
                            📘 Terhubung dengan E-Modul {assignment.learningMaterials[0].meeting_number}
                          </span>
                        </div>
                      )}
                    </div>

                    <AssignmentRowActions assignmentId={assignment.id} />
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* Tab 2: E-Modul & Silabus Materi */
        <MaterialsTabView
          initialMaterials={initialMaterials}
          availableAssignments={availableAssignments}
        />
      )}
    </div>
  );
}
