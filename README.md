<div align="center">

# 🎓 EduRafli — Learning Management System (LMS)

**Platform manajemen pembelajaran modern berbasis web untuk mengelola kegiatan belajar mengajar, materi, tugas, kehadiran, dan rapor akademik secara terintegrasi.**

![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=for-the-badge&logo=next.js&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwind-css&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-ORM-2D3748?style=for-the-badge&logo=prisma&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-Database-4479A1?style=for-the-badge&logo=mysql&logoColor=white)

</div>

---

## 📖 Tentang Proyek

**EduRafli** adalah aplikasi web *full-stack* **Learning Management System (LMS)** yang dibangun menggunakan **Next.js App Router**, **Prisma ORM**, **MySQL**, dan **NextAuth.js**. Aplikasi ini dirancang untuk mendukung ekosistem sekolah digital dengan pemisahan hak akses yang jelas bagi **Super Admin**, **Guru (Pengajar)**, dan **Siswa**.

Sistem login EduRafli mendukung autentikasi fleksibel menggunakan **Email**, **NIS Siswa**, maupun **NIP Guru** melalui satu portal masuk yang bersih dan aman.

---

## ✨ Fitur Utama

### 👨‍💼 Portal Admin & Guru
- **Dashboard Analitik & Statistik** — Ringkasan metrik akademik, grafik performa siswa, dan pemantauan aktivitas terkini.
- **Manajemen Data Master** — Pengelolaan data **Siswa**, **Guru**, dan **Mata Pelajaran** (termasuk impor/ekspor data Excel & CSV).
- **Manajemen Tugas & Materi Belajar** — Pembuatan tugas dengan batas waktu (*deadline*), dukungan unggah berkas, tautan eksternal, materi PDF/PPT/Video YouTube, serta pemantauan progres baca/unduh siswa.
- **Presensi & Kehadiran** — Pencatatan kehadiran harian siswa per kelas untuk perhitungan bobot nilai akhir.
- **Penilaian & Bobot Akademik** — Pemberian nilai tugas, pengaturan bobot kehadiran & tugas (`GradeSetting`), serta ambang batas kelulusan (KKM).
- **Laporan & Arsip Rapor** — Rekapitulasi nilai siswa, arsip rapor per semester (`AcademicReportArchive`), deteksi peringatan akademik, dan ekspor laporan ke Excel.

### 🎓 Portal Siswa
- **Beranda & Pengingat Tugas** — Ringkasan status tugas aktif, tenggat waktu terdekat, dan notifikasi penting.
- **Ruang Belajar (*Study Room*)** — Akses materi pembelajaran terstruktur per pertemuan serta pelacakan progres belajar otomatis.
- **Pengumpulan Tugas & Forum Diskusi** — Unggah jawaban tugas (berkas/tautan) dan interaksi tanya jawab melalui kolom diskusi pada tiap tugas.
- **Riwayat Kehadiran** — Pemantauan rekap presensi pribadi secara transparan.
- **Transkrip Nilai** — Tampilan rincian nilai tugas dan capaian akademik siswa.

### 🔐 Keamanan & Autentikasi
- Autentikasi berbasis sesi menggunakan **NextAuth.js** dengan enkripsi kata sandi **bcrypt**.
- Proteksi rute otomatis berdasarkan peran (*Role-Based Access Control*) menggunakan `middleware.ts`.
- Login multi-identitas: mendukung **Email**, **NIS**, dan **NIP**.

---

## 🔑 Akun Login Demo

Gunakan kredensial berikut untuk mencoba aplikasi sesuai peran masing-masing pada halaman `/login`:

| Peran | Nama / Keterangan | Email / NIS / NIP | Password |
| :--- | :--- | :--- | :--- |
| **Super Admin** | Administrator Sistem | `admin@lms.com` | `password123` |
| **Guru / Pengajar** | Dr. Revinka Ayu | `19830415 200902 2 005` | `password123` |
| **Siswa** | ADIT (`XII-IPA-1`) | `123459` | `password` |
| **Siswa** | TITO (`X-IPA-1`) | `123461` | `password` |
| **Siswa** | FAJAR (`XI-IPS-2`) | `123456` | `password` |
| **Siswa** | AGEL (`XII-IPA-1`) | `123458` | `password` |

> [!CAUTION]
> Kredensial di atas hanya ditujukan untuk keperluan **demo dan pengujian lokal**. Pastikan untuk mengubah kata sandi atau menonaktifkan akun demo sebelum melakukan *deployment* ke lingkungan produksi.

---

## 🛠️ Tech Stack

