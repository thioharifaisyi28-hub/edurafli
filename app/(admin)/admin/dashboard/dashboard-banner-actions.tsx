"use client";

import { useState } from "react";
import { Plus, BarChart3, Users, UserCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { UnifiedCreateModal } from "@/app/(admin)/admin/assignments/unified-create-modal";
import { RealtimeClock } from "./realtime-clock";

export function DashboardBannerActions() {
  const { data: session } = useSession();
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const router = useRouter();

  const isTeacher = session?.user?.role === "teacher";

  return (
    <>
      <div className="w-full sm:w-fit flex flex-col gap-2 shrink-0">
        <div className="flex items-center gap-2 w-full">
          {isTeacher ? (
            <>
              <Button
                type="button"
                onClick={() => setIsCreateModalOpen(true)}
                className="w-full sm:w-auto bg-white hover:bg-blue-50 text-blue-900 font-extrabold shadow-md shadow-black/10 hover:shadow-lg hover:scale-105 active:scale-95 transition-all duration-200 h-9 sm:h-9.5 px-4 text-xs rounded-lg cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5 stroke-[3]" /> Buat Tugas Baru
              </Button>

              <Link href="/admin/report" className="flex-1 sm:flex-initial">
                <Button
                  type="button"
                  variant="outline"
                  className="w-full sm:w-auto bg-white/10 hover:bg-white/20 text-white border-white/25 font-bold h-9 sm:h-9.5 px-3.5 text-xs rounded-lg cursor-pointer backdrop-blur-sm transition-all duration-200 flex items-center justify-center whitespace-nowrap"
                >
                  <BarChart3 className="w-3.5 h-3.5 mr-1.5" /> Buku Nilai
                </Button>
              </Link>
            </>
          ) : (
            <>
              <Link href="/admin/students" className="flex-1 sm:flex-initial">
                <Button
                  type="button"
                  className="w-full sm:w-auto bg-white hover:bg-blue-50 text-blue-900 font-extrabold shadow-md shadow-black/10 hover:shadow-lg hover:scale-105 active:scale-95 transition-all duration-200 h-9 sm:h-9.5 px-3.5 text-xs rounded-lg cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <Users className="w-3.5 h-3.5" /> Kelola Siswa
                </Button>
              </Link>

              <Link href="/admin/teachers" className="flex-1 sm:flex-initial">
                <Button
                  type="button"
                  variant="outline"
                  className="w-full sm:w-auto bg-white/10 hover:bg-white/20 text-white border-white/25 font-bold h-9 sm:h-9.5 px-3 text-xs rounded-lg cursor-pointer backdrop-blur-sm transition-all duration-200 flex items-center justify-center whitespace-nowrap"
                >
                  <UserCheck className="w-3.5 h-3.5 mr-1.5" /> Data Guru
                </Button>
              </Link>
            </>
          )}
        </div>

        {/* Fitur Tanggal & Jam Menit Detik Real Time (Selaras dengan Tombol) */}
        <RealtimeClock />
      </div>

      {/* Modal Terpadu Buat Modul & Tugas Baru (Sesuai Foto ke-3) */}
      <UnifiedCreateModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSaved={() => {
          router.refresh();
        }}
      />
    </>
  );
}
