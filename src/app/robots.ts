import type { MetadataRoute } from "next";

// /robots.txt: cho phép mọi bot, chỉ tới sitemap.
export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/" }, sitemap: "https://healing-icons.vercel.app/sitemap.xml" };
}
