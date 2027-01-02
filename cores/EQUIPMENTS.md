# Mộng Đạo Giới — Tài Liệu Đơn Nguồn Lõi Trang Bị (EQUIPMENTS.md)

> **Mục đích:** Tài liệu đơn nguồn (single source of truth) chứa **toàn bộ dữ liệu lõi** của hệ thống **Vũ khí & Phòng cụ / Mũ** trong **Mộng Đạo Giới**: 48 vũ khí (16 `sharp` / Kiếm–Đao, 16 `blunt` / Chùy–Búa, 16 `fist` / Quyền–Trảo), 7 mũ hộ đầu (`helm`), hệ thống **phẩm cấp & dòng thuộc tính ngẫu nhiên (`1–6` dòng)** (vũ khí chỉ nhận thuộc tính **tấn công**, áo giáp/mũ chỉ nhận thuộc tính **phòng thủ**), cơ chế cường hóa, hệ số cân bằng **Fine-Tune** và hợp đồng cộng chỉ số Lõi ↔ Chiến Đấu.
>
> **Quy định phân tách & bảo vệ lõi (BẮT BUỘC):**
> - **TUYỆT ĐỐI KHÔNG đưa thông tin UI** (bố cục, CSS, màu sắc, hình ảnh hiển thị, component) vào tệp này. Toàn bộ giao diện trang bị nằm trong mã nguồn UI riêng để dễ thay mới giao diện mà không ảnh hưởng cơ chế lõi.
> - **Phân tách với tài liệu gốc:** Cơ chế võ kỹ nhân vật nằm tại `cores/SKILLS.md`, linh thú tại `cores/PETS.md`, cốt truyện tại `cores/STORY.md`, quy chuẩn giao diện chung tại `cores/UI_THEME.md`.
> - **Quy tắc Fine-Tune → `EQUIPMENTS.md`:** Sau mỗi lần chạy `npm run finetune` / `npm run finetune:check` hội tụ, cập nhật lại hệ số cân bằng trong khối `EQUIPMENT_SCALES_START`..`EQUIPMENT_SCALES_END`.
> - **Bảo toàn số liệu gốc:** Giữ nguyên toàn bộ `Level`, `Attack Min–Max`, `Defense` và mô tả gốc (`Description`). Hai vũ khí `blunt` Lv.71 / Lv.76 chưa có tên gốc và mô tả `GoldBack Saber` (Lv.76 `sharp`) được ghi chú đúng trạng thái chưa rõ, không tự bịa thêm văn bản gốc.

---

## 1. Tổng Quan Phân Loại & Ô Trang Bị

| Ô trang bị (`EquipmentSlot`) | Phân loại (`category` / `slot`) | Số lượng | Chỉ số cộng trực tiếp |
| :--- | :--- | :---: | :--- |
| `weapon` (Vũ khí) | `sharp` (Kiếm / Đao) | 16 | `atkMin`, `atkMax` |
| `weapon` (Vũ khí) | `blunt` (Chùy / Gậy / Búa) | 16 | `atkMin`, `atkMax` |
| `weapon` (Vũ khí) | `fist` (Quyền / Trảo) | 16 | `atkMin`, `atkMax` |
| `helm` (Mũ / Hộ đầu) | `helm` (Giáp đầu) | 7 | `armor` (`Defense`) |
| `ring` (Nhẫn) | `ring` (Trang sức) | 7 | `1–2` dòng thuộc tính ngẫu nhiên |
| `necklace` (Dây chuyền) | `necklace` (Trang sức) | 7 | `1–2` dòng thuộc tính ngẫu nhiên |

- Mỗi nhân vật (Phe ta / Đối thủ) trang bị tối đa **1 Vũ khí (`weapon`)**, **1 Mũ (`helm`)**, **1 Nhẫn (`ring`)** và **1 Dây chuyền (`necklace`)**.
- Chỉ số gốc của vũ khí/mũ khớp **1:1** với bảng wiki ở mức cường hóa **`+0`** (`enhanceLevel = 0`). Nhẫn và dây chuyền không có chỉ số gốc cố định ngoài **`1–2` dòng thuộc tính**.

