# Nhân Gian Ký — Quy Chuẩn Giao Diện, Mỹ Thuật & Theme (cores/UI_THEME.md)

> **Mục đích:** Tài liệu đơn nguồn (single source of truth) lưu trữ toàn bộ quy chuẩn thiết kế **Cổ phong Mặc vận & Giấy tuyên hoàng hôn**, bố cục màn hình, luồng tương tác người dùng (UI/UX), bảng màu, kiểu chữ, tài nguyên hình ảnh cắt nền (cutout), đồ họa SVG và hiệu ứng hoạt ảnh CSS của game **Nhân Gian Ký**.
>
> **Phân tách tài liệu chuẩn trong `cores/`:**
> - `cores/SKILLS.md`: Võ kỹ & công thức chiến đấu
> - `cores/PETS.md`: Linh thú & 70 kỹ năng
> - `cores/STORY.md` & `cores/STORY_PLAN.md`: Kịch bản cốt truyện, sự kiện, bí cảnh, ngoại truyện, lore
> - `cores/GAMEPLAY.md`: Cơ chế vận hành game, 6 hệ khởi đầu / 5 hệ mở khóa, lựa chọn roguelike đa nhánh
> - `cores/UI_THEME.md`: Giao diện, mỹ thuật & theme (tệp này)

---

## 1. Hệ Thống Màu Sắc, Kiểu Chữ & Theme Cổ Phong

Giao diện theo không gian cổ phong ấm áp, trang nhã (họa phái thủy mặc, sắc giấy tuyên chỉ cổ, mực tàu đậm nhạt, điểm xuyết son đỏ / ngọc bích / hoàng kim).

| Tên mã | Tên hiển thị / Ý nghĩa | Mã Hex | Tailwind Class / CSS Variable |
| :--- | :--- | :--- | :--- |
| **Nền giấy (Background)** | Giấy tuyên hoàng hôn (phủ trên wallpaper mờ) | `#F1E6CE` | `--color-paper-canvas` |
| **Giấy thẻ (Surface/Card)** | Giấy lụa sáng | `#FAF5E9` | `bg-[#FAF5E9]` / `--color-paper-card` |
| **Giấy phụ (Muted/Input)** | Giấy ngà trầm | `#E9DFC9` (`#E0D3B8` hover) | `bg-[#E9DFC9]` / `--color-paper-muted` |
| **Viền khung (Border)** | Viền mực đá cổ | `#CBBFA5` | `border-[#CBBFA5]` / `--color-paper-line` |
| **Mực thành cổ (Primary Text)** | Chữ mực đặc | `#242622` | `text-[#242622]` |
| **Chữ phụ (Secondary Text)** | Mực mờ (đạt chuẩn WCAG AA) | `#575247` | `text-[#575247]` |
| **Son tịch dương (Accent Sun/Cinnabar)** | Sắc mặt trời đỏ / Nút chính Start Screen / Sát thương địch | `#B84239` (hover `#9D342C`, mặt trời `#DF6B61`) | `bg-[#B84239] text-[#FAF5E9]` |
| **Đồng cổ (Accent Bronze/Gold)** | Kim quang / Điểm nhấn phụ | `#8A630B` (hover `#735208`) | `bg-[#8A630B] text-[#FAF5E9]` |
| **Ngọc rêu núi (Jade Accent)** | Linh khí / Phe ta / Hồi phục | `#335B49` | `bg-[#335B49]` |
| **Lam thép (Steel Ink)** | Nguyên lực / Mô phỏng | `#2D5D75` (hover `#234A5E`) | `bg-[#2D5D75] text-[#FAF5E9]` |
| **Sắc tố ngũ hành trên giấy (`inkColor`)** | Giữ `color` sáng cho ấn triện & hào quang nền tối; dùng `inkColor` đậm trên giấy sáng | Hỏa `#A82E1E`, Thủy `#1D5F8A`, Thổ `#7A5316`, Lôi `#5A368F`, Phong `#1D6654`, Thể `#854D14`, Cụ `#434D59`, Ấn `#786112`, Ảo `#7A3487`, Y `#2E6923`, Quyển `#992121`, Bị động `#6B5434` | `CATEGORY_META` |
| **Wallpaper / Thumbnail** | Tranh thành cổ, mặt trời đỏ & núi mờ sương (đã xóa chữ Hán & hình người) | `/assets/tieudaotu_wallpaper.jpg` | StartScreen, `body::before` (`opacity: 0.24`), `og:image`, favicon |
| **Nền sân đấu lồng khung** | Tranh giấy tuyên hoàng hôn đồng bộ UI theme mới | `arena_parchment_bg_1798634810780.jpg` | `ArenaView.tsx` & `SkillEffectPreviewModal.tsx` |
| **Ấn triện kỹ năng/linh thú** | Nền mực tối như con dấu triện đóng trên giấy sáng | `#141310` | `SkillIcon`, `PetIcon`, `PetSkillIcon` |

