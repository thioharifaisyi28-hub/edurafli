import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";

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
    const student_id = searchParams.get("student_id");
    const dateStr = searchParams.get("date");
    const classMajor = searchParams.get("classMajor");

    const where: any = {};

    if (student_id) {
      where.student_id = student_id;
    }

    if (dateStr) {
      const d = new Date(dateStr);
      d.setHours(0, 0, 0, 0);
      where.attendance_date = d;
    }

    if (classMajor) {
      where.student = {
        classMajor: { contains: classMajor },
      };
    }

    const rawAttendances = await prisma.studentAttendance.findMany({
      where,
      include: {
        student: {
          select: {
            id: true,
            name: true,
            nis: true,
            classMajor: true,
          },
        },
      },
      orderBy: { attendance_date: "desc" },
    });

    const attendances = isTeacher && teacherProfile
      ? rawAttendances.filter((a) => isClassInList(a.student?.classMajor, teacherProfile.assignedClasses))
      : rawAttendances;

    return NextResponse.json({ success: true, attendances });
  } catch (error: any) {
    console.error("GET /api/admin/attendance error:", error);
    return NextResponse.json(
      { success: false, error: error?.message || "Internal server error" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Skenario 1: Input Massal (Bulk Attendance per kelas per tanggal)
    // Fungsi helper untuk parsing tanggal UTC murni
    const parseUtcDate = (dStr: string) => {
      const [y, m, d] = dStr.split("T")[0].split("-").map(Number);
      return new Date(Date.UTC(y, m - 1, d, 0, 0, 0, 0));
    };

    // Skenario 1: Input Massal (Bulk Attendance per kelas per tanggal)
    if (body.attendances && Array.isArray(body.attendances)) {
      const dateStr = (body.attendance_date || new Date().toISOString().split("T")[0]).split("T")[0];
      const parsedDate = parseUtcDate(dateStr);

      const items = body.attendances as Array<{
        student_id: string;
        status: string;
        notes?: string | null;
      }>;

      if (items.length === 0) {
        return NextResponse.json(
          { success: false, error: "Daftar kehadiran siswa kosong" },
          { status: 400 }
        );
      }

      const defaultClassName = body.class_name || body.className || null;
      const studentIds = items.map((i) => i.student_id).filter(Boolean);
      const studentUsers = await prisma.user.findMany({
        where: { id: { in: studentIds } },
        select: { id: true, classMajor: true },
      });
      const studentClassMap = new Map<string, string>();
      studentUsers.forEach((u) => {
        if (u.classMajor) studentClassMap.set(u.id, u.classMajor);
      });

      const results = [];
      for (const item of items) {
        if (!item.student_id || !item.status) continue;

        const normalizedStatus = item.status.toUpperCase();
        const validStatuses = ["HADIR", "IZIN", "SAKIT", "ALFA"];
        const status = validStatuses.includes(normalizedStatus) ? normalizedStatus : "HADIR";
        const itemClassName = defaultClassName || studentClassMap.get(item.student_id) || null;

        const existing = await prisma.studentAttendance.findFirst({
          where: {
            student_id: item.student_id,
            attendance_date: parsedDate,
          },
        });

        let saved;
        if (existing) {
          saved = await prisma.studentAttendance.update({
            where: { id: existing.id },
            data: {
              status,
              notes: item.notes || null,
              ...(itemClassName ? { class_name: itemClassName } : {}),
            },
          });
        } else {
          saved = await prisma.studentAttendance.create({
            data: {
              student_id: item.student_id,
              attendance_date: parsedDate,
              status,
              notes: item.notes || null,
              class_name: itemClassName,
            },
          });
        }
        results.push(saved);
      }

      revalidatePath("/admin/students");
      revalidatePath("/admin/grades");
      revalidatePath("/admin/report");
      revalidatePath("/admin/dashboard");
      revalidatePath("/student/attendance");
      revalidatePath("/student/dashboard");
      revalidatePath("/student/grades");
      return NextResponse.json({
        success: true,
        message: `Berhasil mencatat presensi untuk ${results.length} siswa`,
        count: results.length,
        date: dateStr,
      });
    }

    // Skenario 2: Input Satuan (Single Student Attendance)
    const { student_id, attendance_date, status: rawStatus, notes } = body;

    if (!student_id) {
      return NextResponse.json(
        { success: false, error: "student_id wajib diisi" },
        { status: 400 }
      );
    }

    const dateStr = (attendance_date || new Date().toISOString().split("T")[0]).split("T")[0];
    const parsedDate = parseUtcDate(dateStr);

    const normalizedStatus = (rawStatus || "HADIR").toUpperCase();
    const validStatuses = ["HADIR", "IZIN", "SAKIT", "ALFA"];
    const status = validStatuses.includes(normalizedStatus) ? normalizedStatus : "HADIR";

    let singleClassName = body.class_name || body.className || null;
    if (!singleClassName) {
      const u = await prisma.user.findUnique({ where: { id: student_id }, select: { classMajor: true } });
      singleClassName = u?.classMajor || null;
    }

    const existing = await prisma.studentAttendance.findFirst({
      where: {
        student_id,
        attendance_date: parsedDate,
      },
    });

    let saved;
    if (existing) {
      saved = await prisma.studentAttendance.update({
        where: { id: existing.id },
        data: {
          status,
          notes: notes || null,
          ...(singleClassName ? { class_name: singleClassName } : {}),
        },
      });
    } else {
      saved = await prisma.studentAttendance.create({
        data: {
          student_id,
          attendance_date: parsedDate,
          status,
          notes: notes || null,
          class_name: singleClassName,
        },
      });
    }

    revalidatePath("/admin/students");
    revalidatePath("/admin/grades");
    revalidatePath("/admin/report");
    revalidatePath("/admin/dashboard");
    revalidatePath("/student/attendance");
    revalidatePath("/student/dashboard");
    revalidatePath("/student/grades");
    return NextResponse.json({
      success: true,
      message: "Presensi berhasil disimpan",
      attendance: saved,
    });
  } catch (error: any) {
    console.error("POST /api/admin/attendance error:", error);
    return NextResponse.json(
      { success: false, error: error?.message || "Gagal menyimpan presensi" },
      { status: 500 }
    );
  }
}
