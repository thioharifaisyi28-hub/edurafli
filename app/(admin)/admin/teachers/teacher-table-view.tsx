"use client";

import { Teacher, SubjectItem } from "./types";
import { TeacherRowActions } from "./teacher-row-actions";
import { Users, GraduationCap, School, ShieldCheck, Mail, Phone } from "lucide-react";

interface TeacherTableViewProps {
  teachers: Teacher[];
  onRefresh: () => void;
  availableSubjects?: SubjectItem[];
}

export function TeacherTableView({
  teachers,
  onRefresh,
  availableSubjects = [],
}: TeacherTableViewProps) {
  const activeCount = teachers.filter((t) => t.status === "Aktif").length;
  const homeroomCount = teachers.filter((t) => Boolean(t.homeroomClass)).length;

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden space-y-0">
      {/* Table Header Summary Metrics */}
      <div className="p-4 bg-slate-50/70 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-4">
          <span className="font-bold text-slate-800 flex items-center gap-1.5">
            <Users className="w-4 h-4 text-blue-600" />
            Total: <span className="text-blue-700">{teachers.length} Guru</span>
          </span>
          <span className="text-slate-300">•</span>
          <span className="font-medium text-slate-600">
            Aktif Mengajar: <strong className="text-emerald-700">{activeCount}</strong>
          </span>
          <span className="text-slate-300">•</span>
          <span className="font-medium text-slate-600">
            Wali Kelas: <strong className="text-blue-700">{homeroomCount}</strong>
          </span>
        </div>
        <p className="text-slate-400 text-[11px]">
          Seluruh akun guru terintegrasi dengan kredensial login portal LMS
        </p>
      </div>

      {/* Table container */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-100/60 text-slate-600 uppercase text-[11px] font-bold tracking-wider">
              <th className="py-3 px-4 w-12 text-center">No</th>
              <th className="py-3 px-4 min-w-[220px]">Tenaga Pendidik & NIP</th>
              <th className="py-3 px-4 min-w-[200px]">Mata Pelajaran Diampu</th>
              <th className="py-3 px-4 min-w-[180px]">Penugasan Kelas Ajar</th>
              <th className="py-3 px-4 min-w-[130px]">Wali Kelas</th>
              <th className="py-3 px-4 w-28 text-center">Status</th>
              <th className="py-3 px-4 w-36 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {teachers.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-slate-400 text-xs">
                  <div className="w-10 h-10 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-2">
                    <Users className="w-5 h-5" />
                  </div>
                  Belum ada data guru yang cocok dengan filter pencarian.
                </td>
              </tr>
            ) : (
              teachers.map((teacher, index) => {
                const isHomeroom = Boolean(teacher.homeroomClass);
                const isActive = teacher.status === "Aktif";

                return (
                  <tr
                    key={teacher.id}
                    className="hover:bg-slate-50/80 transition-colors group"
                  >
                    {/* No */}
                    <td className="py-3.5 px-4 text-center font-bold text-slate-400">
                      {index + 1}
                    </td>

                    {/* Guru & NIP */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-blue-100/80 text-blue-800 flex items-center justify-center font-bold text-xs shrink-0 border border-blue-200 shadow-2xs">
                          {teacher.gender === "Perempuan" ? "👩‍🏫" : "👨‍🏫"}
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-slate-900 text-[13px] leading-snug group-hover:text-blue-700 transition-colors">
                            {teacher.name}
                          </p>
                          <p className="text-[11px] text-slate-500 font-mono mt-0.5 flex items-center gap-1.5">
                            <span>NIP: {teacher.nip}</span>
                            <span className="text-slate-300">•</span>
                            <span className="text-slate-400 truncate">{teacher.email}</span>
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Mata Pelajaran */}
                    <td className="py-3.5 px-4">
                      <div className="flex flex-wrap gap-1">
                        {teacher.subjects && teacher.subjects.length > 0 ? (
                          teacher.subjects.map((s) => (
                            <span
                              key={s}
                              className="inline-flex items-center text-[10px] font-bold px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200/80"
                            >
                              {s}
                            </span>
                          ))
                        ) : (
                          <span className="text-slate-400 italic text-[11px]">Belum diatur</span>
                        )}
                      </div>
                    </td>

                    {/* Kelas Ajar */}
                    <td className="py-3.5 px-4">
                      <div className="flex flex-wrap gap-1">
                        {teacher.assignedClasses && teacher.assignedClasses.length > 0 ? (
                          teacher.assignedClasses.map((c) => (
                            <span
                              key={c}
                              className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200/60"
                            >
                              {c}
                            </span>
                          ))
                        ) : (
                          <span className="text-slate-400 italic text-[11px]">Belum diatur</span>
                        )}
                      </div>
                    </td>

                    {/* Wali Kelas */}
                    <td className="py-3.5 px-4">
                      {isHomeroom ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-800 border border-indigo-200">
                          <GraduationCap className="w-3.5 h-3.5" />
                          <span>{teacher.homeroomClass}</span>
                        </span>
                      ) : (
                        <span className="text-slate-400 text-xs">—</span>
                      )}
                    </td>

                    {/* Status */}
                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={`inline-block px-2.5 py-1 rounded-full text-[11px] font-bold ${
                          isActive
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-slate-100 text-slate-500 border border-slate-200"
                        }`}
                      >
                        {teacher.status || "Aktif"}
                      </span>
                    </td>

                    {/* Aksi */}
                    <td className="py-3.5 px-4 text-right">
                      <TeacherRowActions
                        teacher={teacher}
                        onRefresh={onRefresh}
                        availableSubjects={availableSubjects}
                      />
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
