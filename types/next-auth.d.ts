import NextAuth from "next-auth";

declare module "next-auth" {
  interface User {
    id: string;
    role: string;
    nis?: string | null;
    nip?: string | null;
    classMajor?: string | null;
  }
  interface Session {
    user: User & {
      id: string;
      role: string;
      nis?: string | null;
      nip?: string | null;
      classMajor?: string | null;
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    role: string;
    nis?: string | null;
    nip?: string | null;
    classMajor?: string | null;
  }
}

