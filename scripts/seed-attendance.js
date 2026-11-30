const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function seedAttendance() {
  const students = await prisma.user.findMany({
    where: { role: 'student', isDeleted: false },
    select: { id: true, name: true, classMajor: true }
  });

  console.log(`Found ${students.length} students to seed attendance for.`);

  // Generate 10 school dates (weekdays) prior to today
  const dates = [];
  const curr = new Date();
  curr.setHours(0, 0, 0, 0);

  let daysBack = 1;
  while (dates.length < 10) {
    const d = new Date(curr);
    d.setDate(d.getDate() - daysBack);
    // 0 = Sunday, 6 = Saturday
    if (d.getDay() !== 0 && d.getDay() !== 6) {
      dates.push(d);
    }
    daysBack++;
  }

  for (const student of students) {
    for (let i = 0; i < dates.length; i++) {
      const date = dates[i];
      let status = 'HADIR';
      let notes = null;

      // Realistic variation
      if (i === 2 && student.name.toUpperCase().includes('FAJAR')) {
        status = 'IZIN';
        notes = 'Izin keperluan keluarga';
      } else if (i === 4 && student.name.toUpperCase().includes('FIAN')) {
        status = 'SAKIT';
        notes = 'Demam dan flu';
      } else if (i === 1 && student.name.toUpperCase().includes('TITO')) {
        status = 'ALFA';
        notes = 'Tanpa keterangan';
      } else if (i === 3 && student.name.toUpperCase().includes('BAGAS')) {
        status = 'IZIN';
        notes = 'Mengikuti lomba olimpiade';
      } else if (i === 6 && student.name.toUpperCase().includes('BAGAS')) {
        status = 'SAKIT';
        notes = 'Sakit radang tenggorokan';
      } else if (i === 5 && student.name.toUpperCase().includes('JONSON')) {
        status = 'SAKIT';
        notes = 'Izin sakit dokter';
      }

      await prisma.studentAttendance.upsert({
        where: {
          student_id_attendance_date: {
            student_id: student.id,
            attendance_date: date
          }
        },
        update: {
          status,
          notes
        },
        create: {
          student_id: student.id,
          attendance_date: date,
          status,
          notes
        }
      });
    }
  }

  console.log(`Seeded attendance records for ${students.length} students across ${dates.length} days successfully.`);
}

seedAttendance()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
