# Mộng Đạo Giới — Tài Liệu Đơn Nguồn Lõi Linh Thú (PETS.md)

> **Mục đích:** Tài liệu đơn nguồn (single source of truth) chứa **toàn bộ dữ liệu lõi** của hệ thống Linh Thú trong **Mộng Đạo Giới (Test Mode)**: 20 loài Linh Thú, 3 hình thái tiến hóa (`+0 / +9 / +18`), giá trị Hợp Thành (`Syn = 30 / 40`), hệ số phẩm chất, quy tắc mở ô bội số `+3` (tối đa `6` ô), trọn bộ **70 kỹ năng** chuyển thể từ Pockie Ninja sang Tiên Hiệp, quy tắc **Hào Quang → Ký Sinh**, cơ chế cho ăn quay ngẫu nhiên, đặc tả **Auto-Tune Linh Thú**, hợp đồng Lõi ↔ Chiến Đấu ↔ UI và kịch bản kiểm thử lõi.
>
> **Quy định phân tách & bảo vệ lõi (BẮT BUỘC):**
> - **TUYỆT ĐỐI KHÔNG đưa thông tin UI** (bố cục, CSS, màu sắc, hình ảnh, component) vào tệp này. Toàn bộ giao diện Linh Thú nằm trong các tệp mã nguồn UI riêng để dễ cập nhật/thay mới giao diện mà không ảnh hưởng cơ chế lõi.
> - **Phân tách với tài liệu gốc:** Cơ chế võ kỹ nhân vật nằm tại `cores/SKILLS.md`, cốt truyện tại `cores/STORY.md`, quy chuẩn giao diện chung tại `cores/UI_THEME.md`.
> - **Quy tắc Auto-Tune → `PETS.md`:** Sau mỗi lần chạy **Auto-Tune Linh Thú** hội tụ và được áp dụng, **phải cập nhật lại thông số cân bằng vào tệp `PETS.md` này** (kèm bản ghi lịch sử cân bằng ở Mục 9) để game luôn ở trạng thái cân bằng.
> - **Cảnh báo:** Khi chỉnh sửa cơ chế lõi, công thức hoặc danh mục kỹ năng trong tệp này mà không thông qua Auto-Tune, phải hỏi ý kiến người dùng trước.

---

## 1. Tổng Quan 5 Tộc Hệ Hào Quang

| Mã tộc (`PetCategory`) | Tên Tiên Hiệp | Gốc Pockie Ninja | Syn Value | Hào Quang nền tảng | Đặc trưng chiến đấu |
| :--- | :--- | :--- | :---: | :--- | :--- |
| `artificial` | **Khôi Lỗi** | Artificial | `30` | `aura_rebirth` (Luân Hồi Hào Quang) | Thoát hiểm HP `< 20%`, giảm thời gian hiệu ứng xấu, cường hóa Pháp Bảo/Nhẫn Cụ |
| `plant` | **Linh Thực** | Plants | `30` | `aura_bramble` (Kinh Cức Hào Quang) | Phản ST cận chiến, hồi HP theo tỉ lệ, tăng Thủy pháp giảm kháng Hỏa |
| `channeling` | **Dẫn Linh** | Channelling | `40` | `aura_intelligence` (Linh Trí Hào Quang) | Tăng tỉ lệ kích hoạt Trợ Chiến (`Aid`), né ST/tiết kiệm NL, biến ST thành hồi HP |
| `beast` | **Hung Thú** | Beasts | `30` | `aura_slaughter` (Sát Lục Hào Quang) | Tăng Thể Thuật giảm kháng Ảo Thuật, hút máu cận chiến, tăng ST khi có buff lợi |
| `dragon` | **Thần Long** | Dragon | `40` | `aura_holy` (Thánh Long Hào Quang) | Tăng phản kích, giảm ST nhận vào, tăng Phong Ấn đánh đổi tiêu hao NL & ST HP ×5 |

---

## 2. Cơ Chế Tiến Hóa, Phẩm Chất & Mở Ô Kỹ Năng

### 2.1. Công Thức Mở Ô (`Tối đa 6 ô`)

- Khởi tạo ngẫu nhiên số ô mở ban đầu: `baseOpenSlots ∈ {1, 2, 3}`.
- Công thức mở ô theo mức cường hóa (`enhanceLevel` từ `0` đến `18`):
  ```
  openSlots = Math.min(6, baseOpenSlots + Math.floor(enhanceLevel / 3))
  ```
- Mốc `+3 / +6 / +9 / +12 / +15` mỗi mốc mở thêm `+1` ô; đến **`+15`** chắc chắn mở đủ **`6/6` ô**.
- Khi hạ mức cường hóa trong Test Mode khiến ô cuối bị khóa lại, kỹ năng trong ô đó chuyển sang trạng thái **Tạm khóa** (không mất dữ liệu).

### 2.2. Hệ Số Tiến Hóa, Phẩm Chất, Cường Hóa & Syn

| Yếu tố | Giá trị / Mốc | Hệ số nhân chỉ số cộng hưởng Linh Thú |
| :--- | :--- | :---: |
| **Hình Thái 1 (Ấu Thể)** | `+0` → `+8` | `×1.00` |
| **Hình Thái 2 (Thành Trưởng)** | `+9` → `+17` | `×1.18` |
| **Hình Thái 3 (Hoàn Toàn Thể)** | `+18` | `×1.38` |
| **Cường hóa** | Mỗi `+1` | `+2%` (cộng dồn tuyến tính, tối đa `+36%` ở `+18`) |
| **Phẩm chất (`PetQuality`)** | Phàm / Linh / Huyền / Địa / Thiên | `×1.00 / ×1.15 / ×1.30 / ×1.50 / ×1.75` |
| **Giá trị Hợp Thành (`Syn`)** | `Syn 30` / `Syn 40` | `×1.00 / ×1.06` |

