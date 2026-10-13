import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Healing Icons",
    short_name: "Healing Icons",
    description: "3,500+ free SVG icons in 4 styles. Search, copy SVG, or use them in React, Vue, Svelte, Angular, React Native or as a web component.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f6f8f7",
    theme_color: "#047857",
    categories: ["design", "developer", "productivity"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Favorites", url: "/?category=:favorites" },
      { name: "Tiếng Việt", url: "/vi" },
    ],
  };
}