---

## 2. Cơ Chế Cường Hóa (`Enhance Level: +0 → +12`)

- Tùy chọn nâng cấp từ **`+0`** đến **`+12`** (mặc định **`+0`**).
- Hệ số nhân tuyến tính:
  ```
  enhanceMult(level) = 1 + clamp(level, 0, 12) * 0.05
  ```
  *(Mỗi cấp cường hóa tăng **+5%** chỉ số cơ bản của trang bị đó; tối đa **×1.60** ở **`+12`**.)*
- Công thức chỉ số cộng cuối cùng:
  ```
  bonusAtkMin = round(weapon.atkMin * enhanceMult(weaponEnhance))
  bonusAtkMax = round(weapon.atkMax * enhanceMult(weaponEnhance))
  bonusArmor  = round(helm.defense  * enhanceMult(helmEnhance))
  ```
- Quy tắc cộng vào `FighterStats`:
  ```
  finalStats.atkMin = baseStats.atkMin + bonusAtkMin
  finalStats.atkMax = baseStats.atkMax + bonusAtkMax
  finalStats.armor  = baseStats.armor  + bonusArmor
  ```
- Khi dùng cùng Linh Thú (`PETS.md`), **cộng trang bị trước**, sau đó áp dụng hệ số `%` cộng hưởng của Linh Thú (`applyPetStatsToOwner`).

---

## 3. Danh Mục 16 Vũ Khí `sharp` (Kiếm / Đao)

| # | Mã (`id`) | Tên gốc | Tên Tiên Hiệp | Lv | Công (`atkMin–atkMax`) | Mô tả gốc (`Description`) |
| :---: | :--- | :--- | :--- | :---: | :---: | :--- |
| 1 | `wp_sharp_01` | Kitchen Blade | Thái Đao Quỷ Ảnh | 1 | 14–16 | A typical chopper used as a prop by ghost to scare people. |
| 2 | `wp_sharp_02` | Powerful Pierce | Lợi Bút Phá Phong | 6 | 19–23 | A pencil used for both writing and stabbing people. |
| 3 | `wp_sharp_03` | Bone Piercer | Cốt Thích Huyết Đao | 11 | 27–32 | Bone Piercer inflicts enemies with a piercing wound that won't stop bleeding. |
| 4 | `wp_sharp_04` | Trendy Trident | Tam Xoa Ngọc Kích | 16 | 34–41 | A delicate dining tool that functions as a useful weapon. |
| 5 | `wp_sharp_05` | Windstrike Saber | Phong Trảm Đao | 21 | 42–51 | Blade even cleave the oncoming winds in half. |
| 6 | `wp_sharp_06` | Severing Slash | Đoạn Tình Ma Kiếm | 26 | 50–60 | Magic Sword used to sever friendships and betraying parties. The Rumor of a curse is imbued in its blade. |
| 7 | `wp_sharp_07` | Swift Slicer | Tật Quang Lợi Kiếm | 31 | 59–71 | A gleaming surface whose piercing rays seemingly slice everyhing to shreds. |
| 8 | `wp_sharp_08` | Cloudflow Sword | Lưu Vân Hoa Kiếm | 36 | 67–82 | Blossom patterns adorn the sword blade, a rare artifact. |
| 9 | `wp_sharp_09` | Sunset Pierce | Lạc Nhật Xuyên Dương | 41 | 77–93 | Even the sun is blotted out when Sunset Pierce is wielded in a frenzy. |
| 10 | `wp_sharp_10` | Kikumon Sword | Cúc Văn Linh Kiếm | 46 | 86–105 | Blade forged from metal enchanted with blossom runes, exceedingly sharp. |
| 11 | `wp_sharp_11` | Jadeshade Sword | Bích Ảnh Hàn Kiếm | 51 | 96–117 | Forged from jade and froststeel. Its blade is clear like a reflection. |
| 12 | `wp_sharp_12` | Nether Slash | U Minh Ma Trảm | 56 | 106–130 | Forged from nethersteel, where it must draw its first kill from a demon before being truly complete. |
| 13 | `wp_sharp_13` | Cloudbreak Blade | Phá Vân Bảo Đao | 61 | 117–143 | Slice through metal like mud. Cloudbreak Blade's namesake suggests that its cutting ability is akin to slicing clouds into bits. |
| 14 | `wp_sharp_14` | Bloodfield Saber | Huyết Vực Chiến Đao | 66 | 129–156 | Drew blood from countless enemies to a point where the bloodstains on the blade can't be removed. |
| 15 | `wp_sharp_15` | Fishbone Sword | Long Ngư Cốt Kiếm | 71 | 139–170 | Made of the spine of an abyssal marine fish and pure gold, and tempered with nethersteel.A rare artifact. |
| 16 | `wp_sharp_16` | GoldBack Saber | Kim Bối Thần Đao | 76 | 151–184 | ???????????????????????????????????????? |

