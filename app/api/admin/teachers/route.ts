import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { CLASS_LIST } from "@/lib/constants";
import { revalidatePath } from "next/cache";
import bcrypt from "bcrypt";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const search = searchParams.get("search")?.trim().toLowerCase() || "";
    const status = searchParams.get("status") || "Semua";
    const category = searchParams.get("category") || "Semua";
    const kelas = searchParams.get("kelas") || "Semua Kelas";
    const subjectParam = searchParams.get("subject") || "Semua";

    // 1. Ambil seluruh data guru aktif dari database
    const rawTeachers = await prisma.teacher.findMany({
      where: {
        isDeleted: false,
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            role: true,
            status: true,
            nis: true,
            nip: true,
          },
        },
      },
      orderBy: { name: "asc" },
    });

    // 2. Ambil master data mata pelajaran
    const dbSubjects = await prisma.subject.findMany({
      orderBy: { name: "asc" },
    });

    // 3. Normalisasi data guru
    const teachers = rawTeachers
      .map((t) => {
        let subjects: string[] = [];
        let assignedClasses: string[] = [];

        try {
          subjects = t.subjects ? JSON.parse(t.subjects) : [];
        } catch {
          subjects = t.subjects ? t.subjects.split(",").map((s) => s.trim()) : [];
        }

        try {
          assignedClasses = t.assignedClasses ? JSON.parse(t.assignedClasses) : [];
        } catch {
          assignedClasses = t.assignedClasses ? t.assignedClasses.split(",").map((c) => c.trim()) : [];
        }

        return {
          id: t.id,
          userId: t.userId,
          nip: t.nip,
          name: t.name,
          email: t.email,
          phone: t.phone || "-",
          gender: t.gender || "Laki-laki",
          subjects,
          assignedClasses,
          homeroomClass: t.homeroomClass || null,
          status: t.status || "Aktif",
          created_at: t.created_at,
          updated_at: t.updated_at,
          user: t.user,
        };
      })
      .filter((t) => {
        // Filter Search (nama, NIP, email, atau mata pelajaran)
        if (search) {
          const matchName = t.name.toLowerCase().includes(search);
          const matchNip = t.nip.toLowerCase().replace(/\s+/g, "").includes(search.replace(/\s+/g, ""));
          const matchEmail = t.email.toLowerCase().includes(search);
          const matchSubj = t.subjects.some((s) => s.toLowerCase().includes(search));
          const matchHomeroom = t.homeroomClass?.toLowerCase().includes(search);

          if (!matchName && !matchNip && !matchEmail && !matchSubj && !matchHomeroom) {
            return false;
          }
        }

        // Filter Status
        if (status !== "Semua" && t.status !== status) {
          return false;
        }

        // Filter Kelas
        if (kelas !== "Semua Kelas" && !t.assignedClasses.includes(kelas) && t.homeroomClass !== kelas) {
          return false;
        }

        // Filter Mata Pelajaran Spesifik
        if (subjectParam !== "Semua" && !t.subjects.includes(subjectParam)) {
          return false;
        }

        return true;
      });

    // 4. Bangun Ringkasan Mata Pelajaran (untuk Tampilan Per Mata Pelajaran)
    // Kumpulkan seluruh nama mata pelajaran unik dari tabel Subject dan profil guru
    const allSubjectNames = Array.from(
      new Set([
        ...dbSubjects.map((s) => s.name),
        ...rawTeachers.flatMap((t) => {
          try {
            return t.subjects ? JSON.parse(t.subjects) : [];
          } catch {
            return [];
          }
        }),
      ])
    ).sort();

    const subjectsSummary = allSubjectNames
      .map((subjName) => {
        const foundDbSubj = dbSubjects.find((s) => s.name.toLowerCase() === subjName.toLowerCase());
        const cat = foundDbSubj?.category || "Umum";
        const code = foundDbSubj?.code || subjName.substring(0, 4).toUpperCase();
        const description = foundDbSubj?.description || `Mata Pelajaran ${subjName}`;

        // Cari guru yang mengampu mata pelajaran ini (dari raw teachers non-deleted)
        const teachersForSubj = rawTeachers
          .filter((t) => {
            try {
              const subjs: string[] = t.subjects ? JSON.parse(t.subjects) : [];
              return subjs.includes(subjName);
            } catch {
              return false;
            }
          })
          .map((t) => {
            let classes: string[] = [];
            try {
              classes = t.assignedClasses ? JSON.parse(t.assignedClasses) : [];
            } catch {}
            return {
              id: t.id,
              name: t.name,
              nip: t.nip,
              email: t.email,
              assignedClasses: classes,
              homeroomClass: t.homeroomClass,
              status: t.status,
            };
          });

        const classesTaught = Array.from(
          new Set(teachersForSubj.flatMap((t) => t.assignedClasses))
        ).sort();

        return {
          id: foundDbSubj?.id || subjName,
          name: subjName,
          code,
          category: cat,
          description,
          totalTeachers: teachersForSubj.length,
          totalClasses: classesTaught.length,
          teachers: teachersForSubj,
          classes: classesTaught,
        };
      })
      .filter((subj) => {
        // Filter kategori jika dipilih
        if (category === "Semua") return true;
        if (category === "Mata Pelajaran Aktif") return subj.totalTeachers > 0;
        return subj.category.toLowerCase() === category.toLowerCase();
      });

    return NextResponse.json({
      success: true,
      totalTeachers: teachers.length,
      teachers,
      subjectsSummary,
      allSubjects: dbSubjects,
      allClasses: CLASS_LIST,
    });
  } catch (error: any) {
    console.error("GET /api/admin/teachers error:", error);
    return NextResponse.json(
      { success: false, error: error?.message || "Internal server error" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      name,
      nip,
      email,
      password,
      phone,
      gender = "Laki-laki",
      subjects = [],
      assignedClasses = [],
      homeroomClass,
      status = "Aktif",
    } = body;

    if (!name || !nip || !email) {
      return NextResponse.json(
        { success: false, error: "Nama, NIP, dan Email wajib diisi" },
        { status: 400 }
      );
    }

    const cleanNip = String(nip).trim();
    const cleanEmail = String(email).trim().toLowerCase();

    // Periksa apakah NIP atau Email sudah ada di User atau Teacher
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [{ email: cleanEmail }, { nip: cleanNip }],
        isDeleted: false,
      },
    });

    if (existingUser) {
      return NextResponse.json(
        { success: false, error: "Email atau NIP sudah terdaftar pada sistem!" },
        { status: 400 }
      );
    }

    const rawPassword = password && String(password).trim() !== "" ? String(password) : cleanNip;
    const hashedPassword = await bcrypt.hash(rawPassword, 10);

    // 1. Buat User Akun Login Guru
    const newUser = await prisma.user.create({
      data: {
        name: String(name).trim(),
        email: cleanEmail,
        password: hashedPassword,
        nip: cleanNip,
        role: "teacher",
        status: status || "Aktif",
        gender: gender || null,
        classMajor: homeroomClass || null,
      },
    });

    // 2. Format Mata Pelajaran & Kelas
    const subjectsArray = Array.isArray(subjects) ? subjects : [subjects].filter(Boolean);
    const classesArray = Array.isArray(assignedClasses) ? assignedClasses : [assignedClasses].filter(Boolean);

    // 3. Simpan Profil Guru
    const newTeacher = await prisma.teacher.create({
      data: {
        nip: cleanNip,
        name: String(name).trim(),
        email: cleanEmail,
        phone: phone ? String(phone).trim() : null,
        gender: gender || "Laki-laki",
        subjects: JSON.stringify(subjectsArray),
        assignedClasses: JSON.stringify(classesArray),
        homeroomClass: homeroomClass ? String(homeroomClass).trim() : null,
        status: status || "Aktif",
        userId: newUser.id,
      },
    });

    // 4. Pastikan mata pelajaran baru terdaftar di tabel Subject
    for (const subjName of subjectsArray) {
      if (subjName && typeof subjName === "string") {
        const exist = await prisma.subject.findUnique({
          where: { name: subjName.trim() },
        });
        if (!exist) {
          let category = "Umum";
          if (subjName.toUpperCase().includes("WEB") || subjName.toUpperCase().includes("KOMPUTER")) category = "Produktif/Web";
          else if (subjName.toUpperCase().includes("IPA") || subjName.toUpperCase().includes("FISIKA") || subjName.toUpperCase().includes("KIMIA") || subjName.toUpperCase().includes("BIOLOGI")) category = "IPA";
          else if (subjName.toUpperCase().includes("IPS") || subjName.toUpperCase().includes("EKONOMI") || subjName.toUpperCase().includes("SOSIOLOGI")) category = "IPS";
          
          await prisma.subject.create({
            data: {
              name: subjName.trim(),
              code: subjName.trim().substring(0, 4).toUpperCase(),
              category,
              description: `Mata Pelajaran ${subjName.trim()}`,
            },
          });
        }
      }
    }

    revalidatePath("/admin/teachers");
    revalidatePath("/admin/dashboard");
    revalidatePath("/admin/students");
    revalidatePath("/admin/report");

    return NextResponse.json({
      success: true,
      message: "Data guru dan akun login berhasil dibuat!",
      teacher: newTeacher,
    });
  } catch (error: any) {
    console.error("POST /api/admin/teachers error:", error);
    if (error?.code === "P2002") {
      return NextResponse.json(
        { success: false, error: "Email atau NIP sudah terdaftar pada sistem!" },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, error: error?.message || "Gagal menambahkan data guru" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      id,
      name,
      nip,
      email,
      password,
      phone,
      gender,
      subjects = [],
      assignedClasses = [],
      homeroomClass,
      status,
    } = body;

    if (!id) {
      return NextResponse.json(
        { success: false, error: "ID Guru wajib disertakan" },
        { status: 400 }
      );
    }

    const currentTeacher = await prisma.teacher.findUnique({
      where: { id },
      include: { user: true },
    });

    if (!currentTeacher) {
      return NextResponse.json(
        { success: false, error: "Data guru tidak ditemukan" },
        { status: 404 }
      );
    }

    const cleanNip = nip ? String(nip).trim() : currentTeacher.nip;
    const cleanEmail = email ? String(email).trim().toLowerCase() : currentTeacher.email;

    const subjectsArray = Array.isArray(subjects) ? subjects : currentTeacher.subjects ? JSON.parse(currentTeacher.subjects) : [];
    const classesArray = Array.isArray(assignedClasses) ? assignedClasses : currentTeacher.assignedClasses ? JSON.parse(currentTeacher.assignedClasses) : [];

    // 1. Update Profil Guru
    const updatedTeacher = await prisma.teacher.update({
      where: { id },
      data: {
        name: name ? String(name).trim() : currentTeacher.name,
        nip: cleanNip,
        email: cleanEmail,
        phone: phone !== undefined ? (phone ? String(phone).trim() : null) : currentTeacher.phone,
        gender: gender || currentTeacher.gender,
        subjects: JSON.stringify(subjectsArray),
        assignedClasses: JSON.stringify(classesArray),
        homeroomClass: homeroomClass !== undefined ? (homeroomClass ? String(homeroomClass).trim() : null) : currentTeacher.homeroomClass,
        status: status || currentTeacher.status,
      },
    });

    // 2. Update Akun Login User jika terhubung
    const userUpdateData: any = {
      name: name ? String(name).trim() : undefined,
      email: cleanEmail,
      nip: cleanNip,
      status: status || undefined,
      classMajor: homeroomClass !== undefined ? (homeroomClass ? String(homeroomClass).trim() : null) : undefined,
    };

    if (password && String(password).trim() !== "") {
      userUpdateData.password = await bcrypt.hash(String(password).trim(), 10);
    }

    if (currentTeacher.userId) {
      await prisma.user.update({
        where: { id: currentTeacher.userId },
        data: userUpdateData,
      });
    }

    // 3. Pastikan mata pelajaran baru terdaftar di tabel Subject
    for (const subjName of subjectsArray) {
      if (subjName && typeof subjName === "string") {
        const exist = await prisma.subject.findUnique({
          where: { name: subjName.trim() },
        });
        if (!exist) {
          await prisma.subject.create({
            data: {
              name: subjName.trim(),
              code: subjName.trim().substring(0, 4).toUpperCase(),
              category: "Umum",
              description: `Mata Pelajaran ${subjName.trim()}`,
            },
          });
        }
      }
    }

    revalidatePath("/admin/teachers");
    revalidatePath("/admin/dashboard");
    revalidatePath("/admin/students");
    revalidatePath("/admin/report");

    return NextResponse.json({
      success: true,
      message: "Data guru dan akun login berhasil diperbarui!",
      teacher: updatedTeacher,
    });
  } catch (error: any) {
    console.error("PUT /api/admin/teachers error:", error);
    if (error?.code === "P2002") {
      return NextResponse.json(
        { success: false, error: "Email atau NIP sudah digunakan oleh akun lain!" },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, error: error?.message || "Gagal memperbarui data guru" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { success: false, error: "ID Guru wajib disertakan" },
        { status: 400 }
      );
    }

    const teacher = await prisma.teacher.findUnique({
      where: { id },
    });

    if (!teacher) {
      return NextResponse.json(
        { success: false, error: "Data guru tidak ditemukan" },
        { status: 404 }
      );
    }

    // Soft delete Teacher
    await prisma.teacher.update({
      where: { id },
      data: { isDeleted: true },
    });

    // Soft delete associated User if present
    if (teacher.userId) {
      await prisma.user.update({
        where: { id: teacher.userId },
        data: { isDeleted: true },
      });
    }

    revalidatePath("/admin/teachers");
    revalidatePath("/admin/dashboard");
    revalidatePath("/admin/report");

    return NextResponse.json({
      success: true,
      message: "Data guru dan akun login berhasil dinonaktifkan/dihapus",
    });
  } catch (error: any) {
    console.error("DELETE /api/admin/teachers error:", error);
    return NextResponse.json(
      { success: false, error: error?.message || "Gagal menghapus data guru" },
      { status: 500 }
    );
  }
}
