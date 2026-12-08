import { ImageResponse } from "next/og";
import { readFileSync } from "node:fs";
import path from "node:path";
import { getAllIcons, getIcon } from "@/lib/icons.server";
import { categoryLabelServer } from "@/lib/site";
import { buildSvg } from "@/lib/svg-tools";

// Ảnh xem trước khi chia sẻ link /icons/<tên>/ (Slack, Zalo, X...): icon to + tên + danh mục. Sinh lúc build.
export const dynamicParams = false;
export const alt = "Healing Icons";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export function generateStaticParams() {
  return getAllIcons().map((i) => ({ name: i.n }));
}

const logo = `data:image/png;base64,${readFileSync(path.join(process.cwd(), "public/logo.png")).toString("base64")}`;
const uri = (svg: string) => `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;

export default async function Image({ params }: { params: Promise<{ name: string }> }) {
  const icon = getIcon((await params).name)!;
  const body = icon.b["outline-duo"] ?? icon.b.outline ?? Object.values(icon.b)[0]!;
  const ink = "#0A0A0A";
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#FFFFFF", padding: 64, fontSize: 32, color: ink }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", flex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16, fontWeight: 600 }}>
            <img src={logo} width={48} height={48} alt="" />
            Healing Icons
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ fontSize: 72, fontWeight: 600, letterSpacing: -2 }}>{icon.n}</div>
            <div style={{ color: "#737373" }}>{`${categoryLabelServer(icon.c)} · ${icon.s.length} styles · SVG, PNG, React`}</div>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 440, height: 502, borderRadius: 48, background: "#F5F5F5" }}>
          <img src={uri(buildSvg(body, { size: 280, color: "#059669" }))} width={280} height={280} alt="" />
        </div>
      </div>
    ),
    size,
  );
}
