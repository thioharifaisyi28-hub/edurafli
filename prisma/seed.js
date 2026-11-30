const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcrypt");

const prisma = new PrismaClient();

const SUBJECTS = [
  {
    name: "PEMOGRAMAN WEB II",
    code: "PWEB2",
    category: "Produktif/Web",
    description: "Pengembangan aplikasi web modern front-end dan back-end terpadu.",
  },
  {
    name: "MATEMATIKA",
    code: "MTK",
    category: "Mata Pelajaran Aktif",
    description: "Aljabar, geometri analitik, trigonometri, dan kalkulus terapan.",
  },
  {
    name: "IPA",
    code: "IPA",
    category: "IPA",
    description: "Fisika terapan, Kimia analitik, dan Biologi umum.",
  },
  {
    name: "IPS",
    code: "IPS",
    category: "IPS",
    description: "Sosiologi, Geografi manusia, Sejarah nasional, dan Ekonomi makro.",
  },
  {
    name: "SISTEM INFORMASI MANAJEMEN",
    code: "SIM",
    category: "Produktif/Web",
    description: "Perancangan arsitektur sistem informasi dan tata kelola basis data enterprise.",
  },
  {
    name: "AGAMA ISLAM",
    code: "PAI",
    category: "Umum",
    description: "Pendidikan Agama Islam, fiqih, akhlak, dan budi pekerti luhur.",
  },
  {
    name: "BAHASA INDONESIA",
    code: "BIND",
    category: "Umum",
    description: "Kaidah kebahasaan, penulisan artikel ilmiah, dan apresiasi karya sastra.",
  },
  {
    name: "BAHASA INGGRIS",
    code: "BING",
    category: "Umum",
    description: "English academic proficiency, conversation, and technical reading.",
  },
];

const TEACHERS = [
  {
    nip: "19830415 200902 2 005",
    name: "Dr. Revinka Ayu S.Kom., M.Kom",
    email: "revinka@edurafli.com",
    password: "password123",
    gender: "Perempuan",
    phone: "0812-3456-7890",
    subjects: ["PEMOGRAMAN WEB II", "SISTEM INFORMASI MANAJEMEN"],
    assignedClasses: ["X - IPA 1", "XI - IPA 1", "XII - IPA 1"],
    homeroomClass: "X - IPA 1",
    status: "Aktif",
  },
  {
    nip: "19790614 200501 1 003",
    name: "Bambang Suryono, M.Pd",
    email: "bambang.matematika@edurafli.sch.id",
    password: "password123",
    gender: "Laki-laki",
    phone: "0813-8822-1199",
    subjects: ["MATEMATIKA"],
    assignedClasses: ["X - IPA 1", "X - IPA 2", "XI - IPA 1", "XII - IPA 1"],
    homeroomClass: "XI - IPA 1",
    status: "Aktif",
  },
  {
    nip: "19851120 201001 2 008",
    name: "Siti Nurhaliza, S.Sos., M.Si",
    email: "siti.ips@edurafli.sch.id",
    password: "password123",
    gender: "Perempuan",
    phone: "0856-7788-9900",
    subjects: ["IPS"],
    assignedClasses: ["X - IPS 1", "XI - IPS 1", "XI - IPS 2", "XII - IPS 1"],
    homeroomClass: "XI - IPS 2",
    status: "Aktif",
  },
  {
    nip: "19900215 201602 1 004",
    name: "Ahmad Fauzi, S.Pd., M.Kom",
    email: "ahmad.web@edurafli.sch.id",
    password: "password123",
    gender: "Laki-laki",
    phone: "0812-9988-7766",
    subjects: ["PEMOGRAMAN WEB II"],
    assignedClasses: ["XI - IPA 2", "XII - IPA 2"],
    homeroomClass: null,
    status: "Aktif",
  },
  {
    nip: "19720310 199803 2 001",
    name: "Dra. Endang Sri Wahyuni, M.Pd",
    email: "endang.ipa@edurafli.sch.id",
    password: "password123",
    gender: "Perempuan",
    phone: "0811-2233-4455",
    subjects: ["IPA"],
    assignedClasses: ["X - IPA 1", "X - IPA 2", "X - IPA 3"],
    homeroomClass: "X - IPA 2",
    status: "Aktif",
  },
];

