import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcrypt";

export async function GET() {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json(
      { error: "Endpoint setup dinonaktifkan pada lingkungan produksi." },
      { status: 403 }
    );
  }

  try {
    const existingAdmin = await prisma.user.findUnique({
      where: { email: "admin@lms.com" }
    });

    if (existingAdmin) {
      return NextResponse.json({ message: "Admin sudah ada." }, { status: 400 });
    }

    const hashedPassword = await bcrypt.hash("password123", 10);

    const admin = await prisma.user.create({
      data: {
        name: "Super Admin",
        email: "admin@lms.com",
        password: hashedPassword,
        role: "admin",
      }
    });

    return NextResponse.json({ message: "Seeder admin berhasil dijalankan!", user: { email: admin.email, role: admin.role } });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Terjadi kesalahan server" }, { status: 500 });
  }
}
