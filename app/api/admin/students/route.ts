import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { CLASS_LIST } from "@/lib/constants";
import { revalidatePath } from "next/cache";
import bcrypt from "bcrypt";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getTeacherProfileBySession, isClassInList } from "@/lib/teacher-helper";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const teacherProfile = await getTeacherProfileBySession(session);
    const isTeacher = Boolean(teacherProfile && teacherProfile.assignedClasses.length > 0);

    const searchParams = request.nextUrl.searchParams;
    const search = searchParams.get("search");
    const status = searchParams.get("status");
    const kelas = searchParams.get("kelas");
    const jurusan = searchParams.get("jurusan");

    const where: Prisma.UserWhereInput = {
      role: "student",
      isDeleted: false,
      AND: [],
    };

    if (search) {
      (where.AND as any[]).push({
        OR: [
          { name: { contains: search } },
          { nis: { contains: search } },
          { email: { contains: search } },
        ],
      });
    }

    if (status && status !== "Semua") {
      (where.AND as any[]).push({ status });
    }

    if (kelas && kelas !== "Semua Kelas") {
      (where.AND as any[]).push({ classMajor: { contains: kelas } });
    }

    if (jurusan && jurusan !== "Semua Jurusan") {
      (where.AND as any[]).push({ classMajor: { contains: jurusan } });
    }

    if ((where.AND as any[]).length === 0) {
      delete where.AND;
    }

    // Ambil seluruh siswa beserta data absensinya
    const rawStudents = await prisma.user.findMany({
      where,
      include: {
        attendances: {
          orderBy: { attendance_date: "desc" },
        },
      },
      orderBy: [{ classMajor: "asc" }, { name: "asc" }],
    });

    const filteredRawStudents = isTeacher && teacherProfile
      ? rawStudents.filter((s) => isClassInList(s.classMajor, teacherProfile.assignedClasses))
      : rawStudents;

    const queryDateStr = searchParams.get("date")?.split("T")[0];

    const students = filteredRawStudents.map((student) => {
      let total_hadir = 0;
      let total_izin = 0;
      let total_sakit = 0;
      let total_alfa = 0;
      let selectedDateStatus: string | null = null;
      let selectedDateNotes: string | null = null;

      student.attendances.forEach((att) => {
        const s = att.status?.toUpperCase();
        if (s === "HADIR") total_hadir++;
        else if (s === "IZIN") total_izin++;
        else if (s === "SAKIT") total_sakit++;
        else if (s === "ALFA") total_alfa++;

        if (queryDateStr) {
          const aDate = new Date(att.attendance_date).toISOString().split("T")[0];
          if (aDate === queryDateStr) {
            selectedDateStatus = att.status;
            selectedDateNotes = att.notes || null;
          }
        }
      });

      const total_records = total_hadir + total_izin + total_sakit + total_alfa;
      const attendance_percentage = total_records > 0
        ? Math.round((total_hadir / total_records) * 100)
        : 100;

      return {
        id: student.id,
        name: student.name,
        email: student.email,
        nis: student.nis,
        gender: student.gender,
        batch: student.batch,
        classMajor: student.classMajor || "Umum",
        status: student.status || "Aktif",
        created_at: student.created_at,
        total_hadir,
        total_izin,
        total_sakit,
        total_alfa,
        total_records,
        attendance_percentage,
        selectedDateStatus,
        selectedDateNotes,
        attendances: student.attendances,
      };
    });

    // Ringkasan kelas
    const allClasses: string[] = isTeacher && teacherProfile
      ? teacherProfile.assignedClasses
      : Array.from(
          new Set([
            ...CLASS_LIST,
            ...students.map((s) => s.classMajor).filter((c): c is string => Boolean(c)),
          ])
        ).sort();

    const classesSummary = allClasses.map((className) => {
      const classStudents = students.filter((s) => s.classMajor === className);
      const totalStudents = classStudents.length;

      let sumPercentage = 0;
      let classHadir = 0;
      let classIzin = 0;
      let classSakit = 0;
      let classAlfa = 0;

      classStudents.forEach((cs) => {
        sumPercentage += cs.attendance_percentage;
        classHadir += cs.total_hadir;
        classIzin += cs.total_izin;
        classSakit += cs.total_sakit;
        classAlfa += cs.total_alfa;
      });

      const averageAttendance = totalStudents > 0
        ? Math.round(sumPercentage / totalStudents)
        : 100;

      let major = "Umum";
      if (className.includes("IPA")) major = "IPA";
      else if (className.includes("IPS")) major = "IPS";

      return {
        className,
        major,
        totalStudents,
        averageAttendance,
        totalHadir: classHadir,
        totalIzin: classIzin,
        totalSakit: classSakit,
        totalAlfa: classAlfa,
      };
    });

    return NextResponse.json({
      success: true,
      totalStudents: students.length,
      students,
      classesSummary,
    });
  } catch (error: any) {
    console.error("GET /api/admin/students error:", error);
    return NextResponse.json(
      { success: false, error: error?.message || "Internal server error" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (session?.user?.role === "teacher") {
      return NextResponse.json(
        { success: false, error: "Hanya Administrator yang memiliki akses menambah data siswa" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { name, email, nis, gender, batch, classMajor, status = "Aktif", password } = body;

    if (!name || !email || !nis) {
      return NextResponse.json(
        { success: false, error: "Nama, Email, dan NIS wajib diisi" },
        { status: 400 }
      );
    }

    const rawPass = password ? String(password) : String(nis);
    const hashedPassword = await bcrypt.hash(rawPass, 10);

    const newStudent = await prisma.user.create({
      data: {
        name: String(name),
        email: String(email).trim().toLowerCase(),
        password: hashedPassword,
        role: "student",
        nis: String(nis).trim(),
        gender: gender || null,
        batch: batch || null,
        classMajor: classMajor || null,
        status: status || "Aktif",
      },
    });

    revalidatePath("/admin/students");
    revalidatePath("/admin/dashboard");
    revalidatePath("/admin/grades");
    revalidatePath("/admin/report");
    revalidatePath("/student/dashboard");
    revalidatePath("/student/attendance");
    revalidatePath("/student/grades");

    return NextResponse.json({
      success: true,
      message: "Siswa berhasil ditambahkan",
      student: newStudent,
    });
  } catch (error: any) {
    console.error("POST /api/admin/students error:", error);
    if (error?.code === "P2002") {
      return NextResponse.json(
        { success: false, error: "Email atau NIS sudah terdaftar pada sistem!" },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, error: error?.message || "Gagal menambahkan data siswa" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (session?.user?.role === "teacher") {
      return NextResponse.json(
        { success: false, error: "Hanya Administrator yang memiliki akses mengubah data siswa" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { id, name, email, nis, gender, batch, classMajor, status, password } = body;

    if (!id) {
      return NextResponse.json(
        { success: false, error: "ID Siswa wajib disertakan" },
        { status: 400 }
      );
    }

    const dataToUpdate: any = {
      name,
      email: email ? String(email).trim().toLowerCase() : undefined,
      nis: nis ? String(nis).trim() : undefined,
      gender,
      batch,
      classMajor,
      status,
    };

    if (password && String(password).trim() !== "") {
      dataToUpdate.password = await bcrypt.hash(String(password), 10);
    }

    const updated = await prisma.user.update({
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

    return NextResponse.json({
      success: true,
      message: "Data siswa berhasil diperbarui",
      student: updated,
    });
  } catch (error: any) {
    console.error("PUT /api/admin/students error:", error);
    return NextResponse.json(
      { success: false, error: error?.message || "Gagal memperbarui data siswa" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (session?.user?.role === "teacher") {
      return NextResponse.json(
        { success: false, error: "Hanya Administrator yang memiliki akses menghapus data siswa" },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { success: false, error: "ID Siswa wajib disertakan" },
        { status: 400 }
      );
    }

    await prisma.user.update({
      where: { id },
      data: { isDeleted: true },
    });

    revalidatePath("/admin/students");
    revalidatePath("/admin/dashboard");
    revalidatePath("/admin/grades");
    revalidatePath("/admin/report");
    revalidatePath("/student/dashboard");

    return NextResponse.json({
      success: true,
      message: "Data siswa berhasil dihapus",
    });
  } catch (error: any) {
    console.error("DELETE /api/admin/students error:", error);
    return NextResponse.json(
      { success: false, error: error?.message || "Gagal menghapus data siswa" },
      { status: 500 }
    );
  }
}

