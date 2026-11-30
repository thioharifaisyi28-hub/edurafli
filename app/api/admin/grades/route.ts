import { NextRequest, NextResponse } from "next/server";
import { getGradebookData } from "@/app/(admin)/admin/report/grade-calculator";

import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getTeacherProfileBySession } from "@/lib/teacher-helper";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const teacherProfile = await getTeacherProfileBySession(session);

    const { searchParams } = new URL(request.url);
    const classNameParam = searchParams.get("className") || "";
    const searchParam = searchParams.get("search") || "";

    const data = await getGradebookData(classNameParam, searchParam, teacherProfile);

    return NextResponse.json({
      success: true,
      ...data,
    });
  } catch (error: any) {
    console.error("GET /api/admin/grades error:", error);
    return NextResponse.json(
      { success: false, error: error?.message || "Gagal mengambil data laporan nilai" },
      { status: 500 }
    );
  }
}
