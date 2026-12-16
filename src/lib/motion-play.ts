// Chạy chuyển động của một icon (lưới, chi tiết icon): keyframe riêng nếu có, không thì preset.
// Máy bật "giảm chuyển động" thì đứng yên (playKeyframes kiểm tra).
import { presetFor, presetSpec } from "./motion-presets";
import { fitFor, keyframesFor, keyframesReady, loadKeyframes, playKeyframes } from "./motion-keyframes";
import { withFit } from "./motion-core";
import type { IconStyle } from "./motion-types";

export const specFor = (name: string, category: string, style: IconStyle) =>
  withFit(keyframesFor(name) ?? presetSpec(presetFor(name, category, style)), fitFor(name));

/** Chạy ngay nếu dữ liệu keyframe đã tải; chưa thì tải rồi chạy. */
export function playIcon(svg: SVGSVGElement, name: string, category: string, style: IconStyle) {
  if (keyframesReady()) return void playKeyframes(svg, specFor(name, category, style));
  void loadKeyframes()
    .catch(() => null)
    .then(() => playKeyframes(svg, specFor(name, category, style)));
}
