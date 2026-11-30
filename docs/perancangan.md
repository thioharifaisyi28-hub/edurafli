# Perancangan Aplikasi Web: Simple Learning Management System (LMS)

## 1. Deskripsi Proyek
Proyek ini adalah aplikasi web *full-stack* untuk mengelola sistem pembelajaran (LMS) **EduRafli** yang dibangun menggunakan **Next.js (App Router)**, **Prisma ORM**, **MySQL**, dan **NextAuth.js**. Aplikasi ini dirancang untuk memfasilitasi proses belajar mengajar dengan peran (role) utama: Super Admin, Guru (Pengajar), dan Siswa.

## 2. Hirarki Menu (Information Architecture)
Aplikasi ini memiliki arsitektur informasi yang terbagi berdasarkan peran pengguna:

### Admin (Pengajar)
- **Dashboard**: Statistik
- **Data Master**: Manajemen Siswa
- **Manajemen Tugas**: CRUD Tugas
- **Laporan Nilai**: Tabel Cetak Rekapitulasi

### Siswa
- **Beranda**: Pengingat Tugas
- **Ruang Belajar**: Unduh Materi & Upload Jawaban
- **Transkrip Nilai**: Transkrip Nilai

## 3. Skema Database & Relasi (ER-D)
Berikut adalah rancangan ER-D ringkas yang merepresentasikan skema database MySQL (lihat detail lengkap pada `prisma/schema.prisma`):

```mermaid
erDiagram
    USERS ||--o{ MATERIALS : "mengunggah (admin)"
    USERS ||--o{ ASSIGNMENTS : "membuat (admin)"
    USERS ||--o{ SUBMISSIONS : "mengumpulkan (siswa)"
    ASSIGNMENTS ||--o{ SUBMISSIONS : "memiliki"

    USERS {
        uuid id PK
        string email
        string nama
        string role "admin atau siswa"
    }
    MATERIALS {
        uuid id PK
        string judul
        string file_url
        uuid uploaded_by FK
    }
    ASSIGNMENTS {
        uuid id PK
        string judul
        text deskripsi
        uuid created_by FK
    }
    SUBMISSIONS {
        uuid id PK
        uuid assignment_id FK
        uuid student_id FK
        string file_url
        number skor
    }
```

## 4. Tautan Desain UI / Wireframing
User Flow & Wireframe (Google Stitch): [Lihat Desain Stitch](https://stitch.withgoogle.com/projects/16070334217752016967)
Design System & High-Fidelity (Figma): (Akan disusulkan)

Desain UI diimplementasikan menggunakan Tailwind CSS dengan skema warna Biru Korporat dan Abu-abu Terang.
