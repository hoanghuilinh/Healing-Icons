// Type-level tests for Svelte consumers (checked by tsc, never run).
import type { ComponentProps } from "svelte";
import { HeartIcon, type IconName, type IconProps } from "@healing-icons/svelte";
import DeepHeart from "@healing-icons/svelte/fill/HeartIcon";
import { DynamicIcon } from "@healing-icons/svelte/dynamic";

const name: IconName = "heart";
const props: IconProps = { size: 20, strokeWidth: 2, absoluteStrokeWidth: true, class: "x", onclick: () => {} };
const heart: ComponentProps<typeof HeartIcon> = props;
const deep: ComponentProps<typeof DeepHeart> = { color: "red", title: "Like" };
const dynamic: ComponentProps<typeof DynamicIcon> = { name, variant: "fill" };
// @ts-expect-error DynamicIcon requires a known name
const badDynamic: ComponentProps<typeof DynamicIcon> = { name: "nope" };
// @ts-expect-error size must be number | string
const badSize: IconProps = { size: true };

export { heart, deep, dynamic, badDynamic, badSize };