### Kiểu chữ & Hình dáng
- **Tiêu đề & Cảnh giới:** `Cormorant Garamond` (`font-display`, serif, tracking rộng nhẹ).
- **Nội dung & UI:** `Be Vietnam Pro` (`font-sans`).
- **Số liệu, Đồng hồ & Bảng tính:** `JetBrains Mono` (`font-mono-tab`, tabular figures).
- **Bo góc:** Gọn gàng, tinh tế (`rounded-[2px]` → `rounded-[4px]`), tránh bo tròn dạng pills.
- **Đổ bóng giấy ấm:** `shadow-[0_2px_8px_rgba(36,31,24,0.04)]`.

### Bảng Token Tự Động Sinh Giao Diện (`src/styles/theme.generated.css`)
> Chỉnh sửa bất kỳ giá trị nào trong bảng dưới đây rồi chạy `npm run sync:cores` (hoặc `npm run build`). Thay đổi riêng `UI_THEME.md` **KHÔNG** kích hoạt chạy lại `fine-tunes`.

<!-- THEME_TOKENS_START -->
| Token | Value | Description |
| :--- | :--- | :--- |
| `--color-paper-canvas` | `#F1E6CE` | Nền giấy tuyên hoàng hôn chính |
| `--color-paper-card` | `#FAF5E9` | Nền giấy lụa sáng cho thẻ/khung |
| `--color-paper-muted` | `#E9DFC9` | Nền giấy ngà trầm cho input/nền phụ |
| `--color-paper-hover` | `#E0D3B8` | Màu hover trên giấy ngà |
| `--color-paper-line` | `#CBBFA5` | Viền khung mực đá cổ |
| `--color-ink-950` | `#242622` | Chữ mực đặc chính |
| `--color-ink-900` | `#363934` | Chữ mực đậm phụ |
| `--color-ink-850` | `#464740` | Chữ mực trung tính |
| `--color-ink-800` | `#575247` | Chữ phụ đạt chuẩn WCAG AA |
| `--color-ink-line` | `#CBBFA5` | Đường kẻ mảnh đồng bộ viền giấy |
| `--color-paper` | `#FAF5E9` | Alias giấy sáng |
| `--color-ash` | `#575247` | Alias chữ tro mực |
| `--color-crimson` | `#B84239` | Son tịch dương (accent chính / địch) |
| `--color-crimson-hover` | `#9D342C` | Hover son tịch dương |
| `--color-sun` | `#DF6B61` | Sắc mặt trời đỏ |
| `--color-steel` | `#2D5D75` | Lam thép (nguyên lực / mô phỏng) |
| `--color-steel-hover` | `#234A5E` | Hover lam thép |
| `--color-jade` | `#335B49` | Ngọc rêu núi (phe ta / hồi phục) |
| `--color-gold` | `#8A630B` | Đồng cổ / kim quang |
| `--color-gold-hover` | `#735208` | Hover đồng cổ |
| `--color-seal-bg` | `#141310` | Nền ấn triện kỹ năng / linh thú |
| `--font-display` | `"Cormorant Garamond", Georgia, serif` | Phông chữ tiêu đề & cảnh giới |
| `--font-sans` | `"Be Vietnam Pro", system-ui, -apple-system, sans-serif` | Phông chữ nội dung & UI |
| `--font-mono` | `"JetBrains Mono", ui-monospace, SFMono-Regular, monospace` | Phông chữ số liệu & bảng tính |
| `--theme-wallpaper-url` | `url('/assets/tieudaotu_wallpaper.jpg?v=2')` | Ảnh nền tổng thể |
| `--theme-wallpaper-opacity` | `0.24` | Độ mờ ảnh nền dưới lớp giấy tuyên |
| `--theme-radius-sm` | `2px` | Bo góc nhỏ |
| `--theme-radius-md` | `4px` | Bo góc vừa |
| `--theme-shadow-card` | `0 2px 8px rgba(36, 31, 24, 0.04)` | Đổ bóng giấy ấm cho thẻ |
| `--theme-color-scheme` | `light` | Chế độ màu nền tảng (`light` / `dark`) |
<!-- THEME_TOKENS_END -->

