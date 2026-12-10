# HANDOFF

Trạng thái hiện tại và việc tiếp theo. Cập nhật cuối mỗi phiên; ghi ngắn, chi tiết và nhật ký cũ để ở `docs/history.md`.

## Trạng thái (10/12/2026)

### Website
- Chạy ở https://healing-icons.vercel.app (Vercel, tự deploy khi push `main`). Bản cũ ở nhánh `legacy-final`.
- Trang: `/`, `/icons` (lưới, tìm kiếm, màu, style, cỡ, chọn nhiều, ZIP, sprite), `/icons/<tên>`, `/icons/category/<slug>`, `/docs` + `/docs/vi/`, `/changelog/`, `/motion/`, `/skill/`, 404 gợi ý icon. Quy tắc giao diện ở `docs/ui-rules.md`.
- Dữ liệu: 3.503 icon, 36 danh mục, đủ 4 style (10/12/2026: thêm Outline Duo cho `video-2` từ SVG của Linh, chỉnh theo quy ước Outline Duo; xoá `image-plus-2` vì trùng `image-plus`, Linh xác nhận; link cũ chuyển hướng sang `image-plus` trong `vercel.json`, nguồn `data/renamed.json`; link không có `/` cuối qua 2 lần chuyển vì Next tự thêm `/` trước khi Vercel đọc redirect, chấp nhận). `icons:import` báo lỗi màu khác đen và lớp mờ Duo sai quy ước.
- SEO: sitemap, robots, ảnh Open Graph từng icon và trang; Search Console đã xác minh.

### Animation (Đợt 2)
- 50 icon keyframe riêng từng bộ phận, lò xo (`motion/keyframes/springs.json`: 30 làm tay + 20 theo Iconly, nguồn `scripts/motion-springs/gen.py`); 1.488 icon tự sinh cả khối (`auto.json`, `scripts/motion-iconly/auto.py`); còn lại preset theo danh mục (`src/lib/motion-presets.ts`). Độ nảy chung ở `motion/springs.json`.
- Kiểu flip giới hạn bằng `npm run motion:noflip` (`motion/no-flip.json`): còn 270 / 1.488 (18%), không danh mục nào quá 30%.
- Xuất ra: web (lưới, chi tiết icon, trang chủ "In motion", `/motion/`), Animated SVG `/svg-animated/`, Lottie `/lottie/`.
- Kiểm tra: `motion:check`, `motion:verify` (CI "Motion verify" trên PR), `motion:sheet` để duyệt bằng mắt.