const DEMO_STUDENTS = [
  {
    name: "ADIT",
    nis: "123459",
    email: "adit@siswa.edurafli.sch.id",
    gender: "Laki-laki",
    batch: "2024",
    classMajor: "XII - IPA 1",
    grades: [92, 95, 88],
    submitAll: true,
  },
  {
    name: "TITO",
    nis: "123461",
    email: "tito@siswa.edurafli.sch.id",
    gender: "Laki-laki",
    batch: "2026",
    classMajor: "X - IPA 1",
    grades: [85, 90, 88],
    submitAll: true,
  },
  {
    name: "FAJAR",
    nis: "123456",
    email: "fajar@siswa.edurafli.sch.id",
    gender: "Laki-laki",
    batch: "2025",
    classMajor: "XI - IPS 2",
    grades: [84, 86, 82],
    submitAll: true,
  },
  {
    name: "AGEL",
    nis: "123458",
    email: "agel@siswa.edurafli.sch.id",
    gender: "Laki-laki",
    batch: "2024",
    classMajor: "XII - IPA 1",
    grades: [85, 88, 90],
    submitAll: true,
  },
  {
    name: "FIAN",
    nis: "123460",
    email: "fian@siswa.edurafli.sch.id",
    gender: "Laki-laki",
    batch: "2024",
    classMajor: "XII - IPA 1",
    grades: [80, 82, 85],
    submitAll: true,
  },
  {
    name: "BAGAS",
    nis: "123462",
    email: "bagas@siswa.edurafli.sch.id",
    gender: "Laki-laki",
    batch: "2024",
    classMajor: "XII - IPA 1",
    grades: [65, 70],
    submitAll: false,
  },
];

