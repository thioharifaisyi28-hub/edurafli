"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { 
  BookOpen, 
  Home, 
  GraduationCap, 
  CalendarCheck, 
  ChevronLeft, 
  ChevronRight, 
  X 
} from "lucide-react";

interface StudentSidebarProps {
  isSidebarOpen: boolean;
  setIsSidebarOpen: React.Dispatch<React.SetStateAction<boolean>>;
  isMobileOpen: boolean;
  setIsMobileOpen: React.Dispatch<React.SetStateAction<boolean>>;
}

export function StudentSidebar({
  isSidebarOpen,
  setIsSidebarOpen,
  isMobileOpen,
  setIsMobileOpen,
}: StudentSidebarProps) {
  const { data: session } = useSession();
  const pathname = usePathname();

  const navItems = [
    { href: "/student/dashboard", label: "Beranda", icon: Home },
    { href: "/student/study-room", label: "Ruang Belajar & Tugas", icon: BookOpen },
    { href: "/student/attendance", label: "Kehadiran Saya", icon: CalendarCheck },
    { href: "/student/grades", label: "Nilai & E-Rapor", icon: GraduationCap },
  ];

  const studentName = session?.user?.name || "Siswa";
  const studentNis = session?.user?.nis || "-";
  const studentClass = session?.user?.classMajor || "Kelas Siswa";

  return (
    <>
      {/* ========================================================
          1. MOBILE VIEW: Overlay Drawer (< md)
          ======================================================== */}
      {/* Mobile Backdrop Overlay */}
      <div
        className={`fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-40 transition-opacity duration-300 md:hidden ${
          isMobileOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
        onClick={() => setIsMobileOpen(false)}
        aria-hidden="true"
      />

      {/* Mobile Drawer */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] bg-slate-900 text-white flex flex-col shadow-2xl transition-transform duration-300 ease-in-out md:hidden ${
          isMobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Mobile Header Brand & Close Button */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-md shadow-blue-500/20">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <span className="text-base font-bold tracking-tight block leading-tight">EduRafli</span>
              <span className="text-[10px] text-blue-400 font-semibold uppercase tracking-wider">Portal Siswa</span>
            </div>
          </div>
          <button
            onClick={() => setIsMobileOpen(false)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Tutup Menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mobile Student Profile */}
        <div className="p-3.5 mx-3 my-3 rounded-xl bg-slate-800/80 border border-slate-700/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-blue-500/20 border border-blue-400/30 flex items-center justify-center text-blue-300 font-bold text-sm shrink-0">
              {studentName.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="font-bold text-xs text-white truncate">{studentName}</p>
              <p className="text-[10px] text-slate-400 font-mono">NIS: {studentNis}</p>
              <span className="inline-block mt-1 px-2 py-0.5 rounded text-[9px] font-bold bg-blue-600/30 text-blue-300 border border-blue-500/30">
                {studentClass}
              </span>
            </div>
          </div>
        </div>

        {/* Mobile Nav Links */}
        <nav className="flex-1 px-3 py-2 space-y-1.5 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href ||
              (item.href !== "/student/dashboard" && pathname.startsWith(item.href));

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setIsMobileOpen(false)}
                className={`flex items-center py-2.5 px-3.5 rounded-xl text-xs font-semibold transition-all ${
                  isActive
                    ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
                    : "text-slate-400 hover:text-white hover:bg-slate-800/70"
                }`}
              >
                <Icon className={`w-4 h-4 mr-3 shrink-0 ${isActive ? "text-white" : "text-slate-400"}`} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Mobile Footer */}
        <div className="p-4 border-t border-slate-800 text-[11px] text-slate-500 text-center">
          EduRafli • T.A. 2024/2025
        </div>
      </aside>

      {/* ========================================================
          2. DESKTOP VIEW: Collapsible Sidebar (md and up)
          ======================================================== */}
      <aside
        className={`hidden md:flex flex-col bg-slate-900 text-white shadow-xl shrink-0 h-screen select-none overflow-x-hidden transition-all duration-300 ease-in-out ${
          isSidebarOpen ? "w-64" : "w-20"
        }`}
      >
        {/* Brand Header */}
        <div
          className={`h-16 border-b border-slate-800 flex items-center transition-all duration-300 ${
            isSidebarOpen ? "px-5 justify-between" : "px-0 justify-center"
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-md shadow-blue-500/25 shrink-0 transition-transform hover:scale-105">
              <GraduationCap className="w-5 h-5" />
            </div>
            {isSidebarOpen && (
              <div className="min-w-0 animate-in fade-in duration-200">
                <span className="text-base font-bold tracking-tight block leading-tight truncate">
                  EduRafli
                </span>
                <span className="text-[10px] text-blue-400 font-bold uppercase tracking-wider block">
                  Portal Siswa
                </span>
              </div>
            )}
          </div>

          {/* Quick Collapse Arrow Button on Sidebar (Desktop) */}
          {isSidebarOpen && (
            <button
              onClick={() => setIsSidebarOpen(false)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              title="Perkecil Sidebar"
              aria-label="Perkecil Sidebar"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Student Mini Profile in Sidebar */}
        <div className="p-2 transition-all duration-300">
          {isSidebarOpen ? (
            <div className="p-3.5 rounded-xl bg-slate-800/80 border border-slate-700/60 animate-in fade-in duration-200">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-blue-500/20 border border-blue-400/30 flex items-center justify-center text-blue-300 font-bold text-sm shrink-0">
                  {studentName.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-xs text-white truncate">{studentName}</p>
                  <p className="text-[10px] text-slate-400 font-mono">NIS: {studentNis}</p>
                  <span className="inline-block mt-1 px-2 py-0.5 rounded text-[9px] font-bold bg-blue-600/30 text-blue-300 border border-blue-500/30">
                    {studentClass}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex justify-center py-2 animate-in fade-in duration-200">
              <div
                className="w-11 h-11 rounded-xl bg-blue-500/20 border border-blue-400/30 flex items-center justify-center text-blue-300 font-bold text-sm shadow-inner group relative cursor-pointer"
                title={`${studentName} (${studentClass})`}
              >
                {studentName.charAt(0).toUpperCase()}
              </div>
            </div>
          )}
        </div>

        {/* Navigation Items */}
        <div className="px-2.5 py-2 flex-1 overflow-y-auto overflow-x-hidden">
          {isSidebarOpen && (
            <p className="text-[10px] font-bold text-slate-500 tracking-wider uppercase mb-2 px-3 animate-in fade-in duration-200">
              Menu Utama
            </p>
          )}

          <nav className="space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                pathname === item.href ||
                (item.href !== "/student/dashboard" && pathname.startsWith(item.href));

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={!isSidebarOpen ? item.label : undefined}
                  className={`flex items-center rounded-xl text-xs font-semibold transition-all group ${
                    isSidebarOpen
                      ? "py-2.5 px-3.5 gap-3"
                      : "py-3 px-0 justify-center"
                  } ${
                    isActive
                      ? "bg-blue-600 text-white shadow-md shadow-blue-600/25"
                      : "text-slate-400 hover:text-white hover:bg-slate-800/80"
                  }`}
                >
                  <Icon
                    className={`w-5 h-5 shrink-0 transition-transform duration-200 group-hover:scale-110 ${
                      isActive ? "text-white" : "text-slate-400 group-hover:text-white"
                    }`}
                  />
                  {isSidebarOpen && (
                    <span className="truncate animate-in fade-in duration-200">
                      {item.label}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Footer Area with Expand Button when Collapsed */}
        <div className="p-3 border-t border-slate-800 bg-slate-900/90 shrink-0">
          {isSidebarOpen ? (
            <div className="text-[11px] text-slate-500 text-center font-medium animate-in fade-in duration-200">
              EduRafli • T.A. 2024/2025
            </div>
          ) : (
            <div className="flex justify-center">
              <button
                onClick={() => setIsSidebarOpen(true)}
                className="w-10 h-10 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                title="Perbesar Sidebar"
                aria-label="Perbesar Sidebar"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