---

## 4. Danh Mục 16 Vũ Khí `blunt` (Chùy / Gậy / Búa)

| # | Mã (`id`) | Tên gốc | Tên Tiên Hiệp | Lv | Công (`atkMin–atkMax`) | Mô tả gốc (`Description`) |
| :---: | :--- | :--- | :--- | :---: | :---: | :--- |
| 1 | `wp_blunt_01` | Dogsmasher | Mộc Bổng Khu Khuyển | 1 | 14–16 | Wooden bat to drive off dogs with, low damage. |
| 2 | `wp_blunt_02` | Wolf Fang Bat | Lang Nha Thiết Bổng | 6 | 19–23 | A rusty iron bat, looks disgusting. |
| 3 | `wp_blunt_03` | Hammer of Blessing | Tịch Tà Pháp Chùy | 11 | 27–32 | Item used by all, removes various types of filth. |
| 4 | `wp_blunt_04` | Mythbeast Bat | Thần Thú Cự Bổng | 16 | 34–41 | Those who wield Mythbeast Bat are said to possess urivaled Great Strength. |
| 5 | `wp_blunt_05` | Earthshaker Hammer | Chấn Sơn Thạch Chùy | 21 | 42–51 | With willpower, even a small stone hammer can be used to pave a road along a mountain. |
| 6 | `wp_blunt_06` | Punching Bat | Trọng Quyền Thiết Bổng | 26 | 50–60 | The punch from heavy fist is a force to be reckoned with. |
| 7 | `wp_blunt_07` | Starlight Staff | Tinh Quang Pháp Trượng | 31 | 59–71 | Witches love using their magic staffs to rap black cats on their heads. |
| 8 | `wp_blunt_08` | Octagon Hammer | Bát Giác Võ Chùy | 36 | 67–82 | Only thoes learned of martial arts are familiar with the Octagon Hammer. |
| 9 | `wp_blunt_09` | Pumpkin Hammer | U Hồn Qua Chùy | 41 | 77–93 | A pumpkin that scares even the jeebies ou of a demon. |
| 10 | `wp_blunt_10` | Bramble Bat | Kinh Cức Phá Giáp | 46 | 86–105 | Bramble Bat is deadly enough to punch holes in the toughest armors. |
| 11 | `wp_blunt_11` | Rhapsody Hammer | Bách Tấn Cuồng Chùy | 51 | 96–117 | Even if not as heavy as the exaggerated "100 tons" labeled on it, a seasoned strongman is still needed to wield Rhapsody Hammer effortlessly. |
| 12 | `wp_blunt_12` | Dragonfang Hammer | Long Nha Cự Chùy | 56 | 106–130 | Basicaly there's no weapon that can put even the slightest dent in a Dragonfang Hammer forged from dragon fangs. |
| 13 | `wp_blunt_13` | Skyshock Pierce | Kinh Thiên Lôi Chùy | 61 | 117–143 | Skyshock Pierce emits a screeching sound that pierces the heavens when attacks. |
| 14 | `wp_blunt_14` | Wildhammer | Cuồng Ma Chiến Chùy | 66 | 129–156 | A Rumorary weapon wielded by Demon Wildhammer. |
| 15 | `wp_blunt_15` | ??????????? | Chưa rõ tên (Lv.71) | 71 | 139–170 | ????????????????????????????????????? |
| 16 | `wp_blunt_16` | ??????????? | Chưa rõ tên (Lv.76) | 76 | 151–184 | ????????????????????????????????????? |

