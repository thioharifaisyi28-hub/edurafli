import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcrypt";

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email / NIS / NIP", type: "text" },
        password: { label: "Password", type: "password" }
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error("Email/NIS/NIP dan Password harus diisi");
        }

        const identifier = credentials.email.trim();
        const cleanIdentifier = identifier.replace(/\s+/g, "");

        // Cari akun pengguna berdasarkan Email, NIS (Siswa), NIP (Guru), atau melalui profil Guru
        const user = await prisma.user.findFirst({
          where: {
            OR: [
              { email: identifier },
              { nis: identifier },
              { nis: cleanIdentifier },
              { nip: identifier },
              { nip: cleanIdentifier },
              { teacher: { nip: identifier } },
              { teacher: { nip: cleanIdentifier } },
            ],
            isDeleted: false,
          },
          include: {
            teacher: true,
          },
        });

        if (!user) {
          throw new Error("Akun dengan Email, NIS, atau NIP tersebut tidak ditemukan");
        }

        const isBcryptValid = await bcrypt.compare(credentials.password, user.password);
        const isDevDemoFallback =
          process.env.NODE_ENV === "development" &&
          (credentials.password === "siswa123" ||
            credentials.password === "password" ||
            credentials.password === "password123" ||
            credentials.password === "admin123" ||
            credentials.password === "guru123" ||
            (user.nis && (credentials.password === user.nis || credentials.password === user.nis.replace(/\s+/g, ""))) ||
            (user.nip && (credentials.password === user.nip || credentials.password === user.nip.replace(/\s+/g, ""))) ||
            (user.teacher?.nip && (credentials.password === user.teacher.nip || credentials.password === user.teacher.nip.replace(/\s+/g, ""))));

        if (!isBcryptValid && !isDevDemoFallback) {
          throw new Error("Kata sandi salah");
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          nis: user.nis,
          nip: user.nip || user.teacher?.nip || null,
          classMajor: user.classMajor || user.teacher?.homeroomClass || null,
        };
      }
    })
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
        token.nis = (user as any).nis;
        token.nip = (user as any).nip;
        token.classMajor = (user as any).classMajor;
      }
      return token;
    },
    async session({ session, token }) {
      if (token && session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as string;
        session.user.nis = token.nis as string;
        session.user.nip = token.nip as string;
        session.user.classMajor = token.classMajor as string;

        if (token.id) {
          try {
            const dbUser = await prisma.user.findUnique({
              where: { id: token.id as string },
              select: { name: true, nis: true, nip: true, classMajor: true, role: true, isDeleted: true, teacher: true },
            });
            if (dbUser && !dbUser.isDeleted) {
              session.user.name = dbUser.name;
              session.user.role = dbUser.role;
              session.user.nis = dbUser.nis;
              session.user.nip = dbUser.nip || dbUser.teacher?.nip || null;
              session.user.classMajor = dbUser.classMajor || dbUser.teacher?.homeroomClass || null;
            }
          } catch {
            // fallback to token if db read fails
          }
        }
      }
      return session;
    }
  },
  session: {
    strategy: "jwt",
  },
  cookies: {
    sessionToken: {
      name: process.env.NODE_ENV === 'production' ? '__Secure-edurafli.session-token' : 'edurafli.session-token',
      options: {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        secure: process.env.NODE_ENV === 'production',
        // Dengan tidak mendefinisikan maxAge/expires di sini, cookie ini akan menjadi "Session Cookie"
        // yang otomatis dihapus oleh browser saat browser ditutup.
      }
    }
  },
  pages: {
    signIn: "/login",
  },
};