**Công thức chỉ số cộng hưởng cho chủ nhân (đã hiệu chỉnh sau Auto-Tune):**
```
totalMult = formMult * (1 + enhanceLevel * 0.02) * qualityMult * synMult * categoryScale
stat_final = round(stat_base * 0.50 * totalMult)
pct_final = round1(pct_base * 0.55 * categoryScale * formBonus)
```
*(Ghi chú: Tốc độ `speedSecBonus` được áp dụng trần an toàn và sàn chiến đấu `1.15s` trong lõi `combat.ts`.)*

---

## 3. Bảng Đầy Đủ 20 Linh Thú (`Base: Hình Thái 1 · +0 · Phẩm Phàm`)

| # | Mã (`id`) | Tên Tiên Hiệp (`Ấu → Trưởng +9 → Toàn Thể +18`) | Gốc Pockie Ninja | Tộc (`category`) | Syn | Tuyệt kỹ Trợ Chiến riêng | HP | NL | Công Min–Max | Giáp | Né% | Chặn% | Chí% | Tốc (`s`) |
| :---: | :--- | :--- | :--- | :--- | :---: | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| 1 | `pet_riceball` | Linh Đoàn → Ngân Đoàn → Thánh Linh Đoàn | Riceball Monster | `artificial` | 30 | `aid_hp_restore` | +170 | +55 | +6–+8 | +26 | +2 | +2 | 0 | -0.02 |
| 2 | `pet_sushi` | Ngọc Quyển → Kim Quyển → Cẩm Bào Ngẫu | Sushi Monster | `artificial` | 30 | — | +155 | +50 | +8–+10 | +30 | +2 | +2 | +1 | -0.03 |
| 3 | `pet_bun` | Bạch Bao → Huyền Bao → Thiên Bao Khôi Lỗi | Bun Monster Fledgling | `artificial` | 30 | — | +180 | +40 | +7–+9 | +34 | +1 | +3 | 0 | -0.02 |
| 4 | `pet_snowman` | Hàn Tuyết → Băng Phách → Tuyệt Vực Tuyết Linh | Snowman Fledgling | `artificial` | 30 | — | +165 | +55 | +7–+10 | +32 | +1 | +3 | 0 | -0.02 |
| 5 | `pet_corn` | Kim Túc Yêu → Hoàng Túc → Thần Túc Yêu Hoàng | Corn Demon Fledgling | `plant` | 30 | `aid_combo` | +135 | +45 | +9–+11 | +20 | +2 | +1 | +2 | -0.04 |
| 6 | `pet_sunflower` | Dương Hoa → Xích Dương Hoa → Thái Dương Tiên Hoa | Sunflower Fledgling | `plant` | 30 | `aid_solar_strike` | +140 | +60 | +7–+10 | +22 | +3 | +1 | +1 | -0.03 |
| 7 | `pet_sweetpotato` | Địa Hoàng → Huyền Hoàng Yêu → Thổ Mạch Yêu Vương | Sweet Potato Demon | `plant` | 30 | `aid_suppression` | +165 | +45 | +7–+9 | +30 | +1 | +2 | 0 | -0.02 |
| 8 | `pet_treant` | Thụ Yêu → Cổ Mộc Yêu → Thái Cổ Thần Mộc | Treant Fledgling | `plant` | 30 | `aid_rooted` | +185 | +50 | +6–+9 | +36 | +1 | +3 | 0 | -0.01 |
| 9 | `pet_maneater` | Thực Nhân Hoa → U Độc Hoa → Huyết Thực Yêu Đế | Maneater Fledgling | `plant` | 30 | `aid_pollen` | +145 | +50 | +9–+12 | +22 | +2 | +1 | +1 | -0.03 |
| 10 | `pet_vulture` | Huyết Ưng → Tử Dực Ưng → Thiên Bằng Huyết Thứu | Vulture Fledgling | `beast` | 30 | `aid_peck` | +120 | +35 | +13–+17 | +18 | +2 | 0 | +3 | -0.05 |
| 11 | `pet_bee` | Độc Phong → Kim Châm Phong → Huyết Độc Phong Hoàng | Stinger Bee Fledgling | `beast` | 30 | `aid_bite` | +105 | +45 | +12–+16 | +14 | +3 | 0 | +2 | -0.06 |
| 12 | `pet_bat` | Huyết Bức → U Minh Bức → Thiên Huyết Dực Vương | Bloodbat Fledgling | `beast` | 30 | `aid_life_leech` | +115 | +40 | +12–+15 | +16 | +3 | 0 | +2 | -0.05 |
| 13 | `pet_rabbit` | Nguyệt Thố → Ngọc Thố Linh → Thái Âm Tiên Thố | Rabbit Fledgling | `beast` | 30 | — | +115 | +50 | +10–+13 | +16 | +4 | 0 | +2 | -0.06 |
| 14 | `pet_reindeer` | Hàn Lộc → Tuyết Sơn Lộc → Cực Quang Thần Lộc | Reindeer Fledgling | `beast` | 30 | — | +140 | +50 | +10–+13 | +24 | +2 | +2 | +1 | -0.04 |
| 15 | `pet_akamaru` | Xích Khuyển → Bạch Nha Khuyển → Thiên Lang Dẫn Linh | Akamaru Young | `channeling` | 40 | — | +125 | +85 | +11–+14 | +20 | +4 | +1 | +2 | -0.05 |
| 16 | `pet_soul` | U Hồn → Minh Hồn Linh → Vãng Sinh Đạo Hồn | Soul Fledgling | `channeling` | 40 | — | +110 | +105 | +10–+13 | +16 | +4 | +1 | +2 | -0.05 |
| 17 | `pet_lily` | Bạch Liên → Thanh Liên Linh → Cửu Phẩm Tiên Liên | Lily Young | `channeling` | 40 | — | +120 | +95 | +9–+12 | +18 | +4 | +1 | +2 | -0.04 |
| 18 | `pet_toadling` | Kim Thiềm → Ngọc Thiềm → Tam Túc Thần Thiềm | Toadling | `channeling` | 40 | — | +135 | +90 | +10–+13 | +24 | +3 | +2 | +1 | -0.04 |
| 19 | `pet_frostdragon` | Băng Sương Long → Hàn Uyên Long → Thái Cổ Băng Long | Frostbore Dragon | `dragon` | 40 | `aid_icy_breath` | +175 | +70 | +12–+15 | +34 | +1 | +4 | +2 | -0.04 |
| 20 | `pet_darkwing` | Hắc Dực Long → Ám Ảnh Ma Long → Hỗn Độn Diệt Long | DarkWing | `dragon` | 40 | `aid_icy_breath` | +160 | +65 | +14–+18 | +28 | +2 | +3 | +3 | -0.05 |