---

## 5. Danh Mục 16 Vũ Khí `fist` (Quyền / Trảo)

| # | Mã (`id`) | Tên gốc | Tên Tiên Hiệp | Lv | Công (`atkMin–atkMax`) | Mô tả gốc (`Description`) |
| :---: | :--- | :--- | :--- | :---: | :---: | :--- |
| 1 | `wp_fist_01` | Swiping Fists | Khinh Phong Quyền Sáo | 1 | 14–16 | Those swiped by Swiping Fists will feel the incessant itch. |
| 2 | `wp_fist_02` | Sharp Bladeclaw | Nhận Trảo Đoản Đao | 6 | 19–23 | Draws blood once Sharp Bladeclaw strikes. |
| 3 | `wp_fist_03` | Ravenous Wolfclaw | Ngạ Lang Lợi Trảo | 11 | 27–32 | Ravenous Wolfclaw possesses amazing lethality. |
| 4 | `wp_fist_04` | Banana Fists | Hoàng Tiêu Quyền | 16 | 34–41 | Banana Fists deals normal damage, but its sliminess is a headache for enemies. |
| 5 | `wp_fist_05` | Azure Fistblade | Thương Hải Quyền Nhận | 21 | 42–51 | Azure Fistblade is imbued with the power of water, said to invoke the attack of a tsunami each time it attacks. |
| 6 | `wp_fist_06` | Shadow Claw | U Ảnh Hắc Trảo | 26 | 50–60 | Shadow Claw lashed out from the shadows, dealing a fatal blow to its victim. |
| 7 | `wp_fist_07` | Grizzly Claw | Cự Hùng Phá Lực | 31 | 59–71 | Grizzly Claw possesses the Great Strength of a bear. Those who are slaapped by it will easily knock them a distance away. |
| 8 | `wp_fist_08` | Red Lotus Claw | Hồng Liên Hỏa Trảo | 36 | 67–82 | Red Lotus Claw possesses the power of fire, akin to setting enemies aflame. |
| 9 | `wp_fist_09` | Silvershark Claw | Ngân Sa Nha Trảo | 41 | 77–93 | Silvershark crafter from the fang of the king of the ocean. Its materials are rare. |
| 10 | `wp_fist_10` | Windling Claw | Tật Phong Linh Trảo | 46 | 86–105 | Windling Claw is imbued with the power of the wind, coveted by all who pursue unrivaled dexterity. |
| 11 | `wp_fist_11` | Flywing Claw | Phi Dực Cốt Trảo | 51 | 96–117 | Flywing Claw is forged from the bones of ferocious birds of old. Light but sharp. |
| 12 | `wp_fist_12` | Anchor Fists | Hải Miêu Trọng Quyền | 56 | 106–130 | Anchor Fist's namesake originates from its brutal force that is comparable to the thrashing waves of the sea. Enemies are hardpressed to block its attacks |
| 13 | `wp_fist_13` | Demon Rune Claw | Ma Văn Huyết Trảo | 61 | 117–143 | The runes of Anchor Fists are carved from previously boiled demonblood, imbuing it with demonic Great Strength. |
| 14 | `wp_fist_14` | Respected Claw | Độc Cức Linh Trảo | 66 | 129–156 | Respected Claw is forged from enchnted steel and poisonous thorns. |
| 15 | `wp_fist_15` | Pincer Fists | Cự Giải Thiết Kìm | 71 | 139–170 | Pincer Fist is crafted from the shell of a crab monster, it easily snips throught enemy armor. |
| 16 | `wp_fist_16` | Streamray Claw | Lưu Quang Lôi Trảo | 76 | 151–184 | The only way to see Streamray Claw's glimmer when it strikes is when your armor has been split apart by it. |

