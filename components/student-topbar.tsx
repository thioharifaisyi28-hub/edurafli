"use client";

import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Menu, LogOut, User } from "lucide-react";
import Swal from "sweetalert2";
import withReactContent from "sweetalert2-react-content";

const MySwal = withReactContent(Swal);

interface StudentTopbarProps {
  isSidebarOpen: boolean;
  toggleSidebar: () => void;
}

export function StudentTopbar({ isSidebarOpen, toggleSidebar }: StudentTopbarProps) {
  const { data: session } = useSession();
  const pathname = usePathname() || "";

  const studentName = session?.user?.name || "Siswa";
  const studentNis = session?.user?.nis || "-";
  const studentClass = session?.user?.classMajor || "Kelas Siswa";

  const getPageTitle = (path: string) => {
    if (path.startsWith("/student/dashboard")) return "Ruang Pembelajaran Siswa";
    if (path.startsWith("/student/study-room")) return "Ruang Belajar & Tugas";
    if (path.startsWith("/student/attendance")) return "Rekap Kehadiran Siswa";
    if (path.startsWith("/student/grades")) return "Laporan Nilai & E-Rapor";
    return "Ruang Pembelajaran Siswa";
  };

  const handleLogout = () => {
    MySwal.fire({
      title: "Apakah Anda yakin ingin keluar?",
      text: "Sesi portal belajar Anda akan diakhiri.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#2563eb",
      cancelButtonColor: "#e11d48",
      confirmButtonText: "Ya, Keluar",
      cancelButtonText: "Batal",
      reverseButtons: true,
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          await signOut({ redirect: false });
          await fetch("/api/auth/logout", { method: "POST" });
        } catch (e) {
          console.error("Logout error:", e);
        }
        window.location.replace("/login");
      }
    });
  };

  return (
    <header className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3 flex justify-between items-center z-10 shrink-0 h-16 shadow-2xs">
      {/* Left: Hamburger Toggle & Title */}
      <div className="flex items-center gap-3 sm:gap-4">
        <button
          onClick={toggleSidebar}
          className="p-2 rounded-xl text-slate-600 hover:text-blue-600 hover:bg-blue-50/70 border border-slate-200 hover:border-blue-200 transition-all cursor-pointer shadow-2xs group"
          title={isSidebarOpen ? "Perkecil Sidebar" : "Buka Sidebar"}
          aria-label="Toggle Sidebar"
        >
          <Menu className="w-5 h-5 transition-transform duration-200 group-hover:scale-105" />
        </button>

        <div className="flex items-center gap-2.5">
          <h1 className="text-sm sm:text-base font-bold text-slate-800 tracking-tight">
            {getPageTitle(pathname)}
          </h1>
          <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Siswa Aktif: {studentClass}
          </span>
        </div>
      </div>

      {/* Right: Student Badge & Logout */}
      <div className="flex items-center gap-3">
        <div className="hidden md:flex items-center gap-2 text-xs text-slate-700 border border-slate-200 rounded-xl px-3 py-1.5 bg-slate-50 shadow-2xs">
          <div className="w-6 h-6 rounded-lg bg-blue-100 flex items-center justify-center text-blue-600">
            <User className="w-3.5 h-3.5" />
          </div>
          <span>
            <strong className="text-slate-900">{studentName}</strong>{" "}
            <span className="text-slate-400 font-mono text-[11px]">({studentNis})</span>
          </span>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={handleLogout}
          className="h-9 px-3.5 text-xs font-semibold text-slate-600 hover:text-rose-600 hover:bg-rose-50 border-slate-200 hover:border-rose-200 rounded-xl cursor-pointer shadow-2xs transition-all duration-200"
        >
          <LogOut className="w-3.5 h-3.5 mr-1.5" />
          Keluar
        </Button>
      </div>
    </header>
  );
}
