export interface GradeSettings {
  id: string;
  attendance_weight: number;
  assignment_weight: number;
  min_passing_grade: number;
  min_attendance_pct: number;
  updated_at?: string;
}

export interface StudentAttendanceBreakdown {
  totalMeetings: number;
  hadirCount: number;
  izinCount: number;
  sakitCount: number;
  alfaCount: number;
  score: number;
  points: number;
}

export interface AssignmentItemBreakdown {
  assignmentId: string;
  title: string;
  subject: string | null;
  teacherName?: string | null;
  deadline: string;
  grade: number | null;
  submittedAt: string | null;
  fileUrl?: string | null;
}

export interface StudentAssignmentBreakdown {
  completedCount: number;
  totalCount: number;
  average: number;
  points: number;
  breakdown: AssignmentItemBreakdown[];
}

export interface ArchiveReportRecord {
  id: string;
  student_id: string;
  class_name: string;
  academic_year: string;
  semester: string;
  homeroom_name: string;
  homeroom_nip?: string | null;
  attendance_summary: StudentAttendanceBreakdown;
  assignments_detail: AssignmentItemBreakdown[];
  final_grade: number;
  grade_letter: string;
  grade_description?: string | null;
  warning_status: string;
  warning_reasons?: string[] | null;
  archived_at: string;
}

export interface StudentGradeRecord {
  id: string;
  nis: string;
  name: string;
  email: string;
  gender: string;
  batch: string;
  classMajor: string;
  status: string;
  attendance: StudentAttendanceBreakdown;
  assignments: StudentAssignmentBreakdown;
  finalGrade: number;
  gradeLetter: string;
  gradeDescription: string;
  isWarning: boolean;
  warningStatus: string;
  warningReasons: string[];
  archives?: ArchiveReportRecord[];
}

export interface GlobalGradeSummary {
  totalStudents: number;
  overallAverageGrade: number;
  overallAverageAttendance: number;
  passedStudentsCount: number;
  warningStudentsCount: number;
}

export interface ClassGradeSummary {
  className: string;
  major: string;
  studentCount: number;
  averageGrade: number;
  averageAttendance: number;
  passedCount: number;
  warningCount: number;
}