---

## 2. Màn Hình Khởi Đầu (Start UI — `src/components/story/StartScreen.tsx`)

- **Bản chất Offline & Không Đăng Nhập:** Game chạy hoàn toàn cục bộ trên trình duyệt, không yêu cầu tài khoản hay đăng nhập.
- **Thành phần chính trên Start Screen:**
  1. **Tiêu đề & Nhận diện thương hiệu:** Mực tàu cổ phong, tiêu đề lớn **Nhân Gian Ký**, bối cảnh Thiên Huyền Đại Lục (văn phong *Vũ Động Càn Khôn*). Hiển thị wallpaper toàn màn hình sắc nét, tiêu đề ở phía bầu trời ấm, nhóm nút nổi gọn vùng thành cổ phía dưới để không che mặt trời đỏ và cảnh quan trung tâm.
  2. **Nút "Tiếp tục tu hành" (Kiếp hiện tại):** Hiển thị khi có dữ liệu lưu trữ hợp lệ trong `localStorage` (`nhan_gian_ky_char`).
  3. **Nút "Bước vào tiên lộ" (Kiếp mới):** Dẫn thẳng vào màn hình chọn thuộc tính khởi đầu để bắt đầu vòng đời tu tiên mới.
  4. **Nút "Mộng Đạo" (Mộng Đạo Giới):** Mở phòng thử nghiệm cân bằng võ kỹ và đấu trường thời gian thực (`balance-workbench`).
  5. **Thông tin chân trang:** Ghi chú game offline text-based roguelike tu tiên lấy cảm hứng từ *1in8b* và *Vũ Động Càn Khôn*.

---

## 3. Màn Hình Chọn Thuộc Tính Khởi Đầu (`src/components/story/AttributeSelectionScreen.tsx`)

- **Nhập Danh Xưng & Xúc Xắc Ngẫu Nhiên:** Ô nhập tên có nút xúc xắc ngẫu nhiên (`Dices` icon), tên mặc định **"Vô Danh Tiểu Tốt"**.
- **Lựa Chọn Linh Căn Sơ Khởi (6 Hệ Được Phép):** **Hỏa, Thủy, Thổ, Lôi, Phong, Thể thuật**. Mỗi thẻ hiển thị biểu tượng, tên tiếng Việt, mô tả cốt truyện, chỉ số thưởng ban đầu và kỹ năng khởi đầu tương ứng.
- **Thông Báo Khóa 5 Hệ Nâng Cao:** **Nhẫn Cụ, Phong Ấn, Ảo Thuật, Y Thuật, Quyển Trục** — không thể chọn đầu game, chỉ mở khóa khi gia nhập Tông Môn hoặc nhận truyền thừa trong cốt truyện.

---

## 4. Quy Chuẩn Bố Cục Sự Kiện & Lựa Chọn (`StoryPlayingView.tsx`)

1. **Giao diện đồng nhất (Paper Card + List Row):** Mọi khu vực (Vực/Tầng, Hang Đá Tĩnh Tu, Vạn Kim Thương Hội, Sự kiện/Bí cảnh/Ngoại truyện) dùng chung 1 kiểu thẻ giấy + các lựa chọn xếp thành **hàng ngang nhỏ gọn**, không dùng thẻ card lớn cồng kềnh.
2. **Ẩn hoàn toàn thông tin thưởng/phạt trước khi chọn:**
   - KHÔNG hiển thị `pros`, `cons`, `hint` tiết lộ kết quả.
   - KHÔNG hiển thị phần thưởng (`exp`, `stones`, `hp`, `artifact`, `skill`), tỉ lệ thành công (`chance`), hay hình phạt (`fail*`).
   - Người chơi chỉ đọc **nội dung hành động** (và lý do bị khóa nếu thiếu điều kiện `req*`). Kết quả chỉ hiện sau khi đã bấm chọn.
3. **Hiệu ứng tương tác:** Khi hover/active vào lựa chọn, có viền nét mực mỏng nổi lên.

---

## 5. Giao Diện Đấu Trường Cốt Truyện (`ArenaView.tsx` & `StoryPlayingView.tsx`)