---

## 4. Quy Tắc Kỹ Năng & Bộ Phân Giải Luật (Resolver)

1. **Giới hạn học theo tộc & loài:**
   - Hào Quang/Ký Sinh tộc: chỉ Linh Thú đúng `category` mới học được trong bể quay ngẫu nhiên.
   - 4 Ký Sinh chung (`para_antibody`, `para_sober`, `para_bless`, `para_remove_seal`): mọi Linh Thú đều học được.
   - Trợ Chiến loài: chỉ đúng loài (`allowedSpecies`) mới học được; riêng `channeling` không có tuyệt kỹ loài.
   - Bị Động độc quyền tộc: chỉ đúng `category` mới học được.
2. **Điều kiện Hào Quang → Ký Sinh:**
   - Ký Sinh tộc chỉ kích hoạt khi có Hào Quang cùng hệ ở ô đang **Mở**.
   - 4 Ký Sinh chung kích hoạt khi có **bất kỳ** Hào Quang nào đang hiệu lực.
   - Nếu tồn tại nhiều Hào Quang cùng hệ trên 1 Linh Thú, **chỉ bậc cao nhất (`Thượng > Trung > Sơ`) có hiệu lực**; các bậc thấp hơn được đánh dấu **Bị Ghi Đè**.
3. **Điều kiện chéo `Trợ Công → Hàn Tức`:**
   - `aid_icy_breath` (*Hàn Tức*) chỉ kích hoạt khi Linh Thú có trang bị `aid_attack` (*Trợ Công*) ở ô đang mở.
4. **Cộng dồn chỉ số Bị Động:**
   - Quy đổi điểm phẳng từ Pockie Ninja bằng `pointsPerPercent = 16` cho các chỉ số `%` (`Hit`, `Crit`, `Pierce`, `Block`), và tỉ lệ hài hòa với `BASE_LV1_STATS` cho các chỉ số phẳng (`HP`, `Giáp`, `Phá giáp`, `Nguyên lực`, `Công`).

---

## 5. Từ Điển Đầy Đủ 70 Kỹ Năng Linh Thú

### 5.1. Nhóm A — 24 Kỹ Năng Hào Quang & Ký Sinh (`Aura` & `Parasitic`)

