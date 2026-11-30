"use client";

import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Calendar, CheckCircle2, UserCheck, AlertCircle, FileText } from "lucide-react";
import { StudentWithAttendance } from "./types";
import Swal from "sweetalert2";
import withReactContent from "sweetalert2-react-content";

const MySwal = withReactContent(Swal);

interface ClassAttendanceModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  classNameTitle: string;
  students: StudentWithAttendance[];
  initialDate?: string;
  onSuccess: () => void;
}

export function ClassAttendanceModal({
  open,
  onOpenChange,
  classNameTitle,
  students,
  initialDate,
  onSuccess,
}: ClassAttendanceModalProps) {
  const [date, setDate] = useState(() => initialDate || new Date().toISOString().split("T")[0]);
  const [records, setRecords] = useState<Record<string, { status: string; notes: string }>>({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open && initialDate) {
      setDate(initialDate);
    }
  }, [open, initialDate]);

  // Initialize records when students or modal opens
  useEffect(() => {
    if (open) {
      const initial: Record<string, { status: string; notes: string }> = {};
      students.forEach((s) => {
        // Cek jika sudah ada data absen di tanggal terpilih
        const existing = s.attendances?.find((a) => {
          const aDate = typeof a.attendance_date === "string" 
            ? a.attendance_date.split("T")[0] 
            : new Date(a.attendance_date).toISOString().split("T")[0];
          return aDate === date;
        });

        initial[s.id] = {
          status: existing?.status || "HADIR",
          notes: existing?.notes || "",
        };
      });
      setRecords(initial);
    }
  }, [open, students, date]);

  const handleSetAll = (status: string) => {
    setRecords((prev) => {
      const updated = { ...prev };
      students.forEach((s) => {
        updated[s.id] = {
          status,
          notes: updated[s.id]?.notes || "",
        };
      });
      return updated;
    });
  };

  const updateStudentStatus = (studentId: string, status: string) => {
    setRecords((prev) => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        status,
      },
    }));
  };

  const updateStudentNotes = (studentId: string, notes: string) => {
    setRecords((prev) => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        notes,
      },
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (students.length === 0) {
      MySwal.fire("Info", "Tidak ada siswa di kelas ini.", "info");
      return;
    }

    setLoading(true);
    try {
      const payload = {
        attendance_date: date,
        attendances: students.map((s) => ({
          student_id: s.id,
          status: records[s.id]?.status || "HADIR",
          notes: records[s.id]?.notes || null,
        })),
      };

      const res = await fetch("/api/admin/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Gagal menyimpan presensi");
      }

      MySwal.fire({
        title: "Berhasil!",
        text: `Presensi kelas ${classNameTitle} tanggal ${date} berhasil disimpan.`,
        icon: "success",
        timer: 2000,
        showConfirmButton: false,
      });

      onOpenChange(false);
      onSuccess();
    } catch (err: any) {
      MySwal.fire("Gagal", err?.message || "Terjadi kesalahan sistem", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[760px] max-h-[90vh] flex flex-col p-0 overflow-hidden rounded-2xl border-none shadow-2xl">
        <DialogHeader className="p-6 pb-4 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-blue-600" />
                Input Presensi Kelas {classNameTitle}
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500 mt-1">
                Catat status kehadiran seluruh siswa ({students.length} Siswa) untuk tanggal yang ditentukan.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex-1 flex flex-col overflow-hidden">
          {/* Top Controls */}
          <div className="p-6 pb-3 flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 bg-white">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200">
                <Calendar className="w-4 h-4 text-slate-500" />
                <Label htmlFor="att-date" className="text-xs font-semibold text-slate-700">Tanggal:</Label>
                <input
                  id="att-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="bg-transparent text-sm font-medium text-slate-800 outline-none cursor-pointer"
                  required
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500 font-medium">Set Cepat:</span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleSetAll("HADIR")}
                className="h-8 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border-emerald-200"
              >
                Semua Hadir
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleSetAll("IZIN")}
                className="h-8 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border-blue-200"
              >
                Semua Izin
              </Button>
            </div>
          </div>

          {/* Student List */}
          <div className="flex-1 overflow-y-auto p-6 space-y-3 max-h-[460px]">
            {students.length === 0 ? (
              <div className="text-center py-12 text-slate-400 text-sm">
                Tidak ada siswa aktif di kelas {classNameTitle}.
              </div>
            ) : (
              students.map((student, idx) => {
                const currentStatus = records[student.id]?.status || "HADIR";
                const currentNotes = records[student.id]?.notes || "";
                const seed = student.name.replace(/\s+/g, "").toLowerCase();

                return (
                  <div
                    key={student.id}
                    className="p-3.5 rounded-xl border border-slate-200/80 bg-white hover:border-blue-200 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs"
                  >
                    <div className="flex items-center gap-3 min-w-[200px]">
                      <span className="text-xs font-bold text-slate-400 w-5">{idx + 1}.</span>
                      <div className="w-9 h-9 rounded-full bg-slate-100 overflow-hidden shrink-0 border border-slate-200">
                        <img
                          src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${seed}`}
                          alt="avatar"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-800 leading-tight">{student.name}</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">NIS: {student.nis || "-"}</p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {/* Status Pills */}
                      <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50">
                        {(["HADIR", "IZIN", "SAKIT", "ALFA"] as const).map((st) => {
                          const isSelected = currentStatus === st;
                          let activeStyle = "";
                          if (st === "HADIR") activeStyle = "bg-emerald-600 text-white shadow-xs";
                          else if (st === "IZIN") activeStyle = "bg-blue-600 text-white shadow-xs";
                          else if (st === "SAKIT") activeStyle = "bg-amber-500 text-white shadow-xs";
                          else if (st === "ALFA") activeStyle = "bg-rose-600 text-white shadow-xs";

                          return (
                            <button
                              key={st}
                              type="button"
                              onClick={() => updateStudentStatus(student.id, st)}
                              className={`px-3 py-1 rounded-md text-xs font-bold transition-all cursor-pointer ${
                                isSelected
                                  ? activeStyle
                                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/50"
                              }`}
                            >
                              {st === "HADIR" ? "Hadir" : st === "IZIN" ? "Izin" : st === "SAKIT" ? "Sakit" : "Alfa"}
                            </button>
                          );
                        })}
                      </div>

                      {/* Notes Input */}
                      <Input
                        type="text"
                        placeholder="Keterangan (opsional)..."
                        value={currentNotes}
                        onChange={(e) => updateStudentNotes(student.id, e.target.value)}
                        className="h-8 text-xs bg-slate-50/50 border-slate-200 w-full sm:w-[170px]"
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer */}
          <div className="p-4 px-6 border-t border-slate-100 bg-slate-50/80 flex items-center justify-between">
            <div className="text-xs text-slate-500">
              Total {students.length} siswa akan diperbarui status presensinya.
            </div>
            <div className="flex items-center gap-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onOpenChange(false)}
                disabled={loading}
                className="h-9 px-4 text-xs font-semibold"
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={loading || students.length === 0}
                className="h-9 px-5 text-xs font-semibold bg-[#1e3a8a] hover:bg-blue-900 text-white shadow-xs"
              >
                {loading ? "Menyimpan..." : "Simpan Presensi Kelas"}
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
