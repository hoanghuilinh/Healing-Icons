"use client";

import { useState } from "react";
import { CopyCommand } from "@/components/CopyCommand";
import { useT } from "@/components/I18nProvider";
import { Segmented } from "@/components/ui";
import { FRAMEWORKS, installCommand, type Framework } from "@/lib/packages";

/** Framework switch + copyable install command for the hero. */
export function InstallCommand() {
  const { t } = useT();
  const [framework, setFramework] = useState<Framework>("react");
  return (
    <div className="flex max-w-full flex-col items-start gap-2.5">
      {/* Scrolls sideways on narrow screens instead of squeezing the labels. */}
      <div className="-mx-1 max-w-full overflow-x-auto px-1 py-0.5">
        <Segmented
          size="sm"
          label={t("installPackage")}
          value={framework}
          onChange={setFramework}
          options={FRAMEWORKS.map((f) => ({ value: f.id, label: f.label }))}
        />
      </div>
      <CopyCommand command={installCommand(framework)} />
    </div>
  );
}
