"use server";

import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { revalidatePath } from "next/cache";

export async function submitAssignment(formData: FormData) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    throw new Error("Unauthorized");
  }

  const assignmentId = formData.get("assignmentId") as string;
  const url = formData.get("url") as string;

  if (!assignmentId || !url) {
    throw new Error("Tautan harus diisi");
  }

  const existing = await prisma.submission.findFirst({
    where: { assignment_id: assignmentId, student_id: session.user.id }
  });

  if (existing) {
    await prisma.submission.update({
      where: { id: existing.id },
      data: { file_url: url, submitted_at: new Date() }
    });
  } else {
    await prisma.submission.create({
      data: {
        assignment_id: assignmentId,
        student_id: session.user.id,
        file_url: url,
      }
    });
  }

  // Juga tambahkan pesan otomatis ke forum diskusi
  const message = `Saya telah mengumpulkan tugas dengan lampiran file/tautan berikut:\n${url}`;
  await prisma.discussionReply.create({
    data: {
      content: message,
      assignmentId: assignmentId,
      userId: session.user.id
    }
  });

  revalidatePath("/student/study-room");
  revalidatePath("/student/dashboard");
  revalidatePath("/student/grades");
}
