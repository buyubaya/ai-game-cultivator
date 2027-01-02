# 04.1 — Hệ Thống Linh Thú (`PETS`)

> Hợp nhất đặc tả từ `cores/PETS.md` vào vòng chơi **10 map / 100 level**. Cộng hưởng chỉ số linh thú chạy ở **Tầng 3** của Pipeline 5 tầng (sau `Trang bị`, trước `Thiên Phú`).

---

## 1. 5 Tộc Hào Quang & 20 Loài Linh Thú

| Mã tộc (`category`) | `Syn` | Hào Quang nền | Đặc trưng chiến đấu | Các loài thuộc tộc (mã `speciesId`) |
| :--- | :---: | :--- | :--- | :--- |
| `artificial` | `30` | `aura_rebirth` | Thoát hiểm HP `< 20%`, giảm thời gian hiệu ứng xấu, cường hóa nhẫn cụ | `pet_riceball`, `pet_sushi`, `pet_bun`, `pet_snowman` |
| `plant` | `30` | `aura_bramble` | Phản sát thương cận chiến, hồi HP theo tỉ lệ, tăng Thủy giảm kháng Hỏa | `pet_corn`, `pet_sunflower`, `pet_sweetpotato`, `pet_treant`, `pet_maneater` |
| `beast` | `30` | `aura_slaughter` | Tăng Thể thuật giảm kháng Ảo thuật, hút máu cận chiến, tăng ST khi có buff | `pet_vulture`, `pet_bee`, `pet_bat`, `pet_rabbit`, `pet_reindeer` |
| `channeling` | `40` | `aura_intelligence` | Tăng tỉ lệ kích hoạt Trợ Chiến (`Aid`), tiết kiệm MP, chuyển ST thành hồi HP | `pet_akamaru`, `pet_soul`, `pet_lily`, `pet_toadling` |
| `dragon` | `40` | `aura_holy` | Tăng phản kích, giảm ST nhận vào, tăng Phong ấn đánh đổi HP/MP | `pet_frostdragon`, `pet_darkwing` |

*(20 loài và chỉ số gốc `base` ở Hình thái 1 · `+0` · Phẩm `pham` kế thừa trực tiếp từ `cores/PETS.md`.)*

---

## 2. Tiến Hóa, Phẩm Chất, Cường Hóa & Mở Ô Kỹ Năng

### 2.1. Mở ô kỹ năng (Tối đa `6` ô)
- Khi nhận linh thú mới, số ô mở ban đầu: `baseOpenSlots ∈ {1, 2, 3}` (rút bằng `rngState`).
- Công thức mở ô theo `enhanceLevel` (`0..18`):
  ```text
  openSlots = min(6, baseOpenSlots + floor(enhanceLevel / 3))
  ```
- Mốc `+3 / +6 / +9 / +12 / +15` mỗi mốc mở thêm `1` ô; đến **`+15`** mở đủ **`6/6` ô**.

### 2.2. Hệ số nhân chỉ số cộng hưởng cho chủ nhân (`[TUNE]`)

| Yếu tố | Mốc / Giá trị | Hệ số nhân |
| :--- | :--- | :---: |
| **Hình thái 1** | `enhanceLevel = 0..8` | `×1.00` |
| **Hình thái 2** | `enhanceLevel = 9..17` | `×1.18` |
| **Hình thái 3** | `enhanceLevel = 18` | `×1.38` |
| **Cường hóa** | mỗi `+1` (tối đa `+18`) | `+2%` (tuyến tính, tối đa `×1.36`) |
| **Phẩm chất (`quality`)** | `pham / linh / huyen / dia / thien` | `×1.00 / ×1.15 / ×1.30 / ×1.50 / ×1.75` |
| **Giá trị Hợp Thành (`Syn`)** | `Syn 30` / `Syn 40` | `×1.00 / ×1.06` |

```text
totalMult  = formMult * (1 + enhanceLevel * 0.02) * qualityMult * synMult * categoryScale
stat_final = round(stat_base * 0.50 * totalMult)
pct_final  = round1(pct_base * 0.55 * categoryScale * formBonus)
```
- `speedSecBonus` được áp dụng trước sàn cứng `minSpeedSec = 1.15s`.
- Chỉ linh thú đặt tại `state.activePetId` mới cộng chỉ số và kích hoạt kỹ năng trong trận.

---

## 3. Quy Tắc Kỹ Năng Linh Thú (3 Nhóm — `70` Kỹ Năng)

1. **Hào Quang & Ký Sinh (`Aura` & `Parasitic` — `24` kỹ năng):**
   - Ký Sinh tộc chỉ kích hoạt khi có **Hào Quang cùng tộc ở ô đang mở**.
   - `4` Ký Sinh chung (`para_antibody`, `para_sober`, `para_bless`, `para_remove_seal`) kích hoạt khi có **bất kỳ** Hào Quang nào đang hiệu lực.
   - Nếu tồn tại nhiều Hào Quang cùng hệ trên 1 linh thú, **chỉ bậc cao nhất (`cao > trung > sơ`) có hiệu lực**; các bậc thấp đánh dấu `overridden`.
2. **Trợ Chiến (`Aid` — `17` kỹ năng):**
   - Tuyệt kỹ loài chỉ học được bởi đúng `allowedSpecies`; tộc `channeling` không có tuyệt kỹ loài độc quyền nhưng bù bằng tăng tỉ lệ kích hoạt `Aid`.
3. **Bị Động (`Passive` — `29` kỹ năng):**
   - Bị động độc quyền tộc chỉ học được khi đúng `category`.

---

## 4. Thu Nhận & Nuôi Dưỡng Trong Hành Trình 10 Map

- **Nguồn thu nhận:**
  - Phần thưởng sự kiện / Bí cảnh / Truyền thừa từ `story.json`.
  - Rơi hiếm từ Boss / Tinh anh (`PET_DROP_CHANCE_BOSS = 0.15` `[TUNE]` ở Map `1..9`; bảo đảm tối thiểu 1 cơ hội gặp linh thú ở Map `1..2`).
  - Mua tại `settlement` (chỉ bán phẩm `pham`/`linh` ở map đầu, mở dần theo `currentGroup`).
- **Phẩm chất rơi theo Map `[TUNE]`:** Map `1–2`: `pham`/`linh` · Map `3–5`: `linh`/`huyen` · Map `6–8`: `huyen`/`dia` · Map `9–10`: `dia`/`thien`.
- **Nâng cấp (`enhancePet` / `feedPet`):** Tiêu tốn linh thạch (`05_balance/TUNEABLES_AND_CURVES.md`) + `pet_food`; **không** tốn tuổi thọ nhân vật; đổi `activePetId` tự do ngoài chiến đấu.
