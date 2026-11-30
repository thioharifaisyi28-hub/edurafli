"use client";

import { useState } from "react";
import { Edit, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { deleteStudent, updateStudent } from "./actions";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2 } from "lucide-react";
import Swal from 'sweetalert2';
import withReactContent from 'sweetalert2-react-content';
import { useSession } from "next-auth/react";

const MySwal = withReactContent(Swal);

interface Student {
  id: string;
  name: string;
  email: string;
  nis: string | null;
  gender: string | null;
  batch: string | null;
  classMajor: string | null;
  status: string | null;
}

export function StudentRowActions({ student }: { student: Student }) {
  const { data: session } = useSession();
  const isTeacher = session?.user?.role === "teacher";

  const [editOpen, setEditOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Jika yang login adalah guru, sembunyikan aksi edit dan hapus akun siswa
  if (isTeacher) {
    return null;
  }

  const handleEdit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    MySwal.fire({
      title: "Apakah Anda yakin data yang dimasukkan sudah benar dan ingin menyimpannya?",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Ya, Simpan",
      cancelButtonText: "Batal"
    }).then(async (result) => {
      if (result.isConfirmed) {
        setLoading(true);
        MySwal.showLoading();
        try {
          const actionResult = await updateStudent(student.id, formData);
          
          if (actionResult && !actionResult.success) {
            MySwal.fire("Gagal!", actionResult.error || "Gagal menyimpan perubahan ke database", "error");
            return;
          }

          setEditOpen(false);
          MySwal.fire({
            title: "Berhasil!",
            text: "Data berhasil disimpan!",
            icon: "success"
          });
        } catch (error: any) {
          console.error("FRONTEND SUBMIT ERROR:", error);
          MySwal.fire("Gagal Error System!", error?.message || String(error), "error");
        } finally {
          setLoading(false);
        }
      }
    });
  };

  const handleDelete = async () => {
    MySwal.fire({
      title: "Apakah Anda yakin ingin menonaktifkan dan mengarsipkan data siswa ini?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      cancelButtonColor: "#3085d6",
      confirmButtonText: "Ya, Hapus!",
      cancelButtonText: "Batal"
    }).then(async (result) => {
      if (result.isConfirmed) {
        setDeleteLoading(true);
        MySwal.showLoading();
        try {
          await deleteStudent(student.id);
          MySwal.fire("Berhasil!", "Data siswa berhasil diarsipkan!", "success");
        } catch (error: any) {
          console.error("FRONTEND SUBMIT ERROR:", error);
          MySwal.fire("Gagal Error System!", error?.message || String(error), "error");
        } finally {
          setDeleteLoading(false);
        }
      }
    });
  };

  return (
    <>
      <div className="flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
        <Button 
          onClick={() => setEditOpen(true)}
          variant="ghost" 
          size="sm" 
          className="h-7 text-blue-600 hover:bg-blue-50 hover:text-blue-700 font-semibold px-2 text-xs"
        >
          <Edit className="w-3.5 h-3.5 mr-1" /> Edit
        </Button>
        
        <Button 
          variant="ghost" 
          size="sm" 
          disabled={deleteLoading}
          onClick={handleDelete}
          className="h-7 text-rose-600 hover:bg-rose-50 hover:text-rose-700 font-semibold px-2 text-xs"
        >
          <Trash2 className="w-3.5 h-3.5 mr-1" /> {deleteLoading ? "..." : "Hapus"}
        </Button>
      </div>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="sm:max-w-[700px] p-8">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">Edit Data Siswa</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEdit} className="space-y-6 mt-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor={`nis-${student.id}`} className="text-sm font-semibold text-slate-700">NIS <span className="text-rose-500">*</span></Label>
                <Input id={`nis-${student.id}`} name="nis" required defaultValue={student.nis || ""} className="h-11 bg-slate-50/50" />
              </div>
              <div className="space-y-2">
                <Label htmlFor={`name-${student.id}`} className="text-sm font-semibold text-slate-700">Nama Lengkap <span className="text-rose-500">*</span></Label>
                <Input id={`name-${student.id}`} name="name" required defaultValue={student.name} className="h-11 bg-slate-50/50" />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor={`email-${student.id}`} className="text-sm font-semibold text-slate-700">Email <span className="text-rose-500">*</span></Label>
                <Input id={`email-${student.id}`} name="email" type="email" required defaultValue={student.email} className="h-11 bg-slate-50/50" />
              </div>
              <div className="space-y-2">
                <Label htmlFor={`password-${student.id}`} className="text-sm font-semibold text-slate-700">Password (Opsional)</Label>
                <Input id={`password-${student.id}`} name="password" type="password" placeholder="Kosongkan jika tidak ingin mengubah" className="h-11 bg-slate-50/50" />
              </div>

              <div className="space-y-2">
                <Label htmlFor={`gender-${student.id}`} className="text-sm font-semibold text-slate-700">Jenis Kelamin</Label>
                <Select name="gender" defaultValue={student.gender || "Laki-laki"}>
                  <SelectTrigger className="h-11 bg-slate-50/50">
                    <SelectValue placeholder="Pilih Jenis Kelamin" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Laki-laki">Laki-laki</SelectItem>
                    <SelectItem value="Perempuan">Perempuan</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor={`batch-${student.id}`} className="text-sm font-semibold text-slate-700">Tahun Angkatan</Label>
                <Input id={`batch-${student.id}`} name="batch" defaultValue={student.batch || ""} className="h-11 bg-slate-50/50" />
              </div>

              <div className="space-y-2">
                <Label htmlFor={`classMajor-${student.id}`} className="text-sm font-semibold text-slate-700">Kelas / Jurusan</Label>
                <Select name="classMajor" defaultValue={student.classMajor || "X - IPA 1"}>
                  <SelectTrigger className="h-11 bg-slate-50/50">
                    <SelectValue placeholder="Pilih Kelas/Jurusan" />
                  </SelectTrigger>
                  <SelectContent className="max-h-[250px] overflow-y-auto">
                    <SelectGroup>
                      <SelectLabel>Kelas X</SelectLabel>
                      <SelectItem value="X - IPA 1">X - IPA 1</SelectItem>
                      <SelectItem value="X - IPA 2">X - IPA 2</SelectItem>
                      <SelectItem value="X - IPA 3">X - IPA 3</SelectItem>
                      <SelectItem value="X - IPS 1">X - IPS 1</SelectItem>
                      <SelectItem value="X - IPS 2">X - IPS 2</SelectItem>
                      <SelectItem value="X - IPS 3">X - IPS 3</SelectItem>
                    </SelectGroup>
                    <SelectGroup>
                      <SelectLabel>Kelas XI</SelectLabel>
                      <SelectItem value="XI - IPA 1">XI - IPA 1</SelectItem>
                      <SelectItem value="XI - IPA 2">XI - IPA 2</SelectItem>
                      <SelectItem value="XI - IPA 3">XI - IPA 3</SelectItem>
                      <SelectItem value="XI - IPS 1">XI - IPS 1</SelectItem>
                      <SelectItem value="XI - IPS 2">XI - IPS 2</SelectItem>
                      <SelectItem value="XI - IPS 3">XI - IPS 3</SelectItem>
                    </SelectGroup>
                    <SelectGroup>
                      <SelectLabel>Kelas XII</SelectLabel>
                      <SelectItem value="XII - IPA 1">XII - IPA 1</SelectItem>
                      <SelectItem value="XII - IPA 2">XII - IPA 2</SelectItem>
                      <SelectItem value="XII - IPA 3">XII - IPA 3</SelectItem>
                      <SelectItem value="XII - IPS 1">XII - IPS 1</SelectItem>
                      <SelectItem value="XII - IPS 2">XII - IPS 2</SelectItem>
                      <SelectItem value="XII - IPS 3">XII - IPS 3</SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor={`status-${student.id}`} className="text-sm font-semibold text-slate-700">Status</Label>
                <Select name="status" defaultValue={student.status || "Aktif"}>
                  <SelectTrigger className="h-11 bg-slate-50/50">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Aktif">Aktif</SelectItem>
                    <SelectItem value="Non-Aktif">Non-Aktif</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            <div className="flex justify-end pt-6 border-t border-slate-100 mt-8 gap-3">
              <Button type="button" variant="ghost" onClick={() => setEditOpen(false)}>Batal</Button>
              <Button type="submit" disabled={loading} className="bg-[#1e3a8a] hover:bg-blue-900 text-white shadow-sm px-6 h-10 font-semibold">
                {loading ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Menyimpan...</> : "Simpan Perubahan"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