async function main() {
  console.log("🚀 Memulai Seeding Lengkap EduRafli (Siap Lokal & Cloud/Vercel)...");

  const adminPasswordHash = await bcrypt.hash("password123", 10);
  const studentPasswordHash = await bcrypt.hash("password", 10);

  // 1. Seed Super Admin
  await prisma.user.upsert({
    where: { email: "admin@lms.com" },
    update: {
      name: "Super Admin",
      password: adminPasswordHash,
      role: "admin",
      status: "Aktif",
      isDeleted: false,
    },
    create: {
      name: "Super Admin",
      email: "admin@lms.com",
      password: adminPasswordHash,
      role: "admin",
      status: "Aktif",
    },
  });
  console.log("✅ Akun Super Admin siap (admin@lms.com)");

  // 2. Seed Mata Pelajaran
  for (const subj of SUBJECTS) {
    await prisma.subject.upsert({
      where: { name: subj.name },
      update: {
        code: subj.code,
        category: subj.category,
        description: subj.description,
      },
      create: subj,
    });
  }
  console.log(`✅ ${SUBJECTS.length} Mata Pelajaran siap`);

  // 3. Seed Guru & Akun Login Guru
  const teacherRecords = {};
  for (const t of TEACHERS) {
    const teacherHash = await bcrypt.hash(t.password, 10);
    let user = await prisma.user.findFirst({
      where: { OR: [{ email: t.email }, { nip: t.nip }] },
    });

    if (!user) {
      user = await prisma.user.create({
        data: {
          name: t.name,
          email: t.email,
          password: teacherHash,
          nip: t.nip,
          role: "teacher",
          status: t.status,
          gender: t.gender,
          classMajor: t.homeroomClass,
        },
      });
    } else {
      user = await prisma.user.update({
        where: { id: user.id },
        data: {
          name: t.name,
          password: teacherHash,
          nip: t.nip,
          role: user.role === "admin" ? "admin" : "teacher",
          status: t.status,
          classMajor: t.homeroomClass || user.classMajor,
          isDeleted: false,
        },
      });
    }

    const existingTeacher = await prisma.teacher.findFirst({
      where: { OR: [{ nip: t.nip }, { email: t.email }] },
    });

    const payload = {
      nip: t.nip,
      name: t.name,
      email: t.email,
      phone: t.phone,
      gender: t.gender,
      subjects: JSON.stringify(t.subjects),
      assignedClasses: JSON.stringify(t.assignedClasses),
      homeroomClass: t.homeroomClass,
      status: t.status,
      userId: user.id,
      isDeleted: false,
    };

    const savedTeacher = existingTeacher
      ? await prisma.teacher.update({ where: { id: existingTeacher.id }, data: payload })
      : await prisma.teacher.create({ data: payload });

    teacherRecords[t.nip] = savedTeacher;
  }
  console.log(`✅ ${TEACHERS.length} Akun & Profil Guru siap`);

  // 4. Seed Siswa Demo (Password bcrypt: "password")
  const studentUsers = [];
  for (const s of DEMO_STUDENTS) {
    let student = await prisma.user.findFirst({
      where: { OR: [{ nis: s.nis }, { email: s.email }] },
    });

    if (!student) {
      student = await prisma.user.create({
        data: {
          name: s.name,
          nis: s.nis,
          email: s.email,
          password: studentPasswordHash,
          role: "student",
          gender: s.gender,
          batch: s.batch,
          classMajor: s.classMajor,
          status: "Aktif",
        },
      });
    } else {
      student = await prisma.user.update({
        where: { id: student.id },
        data: {
          name: s.name,
          nis: s.nis,
          password: studentPasswordHash,
          role: "student",
          gender: s.gender,
          batch: s.batch,
          classMajor: s.classMajor,
          status: "Aktif",
          isDeleted: false,
        },
      });
    }
    studentUsers.push({ ...s, dbUser: student });
  }
  console.log(`✅ ${studentUsers.length} Akun Siswa Demo siap`);

  // 5. Seed Pengaturan Bobot Nilai
  await prisma.gradeSetting.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      attendance_weight: 20,
      assignment_weight: 80,
      min_passing_grade: 75,
      min_attendance_pct: 75,
    },
  });
  console.log("✅ Pengaturan Bobot Nilai (GradeSetting) siap");

  // 6. Seed Tugas (Assignments) & Materi Pembelajaran (LearningMaterials)
  const revinka = teacherRecords["19830415 200902 2 005"];
  const bambang = teacherRecords["19790614 200501 1 003"];
  const siti = teacherRecords["19851120 201001 2 008"];

  const futureDate = (daysAhead) => new Date(Date.now() + daysAhead * 86400000);

  const demoAssignments = [
    {
      title: "Proyek Aplikasi Full-Stack Next.js & Prisma",
      description: "Bangun modul CRUD autentikasi dan dashboard terintegrasi menggunakan Next.js App Router serta Prisma ORM.",
      subject: "PEMOGRAMAN WEB II",
      targetClass: "XII - IPA 1",
      deadline: futureDate(14),
      submissionType: "LINK",
      allowLate: true,
      teacher_id: revinka?.id || null,
      teacher_name: revinka?.name || "Dr. Revinka Ayu S.Kom., M.Kom",
      material: {
        title: "Video Tutorial: State Management & Real-time Database",
        meeting_number: "Pertemuan 1 • Bab 1",
        material_type: "VIDEO_YOUTUBE",
        youtube_url: "https://www.youtube.com/watch?v=wm5gMKuwSYk",
      },
    },
    {
      title: "Latihan Kalkulus Integral & Aplikasi Sains",
      description: "Selesaikan soal latihan kalkulus diferensial dan integral tentu beserta langkah penyelesaiannya.",
      subject: "MATEMATIKA",
      targetClass: "X - IPA 1",
      deadline: futureDate(10),
      submissionType: "LINK",
      allowLate: true,
      teacher_id: bambang?.id || null,
      teacher_name: bambang?.name || "Bambang Suryono, M.Pd",
      material: {
        title: "Modul Ringkas: Kalkulus Integral & Penerapan Nyata",
        meeting_number: "Pertemuan 2 • Bab 2",
        material_type: "VIDEO_YOUTUBE",
        youtube_url: "https://www.youtube.com/watch?v=rfG8ce4nNh0",
      },
    },
    {
      title: "Analisis Studi Kasus Interaksi Sosial Digital",
      description: "Susun laporan analisis mengenai perubahan pola interaksi sosial remaja di era platform digital.",
      subject: "IPS",
      targetClass: "XI - IPS 2",
      deadline: futureDate(12),
      submissionType: "LINK",
      allowLate: true,
      teacher_id: siti?.id || null,
      teacher_name: siti?.name || "Siti Nurhaliza, S.Sos., M.Si",
      material: {
        title: "Pengantar Teori Sosiologi Modern & Interaksi Sosial",
        meeting_number: "Pertemuan 1 • Bab 1",
        material_type: "LINK",
        file_url: "https://scholar.google.com",
      },
    },
  ];

  const createdAssignments = [];
  for (const item of demoAssignments) {
    let assign = await prisma.assignment.findFirst({
      where: { title: item.title, targetClass: item.targetClass, isDeleted: false },
    });

    if (!assign) {
      assign = await prisma.assignment.create({
        data: {
          title: item.title,
          description: item.description,
          subject: item.subject,
          targetClass: item.targetClass,
          deadline: item.deadline,
          submissionType: item.submissionType,
          allowLate: item.allowLate,
          teacher_id: item.teacher_id,
          teacher_name: item.teacher_name,
        },
      });
    }
    createdAssignments.push(assign);

    const existingMat = await prisma.learningMaterial.findFirst({
      where: { title: item.material.title, target_class: item.targetClass },
    });

    if (!existingMat) {
      await prisma.learningMaterial.create({
        data: {
          title: item.material.title,
          subject_name: item.subject,
          target_class: item.targetClass,
          meeting_number: item.material.meeting_number,
          description: item.description,
          material_type: item.material.material_type,
          file_url: item.material.file_url || null,
          youtube_url: item.material.youtube_url || null,
          teacher_id: item.teacher_id,
          teacher_name: item.teacher_name,
          related_assignment_id: assign.id,
        },
      });
    }
  }
  console.log(`✅ ${createdAssignments.length} Tugas & Materi Pembelajaran siap`);

  // 7. Seed Submissions & Nilai Siswa
  for (const s of studentUsers) {
    const targets = s.submitAll ? createdAssignments : createdAssignments.slice(0, 2);
    for (let i = 0; i < targets.length; i++) {
      const assign = targets[i];
      const grade = s.grades[i % s.grades.length];
      const existingSub = await prisma.submission.findFirst({
        where: { assignment_id: assign.id, student_id: s.dbUser.id },
      });

      if (!existingSub) {
        await prisma.submission.create({
          data: {
            assignment_id: assign.id,
            student_id: s.dbUser.id,
            grade,
            notes: "Pengumpulan tugas tepat waktu.",
            submitted_at: new Date(Date.now() - (i + 1) * 86400000),
          },
        });
      }
    }
  }
  console.log("✅ Data Pengumpulan Tugas & Nilai Siswa siap");

  // 8. Seed Presensi / Kehadiran 10 Hari Sekolah Terakhir
  const dates = [];
  const curr = new Date();
  curr.setHours(0, 0, 0, 0);
  let daysBack = 1;
  while (dates.length < 10) {
    const d = new Date(curr);
    d.setDate(d.getDate() - daysBack);
    if (d.getDay() !== 0 && d.getDay() !== 6) dates.push(d);
    daysBack++;
  }

  for (const s of studentUsers) {
    for (let i = 0; i < dates.length; i++) {
      let status = "HADIR";
      let notes = null;
      if (i === 2 && s.name === "FAJAR") {
        status = "IZIN";
        notes = "Izin keperluan keluarga";
      } else if (i === 1 && s.name === "TITO") {
        status = "ALFA";
        notes = "Tanpa keterangan";
      } else if (i === 3 && s.name === "BAGAS") {
        status = "SAKIT";
        notes = "Istirahat sakit";
      }

      await prisma.studentAttendance.upsert({
        where: {
          student_id_attendance_date: {
            student_id: s.dbUser.id,
            attendance_date: dates[i],
          },
        },
        update: { status, notes, class_name: s.classMajor },
        create: {
          student_id: s.dbUser.id,
          class_name: s.classMajor,
          attendance_date: dates[i],
          status,
          notes,
        },
      });
    }
  }
  console.log("✅ Data Kehadiran 10 Hari Terakhir siap");
  console.log("🎉 Seeding EduRafli selesai dengan sukses!");
}

main()
  .catch((e) => {
    console.error("❌ Gagal menjalankan seed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