### Gói npm
- `@healing-icons/react`, `vue`, `svelte` bản 1.0.3 (10/12/2026; 1.0.2 đưa Changelog lên trang npm; 1.0.3 thêm `Video2Icon` Outline Duo, `ImagePlus2Icon` thành alias @deprecated). Nguồn `packages/*`, build `npm run packages:build`, dùng chung `motion-runtime.ts` với website.
- Release (`.github/workflows/release.yml`, Claude tự chạy): npm Trusted Publishing (OIDC), `--provenance=false` vì repo private; không có trường `repository` (link ra 404). Smoke test trước và sau khi đăng; chặn nếu README thiếu mục `### <version>` trong `## Changelog` hoặc có link `github.com/hoanghuilinh`. Nội dung GitHub Release lấy từ mục Changelog đó. npm có thể mất hơn 10 phút mới hiện bản mới; bước thử sau khi đăng chờ tối đa 30 phút.
- Tự phát hành theo icon (10/12/2026): `packages:drift`, workflow Packages drift (comment vào PR) và Packages auto (sau merge: nâng bản vá, Changelog, `data/package-since.json`, commit lên main, chạy Release). Tab npm ghi "Needs ... X or later" cho icon có sau 1.0.0.
- Kiểm tra hằng tuần (`.github/workflows/packages-weekly.yml`, thứ Hai 02:17 UTC): cài bản mới nhất trên npm với React / Vue / Svelte mới nhất (`packages:smoke -- --from npm --latest`); lỗi thì tự mở issue "Packages weekly: smoke test không đạt" (đã có issue mở thì thêm comment; đã thử thật 10/12/2026, issue #87).
- Docs: mục `packages` (demo chạy thật, bảng props) và `upgrade` (bảng 0.x / 1.0). Changelog web có mục "npm packages 1.0". Chi tiết icon có tab code "npm".
- Nếu public repo: thêm lại `repository` và bật provenance.

### Skill cho AI
- https://healing-icons.vercel.app/skill/, nội dung `skill/healing-icons/SKILL.md` (`npm run icons` tự đóng zip vào `public/skill/`). SKILL.md có Animated SVG, Lottie (mục 5) và gói npm với prop `animate` (mục 6, 10/12/2026). Smoke test chạy tsc với ví dụ React và 3 đường dẫn style của mục 6, nên sửa mục này phải giữ ví dụ đúng API. Code mẫu Docs mục `packages` cũng được kiểm tra (React: tsc; Vue, Svelte: biên dịch và chạy thật), cả code tab npm (`packageSnippet`).

### Đang chờ Linh
- Duyệt 50 icon lò xo: https://claude.ai/artifact/UPaADyHnWtFEN3cBU92su2 (Ổn / Cần sửa, Copy kết quả).

### Chưa làm
- Demo StackBlitz trong Docs: phiên cloud không mở được stackblitz.com để kiểm tra (Linh không mở host, 10/12/2026).

## Quyết định đã chốt
| Ngày | Quyết định | Lý do |
|---|---|---|
| 08/12/2026 | Làm lại từ đầu, đè lên repo `Healing-Icons` | Giữ tên repo, project Vercel, địa chỉ web; bản cũ ở nhánh `legacy-final` |
| 08/12/2026 | Style thứ 4 tên `fill-duo` (bỏ `glyph-duo`) | Theo brief của Linh |
| 08/12/2026 | Zip là nguồn icon mới hoàn toàn; các lần cập nhật sau Linh gửi zip cùng cấu trúc | Theo brief; icon không có trong zip sẽ bị xoá |
| 08/12/2026 | Giữ tag tìm kiếm cũ | Khớp theo tên icon |
| 08/12/2026 | Build tĩnh (`output: "export"`), website tiếng Anh | Brief yêu cầu build tĩnh; thư viện cho người dùng quốc tế |
| 08/12/2026 | Chưa làm gói npm, Skill, Submit, Partners, Icon sets | Ngoài phạm vi Đợt 1 |
| 09/12/2026 | 20 icon thử làm lại theo Iconly: keyframe riêng từng bộ phận, viết lại từ số đo (thời điểm, biên độ, easing), lấy mẫu 60 khung/giây ra CSS (`scripts/motion-iconly20/`). Icon mức Kém (1.872) dùng preset chung theo danh mục, Linh duyệt theo nhóm | Bám sát Iconly mà không chép file; nhóm Kém không có mẫu để học |
| 09/12/2026 | Làm skill cho AI (Linh duyệt): đường dẫn cố định `/svg/<style>/<tên>.svg`, `/icons.json`, `skill/healing-icons/SKILL.md` tự viết, tải zip ở trang `/skill/` | Tham khảo cách Kubai làm skill nhưng chữ tự viết; tải zip từ web thay vì clone repo (repo private) |
| 08/12/2026 | Đợt 2 bản đầu: animation bằng CSS/SVG (không Lottie), có bộ quy tắc chuyển động riêng (`docs/motion-rules.md`, bản nháp) | Nhẹ, đổi màu được; Healing không giống Iconly |
| 09/12/2026 | Chuyển động dùng lò xo tính sẵn, không thêm thư viện (không GSAP; Motion chỉ cho gói React sau này); rê chuột lại thì nối mượt; xuất Lottie; skill có Animated SVG; làm tay 30 icon phổ biến bằng lò xo | Linh duyệt "Đề xuất thêm". Nhẹ (0 KB thư viện), Animated SVG xuất ra vẫn có độ nảy |
| 09/12/2026 | Chi tiết icon có chuyển động (nút Play, tự chạy khi mở) và tab Animated xuất SVG có CSS keyframes nhúng (Loop / Once / Hover) | Linh duyệt "Đề xuất thêm"; dùng được ở mọi nơi không cần JavaScript |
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
  - Thêm từ 30 icon lò xo (Linh duyệt 09/12/2026): ở Fill các icon sau là một khối liền nên chỉ nhún cả khối. Tách path trong Figma (giữ nguyên hình) thì Fill chuyển động từng phần như Outline:
    - `sliders` (ui-layout) Fill: tách thành 4 đoạn thanh + 2 núm như Fill Duo (hiện 2 path, mỗi hàng một path).
    - `battery` (technology-devices) Fill: tách thân pin, núm pin (hiện 1 path).
    - `clock` (time) Fill: kim là lỗ khoét; muốn kim quay thì vẽ kim thành path riêng đè lên mặt (đổi hình như circle-check).
    - `circle-info`, `triangle-warning` (ui-layout) Fill: chữ i / dấu ! là lỗ khoét; giữ nguyên là được.
    - `camera` (photography-video) Fill: ống kính, đèn flash là lỗ khoét; giữ nguyên là được.
    - `lightbulb` (business-finance) Fill: tách bóng và đui đèn như Fill Duo (hiện 1 path).
  - Tách xong: xuất lại, gửi zip như mọi lần; `icons:import` sẽ báo phân phần lệch để Claude cập nhật `motion/`.
- Kho riêng tư `hoanghuilinh/healing-references` (Linh tạo 09/12/2026): giữ `iconly-animations.zip` (3.879 Lottie) và `iconly-icons.zip` (41.108 SVG), commit thẳng vào repo vì phiên cloud không được tạo Release. Phiên mới cần tham khảo: thêm repo vào phiên (add_repo), clone, giải nén 2 file vào `references/` của repo này. Không đưa nội dung đó sang Healing Icons.
- Ra mắt: chữ viết sẵn và 5 ảnh gallery ở `docs/launch/` (`launch-kit.md`), Linh tự đăng Product Hunt và gửi awesome list. Repo đang private: muốn gửi awesome list thì chuyển Public ở https://github.com/hoanghuilinh/Healing-Icons/settings (lịch sử git đã quét, không có secret).
- Release 1.0.0 đã xong (10/12/2026), còn việc này (Linh duyệt 09/12/2026): đánh dấu bản 0.x lỗi thời trên npm, chạy ở máy có Node, cần đăng nhập npm (`npm login`, hỏi mã 2FA). Gỡ lại được bằng cách chạy lại với chuỗi rỗng `""`.
  `npm deprecate @healing-icons/react@"<1.0.0 || 0.0.0-stage" "Upgrade to 1.x: new API, see https://healing-icons.vercel.app/docs/#upgrade"` (làm tương tự cho `vue`, `svelte`). Các gói cũ khác của bản 0.x (nếu có) để nguyên.
- Khoảng 06/01/2027 (Linh duyệt 09/12/2026): xem sự kiện `copy_package` theo `framework` ở https://vercel.com/hoanghuilinhs-projects/healing-icons/analytics (cần Vercel Pro mới thấy sự kiện; Hobby chỉ có lượt xem trang), gửi Claude để quyết định đầu tư framework nào (ví dụ thêm Angular, Solid, hoặc bỏ bớt).
- Khi rảnh: VS Code Marketplace (Remove extension), rút plugin Figma khỏi duyệt. Gói npm cũ để nguyên.

## Việc tiếp theo
1. Khi Linh gửi zip icon: `npm run icons:import -- <zip>` (chạy thử), gửi báo cáo + ảnh xem trước, Linh duyệt rồi `--apply`; bổ sung tag, chạy `motion:check` và `motion:noflip`, PR.
2. Khi Linh gửi kết quả trang duyệt lò xo: sửa keyframe trong `scripts/motion-springs/gen.py`, chạy `npm run icons`, `motion:check`, `motion:verify`.
3. Phát hành gói lần sau: nâng version cả 3 `packages/*/package.json`, thêm mục Changelog trong cả 3 README, PR, rồi `gh workflow run release.yml`.
4. Tham khảo Iconly (chỉ học, không chép): `references/` mất khi máy cloud bị thu hồi; tải lại bằng `python3 scripts/references-iconly.py icons` hoặc lấy từ kho `hoanghuilinh/healing-references`.
