"use server";

import { prisma } from "@/lib/prisma";
import bcrypt from "bcrypt";
import { revalidatePath } from "next/cache";

export async function createStudent(formData: FormData) {
  try {
    const name = formData.get("name") as string;
    const email = formData.get("email") as string;
    let password = formData.get("password") as string;
    const nis = formData.get("nis") as string;
    const gender = formData.get("gender") as string;
    const batch = formData.get("batch") as string;
    const classMajor = formData.get("classMajor") as string;
    const status = formData.get("status") as string;

    if (!name || !email || !nis) {
      return { success: false, error: "Nama, Email, dan NIS wajib diisi" };
    }

    if (!password) {
      password = String(nis);
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        role: "student",
        nis: String(nis),
        gender,
        batch,
        classMajor,
        status,
      },
    });

    revalidatePath("/admin/students");
    revalidatePath("/admin/dashboard");
    revalidatePath("/admin/grades");
    revalidatePath("/admin/report");
    revalidatePath("/student/dashboard");
    revalidatePath("/student/attendance");
    revalidatePath("/student/grades");
    return { success: true };
  } catch (error: any) {
    console.error("ERROR CREATE STUDENT:", error);
    if (error.code === 'P2002') {
      return { success: false, error: "Gagal: NIS atau Email sudah terdaftar!" };
    }
    return { success: false, error: error instanceof Error ? error.message : "Gagal menyimpan data ke database" };
  }
}

export interface ImportSkippedDetail {
  row: number;
  nis: string;
  name: string;
  reason: string;
}

export interface ImportSuccessDetail {
  row: number;
  nis: string;
  name: string;
  classMajor: string;
}

export interface ImportResult {
  success: boolean;
  total: number;
  importedCount: number;
  skippedCount: number;
  skippedDetails: ImportSkippedDetail[];
  importedSample: ImportSuccessDetail[];
  error?: string;
}

