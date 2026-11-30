import { prisma } from "@/lib/prisma";

export interface TeacherProfile {
  id: string;
  userId: string | null;
  nip: string;
  name: string;
  email: string;
  subjects: string[];
  assignedClasses: string[];
  homeroomClass: string | null;
}

/**
 * Parsing array string yang tersimpan dalam format JSON atau comma-separated
 */
export function parseJsonArray(val: string | null | undefined): string[] {
  if (!val) return [];
  try {
    const parsed = JSON.parse(val);
    if (Array.isArray(parsed)) return parsed.map((s) => String(s).trim()).filter(Boolean);
  } catch {}
  return String(val)
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * Normalisasi format nama kelas agar konsisten (hilangkan spasi, strip, case)
 * Contoh: "X - IPA 1", "X-IPA-1", "x ipa 1" -> "xipa1"
 */
export function normalizeClass(c: string | null | undefined): string {
  return (c || "").toLowerCase().replace(/[\s-_]/g, "");
}

/**
 * Periksa apakah dua string kelas merujuk pada rombel yang sama
 */
export function isClassMatch(classA: string | null | undefined, classB: string | null | undefined): boolean {
  const normA = normalizeClass(classA);
  const normB = normalizeClass(classB);
  if (!normA || !normB) return false;
  return normA === normB || normA.includes(normB) || normB.includes(normA);
}

/**
 * Periksa apakah kelas target ada dalam daftar kelas guru
 */
export function isClassInList(targetClass: string | null | undefined, classList: string[]): boolean {
  if (!targetClass) return false;
  if (targetClass === "ALL" || targetClass === "Semua Kelas" || targetClass === "Semua") return true;
  return classList.some((c) => isClassMatch(c, targetClass));
}

/**
 * Ambil profil lengkap guru dari database berdasarkan sesi user saat ini
 */
export async function getTeacherProfileBySession(session: any): Promise<TeacherProfile | null> {
  if (!session?.user || session.user.role !== "teacher") {
    return null;
  }

  const user = session.user;
  const teacher = await prisma.teacher.findFirst({
    where: {
      OR: [
        ...(user.id ? [{ userId: user.id }] : []),
        ...(user.email ? [{ email: user.email }] : []),
        ...(user.nip ? [{ nip: user.nip }] : []),
      ],
      isDeleted: false,
    },
  });

  if (!teacher) return null;

  return {
    id: teacher.id,
    userId: teacher.userId,
    nip: teacher.nip,
    name: teacher.name,
    email: teacher.email,
    subjects: parseJsonArray(teacher.subjects),
    assignedClasses: parseJsonArray(teacher.assignedClasses),
    homeroomClass: teacher.homeroomClass || null,
  };
}

/**
 * Validasi apakah suatu assignment / materi merupakan hak kelola guru yang bersangkutan
 */
export function isAssignmentForTeacher(
  assignment: {
    teacher_id?: string | null;
    teacher_name?: string | null;
    targetClass?: string | null;
    subject?: string | null;
  },
  teacher: TeacherProfile
): boolean {
  // 1. Jika secara eksplisit tercatat teacher_id atau nama guru ini
  if (assignment.teacher_id && assignment.teacher_id === teacher.id) {
    return true;
  }

  if (assignment.teacher_name) {
    const aName = assignment.teacher_name.toLowerCase();
    const tName = teacher.name.toLowerCase();
    if (aName === tName || aName.includes(tName) || tName.includes(aName)) {
      return true;
    }
    // Jika tercatat nama guru lain, maka BUKAN milik guru ini
    return false;
  }

  // 2. Jika tidak ada teacher_name/id terisi: periksa kombinasi kelas dan mapel
  const targetClassMatch = isClassInList(assignment.targetClass, teacher.assignedClasses);
  const subjName = (assignment.subject || "").trim().toUpperCase();
  const subjectMatch = teacher.subjects.some((s) => s.toUpperCase() === subjName);

  return targetClassMatch && subjectMatch;
}
