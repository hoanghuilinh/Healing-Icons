"use client";

import { useState } from "react";
import type { IconMeta, StyleId } from "@/lib/icon-types";
import { IconDetail } from "@/components/IconDetail";

export function IconPageClient({ icon }: { icon: IconMeta }) {
  const [style, setStyle] = useState<StyleId>(icon.s[0]);
  return <IconDetail icon={icon} style={style} onStyle={setStyle} color="default" titleAs="h1" showPageLink={false} stickyCopy />;
}
