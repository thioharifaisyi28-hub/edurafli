import { prisma } from "@/lib/prisma";
import { Activity, Clock } from "lucide-react";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function ActivitiesPage() {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "admin") {
    redirect("/admin/dashboard");
  }
  const activities = await prisma.submission.findMany({
    orderBy: { submitted_at: "desc" },
    include: {
      student: true,
      assignment: true,
    },
    take: 100, // Membatasi 100 log terbaru agar performa optimal
  });

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto font-sans pb-10">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 mb-8">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-blue-50 text-blue-700 text-xs font-semibold mb-3">
            <Activity className="w-4 h-4" />
            Aktivitas Terkini
          </div>
          <h2 className="text-[28px] font-bold text-slate-900 mb-1 tracking-tight">Log Seluruh Aktivitas</h2>
          <p className="text-slate-500 text-sm">Pemantauan riwayat pengumpulan tugas secara transparan.</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-[11px] text-slate-500 font-bold uppercase tracking-wider bg-slate-50/80 border-b border-slate-100">
              <tr>
                <th className="px-6 py-4">NO</th>
                <th className="px-6 py-4">WAKTU PENGUMPULAN</th>
                <th className="px-6 py-4">NAMA SISWA</th>
                <th className="px-6 py-4">TUGAS</th>
                <th className="px-6 py-4 text-center">STATUS WAKTU</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {activities.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-12 text-slate-500">Belum ada aktivitas terekam.</td>
                </tr>
              ) : (
                activities.map((activity, index) => {
                  const date = new Date(activity.submitted_at);
                  const formattedDate = date.toLocaleString('id-ID', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  });

                  const isLate = activity.assignment.deadline && date > new Date(activity.assignment.deadline);

                  const seed = activity.student.name.replace(/\s+/g, '').toLowerCase();

                  return (
                    <tr key={activity.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-6 py-4 font-medium text-slate-500">{index + 1}</td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2 text-slate-600 font-medium">
                          <Clock className="w-4 h-4 text-slate-400" />
                          <span>{formattedDate}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-slate-200 overflow-hidden shrink-0">
                            <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${seed}`} alt="avatar" className="w-full h-full object-cover" />
                          </div>
                          <div>
                            <p className="font-bold text-slate-900 text-[13px]">{activity.student.name}</p>
                            <p className="text-slate-500 text-[11px] mt-0.5 font-medium">{activity.student.nis || "Tanpa NIS"}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <p className="font-bold text-blue-600 text-[13px] line-clamp-1">{activity.assignment.title}</p>
                      </td>
                      <td className="px-6 py-4 text-center">
                        {isLate ? (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200/50">
                            Terlambat
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/50">
                            Tepat Waktu
                          </span>
                        )}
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
