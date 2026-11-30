const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

const INITIAL_SUBJECTS = [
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

const INITIAL_TEACHERS = [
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

async function main() {
  console.log("🚀 Memulai seeding data Mata Pelajaran dan Guru...");

  // 1. Seed Subjects
  for (const subj of INITIAL_SUBJECTS) {
    const existing = await prisma.subject.findUnique({
      where: { name: subj.name },
    });
    if (!existing) {
      await prisma.subject.create({
        data: subj,
      });
      console.log(`✅ Mata Pelajaran ditambahkan: ${subj.name}`);
    } else {
      await prisma.subject.update({
        where: { name: subj.name },
        data: {
          category: subj.category,
          code: subj.code,
          description: subj.description,
        },
      });
      console.log(`ℹ️ Mata Pelajaran diperbarui: ${subj.name}`);
    }
  }

  // 2. Seed Teachers & User Login Accounts
  for (const teacherData of INITIAL_TEACHERS) {
    const hashedPassword = await bcrypt.hash(teacherData.password, 10);

    // Cek User akun login berdasarkan NIP atau Email
    let user = await prisma.user.findFirst({
      where: {
        OR: [
          { email: teacherData.email },
          { nip: teacherData.nip },
        ],
      },
    });

    if (!user) {
      user = await prisma.user.create({
        data: {
          name: teacherData.name,
          email: teacherData.email,
          password: hashedPassword,
          nip: teacherData.nip,
          role: "teacher",
          status: teacherData.status,
          gender: teacherData.gender,
          classMajor: teacherData.homeroomClass,
        },
      });
      console.log(`✅ User Akun Login Guru dibuat: ${teacherData.name} (${teacherData.email})`);
    } else {
      // Pastikan role dan nip terisi
      user = await prisma.user.update({
        where: { id: user.id },
        data: {
          nip: teacherData.nip,
          name: teacherData.name,
          role: user.role === "admin" ? "admin" : "teacher",
          status: teacherData.status,
          classMajor: teacherData.homeroomClass || user.classMajor,
        },
      });
      console.log(`ℹ️ User Akun Guru disinkronkan: ${teacherData.name}`);
    }

    // Cek Profil Guru
    const existingTeacher = await prisma.teacher.findFirst({
      where: {
        OR: [
          { nip: teacherData.nip },
          { email: teacherData.email },
        ],
      },
    });

    const subjectsJson = JSON.stringify(teacherData.subjects);
    const assignedClassesJson = JSON.stringify(teacherData.assignedClasses);

    if (!existingTeacher) {
      await prisma.teacher.create({
        data: {
          nip: teacherData.nip,
          name: teacherData.name,
          email: teacherData.email,
          phone: teacherData.phone,
          gender: teacherData.gender,
          subjects: subjectsJson,
          assignedClasses: assignedClassesJson,
          homeroomClass: teacherData.homeroomClass,
          status: teacherData.status,
          userId: user.id,
        },
      });
      console.log(`✅ Profil Guru berhasil ditambahkan: ${teacherData.name}`);
    } else {
      await prisma.teacher.update({
        where: { id: existingTeacher.id },
        data: {
          name: teacherData.name,
          email: teacherData.email,
          phone: teacherData.phone,
          gender: teacherData.gender,
          subjects: subjectsJson,
          assignedClasses: assignedClassesJson,
          homeroomClass: teacherData.homeroomClass,
          status: teacherData.status,
          userId: user.id,
          isDeleted: false,
        },
      });
      console.log(`ℹ️ Profil Guru berhasil diperbarui: ${teacherData.name}`);
    }
  }

  console.log("🎉 Seeding Data Guru & Mata Pelajaran selesai!");
}

main()
  .catch((e) => {
    console.error("❌ Error seeding teachers data:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
