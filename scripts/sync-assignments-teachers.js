const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
  console.log("🔄 Memulai sinkronisasi data Tugas, Materi, Kelas, dan Guru Pengampu...");

  // 1. Ambil data guru
  const teachers = await prisma.teacher.findMany({ where: { isDeleted: false } });
  console.log(`Ditemukan ${teachers.length} data guru terdaftar.`);

  const findTeacherFor = (subjectName, targetClass) => {
    if (!subjectName) return null;
    const sName = subjectName.trim().toUpperCase();
    const cName = (targetClass || "").trim().toUpperCase();

    // Prioritas 1: Guru yang mengajar mapel tersebut DAN kelas tersebut
    const match = teachers.find((t) => {
      try {
        const subjs = t.subjects ? JSON.parse(t.subjects) : [];
        const classes = t.assignedClasses ? JSON.parse(t.assignedClasses) : [];
        const matchSubj = subjs.some((s) => s.toUpperCase() === sName);
        const matchClass = classes.some((c) => c.toUpperCase() === cName || cName.includes(c.toUpperCase()));
        return matchSubj && matchClass;
      } catch {
        return false;
      }
    });

    if (match) return match;

    // Prioritas 2: Guru yang mengampu mapel tersebut
    return teachers.find((t) => {
      try {
        const subjs = t.subjects ? JSON.parse(t.subjects) : [];
        return subjs.some((s) => s.toUpperCase() === sName);
      } catch {
        return false;
      }
    }) || null;
  };

  // 2. Koreksi spesifik materi / tugas Web Programming di XII - IPA 1
  // Perbaiki LearningMaterial
  const mat1 = await prisma.learningMaterial.findFirst({
    where: { title: { contains: "Arsitektur Next.js" } },
  });
  if (mat1) {
    const revinka = teachers.find((t) => t.name.includes("Revinka"));
    await prisma.learningMaterial.update({
      where: { id: mat1.id },
      data: {
        subject_name: "PEMOGRAMAN WEB II",
        target_class: "XII - IPA 1",
        teacher_id: revinka ? revinka.id : null,
        teacher_name: revinka ? revinka.name : "Dr. Revinka Ayu S.Kom., M.Kom",
      },
    });
    if (mat1.related_assignment_id) {
      await prisma.assignment.update({
        where: { id: mat1.related_assignment_id },
        data: {
          subject: "PEMOGRAMAN WEB II",
          targetClass: "XII - IPA 1",
          teacher_id: revinka ? revinka.id : null,
          teacher_name: revinka ? revinka.name : "Dr. Revinka Ayu S.Kom., M.Kom",
        },
      });
    }
    console.log(`✅ Materi "${mat1.title}" diperbarui ke PEMOGRAMAN WEB II & Guru Dr. Revinka Ayu`);
  }

  const mat2 = await prisma.learningMaterial.findFirst({
    where: { title: { contains: "State Management" } },
  });
  if (mat2) {
    const revinka = teachers.find((t) => t.name.includes("Revinka"));
    await prisma.learningMaterial.update({
      where: { id: mat2.id },
      data: {
        subject_name: "PEMOGRAMAN WEB II",
        target_class: "XII - IPA 1",
        teacher_id: revinka ? revinka.id : null,
        teacher_name: revinka ? revinka.name : "Dr. Revinka Ayu S.Kom., M.Kom",
      },
    });
    if (mat2.related_assignment_id) {
      await prisma.assignment.update({
        where: { id: mat2.related_assignment_id },
        data: {
          subject: "PEMOGRAMAN WEB II",
          targetClass: "XII - IPA 1",
          teacher_id: revinka ? revinka.id : null,
          teacher_name: revinka ? revinka.name : "Dr. Revinka Ayu S.Kom., M.Kom",
        },
      });
    }
    console.log(`✅ Materi "${mat2.title}" diperbarui ke PEMOGRAMAN WEB II & Guru Dr. Revinka Ayu`);
  }

  // 3. Tambahkan 1 materi / tugas MATEMATIKA untuk XII - IPA 1 oleh Pak Bambang Suryono
  // agar kelas XII - IPA 1 memiliki kedua mata pelajaran (PEMOGRAMAN WEB II dan MATEMATIKA) secara lengkap!
  const existingMtk12 = await prisma.assignment.findFirst({
    where: {
      targetClass: { contains: "XII - IPA 1" },
      subject: "MATEMATIKA",
      isDeleted: false,
    },
  });

  const bambang = teachers.find((t) => t.name.includes("Bambang"));

  if (!existingMtk12) {
    const mtkAssign = await prisma.assignment.create({
      data: {
        title: "Latihan Soal: Penerapan Integral Tentu dan Luas Daerah",
        subject: "MATEMATIKA",
        targetClass: "XII - IPA 1",
        deadline: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
        description: "Kerjakan latihan soal kalkulus integral nomor 1-5 pada modul bab 3. Unggah penyelesaian dalam bentuk PDF tulisan tangan yang rapi.",
        teacher_id: bambang ? bambang.id : null,
        teacher_name: bambang ? bambang.name : "Bambang Suryono, M.Pd",
      },
    });

    const mtkMat = await prisma.learningMaterial.create({
      data: {
        title: "Modul Lengkap: Kalkulus Integral Lanjutan & Pembahasan Soal",
        subject_name: "MATEMATIKA",
        target_class: "XII - IPA 1",
        meeting_number: "Pertemuan 3 • Bab 2",
        description: "E-Modul rumus kalkulus integral, teknik substitusi, dan integral parsial.",
        material_type: "PDF",
        file_url: "/uploads/modul_integral_kalkulus.pdf",
        related_assignment_id: mtkAssign.id,
        teacher_id: bambang ? bambang.id : null,
        teacher_name: bambang ? bambang.name : "Bambang Suryono, M.Pd",
      },
    });

    // Inisialisasi progres membaca siswa XII - IPA 1
    const students12 = await prisma.user.findMany({
      where: { role: "student", classMajor: { contains: "XII - IPA 1" } },
    });
    for (const s of students12) {
      await prisma.materialProgress.upsert({
        where: { material_id_student_id: { material_id: mtkMat.id, student_id: s.id } },
        create: {
          material_id: mtkMat.id,
          student_id: s.id,
          status: "SUDAH_DIBACA",
        },
        update: {},
      });
    }
    console.log("✅ Ditambahkan tugas & modul MATEMATIKA untuk XII - IPA 1 dengan Pengajar: Bambang Suryono, M.Pd");
  }

  // 4. Sinkronkan seluruh Assignment & LearningMaterial yang belum memiliki teacher_id / teacher_name
  const allAssignments = await prisma.assignment.findMany({ where: { isDeleted: false } });
  for (const assign of allAssignments) {
    const assignedTeacher = findTeacherFor(assign.subject, assign.targetClass);
    if (assignedTeacher && (!assign.teacher_name || !assign.teacher_id)) {
      await prisma.assignment.update({
        where: { id: assign.id },
        data: {
          teacher_id: assignedTeacher.id,
          teacher_name: assignedTeacher.name,
        },
      });
      console.log(`ℹ️ Assignment "${assign.title}" dihubungkan ke Guru: ${assignedTeacher.name}`);
    }
  }

  const allMaterials = await prisma.learningMaterial.findMany();
  for (const mat of allMaterials) {
    const assignedTeacher = findTeacherFor(mat.subject_name, mat.target_class);
    if (assignedTeacher && (!mat.teacher_name || !mat.teacher_id)) {
      await prisma.learningMaterial.update({
        where: { id: mat.id },
        data: {
          teacher_id: assignedTeacher.id,
          teacher_name: assignedTeacher.name,
        },
      });
      console.log(`ℹ️ Material "${mat.title}" dihubungkan ke Guru: ${assignedTeacher.name}`);
    }
  }

  console.log("🎉 Sinkronisasi seluruh relasi selesai dengan sukses!");
}

main()
  .catch((e) => {
    console.error("❌ Error running sync:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
