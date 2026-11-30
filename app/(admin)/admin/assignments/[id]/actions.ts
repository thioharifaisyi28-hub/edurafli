"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function submitGrade(formData: FormData) {
  const submissionId = formData.get("submissionId") as string;
  const assignmentId = formData.get("assignmentId") as string;
  const studentId = formData.get("studentId") as string;
  const assignmentTitle = formData.get("assignmentTitle") as string;
  const gradeStr = formData.get("grade") as string;

  if (!submissionId || !gradeStr || !assignmentId || !studentId || !assignmentTitle) {
    throw new Error("Data tidak lengkap");
  }

  const grade = parseInt(gradeStr, 10);
  if (isNaN(grade) || grade < 0 || grade > 100) {
    throw new Error("Nilai harus berupa angka antara 0-100");
  }

  await prisma.$transaction([
    prisma.submission.update({
      where: { id: submissionId },
      data: { grade },
    }),
    prisma.notification.create({
      data: {
        userId: studentId,
        message: `Tugas ${assignmentTitle} telah dinilai. Kamu mendapat nilai ${grade}.`,
      }
    })
  ]);

  revalidatePath(`/admin/assignments/${assignmentId}`);
  revalidatePath("/admin/report");
}
