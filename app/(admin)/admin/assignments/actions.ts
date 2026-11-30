"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { CLASS_LIST } from "@/lib/constants";

export async function createAssignment(formData: FormData) {
  const title = formData.get("title") as string;
  const description = formData.get("description") as string;
  const deadline = formData.get("deadline") as string;
  const subject = formData.get("subject") as string;
  const targetClass = formData.get("kelas") as string;
  const submissionType = "MIXED";
  const externalLink = formData.get("externalLink") as string || null;
  const allowLate = formData.get("late") === "on";
  const file = formData.get("file") as File | null;

  if (!title || !description || !deadline || !subject || !targetClass) {
    throw new Error("Semua field wajib harus diisi");
  }

  if (!CLASS_LIST.includes(targetClass)) {
    throw new Error("Target Kelas tidak valid");
  }

  if (subject.length < 2) {
    throw new Error("Mata Pelajaran minimal 2 karakter");
  }

  let file_url = null;

  if (file && file.size > 0) {
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const uploadDir = path.join(process.cwd(), "public", "uploads", "assignments");
    
    try {
      await mkdir(uploadDir, { recursive: true });
    } catch (e) {
      console.error(e);
    }

    const filename = `${Date.now()}-${file.name.replace(/\s+/g, "_")}`;
    const filepath = path.join(uploadDir, filename);
    await writeFile(filepath, buffer);
    file_url = `/uploads/assignments/${filename}`;
  }

  await prisma.assignment.create({
    data: {
      title,
      description,
      deadline: new Date(deadline),
      subject,
      targetClass,
      submissionType,
      externalLink,
      allowLate,
      file_url,
    },
  });

  revalidatePath("/admin/assignments");
  revalidatePath("/admin/dashboard");
  
  return { success: true };
}

export async function deleteAssignment(id: string) {
  await prisma.assignment.update({
    where: { id },
    data: { isDeleted: true }
  });
  revalidatePath("/admin/assignments");
  revalidatePath("/admin/dashboard");
  return { success: true };
}

export async function updateAssignment(id: string, formData: FormData) {
  const title = formData.get("title") as string;
  const description = formData.get("description") as string;
  const deadline = formData.get("deadline") as string;
  const subject = formData.get("subject") as string;
  const targetClass = formData.get("kelas") as string;
  const submissionType = "MIXED";
  const externalLink = formData.get("externalLink") as string || null;
  const allowLate = formData.get("late") === "on";
  const file = formData.get("file") as File | null;

  if (!title || !description || !deadline || !subject || !targetClass) {
    throw new Error("Semua field wajib harus diisi");
  }

  let file_url = undefined;

  if (file && file.size > 0) {
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const uploadDir = path.join(process.cwd(), "public", "uploads", "assignments");
    
    try {
      await mkdir(uploadDir, { recursive: true });
    } catch (e) {
      console.error(e);
    }

    const filename = `${Date.now()}-${file.name.replace(/\s+/g, "_")}`;
    const filepath = path.join(uploadDir, filename);
    await writeFile(filepath, buffer);
    file_url = `/uploads/assignments/${filename}`;
  }

  await prisma.assignment.update({
    where: { id },
    data: {
      title,
      description,
      deadline: new Date(deadline),
      subject,
      targetClass,
      submissionType,
      externalLink,
      allowLate,
      ...(file_url && { file_url }),
    },
  });

  revalidatePath("/admin/assignments");
  revalidatePath("/admin/dashboard");
  
  return { success: true };
}
