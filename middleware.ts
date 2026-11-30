import { NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { NextRequest } from "next/server";

export async function middleware(req: NextRequest) {
  const isProd = process.env.NODE_ENV === "production";
  const customCookieName = isProd ? "__Secure-edurafli.session-token" : "edurafli.session-token";

  // Periksa token persis sesuai dengan nama cookie pada authOptions
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET, cookieName: customCookieName });

  const { pathname } = req.nextUrl;

  const isLoginPage = pathname === "/login";
  const isRootPage = pathname === "/";
  const isAdminPath = pathname.startsWith("/admin");
  const isStudentPath = pathname.startsWith("/student");

  // Jika mengakses root "/", selalu arahkan ke "/login" terlebih dahulu
  if (isRootPage) {
    const loginUrl = new URL("/login", req.url);
    return NextResponse.redirect(loginUrl);
  }

  // Jika halaman login, izinkan akses agar pengguna dapat berganti akun atau melihat portal login
  if (isLoginPage) {
    return NextResponse.next();
  }

  // Jika pengguna belum terautentikasi dan mencoba mengakses area terproteksi
  if (!token) {
    if (isAdminPath || isStudentPath) {
      const loginUrl = new URL("/login", req.url);
      return NextResponse.redirect(loginUrl);
    }
    return NextResponse.next();
  }

  const role = (token.role as string) || "admin";

  // Jika bukan admin atau guru mencoba mengakses area admin
  if (isAdminPath && role !== "admin" && role !== "teacher") {
    return NextResponse.redirect(new URL("/student/dashboard", req.url));
  }

  // Khusus Guru: Cegah akses ke Master Data Guru dan Log Aktivitas Sistem
  if (role === "teacher") {
    const isRestrictedForTeacher = pathname.startsWith("/admin/teachers") || pathname.startsWith("/admin/activities");
    if (isRestrictedForTeacher) {
      return NextResponse.redirect(new URL("/admin/dashboard", req.url));
    }
  }

  // Jika admin/guru mencoba mengakses area siswa
  if (isStudentPath && role !== "student") {
    return NextResponse.redirect(new URL("/admin/dashboard", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/login", "/admin", "/admin/:path*", "/student", "/student/:path*"],
};
