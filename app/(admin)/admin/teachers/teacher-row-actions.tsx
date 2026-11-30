"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Edit, Trash2, KeyRound, MoreVertical } from "lucide-react";
import { Teacher, SubjectItem } from "./types";
import { TeacherFormDialog } from "./teacher-form-dialog";
import Swal from "sweetalert2";
import withReactContent from "sweetalert2-react-content";
import { toast } from "sonner";

const MySwal = withReactContent(Swal);

interface TeacherRowActionsProps {
  teacher: Teacher;
  onRefresh: () => void;
  availableSubjects?: SubjectItem[];
}

export function TeacherRowActions({
  teacher,
  onRefresh,
  availableSubjects = [],
}: TeacherRowActionsProps) {
  const [isEditOpen, setIsEditOpen] = useState(false);

  // Handle Reset Password
  const handleResetPassword = async () => {
    const { value: newPassword } = await MySwal.fire({
      title: "Reset Password Guru",
      text: `Masukkan password baru untuk akun ${teacher.name} (NIP: ${teacher.nip}):`,
      input: "text",
      inputLabel: "Password Baru",
      inputValue: "guru123",
      inputPlaceholder: "Ketik password baru...",
      showCancelButton: true,
      confirmButtonText: "Simpan Password",
      cancelButtonText: "Batal",
      confirmButtonColor: "#1e3a8a",
      inputValidator: (value) => {
        if (!value || value.trim().length < 5) {
          return "Password minimal 5 karakter!";
        }
      },
    });

    if (newPassword) {
      try {
        MySwal.showLoading();
        const res = await fetch("/api/admin/teachers", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: teacher.id,
            password: newPassword.trim(),
          }),
        });

        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.error || "Gagal mereset password");
        }

        MySwal.fire({
          title: "Berhasil!",
          text: `Password untuk ${teacher.name} berhasil diubah menjadi: "${newPassword}"`,
          icon: "success",
          confirmButtonColor: "#1e3a8a",
        });
        onRefresh();
      } catch (err: any) {
        MySwal.fire("Gagal!", err?.message || "Terjadi kesalahan sistem", "error");
      }
    }
  };

  // Handle Soft Delete / Deactivate
  const handleDelete = () => {
    MySwal.fire({
      title: "Konfirmasi Penghapusan Guru",
      text: `Apakah Anda yakin ingin menonaktifkan dan mengarsipkan data guru ${teacher.name}? Akun login guru ini juga akan dinonaktifkan.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#e11d48",
      cancelButtonColor: "#64748b",
      confirmButtonText: "Ya, Nonaktifkan",
      cancelButtonText: "Batal",
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          MySwal.showLoading();
          const res = await fetch(`/api/admin/teachers?id=${teacher.id}`, {
            method: "DELETE",
          });

          const data = await res.json();
          if (!res.ok || !data.success) {
            throw new Error(data.error || "Gagal menghapus data guru");
          }

          MySwal.fire("Berhasil!", "Data guru berhasil dinonaktifkan.", "success");
          onRefresh();
        } catch (err: any) {
          MySwal.fire("Gagal!", err?.message || "Terjadi kesalahan sistem", "error");
        }
      }
    });
  };

  return (
    <>
      <div className="flex items-center justify-end gap-1.5">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setIsEditOpen(true)}
          className="h-8 px-2.5 text-xs text-blue-700 hover:text-blue-800 hover:bg-blue-50 font-medium cursor-pointer"
          title="Edit Data Guru"
        >
          <Edit className="w-3.5 h-3.5 mr-1" /> Edit
        </Button>

        <Button
          variant="ghost"
          size="sm"
          onClick={handleResetPassword}
          className="h-8 px-2 text-xs text-amber-700 hover:text-amber-800 hover:bg-amber-50 font-medium cursor-pointer"
          title="Reset Password Akun"
        >
          <KeyRound className="w-3.5 h-3.5 mr-1" /> Reset
        </Button>

        <Button
          variant="ghost"
          size="sm"
          onClick={handleDelete}
          className="h-8 px-2 text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50 font-medium cursor-pointer"
          title="Hapus / Nonaktifkan"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </Button>
      </div>

      {isEditOpen && (
        <TeacherFormDialog
          teacherToEdit={teacher}
          isOpen={isEditOpen}
          onClose={() => setIsEditOpen(false)}
          onSuccess={onRefresh}
          availableSubjects={availableSubjects}
        />
      )}
    </>
  );
}
