"use client";

import { useState } from "react";
import { CopyCommand } from "@/components/CopyCommand";
import { Segmented } from "@/components/ui";

const PACKAGES = {
  react: "@healing-icons/react",
  vue: "@healing-icons/vue",
  svg: "healing-icons",
} as const;

/** Framework switch + copyable install command for the hero. */
export function InstallCommand() {
  const [framework, setFramework] = useState<keyof typeof PACKAGES>("react");
  return (
    <div className="flex flex-col items-start gap-2.5">
      <Segmented
        size="sm"
        label="Package"
        value={framework}
        onChange={setFramework}
        options={[
          { value: "react", label: "React" },
          { value: "vue", label: "Vue" },
          { value: "svg", label: "SVG" },
        ]}
      />
      <CopyCommand command={`npm install ${PACKAGES[framework]}`} />
    </div>
  );
}
