import { NextResponse } from "next/server";
import {
  checkPassword,
  clearLoginFailures,
  loginBlocked,
  loginMethods,
  PASSWORD_USER,
  recordLoginFailure,
  sessionCookie,
} from "@/lib/auth";

export async function POST(request: Request) {
  if (!loginMethods().password) {
    return NextResponse.json({ error: "Đăng nhập bằng mật khẩu đã tắt, hãy đăng nhập bằng GitHub" }, { status: 403 });
  }
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  if (loginBlocked(ip)) {
    return NextResponse.json({ error: "Sai mật khẩu quá nhiều lần, thử lại sau 15 phút" }, { status: 429 });
  }
  const { password } = await request.json().catch(() => ({ password: "" }));
  if (typeof password !== "string" || !checkPassword(password)) {
    recordLoginFailure(ip);
    // Slow down password guessing.
    await new Promise((r) => setTimeout(r, 1000));
    return NextResponse.json({ error: "Sai mật khẩu" }, { status: 401 });
  }
  clearLoginFailures(ip);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(sessionCookie(PASSWORD_USER));
  return res;
}
