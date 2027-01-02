# 04.2 — Trang Bị 4 Slot, Vật Phẩm Tiêu Hao & Rơi Đồ (`EQUIPMENTS_AND_ITEMS`)

> Hợp nhất đặc tả trang bị từ `cores/EQUIPMENTS.md`, quy tắc cường hóa `+0..+12`, 4 dòng đặc thù trên trang sức, danh mục vật phẩm tiêu hao và bảng xác suất rơi đồ.

---

## 1. Trang Bị 4 Ô (`EquipmentSlot`)

| Ô (`slot`) | Nhóm (`category`) | Số mẫu gốc (`EQUIPMENTS.md`) | Chỉ số nền cố định | Số dòng phụ (`affixes`) |
| :--- | :--- | :---: | :--- | :---: |
| `weapon` | `sharp` / `blunt` / `fist` | `16` / `16` / `16` (`48`) | `atkMin`, `atkMax` | `1 .. 6` (nhóm tấn công) |
| `helm` | `helm` | `7` | `armor` (`Defense`) | `1 .. 6` (nhóm phòng thủ) |
| `ring` | `ring` | `7` | Không có | `1 .. 2` (bất kỳ + 4 dòng đặc thù) |
| `necklace` | `necklace` | `7` | Không có | `1 .. 2` (bất kỳ + 4 dòng đặc thù) |

### 1.1. Cường hóa (`enhanceLevel: 0 → 12`)
```text
enhanceMult(level) = 1 + clamp(level, 0, 12) * 0.05   // tối đa ×1.60 ở +12
bonusAtkMin = round(weapon.atkMin * enhanceMult(weaponEnhance))
bonusAtkMax = round(weapon.atkMax * enhanceMult(weaponEnhance))
bonusArmor  = round(helm.defense  * enhanceMult(helmEnhance))
```
- **Chi phí linh thạch nâng `+k → +(k+1)`:** Xem `05_balance/TUNEABLES_AND_CURVES.md`.
- **Thứ tự tính:** Chạy ở **Tầng 2** của Pipeline 5 tầng (`03_combat/CHARACTER_AND_STATS.md`).

### 1.2. Phẩm chất (`ItemQuality`) & Số dòng thuộc tính
| Phẩm chất | Số dòng `weapon` / `helm` | Số dòng `ring` / `necklace` | Map rơi chủ đạo `[TUNE]` |
| :---: | :---: | :---: | :---: |
| `pham` | `1` | `1` | Map `1–2` |
| `linh` | `2` | `1` | Map `1–4` |
| `huyen` | `3` | `1` | Map `3–6` |
| `dia` | `4` | `2` | Map `5–8` |
| `thien` | `5` | `2` | Map `7–10` |
| `than` | `6` | `2` | Map `9–10` / Boss |

### 1.3. 4 Dòng Đặc Thù Trên Trang Sức (`ring` / `necklace`)
| Khóa (`key`) | Biên gốc `Lv 1` | Tăng mỗi cấp (`perLv`) | Trần mỗi dòng (`cap`) | Tác động |
| :--- | :---: | :---: | :---: | :--- |
| `aptitude` | `1 – 1` | **`0`** | **`1` (cứng)** | `+aptitude` (không nhân phẩm chất/cường hóa) |
| `expPct` | `3.0 – 6.0%` | `0.14%` | `18%` | Cộng vào pipeline EXP dương |
| `skillCastPct` | `1.5 – 3.5%` | `0.08%` | `12%` | Cộng `skillProcBonusPct` (trần kỹ năng `95%`) |
| `spiritStonePct` | `4.0 – 8.0%` | `0.18%` | `22%` | Cộng vào pipeline linh thạch dương |

- Trên cùng `1` món trang bị **không được trùng khóa dòng thuộc tính**.

---

## 2. Vật Phẩm Tiêu Hao & Tài Nguyên (`InventoryItem.kind`)

| Loại (`kind`) | Tác dụng gameplay | Ghi chú |
| :--- | :--- | :--- |
| `heal_pill` | Hồi `%` HP tối đa (vd. `45%` HP), **không tốn tuổi** | Dùng được ngoài trận tại mọi thời điểm |
| `chakra_pill` | Hồi `%` MP tối đa, **không tốn tuổi** | Hữu ích trước khi đánh Boss |
| `exp_pill` | Cộng EXP dương cố định (qua pipeline nhân Tư chất) | Giới hạn sử dụng/năm `[TUNE]` để tránh cày vượt nhịp |
| `lifespan_pill` | Cộng `lifespanBonus` năm thọ nguyên `[Optional/Hiếm]` | Rơi từ Bí cảnh/Truyền thừa/Boss cao cấp |
| `pet_food` | Cho ăn nâng cấp / học kỹ năng linh thú | Bán ở `settlement` hoặc rơi từ NPC |
| `enhance_stone` | Nguyên liệu cường hóa trang bị (hoặc quy đổi thành linh thạch) | Tùy chọn gộp vào kinh tế linh thạch |
| `skill_book` | Mở khóa `1` kỹ năng cụ thể khi sử dụng (nếu chưa có) | Chủ yếu từ Truyền thừa / Cửa hàng |

---

## 3. Quy Tắc Rơi Đồ Từ Quái, Tinh Anh & Boss (`[TUNE]`)

| Nguồn rơi | Tỉ lệ rơi Trang bị | Tỉ lệ rơi Vật phẩm / Đan | Bảo đảm phẩm chất tối thiểu |
| :--- | :---: | :---: | :--- |
| NPC `normal` | `22%` (`DROP_RATE_NORMAL`) | `35%` | Theo `currentGroup` (`pham..linh..huyen`) |
| NPC `elite` | `65%` (`DROP_RATE_ELITE`) | `70%` | `+1` bậc so với trung bình map |
| Map `boss` (`k = 1..9`) | **`100%` (1–2 món)** | **`100%` (1–2 vật phẩm)** | Ít nhất bằng đỉnh dải của Map `k` |
| Sự kiện / Bí cảnh / Truyền thừa | Theo `rewardIds` | Theo `rewardIds` | Có thể cấp đồ vượt map `1` bậc |

- Hệ số rơi đồ từ Thiên Phú (`innate.dropRatePct`) nhân trực tiếp vào xác suất:
  `finalDropChance = min(0.95, baseChance * (1 + dropRatePct / 100))`
- Trang bị/vật phẩm thừa có thể **bán tại `settlement`** thu về **`30%–45%`** giá trị cơ bản `[TUNE]`.