<!-- AUTOTUNE_AURA_TABLE_START -->
| # | Mã (`id`) | Tên Tiên Hiệp | Gốc Pockie Ninja | Hệ | Loại | Điều kiện | Sơ | Trung | Thượng | Đánh đổi / Ghi chú |
| :---: | :--- | :--- | :--- | :--- | :--- | :--- | :---: | :---: | :---: | :--- |
| 1 | `aura_rebirth` | Luân Hồi Hào Quang | Elementary Rebirth Aura | `artificial` | Aura | — | 1 | 2 | 3 | Mở khóa Ký Sinh Khôi Lỗi |
| 2 | `para_sacrifice` | Hiến Tế | Sacrifice | `artificial` | Parasitic | `aura_rebirth` | 8% | 11% | 14% | HP < 20% hồi HP tối đa (1 lần/trận) |
| 3 | `para_exorcism` | Khu Tà | Exorcism | `artificial` | Parasitic | `aura_rebirth` | 9% | 12% | 15% | Giảm thời gian hiệu ứng bất lợi |
| 4 | `para_puppeteer` | Khôi Lỗi Thuật | Pupeteer | `artificial` | Parasitic | `aura_rebirth` | 3% | 4% | 5% | +ST Nhẫn Cụ, giảm hồi phục gấp 5× |
| 5 | `aura_bramble` | Kinh Cức Hào Quang | Elementary Bramble Aura | `plant` | Aura | — | 1 | 2 | 3 | Mở khóa Ký Sinh Linh Thực |
| 6 | `para_chill_ripple` | Hàn Ba | Chill Ripple | `plant` | Parasitic | `aura_bramble` | 3% | 4% | 5% | +ST Thủy, giảm kháng Hỏa cùng % |
| 7 | `para_spine_prot` | Kinh Cức Giáp | Spine Protection | `plant` | Parasitic | `aura_bramble` | 3% | 4% | 5% | Phản ST cận chiến |
| 8 | `para_photosynthesis` | Quang Hợp Sinh Cơ | Photosynthesis | `plant` | Parasitic | `aura_bramble` | 3% | 4% | 5% | 20% hồi HP (tối đa 3 lần/trận) |
| 9 | `aura_intelligence` | Linh Trí Hào Quang | Elementary Intelligence Aura | `channeling` | Aura | — | 1 | 2 | 3 | Mở khóa Ký Sinh Dẫn Linh |
| 10 | `para_perception` | Linh Giác Thấu Thị | Perception | `channeling` | Parasitic | `aura_intelligence` | 12% | 16% | 20% | Tăng tỉ lệ kích hoạt Trợ Chiến (`Aid`) |
| 11 | `para_mysterious_tech` | Huyền Ảo Bí Pháp | Mysterious Technique | `channeling` | Parasitic | `aura_intelligence` | 9% | 12% | 15% | Miễn NL hoặc né ST HP |
| 12 | `para_momentary_rec` | Hồi Quang Phản Chiếu | Momentary Recovery Before Death | `channeling` | Parasitic | `aura_intelligence` | 3% | 4% | 5% | Chuyển ST thành hồi HP, tối đa 2 lần |
| 13 | `aura_slaughter` | Sát Lục Hào Quang | Elementary Slaughter Aura | `beast` | Aura | — | 1 | 2 | 3 | Mở khóa Ký Sinh Hung Thú |
| 14 | `para_melee` | Thể Phách Cuồng Chiến | Melee | `beast` | Parasitic | `aura_slaughter` | 3% | 4% | 5% | +ST Thể Thuật, giảm kháng Ảo cùng % |
| 15 | `para_blood_curse` | Huyết Chú | Blood Curse | `beast` | Parasitic | `aura_slaughter` | 3% | 4% | 5% | Cận chiến hút HP theo ST |
| 16 | `para_excited` | Hưng Phấn | Excited | `beast` | Parasitic | `aura_slaughter` | 3% | 4% | 5% | +ST khi đang có buff lợi |
| 17 | `aura_holy` | Thánh Long Hào Quang | Elementary Holy Aura | `dragon` | Aura | — | 1 | 2 | 3 | Mở khóa Ký Sinh Thần Long |
| 18 | `para_inviolable` | Bất Khả Xâm Phạm | Inviolable | `dragon` | Parasitic | `aura_holy` | 6% | 8% | 10% | Tăng tỉ lệ phản kích |
| 19 | `para_dragon_blood` | Long Huyết | Dragon Blood | `dragon` | Parasitic | `aura_holy` | 3% | 4% | 5% | Giảm ST nhận vào |
| 20 | `para_divine_mark` | Thần Ấn | Divine Mark | `dragon` | Parasitic | `aura_holy` | 3% | 4% | 5% | +ST Phong Ấn, tăng NL & ST HP gấp 5× |
| 21 | `para_antibody` | Kháng Thể | Antibody | `all` | Parasitic | `ANY_AURA` | 10% | 15% | 20% | Giảm thời gian Độc / Bệnh |
| 22 | `para_sober` | Thanh Tỉnh | Sober | `all` | Parasitic | `ANY_AURA` | 10% | 15% | 20% | Giảm thời gian Ảo / Tinh Thần |
| 23 | `para_bless` | Chúc Phúc | Bless | `all` | Parasitic | `ANY_AURA` | 10% | 15% | 20% | Tăng thời gian buff lợi |
| 24 | `para_remove_seal` | Giải Ấn | Remove Seal | `all` | Parasitic | `ANY_AURA` | 10% | 15% | 20% | Giảm thời gian Phong Ấn |
<!-- AUTOTUNE_AURA_TABLE_END -->

### 5.2. Nhóm B — 17 Kỹ Năng Trợ Chiến (`Aid`)

<!-- AUTOTUNE_AID_TABLE_START -->
| # | Mã (`id`) | Tên Tiên Hiệp | Gốc Pockie Ninja | Phạm vi | Điều kiện | Tỉ lệ (%) | Hệ số (%) | Ghi chú hiệu ứng |
| :---: | :--- | :--- | :--- | :--- | :--- | :---: | :---: | :--- |
| 25 | `aid_block` | Đỡ Đòn | Block | `all` | — | 10% | 45% | Chủ bị đánh: Linh Thú đỡ giảm ST |
| 26 | `aid_attack` | Trợ Công | Attack | `all` | — | 15% | 42% | Chủ đánh: tung đòn phụ = % Công chủ |
| 27 | `aid_counter` | Phản Kích | Counter Attack | `all` | — | 10% | 55% | Cơ hội phản công khi Linh Thú đỡ đòn |
| 28 | `aid_loyalty` | Tuyệt Đối Trung Thành | Absolute Loyalty | `all` | — | 100% | 8% | +tỉ lệ kích hoạt Trợ Chiến phe ta |
| 29 | `aid_repress` | Áp Chế | Repress | `all` | — | 100% | 8% | -tỉ lệ kích hoạt Trợ Chiến địch |
| 30 | `aid_fortune` | Cát Vận | Fortune | `all` | — | 100% | 8% | +tỉ lệ hiệu ứng đặc biệt khi Trợ Công |
| 31 | `aid_misfortune` | Ách Vận | Misfortune | `all` | — | 100% | 8% | -tỉ lệ hiệu ứng đặc biệt của địch |
| 32 | `aid_pollen` | Độc Phấn | Pollen | `pet_maneater` | Đúng loài | 100% | 12% | Giảm Công địch khi vào trận |
| 33 | `aid_combo` | Liên Kích | Combo | `pet_corn` | Đúng loài | 17% | 55% | Chủ đánh: đánh phụ 2 lần |
| 34 | `aid_life_leech` | Hút Huyết | Life Leech Skill | `pet_bat` | Đúng loài | 19% | 50% | Đòn phụ & hút 50% ST thành HP |
| 35 | `aid_rooted` | Triền Căn | Rooted | `pet_treant` | Đúng loài | 12% | 80% | Trói chân địch 1 lượt (`~3s`) |
| 36 | `aid_peck` | Mổ Rách | Peck | `pet_vulture` | Đúng loài | 21% | 3% | Gây Xuất Huyết (DoT) |
| 37 | `aid_bite` | Châm Độc | Bite | `pet_bee` | Đúng loài | 11% | 3% | Đòn phụ & trúng Độc |
| 38 | `aid_solar_strike` | Quang Kích | Solar Strike | `pet_sunflower` | Đúng loài | 100% | 0.5% | Đầu trận giảm Chính xác địch (`8đ` gốc) |
| 39 | `aid_suppression` | Chấn Áp | Suppression | `pet_sweetpotato` | Đúng loài | 12% | 80% | Làm Choáng địch 1 lượt (`~3s`) |
| 40 | `aid_hp_restore` | Hồi Huyết | HP Restore | `pet_riceball` | Đúng loài | 7% | 6% | Chủ bị đánh: hồi % HP tối đa |
| 41 | `aid_icy_breath` | Hàn Tức | Icy Breath | `pet_frostdragon, pet_darkwing` | Cần `aid_attack` | 16% | 65% | Đóng băng 3s (CD 30s) |
<!-- AUTOTUNE_AID_TABLE_END -->