---

## 6. Danh Mục 7 Mũ / Hộ Đầu (`helm`)

| # | Mã (`id`) | Tên gốc | Tên Tiên Hiệp | Lv | Giáp (`defense`) | Mô tả gốc (`Description`) |
| :---: | :--- | :--- | :--- | :---: | :---: | :--- |
| 1 | `ar_helm_01` | Child's Hat | Đồng Tử Thảo Mão | 3 | +24 | Hat patterned with adorable pictures. Worn by village children. |
| 2 | `ar_helm_02` | Ironwok Hat | Thiết Oa Đấu Lạp | 13 | +34 | An iron wok used for cooking, doesn't provide much defense. |
| 3 | `ar_helm_03` | Light Leather Hat | Khinh Bì Liệp Mão | 23 | +44 | Leather Hat crafted from ordinary hide, regulaly worn by hunters. |
| 4 | `ar_helm_04` | Veiled Faceguard | Ẩn Ảnh Diện Giáp | 33 | +55 | Basic ninja wear. Hides it's wearer's tracks during movement. |
| 5 | `ar_helm_05` | Flamecloud Hat | Hỏa Vân Chiến Khôi | 43 | +65 | Battle Helm is crafted from the flamecloud ores of lave, provides excellent defense. |
| 6 | `ar_helm_06` | Catspring Helm | Linh Báo Dực Khôi | 53 | +75 | Helm is crafted to imitate the hunting panther's grace, bestowing its wearer with great agility. |
| 7 | `ar_helm_07` | Netherchill Battle Helm | U Hàn Chiến Khôi | 63 | +86 | Netherchill Battle helm with the emanated netherfrost aura is not tolerable by most. Only those of hardened constitution can do this. |

---

## 7. Hệ Thống Phẩm Cấp & Dòng Thuộc Tính (`1–6` Dòng)

### 7.1. Phân Tầng Phẩm Cấp & Số Dòng Thuộc Tính

<!-- EQUIPMENT_RARITY_START -->
| Mã (`id`) | Tên phẩm cấp | Số dòng (`lines`) | Hệ số biên độ dòng (`qualityMult`) |
| :--- | :--- | :---: | :---: |
| `pham` | Phàm phẩm | 1 | 0.85 |
| `linh` | Linh phẩm | 2 | 1.00 |
| `huyen` | Huyền phẩm | 3 | 1.12 |
| `dia` | Địa phẩm | 4 | 1.24 |
| `thien` | Thiên phẩm | 5 | 1.36 |
| `than` | Thần phẩm | 6 | 1.50 |
<!-- EQUIPMENT_RARITY_END -->

- **Quy tắc ràng buộc nhóm thuộc tính (BẮT BUỘC):**
  - **Vũ khí (`sharp`, `blunt`, `fist`)** **CHỈ** được quay ra các dòng thuộc nhóm **Tấn công** (Mục 7.2). Tuyệt đối không xuất hiện dòng phòng thủ trên vũ khí.
  - **Áo giáp / Mũ (`helm`)** **CHỈ** được quay ra các dòng thuộc nhóm **Phòng thủ** (Mục 7.3). Tuyệt đối không xuất hiện dòng tấn công trên giáp/mũ.
- Không trùng lặp cùng một khóa thuộc tính (`key`) trên cùng một món trang bị.

### 7.2. Nhóm Thuộc Tính Tấn Công — Chỉ Dành Cho Vũ Khí (`weapon`)