- **Tái sử dụng sân đấu (`ArenaView`):** Mở khung sân đấu thủy mặc trực quan khi đụng độ yêu thú hoặc giao chiến cốt truyện.
- **Quy tắc khóa tinh chỉnh & cấm đánh lại:**
  - Ẩn thanh chọn Preset (`!isStoryMode`).
  - Ẩn nút **"Đặt lại"** và **"Đấu lại"** (Nhất chiến định sinh tử).
  - Ẩn hoàn toàn bảng chỉnh sửa 16 chỉ số (`!isStoryMode`) và thanh trượt kỹ năng (`SkillWorkbench` chỉ có trong Mộng Đạo Giới).
  - Sau khi trận đấu kết thúc chỉ có nút xác nhận duy nhất: *"Tiếp Nhận Chiến Quả (Tiến Bước)"* hoặc *"Chấp Nhận Bại Trận (Lui Bước)"*.
- **Hiển thị Cảnh Giới thay cho Cấp độ Số (Lv.X):** Trong toàn bộ giao diện cốt truyện không hiện số level, luôn thay bằng **Cảnh Giới Tu Tiên**.

---

## 6. Giao Diện Phòng Thử Nghiệm Mộng Đạo (Workbench UI)

### 6.1. Khung Ứng Dụng (`src/App.tsx`)
- **Top Sticky Header (`h-12 lg:h-[56px]`):** Thương hiệu `Mộng Đạo Giới`, điều hướng tab trên desktop (`lg+`), nút `Auto-Tune` chạy nhanh `6` vòng × `40` trận/kèo.
- **Mobile Bottom Tab Bar (`< 1024px`):** Cố định đáy màn hình `h-14 pb-safe`, vùng chạm tối thiểu `44px`. Tổng chiều cao sticky header + footer luôn `<= 15%`.

### 6.2. Tab 1 — Đấu Trường & Xưởng Kỹ Năng (`ArenaView.tsx` + `SkillWorkbench.tsx`)
- **Bố cục 12 cột (`lg+`):** 7 cột trái (Đấu trường + Nhật ký + Bảng 16 chỉ số), 5 cột phải (`SkillWorkbench` sticky).
- **Thanh Preset Strip (chỉ Test Mode):** Chọn nhanh bộ build phe ta, chuyển đổi `Gốc Wiki` vs `Cân bằng v2`, chọn Boss thử nghiệm, khóa thao tác khi đang giao chiến.
- **Sân Đấu Trực Quan (Live Stage):**
  - Nền tranh giấy tuyên hoàng hôn (`arena_parchment_bg_1798634810780.jpg`) kèm HUD giấy sáng tương phản rõ.
  - Thanh trạng thái hai bên: Avatar tròn, tên võ giả, HP (xanh/đỏ), Nguyên lực (lam thép), nhịp ra đòn (vàng đồng), Cảnh giới tu tiên và trạng thái hiệu ứng (`Hắc Vân`, `Khiên ×N`, `Đất Sét`...).
  - Đồng hồ chính giữa (`timeSec / maxBattleSec`).
  - Bóng đổ dưới chân nhân vật, hoạt ảnh né (`260ms`), vệt chém bạo kích `CritSlashEffect` (`460ms`), tên chiêu thức & số sát thương nổi (`1050ms`), thanh 6 ô kỹ năng phía dưới phát sáng khi kích hoạt (không hiện thêm nhãn Ô + tên chiêu thừa ở góc dưới trái/phải).
  - **Hàng trời riêng cho Phi Lôi Thần (`ThunderCloudMark`):** Sân đấu mở rộng thêm khoảng trời trên cùng (`h-[196px] sm:h-[218px]` với địch nhân loại; `h-[268px] sm:h-[302px]` với yêu thú/boss lớn) để 1 đám Hắc Vân chung lơ lửng cố định suốt trận, lướt ngang qua lại đánh cả 2 phe mà không bao giờ che tên chiêu thức hay đầu nhân vật.
- **Cửa Sổ Kết Quả Trận Đấu (Result Overlay):** Nổi phủ mờ giữa sân đấu, hiển thị Thắng/Thua/Hòa, thời gian, sát thương gây/nhận, chuỗi hụt đòn dài nhất.
- **Nhật Ký Giao Chiến (Combat Log):** Lưu ~180 dòng gần nhất, tự cuộn bám đáy bên trong khung log khi đang ở đáy (`<= 36px`).
- **Bảng Chỉnh 16 Chỉ Số (Test Mode):** Ô nhập `inputMode="decimal"`, chống zoom iOS Safari (`text-base sm:text-xs`).
- **Xưởng Kỹ Năng 3 Tầng (`SkillWorkbench.tsx`):** Tầng 1 lưới 43 chiêu + 10 Tinh thông; Tầng 2 mô tả & tối đa 8 thanh trượt cố định chiều cao; Tầng 3 thanh 6 ô ưu tiên `1 < 2 < … < 6`.

