// Thông tin chung của website (đọc được cả ở server và client).
import dataFiles from "@/generated/data-files.json";

export const TOTAL_ICONS: number = dataFiles.total;
export const CATEGORY_COUNT: number = dataFiles.categories.filter((c) => c.slug !== "no-category").length;
/** Độ rộng khung chung cho mọi trang. */
export const CONTAINER = "mx-auto w-full max-w-7xl px-4 sm:px-6";

/** Tên hiển thị của danh mục (dùng được ở server). */
export const categoryLabelServer = (slug: string) => dataFiles.categories.find((c) => c.slug === slug)?.label ?? slug;
