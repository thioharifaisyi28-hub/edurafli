"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { 
  GraduationCap, LayoutDashboard, Users, UserCheck, 
  FilePlus, FileText, Activity, CalendarCheck, BookOpen 
} from "lucide-react";
import { useSidebarStore } from "@/store/useSidebarStore";

export function Sidebar() {
  const pathname = usePathname();
  const { isCollapsed } = useSidebarStore();
  const { data: session } = useSession();

  const role = session?.user?.role || "admin";
  const isTeacher = role === "teacher";

  return (
    <aside 
      className={`bg-[#0f2146] text-white flex flex-col shadow-lg print:hidden shrink-0 transition-all duration-300 ease-in-out ${isCollapsed ? "w-16" : "w-56"}`}
    >
      <div className={`px-4 flex items-center border-b border-white/10 h-14 ${isCollapsed ? "justify-center" : "gap-2.5"}`}>
        <div className="bg-blue-600 p-1.5 rounded-lg shrink-0">
          <GraduationCap className="w-5 h-5 text-white" />
        </div>
        {!isCollapsed && <span className="font-bold text-base tracking-tight truncate">EduRafli</span>}
      </div>
      
      <div className="px-2.5 py-3 overflow-y-auto overflow-x-hidden flex-1">
        {!isCollapsed && (
          <p className="text-[10px] font-bold text-white/50 tracking-widest uppercase mb-2 px-2">
            {isTeacher ? "AKADEMIK GURU" : "MENU UTAMA"}
          </p>
        )}
        <nav className="space-y-1">
          {/* Menu Dashboard (Akses Bersama) */}
          <Link 
            href="/admin/dashboard" 
            className={`flex items-center rounded-lg transition-colors font-medium text-xs sm:text-[13px] ${isCollapsed ? "justify-center py-2.5" : "gap-2.5 py-2 px-3"} ${pathname === '/admin/dashboard' ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-white/10 hover:text-white'}`}
            title={isCollapsed ? "Dashboard" : undefined}
          >
            <LayoutDashboard className="w-4 h-4 shrink-0" /> {!isCollapsed && <span className="truncate">Dashboard</span>}
          </Link>

          {isTeacher ? (
            /* =================== MENU KHUSUS GURU =================== */
            <>
              <Link 
                href="/admin/assignments" 
                className={`flex items-center rounded-lg transition-colors font-medium text-xs sm:text-[13px] ${isCollapsed ? "justify-center py-2.5" : "gap-2.5 py-2 px-3"} ${pathname.startsWith('/admin/assignments') ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-white/10 hover:text-white'}`}
                title={isCollapsed ? "Materi & Tugas" : undefined}
              >
                <BookOpen className="w-4 h-4 shrink-0" /> {!isCollapsed && <span className="truncate">Materi & Tugas</span>}
              </Link>

              <Link 
                href="/admin/students?tab=attendance" 
                className={`flex items-center rounded-lg transition-colors font-medium text-xs sm:text-[13px] ${isCollapsed ? "justify-center py-2.5" : "gap-2.5 py-2 px-3"} ${pathname.startsWith('/admin/students') ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-white/10 hover:text-white'}`}
                title={isCollapsed ? "Presensi Siswa" : undefined}
              >
                <CalendarCheck className="w-4 h-4 shrink-0" /> {!isCollapsed && <span className="truncate">Presensi Siswa</span>}
              </Link>

              <Link 
                href="/admin/report" 
                className={`flex items-center rounded-lg transition-colors font-medium text-xs sm:text-[13px] ${isCollapsed ? "justify-center py-2.5" : "gap-2.5 py-2 px-3"} ${pathname.startsWith('/admin/report') || pathname.startsWith('/admin/grades') ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-white/10 hover:text-white'}`}
                title={isCollapsed ? "Buku Nilai / Rapor" : undefined}
              >
                <FileText className="w-4 h-4 shrink-0" /> {!isCollapsed && <span className="truncate">Buku Nilai / Rapor</span>}
              </Link>
            </>
          ) : (
            /* =================== MENU KHUSUS ADMIN =================== */
            <>
              <Link 
                href="/admin/students" 
                className={`flex items-center rounded-lg transition-colors font-medium text-xs sm:text-[13px] ${isCollapsed ? "justify-center py-2.5" : "gap-2.5 py-2 px-3"} ${pathname.startsWith('/admin/students') ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-white/10 hover:text-white'}`}
                title={isCollapsed ? "Data Siswa" : undefined}
              >
                <Users className="w-4 h-4 shrink-0" /> {!isCollapsed && <span className="truncate">Data Siswa</span>}
              </Link>

              <Link 
                href="/admin/teachers" 
                className={`flex items-center rounded-lg transition-colors font-medium text-xs sm:text-[13px] ${isCollapsed ? "justify-center py-2.5" : "gap-2.5 py-2 px-3"} ${pathname.startsWith('/admin/teachers') ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-white/10 hover:text-white'}`}
                title={isCollapsed ? "Data Guru & Mapel" : undefined}
              >
                <UserCheck className="w-4 h-4 shrink-0" /> {!isCollapsed && <span className="truncate">Data Guru & Mapel</span>}
              </Link>

              <Link 
                href="/admin/report" 
                className={`flex items-center rounded-lg transition-colors font-medium text-xs sm:text-[13px] ${isCollapsed ? "justify-center py-2.5" : "gap-2.5 py-2 px-3"} ${pathname.startsWith('/admin/report') || pathname.startsWith('/admin/grades') ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-white/10 hover:text-white'}`}
                title={isCollapsed ? "Laporan Nilai" : undefined}
              >
                <FileText className="w-4 h-4 shrink-0" /> {!isCollapsed && <span className="truncate">Laporan Nilai</span>}
              </Link>

              <Link 
                href="/admin/activities" 
                className={`flex items-center rounded-lg transition-colors font-medium text-xs sm:text-[13px] ${isCollapsed ? "justify-center py-2.5" : "gap-2.5 py-2 px-3"} ${pathname.startsWith('/admin/activities') ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-white/10 hover:text-white'}`}
                title={isCollapsed ? "Log Aktivitas" : undefined}
              >
                <Activity className="w-4 h-4 shrink-0" /> {!isCollapsed && <span className="truncate">Log Aktivitas</span>}
              </Link>
            </>
          )}
        </nav>
      </div>

      <div className={`mt-auto p-3.5 border-t border-white/10 bg-[#0a1835] flex items-center ${isCollapsed ? "justify-center" : "gap-2.5"}`}>
        <div className="bg-white/10 p-1.5 rounded-md shrink-0">
          <GraduationCap className="w-3.5 h-3.5 text-slate-300" />
        </div>
        {!isCollapsed && (
          <div className="truncate">
            <p className="text-[11px] font-bold text-slate-200">
              {isTeacher ? "Guru Pengajar" : "Administrator"}
            </p>
            <p className="text-[10px] text-slate-400">T.A. 2024/2025 Genap</p>
          </div>
        )}
      </div>
    </aside>
  );
}
