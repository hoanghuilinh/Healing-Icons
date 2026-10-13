"use client";

import { useState } from "react";
import { CopyCommand } from "@/components/CopyCommand";
import { useT } from "@/components/I18nProvider";
import { Segmented } from "@/components/ui";
import { PACKAGES } from "@/lib/packages";

/** Framework switch + copyable install command for the hero. */
export function InstallCommand() {
  const { t } = useT();
  const [framework, setFramework] = useState<keyof typeof PACKAGES>("react");
  return (
    <div className="flex flex-col items-start gap-2.5">
      <Segmented
        size="sm"
        label={t("installPackage")}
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
