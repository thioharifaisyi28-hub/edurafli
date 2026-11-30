import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";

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

  // Build CSV
  const header = ["NIS", "Nama Lengkap", "Email", "Jenis Kelamin", "Kelas/Jurusan", "Tahun Angkatan", "Status"];
  const rows = students.map(s => [
    s.nis || "",
    `"${s.name.replace(/"/g, '""')}"`,
    s.email,
    s.gender || "",
    s.classMajor || "",
    s.batch || "",
    s.status || ""
  ]);

  const csvContent = [
    header.join(","),
    ...rows.map(row => row.join(","))
  ].join("\n");

  const headers = new Headers();
  headers.set("Content-Type", "text/csv");
  headers.set("Content-Disposition", 'attachment; filename="data_siswa.csv"');

  return new NextResponse(csvContent, {
    status: 200,
    headers,
  });
}
