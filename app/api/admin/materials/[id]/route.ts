import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getTeacherProfileBySession, isClassInList } from "@/lib/teacher-helper";

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const session = await getServerSession(authOptions);
    const teacherProfile = await getTeacherProfileBySession(session);
    if (teacherProfile && teacherProfile.assignedClasses.length > 0) {
      const existing = await prisma.learningMaterial.findUnique({ where: { id } });
      if (!existing) {
        return NextResponse.json({ success: false, error: "Materi tidak ditemukan" }, { status: 404 });
      }
      const hasClassAccess = isClassInList(existing.target_class, teacherProfile.assignedClasses);
      const hasSubjectAccess = teacherProfile.subjects.some(
        (s) => s.toLowerCase() === (existing.subject_name || "").toLowerCase()
      );
      if (!hasClassAccess || !hasSubjectAccess) {
        return NextResponse.json(
          { success: false, error: "Anda tidak memiliki hak akses untuk mengubah materi ini" },
          { status: 403 }
        );
      }
    }

    const body = await request.json();
    const {
      title,
      subject_name,
      target_class,
      meeting_number,
      description,
      material_type,
      file_url,
      youtube_url,
      related_assignment_id,
    } = body;

    let cleanYoutubeUrl = youtube_url;
    if (material_type === "VIDEO_YOUTUBE" && youtube_url) {
      const match = youtube_url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/);
      if (match && match[1]) {
        cleanYoutubeUrl = `https://www.youtube.com/watch?v=${match[1]}`;
      }
    }

    const updated = await prisma.learningMaterial.update({
      where: { id },
      data: {
        title,
        subject_name,
        target_class,
        meeting_number,
        description,
        material_type,
        file_url,
        youtube_url: cleanYoutubeUrl,
        related_assignment_id: related_assignment_id && related_assignment_id !== "none" ? related_assignment_id : null,
      },
    });

    return NextResponse.json({
      success: true,
      message: "Modul materi berhasil diperbarui!",
      material: updated,
    });
  } catch (error: any) {
    console.error("PUT /api/admin/materials/[id] error:", error);
    return NextResponse.json(
      { success: false, error: error?.message || "Gagal memperbarui materi" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const session = await getServerSession(authOptions);
    const teacherProfile = await getTeacherProfileBySession(session);
    if (teacherProfile && teacherProfile.assignedClasses.length > 0) {
      const existing = await prisma.learningMaterial.findUnique({ where: { id } });
      if (!existing) {
        return NextResponse.json({ success: false, error: "Materi tidak ditemukan" }, { status: 404 });
      }
      const hasClassAccess = isClassInList(existing.target_class, teacherProfile.assignedClasses);
      const hasSubjectAccess = teacherProfile.subjects.some(
        (s) => s.toLowerCase() === (existing.subject_name || "").toLowerCase()
      );
      if (!hasClassAccess || !hasSubjectAccess) {
        return NextResponse.json(
          { success: false, error: "Anda tidak memiliki hak akses untuk menghapus materi ini" },
          { status: 403 }
        );
      }
    }

    await prisma.learningMaterial.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: "Modul materi berhasil dihapus!",
    });
  } catch (error: any) {
    console.error("DELETE /api/admin/materials/[id] error:", error);
    return NextResponse.json(
      { success: false, error: error?.message || "Gagal menghapus materi" },
      { status: 500 }
    );
  }
}
