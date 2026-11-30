export interface Teacher {
  id: string;
  userId?: string | null;
  nip: string;
  name: string;
  email: string;
  phone?: string;
  gender?: string;
  subjects: string[];
  assignedClasses: string[];
  homeroomClass?: string | null;
  status: string; // 'Aktif' | 'Non-Aktif'
  created_at: string | Date;
  updated_at?: string | Date;
  user?: {
    id: string;
    email: string;
    role: string;
    status: string;
    nis?: string | null;
    nip?: string | null;
  } | null;
}

export interface SubjectItem {
  id: string;
  name: string;
  code?: string | null;
  category?: string | null;
  description?: string | null;
}

export interface SubjectTeacherInfo {
  id: string;
  name: string;
  nip: string;
  email: string;
  assignedClasses: string[];
  homeroomClass?: string | null;
  status: string;
}

export interface SubjectSummary {
  id: string;
  name: string;
  code: string;
  category: string;
  description: string;
  totalTeachers: number;
  totalClasses: number;
  teachers: SubjectTeacherInfo[];
  classes: string[];
}