export async function importStudentsFromExcel(studentsData: any[]): Promise<ImportResult> {
  if (!studentsData || !Array.isArray(studentsData) || studentsData.length === 0) {
    return {
      success: false,
      total: 0,
      importedCount: 0,
      skippedCount: 0,
      skippedDetails: [],
      importedSample: [],
      error: "File Excel kosong atau tidak memiliki baris data siswa yang valid.",
    };
  }

  try {
    // 1. Ambil data siswa yang sudah ada di database (termasuk yang soft-deleted untuk menghindari unique constraint crash)
    const existingUsers = await prisma.user.findMany({
      select: { id: true, name: true, nis: true, email: true, isDeleted: true },
    });

    const dbNisMap = new Map<string, { name: string; email: string; isDeleted: boolean }>();
    const dbEmailMap = new Map<string, { name: string; nis: string | null; isDeleted: boolean }>();

    for (const u of existingUsers) {
      if (u.nis && String(u.nis).trim() !== "") {
        dbNisMap.set(String(u.nis).trim(), { name: u.name, email: u.email, isDeleted: u.isDeleted });
      }
      if (u.email && String(u.email).trim() !== "") {
        dbEmailMap.set(u.email.trim().toLowerCase(), { name: u.name, nis: u.nis, isDeleted: u.isDeleted });
      }
    }

    // Set pelacak duplikasi di dalam file yang sama
    const inBatchNisSet = new Map<string, number>();
    const inBatchEmailSet = new Map<string, number>();

    const skippedDetails: ImportSkippedDetail[] = [];
    const validRecordsToInsert: Array<{
      rowNumber: number;
      nis: string;
      name: string;
      email: string;
      rawPassword: string;
      gender: string | null;
      batch: string | null;
      classMajor: string | null;
      status: string;
    }> = [];

    let processedCount = 0;

    for (let index = 0; index < studentsData.length; index++) {
      const row = studentsData[index];
      const rowNumber = index + 2; // Baris 1 adalah header di file Excel

      // Helper pencocokan nama kolom fleksibel (case-insensitive)
      const getVal = (keys: string[]) => {
        for (const k of keys) {
          if (row[k] !== undefined && row[k] !== null && String(row[k]).trim() !== "") {
            return String(row[k]).trim();
          }
        }
        const rowKeys = Object.keys(row);
        for (const k of keys) {
          const matched = rowKeys.find((rk) => rk.trim().toLowerCase() === k.trim().toLowerCase());
          if (matched && row[matched] !== undefined && row[matched] !== null && String(row[matched]).trim() !== "") {
            return String(row[matched]).trim();
          }
        }
        return "";
      };

      let rawNis = getVal(["NIS", "No Induk", "Nomor Induk", "nis", "no_induk", "NIS Siswa"]);
      if (rawNis.endsWith(".0")) {
        rawNis = rawNis.replace(/\.0$/, "");
      }
      const name = getVal(["NAMA LENGKAP", "Nama Lengkap", "NAMA", "Nama", "name", "Full Name", "Nama Siswa"]);
      let email = getVal(["EMAIL", "Email", "email", "Surel", "Alamat Email"]);
      let gender: string | null = getVal(["JENIS KELAMIN", "Jenis Kelamin", "JK", "Gender", "gender", "Kelamin"]);
      const classMajor = getVal(["KELAS/JURUSAN", "Kelas/Jurusan", "KELAS", "Kelas", "Jurusan", "classMajor", "Kelas / Jurusan"]);
      const batch = getVal(["TAHUN ANGKATAN", "Tahun Angkatan", "ANGKATAN", "Angkatan", "batch", "Tahun"]);
      let status = getVal(["STATUS", "Status", "status", "Status Siswa"]);
      const rawPassword = getVal(["PASSWORD", "Password", "password", "Kata Sandi"]) || rawNis || "12345678";

      // Jika seluruh kolom dalam baris kosong, abaikan sebagai baris kosong Excel tanpa dihitung
      if (!rawNis && !name && !email && !classMajor && !gender && !batch) {
        continue;
      }

      processedCount++;

      // Normalisasi Gender
      if (gender) {
        const gLow = gender.toLowerCase();
        if (gLow.includes("laki") || gLow === "l") {
          gender = "Laki-laki";
        } else if (gLow.includes("perempuan") || gLow.includes("wanita") || gLow === "p") {
          gender = "Perempuan";
        }
      } else {
        gender = null;
      }

      // Normalisasi Status
      if (status) {
        const sLow = status.toLowerCase();
        if (sLow.includes("non")) {
          status = "Non-Aktif";
        } else {
          status = "Aktif";
        }
      } else {
        status = "Aktif";
      }

      // 1. Validasi Nama
      if (!name) {
        skippedDetails.push({
          row: rowNumber,
          nis: rawNis || "-",
          name: "(Tanpa Nama)",
          reason: "Nama lengkap siswa kosong / tidak diisi",
        });
        continue;
      }

      // 2. Validasi NIS
      if (!rawNis) {
        skippedDetails.push({
          row: rowNumber,
          nis: "-",
          name,
          reason: "NIS siswa kosong / tidak diisi",
        });
        continue;
      }

      // 3. Validasi Email
      if (!email) {
        skippedDetails.push({
          row: rowNumber,
          nis: rawNis,
          name,
          reason: "Email siswa kosong / belum diisi",
        });
        continue;
      }

      const normalizedEmail = email.toLowerCase();

      // Validasi format email sederhana
      if (!normalizedEmail.includes("@")) {
        skippedDetails.push({
          row: rowNumber,
          nis: rawNis,
          name,
          reason: `Format email '${email}' tidak valid (tidak ada simbol '@')`,
        });
        continue;
      }

      // 4. Validasi Duplikasi dalam file Excel yang sama
      if (inBatchNisSet.has(rawNis)) {
        const prevRow = inBatchNisSet.get(rawNis);
        skippedDetails.push({
          row: rowNumber,
          nis: rawNis,
          name,
          reason: `Duplikat NIS '${rawNis}' dengan data di Baris ${prevRow}`,
        });
        continue;
      }

      if (inBatchEmailSet.has(normalizedEmail)) {
        const prevRow = inBatchEmailSet.get(normalizedEmail);
        skippedDetails.push({
          row: rowNumber,
          nis: rawNis,
          name,
          reason: `Duplikat Email '${email}' dengan data di Baris ${prevRow}`,
        });
        continue;
      }

      // 5. Validasi Duplikasi di database sistem
      if (dbNisMap.has(rawNis)) {
        const existing = dbNisMap.get(rawNis)!;
        skippedDetails.push({
          row: rowNumber,
          nis: rawNis,
          name,
          reason: `NIS '${rawNis}' sudah terdaftar di sistem atas nama '${existing.name}'`,
        });
        continue;
      }

      if (dbEmailMap.has(normalizedEmail)) {
        const existing = dbEmailMap.get(normalizedEmail)!;
        skippedDetails.push({
          row: rowNumber,
          nis: rawNis,
          name,
          reason: `Email '${email}' sudah digunakan oleh pengguna '${existing.name}'`,
        });
        continue;
      }

      // Data valid, simpan ke batch
      inBatchNisSet.set(rawNis, rowNumber);
      inBatchEmailSet.set(normalizedEmail, rowNumber);

      validRecordsToInsert.push({
        rowNumber,
        nis: rawNis,
        name,
        email: normalizedEmail,
        rawPassword,
        gender,
        batch: batch || null,
        classMajor: classMajor || null,
        status,
      });
    }

    // 6. Eksekusi Simpan Data Valid ke Database
    if (validRecordsToInsert.length > 0) {
      const preparedUsers = await Promise.all(
        validRecordsToInsert.map(async (item) => {
          const hashedPassword = await bcrypt.hash(item.rawPassword, 10);
          return {
            nis: item.nis,
            name: item.name,
            email: item.email,
            password: hashedPassword,
            role: "student",
            gender: item.gender,
            batch: item.batch,
            classMajor: item.classMajor,
            status: item.status,
          };
        })
      );

      await prisma.user.createMany({
        data: preparedUsers,
        skipDuplicates: true,
      });

      revalidatePath("/admin/students");
      revalidatePath("/admin/dashboard");
      revalidatePath("/admin/grades");
      revalidatePath("/admin/report");
      revalidatePath("/student/dashboard");
    }

    return {
      success: true,
      total: processedCount,
      importedCount: validRecordsToInsert.length,
      skippedCount: skippedDetails.length,
      skippedDetails,
      importedSample: validRecordsToInsert.slice(0, 8).map((v) => ({
        row: v.rowNumber,
        nis: v.nis,
        name: v.name,
        classMajor: v.classMajor || "-",
      })),
    };
  } catch (error: any) {
    console.error("ERROR IMPORT STUDENTS:", error);
    return {
      success: false,
      total: 0,
      importedCount: 0,
      skippedCount: 0,
      skippedDetails: [],
      importedSample: [],
      error: error instanceof Error ? error.message : "Terjadi kesalahan sistem saat menyimpan data ke database.",
    };
  }
}
export async function deleteStudent(id: string) {
  await prisma.user.update({
    where: { id },
    data: { isDeleted: true }
  });
  revalidatePath("/admin/students");
  revalidatePath("/admin/dashboard");
  revalidatePath("/admin/grades");
  revalidatePath("/admin/report");
  revalidatePath("/student/dashboard");
}

