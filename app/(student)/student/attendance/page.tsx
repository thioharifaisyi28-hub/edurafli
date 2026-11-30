import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { CalendarCheck, CheckCircle2, Clock, AlertCircle, FileText, Sparkles } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function StudentAttendancePage() {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    redirect("/login");
  }

  const studentId = session.user.id;

  const student = await prisma.user.findUnique({
    where: { id: studentId },
    select: { name: true, nis: true, classMajor: true },
  });

  const attendances = await prisma.studentAttendance.findMany({
    where: { student_id: studentId },
    orderBy: { attendance_date: "desc" },
  });

  const totalDays = attendances.length;
  const hadirCount = attendances.filter((a) => a.status.toUpperCase() === "HADIR").length;
  const izinCount = attendances.filter((a) => a.status.toUpperCase() === "IZIN").length;
  const sakitCount = attendances.filter((a) => a.status.toUpperCase() === "SAKIT").length;
  const alfaCount = attendances.filter((a) => a.status.toUpperCase() === "ALFA").length;

  const attendancePct = totalDays > 0 ? Math.round((hadirCount / totalDays) * 100) : 100;

  return (
    <div className="space-y-6 max-w-5xl mx-auto font-sans pb-12">
      {/* Header */}
      <div className="bg-white p-6 sm:p-8 rounded-2xl shadow-sm border border-slate-200">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <div className="inline-flex items-center gap-2 mb-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
              <CalendarCheck className="w-3.5 h-3.5" /> REKAP PRESENSI SISWA • {student?.classMajor || "Kelas"}
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-800 tracking-tight">
              Riwayat Kehadiran Saya
            </h2>
            <p className="text-slate-500 text-xs sm:text-sm mt-1">
              Catatan rekapitulasi absensi harian Anda yang disimpan secara resmi oleh pengajar.
            </p>
          </div>

          <div className="text-right sm:text-right w-full sm:w-auto p-4 rounded-xl bg-slate-50 border border-slate-200">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">Persentase Kehadiran:</span>
            <span className="text-3xl font-black text-emerald-600">{attendancePct}%</span>
          </div>
        </div>
      </div>

      {/* 5 Card Ringkasan H/I/S/A */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-[11px] font-bold text-slate-500 block">TOTAL PERTEMUAN</span>
          <span className="text-2xl font-black text-slate-900 mt-1 block">{totalDays} Hari</span>
        </div>
        <div className="bg-white p-4 rounded-xl border border-emerald-200 bg-emerald-50/30 shadow-2xs">
          <span className="text-[11px] font-bold text-emerald-700 block">HADIR (H)</span>
          <span className="text-2xl font-black text-emerald-700 mt-1 block">{hadirCount}</span>
        </div>
        <div className="bg-white p-4 rounded-xl border border-blue-200 bg-blue-50/30 shadow-2xs">
          <span className="text-[11px] font-bold text-blue-700 block">IZIN (I)</span>
          <span className="text-2xl font-black text-blue-700 mt-1 block">{izinCount}</span>
        </div>
        <div className="bg-white p-4 rounded-xl border border-amber-200 bg-amber-50/30 shadow-2xs">
          <span className="text-[11px] font-bold text-amber-700 block">SAKIT (S)</span>
          <span className="text-2xl font-black text-amber-700 mt-1 block">{sakitCount}</span>
        </div>
        <div className="bg-white p-4 rounded-xl border border-rose-200 bg-rose-50/30 shadow-2xs col-span-2 sm:col-span-1">
          <span className="text-[11px] font-bold text-rose-700 block">ALFA (A)</span>
          <span className="text-2xl font-black text-rose-700 mt-1 block">{alfaCount}</span>
        </div>
      </div>

      {/* Tabel Riwayat Presensi Lengkap */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-5 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
            <CalendarCheck className="w-4 h-4 text-emerald-600" /> Jurnal Riwayat Tanggal Presensi
          </h3>
          <span className="text-xs font-bold text-slate-500 bg-white px-2.5 py-1 rounded-lg border border-slate-200">
            {attendances.length} Catatan Masuk
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-slate-100 text-[11px] font-bold text-slate-700 border-b border-slate-200">
              <tr>
                <th className="py-3 px-4 w-12 text-center">NO</th>
                <th className="py-3 px-4">HARI & TANGGAL</th>
                <th className="py-3 px-4">STATUS KEHADIRAN</th>
                <th className="py-3 px-4">KETERANGAN / CATATAN GURU</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {attendances.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-10 text-center text-slate-400">
                    Belum ada riwayat absensi yang tercatat untuk akun Anda.
                  </td>
                </tr>
              ) : (
                attendances.map((att, idx) => {
                  const d = new Date(att.attendance_date);
                  const isH = att.status.toUpperCase() === "HADIR";
                  const isI = att.status.toUpperCase() === "IZIN";
                  const isS = att.status.toUpperCase() === "SAKIT";

                  return (
                    <tr key={att.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 text-center font-bold text-slate-400">{idx + 1}</td>
                      <td className="py-3 px-4 font-bold text-slate-800">
                        {d.toLocaleDateString("id-ID", {
                          weekday: "long",
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        })}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-bold ${
                            isH
                              ? "bg-emerald-100 text-emerald-800"
                              : isI
                              ? "bg-blue-100 text-blue-800"
                              : isS
                              ? "bg-amber-100 text-amber-800"
                              : "bg-rose-100 text-rose-800"
                          }`}
                        >
                          {isH ? "✓ HADIR" : isI ? "• IZIN" : isS ? "• SAKIT" : "✕ ALFA"}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {att.notes || (isH ? "Hadir tepat waktu" : "-")}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
