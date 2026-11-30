"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Upload } from "lucide-react";
import * as XLSX from "xlsx";
import Swal from "sweetalert2";
import withReactContent from "sweetalert2-react-content";
import { useRouter } from "next/navigation";
import { importStudentsFromExcel, ImportResult } from "./actions";

const MySwal = withReactContent(Swal);

export function ImportStudentButton() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      // 1. Baca dan parse file Excel
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(new Uint8Array(data), { type: "array" });

      if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
        MySwal.fire({
          icon: "error",
          title: "Format Excel Tidak Valid",
          text: "File Excel tidak memiliki lembar kerja (worksheet).",
          confirmButtonColor: "#2563eb",
        });
        if (fileInputRef.current) fileInputRef.current.value = "";
        return;
      }

      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const jsonData = XLSX.utils.sheet_to_json(worksheet, { defval: "" });

      if (!jsonData || jsonData.length === 0) {
        MySwal.fire({
          icon: "warning",
          title: "File Excel Kosong",
          text: "Tidak ditemukan baris data siswa di dalam file Excel yang dipilih.",
          confirmButtonColor: "#2563eb",
        });
        if (fileInputRef.current) fileInputRef.current.value = "";
        return;
      }

      const fileSizeKb = (file.size / 1024).toFixed(1);

      // 2. SWEETALERT SEBELUM EKSEKUSI (Konfirmasi Impor)
      const confirmResult = await MySwal.fire({
        title: `<div style="font-size: 1.25rem; font-weight: 700; color: #1e293b;">Konfirmasi Impor Data Siswa</div>`,
        html: `
          <div style="text-align: left; font-size: 0.85rem; color: #475569; margin-top: 0.5rem; line-height: 1.5; font-family: inherit;">
            <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 0.75rem; padding: 0.85rem; margin-bottom: 0.85rem;">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.35rem;">
                <span style="font-weight: 600; color: #1e3a8a;">📁 File: <strong>${file.name}</strong></span>
                <span style="background: #dbeafe; color: #1e40af; font-size: 0.75rem; padding: 0.15rem 0.5rem; border-radius: 9999px; font-weight: 600;">${fileSizeKb} KB</span>
              </div>
              <div style="font-size: 0.8rem; color: #2563eb;">
                📊 Terdeteksi <strong>${jsonData.length} baris data siswa</strong> pada sheet <em>"${sheetName}"</em>.
              </div>
            </div>

            <p style="margin-bottom: 0.65rem; color: #64748b;">
              Sistem akan memvalidasi NIS, Nama, format Email, dan mendeteksi duplikasi baik di dalam file maupun di database secara otomatis.
            </p>

            <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 0.5rem; padding: 0.6rem; font-size: 0.78rem; color: #475569;">
              💡 <strong>Catatan:</strong> Jika terdapat data yang sudah ada di sistem (duplikat NIS/Email), data tersebut akan dilewati dan dilaporkan alasannya secara rinci.
            </div>
          </div>
        `,
        icon: "question",
        showCancelButton: true,
        confirmButtonText: "Ya, Mulai Impor",
        cancelButtonText: "Batal",
        confirmButtonColor: "#1e3a8a",
        cancelButtonColor: "#94a3b8",
        reverseButtons: true,
        customClass: {
          popup: "rounded-2xl shadow-2xl p-6 border border-slate-100",
          confirmButton: "px-5 py-2.5 rounded-xl font-semibold text-sm shadow-sm",
          cancelButton: "px-5 py-2.5 rounded-xl font-semibold text-sm",
        },
      });

      if (!confirmResult.isConfirmed) {
        if (fileInputRef.current) fileInputRef.current.value = "";
        return;
      }

      // 3. TAMPILKAN LOADING SWEETALERT SAAT PROSES
      setLoading(true);
      MySwal.fire({
        title: `<div style="font-size: 1.15rem; font-weight: 700; color: #1e293b;">Sedang Mengimpor Data Siswa...</div>`,
        html: `
          <div style="text-align: center; font-size: 0.85rem; color: #64748b; padding: 0.5rem 0;">
            <p style="margin-bottom: 0.4rem;">Memvalidasi setiap baris data dan menyinkronkan dengan database...</p>
            <p style="font-size: 0.75rem; color: #94a3b8;">Mohon jangan menutup halaman ini.</p>
          </div>
        `,
        allowOutsideClick: false,
        allowEscapeKey: false,
        showConfirmButton: false,
        didOpen: () => {
          MySwal.showLoading();
        },
        customClass: {
          popup: "rounded-2xl shadow-xl p-6",
        },
      });

      // 4. EKSEKUSI IMPORT DI SERVER ACTION
      const result: ImportResult = await importStudentsFromExcel(jsonData);

      // 5. SWEETALERT SESUDAH EKSEKUSI DENGAN UKURAN DAN RINCIAN ADAPTIF
      const hasSkipped = result.skippedCount > 0;
      const isFullSuccess = result.importedCount > 0 && !hasSkipped;
      const isFailed = result.importedCount === 0;

      // Atur lebar modal menyesuaikan jumlah data dan ada/tidaknya catatan data yang dilewati
      const modalWidth = hasSkipped ? "680px" : "500px";

      let statusIcon: "success" | "warning" | "error" = "success";
      let statusTitle = "Impor Data Siswa Berhasil!";
      let statusSubtitle = `Seluruh ${result.importedCount} data siswa berhasil diimpor tanpa kendala.`;

      if (hasSkipped && result.importedCount > 0) {
        statusIcon = "warning";
        statusTitle = "Impor Selesai dengan Sebagian Data Dilewati";
        statusSubtitle = `${result.importedCount} data siswa berhasil masuk, namun ${result.skippedCount} data tidak dapat diimpor.`;
      } else if (isFailed) {
        statusIcon = "error";
        statusTitle = "Impor Data Siswa Gagal";
        statusSubtitle = result.error || `Tidak ada data siswa yang berhasil diimpor dari total ${result.total} baris.`;
      }

      // Rincian HTML untuk Data yang Tidak Masuk (Beserta Alasannya)
      let skippedHtml = "";
      if (hasSkipped) {
        skippedHtml = `
          <div style="margin-top: 1rem; text-align: left;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem;">
              <span style="font-size: 0.82rem; font-weight: 700; color: #991b1b; display: flex; align-items: center; gap: 0.35rem;">
                <span>⚠️</span> Rincian ${result.skippedCount} Data yang Tidak Masuk & Alasannya:
              </span>
              <span style="font-size: 0.72rem; color: #94a3b8; font-weight: 500;">(Scroll untuk melihat semua)</span>
            </div>
            
            <div style="max-height: 200px; overflow-y: auto; background: #fff1f2; border: 1px solid #fecdd3; border-radius: 0.65rem; padding: 0.5rem; display: flex; flex-direction: column; gap: 0.45rem;">
              ${result.skippedDetails
                .map(
                  (item) => `
                <div style="background: #ffffff; border: 1px solid #ffe4e6; border-radius: 0.5rem; padding: 0.5rem 0.65rem; display: flex; align-items: flex-start; gap: 0.6rem; font-size: 0.78rem;">
                  <span style="background: #f43f5e; color: #ffffff; font-size: 0.7rem; font-weight: 700; padding: 0.15rem 0.45rem; border-radius: 0.35rem; white-space: nowrap; flex-shrink: 0; margin-top: 0.1rem;">
                    Baris ${item.row}
                  </span>
                  <div style="flex: 1; min-width: 0;">
                    <div style="font-weight: 600; color: #1e293b; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                      ${item.name} <span style="color: #64748b; font-weight: 400; font-family: monospace;">(NIS: ${item.nis})</span>
                    </div>
                    <div style="color: #e11d48; font-size: 0.75rem; font-weight: 500; margin-top: 0.2rem; display: flex; align-items: center; gap: 0.3rem;">
                      <span>•</span> <span>${item.reason}</span>
                    </div>
                  </div>
                </div>
              `
                )
                .join("")}
            </div>
          </div>
        `;
      }

      // Rincian HTML untuk Data yang Berhasil
      let successSampleHtml = "";
      if (result.importedCount > 0 && result.importedSample && result.importedSample.length > 0) {
        successSampleHtml = `
          <div style="margin-top: 0.85rem; text-align: left; background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 0.65rem; padding: 0.65rem 0.85rem;">
            <div style="font-size: 0.78rem; font-weight: 700; color: #166534; margin-bottom: 0.35rem; display: flex; align-items: center; gap: 0.35rem;">
              <span>✅</span> Contoh Data Berhasil Masuk (${result.importedSample.length} dari ${result.importedCount} siswa):
            </div>
            <div style="font-size: 0.75rem; color: #15803d; line-height: 1.4;">
              ${result.importedSample.map((s) => `<strong>${s.name}</strong> (NIS: ${s.nis} • ${s.classMajor})`).join(", ")}
            </div>
          </div>
        `;
      }

      await MySwal.fire({
        title: `<div style="font-size: 1.25rem; font-weight: 700; color: #1e293b;">${statusTitle}</div>`,
        html: `
          <div style="font-family: inherit; margin-top: 0.4rem;">
            <p style="font-size: 0.85rem; color: #64748b; margin-bottom: 0.85rem;">${statusSubtitle}</p>

            <!-- Ringkasan Statistik Kartu Adaptif -->
            <div style="display: grid; grid-template-columns: repeat(${hasSkipped ? 3 : 2}, minmax(0, 1fr)); gap: 0.5rem; margin-bottom: 0.5rem;">
              <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 0.65rem; padding: 0.6rem; text-align: center;">
                <div style="font-size: 0.72rem; font-weight: 600; color: #64748b; text-transform: uppercase;">Total Data</div>
                <div style="font-size: 1.35rem; font-weight: 800; color: #1e293b; margin-top: 0.15rem;">${result.total}</div>
              </div>

              <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 0.65rem; padding: 0.6rem; text-align: center;">
                <div style="font-size: 0.72rem; font-weight: 600; color: #166534; text-transform: uppercase;">Berhasil Masuk</div>
                <div style="font-size: 1.35rem; font-weight: 800; color: #15803d; margin-top: 0.15rem;">${result.importedCount}</div>
              </div>

              ${
                hasSkipped
                  ? `
                <div style="background: #fff1f2; border: 1px solid #fecdd3; border-radius: 0.65rem; padding: 0.6rem; text-align: center;">
                  <div style="font-size: 0.72rem; font-weight: 600; color: #991b1b; text-transform: uppercase;">Tidak Masuk</div>
                  <div style="font-size: 1.35rem; font-weight: 800; color: #e11d48; margin-top: 0.15rem;">${result.skippedCount}</div>
                </div>
              `
                  : ""
              }
            </div>

            ${successSampleHtml}
            ${skippedHtml}
          </div>
        `,
        icon: statusIcon,
        width: modalWidth,
        confirmButtonText: "Selesai & Perbarui Tampilan",
        confirmButtonColor: isFailed ? "#e11d48" : "#1e3a8a",
        customClass: {
          popup: "rounded-2xl shadow-2xl p-6 border border-slate-100",
          confirmButton: "px-6 py-2.5 rounded-xl font-semibold text-sm shadow-sm",
        },
      });

      // Segarkan tampilan data agar siswa yang baru diimpor langsung muncul di tabel & kartu
      router.refresh();
    } catch (error) {
      console.error("Gagal memparsing file:", error);
      MySwal.fire({
        icon: "error",
        title: "Gagal Membaca File Excel",
        text: "Pastikan format file adalah spreadsheet Excel (.xlsx / .xls) yang valid.",
        confirmButtonColor: "#2563eb",
      });
    } finally {
      setLoading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleButtonClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <>
      <input
        type="file"
        accept=".xlsx, .xls"
        className="hidden"
        ref={fileInputRef}
        onChange={handleFileChange}
      />
      <Button
        variant="outline"
        className="bg-white border-slate-200 text-slate-700 hover:bg-slate-50 shadow-sm h-10 px-4 font-semibold text-[13px] cursor-pointer"
        onClick={handleButtonClick}
        disabled={loading}
      >
        <Upload className="w-4 h-4 mr-2" />
        {loading ? "Mengimpor..." : "Impor Data"}
      </Button>
    </>
  );
}

