import type { ImageResponse } from "next/og";
import sharp from "sharp";

/**
 * Nén ảnh do next/og sinh ra (PNG 32-bit) thành PNG bảng màu: nhìn như cũ, nhẹ hơn khoảng 4 lần.
 * Làm ngay trong route (lúc build) vì Vercel lấy file từ kết quả build của Next, không qua bước sau build.
 */
export async function compressedPng(image: ImageResponse): Promise<Response> {
  const raw = Buffer.from(await image.arrayBuffer());
  const out = await sharp(raw).png({ palette: true, quality: 80, compressionLevel: 9, effort: 7 }).toBuffer();
  return new Response(new Uint8Array(out.length < raw.length ? out : raw), { headers: { "Content-Type": "image/png" } });
}
