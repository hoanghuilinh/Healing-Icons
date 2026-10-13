// Type-level tests for Vue consumers (checked by tsc, never run).
import { h } from "vue";
import { HeartIcon, type IconName, type IconProps } from "@healing-icons/vue";
import DeepHeart from "@healing-icons/vue/fill/HeartIcon";
import { DynamicIcon } from "@healing-icons/vue/dynamic";

const name: IconName = "heart";
const props: IconProps = { size: 20, strokeWidth: 2, absoluteStrokeWidth: true };

export const vnodes = [h(HeartIcon, props), h(DeepHeart, { color: "red" }), h(DynamicIcon, { name, variant: "fill" })];

// healing-icons/sprite
import { createSprite } from "healing-icons/sprite";
export const sprite: string = createSprite([["heart", "<svg viewBox='0 0 18 18'></svg>"]]);
