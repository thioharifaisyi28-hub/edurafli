export interface LearningMaterialItem {
  id: string;
  title: string;
  subject_name: string;
  target_class: string;
  meeting_number: string;
  description: string;
  material_type: "PDF" | "PPT" | "VIDEO_YOUTUBE" | "LINK" | string;
  file_url: string | null;
  youtube_url: string | null;
  related_assignment_id: string | null;
  created_at: string;
  updated_at: string;
  assignment?: {
    id: string;
    title: string;
    deadline?: string | Date;
    subject?: string | null;
    targetClass?: string | null;
  } | null;
  stats?: {
    totalStudents: number;
    readStudentsCount: number;
    progressPercentage: number;
  };
}

export interface StudentProgressItem {
  id: string;
  name: string;
  nis: string;
  gender: string;
  classMajor: string;
  status: "SUDAH_DIBACA" | "SUDAH_DIUNDUH" | "BELUM_DIAKSES" | string;
  accessed_at: string | null;
  assignmentSubmitted: boolean;
  assignmentGrade: number | null;
}


