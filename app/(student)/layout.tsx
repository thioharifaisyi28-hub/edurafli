"use client";

import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import { StudentSidebar } from "@/components/student-sidebar";
import { StudentTopbar } from "@/components/student-topbar";

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const pathname = usePathname();

  // Tutup drawer mobile secara otomatis setiap kali rute halaman berpindah
  useEffect(() => {
    setIsMobileOpen(false);
  }, [pathname]);

  // Fungsi toggle cerdas: di layar mobile membuka drawer overlay, di desktop memperkecil sidebar
  const toggleSidebar = () => {
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      setIsMobileOpen((prev) => !prev);
    } else {
      setIsSidebarOpen((prev) => !prev);
    }
  };

  return (
    <div className="min-h-screen h-screen flex bg-slate-50 font-sans overflow-hidden">
      {/* Komponen Sidebar Siswa: Mendukung Collapse Desktop (w-64 <-> w-20) & Drawer Mobile */}
      <StudentSidebar
        isSidebarOpen={isSidebarOpen}
        setIsSidebarOpen={setIsSidebarOpen}
        isMobileOpen={isMobileOpen}
        setIsMobileOpen={setIsMobileOpen}
      />

      {/* Area Konten Utama: Menggunakan flex-1 sehingga otomatis melebar/menyesuaikan ruang */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden transition-all duration-300">
        <StudentTopbar
          isSidebarOpen={isSidebarOpen}
          toggleSidebar={toggleSidebar}
        />

        <main className="p-4 sm:p-6 lg:p-8 flex-1 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
