# HANDOFF

Trạng thái dự án và việc tiếp theo. Cập nhật cuối mỗi phiên.

## Trạng thái (08/12/2026)
- Repo làm lại từ đầu (PR #25, đã merge 08/12/2026), web đang chạy ở https://healing-icons.vercel.app. Bản cũ giữ ở nhánh `legacy-final`.
- Đợt 1 đã lên web: khung Next.js + shadcn, pipeline icon, trang chủ, `/icons` (lưới virtualize, tìm kiếm, màu, style, cỡ, chọn nhiều tải ZIP, hộp thoại), `/icons/<tên>`, `/icons/category/<slug>`, `/docs`.
- Dữ liệu icon: 3.504 icon, đã đối chiếu với zip của Linh ngày 08/12/2026 (`Healing Icon Zip/<style>/<category>/<name>.svg`, 14.012 SVG): trùng khớp hoàn toàn, không có gì để cập nhật. Tag giữ từ bộ cũ (`data/tags.json`).
- Icon chưa đủ 4 style (chi tiết: `reports/icons-report.md`):
  - `image-plus-2`: chỉ có Fill Duo (`fill-duo/no-category/`, trong zip là `glyph-duo/no-category/`); thiếu Outline, Outline Duo, Fill. Nên xếp vào `editing` (cùng chỗ `image-plus`).
  - `video-2`: có Outline, Fill, Fill Duo (`photography-video/`); thiếu Outline Duo.
- Sau Đợt 1 (PR #29 đến #35, 08/12/2026): màu Mixed + màu tự chọn, segmented gọn, sidebar scroll-spy, toolbar dính, phím tắt, icon liên quan, copy nhanh trên ô, gợi ý tìm kiếm, Vercel Analytics, copy SVG sprite, mục "Recently added" ở trang chủ (`data/added.json`, hiện khi lần import sau có icon mới), mục SVG sprite ở `/docs`, Copy link, ảnh Open Graph cho từng icon (thêm khoảng 140 MB vào bản build, build lâu hơn khoảng 1 phút), sidebar đếm theo style. Đã sửa 2 tag gõ sai (`seach`, `scibble`). Ảnh chia sẻ cho trang chủ và danh mục, sitemap.xml + robots.txt, thanh Copy SVG dính đáy ở trang icon trên điện thoại. Trang 404 gợi ý icon, trang `/changelog/`, sửa trợ năng (axe 0 lỗi), nén ảnh OG (40 MB), Docs tiếng Việt `/docs/vi/`.
- Skill cho AI (09/12/2026): trang https://healing-icons.vercel.app/skill/, nội dung skill ở `skill/healing-icons/SKILL.md` (sửa ở đây, `npm run icons` tự đóng zip vào `public/skill/`). Build sinh thêm `public/svg/` (14.012 SVG) và `public/icons.json`, không commit.
- Cập nhật sau này: Linh gửi zip cùng cấu trúc, Claude chạy `npm run icons:import -- <zip>` (chạy thử), gửi báo cáo, Linh duyệt rồi `--apply`.

## Quyết định đã chốt
| Ngày | Quyết định | Lý do |
|---|---|---|
| 08/12/2026 | Làm lại từ đầu, đè lên repo `Healing-Icons` | Giữ tên repo, project Vercel, địa chỉ web; bản cũ ở nhánh `legacy-final` |
| 08/12/2026 | Style thứ 4 tên `fill-duo` (bỏ `glyph-duo`) | Theo brief của Linh |
| 08/12/2026 | Zip là nguồn icon mới hoàn toàn; các lần cập nhật sau Linh gửi zip cùng cấu trúc | Theo brief; icon không có trong zip sẽ bị xoá |
| 08/12/2026 | Giữ tag tìm kiếm cũ | Khớp theo tên icon |
| 08/12/2026 | Build tĩnh (`output: "export"`), website tiếng Anh | Brief yêu cầu build tĩnh; thư viện cho người dùng quốc tế |
| 08/12/2026 | Chưa làm gói npm, Skill, Submit, Partners, Icon sets | Ngoài phạm vi Đợt 1 |
| 09/12/2026 | Làm skill cho AI (Linh duyệt): đường dẫn cố định `/svg/<style>/<tên>.svg`, `/icons.json`, `skill/healing-icons/SKILL.md` tự viết, tải zip ở trang `/skill/` | Tham khảo cách Kubai làm skill nhưng chữ tự viết; tải zip từ web thay vì clone repo (repo private) |
| 08/12/2026 | Đợt 2 bản đầu: animation bằng CSS/SVG (không Lottie), có bộ quy tắc chuyển động riêng (`docs/motion-rules.md`, bản nháp) | Nhẹ, đổi màu được; Healing không giống Iconly |
| 08/12/2026 | Đợt 2 bám sát Iconly nhất có thể (Linh: "rất đúng kỳ vọng"): học và tái hiện cách chuyển động (phần nào động, kiểu, nhịp, easing, thời lượng) trên hình vẽ của Healing, rồi cải tiến. Thay cho quyết định "Healing không giống Iconly" trước đó | Giới hạn: không đưa file, đường vẽ hay keyframe gốc của Iconly vào Healing (bản quyền Iconly, Healing là MIT công khai); keyframe tự viết lại theo số đo |
| 08/12/2026 | Tham khảo Iconly (tài khoản Pro của Linh) tải về `references/` bằng `scripts/references-iconly.py`, chỉ để học, không chép | Môi trường cloud giữ Developer API Key của Iconly (network secret cho `mcp.iconly.pro`); key tạo / thu hồi ở https://web.iconly.pro/settings/developer |

## Việc Linh cần làm
- ~~Vercel Root Directory~~: đã để trống (08/12/2026; ở Project Settings, Build and Deployment). Còn lại: xoá biến môi trường cũ `ADMIN_PASSWORD`, `GITHUB_TOKEN`, `GITHUB_REPO` và biến OAuth.
- GitHub: xoá OAuth App "Healing Icons Admin", token fine-grained cũ, fork `hoanghuilinh/raycast-extensions` (proxy của phiên cloud không cho Claude xoá).
- Bật Web Analytics: https://vercel.com/hoanghuilinhs-projects/healing-icons/analytics (bấm Enable). Gói Hobby chỉ có lượt xem trang; sự kiện copy/tải/tìm không ra cần Pro.
- Google Search Console: file xác minh `public/googlee20fee7ccd1d8107.html` đã lên web (08/12/2026), KHÔNG xoá file này. Vercel tự bỏ đuôi `.html` nên `vercel.json` có rewrite để đường dẫn đúng `/googlee20fee7ccd1d8107.html` vẫn trả 200. Linh bấm Xác minh rồi vào Sitemaps nhập `sitemap.xml`: https://search.google.com/search-console/sitemaps?resource_id=https%3A%2F%2Fhealing-icons.vercel.app%2F
- Tên miền riêng (khi Linh mua): thêm ở https://vercel.com/hoanghuilinhs-projects/healing-icons/settings/domains, trỏ DNS theo hướng dẫn Vercel hiện ra; sau đó Claude đổi `metadataBase`, `BASE` trong `sitemap.ts`, `robots.ts` và thêm property mới trong Search Console.
- Search Console đã xác minh và gửi sitemap (08/12/2026; trạng thái "Không thể tìm nạp" lúc đầu là bình thường, sitemap trả 200 cho Googlebot). Khoảng 22/12/2026: Linh chụp báo cáo Trang và Hiệu suất gửi Claude để chỉnh tiêu đề, mô tả theo từ khoá thật.
- Tác vụ hẹn giờ "Kiểm tra web Healing Icons hằng ngày" (7:47 sáng giờ VN, báo về điện thoại): kiểm tra URL, lưới icon và trợ năng (axe-core).
- Thử ảnh chia sẻ: https://www.opengraph.xyz/url/https%3A%2F%2Fhealing-icons.vercel.app%2Ficons%2Fheart%2F
- Figma (Đợt 2, Linh duyệt 08/12/2026): ở style Fill, 6 icon gộp nhiều phần thành 1 path nên chỉ chuyển động được cả khối. Hai loại:
  - Tách được mà không đổi hình: `paper-plane` (đuôi liền thân: tách đuôi thành path riêng để đuôi chạy trễ khi bay), `calendar` Fill Duo (dải đầu lịch và hai vòng: tách 2 path để vòng lật riêng). Nên làm.
  - Phần là lỗ đục (khoảng trống), không phải hình: `gear` (lỗ giữa), `circle-check` (dấu check), `lock` (lỗ khoá), `eye` (con ngươi), `map-pin` (chấm ghim). Muốn lỗ chuyển động riêng thì phải vẽ lại (ví dụ dấu check thành nét riêng đè lên hình tròn), tức đổi hình Fill so với hiện tại. Đề xuất giữ nguyên: ở Fill các icon này chuyển động cả khối (xoay, nảy), Outline và Duo vẫn chuyển động từng phần.
  - Tách xong: xuất lại, gửi zip như mọi lần; `icons:import` sẽ báo phân phần lệch để Claude cập nhật `motion/`.
- Kho riêng tư giữ file tham khảo (Linh duyệt 09/12/2026): Claude không có quyền tạo repo. Linh tạo repo trống tên `healing-references`, chọn Private, tại https://github.com/new rồi báo Claude; Claude sẽ đưa 2 file zip Iconly lên mục Releases của repo đó.
- Iconly: Linh đã xoá API key (08/12/2026) và giữ 2 file `iconly-animations.zip` (3.879 Lottie) và `iconly-icons.zip` (41.108 SVG). Máy cloud mất `references/` khi bị thu hồi: phiên mới cần thì Linh gửi lại 2 file, Claude giải nén vào `references/` (không cần key).
- Ra mắt: chữ viết sẵn và 5 ảnh gallery ở `docs/launch/` (`launch-kit.md`), Linh tự đăng Product Hunt và gửi awesome list. Repo đang private: muốn gửi awesome list thì chuyển Public ở https://github.com/hoanghuilinh/Healing-Icons/settings (lịch sử git đã quét, không có secret).
- Khi rảnh: VS Code Marketplace (Remove extension), rút plugin Figma khỏi duyệt. Gói npm cũ để nguyên.

## Việc tiếp theo
1. Khi có zip: chạy `npm run icons:import -- <zip>` (chạy thử), gửi Linh báo cáo + ảnh xem trước, Linh duyệt rồi `--apply`, bổ sung tag cho icon mới, PR.
   Lệnh đã có (08/12/2026): nhận thư mục hoặc zip, tự hiểu tên thư mục kiểu Figma (`Outline Duo`, `Glyph Duo`, `AR & VR`), so sánh SVG sau chuẩn hoá, báo icon mới / vẽ lại / xoá / đổi danh mục / nghi đổi tên / thiếu style / danh mục khác nhau giữa các style.
2. Đợt 2: animation. Tham khảo đã có: 3.879 animation Iconly (`references/iconly-animations/`) và trang chọn mẫu https://claude.ai/artifact/C56C6LQXNHhmtKz98TxXsS. Chờ Linh trả lời: (1) chạy lúc nào (hover, bấm, lặp), (2) người dùng nhận dạng gì (CSS, React, Lottie), (3) làm cả bộ hay một nhóm trước, (4) danh sách mẫu thích (Copy danh sách ở trang chọn mẫu). Sau đó đề xuất kế hoạch. Đã có (08/12/2026): trang thử animation CSS cho bell, heart, download (https://claude.ai/artifact/Ta1uBotGhQkdngibQs7JA6, chỉnh kích hoạt, thời lượng, easing, độ trễ lớp phụ); `icons:import` báo phân phần lệch; phân phần (`partMap`) cho 20 icon thử nghiệm ở `motion/`, số đo Two-Tone ở `docs/motion-rules.md`. Fill của gear, circle-check, lock, eye, paper-plane, map-pin gộp phần thành 1 path: nếu muốn animation riêng từng phần ở Fill thì Linh tách path trong Figma. Sổ tay chuyển động học từ Iconly (số đo 3.879 file, token đề xuất): `docs/motion-iconly.md` (09/12/2026). Bản ghép mở rộng 1.407 cặp (theo tên và tag) đã gửi Linh dạng file HTML `healing-iconly-ghep-cap.zip` (mở offline, chứa animation Iconly nên không đăng lên artifact). Ghép bằng hình (09/12/2026, Linh yêu cầu vì ghép theo tên sai nhiều): mọi icon Healing được so nét với 3.879 animation Iconly, chia 3 mức Sát nhất 792 / Trung bình 839 / Kém 1.872; script ở `scripts/references-match/`, đã gửi Linh file `healing-iconly-ghep-hinh.zip` (mở offline). Trang 187 cặp ghép theo tên dưới đây đã cũ, chỉ giữ để tham khảo. Trang ghép 187 icon Healing với animation Iconly cùng vật thể để Linh đánh dấu Học theo / Không hợp: https://claude.ai/artifact/FCLLf2onShLbKqA6qwnbC2 (Copy danh sách gửi Claude). Thêm (08/12/2026): build gộp / bọc mọi `transform` để animation không lệch; 6 preset dùng chung gán theo danh mục (`motion/presets.css`, `src/lib/motion-presets.ts`); đo hiệu năng 200 icon (kết luận ở `docs/motion-rules.md`).
3. Bộ icon Iconly đã tải xong 08/12/2026: 41.108 SVG, 0 lỗi, 78 danh mục, 7 style, 3 loại (regular, sharp, curved), ở `references/iconly-icons/<danh mục>/<style>/<type>/` kèm `index.json`; đã gửi Linh file zip 38 MB (chỉ tham khảo). Thư mục `references/` mất khi máy cloud bị thu hồi: tải lại bằng `python3 scripts/references-iconly.py icons`.
