"use client";

import { useState } from "react";
import { IconDetails } from "@/components/IconDetails";

/** Client wrapper for the icon page: keeps the selected style (all styles' SVGs are in the page). */
export function IconPageDetails({
  name,
  category,
  tags,
  styles,
  svgs,
}: {
  name: string;
  category: string;
  tags: string[];
  styles: string[];
  svgs: Record<string, string>;
}) {
  const [style, setStyle] = useState(styles.find((s) => svgs[s]) ?? styles[0]);
  return (
    <IconDetails
      name={name}
      category={category}
      tags={tags}
      style={style}
      styles={styles}
      getSvg={(s) => svgs[s]}
      onStyle={setStyle}
      tagHref={(t) => `/?q=${encodeURIComponent(t)}`}
    />
  );
}
