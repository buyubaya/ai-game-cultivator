# 03.3 — Động Cơ Chiến Đấu Thuần Toán (`COMBAT_ENGINE`)

> Đặc tả **mô hình mô phỏng chiến đấu thuần toán học** (độc lập với hoạt ảnh/tốc độ phát lại ở `ui/UI_RULES.md`), xuất ra trạng thái cuối trận và mảng sự kiện logic `CombatEvent[]`.

---

## 1. Lập Lịch Lượt Hành Động Theo Tốc Độ (`speedSec`)

- **Thời gian logic:** Số thực giây `t` bắt đầu từ `t = 0`.
- **Giới hạn thời lượng trận:** `MAX_BATTLE_SEC = 180` giây `[TUNE]`. Khi cả hai chưa gục ở `t >= MAX_BATTLE_SEC` → xử **Hòa (`draw`)**.
- **Đầu trận (`t = 0`):** Kích hoạt kỹ năng bị động `in_combat` cho cả hai phe. Khởi tạo `nextActionTime = getCurrentInterval(actor, 0)`.
- **Chọn đấu sĩ hành động kế tiếp (event-driven):**
  1. `tNext = min(player.nextActionTime, enemy.nextActionTime)`.
  2. Nếu `tNext >= MAX_BATTLE_SEC` → kết thúc `draw`.
  3. Di chuyển đồng hồ logic `t = tNext`.
  4. Bên có `nextActionTime === tNext` hành động; **nếu bằng nhau tuyệt đối**, ưu tiên bên có `currentInterval` nhỏ hơn (nhanh hơn); nếu vẫn bằng nhau thì **ưu tiên phe ta (`player`)**.
  5. Sau khi hoàn tất lượt, đặt `actor.nextActionTime = t + getCurrentInterval(actor, t)`.
- **Tốc độ đánh động (`getCurrentInterval`):**
  - Xuất phát từ `stats.speedSec`.
  - Áp dụng tăng tốc (vd. mở Bát Môn: `/ (1 + gatesOpen * 0.08)`).
  - Áp dụng làm chậm (vd. Thổ Lưu Hà: `× 1.45`; suy yếu: `× 1.25`; enemy `slow`: `× (1 + value / 100)`).
  - **Sàn cứng tốc đánh:** `max(MIN_SPEED_SEC, interval)` (`MIN_SPEED_SEC = 1.15s` `[TUNE]`).

---

## 2. Trình Tự 1 Lượt Hành Động (`executeTurn`)

0. **Hiệu ứng trì hoãn đến hạn:** Nổ bom/ấn tích lũy nếu `t >= expireAt` (vd. Đất Sét Nổ).
1. **DoT & hồi phục đầu lượt:**
   - Thiêu đốt (`burn`) / Trúng độc (`poison`): mất `% maxHp` mỗi lượt.
   - Hồi phục nội tại (`regenPerAction`) / hồi MP (enemy hồi `+8% maxChakra` đầu lượt, `+4%` thêm khi phải đánh thường).
2. **Hiệu ứng trường chung (nếu có):** Vd. Hắc Vân đánh luân phiên theo luật trường.
3. **Kiểm tra khống chế:** Nếu đang dính Choáng (`stun`) hoặc Mị Hoặc → mất lượt hành động chính, chỉ chuyển sang đặt lịch lượt kế tiếp.
4. **Phản ứng trước đòn của mục tiêu (`before_enemy_moves`):** Duyệt ô `1 → 6` (cắt đòn, xóa Bỏng, làm chậm, nạp khiên, trừ giáp/chakra).
5. **Kỹ năng chuẩn bị của người hành động (`before_action`):** Duyệt ô `1 → 6`.
6. **Chiêu thức chính (`active` / `by_yourself`):**
   - **Roll độc lập & ưu tiên ô nhỏ hơn (`1 < 2 < … < 6`):**
     - Mọi chiêu hợp lệ trong `6` ô đã trang bị đều tung xác suất kích hoạt **độc lập** (đã cộng `spiritSkillBonusPct` và `skillCastPct`, trần `95%`).
     - Chọn chiêu **trúng roll có chỉ số ô nhỏ nhất** và đủ `chakraCost`.
     - **Các chiêu đứng sau không bị trừ MP, không tính hồi chiêu và không mất lượt dùng.**
   - Nếu không có chiêu nào trúng / đủ MP / bị Phong ấn (`seal`) → **Đánh thường** (`1.0 × baseAtk`).
7. **Đòn phụ (`additional_attack`):** Roll độc lập và ưu tiên ô nhỏ nhất, tối đa `1` đòn phụ mỗi lượt.
8. **Đặt lịch lượt kế tiếp:** `actor.nextActionTime = t + getCurrentInterval(actor, t)`.

---

## 3. Đường Ống Tính Sát Thương 8 Bước (`applyDamage`)

*(Toàn bộ hằng số chuẩn `FORMULA_PRESETS.balanced` lưu tập trung tại `05_balance/TUNEABLES_AND_CURVES.md`.)*

