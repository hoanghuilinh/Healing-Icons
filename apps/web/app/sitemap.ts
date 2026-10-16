import type { MetadataRoute } from "next";
import { allIconNames } from "@/lib/icon-data";

const BASE = "https://healing-icons.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: BASE, changeFrequency: "weekly", priority: 1, alternates: { languages: { en: BASE, vi: `${BASE}/vi` } } },
    { url: `${BASE}/vi`, changeFrequency: "weekly", priority: 0.9, alternates: { languages: { en: BASE, vi: `${BASE}/vi` } } },
    { url: `${BASE}/docs`, changeFrequency: "monthly", priority: 0.8, alternates: { languages: { en: `${BASE}/docs`, vi: `${BASE}/vi/docs` } } },
    { url: `${BASE}/vi/docs`, changeFrequency: "monthly", priority: 0.7, alternates: { languages: { en: `${BASE}/docs`, vi: `${BASE}/vi/docs` } } },
    { url: `${BASE}/app`, changeFrequency: "monthly", priority: 0.7, alternates: { languages: { en: `${BASE}/app`, vi: `${BASE}/vi/app` } } },
    { url: `${BASE}/vi/app`, changeFrequency: "monthly", priority: 0.6, alternates: { languages: { en: `${BASE}/app`, vi: `${BASE}/vi/app` } } },
    { url: `${BASE}/showcase`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${BASE}/vi/showcase`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${BASE}/whats-new`, changeFrequency: "weekly", priority: 0.5 },
    { url: `${BASE}/vi/whats-new`, changeFrequency: "weekly", priority: 0.4 },
    ...allIconNames().map((name) => ({ url: `${BASE}/icons/${name}`, changeFrequency: "monthly" as const, priority: 0.6 })),
  ];
}
