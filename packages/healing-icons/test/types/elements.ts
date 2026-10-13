// Type-level tests for <healing-icon> consumers (checked by tsc, never run).
import { HealingIcon, register, type IconName } from "@healing-icons/elements";
import "@healing-icons/elements/lazy";
import heart from "@healing-icons/elements/fill/heart";

register("fill", "heart", heart);

const name: IconName = "heart";
const el: HealingIcon = document.createElement("healing-icon");
el.name = name;
el.variant = "glyph-duo";
// @ts-expect-error icon data is [attrs, nodes]
register("fill", "heart", "<svg/>");

export { el };