### 5.3. Nhóm C — 29 Kỹ Năng Bị Động (`Passive` — Kèm Gốc & Quy Đổi)

<!-- AUTOTUNE_PASSIVE_TABLE_START -->
| # | Mã (`id`) | Tên Tiên Hiệp | Gốc Pockie Ninja | Phạm vi | Gốc (Pockie) | Chỉ số cộng | Giá trị quy đổi |
| :---: | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| 42 | `pas_fence_sitter` | Cố Bản Bồi Nguyên | Fence Sitter | `plant` | +72 Thể chất | `maxHp` | +180 |
| 43 | `pas_barks_armor` | Mộc Bì Giáp | Barks Armor | `plant` | +80 Phòng thủ | `armor` | +45 |
| 44 | `pas_dragonscale` | Long Lân | Dragonscale | `dragon` | +100 Phòng thủ | `armor` | +56 |
| 45 | `pas_dragonmight` | Long Uy | Dragonmight | `dragon` | +86 HP | `maxHp` | +172 |
| 46 | `pas_dragon_wing` | Long Dực | Dragon Wing | `dragon` | +67 Chặn | `blockPct` | +4.2% |
| 47 | `pas_armor_corrosion` | Phá Giáp Long Tức | Armor Corrosion | `dragon` | +89 Phá giáp | `armorBreak` | +52 |
| 48 | `pas_false_tooth` | Liệt Nha | False Tooth | `beast` | +18 Công min | `atkMin` | +18 |
| 49 | `pas_natural_enemy` | Thiên Địch | Natural Enemy | `beast` | +48 Chí mạng | `critPct` | +3.0% |
| 50 | `pas_xray_vision` | Thấu Thị Chi Nhãn | X-ray Vision | `channeling` | +100 Xuyên chặn | `piercePct` | +6.3% |
| 51 | `pas_sharpness` | Thần Tốc | Sharpness | `all` | +5% Tốc | `speedPct` | +5% |
| 52 | `pas_sharpness_e` | Thần Tốc [E] | Sharpness[E] | `all` | +10% Tốc | `speedPct` | +10% |
| 53 | `pas_ferocious` | Hung Hãn | Ferocious | `all` | +5% Công | `atkPct` | +5% |
| 54 | `pas_ferocious_e` | Hung Hãn [E] | Ferocious[E] | `all` | +10% Công | `atkPct` | +10% |
| 55 | `pas_vision` | Ưng Nhãn | Vision | `all` | +29 Chính xác | `hitPct` | +1.8% |
| 56 | `pas_vision_e` | Ưng Nhãn [E] | Vision[E] | `all` | +58 Chính xác | `hitPct` | +3.6% |
| 57 | `pas_strong` | Cường Lực | Strong | `all` | +6 Công max | `atkMax` | +6 |
| 58 | `pas_dash` | Đột Kích | Dash | `all` | +68 Phá giáp | `armorBreak` | +40 |
| 59 | `pas_rampage` | Cuồng Bạo | Rampage | `all` | +17 Chí mạng | `critPct` | +1.1% |
| 60 | `pas_rampage_e` | Cuồng Bạo [E] | Rampage[E] | `all` | +34 Chí mạng | `critPct` | +2.1% |
| 61 | `pas_sagacity` | Minh Trí | Sagacity | `all` | +50 Chakra | `maxChakra` | +50 |
| 62 | `pas_sharp_claws` | Lợi Trảo | Sharp Claws | `all` | +29 Xuyên chặn | `piercePct` | +1.8% |
| 63 | `pas_disarm` | Giải Giáp | Disarm | `all` | +51 Phá giáp | `armorBreak` | +30 |
| 64 | `pas_sand_bag` | Thiết Cốt | Sand Bag | `all` | +25 HP | `maxHp` | +50 |
| 65 | `pas_sand_bag_e` | Thiết Cốt [E] | Sand Bag[E] | `all` | +50 HP | `maxHp` | +100 |
| 66 | `pas_thick_skin` | Hậu Bì | Thick Skin | `all` | +29 Phòng thủ | `armor` | +18 |
| 67 | `pas_thick_skin_e` | Hậu Bì [E] | Thick Skin[E] | `all` | +58 Phòng thủ | `armor` | +36 |
| 68 | `pas_vivacious` | Sinh Cơ | Vivacious | `all` | +5% HP | `hpPct` | +5% |
| 69 | `pas_vivacious_e` | Sinh Cơ [E] | Vivacious[E] | `all` | +10% HP | `hpPct` | +10% |
| 70 | `pas_withstand` | Bất Khuất | Withstand | `all` | +19 Chặn | `blockPct` | +1.2% |
<!-- AUTOTUNE_PASSIVE_TABLE_END -->

---

## 6. Cơ Chế Cho Ăn Học & Nâng Bậc Kỹ Năng

