const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function check() {
  const assignments = await prisma.assignment.findMany({
    where: { isDeleted: false },
    select: {
      id: true,
      title: true,
      subject: true,
      targetClass: true,
      teacher_name: true,
      learningMaterials: {
        select: {
          id: true,
          title: true,
          subject_name: true,
          target_class: true,
          teacher_name: true,
        }
      }
    }
  });
  console.log("Assignments in DB:", JSON.stringify(assignments, null, 2));

  const teachers = await prisma.teacher.findMany({
    where: { isDeleted: false },
    select: {
      id: true,
      name: true,
      subjects: true,
      assignedClasses: true,
    }
  });
  console.log("Teachers in DB:", JSON.stringify(teachers, null, 2));
}

check().catch(console.error).finally(() => prisma.$disconnect());