| Bước | Kiểm tra / Công thức | Tham số mặc định (`balanced`) |
| :---: | :--- | :--- |
| 1 | **Né vs Chính xác:** `effDodge = clamp((dodge - dodgeDebuff) - (hit - hitDebuff), 0, maxDodgePct)` → trúng né = `0` sát thương | `maxDodgePct = 38%` |
| 2 | **Miễn nhiễm hoàn toàn:** Trạng thái `prayer` / bất tử ngắn → `0` sát thương (trừ chiêu xuyên miễn nhiễm) | — |
| 3 | **Giảm trừ đặc biệt (Vụ Ẩn / Mist):** Triệt tiêu đòn đánh theo ngưỡng `% baseAtk` | — |
| 4 | **Phản ứng phòng thủ (`under_attack`):** Khiên, thế thân, phản đòn cận chiến, hồi sinh dự phòng | — |
| 5 | **Sát thương thô & Giáp:** `karmaDmgMult = 1 + max(0, 50 - attacker.karma) * 0.003` (`01_core/CONTRACTS.md`, trần `×1.15`); `skillDmgMult = isSkillAttack ? (1 + innateSkillDmgMultPct / 100) : 1`; `raw = roll(atkMin, atkMax) × dmgMult × masteryMult × elemMult × innateDmgMult × karmaDmgMult × skillDmgMult`; `effArmor = max(0, armor × (1 - ignoreArmorPct/100) - armorBreak)`; `armorDr = min(maxArmorDrPct/100, effArmor / (effArmor + armorConstantK))`; `dmg = raw × (1 - armorDr)` | `armorConstantK = 400`, `maxArmorDrPct = 65%` |
| 6 | **Chặn đòn vs Xuyên chặn:** `effBlock = clamp(block - blockDebuff - pierce, 0, maxBlockPct)` → trúng chặn: `dmg × (1 - blockReductionPct/100)` | `maxBlockPct = 45%`, `blockReductionPct = 35%` |
| 7 | **Bạo kích vs Kháng chí mạng:** `effCrit = clamp(crit + critBuff - antiCrit, 0, maxCritPct)` → trúng chí: `dmg × critDmgMult` (tiếp theo áp giảm ST từ khiên/lôi thuẫn/thế thân) | `maxCritPct = 55%`, `globalCritMult = ×1.75` |
| 8 | **Sàn sát thương & hậu xử lý:** `floor = max(minDamageFlat, round(baseAtk × minDamageFloorPct/100))`; `dmgInt = max(floor, round(dmg))`; tính hút máu (`lifestealPct`), phản đòn, `after_injury`, kiểm tra `revive` khi HP về `0` | `minDamageFloorPct = 8%`, `minDamageFlat = 10` *(đã hội tụ fine-tune)* |

> **Khắc chế hệ (`elemMult`, `[TUNE]`):**
> - **Mạnh (`×1.25`):** Hỏa → Phong · Thủy → Hỏa · Thổ → Thủy · Lôi → Thủy · Phong → Thổ.
> - **Bị khắc (`×0.85`):** chiều ngược lại.
> - **Trung tính (`×1.00`):** `body`, `tool`, `seal`, `illusion`, `healing`, `scroll`.

---

## 4. Hậu Quả Kết Thúc Trận (`CombatResult`)

- **Thắng (`win`):**
  - **Giữ nguyên HP hiện tại** (sàn `1` HP — không tự hồi sau trận).
  - Cộng `kills`, nhận EXP + linh thạch qua pipeline dương (`05_balance/TUNEABLES_AND_CURVES.md`) và quay bảng rơi đồ (`04_systems/EQUIPMENTS_AND_ITEMS.md`).
  - Với trận `boss` và `inheritance`, **đây là điều kiện bắt buộc duy nhất** để giải ngân phần thưởng sự kiện.
- **Thua (`lose`, HP `<= 0`):**
  - Nếu còn hiệu ứng `revive` chưa dùng → hồi sinh 1 lần (vd. `35%` HP) và tiếp tục trận.
  - Ngược lại → kết thúc lượt chơi `status = 'dead_battle'`. Không có thưởng an ủi từ `boss` / `inheritance` / `secretRealm`.
  - Nếu thua tại `secretRealm` hoặc `inheritance`, node chuyển sang `failed` và **ẩn ngay khỏi bản đồ** (chờ chu kỳ kế tiếp nếu `periodic`, hoặc biến mất vĩnh viễn nếu `once`). Riêng node `boss` giữ nguyên trên bản đồ để người chơi thử lại khi mạnh hơn.
- **Hòa (`draw` ở `180s`):** Hai bên rút lui, **giữ nguyên HP hiện tại**, không nhận EXP/đá/drop (NPC giữ `active`, Boss/Truyền thừa chưa giải ngân thưởng).
- **Bỏ chạy (`flee`):** Chỉ cho phép với NPC `normal` / `elite` gặp ngoài bản đồ (xác suất **`FLEE_CHANCE = 0.40`** `[TUNE]`). **Cấm bỏ chạy** (`FLEE_FORBIDDEN`) với `boss`, thủ hộ `inheritance`, hoặc trận ép buộc từ sự kiện/thử thách.
