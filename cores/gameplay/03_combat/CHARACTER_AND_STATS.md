# 03.1 — Nhân Vật, Level 0–100, Cổng Boss & Hệ Thống Stats (`CHARACTER_AND_STATS`)

> Định nghĩa nền tảng chỉ số nhân vật, mã cảnh giới `0..11`, **quy tắc Cổng Boss yêu cầu "Full Cấp + Full EXP"**, phân bổ điểm lên cấp, Pipeline 5 tầng, các chỉ số dẫn xuất (**Thể chất, Thần thức, Tư chất** — riêng **Nhân quả `karma`** xem nguồn duy nhất tại `01_core/CONTRACTS.md`), và 8 trường phái build tham chiếu.

---

## 1. Mã Cảnh Giới (`realmId`) & Ánh Xạ Level 0–100

Logic gameplay chỉ so sánh số nguyên **`level` (`0..100`)** và **`realmId` (`0..11`)**. Nhãn hiển thị tách riêng ở `ui/UI_RULES.md`.

| `realmId` | Khoảng `level` | Map (`group`) tương ứng | Điều kiện mở Boss của Map | Kết quả khi thắng Boss |
| :---: | :---: | :---: | :--- | :--- |
| `0` | `0` | Map `1` (khởi đầu) | — | Lên `level = 1` → chuyển `realmId = 1` |
| `1` | `1..10` | Map `1` | `level === 10 && exp >= expRequired(10)` | Mở Map `2`, lên `level = 11` (`realmId = 2`) |
| `2` | `11..20` | Map `2` | `level === 20 && exp >= expRequired(20)` | Mở Map `3`, lên `level = 21` (`realmId = 3`) |
| `3` | `21..30` | Map `3` | `level === 30 && exp >= expRequired(30)` | Mở Map `4`, lên `level = 31` (`realmId = 4`) |
| `4` | `31..40` | Map `4` | `level === 40 && exp >= expRequired(40)` | Mở Map `5`, lên `level = 41` (`realmId = 5`) |
| `5` | `41..50` | Map `5` | `level === 50 && exp >= expRequired(50)` | Mở Map `6`, lên `level = 51` (`realmId = 6`) |
| `6` | `51..60` | Map `6` | `level === 60 && exp >= expRequired(60)` | Mở Map `7`, lên `level = 61` (`realmId = 7`) |
| `7` | `61..70` | Map `7` | `level === 70 && exp >= expRequired(70)` | Mở Map `8`, lên `level = 71` (`realmId = 8`) |
| `8` | `71..80` | Map `8` | `level === 80 && exp >= expRequired(80)` | Mở Map `9`, lên `level = 81` (`realmId = 9`) |
| `9` | `81..90` | Map `9` | `level === 90 && exp >= expRequired(90)` | Mở Map `10`, lên `level = 91` (`realmId = 10`) |
| `10` | `91..99` | Map `10` | — | Lên `level = 100` → chuyển `realmId = 11` |
| `11` | `100` (max) | Map `10` | `level === 100 && exp >= expRequired(100)` | Thắng **Boss cuối** → `status = 'victory'` |

```ts
export function getRealmId(level: number): number {
  if (level <= 0) return 0;
  if (level >= 100) return 11;
  return Math.ceil(level / 10); // 1..10 -> 1, 11..20 -> 2, ..., 91..99 -> 10
}
```

---

## 2. Quy Tắc Lên Level & Cổng Boss ("Full Cấp + Full EXP")

- **Khởi đầu:** `level = 0`, `exp = 0`, `currentGroup = 1`.
- **Cấp cuối map:** `mapCapLevel(group) = group * 10` (`10, 20, 30, …, 90, 100`).
- **Xử lý khi nhận EXP dương (`addExp(state, baseExp)`):**
  1. Tính `gainedExp` qua pipeline thưởng dương (`05_balance/TUNEABLES_AND_CURVES.md`).
  2. Cộng `state.exp += gainedExp`.
  3. Chạy vòng lặp tăng cấp:
     - **Nếu `state.level < mapCapLevel(state.currentGroup)`:**
       - Chừng nào `state.exp >= expRequired(state.level)` và `state.level < mapCapLevel(state.currentGroup)`:
         - `state.exp -= expRequired(state.level)`
         - `state.level += 1`
         - Cập nhật `state.realmId = getRealmId(state.level)`
         - Cấp **`+POINTS_PER_LEVEL` điểm tự do** (`5` `[TUNE]`) + **mở khóa `1` kỹ năng mới** (`03_combat/SKILLS_AND_ENEMIES.md`).
         - Nếu bước sang `realmId` mới: cập nhật `maxLifespan`, hồi **`35%` HP tối đa** và làm đầy **`100%` MP** `[TUNE]`.
     - **Nếu `state.level === mapCapLevel(state.currentGroup)` (chạm trần map):**
       - **Khóa cứng `state.level`** — không thể lên `level + 1` khi chưa thắng Boss map hiện tại.
       - Mặc định **`BOSS_GATE_EXP_OVERFLOW = 'cap'`** `[TUNE]`: chặn trần `state.exp = min(state.exp, expRequired(state.level))` (nếu cấu hình `'bank'` thì lưu phần dư vào `state.bankedExp`).
  4. **Kiểm tra mở khóa Boss Gate:**
     ```text
     state.bossGateUnlocked =
       state.level === mapCapLevel(state.currentGroup) &&
       state.exp >= expRequired(state.level)
     ```
     Khi `true`, node `boss` của `currentGroup` chuyển `status` từ `'locked'` sang `'active'`.
