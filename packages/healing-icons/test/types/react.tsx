// Type-level tests for React consumers (checked by tsc, never run).
import { HeartIcon, type IconName, type IconProps, type IconStyle } from "@healing-icons/react";
import { HeartIcon as HeartFill } from "@healing-icons/react/fill";
import DeepHeart from "@healing-icons/react/outline/HeartIcon";
import { DynamicIcon } from "@healing-icons/react/dynamic";

const name: IconName = "arrow-left";
const style: IconStyle = "glyph-duo";
// @ts-expect-error unknown icon name
const bad: IconName = "not-an-icon";
// @ts-expect-error unknown style
const badStyle: IconStyle = "duotone";

const props: IconProps = { size: 20, strokeWidth: 2, absoluteStrokeWidth: true, secondaryColor: "red" };

export const els = [
  <HeartIcon key="a" {...props} />,
  <HeartFill key="b" className="x" onClick={() => {}} title="Like" />,
  <DeepHeart key="c" size="2rem" />,
  <DynamicIcon key="d" name={name} variant={style} fallback={<span />} />,
  // @ts-expect-error DynamicIcon requires a known name
  <DynamicIcon key="e" name="nope" />,
  // @ts-expect-error size must be number | string
  <HeartIcon key="f" size={true} />,
];
export { bad, badStyle };

// <HealingIconsProvider>
import { HealingIconsProvider } from "@healing-icons/react";
export const provided = (
  <HealingIconsProvider size={20} strokeWidth={1.75} variant="fill">
    <HeartIcon />
  </HealingIconsProvider>
);
// @ts-expect-error unknown style
export const badProvider = <HealingIconsProvider variant="duotone" />;
