// Type-level tests for Angular consumers (checked by tsc, never run).
import { HealingIcon, HeartIcon, type Icon, type IconData, type IconName, type IconProps } from "@healing-icons/angular";
import { StarIcon } from "@healing-icons/angular/fill";
import DeepHeart from "@healing-icons/angular/glyph-duo/HeartIcon";
import { DynamicIcon } from "@healing-icons/angular/dynamic";

const icons: Icon[] = [HeartIcon, StarIcon, DeepHeart];
const data: IconData = DeepHeart;
const input: HealingIcon["icon"] = StarIcon;
const name: DynamicIcon["name"] = "heart";
const props: IconProps = { size: "2rem", strokeWidth: 2, absoluteStrokeWidth: true };
const iconName: IconName = name;
// @ts-expect-error DynamicIcon requires a known name
const bad: DynamicIcon["name"] = "nope";
// @ts-expect-error icon data is [attrs, nodes]
const badIcon: HealingIcon["icon"] = "<svg/>";

export { icons, data, input, props, iconName, bad, badIcon };
