"use client";

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { BookOpen, Users, School, Award, CheckCircle2, Calendar } from "lucide-react";
import { SubjectSummary } from "./types";
import { Badge } from "@/components/ui/badge";

interface SubjectDetailModalProps {
  subject: SubjectSummary | null;
  isOpen: boolean;
  onClose: () => void;
}

export function SubjectDetailModal({
  subject,
  isOpen,
  onClose,
}: SubjectDetailModalProps) {
  if (!subject) return null;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[650px] p-6 sm:p-7 max-h-[85vh] overflow-y-auto">
        <DialogHeader className="border-b border-slate-100 pb-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center font-bold">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <DialogTitle className="text-xl font-bold text-slate-900">
                  {subject.name}
                </DialogTitle>
                <p className="text-xs text-slate-500 mt-0.5 font-medium">
                  Kode Mapel: <span className="font-mono font-bold text-slate-700">{subject.code}</span> • Kategori:{" "}
                  <span className="text-blue-700 font-semibold">{subject.category}</span>
                </p>
              </div>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-5 mt-4">
          {/* Deskripsi */}
          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100 text-xs text-slate-600 leading-relaxed">
            {subject.description || "Mata pelajaran kurikulum standar terpadu EduRafli."}
          </div>

          {/* Stats Bar */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 bg-blue-50/60 rounded-xl border border-blue-100 flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center font-bold text-xs">
                <Users className="w-4 h-4" />
              </div>
              <div>
                <p className="text-[11px] font-medium text-slate-500">Guru Pengampu</p>
                <p className="text-sm font-bold text-slate-900">{subject.totalTeachers} Guru Terdaftar</p>
              </div>
            </div>

            <div className="p-3 bg-emerald-50/60 rounded-xl border border-emerald-100 flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-bold text-xs">
                <School className="w-4 h-4" />
              </div>
              <div>
                <p className="text-[11px] font-medium text-slate-500">Cakupan Kelas</p>
                <p className="text-sm font-bold text-slate-900">{subject.totalClasses} Kelas Ajar</p>
              </div>
            </div>
          </div>

          {/* Daftar Guru Pengampu */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
              <span>👨‍🏫 Tenaga Pendidik Pengampu ({subject.teachers.length})</span>
            </h4>

            {subject.teachers.length === 0 ? (
              <div className="p-4 text-center rounded-xl border border-dashed border-slate-200 text-slate-400 text-xs">
                Belum ada guru yang ditugaskan untuk mata pelajaran ini.
              </div>
            ) : (
              <div className="space-y-2">
                {subject.teachers.map((teacher) => (
                  <div
                    key={teacher.id}
                    className="p-3 rounded-xl border border-slate-200 bg-white hover:border-blue-300 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                  >
                    <div>
                      <p className="text-xs font-bold text-slate-900">{teacher.name}</p>
                      <p className="text-[11px] text-slate-500 font-mono mt-0.5">
                        NIP: {teacher.nip} • {teacher.email}
                      </p>
                      {teacher.homeroomClass && (
                        <span className="inline-block mt-1 text-[10px] font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                          Wali Kelas {teacher.homeroomClass}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-1 sm:max-w-[220px] justify-start sm:justify-end">
                      {teacher.assignedClasses.map((cls) => (
                        <span
                          key={cls}
                          className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700"
                        >
                          {cls}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Cakupan Kelas Keseluruhan */}
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              🏫 Seluruh Kelas yang Mempelajari Mapel Ini:
            </h4>
            <div className="flex flex-wrap gap-1.5">
              {subject.classes.length === 0 ? (
                <span className="text-xs text-slate-400 italic">Belum ada kelas terhubung.</span>
              ) : (
                subject.classes.map((cls) => (
                  <span
                    key={cls}
                    className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-800 border border-indigo-200/80"
                  >
                    {cls}
                  </span>
                ))
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
