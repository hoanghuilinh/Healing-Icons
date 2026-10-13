import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { allowedGithubUsers, loginMethods, sessionCookie } from "@/lib/auth";

const STATE_COOKIE = "hi_oauth_state";

function sameState(a: string | undefined | null, b: string | undefined | null) {
  if (!a || !b) return false;
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

// GitHub redirects here with ?code&state: exchange the code, read the login, check it's allowed.
export async function GET(request: Request) {
  const url = new URL(request.url);
  const back = (error?: string) => {
    const res = NextResponse.redirect(new URL(error ? `/admin?error=${encodeURIComponent(error)}` : "/admin", url.origin));
    res.cookies.delete({ name: STATE_COOKIE, path: "/api/admin/auth" });
    return res;
  };

  if (!loginMethods().github) return back("Chưa cấu hình đăng nhập GitHub");
  const cookieState = request.headers
    .get("cookie")
    ?.split(/;\s*/)
    .find((c) => c.startsWith(`${STATE_COOKIE}=`))
    ?.slice(STATE_COOKIE.length + 1);
  if (!sameState(url.searchParams.get("state"), cookieState)) return back("Phiên đăng nhập GitHub không hợp lệ, thử lại");
  const code = url.searchParams.get("code");
  if (!code) return back(url.searchParams.get("error_description") ?? "GitHub không trả về mã đăng nhập");

  try {
    const tokenRes = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({
        client_id: process.env.GITHUB_CLIENT_ID,
        client_secret: process.env.GITHUB_CLIENT_SECRET,
        code,
        redirect_uri: `${url.origin}/api/admin/auth/github/callback`,
      }),
      cache: "no-store",
    });
    const token = (await tokenRes.json()) as { access_token?: string; error_description?: string };
    if (!token.access_token) return back(token.error_description ?? "Không lấy được token từ GitHub");

    const userRes = await fetch("https://api.github.com/user", {
      headers: { Authorization: `Bearer ${token.access_token}`, Accept: "application/vnd.github+json" },
      cache: "no-store",
    });
    const user = (await userRes.json()) as { login?: string };
    if (!user.login) return back("Không đọc được tài khoản GitHub");
    if (!allowedGithubUsers().includes(user.login.toLowerCase())) {
      return back(`Tài khoản @${user.login} chưa được cấp quyền admin`);
    }

    const res = back();
    res.cookies.set(sessionCookie(user.login));
    return res;
  } catch {
    return back("Không kết nối được GitHub, thử lại");
  }
}