| # | Khóa (`key`) | Tên chỉ số | Đơn vị | Giá trị gốc ở `Lv.1` (`min–max`) | Tăng theo cấp (`perLv`) | Trần mỗi dòng (`cap`) | Ánh xạ lõi chiến đấu |
| :---: | :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| 1 | `atkFlat` | Sức mạnh / Công | điểm | 4–9 | 0.45 | 80 | `+atkMin`, `+atkMax` |
| 2 | `dmgPct` | Sát thương | `%` | 2.0–4.5 | 0.14 | 18 | nhân `%` lên `atkMin/atkMax` |
| 3 | `critPct` | Chí mạng | `%` | 1.5–3.5 | 0.08 | 12 | `+critPct` |
| 4 | `critDmgPct` | ST Chí mạng | `%` | 3.0–7.0 | 0.16 | 25 | `+critDmgMult` (`×0.01`) |
| 5 | `armorBreak` | Phá giáp | điểm | 6–14 | 0.65 | 120 | `+armorBreak` |
| 6 | `lifestealPct` | Hút máu | `%` | 1.0–2.8 | 0.07 | 10 | `+lifestealPct` |
| 7 | `speedPct` | Tốc đánh | `%` | 1.5–3.5 | 0.08 | 12 | giảm `speedSec` (sàn `1.15s`) |
| 8 | `hitPct` | Chính xác | `%` | 1.5–4.0 | 0.09 | 14 | `+hitPct` |
| 9 | `piercePct` | Xuyên chặn | `%` | 1.5–3.8 | 0.09 | 14 | `+piercePct` |

### 7.3. Nhóm Thuộc Tính Phòng Thủ — Chỉ Dành Cho Áo Giáp / Mũ (`helm`)

| # | Khóa (`key`) | Tên chỉ số | Đơn vị | Giá trị gốc ở `Lv.1` (`min–max`) | Tăng theo cấp (`perLv`) | Trần mỗi dòng (`cap`) | Ánh xạ lõi chiến đấu |
| :---: | :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| 1 | `maxHp` | Sinh lực (Máu) | điểm | 35–80 | 4.50 | 750 | `+maxHp` |
| 2 | `maxChakra` | Nguyên lực (Mana) | điểm | 18–42 | 2.20 | 360 | `+maxChakra` |
| 3 | `spiritPct` | Thần thức | `%` | 1.0–2.5 | 0.07 | 10 | `+skillProcBonusPct` |
| 4 | `armor` | Giáp | điểm | 5–12 | 0.55 | 95 | `+armor` |
| 5 | `dodgePct` | Né tránh | `%` | 1.2–3.0 | 0.08 | 12 | `+dodgePct` |
| 6 | `blockPct` | Chặn đòn | `%` | 1.5–3.5 | 0.09 | 14 | `+blockPct` |
| 7 | `antiCritPct` | Kháng chí mạng | `%` | 1.5–3.8 | 0.09 | 14 | `+antiCritPct` |
| 8 | `reflectPct` | Phản đòn | `%` | 1.2–3.0 | 0.07 | 12 | `+reflectPct` |
| 9 | `regenPerAction` | Hồi máu/lượt | điểm | 4–10 | 0.40 | 65 | `+regenPerAction` |
| 10 | `manaRegenPerAction` | Hồi mana/lượt | điểm | 3–8 | 0.30 | 50 | `+manaRegenPerAction` |

### 7.4. Công Thức Tính Giá Trị Một Dòng Thuộc Tính

```
rawVal = rand(baseMin, baseMax) + max(0, itemLevel - 1) * perLv
scaledVal = min(cap, rawVal * qualityMult(quality) * slotAffixScale(slot) * enhanceAffixMult(enhance))
enhanceAffixMult(enhance) = 1 + clamp(enhance, 0, 12) * 0.025   // +2.5% mỗi cấp cường hóa
```

### 7.5. Hệ Số Cân Bằng Fine-Tune (`equipmentScales`)

<!-- EQUIPMENT_SCALES_START -->
| Tham số (`key`) | Giá trị (`scale`) | Ghi chú |
| :--- | :---: | :--- |
| `weaponAffixScale` | 1.00 | Hệ số nhân biên độ dòng tấn công trên vũ khí |
| `armorAffixScale` | 1.00 | Hệ số nhân biên độ dòng phòng thủ trên áo giáp/mũ |
<!-- EQUIPMENT_SCALES_END -->

