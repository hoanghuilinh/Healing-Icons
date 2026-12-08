// Khung dữ liệu cho Đợt 2 (animation). Chưa dùng ở Đợt 1, khai báo trước để
// dữ liệu và kiến trúc không phải làm lại.
//
// - Mỗi icon có MỘT animation dùng chung cho cả 4 style, nên 4 style của cùng icon phải
//   có cùng các phần, đánh dấu bằng data-part trên phần tử SVG (giữ nguyên qua SVGO).
// - Nguồn: motion/<tên icon>.json (MotionSpec). Xuất ra CSS / Motion cho web.
// - Quyết định duyệt: decisions.json ở gốc repo (Decisions). Chỉ icon "approved" mới lên web chính.

/** Tên phần chuẩn trong icon (data-part). */
export type PartName = "body" | "accent" | "detail" | "tint" | (string & {});

/** Preset chuyển động, gán theo danh mục; icon quan trọng mới làm riêng. */
export type MotionPreset = "draw" | "rotate" | "bounce" | "wiggle" | "pulse" | "slide" | "custom";

export type MotionTrack = {
  part: PartName;
  preset: MotionPreset;
  /** ms */
  duration: number;
  /** ms */
  delay?: number;
  /** ví dụ "cubic-bezier(0.34, 1.56, 0.64, 1)" */
  easing: string;
  /** tham số riêng của preset: góc xoay, khoảng trượt, tâm xoay... */
  params?: Record<string, number | string>;
};

export type MotionOption = {
  id: string;
  label: string;
  trigger: "hover" | "tap" | "both";
  tracks: MotionTrack[];
};

export type IconStyle = "outline" | "outline-duo" | "fill" | "fill-duo";

export type MotionSpec = {
  icon: string;
  /** các phần mọi style phải có */
  parts: PartName[];
  /**
   * Phần của từng phần tử SVG theo thứ tự trong file gốc (path, circle, line, rect...),
   * để gắn data-part lúc build mà không sửa file icon gốc. "tint" là lớp màu phụ
   * (data-color="color-2") của Outline Duo.
   */
  partMap?: Partial<Record<IconStyle, PartName[]>>;
  options: MotionOption[];
  /** ghi chú thay đổi hình dạng so với bản gốc (phải báo cho Linh) */
  shapeChanges?: string;
};

export type DecisionStatus = "pending" | "approved" | "redo";

export type Decisions = Record<
  string,
  { status: DecisionStatus; option?: string; note?: string; updatedAt: string }
>;
