import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "EduRafli - Sistem Manajemen Pembelajaran Terpadu",
    template: "%s | EduRafli",
  },
  description: "EduRafli adalah platform Learning Management System (LMS) modern untuk pengelolaan materi pembelajaran, penugasan, presensi, dan e-rapor akademik terpadu.",
  openGraph: {
    title: "EduRafli - Sistem Manajemen Pembelajaran Terpadu",
    description: "Platform Learning Management System (LMS) modern untuk guru dan siswa.",
    siteName: "EduRafli",
    locale: "id_ID",
    type: "website",
  },
  icons: {
    icon: "/favicon.ico",
  },
};

import { Providers } from "@/components/providers";
import { Toaster } from "sonner";

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <Providers>{children}</Providers>
        <Toaster position="top-center" richColors />
      </body>
    </html>
  );
}