- **Linh Đan Hạ Phẩm:** Học ngẫu nhiên kỹ năng hợp lệ (tộc/loài/chung); tỉ lệ bậc `Sơ 85% / Trung 15% / Thượng 0%`.
- **Linh Đan Trung Phẩm:** Ưu tiên mở ô trống, tỉ lệ bậc `Sơ 50% / Trung 42% / Thượng 8%`.
- **Linh Đan Thượng Phẩm:** Tăng cơ hội nâng bậc kỹ năng sẵn có, tỉ lệ bậc `Sơ 15% / Trung 50% / Thượng 35%`.
- Nếu còn ô đang **Mở** và trống: ưu tiên lấp ô trống trước.
- Nếu đã đầy ô mở: 50% nâng bậc kỹ năng trùng (nếu chưa Thượng) hoặc 50% ghi đè một ô mở ngẫu nhiên.

---

## 7. Đặc Tả Động Cơ Auto-Tune Linh Thú

- **Ma trận kiểm thử:** 5 tộc đại diện (`pet_riceball`, `pet_maneater`, `pet_vulture`, `pet_soul`, `pet_frostdragon`) × các build nhân vật chuẩn (`BUILD_PRESETS` không stress) × `BOSS_PRESETS[0]`, ở cả 3 hình thái `+0 / +9 / +18`.
- **Ngưỡng mục tiêu:**
  - `Delta Win Rate` (Có Linh Thú − Không Linh Thú): **`+8%` → `+18%`** (tốt nhất quanh `+12%`).
  - Độ lệch giữa 5 tộc Hào Quang (bao gồm nhóm `Syn 30` và `Syn 40`): **`≤ ±6%`**.
  - Không có kỹ năng `Ký Sinh` / `Trợ Chiến` đơn lẻ vượt **`30%`** tổng sản lượng (ST + hồi máu).
- **Biến số tinh chỉnh an toàn:**
  - Hệ số sức mạnh tộc (`categoryScale` biên `0.60 → 1.40`, bước `±0.08`).
  - Thông số `Aid` (`procChance` & `effectValue`) và `Parasitic` (biên an toàn ±50%).
- **Hội tụ & Rollback:** Tối đa `N` vòng lặp, lưu bản chụp trước Auto-Tune (`preAutoTune`), cho phép hoàn tác từng bước hoặc hoàn tác toàn bộ.
- **Đồng bộ bắt buộc:** Xuất khối Markdown cập nhật thẳng cho `PETS.md` (Mục 5 & Mục 9).

---

## 8. Chiến Lược Kiểm Thử & Bộ Test (Test Strategy & Test Suites)

### 8.1. Mục Tiêu & Nguyên Tắc
- **Không hồi quy (Zero-Regression):** Trận không mang Linh Thú (`playerPetLoadout = null`) giữ nguyên hành vi và không sinh `petSummary`.
- **Hợp lệ cơ chế (Structural Legality):** Toàn bộ quy tắc mở ô `+3`, ghi đè Hào Quang, phong ấn Ký Sinh, phụ thuộc chéo và quay Linh Đan phải vượt qua 100% assertion trước khi cân bằng.
- **Tác động thực chiến rõ rệt (Synergy Impact):** Với tổ hợp Linh Thú đúng hệ (cùng hướng build của nhân vật chính), tỉ lệ thắng phải tăng có ý nghĩa thống kê (`Delta WR > 0%`, `avgProcs > 0`) qua mô phỏng tối thiểu `N = 200` trận/cặp đấu ở preset `balanced`.
- **Nhận diện biên (Edge Cases):** Ghi nhận rõ các build cực đoan thiếu sát thương (vd `stress_shield_wall` chỉ có `47–58 ATK`) so với boss máu dày để tránh hiểu nhầm lỗi kỹ năng Linh Thú.

### 8.2. Suite A — Kiểm Thử Đơn Vị Lõi (Core Resolver & Runtime Assertions)

| ID | Kịch bản kiểm thử | Điều kiện đạt (Pass Criteria) | Trạng thái |
| :--- | :--- | :--- | :---: |
| `A1` | Tiến độ mở ô với `baseOpenSlots = 1` ở các mốc `+0/+2/+3/+5/+6/+9/+12/+15/+18` | `openSlots` trả về đúng `1,1,2,2,3,4,5,6,6` | PASS |
| `A2` | Hạ cường hóa từ cao xuống thấp khi đã lắp kỹ năng ở ô 2–4 | Ô vượt giới hạn chuyển `locked`, dữ liệu `skillId` vẫn bảo toàn | PASS |
| `A3` | Chồng 2 Hào Quang cùng hệ (`aura_bramble` Sơ + Thượng) | Chỉ `Thượng` kích hoạt (`active`), `Sơ` bị `suppressed` | PASS |
| `A4` | Ký Sinh cần Hào Quang riêng (`para_sacrifice`) và `ANY_AURA` (`para_antibody`) | Thiếu Hào Quang → `dormant`; đủ Hào Quang → `active` | PASS |
| `A5` | Phụ thuộc chéo `aid_attack → aid_icy_breath` | Thiếu `aid_attack` → `dormant`; có `aid_attack` → `active` | PASS |
| `A6` | Quay Linh Đan Thượng Phẩm `1.000` lượt (200 lượt × 5 tộc đại diện) | 0 kỹ năng sai tộc hoặc sai `allowedSpecies` | PASS |
| `A7` | Linh Thú mặc định (`pet_riceball` trong `createDefaultPetRoster`) | `baseOpenSlots = 3`, đủ 3 kỹ năng khởi đầu ở trạng thái `active` | PASS |
| `A8` | Không mang Linh Thú (`null`) & phiên đấu live có Linh Thú | `null` không có `petSummary`; có pet phát sinh `petActed = true`, tag log `LINH THÚ`, và callout kỹ năng | PASS |

