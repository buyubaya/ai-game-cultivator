# 05.2 — Hệ Thống Auto Fine-Tune 5 Tầng & Kiểm Định Cân Bằng (`FINETUNE_SYSTEM`)

> Đặc tả **quy trình mô phỏng và hiệu chỉnh tự động khép kín** (kế thừa `cores/fine-tunes/` gồm `autotune.ts`, `petAutotune.ts`, `equipmentAutotune.ts`, `check-and-run.ts`, `finetune-report.json`). Toàn bộ giá trị `[TUNE]` và công thức đích lưu tập trung tại `05_balance/TUNEABLES_AND_CURVES.md`.

---

## 1. Kiến Trúc Pipeline 5 Tầng Khép Kín

Chạy theo **đúng thứ tự** từ lớp gốc đến lớp kinh tế để tránh hiệu ứng domino:

```text
Hash-Gate (SHA-256 trên 01_core..06_extensions + README.md; BỎ QUA ui/UI_RULES.md)
   │ có thay đổi
   ▼
[Tầng 1] Player Base & Innate Talents A/B (bể phẳng)
   ▼
[Tầng 2] Skills & Combat Global Caps (+ 2 Stress Builds)
   ▼
[Tầng 3] Equipment (weapon/armor Δ) & Pet Aura Matrix
   ▼
[Tầng 4] NPC / Elite / Boss Win-Rate Bands (4 mức đồ: 0/15/30/50%)
   ▼
[Tầng 5] Full-Run Bot Simulator (EXP / Full-EXP Gate / Đá / Drop / Thọ nguyên)
   ▼
Rollback Guard ──► Xuất báo cáo FineTuneReport (JSON) + Lưu hash mới
```

---

## 2. Chi Tiết Từng Tầng Kiểm Định & Hiệu Chỉnh

### Tầng 1 — Nhân Vật (`Lv 0..100`) & Thiên Phú (`Innate` Bể Phẳng)
- **Mô phỏng:** Chạy `8` trường phái build chuẩn (`03_combat/CHARACTER_AND_STATS.md`) qua các mốc `Lv 0, 10, 20, 40, 60, 80, 100`.
- **Kiểm định Thiên Phú (A/B test):**
  - Với từng `innate` trong bể phẳng, chạy cặp **`(không innate)` vs `(có innate)`** trên cùng bộ `seed` (`N >= 200` trận/cặp cho trục chiến đấu, `N >= 100` full-run cho trục kinh tế).
  - **KPI đạt:** `winRateDelta` (trục chiến đấu) và `yearsSavedPerMap` (trục kinh tế) phải bám sát **`powerBudget` nội bộ** của từng thiên phú (`03_combat/INNATE_TALENTS.md`), không thiên phú nào vượt trội tuyệt đối phần còn lại.
  - **Hành động chỉnh:** Nếu vượt biên → giảm modifier chính theo bước `5%..10%` hoặc tăng phần đánh đổi (`enemyBossStatPct`, `maxHpPct`, `skillDmgMultPct`, ...).

### Tầng 2 — Kỹ Năng (`Skills`) & 2 Bộ Stress Test
- **KPI đạt:**
  - Không kỹ năng chủ động nào chiếm **`> 35%`** tổng sát thương đầu ra trong cùng một build.
  - Tỷ lệ hòa trận **`avgDrawPct < 8%`** (tính trung bình trên `8` build chuẩn, **không** lấy `max` từ stress test).
  - Tỷ lệ đòn `0 dmg` do né ổn định (`zeroDmgHits` trong ngưỡng kiểm soát).
  - Thời lượng trận chuẩn tối đa **`<= 30s`**.
- **2 Bộ Stress Test nội bộ (`SKILLS.md`):**
  1. **`stress_full_dodge`:** Đẩy `dodge` cực đại (kèm Thiên Phú né) → hiệu chỉnh `maxDodgePct` và kiểm tra giá trị `hit`.
  2. **`stress_shield_wall`:** Đẩy `armor` + `block` + `shield` + `regen` cực đại → **chấp nhận hòa** (build thuần thủ chủ đích thiếu sát thương giết Boss); chỉ can thiệp khi `zeroDmgPct > 45%`.
- **Trạng thái hội tụ:** `avgDrawPct = 0%`, `minDamageFlat = 10` (`270 HP / 52–65 ATK`).

### Tầng 3 — Trang Bị (`Equipment`) & Linh Thú (`Pets`)
- **Trang bị (`equipmentAutotune`):**
  - Chạy A/B `không dòng` vs `1..6 dòng` qua `6` phẩm chất (`pham → than`) và cường hóa `+0, +6, +12`.
  - Chỉnh `weaponAffixScale` & `armorAffixScale` sao cho độ chênh **`winRateDelta` giữa vũ khí và mũ/giáp cân bằng (`|Δ| <= 3%`)** và tăng đơn điệu theo phẩm chất.
  - Khẳng định invariant: dòng `aptitude` trên trang sức **luôn `<= +1`**.
