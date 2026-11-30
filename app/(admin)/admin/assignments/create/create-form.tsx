"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createAssignment, updateAssignment } from "../actions";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CLASS_LIST } from "@/lib/constants";
import { Send, CloudUpload, Calendar as CalendarIcon, Loader2 } from "lucide-react";
import Swal from 'sweetalert2';
import withReactContent from 'sweetalert2-react-content';

const MySwal = withReactContent(Swal);

export function CreateForm({ initialData }: { initialData?: any }) {
  const [loading, setLoading] = useState(false);
  const [fileName, setFileName] = useState<string | null>(initialData?.file_url ? initialData.file_url.split('/').pop() : null);
  const router = useRouter();

  const formatDeadlineForInput = (dateStr: string) => {
    if (!dateStr) return "";
    const d = new Date(dateStr);
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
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
          const response = initialData 
            ? await updateAssignment(initialData.id, formData)
            : await createAssignment(formData);

          if (response && response.success) {
            MySwal.fire({
              title: "Berhasil!",
              text: `Tugas berhasil ${initialData ? 'diperbarui' : 'dipublikasikan'}! 🎉`,
              icon: "success"
            }).then(() => {
              router.push("/admin/assignments");
              router.refresh();
            });
          } else {
            throw new Error((response as any)?.error || "Terjadi kesalahan.");
          }
        } catch (error: any) {
          console.error(error);
          MySwal.fire("Gagal", error.message || "Gagal menyimpan tugas. Silakan coba lagi.", "error");
        } finally {
          setLoading(false);
        }
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white px-4 py-2 rounded-2xl shadow-sm border border-slate-100 flex flex-col flex-1 min-h-0 h-full">
      <div className="flex-1 min-h-0 flex flex-col gap-2">
        
        {/* Row 1: Judul */}
        <div className="space-y-2">
          <Label htmlFor="title" className="text-slate-700 font-semibold">Judul Tugas <span className="text-rose-500">*</span></Label>
          <Input id="title" name="title" defaultValue={initialData?.title} required placeholder="Contoh: Tugas Mandiri 03 - Analisis Persamaan Diferensial" className="h-11 bg-slate-50/50 border-slate-200" />
        </div>

        {/* Row 2: Mapel & Kelas */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          <div className="space-y-2">
            <Label htmlFor="subject" className="text-slate-700 font-semibold">Mata Pelajaran <span className="text-rose-500">*</span></Label>
            <Input id="subject" name="subject" defaultValue={initialData?.subject} required type="text" placeholder="Masukkan nama mata pelajaran (Cth: Biologi Dasar)" className="h-11 bg-slate-50/50 border-slate-200" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="kelas" className="text-slate-700 font-semibold">Target Kelas <span className="text-rose-500">*</span></Label>
            <Select name="kelas" defaultValue={initialData?.targetClass} required>
              <SelectTrigger id="kelas" className="w-full h-11 bg-slate-50/50 border-slate-200">
                <SelectValue placeholder="Pilih Target Kelas..." />
              </SelectTrigger>
              <SelectContent className="max-h-[250px] overflow-y-auto">
                {CLASS_LIST.map((cls) => (
                  <SelectItem key={cls} value={cls}>
                    {cls}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Row 2.5: Referensi */}
        <div className="space-y-2">
          <Label htmlFor="externalLink" className="text-slate-700 font-semibold">Link Referensi Tambahan (Opsional, Cth: URL Video YouTube)</Label>
          <Input id="externalLink" name="externalLink" defaultValue={initialData?.externalLink || ""} type="url" placeholder="https://youtube.com/..." className="h-11 bg-slate-50/50 border-slate-200" />
        </div>

        {/* Row 3: Deskripsi */}
        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <Label htmlFor="description" className="text-slate-700 font-semibold">Deskripsi Tugas <span className="text-rose-500">*</span></Label>
            <span className="text-xs text-slate-400">Maks. 2000 karakter</span>
          </div>
          <Textarea 
            id="description" 
            name="description" 
            defaultValue={initialData?.description}
            required 
            placeholder="Tuliskan instruksi pengerjaan tugas secara rinci, kriteria penilaian, atau format pengumpulan yang diharapkan..." 
            className="resize-none bg-slate-50/50 border-slate-200 p-3 leading-relaxed" 
            rows={2}
          />
        </div>

        {/* Row 4: Deadline & Upload */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          <div className="space-y-2 flex flex-col">
            <Label htmlFor="deadline" className="text-slate-700 font-semibold mb-1">Tenggat Waktu / Deadline <span className="text-rose-500">*</span></Label>
            <div className="relative">
              <CalendarIcon className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <Input id="deadline" name="deadline" defaultValue={initialData?.deadline ? formatDeadlineForInput(initialData.deadline) : ""} type="datetime-local" required className="h-11 bg-slate-50/50 border-slate-200 pl-10 cursor-text" />
            </div>
            <p className="text-xs text-slate-500 mt-2">Siswa tidak dapat mengumpulkan setelah waktu ini bila pembatasan aktif.</p>
          </div>

          <div className="space-y-2">
            <Label className="text-slate-700 font-semibold">Upload Materi Pendukung</Label>
            <label htmlFor="file" className="border-2 border-dashed border-blue-200 bg-blue-50/50 rounded-xl py-2 flex flex-col items-center justify-center text-center cursor-pointer hover:bg-blue-50 transition-colors h-16 block relative">
              <div className="flex items-center gap-2">
                <CloudUpload className="w-5 h-5 text-blue-600" />
                <p className="text-sm font-semibold text-blue-700">Tarik & lepas file di sini <span className="font-normal text-slate-500">atau Telusuri</span></p>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">{fileName ? `File terpilih: ${fileName}` : "Mendukung PDF, DOCX, PPTX, atau ZIP (Maks. 25MB)"}</p>
              <input type="file" id="file" name="file" className="hidden" accept=".pdf,.docx,.pptx,.zip" onChange={(e) => {
                setFileName(e.target.files?.[0]?.name || null);
              }} />
            </label>
          </div>
        </div>

        {/* Row 5: Actions */}
        <div className="mt-auto pt-3 border-t border-gray-200 flex items-center justify-between flex-col sm:flex-row gap-2 shrink-0">
          <div className="flex flex-wrap items-center gap-6">
            <div className="flex items-center gap-2 cursor-pointer group">
              <input type="checkbox" id="late" name="late" defaultChecked={initialData?.allowLate} className="w-4 h-4 rounded border-slate-300 text-blue-600 cursor-pointer focus:ring-blue-500" />
              <Label htmlFor="late" className="text-sm font-medium text-slate-600 cursor-pointer group-hover:text-slate-800">Izinkan Pengumpulan Terlambat</Label>
            </div>
            <div className="flex items-center gap-2 cursor-pointer group">
              <input type="checkbox" id="notif" defaultChecked className="w-4 h-4 rounded border-slate-300 text-blue-600 cursor-pointer focus:ring-blue-500" />
              <Label htmlFor="notif" className="text-sm font-medium text-slate-600 cursor-pointer group-hover:text-slate-800">Kirim Notifikasi ke Siswa</Label>
            </div>
          </div>

          <div className="flex gap-3 w-full sm:w-auto">
            <Button type="button" variant="ghost" disabled={loading} className="text-slate-600 font-semibold hover:bg-slate-100 flex-1 sm:flex-none" onClick={() => router.push('/admin/assignments')}>
              Batal
            </Button>
            <Button type="submit" disabled={loading} className="bg-[#1e3a8a] hover:bg-blue-900 text-white font-semibold px-6 shadow-sm flex-1 sm:flex-none">
              {loading ? (
                <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Menyimpan...</>
              ) : (
                <><Send className="w-4 h-4 mr-2" /> Simpan Tugas</>
              )}
            </Button>
          </div>
        </div>

      </div>
    </form>
  );
}
