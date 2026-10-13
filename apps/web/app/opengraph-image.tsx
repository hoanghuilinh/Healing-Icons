import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { BellIcon, CameraIcon, CloudIcon, LeafIcon, MoonIcon, MusicIcon, SunIcon, UserIcon } from "@healing-icons/react";
import { HeartIcon, StarIcon } from "@healing-icons/react/fill";
import { icons, styles } from "@/lib/icons";

export const alt = "Healing Icons: SVG icon library for React, Vue, Svelte, Angular and more";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Brand: Emerald
const EMERALD = { 100: "#D1FAE5", 700: "#047857", 950: "#022C22" };
const SAMPLE = [HeartIcon, LeafIcon, SunIcon, MoonIcon, StarIcon, BellIcon, CameraIcon, MusicIcon, CloudIcon, UserIcon];

// Shared preview image for links to the site (built once at build time).
export default async function Image() {
  const logo = await readFile(join(process.cwd(), "public/logo.png"));
  const logoSrc = `data:image/png;base64,${logo.toString("base64")}`;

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
          background: `radial-gradient(900px 500px at 0% 0%, ${EMERALD[100]}, #f6f8f7 70%)`,
          color: "#14201b",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse renders plain img */}
            <img src={logoSrc} width={64} height={64} alt="" />
            <div style={{ fontSize: 40, fontWeight: 600, color: EMERALD[950] }}>Healing Icons</div>
          </div>
          <div style={{ display: "flex", marginTop: 28, fontSize: 76, fontWeight: 600, letterSpacing: -2 }}>
            <span style={{ color: EMERALD[700] }}>{icons.length.toLocaleString("en")}</span>
            <span style={{ marginLeft: 22 }}>{`icons in ${styles.length} styles`}</span>
          </div>
          <div style={{ marginTop: 16, fontSize: 34, color: "#5f6b66" }}>SVG · React · Vue · Svelte · Angular · MIT</div>
        </div>
        <div style={{ display: "flex", gap: 20 }}>
          {SAMPLE.map((Icon, i) => {
            const solid = i % 3 === 0;
            return (
              <div
                key={i}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: 88,
                  height: 88,
                  borderRadius: 20,
                  background: solid ? EMERALD[700] : "#ffffff",
                  border: `2px solid ${solid ? EMERALD[700] : "#e1e7e4"}`,
                  color: solid ? "#ffffff" : i % 2 ? "#14201b" : EMERALD[700],
                }}
              >
                <Icon size={48} />
              </div>
            );
          })}
        </div>
      </div>
    ),
    size,
  );
}
