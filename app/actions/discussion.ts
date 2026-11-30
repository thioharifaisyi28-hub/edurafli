"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function addDiscussionReply(assignmentId: string, userId: string, content: string, pathToRevalidate: string) {
  if (!content || content.trim() === "") {
    throw new Error("Komentar tidak boleh kosong");
  }

  const reply = await prisma.discussionReply.create({
    data: {
      assignmentId,
      userId,
      content,
    },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          role: true,
        },
      },
    },
  });

  if (pathToRevalidate) {
    revalidatePath(pathToRevalidate);
  }
  revalidatePath("/admin/assignments");
  revalidatePath(`/admin/assignments/${assignmentId}`);
  revalidatePath("/student/study-room");
  return {
    success: true,
    reply: {
      id: reply.id,
      content: reply.content,
      createdAt: reply.createdAt.toISOString(),
      userId: reply.userId,
      assignmentId: reply.assignmentId,
      user: {
        id: reply.user.id,
        name: reply.user.name,
        role: reply.user.role,
      },
    },
  };
}

