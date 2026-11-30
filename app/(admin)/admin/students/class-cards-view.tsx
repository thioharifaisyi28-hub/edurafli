"use client";

import { useState } from "react";
import { Users, ArrowRight, GraduationCap, TrendingUp, Search, CheckCircle, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { ClassSummary } from "./types";

interface ClassCardsViewProps {
  classes: ClassSummary[];
  onSelectClass: (className: string) => void;
}

export function ClassCardsView({ classes, onSelectClass }: ClassCardsViewProps) {
  const [filter, setFilter] = useState<string>("active"); // 'all' | 'active' | 'X' | 'XI' | 'XII' | 'IPA' | 'IPS'
  const [search, setSearch] = useState<string>("");

  const filteredClasses = classes.filter((c) => {
    // Search filter
    if (search && !c.className.toLowerCase().includes(search.toLowerCase())) {
      return false;
    }

    // Category filter
    if (filter === "active") return c.totalStudents > 0;
    if (filter === "X") return c.className.startsWith("X -");
    if (filter === "XI") return c.className.startsWith("XI -");
    if (filter === "XII") return c.className.startsWith("XII -");
    if (filter === "IPA") return c.major === "IPA";
    if (filter === "IPS") return c.major === "IPS";
    return true; // 'all'
  });

  const totalActiveClasses = classes.filter((c) => c.totalStudents > 0).length;

  return (
    <div className="space-y-6">
      {/* Controls: Filter chips and Search */}
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex flex-wrap items-center justify-between gap-4">
        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setFilter("active")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              filter === "active"
                ? "bg-[#1e3a8a] text-white shadow-xs"
                : "bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200/80"
            }`}
          >
            Kelas Aktif ({totalActiveClasses})
          </button>

          <button
            type="button"
            onClick={() => setFilter("all")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              filter === "all"
                ? "bg-[#1e3a8a] text-white shadow-xs"
                : "bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200/80"
            }`}
          >
            Semua ({classes.length})
          </button>

          <div className="h-4 w-px bg-slate-200 mx-1 hidden sm:block" />

          {["X", "XI", "XII"].map((grade) => (
            <button
              key={grade}
              type="button"
              onClick={() => setFilter(grade)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                filter === grade
                  ? "bg-[#1e3a8a] text-white shadow-xs"
                  : "bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200/80"
              }`}
            >
              Kelas {grade}
            </button>
          ))}

          <div className="h-4 w-px bg-slate-200 mx-1 hidden sm:block" />

          {["IPA", "IPS"].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setFilter(m)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                filter === m
                  ? "bg-[#1e3a8a] text-white shadow-xs"
                  : "bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200/80"
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-[260px]">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <Input
            placeholder="Cari nama kelas..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 bg-slate-50/50 border-slate-200 h-9 text-xs"
          />
        </div>
      </div>

      {/* Grid Cards (3 cols desktop, 2 cols tablet, 1 col mobile) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredClasses.length === 0 ? (
          <div className="col-span-full bg-white p-12 text-center rounded-2xl border border-slate-100">
            <GraduationCap className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h4 className="text-base font-bold text-slate-700">Tidak ada kelas yang sesuai</h4>
            <p className="text-xs text-slate-400 mt-1">Coba sesuaikan kata kunci pencarian atau filter di atas.</p>
          </div>
        ) : (
          filteredClasses.map((item) => {
            const pct = item.totalStudents > 0 ? item.averageAttendance : 100;
            const isIPA = item.major === "IPA";
            const isIPS = item.major === "IPS";

            return (
              <Card
                key={item.className}
                className="rounded-2xl border border-slate-100 shadow-sm bg-white hover:shadow-md hover:border-blue-200 transition-all overflow-hidden flex flex-col justify-between group"
              >
                <CardContent className="p-6">
                  {/* Top: Class Title & Major Badge */}
                  <div className="flex items-start justify-between gap-2 mb-4">
                    <div>
                      <h4 className="text-xl font-bold text-slate-900 group-hover:text-blue-700 transition-colors tracking-tight">
                        {item.className}
                      </h4>
                      <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-1">
                        <Users className="w-3.5 h-3.5 text-slate-400" />
                        <span>
                          <strong className="text-slate-800">{item.totalStudents}</strong> Siswa Terdaftar
                        </span>
                      </div>
                    </div>

                    <span
                      className={`text-xs font-bold px-2.5 py-1 rounded-full border ${
                        isIPA
                          ? "bg-blue-50 text-blue-700 border-blue-200/60"
                          : isIPS
                          ? "bg-amber-50 text-amber-700 border-amber-200/60"
                          : "bg-slate-50 text-slate-600 border-slate-200/60"
                      }`}
                    >
                      {item.major}
                    </span>
                  </div>

                  {/* Attendance Stats */}
                  <div className="bg-slate-50/80 rounded-xl p-4 border border-slate-100/80 space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-600 font-medium">Tingkat Kehadiran:</span>
                      <span
                        className={`font-bold ${
                          item.totalStudents === 0
                            ? "text-slate-400"
                            : pct >= 85
                            ? "text-emerald-600"
                            : pct >= 70
                            ? "text-amber-600"
                            : "text-rose-600"
                        }`}
                      >
                        {item.totalStudents > 0 ? `${pct}%` : "Belum Ada Siswa"}
                      </span>
                    </div>

                    {/* Progress Bar */}
                    <div className="w-full h-2 bg-slate-200/70 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          item.totalStudents === 0
                            ? "bg-slate-300"
                            : pct >= 85
                            ? "bg-emerald-500"
                            : pct >= 70
                            ? "bg-amber-500"
                            : "bg-rose-500"
                        }`}
                        style={{ width: `${item.totalStudents > 0 ? Math.min(pct, 100) : 0}%` }}
                      />
                    </div>

                    {/* Mini Pills: Hadir, Izin, Sakit, Alfa */}
                    {item.totalStudents > 0 && (
                      <div className="grid grid-cols-4 gap-1.5 pt-1 text-center">
                        <div className="bg-white py-1 rounded-md border border-slate-100">
                          <p className="text-[10px] text-slate-400 font-semibold">HADIR</p>
                          <p className="text-xs font-bold text-emerald-700">{item.totalHadir}</p>
                        </div>
                        <div className="bg-white py-1 rounded-md border border-slate-100">
                          <p className="text-[10px] text-slate-400 font-semibold">IZIN</p>
                          <p className="text-xs font-bold text-blue-700">{item.totalIzin}</p>
                        </div>
                        <div className="bg-white py-1 rounded-md border border-slate-100">
                          <p className="text-[10px] text-slate-400 font-semibold">SAKIT</p>
                          <p className="text-xs font-bold text-amber-700">{item.totalSakit}</p>
                        </div>
                        <div className="bg-white py-1 rounded-md border border-slate-100">
                          <p className="text-[10px] text-slate-400 font-semibold">ALFA</p>
                          <p className="text-xs font-bold text-rose-700">{item.totalAlfa}</p>
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>

                {/* Card Footer Button */}
                <div className="p-4 pt-0">
                  <Button
                    onClick={() => onSelectClass(item.className)}
                    className="w-full bg-[#1e3a8a] hover:bg-blue-900 text-white font-semibold text-xs h-10 rounded-xl transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer group-hover:shadow-md"
                  >
                    Buka Kelas & Presensi <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                  </Button>
                </div>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