- **Linh thú (`petAutotune`):**
  - Chạy ma trận `5` tộc Hào Quang (`N >= 120` trận/cặp), bảo đảm không tộc nào thắng áp đảo mọi kèo.
  - Khẳng định invariant: trùng Hào Quang cùng hệ chỉ giữ bậc cao nhất.

### Tầng 4 — Quái Thường, Tinh Anh & Boss (Map `1..10`)
- Chạy Monte-Carlo (`N >= 160` trận mỗi cặp `(enemy, gearTier)`) với `4` mức đồ `g ∈ {0%, 15%, 30%, 50%}`, trận tối đa `<= 30s` (đa phần `normal` không đồ `<= 15s`):

| Hạng đối thủ | Mục tiêu `g = 0%` (không đồ) | Mục tiêu `g = 30%` (đồ vừa) | Mục tiêu `g = 50%` (đồ mạnh) | Rủi ro khi thiếu `5` cấp |
| :--- | :---: | :---: | :---: | :---: |
| `normal` | `0.55 – 0.70` | `>= 0.95` | `>= 0.98` | `< 0.45` |
| `elite` | `0.45 – 0.58` | `>= 0.95` | `>= 0.98` | `< 0.30` |
| `boss` (Map `1..9`) | `0.35 – 0.48` | `>= 0.90` | `>= 0.95` | `< 0.20` |
| `final_boss` (Map `10`) | `0.30 – 0.42` | `>= 0.88` | `>= 0.95` | `< 0.15` |

- **Thuật toán chỉnh:** Nếu `winRate(0%)` quá cao → tăng `hpScale` / `armorScale` (`+2%..+5%/vòng`); quá thấp → giảm `atkScale` / `hpScale`; nếu `0%` đạt nhưng `30%` dưới `0.90` → kiểm tra passive Boss (`damageReduction`, `lifesteal`, `shieldStart`).

### Tầng 5 — Mô Phỏng Full-Run Kinh Tế, EXP, Linh Thạch & Thọ Nguyên
- Chạy bot toàn hành trình `Lv 0 → Lv 100 + Full EXP` (`N >= 100` seed) theo `3` chiến lược: **Bot Chiến đấu**, **Bot Cân bằng**, **Bot Tư chất/Thần thức**.
- **KPI bắt buộc:**
  - Số năm trung bình mỗi map: **`8 – 18` năm** (không dưới `5`, không quá `25`).
  - Không nghẽn ở Boss Gate Full EXP (không phải spam `> 10` năm chỉ chờ NPC).
  - Tỉ lệ **chi thiết yếu (dưỡng thương + đan hồi) / tổng thu linh thạch**: **`35% – 60%`**.
  - Tỉ lệ `dead_old_age` ở Bot Cân bằng: **`< 5%`** (Bot Yếu/Spam `skipYear` tăng rõ rệt).
  - Tỉ lệ chạm ngưỡng đồ `+30%` trước Boss Map `3..10`: **`>= 65%`**.

---

## 3. Quy Tắc Hội Tụ, Rollback Guard & Hash-Gate

1. **Tối đa số vòng (`maxRounds`):** `12` vòng lặp cho mỗi tầng.
2. **Rollback Guard:** Lưu snapshot KPI (`score`) trước mỗi bước chỉnh; nếu làm tăng `avgDrawPct`, tăng số enemy lệch band win-rate hoặc giảm độ hội tụ → **hoàn tác (`rollback`)** ngay và thử bước `× 0.5`.
3. **Điều kiện hội tụ (`converged = true`):** Toàn bộ KPI ở cả `5` tầng đạt đồng thời và độ lệch giữa `2` vòng liên tiếp `< 0.5%`.
4. **Hash-Gate (`cores/fine-tunes/sync-cores.ts`):**
   - Tính SHA-256 trên toàn bộ tệp logic trong `cores/` (`01_core` → `06_extensions`, `README.md` và `story.json` nếu gắn kèm).
   - **Bỏ qua `ui/UI_RULES.md`** (chỉ sửa UI không làm đổi `combinedBalanceHash`).

---

## 4. Định Dạng Báo Cáo Chuẩn (`FineTuneReport`)

```ts
export interface FineTuneReport {
  startedAt: string;
  completedAt: string;
  combinedHash: string;
  baselineWarning?: string;
  stages: {
    playerAndInnate: StageResult;
    skillsAndStress: StageResult;
    equipAndPets: StageResult;
    enemiesAndBosses: StageResult;
    fullRunEconomy: StageResult;
  };
  overallConverged: boolean;
  changes: Array<{
    stage: string;
    round: number;
    targetId: string;
    field: string;
    oldValue: number;
    newValue: number;
    reason: string;
    kpiBefore: Record<string, number>;
    kpiAfter: Record<string, number>;
    rolledBack: boolean;
  }>;
  flaggedOutliers: string[];
}
```
