"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Upload, Loader2, Download } from "lucide-react";
import * as XLSX from "xlsx";
import Swal from "sweetalert2";
import withReactContent from "sweetalert2-react-content";
import { useRouter } from "next/navigation";

const MySwal = withReactContent(Swal);

interface ImportTeacherButtonProps {
  onSuccess?: () => void;
}

export function ImportTeacherButton({ onSuccess }: ImportTeacherButtonProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleDownloadTemplate = () => {
    const templateData = [
      {
        NIP: "19830415 200902 2 005",
        "Nama Lengkap": "Dr. Revinka Ayu S.Kom., M.Kom",
        Email: "revinka@edurafli.com",
        "Mata Pelajaran": "PEMOGRAMAN WEB II, SISTEM INFORMASI MANAJEMEN",
        "Kelas Ajar": "X - IPA 1, XI - IPA 1, XII - IPA 1",
        "Wali Kelas": "X - IPA 1",
        Status: "Aktif",
        Password: "password123",
      },
      {
        NIP: "19790614 200501 1 003",
        "Nama Lengkap": "Bambang Suryono, M.Pd",
        Email: "bambang.matematika@edurafli.sch.id",
        "Mata Pelajaran": "MATEMATIKA",
        "Kelas Ajar": "X - IPA 1, XI - IPA 1",
        "Wali Kelas": "XI - IPA 1",
        Status: "Aktif",
        Password: "password123",
      },
    ];

    const worksheet = XLSX.utils.json_to_sheet(templateData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Data Guru");
    XLSX.writeFile(workbook, "Template_Impor_Guru_EduRafli.xlsx");
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(new Uint8Array(data), { type: "array" });

      if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
        MySwal.fire({
          icon: "error",
          title: "Format Excel Tidak Valid",
          text: "File Excel tidak memiliki lembar kerja (worksheet).",
          confirmButtonColor: "#1e3a8a",
        });
        if (fileInputRef.current) fileInputRef.current.value = "";
        return;
      }

      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const jsonData: any[] = XLSX.utils.sheet_to_json(worksheet, { defval: "" });

      if (!jsonData || jsonData.length === 0) {
        MySwal.fire({
          icon: "warning",
          title: "File Excel Kosong",
          text: "Tidak ditemukan baris data guru di dalam file Excel yang dipilih.",
          confirmButtonColor: "#1e3a8a",
        });
        if (fileInputRef.current) fileInputRef.current.value = "";
        return;
      }

      const confirmResult = await MySwal.fire({
        title: "Konfirmasi Impor Data Guru",
        html: `
          <div style="text-align: left; font-size: 0.85rem; color: #475569; line-height: 1.5;">
            <p>Terdeteksi <strong>${jsonData.length} baris data guru</strong> dari file <em>${file.name}</em>.</p>
            <p style="margin-top: 6px;">Sistem akan membuat profil guru serta akun login untuk setiap baris data yang valid.</p>
          </div>
        `,
        icon: "question",
        showCancelButton: true,
        confirmButtonText: "Ya, Impor Sekarang",
        cancelButtonText: "Batal",
        confirmButtonColor: "#1e3a8a",
      });

      if (!confirmResult.isConfirmed) {
        if (fileInputRef.current) fileInputRef.current.value = "";
        return;
      }

      setLoading(true);
      MySwal.showLoading();

      let successCount = 0;
      let errorCount = 0;

      for (const row of jsonData) {
        const nip = String(row["NIP"] || row["nip"] || "").trim();
        const name = String(row["Nama Lengkap"] || row["Nama"] || row["name"] || "").trim();
        const email = String(row["Email"] || row["email"] || "").trim();
        const rawSubjects = String(row["Mata Pelajaran"] || row["Mapel"] || row["subjects"] || "").trim();
        const rawClasses = String(row["Kelas Ajar"] || row["Kelas"] || row["assigned_classes"] || "").trim();
        const homeroomClass = String(row["Wali Kelas"] || row["homeroom_class"] || "").trim();
        const status = String(row["Status"] || row["status"] || "Aktif").trim();
        const password = String(row["Password"] || row["password"] || nip).trim();

        if (!nip || !name || !email) {
          errorCount++;
          continue;
        }

        const subjects = rawSubjects
          ? rawSubjects.split(/[,;]/).map((s) => s.trim().toUpperCase()).filter(Boolean)
          : ["UMUM"];
        const assignedClasses = rawClasses
          ? rawClasses.split(/[,;]/).map((c) => c.trim()).filter(Boolean)
          : [];

        try {
          const res = await fetch("/api/admin/teachers", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              nip,
              name,
              email,
              subjects,
              assignedClasses,
              homeroomClass: homeroomClass || null,
              status,
              password,
            }),
          });

          const resData = await res.json();
          if (resData.success) {
            successCount++;
          } else {
            errorCount++;
          }
        } catch {
          errorCount++;
        }
      }

      setLoading(false);
      MySwal.fire({
        title: "Impor Data Selesai!",
        text: `Berhasil mengimpor ${successCount} data guru. ${
          errorCount > 0 ? `(${errorCount} data dilewati karena sudah ada atau data tidak lengkap)` : ""
        }`,
        icon: "success",
        confirmButtonColor: "#1e3a8a",
      });

      if (onSuccess) onSuccess();
      router.refresh();
    } catch (err: any) {
      setLoading(false);
      MySwal.fire("Gagal Impor", err?.message || "Terjadi kesalahan membaca file", "error");
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  return (
    <div className="flex items-center gap-2">
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept=".xlsx, .xls, .csv"
        className="hidden"
      />
      <Button
        type="button"
        variant="outline"
        onClick={() => fileInputRef.current?.click()}
        disabled={loading}
        className="h-10 px-4 bg-white hover:bg-slate-50 border-slate-200 text-slate-700 font-semibold text-[13px] shadow-2xs cursor-pointer"
      >
        {loading ? (
          <>
            <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Mengimpor...
          </>
        ) : (
          <>
            <Upload className="w-4 h-4 mr-2 text-slate-500" /> Impor Data
          </>
        )}
      </Button>
    </div>
  );
}
