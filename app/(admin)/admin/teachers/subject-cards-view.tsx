"use client";

import { useState } from "react";
import { BookOpen, Users, School, ArrowRight, Sparkles, CheckCircle2 } from "lucide-react";
import { SubjectSummary } from "./types";
import { SubjectDetailModal } from "./subject-detail-modal";

interface SubjectCardsViewProps {
  subjects: SubjectSummary[];
}

export function SubjectCardsView({ subjects }: SubjectCardsViewProps) {
  const [selectedSubject, setSelectedSubject] = useState<SubjectSummary | null>(null);

  if (subjects.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center shadow-xs">
        <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-3">
          <BookOpen className="w-6 h-6" />
        </div>
        <h3 className="text-base font-bold text-slate-800">Tidak Ada Mata Pelajaran Ditemukan</h3>
        <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
          Tidak ditemukan data mata pelajaran atau guru yang cocok dengan kategori filter saat ini.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {subjects.map((subj) => {
          // Color badge based on category
          let badgeBg = "bg-blue-50 text-blue-700 border-blue-200";
          if (subj.category === "Produktif/Web") badgeBg = "bg-purple-50 text-purple-700 border-purple-200";
          else if (subj.category === "IPA") badgeBg = "bg-emerald-50 text-emerald-700 border-emerald-200";
          else if (subj.category === "IPS") badgeBg = "bg-amber-50 text-amber-700 border-amber-200";

          return (
            <div
              key={subj.id}
              className="bg-white rounded-2xl border border-slate-200/80 shadow-xs hover:shadow-md transition-all duration-200 p-5 flex flex-col justify-between group"
            >
              <div>
                {/* Header: Title & Category Badge */}
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="min-w-0">
                    <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider block">
                      KODE: {subj.code}
                    </span>
                    <h3 className="text-base font-bold text-slate-900 group-hover:text-blue-700 transition-colors truncate">
                      {subj.name}
                    </h3>
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2.5 py-1 rounded-lg border shrink-0 ${badgeBg}`}
                  >
                    {subj.category}
                  </span>
                </div>

                {/* Metrics Row */}
                <div className="flex items-center gap-4 py-3 border-y border-slate-100 text-xs">
                  <div className="flex items-center gap-1.5 text-slate-600">
                    <Users className="w-4 h-4 text-blue-600" />
                    <span className="font-bold text-slate-900">{subj.totalTeachers}</span>
                    <span className="text-slate-500">Guru</span>
                  </div>
                  <div className="h-3 w-px bg-slate-200" />
                  <div className="flex items-center gap-1.5 text-slate-600">
                    <School className="w-4 h-4 text-emerald-600" />
                    <span className="font-bold text-slate-900">{subj.totalClasses}</span>
                    <span className="text-slate-500">Kelas Ajar</span>
                  </div>
                </div>

                {/* Teachers list preview */}
                <div className="mt-3.5 space-y-2">
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    Guru Pengampu:
                  </p>
                  {subj.teachers.length === 0 ? (
                    <p className="text-xs text-slate-400 italic">Belum ada guru pengampu</p>
                  ) : (
                    <div className="space-y-1.5">
                      {subj.teachers.slice(0, 2).map((t) => (
                        <div
                          key={t.id}
                          className="flex items-center justify-between text-xs p-1.5 rounded-lg bg-slate-50/80"
                        >
                          <span className="font-semibold text-slate-800 truncate pr-2">
                            👨‍🏫 {t.name}
                          </span>
                          {t.homeroomClass && (
                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-blue-100 text-blue-800 shrink-0">
                              Wali {t.homeroomClass}
                            </span>
                          )}
                        </div>
                      ))}
                      {subj.teachers.length > 2 && (
                        <p className="text-[11px] text-blue-700 font-semibold pl-1">
                          +{subj.teachers.length - 2} guru lainnya...
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {/* Classes pills preview */}
                <div className="mt-3 space-y-1.5">
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    Kelas Terhubung:
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {subj.classes.length === 0 ? (
                      <span className="text-xs text-slate-400 italic">Belum ada kelas</span>
                    ) : (
                      subj.classes.slice(0, 4).map((c) => (
                        <span
                          key={c}
                          className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-indigo-50/80 text-indigo-700 border border-indigo-100"
                        >
                          {c}
                        </span>
                      ))
                    )}
                    {subj.classes.length > 4 && (
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-600">
                        +{subj.classes.length - 4}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Bottom Card Action Button */}
              <div className="mt-5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setSelectedSubject(subj)}
                  className="w-full bg-[#1e3a8a] hover:bg-blue-900 text-white rounded-xl py-2.5 px-3 text-xs font-bold flex items-center justify-center gap-2 shadow-2xs transition-all cursor-pointer"
                >
                  <span>Buka Mapel & Guru Pengampu</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Detail Modal */}
      <SubjectDetailModal
        subject={selectedSubject}
        isOpen={Boolean(selectedSubject)}
        onClose={() => setSelectedSubject(null)}
      />
    </>
  );
}