- **Sau khi thắng Boss Map `k`:**
  - Nếu `k < 10`: `currentGroup = k + 1`, `level = k * 10 + 1`, `realmId = getRealmId(level)`, `exp = 0` (hoặc giải phóng `bankedExp`), `bossGateUnlocked = false`, cấp thưởng đột phá đại cảnh giới và spawn `1–3` NPC cho map mới.
  - Nếu `k === 10` (`level = 100`, `exp >= expRequired(100)`): `status = 'victory'`.

---

## 3. Chỉ Số Gốc `Lv 0` & Hệ Số Quy Đổi Điểm

Mọi nhân vật khởi đầu cùng một nền tảng (`BASE_LV0_STATS` `[TUNE]`):

| Nhóm | Trường `FighterStats` | Giá trị gốc `Lv 0` | Tăng mỗi `1` điểm phân bổ (`StatAllocKey`) | Trần hợp lệ |
| :--- | :--- | :---: | :--- | :--- |
| Cốt lõi | `atkMin` / `atkMax` | `52` / `65` | `+1.9` / `+2.3` | `10 .. 5000` |
| Cốt lõi | `speedSec` (nhỏ = nhanh) | `3.2s` | `-0.0115s` | Sàn phân bổ `1.8s`; sàn trận `1.15s` |
| Cốt lõi | `maxHp` | `270` | `+12` | `200 .. 80000` |
| Cốt lõi | `maxChakra` (MP) | `350` | `+14` (riêng qua Thần thức: `+6`) | `100 .. 15000` |
| Cốt lõi | `armor` | `45` | `+3.5` | `0 .. 3000` |
| Đối kháng | `dodgePct` | `4%` | `+0.36%` | Trần trận `maxDodgePct` (`38%`) |
| Đối kháng | `hitPct` | `4%` | `+0.42%` | `0 .. 80%` |
| Đối kháng | `armorBreak` | `10` | `+3.0` | `0 .. 2000` |
| Đối kháng | `blockPct` | `4%` | `+0.40%` | Trần trận `maxBlockPct` (`45%`) |
| Đối kháng | `piercePct` | `2%` | `+0.36%` | `0 .. 80%` |
| Đối kháng | `critPct` | `5%` | `+0.42%` | Trần trận `maxCritPct` (`55%`) |
| Đối kháng | `antiCritPct` | `2%` | `+0.36%` | `0 .. 80%` |
| Bổ trợ | `critDmgMult` | `×1.75` | `+0.011` | `×1.20 .. ×3.50` |
| Bổ trợ | `lifestealPct` | `0%` | `+0.22%` | `0 .. 40%` |
| Bổ trợ | `regenPerAction` | `0` | `+0.4` | `0 .. 500` |

**Quỹ điểm phân bổ & Tăng trưởng theo `realmId`:**
- Lúc tạo nhân vật (`Lv 0`): **`CREATE_FREE_POINTS = 25`** `[TUNE]` (tối đa `10` điểm vào Tư chất).
- Mỗi lần lên level (`Lv 1 → 100`): **`POINTS_PER_LEVEL = 5`** `[TUNE]` (**không** cộng được vào Tư chất).
- Tổng điểm tự do tại `Lv 100` ≈ `525` điểm `[TUNE]`.
- Tự tăng mỗi bậc `realmId`: **`+75 maxHp`, `+19 atkMin`, `+23 atkMax`, `+14 armor`, `+35 maxChakra`** `[TUNE]`.

---

## 4. Pipeline Tính Chỉ Số 5 Tầng (Thứ Tự Duy Nhất)

```text
Tầng 1: Base Lv 0 + Tự tăng theo realmId + Điểm tự do đã phân bổ
   ▼
Tầng 2: Trang bị (04_systems/EQUIPMENTS_AND_ITEMS.md — 4 slot đã cường hóa)
   ▼
Tầng 3: Linh thú (04_systems/PETS.md — cộng hưởng hình thái, phẩm chất, cường hóa, Syn)
   ▼
Tầng 4: Thiên Phú / Innate (03_combat/INNATE_TALENTS.md — cộng phẳng/phần trăm cố định)
   ▼
Tầng 5: Trong trận (Tinh thông hệ +5%, bị động, buff/debuff, hook 06_extensions) + Áp TRẦN CỨNG
```

