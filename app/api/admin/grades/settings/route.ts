import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export const dynamic = "force-dynamic";

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      attendance_weight,
      assignment_weight,
      min_passing_grade,
      min_attendance_pct,
    } = body;

    const attWeight = Number(attendance_weight);
    const assignWeight = Number(assignment_weight);
    const minPass = Number(min_passing_grade);
    const minAtt = Number(min_attendance_pct);

    if (isNaN(attWeight) || isNaN(assignWeight) || attWeight < 0 || assignWeight < 0) {
      return NextResponse.json(
        { success: false, error: "Bobot penilaian harus berupa angka positif" },
        { status: 400 }
      );
    }

    if (attWeight + assignWeight !== 100) {
      return NextResponse.json(
        {
          success: false,
          error: `Total bobot harus tepat 100% (Saat ini: ${attWeight}% Kehadiran + ${assignWeight}% Tugas = ${attWeight + assignWeight}%)`,
        },
        { status: 400 }
      );
    }

    const updated = await prisma.gradeSetting.upsert({
      where: { id: "default" },
      update: {
        attendance_weight: attWeight,
        assignment_weight: assignWeight,
        min_passing_grade: isNaN(minPass) ? 75 : minPass,
        min_attendance_pct: isNaN(minAtt) ? 75 : minAtt,
      },
      create: {
        id: "default",
        attendance_weight: attWeight,
        assignment_weight: assignWeight,
        min_passing_grade: isNaN(minPass) ? 75 : minPass,
        min_attendance_pct: isNaN(minAtt) ? 75 : minAtt,
      },
    });

    revalidatePath("/admin/report");
    revalidatePath("/admin/grades");
    revalidatePath("/student/grades");
    revalidatePath("/student/dashboard");

    return NextResponse.json({
      success: true,
      message: "Pengaturan bobot penilaian berhasil disimpan ke database",
      settings: updated,
    });
  } catch (error: any) {
    console.error("PUT /api/admin/grades/settings error:", error);
    return NextResponse.json(
      { success: false, error: error?.message || "Gagal menyimpan pengaturan bobot" },
      { status: 500 }
    );
  }
}
