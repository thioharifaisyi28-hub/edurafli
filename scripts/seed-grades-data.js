const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Grade Settings and Submissions...");

  // 1. Seed Grade Settings
  const setting = await prisma.gradeSetting.upsert({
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
  console.log("GradeSetting ready:", setting);

  // 2. Fetch all assignments
  const assignments = await prisma.assignment.findMany({
    where: { isDeleted: false },
    orderBy: { created_at: "asc" },
  });
  console.log(`Found ${assignments.length} assignments.`);

  // 3. Fetch all students
  const students = await prisma.user.findMany({
    where: { role: "student", isDeleted: false },
  });
  console.log(`Found ${students.length} students.`);

  // Pre-mapped realistic grade profiles per student
  const studentProfiles = {
    ADIT: { grades: [92, 95, 88], submitAll: true },
    AGEL: { grades: [85, 88, 90], submitAll: true },
    FIAN: { grades: [80, 82, 85], submitAll: true },
    BAGAS: { grades: [65, 70], submitAll: false }, // Lower grades & missing 1 assignment -> Early Warning test
    TITO: { grades: [85, 90, 88], submitAll: true },
    FAJAR: { grades: [84, 86, 82], submitAll: true },
    jonson: { grades: [78, 80, 82], submitAll: true },
  };

  for (const student of students) {
    const profile = studentProfiles[student.name] || { grades: [80, 85], submitAll: true };

    // Find assignments relevant to student's class or general
    const relevantAssignments = assignments.filter((a) => {
      if (!a.targetClass) return true;
      if (student.classMajor && a.targetClass.toLowerCase().includes(student.classMajor.toLowerCase().replace(/\s+/g, ""))) {
        return true;
      }
      return true; // Use assignments available in LMS
    });

    const targetList = profile.submitAll
      ? relevantAssignments.slice(0, 3)
      : relevantAssignments.slice(0, 2); // Bagas only completed 2

    for (let i = 0; i < targetList.length; i++) {
      const assign = targetList[i];
      const assignedScore = profile.grades[i % profile.grades.length];

      // Upsert submission
      const existingSub = await prisma.submission.findFirst({
        where: {
          assignment_id: assign.id,
          student_id: student.id,
        },
      });

      if (existingSub) {
        await prisma.submission.update({
          where: { id: existingSub.id },
          data: {
            grade: assignedScore,
            file_url: existingSub.file_url || "/uploads/sample_tugas.pdf",
          },
        });
      } else {
        await prisma.submission.create({
          data: {
            assignment_id: assign.id,
            student_id: student.id,
            grade: assignedScore,
            file_url: "/uploads/sample_tugas.pdf",
            submitted_at: new Date(Date.now() - (i + 1) * 86400000),
          },
        });
      }
    }
    console.log(`Seeded submissions for student ${student.name} (${student.classMajor})`);
  }

  console.log("Seeding completed successfully!");
}

main()
  .catch((e) => {
    console.error("Seeding error:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