> **Trần cứng toàn cục (`05_balance/TUNEABLES_AND_CURVES.md`):** `maxDodgePct = 38%`, `maxBlockPct = 45%`, `maxArmorDrPct = 65%`, `maxCritPct = 55%`, `minSpeedSec = 1.15s`, `maxLifestealPct = 40%`.

---

## 5. Các Chỉ Số Dẫn Xuất (Thể Chất, Thần Thức, Tư Chất)

*(Quy định chỉ số ẩn **Nhân quả `karma`** xem nguồn duy nhất tại `01_core/CONTRACTS.md` Mục 2.)*

### 5.1. Thể chất (`Body`) — Suy dẫn hoàn toàn, không cộng tay riêng
```text
atkAvg = (finalAtkMin + finalAtkMax) / 2
Body   = round(atkAvg * 0.10 + finalMaxHp / 210 + finalArmor / 16 + realmId * 0.8)  // [TUNE]
```

### 5.2. Thần thức (`Spirit`) — Thế đánh đổi với chỉ số chiến đấu
```text
Spirit = round(10 + spiritPoints + realmId * 3 + equipSpiritBonus + innateSpiritBonus)
```
Không trực tiếp cộng Công, HP hay Giáp. Ba tác dụng thực tế:
1. **Tăng MP tối đa:** mỗi `+1` điểm `spiritPoints` cộng `+6` `maxChakra` `[TUNE]`.
2. **Tăng tỉ lệ kích hoạt kỹ năng trong trận:** `spiritSkillBonusPct = min(12, floor(max(0, Spirit - 10) * 0.35))` (`%`, trần tổng `95%`) `[TUNE]`.
3. **Tăng tỉ lệ thành công sự kiện / bí cảnh / truyền thừa:** `spiritEventBonus = min(0.15, max(0, Spirit - 10) * 0.005)` (trần xác suất cuối `95%`) `[TUNE]`.

### 5.3. Tư chất (`Aptitude`) — Khóa trần hiệu quả ở `10`
- **Quy tắc phân bổ:** Chỉ cộng **1 lần duy nhất lúc `createRun`** (tối đa `10` điểm từ quỹ `25` điểm). **Không** cộng khi lên level.
- **Nguồn tăng về sau:** Sự kiện/bí cảnh/truyền thừa hiếm hoặc dòng `aptitude` trên trang sức (cứng **`<= +1`/món**).
- **Trần hiệu quả cứng:** `effectiveAptitude = clamp(aptitude, 0, MAX_EFFECTIVE_APTITUDE)` (`10` `[TUNE]`).
- **Tác dụng (chỉ khi `baseExp > 0`):** `aptitudeExpMult = 1 + effectiveAptitude * 0.06` (`+6%` EXP/điểm, tối đa `×1.60`).

---

## 6. 8 Trường Phái Build Tham Chiếu (Kiểm Thử & Fine-Tune)

| Trường phái | Trọng số ưu tiên (`statWeights`, tổng `= 1.00`) | Vai trò đánh giá cân bằng |
| :--- | :--- | :--- |
| **Tank (Chống chịu)** | `hp 0.28, armor 0.22, block 0.18, chakra 0.10, atk 0.08, antiCrit 0.08, regen 0.06` | Đo khả năng giữ HP sau trận & nguy cơ hòa trận |
| **Punisher (Sát lực)** | `atk 0.26, hp 0.16, chakra 0.10, crit 0.14, armorBreak 0.12, armor 0.10, hit 0.08, critDmg 0.04` | Chuẩn sát thương bùng nổ phá giáp |
| **Speedster (Tốc chiến)** | `speed 0.28, dodge 0.16, atk 0.20, crit 0.14, hp 0.08, chakra 0.06, hit 0.04, critDmg 0.04` | Kiểm tra sàn tốc đánh `1.15s` & trần Né |
| **Rebounder (Phản công)** | `atk 0.16, dodge 0.16, block 0.16, hp 0.16, hit 0.12, crit 0.12, chakra 0.08, armor 0.04` | Cân bằng giữa phòng thủ & phản đòn |
| **Bloodluster (Cuồng hỏa)** | `atk 0.28, crit 0.18, speed 0.16, hit 0.14, armorBreak 0.12, hp 0.08, chakra 0.04` | Đánh nhanh rút máu kết hợp DoT |
| **Chakra Eater (Hút khí)** | `hp 0.30, speed 0.24, hit 0.18, atk 0.12, chakra 0.08, armor 0.08` | Cắt nhịp dùng skill của địch |
| **Chip Damager (Bào mòn)** | `hit 0.20, chakra 0.16, atk 0.24, speed 0.22, hp 0.12, crit 0.06` | Sát thương duy trì ổn định |
| **Kamikaze (Cảm tử)** | `atk 0.30, crit 0.16, critDmg 0.16, speed 0.20, chakra 0.10, hp 0.04, armorBreak 0.04` | Công cực đại, chịu đòn cực thấp |
