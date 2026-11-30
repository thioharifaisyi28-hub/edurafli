"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { createStudent } from "./actions";
import { UserPlus, Loader2 } from "lucide-react";
import Swal from 'sweetalert2';
import withReactContent from 'sweetalert2-react-content';

const MySwal = withReactContent(Swal);

export function CreateStudentDialog() {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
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
          const actionResult = await createStudent(formData);
          
          if (actionResult && !actionResult.success) {
            MySwal.fire("Gagal!", actionResult.error || "Gagal menyimpan data ke database", "error");
            return;
          }

          setOpen(false);
          MySwal.fire({
            title: "Berhasil!",
            text: "Data berhasil disimpan!",
            icon: "success"
          });
        } catch (error) {
          console.error(error);
          MySwal.fire("Gagal", "Terjadi kesalahan sistem saat menambahkan siswa.", "error");
        } finally {
          setLoading(false);
        }
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button className="bg-[#1e3a8a] hover:bg-blue-900 text-white h-10 px-4 shadow-sm font-semibold text-[13px]" />}>
        <UserPlus className="w-4 h-4 mr-2" /> Tambah Siswa
      </DialogTrigger>
      <DialogContent className="sm:max-w-[700px] p-8">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">Tambah Siswa Baru</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-6 mt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="nis" className="text-sm font-semibold text-slate-700">NIS <span className="text-rose-500">*</span></Label>
              <Input id="nis" name="nis" required placeholder="Cth: 20241001" className="h-11 bg-slate-50/50" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="name" className="text-sm font-semibold text-slate-700">Nama Lengkap <span className="text-rose-500">*</span></Label>
              <Input id="name" name="name" required placeholder="Cth: Bima Arya Pratama" className="h-11 bg-slate-50/50" />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="email" className="text-sm font-semibold text-slate-700">Email <span className="text-rose-500">*</span></Label>
              <Input id="email" name="email" type="email" required placeholder="siswa@lms.com" className="h-11 bg-slate-50/50" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password" className="text-sm font-semibold text-slate-700">Password <span className="text-rose-500">*</span></Label>
              <Input id="password" name="password" type="password" required placeholder="••••••••" className="h-11 bg-slate-50/50" />
            </div>

            <div className="space-y-2">
              <Label htmlFor="gender" className="text-sm font-semibold text-slate-700">Jenis Kelamin</Label>
              <Select name="gender" defaultValue="Laki-laki">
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
              <Label htmlFor="batch" className="text-sm font-semibold text-slate-700">Tahun Angkatan</Label>
              <Input id="batch" name="batch" placeholder="Cth: Angkatan 2024" defaultValue="Angkatan 2024" className="h-11 bg-slate-50/50" />
            </div>

            <div className="space-y-2">
              <Label htmlFor="classMajor" className="text-sm font-semibold text-slate-700">Kelas / Jurusan</Label>
              <Select name="classMajor" defaultValue="XII - IPA 1">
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
              <Label htmlFor="status" className="text-sm font-semibold text-slate-700">Status</Label>
              <Select name="status" defaultValue="Aktif">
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
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Batal</Button>
            <Button type="submit" disabled={loading} className="bg-[#1e3a8a] hover:bg-blue-900 text-white shadow-sm px-6 h-10 font-semibold">
              {loading ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Menyimpan...</> : "Simpan Data"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
