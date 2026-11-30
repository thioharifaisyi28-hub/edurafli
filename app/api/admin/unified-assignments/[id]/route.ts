import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function PUT(
  request: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await props.params;
    const body = await request.json();
    const {
      title,
      subject,
      targetClass,
      meetingNumber,
      materialType,
      fileUrl,
      youtubeUrl,
      deadline,
      description,
    } = body;

    // 1. Update Assignment
    const updatedAssignment = await prisma.assignment.update({
      where: { id },
      data: {
        title,
        subject,
        targetClass,
        description,
        deadline: deadline ? new Date(deadline) : undefined,
      },
    });

    // 2. Clean YouTube URL if applicable
    let cleanYoutubeUrl = youtubeUrl;
    if (materialType === "VIDEO_YOUTUBE" && youtubeUrl) {
      const match = youtubeUrl.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/);
      if (match && match[1]) {
        cleanYoutubeUrl = `https://www.youtube.com/watch?v=${match[1]}`;
      }
    }

    // 3. Update or Create attached LearningMaterial
    const existingMaterial = await prisma.learningMaterial.findFirst({
      where: { related_assignment_id: id },
    });

    if (existingMaterial) {
      await prisma.learningMaterial.update({
        where: { id: existingMaterial.id },
        data: {
          title,
          subject_name: subject,
          target_class: targetClass,
          meeting_number: meetingNumber || existingMaterial.meeting_number,
          material_type: materialType || existingMaterial.material_type,
          file_url: fileUrl !== undefined ? fileUrl : existingMaterial.file_url,
          youtube_url: cleanYoutubeUrl !== undefined ? cleanYoutubeUrl : existingMaterial.youtube_url,
          description,
        },
      });
    } else {
      await prisma.learningMaterial.create({
        data: {
          title,
          subject_name: subject,
          target_class: targetClass,
          meeting_number: meetingNumber || "Pertemuan 1 • Bab 1",
          material_type: materialType || "PDF",
          file_url: fileUrl,
          youtube_url: cleanYoutubeUrl,
          description,
          related_assignment_id: id,
        },
      });
    }

    return NextResponse.json({
      success: true,
      message: "Modul pembelajaran & penugasan berhasil diperbarui!",
      assignment: updatedAssignment,
    });
  } catch (error: any) {
    console.error("PUT /api/admin/unified-assignments/[id] error:", error);
    return NextResponse.json(
      { success: false, error: error?.message || "Gagal memperbarui modul & tugas" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await props.params;

    // 1. Soft delete assignment (safe for relations)
    await prisma.assignment.update({
      where: { id },
      data: { isDeleted: true },
    });

    // 2. Remove or cascade attached learning material
    const material = await prisma.learningMaterial.findFirst({
      where: { related_assignment_id: id },
    });

    if (material) {
      await prisma.learningMaterial.delete({
        where: { id: material.id },
      });
    }

    return NextResponse.json({
      success: true,
      message: "Modul & penugasan berhasil dihapus!",
    });
  } catch (error: any) {
    console.error("DELETE /api/admin/unified-assignments/[id] error:", error);
    return NextResponse.json(
      { success: false, error: error?.message || "Gagal menghapus modul & tugas" },
      { status: 500 }
    );
  }
}
