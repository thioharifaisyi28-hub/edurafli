import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import ExcelJS from "exceljs";

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  
  const search = searchParams.get("search");
  const status = searchParams.get("status");
  const kelas = searchParams.get("kelas");
  const jurusan = searchParams.get("jurusan");

  const where: Prisma.UserWhereInput = { 
    role: "student",
    AND: []
  };

  if (search) {
    (where.AND as any[]).push({
      OR: [
        { name: { contains: search } },
        { nis: { contains: search } }
      ]
    });
  }
  
  if (status) {
    (where.AND as any[]).push({ status });
  }

  if (kelas) {
    (where.AND as any[]).push({ classMajor: { contains: kelas } });
  }
  
  if (jurusan) {
    (where.AND as any[]).push({ classMajor: { contains: jurusan } });
  }

  if ((where.AND as any[]).length === 0) {
    delete where.AND;
  }

  const students = await prisma.user.findMany({
    where,
    orderBy: { created_at: "desc" }
  });

  // Create Workbook
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "EduRafli";
  workbook.created = new Date();

  // Create Worksheet
  const worksheet = workbook.addWorksheet("Data Siswa");

  // Define Columns
  worksheet.columns = [
    { header: "NO", key: "no", width: 5 },
    { header: "NIS", key: "nis", width: 15 },
    { header: "NAMA LENGKAP", key: "name", width: 30 },
    { header: "EMAIL", key: "email", width: 35 },
    { header: "JENIS KELAMIN", key: "gender", width: 15 },
    { header: "KELAS/JURUSAN", key: "classMajor", width: 20 },
    { header: "TAHUN ANGKATAN", key: "batch", width: 20 },
    { header: "STATUS", key: "status", width: 15 },
  ];

  // Style Header
  worksheet.getRow(1).eachCell((cell) => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF1E3A8A" } // Dark Blue
    };
    cell.alignment = { horizontal: "center", vertical: "middle" };
  });

  // Add Data Rows
  students.forEach((s, index) => {
    worksheet.addRow({
      no: index + 1,
      nis: s.nis || "-",
      name: s.name,
      email: s.email,
      gender: s.gender || "-",
      classMajor: s.classMajor || "-",
      batch: s.batch || "-",
      status: s.status || "-",
    });
  });

  // Apply thin border to all populated cells
  worksheet.eachRow((row) => {
    row.eachCell((cell) => {
      cell.border = {
        top: { style: "thin" },
        left: { style: "thin" },
        bottom: { style: "thin" },
        right: { style: "thin" }
      };
    });
  });

  // Generate buffer
  const buffer = await workbook.xlsx.writeBuffer();

  // Set Headers
  const headers = new Headers();
  headers.set("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  headers.set("Content-Disposition", 'attachment; filename="Data_Siswa_LMS.xlsx"');

  return new NextResponse(buffer, {
    status: 200,
    headers,
  });
}
