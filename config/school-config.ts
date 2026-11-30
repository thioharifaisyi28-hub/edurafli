/**
 * Konfigurasi Terpusat Identitas Sekolah & Penandatangan E-Rapor / Laporan Akademik
 * EduRafli LMS
 */

export interface SignatoryInfo {
  name: string;
  nip: string;
  title: string;
}

export interface SchoolConfig {
  schoolName: string;
  city: string;
  principal: SignatoryInfo;
  defaultHomeroomTeacher: SignatoryInfo;
  homeroomTeachersByClass: Record<string, SignatoryInfo>;
}

export const SCHOOL_CONFIG: SchoolConfig = {
  schoolName: "EduRafli",
  city: "Jakarta",
  principal: {
    name: process.env.NEXT_PUBLIC_KEPALA_SEKOLAH || "Dr. Rafli Thio S., M.Pd",
    nip: process.env.NEXT_PUBLIC_KEPALA_SEKOLAH_NIP || "19750812 200003 1 002",
    title: "Kepala Sekolah",
  },
  defaultHomeroomTeacher: {
    name: process.env.NEXT_PUBLIC_WALI_KELAS || "Dr. Revinka Ayu S.Kom., M.Kom",
    nip: process.env.NEXT_PUBLIC_WALI_KELAS_NIP || "19830415 200902 2 005",
    title: "Wali Kelas",
  },
  // Pemetaan Wali Kelas per Kelas (Semua kelas default ke Dr. Revinka Ayu S.Kom., M.Kom)
  homeroomTeachersByClass: {
    "X - IPA 1": {
      name: "Dr. Revinka Ayu S.Kom., M.Kom",
      nip: "19830415 200902 2 005",
      title: "Wali Kelas X - IPA 1",
    },
    "X - IPA 2": {
      name: "Dra. Endang Sri Wahyuni, M.Pd",
      nip: "19720310 199803 2 001",
      title: "Wali Kelas X - IPA 2",
    },
    "XI - IPA 1": {
      name: "Bambang Suryono, M.Pd",
      nip: "19790614 200501 1 003",
      title: "Wali Kelas XI - IPA 1",
    },
    "XI - IPS 2": {
      name: "Siti Nurhaliza, S.Sos., M.Si",
      nip: "19851120 201001 2 008",
      title: "Wali Kelas XI - IPS 2",
    },
    "XII - IPA 1": {
      name: "Dr. Revinka Ayu S.Kom., M.Kom",
      nip: "19830415 200902 2 005",
      title: "Wali Kelas XII - IPA 1",
    },
  },
};

/**
 * Mengambil data penandatangan Wali Kelas secara dinamis berdasarkan nama kelas siswa.
 * Jika kelas tidak terdaftar atau null, otomatis menggunakan wali kelas default (Dr. Revinka Ayu S.Kom., M.Kom).
 */
export function getHomeroomTeacher(classMajor?: string | null): SignatoryInfo {
  if (!classMajor) return SCHOOL_CONFIG.defaultHomeroomTeacher;

  const normalized = classMajor.trim();
  const matched = SCHOOL_CONFIG.homeroomTeachersByClass[normalized];
  if (matched) return matched;

  return {
    name: SCHOOL_CONFIG.defaultHomeroomTeacher.name,
    nip: SCHOOL_CONFIG.defaultHomeroomTeacher.nip,
    title: `Wali Kelas ${normalized}`,
  };
}

/**
 * Mengambil data Kepala Sekolah terpusat
 */
export function getPrincipal(): SignatoryInfo {
  return SCHOOL_CONFIG.principal;
}
