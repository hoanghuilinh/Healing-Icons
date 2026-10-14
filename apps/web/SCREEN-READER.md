# Thử website với trình đọc màn hình (NVDA)

Mục 5.3 của lộ trình. Test tự động (axe trong e2e) chỉ bắt lỗi cấu trúc. Danh sách này để kiểm tra bằng tai
xem người khiếm thị có thật sự dùng được website không. Mất khoảng 20 phút.

## Chuẩn bị

1. Cài NVDA (miễn phí) từ nvaccess.org. Chạy bản cài đặt hoặc bản portable đều được.
2. Mở Chrome hoặc Edge tới https://healing-icons.vercel.app. Nên test bản thật vì dev server chậm hơn.
3. Phím NVDA mặc định là `Insert` (hoặc `Caps Lock` nếu chọn bố cục laptop).

| Phím | Tác dụng |
| --- | --- |
| `Ctrl` | Ngắt lời NVDA |
| `Tab` / `Shift+Tab` | Sang ô tương tác tiếp theo / trước |
| `H` / `D` | (chế độ duyệt) nhảy theo tiêu đề / theo vùng (landmark) |
| `NVDA+Space` | Chuyển chế độ duyệt ↔ chế độ thao tác |
| `NVDA+F7` | Danh sách tiêu đề, link, vùng |
| `NVDA+Q` | Tắt NVDA |

Khi test, ghi lại **những gì NVDA đọc** ở các bước chưa ổn. Không cần ghi các bước ổn.

## Danh sách kiểm tra

### Trang chủ
- [ ] Tải trang: NVDA đọc tiêu đề trang "Healing Icons".
- [ ] `NVDA+F7` → Tiêu đề: có tiêu đề cấp 1 (số icon + "icons in 4 styles"), sau đó là "Usage" và "In your editor and design tools".
- [ ] Phím `H` đi lần lượt qua các tiêu đề theo đúng thứ tự trên trang.
- [ ] Nút sáng/tối: đọc tên chế độ hiện tại (ví dụ "System theme"), bấm `Enter` thì đọc tên chế độ mới.
- [ ] Link "Tiếng Việt": đọc "Xem bằng tiếng Việt" (hoặc tương tự), không chỉ đọc "link".

### Tìm kiếm và lọc
- [ ] `Tab` tới ô tìm kiếm: đọc nhãn của ô (không chỉ đọc "edit").
- [ ] Gõ "heart": sau khi ngừng gõ, NVDA đọc số kết quả (ví dụ "24 icons for heart"). **Ghi lại nếu nó đọc liên tục sau mỗi chữ, gây ồn.**
- [ ] Nút xoá tìm kiếm: đọc "Clear search".
- [ ] Phím `/` (ngoài ô nhập) đưa con trỏ vào ô tìm kiếm.
- [ ] Danh mục: đọc tên danh mục và cho biết mục nào đang chọn.
- [ ] Chọn style (outline / fill …): đọc là "radio button", có "checked" ở style đang chọn, dùng mũi tên để đổi.

### Lưới icon
- [ ] `Tab` vào lưới: chỉ dừng ở **một** icon (không phải Tab qua hàng nghìn icon), đọc tên icon và "list" kèm số mục.
- [ ] Phím mũi tên ←→↑↓ đi giữa các icon, mỗi lần đọc tên icon.
- [ ] `Tab` lần nữa thì ra khỏi lưới, sang phần tiếp theo.
- [ ] `Enter` trên một icon thì mở hộp thoại.

### Hộp thoại chi tiết icon
- [ ] Khi mở: NVDA đọc "dialog" và tên icon. Con trỏ nằm trong hộp thoại.
- [ ] `Tab` đi vòng **trong** hộp thoại, không lọt ra trang phía sau.
- [ ] Ô chọn style và framework: đọc nhãn ("Style", "Framework") và mục đang chọn.
- [ ] Nút yêu thích: đọc "toggle button", có "pressed" / "not pressed".
- [ ] Bấm "Copy SVG" (hoặc copy bất kỳ): NVDA đọc thông báo (ví dụ "SVG copied") mà con trỏ không bị di chuyển.
- [ ] Nút icon trước/sau: đọc "Previous icon" / "Next icon".
- [ ] `Esc` đóng hộp thoại, con trỏ quay lại đúng icon vừa mở.

### Chọn nhiều + tải ZIP
- [ ] Nút "Select": đọc trạng thái pressed.
- [ ] Khi đang chọn: mỗi icon đọc là "checkbox", có "checked" / "not checked". `Space` hoặc `Enter` để chọn hay bỏ chọn.
- [ ] Nút tải ZIP / sprite đọc rõ sẽ tải gì.

### Ctrl+K (bảng lệnh)
- [ ] `Ctrl+K` mở bảng: đọc "dialog" và ô tìm kiếm dạng "combo box".
- [ ] Gõ chữ rồi dùng ↑↓: NVDA đọc mục đang được chọn trong danh sách.
- [ ] `Enter` mở mục đó, `Esc` đóng và trả con trỏ về chỗ cũ.

### Trang /docs và /icons/heart
- [ ] /docs: `D` hoặc `NVDA+F7` tìm thấy vùng "On this page". Các link mục lục nhảy tới đúng phần.
- [ ] Khối code: `Tab` dừng được ở khối code (để cuộn ngang bằng phím). Nút "Copy" đọc rõ tên.
- [ ] /icons/heart: tiêu đề cấp 1 là tên icon, các nút copy hoạt động như trong hộp thoại.

## Gửi kết quả cho Claude

Dán vào phiên Claude Code theo mẫu:

```
Mục: <tên mục, ví dụ "Lưới icon – Tab vào lưới">
NVDA đọc: "<những gì nghe được>"
Mong đợi: <theo danh sách>
Trình duyệt: Chrome/Edge, NVDA <phiên bản>
```
