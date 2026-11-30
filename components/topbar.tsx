"use client";

import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Menu, LogOut } from "lucide-react";
import { useSidebarStore } from "@/store/useSidebarStore";
import Swal from 'sweetalert2';
import withReactContent from 'sweetalert2-react-content';

const MySwal = withReactContent(Swal);

export function Topbar() {
  const { data: session } = useSession();
  const pathname = usePathname() || "";
  const userName = session?.user?.name || "Admin";
  const { toggleSidebar } = useSidebarStore();

  const getPageTitle = (path: string) => {
    const isTeacher = session?.user?.role === "teacher";
    if (path.startsWith("/admin/dashboard")) return isTeacher ? "Dashboard Guru" : "Dashboard Overview";
    if (path.startsWith("/admin/students")) return isTeacher ? "Presensi Siswa & Kelas" : "Manajemen Data Siswa";
    if (path.startsWith("/admin/teachers")) return "Manajemen Data Guru & Mapel";
    if (path.startsWith("/admin/assignments")) return "Materi & Manajemen Tugas";
    if (path.startsWith("/admin/report")) return isTeacher ? "Buku Nilai & E-Rapor" : "Laporan Nilai & E-Rapor";
    if (path.startsWith("/admin/activities")) return "Log Aktivitas Sistem";
    
    // Tambahan untuk route siswa (jika topbar di-share)
    if (path.startsWith("/student/dashboard")) return "Dashboard Overview";
    if (path.startsWith("/student/study-room")) return "Ruang Belajar";
    if (path.startsWith("/student/grades")) return "Laporan Nilai";

    return "EduRafli";
  };

  const handleLogout = () => {
    MySwal.fire({
      title: "Apakah Anda yakin ingin keluar dari sesi ini?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#3085d6",
      cancelButtonColor: "#d33",
      confirmButtonText: "Ya, Keluar",
      cancelButtonText: "Batal"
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
    <header className="bg-white shadow-2xs border-b px-4 sm:px-5 flex justify-between items-center z-10 print:hidden h-14">
      <div className="flex items-center gap-3">
        <button onClick={toggleSidebar} className="text-slate-500 hover:text-slate-700 transition-colors cursor-pointer p-1 rounded-md hover:bg-slate-100">
          <Menu className="w-5 h-5" />
        </button>
        <h1 className="text-sm font-semibold text-slate-800 tracking-tight">{getPageTitle(pathname)}</h1>
      </div>
      
      <div className="flex items-center gap-3.5">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center overflow-hidden border border-slate-200">
            <img src={`https://api.dicebear.com/7.x/notionists/svg?seed=${userName}`} alt="Admin" className="w-full h-full object-cover" />
          </div>
          <div className="hidden md:block">
            <p className="text-xs font-bold text-slate-800 leading-none">{userName}</p>
            <p className="text-[10px] text-slate-500 mt-0.5">
              {session?.user?.role === "teacher" ? "Guru / Tenaga Pendidik" : "Administrator EduRafli"}
            </p>
          </div>
        </div>

        <Button 
          variant="outline" 
          size="sm"
          onClick={handleLogout} 
          className="h-8 px-3 text-xs text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700 font-medium cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5 mr-1.5" />
          Logout
        </Button>
      </div>
    </header>
  );
}
