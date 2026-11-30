import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getGradebookData } from "@/app/(admin)/admin/report/grade-calculator";
import { GradesClient } from "./grades-client";

export const dynamic = "force-dynamic";

export default async function GradesPage() {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    redirect("/login");
  }

  const studentId = session.user.id;

  // Dapatkan kalkulasi Smart Gradebook dari engine yang sama persis dengan Laporan Guru
  const gradebook = await getGradebookData("", "");
  const studentRecord = gradebook.students.find((s) => s.id === studentId);

  const studentName = studentRecord?.name || session.user.name || "Siswa";
  const studentNis = studentRecord?.nis || session.user.nis || "-";
  const studentClass = studentRecord?.classMajor || session.user.classMajor || "Kelas Siswa";
  const attendancePct = studentRecord ? studentRecord.attendance.score : 100;
  const avgTaskGrade = studentRecord ? studentRecord.assignments.average : 0;
  const finalGrade = studentRecord ? studentRecord.finalGrade : 0;
  const predicate = studentRecord ? studentRecord.gradeLetter : "D";
  const isPassing = studentRecord ? !studentRecord.isWarning : true;

  // Items rincian tugas untuk tabel transkrip nilai
  const gradeItems = (studentRecord?.assignments.breakdown || []).map((b) => ({
    id: b.assignmentId,
    assignmentTitle: b.title,
    subject: b.subject || "UMUM",
    submittedAt: b.submittedAt,
    fileUrl: b.fileUrl || null,
    grade: b.grade,
  }));

  return (
    <GradesClient
      studentName={studentName}
      studentNis={studentNis}
      studentClass={studentClass}
      attendancePct={attendancePct}
      avgTaskGrade={avgTaskGrade}
      finalGrade={finalGrade}
      predicate={predicate}
      isPassing={isPassing}
      gradeItems={gradeItems}
      attendanceWeight={gradebook.settings.attendance_weight}
      assignmentWeight={gradebook.settings.assignment_weight}
      archives={studentRecord?.archives || []}
    />
  );
}
