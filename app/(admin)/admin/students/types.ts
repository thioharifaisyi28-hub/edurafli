export interface AttendanceRecord {
  id: string;
  student_id: string;
  attendance_date: string | Date;
  status: string; // 'HADIR' | 'IZIN' | 'SAKIT' | 'ALFA'
  notes?: string | null;
}

export interface StudentWithAttendance {
  id: string;
  name: string;
  email: string;
  nis: string | null;
  gender: string | null;
  batch: string | null;
  classMajor: string | null;
  status: string | null;
  total_hadir: number;
  total_izin: number;
  total_sakit: number;
  total_alfa: number;
  total_records: number;
  attendance_percentage: number;
  selectedDateStatus?: string | null;
  selectedDateNotes?: string | null;
  attendances?: AttendanceRecord[];
}

export interface ClassSummary {
  className: string;
  major: string;
  totalStudents: number;
  averageAttendance: number;
  totalHadir: number;
  totalIzin: number;
  totalSakit: number;
  totalAlfa: number;
}
