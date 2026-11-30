export interface UnifiedLearningItem {
  id: string; // assignment id
  materialId?: string | null;
  title: string;
  subject: string;
  targetClass: string;
  meetingNumber: string;
  materialType: "PDF" | "PPT" | "VIDEO_YOUTUBE" | "LINK" | string;
  fileUrl: string | null;
  youtubeUrl: string | null;
  description: string;
  deadline: string; // ISO
  createdAt: string; // ISO
  teacherId?: string | null;
  teacherName?: string | null;

  // Stats
  readingStats: {
    totalStudents: number;
    readStudentsCount: number;
    progressPercentage: number;
  };
  submissionStats: {
    totalStudents: number;
    submittedCount: number;
    gradedCount: number;
  };
  discussionRepliesCount: number;
  discussionReplies?: any[];

  // Embedded details for the workspace modal
  submissions: Array<{
    id: string;
    studentId: string;
    studentName: string;
    studentNis: string;
    submittedAt: string;
    fileUrl: string | null;
    grade: number | null;
  }>;
  studentReadings: Array<{
    studentId: string;
    studentName: string;
    studentNis: string;
    status: "SUDAH_DIBACA" | "SUDAH_DIUNDUH" | "BELUM_DIAKSES" | string;
    accessedAt: string | null;
  }>;
}
