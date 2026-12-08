import { UI_ICON_BODIES, type UiIconName } from "@/generated/ui-icons";
import { cn } from "@/lib/utils";

/**
 * Icon trong giao diện website, lấy từ chính bộ Healing Icons (khai báo ở scripts/ui-icons.ts).
 * Cỡ mặc định 16px theo kiểu icon của shadcn (`size-4`), đổi bằng className.
 */
export function UiIcon({ name, className, ...props }: { name: UiIconName } & React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 18 18"
      aria-hidden="true"
      focusable="false"
      data-icon={name}
      className={cn("size-4 shrink-0", className)}
      dangerouslySetInnerHTML={{ __html: UI_ICON_BODIES[name] }}
      {...props}
    />
  );
}
