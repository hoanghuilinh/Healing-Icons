import { ImageResponse } from "next/og";
import { BellIcon, CameraIcon, CloudIcon, LeafIcon, MoonIcon, MusicIcon, SunIcon, UserIcon } from "healing-icons";
import { HeartIcon, StarIcon } from "healing-icons/fill";
import { icons, styles } from "@/lib/icons";

export const alt = "Healing Icons: SVG icon library for React and Vue";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const ACCENT = "#2f7d6d";
const SAMPLE = [HeartIcon, LeafIcon, SunIcon, MoonIcon, StarIcon, BellIcon, CameraIcon, MusicIcon, CloudIcon, UserIcon];

// Shared preview image for links to the site (built once at build time).
export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "#f7f7f5",
          color: "#1a1a1a",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 40, fontWeight: 600, color: ACCENT }}>Healing Icons</div>
          <div style={{ marginTop: 20, fontSize: 76, fontWeight: 600, letterSpacing: -2 }}>
            {`${icons.length.toLocaleString("en")} icons in ${styles.length} styles`}
          </div>
          <div style={{ marginTop: 16, fontSize: 34, color: "#6b6b6b" }}>SVG · React · Vue · MIT</div>
        </div>
        <div style={{ display: "flex", gap: 20 }}>
          {SAMPLE.map((Icon, i) => (
            <div
              key={i}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: 88,
                height: 88,
                borderRadius: 20,
                background: "#ffffff",
                border: "2px solid #e4e4e0",
                color: i % 2 ? "#1a1a1a" : ACCENT,
              }}
            >
              <Icon size={48} />
            </div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