### 7.6. Quy Tắc Trang Sức — Nhẫn (`ring`) & Dây Chuyền (`necklace`) (`1–2` Dòng)

- **Số dòng thuộc tính:** Mỗi **Nhẫn** hoặc **Dây chuyền** chỉ có **`1–2` dòng** thuộc tính ngẫu nhiên (không trùng khóa trên cùng một món):
  - `pham`, `linh`, `huyen` → **`1` dòng**
  - `dia`, `thien`, `than` → **`2` dòng**
- **Nhóm thuộc tính hợp lệ (`accessory`):** Có thể quay ra **BẤT KỲ** dòng nào trong nhóm Tấn công (Mục 7.2), nhóm Phòng thủ (Mục 7.3), **hoặc** 4 dòng đặc thù dưới đây:

| # | Khóa (`key`) | Tên chỉ số | Đơn vị | Giá trị gốc ở `Lv.1` (`min–max`) | Tăng theo cấp (`perLv`) | Trần mỗi dòng (`cap`) | Ánh xạ lõi |
| :---: | :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| 1 | `aptitude` | **Tư chất** | điểm | **1–1** | **0** | **1 (cứng)** | `+aptitude` (khóa cứng tối đa **`+1`**, không nhân phẩm cấp/cường hóa) |
| 2 | `expPct` | **% Tu vi nhận được** | `%` | 3.0–6.0 | 0.14 | 18 | Nhân thêm `%` lên EXP dương nhận được |
| 3 | `skillCastPct` | **% Xuất skill** | `%` | 1.5–3.5 | 0.08 | 12 | `+skillProcBonusPct` (trần kỹ năng `95%`) |
| 4 | `spiritStonePct` | **% Linh thạch nhận được** | `%` | 4.0–8.0 | 0.18 | 22 | Nhân thêm `%` lên linh thạch dương nhận được |

- **Ràng buộc cứng Tư chất (`aptitude`):** Dù ở phẩm cấp `Thần`, cấp độ cao hay cường hóa `+12`, giá trị của dòng `aptitude` trên một món trang sức **TUYỆT ĐỐI chỉ được cộng tối đa `= 1`**.

### 7.7. Danh Mục 7 Nhẫn (`ring`)

| # | Mã (`id`) | Tên gốc | Tên Tiên Hiệp | Lv | Số dòng | Mô tả |
| :---: | :--- | :--- | :--- | :---: | :---: | :--- |
| 1 | `ac_ring_01` | Brass Band | Đồng Giới Sơ Tâm | 5 | 1–2 | Nhẫn đồng giản dị của tân tu nhập môn. |
| 2 | `ac_ring_02` | Jade Signet | Thanh Ngọc Giới | 15 | 1–2 | Nhẫn ngọc xanh giúp tĩnh tâm tụ khí. |
| 3 | `ac_ring_03` | Spiritstone Ring | Linh Thạch Chỉ Hoàn | 25 | 1–2 | Khảm mảnh linh thạch thượng phẩm dẫn linh cơ. |
| 4 | `ac_ring_04` | Bloodiron Ring | Huyết Thiết Chiến Giới | 35 | 1–2 | Rèn từ huyết thiết ẩn chứa sát khí chiến trường. |
| 5 | `ac_ring_05` | Cloudseal Ring | Vân Ấn Linh Giới | 45 | 1–2 | Khắc cổ vân phù, tương truyền tăng cơ duyên đột phá. |
| 6 | `ac_ring_06` | Astral Band | Tinh Thần Đạo Giới | 55 | 1–2 | Hút lấy tinh quang thiên ngoại, hộ thân vững chắc. |
| 7 | `ac_ring_07` | Primordial Ring | Hỗn Nguyên Thần Giới | 65 | 1–2 | Chí bảo giới chỉ ẩn giấu linh vận thái cổ. |