### 8.3. Suite B — Ma Trận Phối Hợp 4 Hệ (`N = 200` trận/cặp, `FORMULA_PRESETS.balanced`)

> Quy ước bộ kỹ năng test: các Linh Thú tiến hóa mẫu ở mốc `+9` (phẩm `huyen`, `baseOpenSlots = 3`, bậc `Trung`), kiểm chứng không có ô `dormant/wrong_category` trước khi chạy mô phỏng.

| ID | Hệ phối hợp (Nhân vật + Linh Thú) | Boss đối chiếu | Không Pet | Có Pet | Delta WR | Procs TB | ST / Hồi / Phản / Chặn TB | Kết quả |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `B0` | Khởi đầu: `balanced_wanderer` + **Linh Đoàn +0** (3 ô mặc định) | Hậu Sơn Yêu Vương | 65.0% | 90.5% | **+25.5%** | 2.1 | 0 / 246 / 0 / 0 | PASS |
| `B1a` | Hệ Né: `stress_full_dodge` + **U Hồn +9** (`aura_intelligence`, `para_mysterious_tech`, `para_perception`, `aid_block`, `pas_vision_e`, `pas_dash`) | Hậu Sơn Yêu Vương | 0.5% | 28.0% | **+27.5%** | 4.0 | 0 / 0 / 0 / 399 | PASS |
| `B1b` | Tốc/Né: `speed_combo` + **U Hồn +9** (như `B1a`) | Hậu Sơn Yêu Vương | 1.5% | 4.0% | **+2.5%** | 2.4 | 0 / 0 / 0 / 258 | PASS |
| `B2` | Bạo Kích: `burst_punisher` + **Huyết Ưng +9** (`aura_slaughter`, `para_excited`, `aid_attack`, `aid_peck`, `pas_sharpness_e`, `pas_ferocious_e`) | Hậu Sơn Yêu Vương | 4.0% | 35.5% | **+31.5%** | 3.7 | 351 / 0 / 0 / 0 | PASS |
| `B3a` | Hệ Tốc: `speed_combo` + **Độc Phong +9** (`aura_slaughter`, `para_blood_curse`, `aid_bite`, `aid_loyalty`, `pas_dash`, `pas_rampage_e`) | Hậu Sơn Yêu Vương | 1.0% | 25.0% | **+24.0%** | 31.3 | 248 / 76 / 0 / 0 | PASS |
| `B3b` | Hệ Tốc + Hút Huyết: `speed_combo` + **Huyết Dơi +9** (`aid_life_leech` thay `aid_bite`) | Hậu Sơn Yêu Vương | 1.0% | 9.5% | **+8.5%** | 32.7 | 227 / 195 / 0 / 0 | PASS |
| `B3c` | Hệ Tốc: `speed_combo` + **Độc Phong +9** (như `B3a`) | Huyết Ảnh Sát Ma | 17.5% | 72.0% | **+54.5%** | 18.9 | 148 / 53 / 0 / 0 | PASS |
| `B4a` | Tank + Phản/Counter: `stress_shield_wall` + **Băng Sương Long +9** (`aura_holy`, `para_inviolable`, `aid_block`, `aid_counter`, `pas_dragonscale`, `pas_thick_skin_e`) | Huyết Ảnh Sát Ma | 0.0% | 25.0% | **+25.0%** | 7.0 | 74 / 0 / 74 / 97 | PASS |
| `B4b` | Cân Bằng + Phản/Counter: `balanced_wanderer` + **Cổ Mộc Yêu +9** (`aura_bramble`, `para_spine_prot`, `aid_block`, `aid_counter`, `pas_barks_armor`, `pas_thick_skin_e`) | Hậu Sơn Yêu Vương | 66.0% | 95.0% | **+29.0%** | 13.5 | 51 / 0 / 51 / 69 | PASS |
| `B4d` | DoT Control + Hồi Máu: `dot_control` + **Linh Đoàn +9** (`aura_rebirth`, `para_sacrifice`, `aid_hp_restore`, `aid_loyalty`, `pas_sand_bag_e`, `pas_vivacious_e`) | Hậu Sơn Yêu Vương | 13.5% | 70.0% | **+56.5%** | 3.7 | 0 / 673 / 0 / 0 | PASS |
| `B4c` | *[Edge]* Tank + Hồi Máu: `stress_shield_wall` + **Linh Đoàn +9** | Huyết Ảnh Sát Ma | 0.5% | 0.5% | +0.0% | 5.7 | 0 / 966 / 0 / 0 | NOTE |
| `B4e` | *[Edge]* Tank + Phản/Counter: `stress_shield_wall` + **Băng Sương Long +9** | Hậu Sơn Yêu Vương | 0.0% | 0.0% | +0.0% | 5.9 | 67 / 0 / 67 / 46 | NOTE |

- **Ghi chú phân tích `B4c` / `B4e`:** Build `stress_shield_wall` chỉ có `47–58 ATK` và không mang DoT. Khi kết hợp pet Hồi Máu (`+966 HP`), nhân vật sống dai trọn `180s` (hết giờ/hòa) nhưng không đủ sát thương kết liễu boss máu dày (`3200–4600 HP`). Khi chuyển sang đối thủ máu mỏng công cao với pet Phản/Counter (`B4a`), hoặc nhân vật có DoT/ATK chuẩn (`B4b`, `B4d`), tỉ lệ thắng tăng mạnh (`+25%` đến `+56.5%`).
- **Lưu ý dữ liệu cũ (`localStorage`):** Các bản lưu `mong_dao_pet_roster` cũ được khởi tạo trước bản sửa có thể đang giữ `baseOpenSlots = 1` ở `pet_riceball` khiến `para_sacrifice` và `aid_hp_restore` bị khóa. Cần đặt lại `baseOpenSlots = 3` (hoặc reset roster mẫu) để khớp chuẩn khởi đầu.

