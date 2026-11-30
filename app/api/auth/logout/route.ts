import { NextResponse } from "next/server";
import { cookies } from "next/headers";

export async function POST() {
  const cookieStore = await cookies();

  const cookieNamesToDelete = [
    "edurafli.session-token",
    "__Secure-edurafli.session-token",
    "next-auth.session-token",
    "__Secure-next-auth.session-token",
    "next-auth.csrf-token",
    "__Host-next-auth.csrf-token",
    "next-auth.callback-url",
    "__Secure-next-auth.callback-url",
  ];

  cookieNamesToDelete.forEach((name) => {
    cookieStore.delete(name);
  });

  const response = NextResponse.json({ success: true, message: "Logged out cleanly" });

  cookieNamesToDelete.forEach((name) => {
    response.cookies.set(name, "", {
      path: "/",
      maxAge: 0,
      expires: new Date(0),
      httpOnly: true,
      sameSite: "lax",
    });
  });

  return response;
}
