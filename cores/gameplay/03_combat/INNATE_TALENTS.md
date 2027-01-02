# 03.2 — Hệ Thống Thiên Phú (`INNATE_TALENTS`)

> Thiên Phú (`innate`) là đặc tính bẩm sinh giúp mỗi lượt chơi có bản sắc chiến thuật riêng. Người chơi **chọn khi `createRun` và bị KHÓA VĨNH VIỄN suốt cả lượt chơi**.
>
> **Nguyên tắc bể phẳng (không chia phẩm chất):** Toàn bộ Thiên Phú nằm trên **một bể nội tại phẳng ngang hàng** (không khóa tỷ lệ hay chia bậc hiếm/thường cho người chơi). Mọi thiên phú đều được cân bằng quanh một mặt bằng `powerBudget` nội bộ `[TUNE]`.

---

## 1. Quy Tắc Lựa Chọn, Khóa & Vị Trí Pipeline

- **Số lượng chọn mặc định:** **`INNATE_PICK_COUNT = 1`** `[TUNE]` (chế độ mở rộng `[Optional]`: rút `3` lựa chọn `draft3` theo `seed` hoặc chọn `1` Chính + `1` Phụ trong `06_extensions/EXTENSION_HOOKS.md`).
- **Khóa bất biến:** Sau `createRun`, `state.innateTalentIds` ở chế độ chỉ đọc; không sự kiện, vật phẩm hay cửa hàng nào được ghi đè.
- **Vị trí áp dụng:**
  - **Chỉ số chiến đấu:** Tầng 4 của Pipeline 5 tầng (`03_combat/CHARACTER_AND_STATS.md`).
  - **Hệ số kinh tế (`expPct`, `spiritStonePct`, `dropRatePct`):** Áp dụng ở Pipeline phần thưởng dương (`05_balance/TUNEABLES_AND_CURVES.md`). Tuyệt đối không nhân vào hình phạt trừ EXP hoặc trừ linh thạch.

---

## 2. Cấu Trúc Dữ Liệu (`InnateTalentDefinition`)

```ts
export type InnateAxis = 'combat' | 'economy' | 'hybrid' | 'tradeoff';

export interface InnateModifierSet {
  // Chiến đấu (áp ở Tầng 4, tuân thủ trần cứng Tầng 5)
  dmgPct?: number;               // % nhân sát thương đầu ra
  maxHpPct?: number;             // % HP tối đa
  maxHpFlat?: number;
  armorPct?: number;             // % giáp
  armorFlat?: number;
  lifestealPct?: number;         // +% hút máu phẳng
  dodgePct?: number;             // +% né phẳng
  hitPct?: number;               // +% chính xác phẳng
  blockPct?: number;             // +% chặn đòn phẳng
  piercePct?: number;            // +% xuyên chặn phẳng
  armorBreakFlat?: number;       // + phá giáp phẳng
  critPct?: number;              // +% bạo kích phẳng
  critDmgMultDelta?: number;     // + hệ số chí mạng (vd: +0.15)
  speedPct?: number;             // % giảm speedSec (sàn cứng 1.15s)
  regenPerActionFlat?: number;   // + hồi HP mỗi lượt
  damageReductionPct?: number;   // +% giảm sát thương nhận vào (kẹp chung trần DR)
  skillProcBonusPct?: number;    // +% kích hoạt kỹ năng (trần 95%)
  skillDmgMultPct?: number;      // % điều chỉnh sát thương CHỈ riêng kỹ năng (vd: -10 => ×0.90; không phạt đánh thường)
  reviveOnceHpPct?: number;      // Hồi sinh 1 lần mỗi lượt/trận với % HP [Optional]

  // Kinh tế / Tiến trình / Thời gian
  expPct?: number;               // +% EXP dương nhận được
  spiritStonePct?: number;       // +% linh thạch dương nhận được
  dropRatePct?: number;          // +% xác suất rơi vật phẩm/trang bị
  lifespanBonus?: number;        // + năm thọ nguyên tối đa
  healCostDiscountPct?: number;  // % giảm linh thạch dưỡng thương
  shopDiscountPct?: number;      // % giảm giá cửa hàng
  eventChanceBonus?: number;     // + xác suất sự kiện (cộng trước trần 0.95)
  spiritBonusFlat?: number;      // + điểm Thần thức phẳng

  // Đánh đổi (cân bằng ngân sách powerBudget)
  enemyBossStatPct?: number;     // +% chỉ số Boss đối kháng (không áp lên NPC thường)
  disableStoneBuff?: boolean;    // Không hưởng bonus linh thạch từ nguồn ngoài
}

export interface InnateTalentDefinition {
  id: string;
  axis: InnateAxis;
  powerBudget: number;           // Điểm ngân sách sức mạnh nội bộ phục vụ Auto Fine-Tune
  modifiers: InnateModifierSet;
  tags: string[];                // vd: ['sustain', 'risk', 'farming']
}
```

---

## 3. Danh Mục 24 Thiên Phú Chuẩn (Bể Phẳng) `[TUNE]`

### 3.1. Nhóm Chiến Đấu (`combat`)