| Kategori | Teknologi |
| :--- | :--- |
| **Framework** | Next.js 16 (App Router & Turbopack), React 19, TypeScript |
| **Styling & UI** | Tailwind CSS 4, Shadcn UI, Base UI, Radix UI, Lucide Icons |
| **Autentikasi** | NextAuth.js v4, bcrypt |
| **Database & ORM** | MySQL, Prisma ORM |
| **Visualisasi & Notifikasi** | Recharts, Sonner, SweetAlert2 |
| **State & Utilitas Data** | Zustand, ExcelJS, SheetJS (`xlsx`), PapaParse |

---

## 📂 Struktur Proyek

```text
EDURAFLI/
├── app/
│   ├── (admin)/admin/        # Halaman portal Admin & Guru (dashboard, students, teachers, assignments, grades, report, activities)
│   ├── (student)/student/    # Halaman portal Siswa (dashboard, study-room, task, attendance, grades)
│   ├── api/                  # API Routes (auth, admin, student, dll.)
│   ├── actions/              # Server Actions
│   └── login/                # Halaman autentikasi pengguna
├── components/               # Komponen UI reusable & Shadcn UI
├── docs/                     # Dokumentasi perancangan aplikasi
├── lib/                      # Konfigurasi Prisma, NextAuth, dan helper utilitas
├── prisma/
│   └── schema.prisma         # Definisi skema database MySQL
├── scripts/                  # Skrip seeding dan sinkronisasi data awal
├── store/                    # State management (Zustand)
└── middleware.ts             # Proteksi rute & otorisasi berbasis role
```

---

## 🚀 Panduan Instalasi & Menjalankan Secara Lokal

### 1. Prasyarat
Pastikan perangkat Anda telah terinstal:
- **Node.js** v20 atau lebih baru
- **MySQL Server** (misalnya melalui Laragon, XAMPP, atau Docker)
- **Git**

### 2. Clone Repositori
```bash
git clone https://github.com/thioharifaisyi28-hub/edurafli.git
cd edurafli
```

### 3. Instal Dependensi
```bash
npm install
```

### 4. Konfigurasi Variabel Lingkungan
Buat file `.env` di direktori root proyek dan sesuaikan dengan konfigurasi MySQL lokal Anda:

```env
DATABASE_URL="mysql://root:@localhost:3306/edurafli"
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="ganti-dengan-secret-key-acak-yang-aman"
```

### 5. Sinkronisasi & Seeding Database Prisma
Jalankan perintah berikut untuk menerapkan skema ke database MySQL dan mengisi seluruh data akun demo (Admin, Guru, Siswa ber-password `bcrypt`, Mata Pelajaran, Tugas, Materi, Nilai, dan Presensi):

```bash
npm run db:push
npm run db:seed
```

### 6. Jalankan Server Pengembangan
```bash
npm run dev
```

Buka browser dan akses **[http://localhost:3000](http://localhost:3000)** untuk mulai menggunakan **EduRafli**.

---

## ☁️ Panduan Deploy ke Vercel

1. **Siapkan Cloud MySQL Database** (misalnya **TiDB Cloud Serverless**, **Aiven MySQL**, atau **Railway**) dan salin URL koneksinya.
2. **Push Skema & Data Demo ke Cloud Database** dari terminal lokal:
   ```bash
   # Ganti DATABASE_URL sementara ke URL Cloud MySQL Anda, lalu jalankan:
   npm run db:push
   npm run db:seed
   ```
3. **Atur Environment Variables di Vercel** (*Project Settings → Environment Variables*):
   - `DATABASE_URL` = URL koneksi MySQL Cloud Anda
   - `NEXTAUTH_SECRET` = String rahasia acak (minimal 32 karakter)
   - `NEXTAUTH_URL` = URL domain Vercel Anda (contoh: `https://edurafli-mby8.vercel.app`)
4. **Redeploy** proyek di dashboard Vercel (`prisma generate` akan otomatis berjalan melalui `postinstall` & `build`).

---

## 📜 Skrip yang Tersedia

| Perintah | Deskripsi |
| :--- | :--- |
| `npm run dev` | Menjalankan server pengembangan Next.js (Turbopack) |
| `npm run build` | Menjalankan `prisma generate` dan membangun aplikasi untuk produksi |
| `npm run start` | Menjalankan hasil *build* produksi |
| `npm run db:push` | Menerapkan skema `prisma/schema.prisma` ke database MySQL |
| `npm run db:seed` | Mengisi akun demo (`bcrypt`), guru, siswa, materi, tugas, presensi, & nilai |
| `npm run lint` | Menjalankan pemeriksaan kode dengan ESLint |

---

## 🤝 Kontribusi

Kontribusi, laporan *bug*, dan saran fitur sangat terbuka! Silakan buat *Issue* atau ajukan *Pull Request* pada repositori ini.

---

<div align="center">
  <p>Dibangun dengan ❤️ oleh <strong>EduRafli</strong></p>
  <p>Copyright © 2026 LMS • EduRafli</p>
</div>
