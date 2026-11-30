const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Learning Materials & Student Progress...");

  // 1. Fetch relevant assignments to link
  const assignments = await prisma.assignment.findMany({ where: { isDeleted: false } });
  const findAssign = (titlePart) => assignments.find((a) => a.title.toLowerCase().includes(titlePart.toLowerCase()));

  const assignWeb = findAssign("PEMOGRAMAN WEB II");
  const assignKopi = findAssign("KOPI JANJIW");
  const assignMtk = findAssign("MATEMATIKA");
  const assignIpa = findAssign("IPA");
  const assignIps = findAssign("IPS");

  // 2. Fetch students to link progress
  const students = await prisma.user.findMany({ where: { role: "student", isDeleted: false } });
  const findStudent = (name) => students.find((s) => s.name.toUpperCase() === name.toUpperCase());

  const adit = findStudent("ADIT");
  const agel = findStudent("AGEL");
  const fian = findStudent("FIAN");
  const bagas = findStudent("BAGAS");
  const tito = findStudent("TITO");

  // 3. Materials Data
  const materialsToSeed = [
    {
      title: "Arsitektur Next.js 15, Server Components & Database Prisma",
      subject_name: "PEMOGRAMAN WEB II",
      target_class: "XII - IPA 1",
      meeting_number: "Pertemuan 1 • Bab 1",
      description: "Modul pembelajaran mendalam mengenai fundamental Next.js App Router, pemisahan Client vs Server Components, dan integrasi ORM Prisma dengan database MySQL.",
      material_type: "PDF",
      file_url: "/uploads/modul_nextjs_arsitektur.pdf",
      youtube_url: null,
      related_assignment_id: assignWeb ? assignWeb.id : null,
      studentProgress: [
        { student: adit, status: "SUDAH_DIBACA" },
        { student: agel, status: "SUDAH_DIUNDUH" },
        { student: fian, status: "SUDAH_DIBACA" },
        { student: bagas, status: "BELUM_DIAKSES" },
      ],
    },
    {
      title: "Video Tutorial: State Management & Real-time Database",
      subject_name: "PEMOGRAMAN WEB II",
      target_class: "XII - IPA 1",
      meeting_number: "Pertemuan 2 • Bab 2",
      description: "Video tutorial komprehensif cara mengimplementasikan state management modern dan sinkronisasi perubahan database ke antarmuka aplikasi secara real-time.",
      material_type: "VIDEO_YOUTUBE",
      file_url: null,
      youtube_url: "https://www.youtube.com/watch?v=wm5gMKuwSYk",
      related_assignment_id: assignKopi ? assignKopi.id : null,
      studentProgress: [
        { student: adit, status: "SUDAH_DIBACA" },
        { student: agel, status: "SUDAH_DIBACA" },
        { student: fian, status: "BELUM_DIAKSES" },
        { student: bagas, status: "BELUM_DIAKSES" },
      ],
    },
    {
      title: "Slide Presentasi: Kalkulus Integral & Aplikasi Nyata",
      subject_name: "MATEMATIKA",
      target_class: "X - IPA 2",
      meeting_number: "Pertemuan 1 • Bab 3",
      description: "Slide presentasi materi kalkulus diferensial dan integral tentu, rumus cepat serta studi kasus penerapannya di dunia sains.",
      material_type: "PPT",
      file_url: "/uploads/slide_kalkulus_integral.pptx",
      youtube_url: null,
      related_assignment_id: assignMtk ? assignMtk.id : null,
      studentProgress: [],
    },
    {
      title: "Silabus & Panduan Praktikum Biologi Seluler",
      subject_name: "IPA",
      target_class: "X - IPA 3",
      meeting_number: "Pertemuan 1 • Bab 1",
      description: "Buku pedoman praktikum pengamatan struktur sel hewan dan tumbuhan di laboratorium sains.",
      material_type: "PDF",
      file_url: "/uploads/panduan_praktikum_sel.pdf",
      youtube_url: null,
      related_assignment_id: assignIpa ? assignIpa.id : null,
      studentProgress: [],
    },
    {
      title: "Pengantar Teori Sosiologi Modern & Interaksi Sosial",
      subject_name: "IPS",
      target_class: "X - IPA 1",
      meeting_number: "Pertemuan 1 • Bab 1",
      description: "Konsep dasar diferensiasi sosial, stratifikasi, dan dinamika interaksi sosial masyarakat modern di era digital.",
      material_type: "PDF",
      file_url: "/uploads/modul_sosiologi_modern.pdf",
      youtube_url: null,
      related_assignment_id: assignIps ? assignIps.id : null,
      studentProgress: [
        { student: tito, status: "SUDAH_DIBACA" },
      ],
    },
  ];

  for (const item of materialsToSeed) {
    const existing = await prisma.learningMaterial.findFirst({
      where: {
        title: item.title,
        target_class: item.target_class,
      },
    });

    let materialId = existing ? existing.id : null;

    if (existing) {
      await prisma.learningMaterial.update({
        where: { id: existing.id },
        data: {
          subject_name: item.subject_name,
          meeting_number: item.meeting_number,
          description: item.description,
          material_type: item.material_type,
          file_url: item.file_url,
          youtube_url: item.youtube_url,
          related_assignment_id: item.related_assignment_id,
        },
      });
      console.log(`Updated material: ${item.title}`);
    } else {
      const created = await prisma.learningMaterial.create({
        data: {
          title: item.title,
          subject_name: item.subject_name,
          target_class: item.target_class,
          meeting_number: item.meeting_number,
          description: item.description,
          material_type: item.material_type,
          file_url: item.file_url,
          youtube_url: item.youtube_url,
          related_assignment_id: item.related_assignment_id,
        },
      });
      materialId = created.id;
      console.log(`Created material: ${item.title}`);
    }

    // Seed progress
    for (const prog of item.studentProgress) {
      if (prog.student && materialId) {
        await prisma.materialProgress.upsert({
          where: {
            material_id_student_id: {
              material_id: materialId,
              student_id: prog.student.id,
            },
          },
          update: {
            status: prog.status,
            accessed_at: prog.status !== "BELUM_DIAKSES" ? new Date() : null,
          },
          create: {
            material_id: materialId,
            student_id: prog.student.id,
            status: prog.status,
            accessed_at: prog.status !== "BELUM_DIAKSES" ? new Date() : null,
          },
        });
        console.log(` - Progress for ${prog.student.name}: ${prog.status}`);
      }
    }
  }

  console.log("Seeding Learning Materials & Student Progress completed!");
}

main()
  .catch((e) => {
    console.error("Seeding materials error:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
