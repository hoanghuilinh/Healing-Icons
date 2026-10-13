import type { MetadataRoute } from "next";
import { allIconNames } from "@/lib/icon-data";

const BASE = "https://healing-icons.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: BASE, changeFrequency: "weekly", priority: 1 },
    ...allIconNames().map((name) => ({ url: `${BASE}/icons/${name}`, changeFrequency: "monthly" as const, priority: 0.6 })),
  ];
}