export async function updateStudent(id: string, formData: FormData) {
  try {
    const name = formData.get("name") as string;
    const email = formData.get("email") as string;
    const password = formData.get("password") as string;
    const nis = formData.get("nis") as string;
    const gender = formData.get("gender") as string;
    const batch = formData.get("batch") as string;
    const classMajor = formData.get("classMajor") as string;
    const status = formData.get("status") as string;

    if (!name || !email || !nis) {
      return { success: false, error: "Nama, Email, dan NIS wajib diisi" };
    }

    const dataToUpdate: any = {
      name,
      email,
      nis: String(nis),
      gender,
      batch,
      classMajor,
      status,
    };

    if (password && password.trim() !== "") {
      dataToUpdate.password = await bcrypt.hash(password, 10);
    }

    await prisma.user.update({
      where: { id },
      data: dataToUpdate,
    });

    revalidatePath("/admin/students");
    revalidatePath("/admin/dashboard");
    revalidatePath("/admin/grades");
    revalidatePath("/admin/report");
    revalidatePath("/student/dashboard");
    revalidatePath("/student/attendance");
    revalidatePath("/student/grades");
    revalidatePath("/student/study-room");
    return { success: true };
  } catch (error: any) {
    console.error("ERROR UPDATE STUDENT:", error);
    if (error.code === 'P2002') {
      return { success: false, error: "Gagal: NIS atau Email sudah terdaftar pada pengguna lain!" };
    }
    return { success: false, error: error instanceof Error ? error.message : "Gagal menyimpan perubahan ke database" };
  }
}