### 8.4. Suite C — Cổng Cân Bằng & Định Hướng Mở Rộng (Regression & Balance Gates)
- Chạy lại **Suite A** mỗi khi chỉnh `src/engine/petResolver.ts`, `src/data/pets.ts` hoặc công thức `src/engine/combat.ts`.
- Chạy lại **Suite B** sau mỗi đợt Auto-Tune hoặc khi bổ sung loài/kỹ năng mới; nếu `B1–B4` xuất hiện cặp `Delta WR > +60%` ở `+9` trên boss chuẩn `boss_yeu_vuong`, cần xem xét siết lại kỹ năng ngoại lệ (`para_sacrifice`, `aid_bite`, `aid_hp_restore`) hoặc hệ số tộc.
- **Định hướng mở rộng test sau này:**
  - Bổ sung kiểm thử ở mốc **`+18` (Hoàn Toàn Thể)** đối chiếu với `+0` và `+9` để đảm bảo đường cong tiến hóa không nhảy vọt bất thường.
  - Bổ sung kiểm thử đối kháng với `boss_reflect` (Huyền Âm Gai Giáp) và `boss_speed_dodge` (Thanh Phong Ảnh Yêu) cho các build khắc chế.
  - Tách các test Suite A/B thành script CI độc lập khi cần chạy hồi quy tự động.

---

## 9. Lịch Sử Cân Bằng Auto-Tune

<!-- AUTOTUNE_HISTORY_START -->
### Phiên cân bằng #1 — Đã hội tụ (`converged: true`, 6 vòng, 40 trận/build)

- **Delta trung bình:** `+17.9%` → **`+13.9%`** *(mục tiêu `+8%` → `+18%`)*
- **Biên độ chênh lệch giữa 5 tộc:** `10.0%` → **`5.6%`** *(mục tiêu `≤ 6%`)*
- **Điều chỉnh gốc đã áp dụng:** `formMult` `1.00 / 1.18 / 1.38`, `enhanceMult` `+2%/cấp`, `statBaseFactor = 0.50`, `pctBaseFactor = 0.55`, `synMult` `1.00 / 1.06`, `para_sacrifice` (`8/11/14%`), `aid_attack` (`15% / 42-48-55%`), `aid_hp_restore` (`7% / 6-7.5-9%`), `aid_icy_breath` (`16% / 65-75-85%`).

| Tộc | Syn | Mẫu | Không Pet | Có Pet | Delta | ST / Hồi TB | Hệ số Cũ → Mới | Đánh giá |
| :--- | :---: | :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| Khôi Lỗi (`artificial`) | 30 | Linh Đoàn | 20.0% | 31.9% | **+11.9%** | 0 / 222 | `×1.00 → ×0.57` | Đạt |
| Linh Thực (`plant`) | 30 | Thực Nhân Hoa | 20.0% | 33.8% | **+13.8%** | 24 / 0 | `×1.00 → ×0.87` | Đạt |
| Dẫn Linh (`channeling`) | 40 | U Hồn | 20.0% | 37.5% | **+17.5%** | 218 / 0 | `×1.00 → ×0.84` | Đạt |
| Hung Thú (`beast`) | 30 | Huyết Ưng | 20.0% | 33.1% | **+13.1%** | 371 / 54 | `×1.00 → ×0.74` | Đạt |
| Thần Long (`dragon`) | 40 | Băng Sương Long | 20.0% | 33.1% | **+13.1%** | 139 / 0 | `×1.00 → ×0.65` | Đạt |

### Phiên cân bằng #2 — Đã hội tụ (`converged: true`, 7 vòng, 120 trận/build + kiểm soát ngoại lệ loài)

- **Delta trung bình:** `+16.7%` → **`+11.5%` – `+14.4%`** *(mục tiêu `+8%` → `+18%`, lý tưởng quanh `+12%`)*
- **Biên độ chênh lệch giữa 5 tộc:** **`5.0%` – `5.9%`** *(mục tiêu `≤ 6%`)*
- **Tinh chỉnh Auto-Tune đã áp dụng:** `channeling` (`×0.84 → ×0.76`), `beast` (`×0.74 → ×0.66`); cân bằng ngoại lệ kỹ năng Trợ Chiến loài: `aid_rooted` (`16% / 100–120%` → `12% / 80–100%`), `aid_suppression` (`16% / 100–120%` → `12% / 80–100%`), `aid_bite` (`21%` → `11%`).

| Tộc | Syn | Mẫu | Không Pet | Có Pet | Delta | ST / Hồi TB | Hệ số Cũ → Mới | Đánh giá |
| :--- | :---: | :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| Khôi Lỗi (`artificial`) | 30 | Linh Đoàn | 21.6% | 32.0% | **+10.4%** | 0 / 229 | `×0.57 → ×0.57` | Đạt |
| Linh Thực (`plant`) | 30 | Thực Nhân Hoa | 21.6% | 31.3% | **+9.7%** | 23 / 0 | `×0.87 → ×0.87` | Đạt |
| Dẫn Linh (`channeling`) | 40 | U Hồn | 21.6% | 32.5% | **+10.9%** | 189 / 0 | `×0.84 → ×0.76` | Đạt |
| Hung Thú (`beast`) | 30 | Huyết Ưng | 21.6% | 36.3% | **+14.7%** | 340 / 49 | `×0.74 → ×0.66` | Đạt |
| Thần Long (`dragon`) | 40 | Băng Sương Long | 21.6% | 33.5% | **+11.9%** | 134 / 0 | `×0.65 → ×0.65` | Đạt |
<!-- AUTOTUNE_HISTORY_END -->