### 6.3. Tab 2 — Mô Phỏng Hàng Loạt (`SimulationView.tsx`)
- Chạy đồng bộ `20 / 50 / 100` trận ngầm, cảnh báo bất thường (`zeroDmgPct > 40%` hoặc `drawRatePct > 10%`), ghim Mốc A (`snapshotA`), Quét Meta & Stress Test, Ma trận Cấp độ × Đa Boss, điều khiển Auto-Tune kèm Audit Log & hoàn tác.

### 6.4. Tab 3 — Cấu Hình Chỉ Số Toàn Cục (`StatsConfigView.tsx`)
- 3 bộ quy tắc (`Cân bằng v2`, `Pockie Ninja`, `Pockie Pirates`), 12 thanh trượt trần chỉ số và 4 công tắc chuyển đổi.

### 6.5. Tab 4 — Xuất & Nhập Dữ Liệu (`ExportView.tsx`)
- Tải/nhập `skill-balance.json`, xuất/sao chép báo cáo `skill-balance-report.md`, bảng so sánh Diff so với Gốc Wiki.

---

## 7. Tài Nguyên Hình Ảnh Nhân Vật & Yêu Thú (`src/assets/images/` & `src/data/enemySprites.ts`)

- **Phe ta:** `player_cultivator_cutout.png` (tư thế đứng thẳng chờ giao chiến).
- **Kẻ địch (6 sprite thủy mặc, điều phối tự động qua `resolveEnemySprite()` trong `src/data/enemySprites.ts`):**
  1. `dao_swordsman` (`enemy_cultivator_cutout.png`) — Ma tu (nhân loại)
  2. `spear_guard` (`enemy_spear_guard_cutout.png`) — Hộ vệ (nhân loại)
  3. `elder_mage` (`enemy_elder_mage_cutout.png`) — Trưởng lão (nhân loại)
  4. `spirit_tiger` (`enemy_spirit_tiger_cutout.png`) — Yêu hổ (lớn)
  5. `stone_golem` (`enemy_stone_golem_cutout.png`) — Khôi lỗi (lớn)
  6. `dragon_demon` (`boss_beast_v2_cutout.png`) — Yêu vương (lớn, kèm yêu khí đỏ-đen `.anim-demon-mist`)
- **Xem trước cả 6 kẻ địch & kỹ năng:** Dùng `SkillEffectPreviewModal.tsx` trong **Mộng Đạo Giới** (có nút chuyển đổi 6 sprite kẻ địch và phe thi triển).

---

## 8. Kiến Trúc Tệp Giao Diện

| Đường dẫn tệp | Vai trò giao diện |
| :--- | :--- |
| `/src/components/story/StartScreen.tsx` | Màn hình khởi đầu: chọn Tiên lộ / Tiếp tục / Mộng Đạo. |
| `/src/components/story/AttributeSelectionScreen.tsx` | Màn hình đặt tên (xúc xắc ngẫu nhiên), chọn 6 linh căn, hiển thị 5 hệ khóa. |
| `/src/components/story/StoryPlayingView.tsx` | Màn hình mạch truyện chính: đồng nhất dạng thẻ giấy & hàng ngang lựa chọn, kích hoạt đấu trường cốt truyện. |
| `/src/components/ArenaView.tsx` | Đấu trường trực quan thời gian thực: dùng chung cho Cốt truyện (`isStoryMode=true`) và Mộng Đạo. |
| `/src/components/SkillEffectPreviewModal.tsx` | Cửa sổ xem trước hiệu ứng chiêu thức & cả 6 sprite kẻ địch. |
| `/src/components/SkillEffects.tsx` | Thư viện hiệu ứng SVG/CSS cho kỹ năng + `StickyClayMark` + `ThunderCloudMark`. |
| `/src/components/SkillWorkbench.tsx` | Xưởng kỹ năng 3 tầng (chỉ có trong Mộng Đạo). |
| `/src/components/SimulationView.tsx` | Mô phỏng 100 trận, so sánh snapshot, quét Meta và Auto-Tune. |
| `/src/components/StatsConfigView.tsx` | Tinh chỉnh 12 quy tắc toàn cục và công tắc chuyển đổi. |
| `/src/components/ExportView.tsx` | Xuất/nhập JSON và tải báo cáo Markdown. |
| `/src/data/enemySprites.ts` | Registry 6 sprite kẻ địch và hàm `resolveEnemySprite()`. |
| `/src/data/skillIcons.tsx` | Bộ SVG 40×40 có khung ấn triện cho kỹ năng. |
