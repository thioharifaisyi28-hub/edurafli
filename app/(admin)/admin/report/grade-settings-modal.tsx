"use client";

import { useState, useEffect } from "react";
import { X, Sliders, CheckCircle2, AlertCircle, Percent, ShieldCheck, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { GradeSettings } from "./types";
import { toast } from "sonner";

interface GradeSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: GradeSettings;
  onSaved: () => void;
}

export function GradeSettingsModal({
  isOpen,
  onClose,
  settings,
  onSaved,
}: GradeSettingsModalProps) {
  const [attWeight, setAttWeight] = useState(settings.attendance_weight || 20);
  const [assignWeight, setAssignWeight] = useState(settings.assignment_weight || 80);
  const [minPass, setMinPass] = useState(settings.min_passing_grade || 75);
  const [minAtt, setMinAtt] = useState(settings.min_attendance_pct || 75);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setAttWeight(settings.attendance_weight);
      setAssignWeight(settings.assignment_weight);
      setMinPass(settings.min_passing_grade);
      setMinAtt(settings.min_attendance_pct);
    }
  }, [isOpen, settings]);

  if (!isOpen) return null;

  const totalWeight = attWeight + assignWeight;
  const isValidWeight = totalWeight === 100;

  const handleAttSliderChange = (val: number) => {
    setAttWeight(val);
    setAssignWeight(100 - val);
  };

  const handleSave = async () => {
    if (!isValidWeight) {
      toast.error(`Total bobot harus tepat 100%. Saat ini: ${totalWeight}%`);
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/admin/grades/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          attendance_weight: attWeight,
          assignment_weight: assignWeight,
          min_passing_grade: minPass,
          min_attendance_pct: minAtt,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Gagal menyimpan bobot penilaian");
      }

      toast.success("Bobot penilaian berhasil diperbarui dan diterapkan ke seluruh nilai!");
      onSaved();
      onClose();
    } catch (err: any) {
      toast.error(err?.message || "Terjadi kesalahan sistem");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-100 w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-200">
        {/* Modal Header */}
        <div className="bg-gradient-to-r from-blue-900 to-indigo-900 px-6 py-5 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/10 rounded-xl backdrop-blur-md">
              <Sliders className="w-5 h-5 text-blue-200" />
            </div>
            <div>
              <h3 className="text-lg font-bold tracking-tight">Atur Bobot Penilaian & KKM</h3>
              <p className="text-xs text-blue-200/80">Rumus dinamis perhitungan Smart Gradebook</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Bobot Kehadiran & Tugas Sliders */}
          <div className="bg-slate-50/80 p-4 rounded-xl border border-slate-200/80 space-y-4">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <Percent className="w-3.5 h-3.5 text-blue-600" /> Bobot Komponen Penilaian
              </label>
              <span
                className={`text-xs font-extrabold px-2.5 py-0.5 rounded-full border ${
                  isValidWeight
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : "bg-rose-50 text-rose-700 border-rose-200"
                }`}
              >
                Total: {totalWeight}% {isValidWeight ? "✓ Tepat" : "(Harus 100%)"}
              </span>
            </div>

            {/* Attendance Weight Slider & Input */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-slate-600">Bobot Kehadiran Siswa</span>
                <span className="text-blue-700 font-bold">{attWeight}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                step="5"
                value={attWeight}
                onChange={(e) => handleAttSliderChange(Number(e.target.value))}
                className="w-full accent-blue-600 cursor-pointer h-2 bg-slate-200 rounded-lg"
              />
            </div>

            {/* Assignment Weight Slider & Input */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-slate-600">Bobot Rata-rata Tugas</span>
                <span className="text-indigo-700 font-bold">{assignWeight}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                step="5"
                value={assignWeight}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setAssignWeight(val);
                  setAttWeight(100 - val);
                }}
                className="w-full accent-indigo-600 cursor-pointer h-2 bg-slate-200 rounded-lg"
              />
            </div>

            {/* Interactive Formula Preview */}
            <div className="bg-white p-3 rounded-lg border border-slate-200 text-xs font-mono text-slate-700 flex items-center justify-between">
              <span className="text-slate-500 font-sans font-medium text-[11px]">Formula Aktif:</span>
              <span className="font-bold text-blue-900">
                ({attWeight}% × Hadir) + ({assignWeight}% × Tugas)
              </span>
            </div>
          </div>

          {/* KKM & Min Attendance Thresholds */}
          <div className="grid grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> KKM (Batas Lulus)
              </label>
              <Input
                type="number"
                min="0"
                max="100"
                value={minPass}
                onChange={(e) => setMinPass(Number(e.target.value))}
                className="h-10 text-sm font-semibold"
              />
              <p className="text-[11px] text-slate-400">Minimal Nilai Akhir untuk predikat lulus</p>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" /> Minimal Kehadiran (%)
              </label>
              <Input
                type="number"
                min="0"
                max="100"
                value={minAtt}
                onChange={(e) => setMinAtt(Number(e.target.value))}
                className="h-10 text-sm font-semibold"
              />
              <p className="text-[11px] text-slate-400">Batas toleransi ketidakhadiran siswa</p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-slate-50 px-6 py-4 border-t border-slate-100 flex items-center justify-end gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={onClose}
            className="h-9 px-4 text-xs font-semibold text-slate-600"
          >
            Batal
          </Button>
          <Button
            size="sm"
            onClick={handleSave}
            disabled={!isValidWeight || isSubmitting}
            className="h-9 px-4 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white cursor-pointer shadow-sm"
          >
            {isSubmitting ? "Menyimpan..." : "💾 Simpan Bobot ke Database"}
          </Button>
        </div>
      </div>
    </div>
  );
}
