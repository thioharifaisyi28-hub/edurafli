import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { materialId, status = "SUDAH_DIBACA" } = body;

    if (!materialId) {
      return NextResponse.json({ success: false, error: "materialId wajib dikirim" }, { status: 400 });
    }

    const studentId = session.user.id;

    const progress = await prisma.materialProgress.upsert({
      where: {
        material_id_student_id: {
          material_id: materialId,
          student_id: studentId,
        },
      },
      update: {
        status,
        accessed_at: new Date(),
      },
      create: {
        material_id: materialId,
        student_id: studentId,
        status,
        accessed_at: new Date(),
      },
    });

    revalidatePath("/admin/assignments");
    revalidatePath("/student/study-room");

    return NextResponse.json({
      success: true,
      message: "Progres belajar siswa berhasil dicatat!",
      progress,
    });
  } catch (error: any) {
    console.error("POST /api/student/materials/read error:", error);
    return NextResponse.json(
      { success: false, error: error?.message || "Gagal mencatat progres" },
      { status: 500 }
    );
  }
}
