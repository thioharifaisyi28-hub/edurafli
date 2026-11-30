"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Trash2, Loader2, Eye, Pencil } from "lucide-react";
import { deleteAssignment } from "./actions";
import Swal from 'sweetalert2';
import withReactContent from 'sweetalert2-react-content';

const MySwal = withReactContent(Swal);

export function AssignmentRowActions({ assignmentId }: { assignmentId: string }) {
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = () => {
    MySwal.fire({
      title: "Apakah Anda yakin ingin menghapus tugas ini? (Tugas akan diarsipkan)",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      cancelButtonColor: "#3085d6",
      confirmButtonText: "Ya, Hapus!",
      cancelButtonText: "Batal"
    }).then(async (result) => {
      if (result.isConfirmed) {
        setIsDeleting(true);
        MySwal.showLoading();
        try {
          await deleteAssignment(assignmentId);
          MySwal.fire("Berhasil!", "Tugas berhasil dihapus dari daftar!", "success");
        } catch (error) {
          console.error(error);
          MySwal.fire("Gagal", "Terjadi kesalahan saat menghapus tugas.", "error");
        } finally {
          setIsDeleting(false);
        }
      }
    });
  };

  return (
    <div className="mt-auto p-4 border-t border-gray-100 flex justify-end gap-2 bg-gray-50/50 rounded-b-xl">
      <Button asChild size="sm" variant="outline" className="text-blue-600 border-blue-200 hover:bg-blue-50 font-semibold h-9 px-4">
        <Link href={`/admin/assignments/${assignmentId}`}>Lihat & Nilai</Link>
      </Button>
      <Button asChild size="icon" variant="outline" className="h-9 w-9 shrink-0 text-amber-600 border-amber-200 hover:bg-amber-50">
        <Link href={`/admin/assignments/${assignmentId}/edit`}>
          <Pencil className="w-4 h-4" />
        </Link>
      </Button>
      <Button 
        size="icon" 
        variant="destructive" 
        onClick={handleDelete} 
        disabled={isDeleting}
        className="h-9 w-9 shrink-0"
      >
        {isDeleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
      </Button>
    </div>
  );
}
