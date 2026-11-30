"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, Users, FolderKanban } from "lucide-react";
import { Teacher, SubjectSummary, SubjectItem } from "./types";
import { SubjectCardsView } from "./subject-cards-view";
import { TeacherTableView } from "./teacher-table-view";
import { TeacherFilters } from "./teacher-filters";

interface TeachersClientContainerProps {
  initialTeachers: Teacher[];
  initialSubjectsSummary: SubjectSummary[];
  allSubjects: SubjectItem[];
  allClasses: string[];
  searchParams: {
    search?: string;
    status?: string;
    category?: string;
    kelas?: string;
    subject?: string;
  };
}

export function TeachersClientContainer({
  initialTeachers,
  initialSubjectsSummary,
  allSubjects,
  allClasses,
  searchParams,
}: TeachersClientContainerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // Mode Tampilan: default 'subjects' (Tampilan Per Mata Pelajaran)
  const [activeTab, setActiveTab] = useState<"subjects" | "all">("subjects");

  const [teachers, setTeachers] = useState<Teacher[]>(initialTeachers);
  const [subjectsSummary, setSubjectsSummary] = useState<SubjectSummary[]>(initialSubjectsSummary);
  const [selectedCategory, setSelectedCategory] = useState<string>(searchParams.category || "Semua");

  // Refresh data from API
  const handleRefresh = async () => {
    try {
      const url = new URL("/api/admin/teachers", window.location.origin);
      if (searchParams.search) url.searchParams.set("search", searchParams.search);
      if (searchParams.status) url.searchParams.set("status", searchParams.status);
      if (searchParams.category) url.searchParams.set("category", searchParams.category);
      if (searchParams.kelas) url.searchParams.set("kelas", searchParams.kelas);

      const res = await fetch(url.toString());
      const data = await res.json();
      if (data.success) {
        setTeachers(data.teachers);
        setSubjectsSummary(data.subjectsSummary);
      }
      startTransition(() => {
        router.refresh();
      });
    } catch (err) {
      console.error("Refresh teachers error:", err);
    }
  };

  return (
    <div className="space-y-6">
      {/* View Switcher Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab("subjects")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs transition-all cursor-pointer ${
            activeTab === "subjects"
              ? "bg-[#1e3a8a] text-white shadow-xs"
              : "bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50 border border-slate-200"
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>📖 Tampilan Per Mata Pelajaran</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("all")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs transition-all cursor-pointer ${
            activeTab === "all"
              ? "bg-[#1e3a8a] text-white shadow-xs"
              : "bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50 border border-slate-200"
          }`}
        >
          <Users className="w-4 h-4" />
          <span>👥 Semua Guru ({teachers.length})</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <TeacherFilters
        selectedCategory={selectedCategory}
        onCategoryChange={setSelectedCategory}
      />

      {/* Main View Content */}
      {activeTab === "subjects" ? (
        <SubjectCardsView subjects={subjectsSummary} />
      ) : (
        <TeacherTableView
          teachers={teachers}
          onRefresh={handleRefresh}
          availableSubjects={allSubjects}
        />
      )}
    </div>
  );
}