| `id` | Hiệu ứng (`modifiers`) | Định hướng lối chơi |
| :--- | :--- | :--- |
| `inn_vamp_siphon_l` | `lifestealPct: +4` | Bền bỉ, giảm chi phí hồi HP sau trận |
| `inn_vamp_siphon_d` | `lifestealPct: +8`, `dmgPct: +4` | Hút máu chủ lực kết hợp công đều |
| `inn_battle_fury_l` | `dmgPct: +6` | Tăng thẳng sát thương đầu ra |
| `inn_battle_fury_h` | `dmgPct: +10`, `armorBreakFlat: +12` | Phá giáp, dứt trận nhanh |
| `inn_shadow_step_l` | `dodgePct: +4`, `speedPct: +3` | Né tránh & cướp nhịp đánh |
| `inn_iron_body_l` | `armorPct: +10`, `armorFlat: +10` | Chống chịu sát thương vật lý |
| `inn_vital_spring_l` | `maxHpPct: +10`, `regenPerActionFlat: +4` | Bể máu dày + hồi theo lượt |
| `inn_keen_edge_h` | `critPct: +6`, `critDmgMultDelta: +0.18` | Bạo kích & sát thương chí mạng |
| `inn_pierce_will_h` | `piercePct: +7`, `hitPct: +5` | Khắc chế build Né và Chặn |
| `inn_guardian_shell_d` | `blockPct: +7`, `damageReductionPct: +6` | Phòng ngự đa tầng (chịu trần DR) |
| `inn_swift_meridian_d` | `speedPct: +9`, `skillProcBonusPct: +5` | Đẩy nhịp ra chiêu (tuân thủ sàn `1.15s`) |

### 3.2. Nhóm Kinh Tế & Tiến Trình (`economy`)

| `id` | Hiệu ứng (`modifiers`) | Tác động đường dài |
| :--- | :--- | :--- |
| `inn_enlightened_l` | `expPct: +10` | Rút ngắn thời gian chạm Full EXP mỗi map |
| `inn_enlightened_d` | `expPct: +20`, `eventChanceBonus: +0.04` | Đẩy nhanh tốc độ phá cảnh & cơ duyên |
| `inn_fortune_l` | `spiritStonePct: +14` | Tích lũy linh thạch sớm cho đan & cường hóa |
| `inn_fortune_h` | `spiritStonePct: +22`, `shopDiscountPct: +8` | Áp đảo kinh tế cửa hàng & dưỡng thương |
| `inn_treasure_nose_h` | `dropRatePct: +15`, `spiritStonePct: +8` | Dễ đạt mốc đồ `+30%/+50%` trước Boss Gate |
| `inn_longevity_l` | `lifespanBonus: +60`, `healCostDiscountPct: +10` | Mở rộng quỹ năm sinh tồn & bế quan |
| `inn_dao_insight_h` | `spiritBonusFlat: +6`, `eventChanceBonus: +0.06` | Mở sớm cổng `reqMinSpirit` & giảm rủi ro bí cảnh |

### 3.3. Nhóm Đánh Đổi Rủi Ro (`tradeoff`)

| `id` | Lợi ích (+) | Đánh đổi (−) |
| :--- | :--- | :--- |
| `inn_blood_demon_t` | `lifestealPct: +12`, `dmgPct: +16` | `maxHpPct: -18` |
| `inn_tribulation_body_t` | `expPct: +30`, `dropRatePct: +20` | `enemyBossStatPct: +12` |
| `inn_ascetic_monk_d` | `armorPct: +22`, `maxHpPct: +18`, `lifespanBonus: +100` | `disableStoneBuff: true` (`spiritStonePct` luôn `= 0`) |
| `inn_glass_cannon_d` | `critPct: +10`, `critDmgMultDelta: +0.35`, `dmgPct: +12` | `armorPct: -20`, `maxHpPct: -12` |
| `inn_fate_gambler_t` | `eventChanceBonus: +0.10`, `expPct: +15`, `spiritStonePct: +15` | `dodgePct: -4`, `blockPct: -4` |
| `inn_rapid_cast` | `skillProcBonusPct: +2.5` (tăng tỉ lệ xuất chiêu kỹ năng, trần tổng `95%`) | `skillDmgMultPct: -10` (chỉ giảm `10%` sát thương kỹ năng, không giảm đánh thường) |

---

## 4. Ràng Buộc An Toàn Sau Tầng 4

1. Kẹp biên cứng trước giao chiến: `speedSec >= 1.15`, `dodgePct <= 38%`, `blockPct <= 45%`, `critPct <= 55%`, `lifestealPct <= 40%`, `maxHp >= 100`, `armor >= 0`.
2. `inn_tribulation_body_t` chỉ nhân `enemyBossStatPct` vào Boss, không áp lên NPC thường.
3. Hai bộ stress test (`stress_full_dodge`, `stress_shield_wall`) ở `05_balance/FINETUNE_SYSTEM.md` phải kiểm tra kèm Thiên Phú né/chặn/DR để bảo đảm `avgDrawPct < 8%` trên `8` build chuẩn.