### 7.8. Danh Mục 7 Dây Chuyền (`necklace`)

| # | Mã (`id`) | Tên gốc | Tên Tiên Hiệp | Lv | Số dòng | Mô tả |
| :---: | :--- | :--- | :--- | :---: | :---: | :--- |
| 1 | `ac_neck_01` | Hemp Charm | Thảo Mộc Hộ Thân Phù | 8 | 1–2 | Dây bện cỏ linh đeo cổ xua tà bình an. |
| 2 | `ac_neck_02` | Silver Pendant | Ngân Nguyệt Bội | 18 | 1–2 | Mặt bạc khắc trăng non làm dịu thần thức. |
| 3 | `ac_neck_03` | Azure Bead Necklace | Bích Châu Linh Liên | 28 | 1–2 | Chuỗi hạt bích ngọc điều hòa nguyên lực quanh thân. |
| 4 | `ac_neck_04` | Flameheart Amulet | Hỏa Tâm Hộ Uyển Bội | 38 | 1–2 | Ngọc bội mang hơi ấm địa tâm giữ vững sinh cơ. |
| 5 | `ac_neck_05` | Thunderjade Pendant | Lôi Ngọc Hạng Liên | 48 | 1–2 | Tích tụ dư uy lôi kiếp kích thích xuất chiêu. |
| 6 | `ac_neck_06` | Dragonbone Necklace | Long Cốt Cổ Liên | 58 | 1–2 | Kết từ mảnh xương giao long tụ tài nạp phúc. |
| 7 | `ac_neck_07` | Heavenpath Necklace | Thiên Đạo Linh Liên | 68 | 1–2 | Đạo liên huyền ảo thông linh thiên địa. |

---

## 8. Hợp Đồng Lõi ↔ Chiến Đấu

- **Khóa lưu trữ cục bộ (`localStorage`):** `mong_dao_player_equip` (phe ta), `mong_dao_boss_equip` (đối thủ).
- **Cô lập chế độ:** Chỉ áp dụng trong **Bàn Cân Bằng / Đấu Trường Thử** (`!isStoryMode`). Không ghi đè chỉ số gốc `playerBuild.stats` / `bossBuild.stats` trong `localStorage` hoặc khi xuất file build.
- **Đường dẫn tính toán:**
  1. `rollEquipmentAffixes(slot, level, quality, scales)` → sinh `1–6` dòng thuộc tính đúng nhóm (`weapon`: tấn công, `helm`: phòng thủ, `ring`/`necklace`: `1–2` dòng bất kỳ kèm Tư chất max `1`, % tu vi, % xuất skill, % linh thạch), không trùng khóa.
  2. `resolveEquipmentBonuses(loadout, scales)` → trả về tổng chỉ số nền + toàn bộ dòng thuộc tính đã cường hóa (bao gồm `aptitude`, `expPct`, `skillCastPct`, `spiritStonePct`).
  3. `applyEquipmentToStats(stats, loadout, scales)` → cộng phẳng chỉ số, nhân `dmgPct` lên `atkMin/atkMax`, giảm `speedSec` theo `speedPct` (sàn `1.15s`).
  4. `applyEquipmentToBuild(build, loadout, scales)` → trả về `BuildConfig` mới với `stats` đã cộng và `skillProcBonusPct` cộng thêm `spiritPct + skillCastPct`.
  5. Khi có cả trang bị và Linh Thú (phe ta): `applyPetStatsToOwner(applyEquipmentToStats(baseStats, equipLoadout), petLoadout)`.
- **Kiểm tra cân bằng tự động (`cores/fine-tunes/equipmentAutotune.ts`):** Chạy mô phỏng A/B đối đầu giữa trang bị không dòng vs có `1–6` dòng (Phàm → Thần), hiệu chỉnh `weaponAffixScale` và `armorAffixScale` để độ chênh thắng (`winRateDelta`) giữa vũ khí và giáp cân bằng, tăng tiến đều theo phẩm cấp.

