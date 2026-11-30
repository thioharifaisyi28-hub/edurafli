import { prisma } from "@/lib/prisma";
import { GradeSettings, StudentGradeRecord, GlobalGradeSummary, ClassGradeSummary } from "./types";
import { TeacherProfile, isClassInList, isAssignmentForTeacher, isClassMatch } from "@/lib/teacher-helper";

export async function getGradebookData(
  classNameParam: string = "",
  searchParam: string = "",
  teacherProfile?: TeacherProfile | null
) {
  const isTeacher = Boolean(teacherProfile && teacherProfile.assignedClasses.length > 0);

  // 1. Fetch Grade Settings
  let settings = await prisma.gradeSetting.findUnique({
    where: { id: "default" },
  });

  if (!settings) {
    settings = await prisma.gradeSetting.create({
      data: {
        id: "default",
        attendance_weight: 20,
        assignment_weight: 80,
        min_passing_grade: 75,
        min_attendance_pct: 75,
      },
    });
  }

  const {
    attendance_weight,
    assignment_weight,
    min_passing_grade,
    min_attendance_pct,
  } = settings;

  // 2. Fetch all active assignments
  const rawAllAssignments = await prisma.assignment.findMany({
    where: { isDeleted: false },
    orderBy: { created_at: "asc" },
  });

  const allAssignments = isTeacher && teacherProfile
    ? rawAllAssignments.filter((a) => isAssignmentForTeacher(a, teacherProfile))
    : rawAllAssignments;

  // 3. Fetch students with attendances and submissions
  const studentQuery: any = {
    role: "student",
    isDeleted: false,
  };

  if (classNameParam && classNameParam !== "Semua") {
    studentQuery.classMajor = { contains: classNameParam };
  }

  if (searchParam) {
    studentQuery.OR = [
      { name: { contains: searchParam } },
      { nis: { contains: searchParam } },
    ];
  }

  const rawStudents = await prisma.user.findMany({
    where: studentQuery,
    include: {
      attendances: {
        orderBy: { attendance_date: "asc" },
      },
      submissions: {
        include: {
          assignment: true,
        },
      },
      reportArchives: {
        orderBy: { archived_at: "desc" },
      },
    },
    orderBy: [
      { classMajor: "asc" },
      { name: "asc" },
    ],
  });

  const students = isTeacher && teacherProfile
    ? rawStudents.filter((s) => isClassInList(s.classMajor, teacherProfile.assignedClasses))
    : rawStudents;

  const rawStudentsForSummary = await prisma.user.findMany({
    where: { role: "student", isDeleted: false },
    include: {
      attendances: true,
      submissions: true,
      reportArchives: true,
    },
  });

  const allStudentsForSummary = isTeacher && teacherProfile
    ? rawStudentsForSummary.filter((s) => isClassInList(s.classMajor, teacherProfile.assignedClasses))
    : rawStudentsForSummary;

  const calculateStudentGrades = (student: typeof students[0]): StudentGradeRecord => {
    // a. Kehadiran (Filter kehadiran yang sesuai dengan kelas siswa saat ini agar tidak tercampur kelas lama)
    const allAttendances = student.attendances || [];
    const attendances = allAttendances.filter((att) => {
      if (!att.class_name) return true;
      return isClassMatch(att.class_name, student.classMajor);
    });

    const totalMeetings = attendances.length;
    let hadirCount = 0;
    let izinCount = 0;
    let sakitCount = 0;
    let alfaCount = 0;

    attendances.forEach((att) => {
      const s = att.status?.toUpperCase();
      if (s === "HADIR") hadirCount++;
      else if (s === "IZIN") izinCount++;
      else if (s === "SAKIT") sakitCount++;
      else if (s === "ALFA") alfaCount++;
    });

    const attendanceScore = totalMeetings > 0
      ? Math.round((hadirCount / totalMeetings) * 100)
      : 100;

    const attendancePoints = Math.round(
      (attendanceScore * (attendance_weight / 100)) * 10
    ) / 10;

    // b. Tugas
    const relevantAssignments = allAssignments.filter((a) => {
      if (!a.targetClass || a.targetClass === "Semua Kelas" || a.targetClass === "ALL" || a.targetClass === "Semua") return true;
      const normTarget = a.targetClass.toLowerCase().replace(/[\s-_]/g, "");
      const normClass = (student.classMajor || "").toLowerCase().replace(/[\s-_]/g, "");
      return normTarget.includes(normClass) || normClass.includes(normTarget);
    });

    const targetAssignments = relevantAssignments;
    const targetAssignmentCount = targetAssignments.length;

    let gradedSubmissionsCount = 0;
    let totalSubmissionGrade = 0;
    const assignmentBreakdown: Array<{
      assignmentId: string;
      title: string;
      subject: string | null;
      teacherName?: string | null;
      deadline: string;
      grade: number | null;
      submittedAt: string | null;
      fileUrl: string | null;
    }> = [];

    targetAssignments.forEach((assign) => {
      const sub = student.submissions.find((s) => s.assignment_id === assign.id);
      const grade = sub?.grade !== undefined && sub?.grade !== null ? sub.grade : null;
      if (grade !== null) {
        gradedSubmissionsCount++;
        totalSubmissionGrade += grade;
      }

      assignmentBreakdown.push({
        assignmentId: assign.id,
        title: assign.title,
        subject: assign.subject,
        teacherName: assign.teacher_name || null,
        deadline: assign.deadline ? assign.deadline.toISOString() : "",
        grade,
        submittedAt: sub ? sub.submitted_at.toISOString() : null,
        fileUrl: sub ? sub.file_url : null,
      });
    });

    const assignmentAvg = gradedSubmissionsCount > 0
      ? Math.round((totalSubmissionGrade / gradedSubmissionsCount) * 10) / 10
      : 0;

    const assignmentPoints = Math.round(
      (assignmentAvg * (assignment_weight / 100)) * 10
    ) / 10;

    // c. Nilai Akhir
    const finalGrade = Math.round(
      (attendancePoints + assignmentPoints) * 10
    ) / 10;

    // d. Predikat
    let gradeLetter = "D";
    let gradeDescription = "Kurang";
    if (finalGrade >= 85) {
      gradeLetter = "A";
      gradeDescription = "Sangat Baik";
    } else if (finalGrade >= 75) {
      gradeLetter = "B";
      gradeDescription = "Baik";
    } else if (finalGrade >= 60) {
      gradeLetter = "C";
      gradeDescription = "Cukup";
    }

    // e. Early Warning
    const warningReasons: string[] = [];
    if (attendanceScore < min_attendance_pct) {
      warningReasons.push(`Kehadiran ${attendanceScore}% (< batas minimal ${min_attendance_pct}%)`);
    }
    if (gradedSubmissionsCount < targetAssignmentCount) {
      warningReasons.push(`Tugas belum lengkap (${gradedSubmissionsCount}/${targetAssignmentCount} selesai)`);
    }
    if (finalGrade < min_passing_grade) {
      warningReasons.push(`Nilai Akhir ${finalGrade} di bawah KKM (< ${min_passing_grade})`);
    }

    const isWarning = warningReasons.length > 0;
    const warningStatus = isWarning ? "RAWAN TIDAK LULUS" : "AMAN / LULUS";

    return {
      id: student.id,
      nis: student.nis || "-",
      name: student.name,
      email: student.email,
      gender: student.gender || "Laki-laki",
      batch: student.batch || "Angkatan 2026",
      classMajor: student.classMajor || "Umum",
      status: student.status || "Aktif",
      attendance: {
        totalMeetings,
        hadirCount,
        izinCount,
        sakitCount,
        alfaCount,
        score: attendanceScore,
        points: attendancePoints,
      },
      assignments: {
        completedCount: gradedSubmissionsCount,
        totalCount: targetAssignmentCount,
        average: assignmentAvg,
        points: assignmentPoints,
        breakdown: assignmentBreakdown,
      },
      finalGrade,
      gradeLetter,
      gradeDescription,
      isWarning,
      warningStatus,
      warningReasons,
      archives: ((student as any).reportArchives || []).map((arc: any) => ({
        id: arc.id,
        student_id: arc.student_id,
        class_name: arc.class_name,
        academic_year: arc.academic_year,
        semester: arc.semester,
        homeroom_name: arc.homeroom_name,
        homeroom_nip: arc.homeroom_nip,
        attendance_summary: arc.attendance_summary,
        assignments_detail: arc.assignments_detail,
        final_grade: arc.final_grade,
        grade_letter: arc.grade_letter,
        grade_description: arc.grade_description,
        warning_status: arc.warning_status,
        warning_reasons: arc.warning_reasons,
        archived_at: typeof arc.archived_at === "string" ? arc.archived_at : arc.archived_at?.toISOString?.() || new Date().toISOString(),
      })),
    };
  };

  const calculatedStudents = students.map(calculateStudentGrades);

  // Global Statistics
  const totalStudents = calculatedStudents.length;
  let sumFinalGrade = 0;
  let sumAttendance = 0;
  let passedCount = 0;
  let warningCount = 0;

  calculatedStudents.forEach((cs) => {
    sumFinalGrade += cs.finalGrade;
    sumAttendance += cs.attendance.score;
    if (cs.isWarning) warningCount++;
    else passedCount++;
  });

  const overallAverageGrade = totalStudents > 0
    ? Math.round((sumFinalGrade / totalStudents) * 10) / 10
    : 0;

  const overallAverageAttendance = totalStudents > 0
    ? Math.round(sumAttendance / totalStudents)
    : 0;

  // Classes Summary
  const predefinedClasses = isTeacher && teacherProfile
    ? teacherProfile.assignedClasses
    : [
        "X - IPA 1", "X - IPA 2", "X - IPA 3",
        "X - IPS 1", "X - IPS 2", "X - IPS 3",
        "XI - IPA 1", "XI - IPA 2", "XI - IPA 3",
        "XI - IPS 1", "XI - IPS 2", "XI - IPS 3",
        "XII - IPA 1", "XII - IPA 2", "XII - IPA 3",
        "XII - IPS 1", "XII - IPS 2", "XII - IPS 3",
      ];

  const classesMap = new Map<string, typeof allStudentsForSummary>();
  predefinedClasses.forEach((cls) => classesMap.set(cls, []));

  allStudentsForSummary.forEach((st) => {
    const cls = st.classMajor || "Umum";
    const matchedClass = predefinedClasses.find((c) => isClassMatch(c, cls));
    if (matchedClass) {
      classesMap.get(matchedClass)!.push(st);
    } else if (!isTeacher) {
      if (!classesMap.has(cls)) classesMap.set(cls, []);
      classesMap.get(cls)!.push(st);
    }
  });

  const classesSummary: ClassGradeSummary[] = Array.from(classesMap.entries()).map(
    ([className, classStudents]) => {
      const count = classStudents.length;
      const major = className.includes("IPA") ? "IPA" : className.includes("IPS") ? "IPS" : "Umum";

      if (count === 0) {
        return {
          className,
          major,
          studentCount: 0,
          averageGrade: 0,
          averageAttendance: 100,
          passedCount: 0,
          warningCount: 0,
        };
      }

      let classSumGrade = 0;
      let classSumAtt = 0;
      let classWarning = 0;
      let classPassed = 0;

      classStudents.forEach((st) => {
        const metrics = calculateStudentGrades(st as any);
        classSumGrade += metrics.finalGrade;
        classSumAtt += metrics.attendance.score;
        if (metrics.isWarning) classWarning++;
        else classPassed++;
      });

      return {
        className,
        major,
        studentCount: count,
        averageGrade: Math.round((classSumGrade / count) * 10) / 10,
        averageAttendance: Math.round(classSumAtt / count),
        passedCount: classPassed,
        warningCount: classWarning,
      };
    }
  );

  return {
    settings: {
      ...settings,
      updated_at: settings.updated_at.toISOString(),
    },
    students: calculatedStudents,
    summary: {
      totalStudents,
      overallAverageGrade,
      overallAverageAttendance,
      passedStudentsCount: passedCount,
      warningStudentsCount: warningCount,
    },
    classesSummary,
  };
}
