import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { loginMethods } from "@/lib/auth";

const STATE_COOKIE = "hi_oauth_state";

// Starts GitHub sign-in: redirect to GitHub with a random state (checked in the callback).
export async function GET(request: Request) {
  if (!loginMethods().github) {
    return NextResponse.json({ error: "Chưa cấu hình đăng nhập GitHub (GITHUB_CLIENT_ID / GITHUB_CLIENT_SECRET)" }, { status: 501 });
  }
  const state = randomBytes(24).toString("base64url");
  const origin = new URL(request.url).origin;
  const authorize = new URL("https://github.com/login/oauth/authorize");
  authorize.searchParams.set("client_id", process.env.GITHUB_CLIENT_ID!);
  authorize.searchParams.set("redirect_uri", `${origin}/api/admin/auth/github/callback`);
  authorize.searchParams.set("scope", "read:user"); // only the login is needed
  authorize.searchParams.set("state", state);
  authorize.searchParams.set("allow_signup", "false");

  const res = NextResponse.redirect(authorize);
  res.cookies.set({
    name: STATE_COOKIE,
    value: state,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax", // must survive the top-level redirect back from github.com
    path: "/api/admin/auth",
    maxAge: 600,
  });
  return res;
}
