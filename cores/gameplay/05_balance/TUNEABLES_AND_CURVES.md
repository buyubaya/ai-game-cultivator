# 05.1 — Sổ Tham Số `[TUNE]` Tập Trung & Đường Cong Tăng Trưởng (`TUNEABLES_AND_CURVES`)

> **Nguồn chân lý duy nhất (Single Source of Truth)** cho toàn bộ hằng số có nhãn **`[TUNE]`**, công thức tăng trưởng EXP `Lv 0 → Lv 100`, sổ thu–chi linh thạch, scale NPC/Boss và quỹ thọ nguyên. Mọi tài liệu miền khác chỉ tham chiếu về đây, không lặp lại số liệu mâu thuẫn.

---

## 1. Danh Mục Toàn Bộ Tham Số `[TUNE]`

| Nhóm | Tham số | Giá trị hiện hành | Biên đề xuất | Tài liệu áp dụng |
| :--- | :--- | :---: | :---: | :--- |
| Bản đồ | `MAP_SAFE_MARGIN` | `0.08` | `0.05 .. 0.12` | `02_world/MAP_AND_MOVEMENT` |
| Bản đồ | `MIN_NODE_SPACING` | `0.08` | `0.05 .. 0.12` | `02_world/MAP_AND_MOVEMENT` |
| Bản đồ | `MOVE_TIME_COST_MODE` | `'none'` | `'none' \| 'distance'` | `02_world/MAP_AND_MOVEMENT` |
| NPC | `NPC_MIN_PER_YEAR` / `NPC_MAX_PER_YEAR` | `1` / `3` | `1..2` / `3..5` | `02_world/MAP_AND_MOVEMENT` |
| NPC | `NPC_ELITE_CHANCE` | `0.20` | `0.10 .. 0.35` | `02_world/MAP_AND_MOVEMENT` |
| Thời gian | `BASE_START_AGE` / `BASE_LIFESPAN` | `16` / `80` | `14..20` / `60..120` | `01_core/CORE_LOOP`, `02_world/TIME` |
| Thời gian | `EXPECTED_YEARS_PER_MAP` | `12` | `8 .. 16` | `01_core/STORY_ADAPTER` |
| Thời gian | `RECENT_EVENT_WINDOW` | `4` | `2 .. 6` | `02_world/EVENTS_AND_CHOICES` |
| Bí cảnh/TT | `SECRET_REALM_DURATION` / `INHERITANCE_DURATION` | `4` / `3` năm | `2 .. 7` năm | `01_core/STORY_ADAPTER`, `02_world/TIME` |
| Nhân vật | `CREATE_FREE_POINTS` / `POINTS_PER_LEVEL` | `25` / `5` | `15..40` / `3..8` | `03_combat/CHARACTER_AND_STATS` |
| Nhân vật | `MAX_EFFECTIVE_APTITUDE` / `APTITUDE_EXP_PER_PT` | `10` / `0.06` | `8..15` / `0.04..0.08` | `03_combat/CHARACTER_AND_STATS` |
| Nhân vật | `BOSS_GATE_EXP_OVERFLOW` | `'cap'` | `'cap' \| 'bank'` | `03_combat/CHARACTER_AND_STATS` |
| Nhân vật | `REALM_BREAKTHROUGH_HEAL_PCT` | `0.35` | `0.25 .. 0.50` | `03_combat/CHARACTER_AND_STATS` |
| Nhân quả | `KARMA_DMG_PER_POINT` (`karma < 50`) | `0.003` (`+0.3%/pt`) | `0.001 .. 0.006` | `01_core/CONTRACTS`, `COMBAT_ENGINE` |
| Nhân quả | `KARMA_PENALTY_SCALE_PER_PT` (`karma < 50`) | `0.08` | `0.04 .. 0.16` | `01_core/CONTRACTS`, `EVENTS` |
| Thiên Phú | `INNATE_PICK_COUNT` | `1` | `1 .. 2` | `03_combat/INNATE_TALENTS` |
| Thiên Phú | `inn_rapid_cast` (`proc` / `skillDmg`) | `+2.5%` / `-10%` | `+1.5..+5%` / `-15..-6%` | `03_combat/INNATE_TALENTS` |
| Combat | `MAX_BATTLE_SEC` / `MIN_SPEED_SEC` | `180s` / `1.15s` | `120..240s` / `1.0..1.4s` | `03_combat/COMBAT_ENGINE` |
| Combat | `maxDodgePct` / `maxBlockPct` / `maxCritPct` | `38%` / `45%` / `55%` | `30..50%` / `35..55%` / `45..65%` | `03_combat/COMBAT_ENGINE` |
| Combat | `armorConstantK` / `maxArmorDrPct` | `400` / `65%` | `280..500` / `55..70%` | `03_combat/COMBAT_ENGINE` |
| Combat | `minDamageFloorPct` / `minDamageFlat` | `8%` / `10` | `8..20%` / `8..30` | `03_combat/COMBAT_ENGINE` |
| Combat | `elemMult` (khắc / bị khắc) / `FLEE_CHANCE` | `1.25 / 0.85` / `0.40` | `1.15..1.35` / `0.75..0.90` | `03_combat/COMBAT_ENGINE` |
| Combat | `PASSIVE_MASTERY_BONUS_PCT` | `5%` | `3% .. 10%` | `03_combat/SKILLS_AND_ENEMIES` |
| EXP | `BASE_LV0_EXP, EXP_A, EXP_P, EXP_B, EXP_C` | `60, 18, 1.55, 40, 40` | `±40%` | Mục 3 bên dưới |
| EXP | `TARGET_EQUIVALENT_KILLS_PER_MAP` | `22` | `15 .. 35` | Mục 3 bên dưới |
| Kinh tế | `stoneUnit(group)` | `25 + 18g + 2.5g²` | `±35%` | Mục 5 bên dưới |
| Rơi đồ | `DROP_RATE_NORMAL` / `DROP_RATE_ELITE` | `22%` / `65%` | `15..35%` / `50..85%` | `04_systems/EQUIPMENTS_AND_ITEMS` |
| Hồi phục | `paidHealBaseStones` / `slowRestHealPct` / `trainAgeCost` | `18` / `20%` / `2` | `12..30` / `15..30%` / `1..3` | `04_systems/ECONOMY_AND_QUESTS` |
| Nhiệm vụ | `QUESTS_PER_YEAR` / `MAX_ACTIVE_QUESTS` | `3` / `2` | `2..5` / `1..3` | `04_systems/ECONOMY_AND_QUESTS` |
| Linh thú | `PET_DROP_CHANCE_BOSS` / `categoryScale` | `0.15` / `1.0` | `0.10..0.35` / `0.7..1.2` | `04_systems/PETS` |

---

## 2. Pipeline Phần Thưởng Dương (EXP & Linh Thạch)

Chỉ áp dụng cho giá trị **dương (`> 0`)**. Khi bị phạt trừ (`< 0`), trừ thẳng và kẹp sàn `0`:

```text
finalExpGain = round(
  baseExp
  * (1 + clamp(aptitude, 0, MAX_EFFECTIVE_APTITUDE) * APTITUDE_EXP_PER_PT)
  * (1 + equipExpPct / 100)
  * (1 + innateExpPct / 100)
  * (1 + otherExpPct / 100)
)

finalStoneGain = innate.disableStoneBuff
  ? round(baseStones)
  : round(
      baseStones
      * (1 + equipSpiritStonePct / 100)
      * (1 + innateStonePct / 100)
      * (1 + otherStonePct / 100)
    )
```

---

## 3. Đường Cong EXP `Lv 0 → Lv 100` (Bao Gồm Cổng Boss Full EXP)

```text
expRequired(level):
  nếu level === 0:  return BASE_LV0_EXP                 // 60 [TUNE]
  nếu level >= 1:   return round(EXP_A * (level ^ EXP_P) + EXP_B * level + EXP_C)
```
*(Tham số chuẩn: `EXP_A = 18`, `EXP_P = 1.55`, `EXP_B = 40`, `EXP_C = 40`.)*

- **`expUnit(group)`:** `round(totalExpNeededInMap(group) / TARGET_EQUIVALENT_KILLS_PER_MAP)` (`22`).
- **Tỷ lệ `baseExp` theo nguồn (`[TUNE]`):**

| Nguồn | Công thức `baseExp` | Mục tiêu năm ở lại map |
| :--- | :--- | :--- |
| NPC `normal` | `1.00 × expUnit(group)` | Map `1`: `8–12` năm |
| NPC `elite` | `2.10 × expUnit(group)` | Map `2–4`: `10–14` năm |
| Nhiệm vụ nhỏ (`mini-quest`) | `0.90 .. 1.60 × expUnit(group)` | Map `5–7`: `12–16` năm |
| Bế quan (`train`, `+2` năm) | `1.35 × expUnit(group)` *(an toàn tuyệt đối)* | Map `8–9`: `14–18` năm |
| Sự kiện thường (`event`) | `0.50 .. 1.80 × expUnit(group)` *(hỗ trợ trung tính `0/0`)* | Map `10`: `15–22` năm |
| Bí cảnh (`secretRealm`) | `2.00 .. 4.00 × expUnit(group)` | — |
| Truyền thừa (`inheritance`) | `2.50 .. 4.50 × expUnit(group)` *(chỉ trao khi thắng trận)* | — |
| Boss Map `k` | `3.50 × expUnit(group)` *(chỉ trao khi thắng trận)* | — |

---

## 4. Công Thức Scale Chỉ Số NPC & Boss Theo Map (`Lv 0..100`)

### 4.1. Hồ sơ người chơi chuẩn không đồ (`StdPlayer(level, realmId)`)
```text
stdHp(t, lv)     = 270 + realmId * 75  + (lv * 5) * 0.25 * 12
stdAtkMin(t, lv) = 52  + realmId * 19  + (lv * 5) * 0.20 * 1.9
stdAtkMax(t, lv) = 65  + realmId * 23  + (lv * 5) * 0.20 * 2.3
stdArmor(t, lv)  = 45  + realmId * 14  + (lv * 5) * 0.15 * 3.5
stdChakra(t, lv) = 350 + realmId * 35  + (lv * 5) * 0.10 * 14
stdSpeed         = 3.2 - min(1.0, (lv * 5) * 0.10 * 0.0115)
```

### 4.2. Các mức trang bị kiểm thử (`g`) & Hệ số Enemy theo hạng
- Mức trang bị chuẩn: `g = 0%` (`mul = 1.00`), `g = 15%` (`1.15`), `g = 30%` (`1.30`), `g = 50%` (`1.50`).

| Hạng | `hpScale` | `atkScale` | `armorScale` | `manaScale` | Số passive |
| :--- | :---: | :---: | :---: | :---: | :---: |
| `normal` | `0.85` | `0.82` | `0.80` | `0.85` | `0 .. 1` |
| `elite` | `1.15` | `0.95` | `1.00` | `1.00` | `1` |
| `boss` (Map `1..9`) | `1.65` | `1.08` | `1.15` | `1.20` | `1 .. 2` |
| `final_boss` (Map `10`) | `2.05` | `1.18` | `1.25` | `1.35` | `2` |

---

## 5. Sổ Thu – Chi Linh Thạch (`stoneUnit(group)`)

`stoneUnit(group) = round(25 + group * 18 + group² * 2.5)` `[TUNE]`:

- **Nguồn thu (`Faucets`):**
  - NPC `normal`: `1.00 × stoneUnit` · `elite`: `2.20 × stoneUnit` · Boss Map `k`: `5.00 × stoneUnit`
  - Nhiệm vụ nhỏ: `1.20 .. 2.00 × stoneUnit` · Sự kiện thường: `0.60 .. 2.20 × stoneUnit`
  - Bí cảnh / Truyền thừa: `2.50 .. 5.50 × stoneUnit` · Bán đồ thừa: `30% .. 45%` giá gốc
- **Nguồn chi (`Sinks`):**
  - Dưỡng thương trả phí: `max(5, ceil((18 + realmId * 8) * healRatio / 0.5))` *(mục tiêu `25%–35%`)*
  - Đan hồi `45%` (`0` tuổi): `round(1.60 × stoneUnit)` *(mục tiêu `15%–25%`)*
  - Trang bị cửa hàng: `pham 2.5 / linh 4.5 / huyen 7.5 / dia 12 / thien 18 / than 26 × stoneUnit` *(mục tiêu `20%–30%`)*
  - Sách kỹ năng: `round((4.0 + tier * 2.2) × stoneUnit)` *(mục tiêu `10%–20%`)*
  - Cường hóa trang bị `+k → +(k+1)`: `round(stoneUnit * (0.45 * (k + 1) ^ 1.35))` *(mục tiêu `15%–30%`)*
  - Nuôi / cường hóa linh thú: `round(stoneUnit * (0.40 * (petEnhance + 1) ^ 1.25))` *(mục tiêu `10%–25%`)*
- **Ràng buộc sức khỏe kinh tế:** Tổng chi thiết yếu (hồi máu + đan) / tổng thu chuẩn nằm trong **`35% – 60%`**.

---

## 6. Bảng Thọ Nguyên Theo Cảnh Giới (`REALM_LIFESPAN_BONUS`) & Quỹ Năm

| `realmId` | Mức cấp | Thưởng thọ nguyên (`+năm`) | Tổng thọ nguyên gốc (`BASE_LIFESPAN = 80`) |
| :---: | :---: | :---: | :---: |
| `0` | `Lv 0` | `+0` | `80` |
| `1` | `Lv 1..10` | `+40` | `120` |
| `2` | `Lv 11..20` | `+120` | `200` |
| `3` | `Lv 21..30` | `+240` | `320` |
| `4` | `Lv 31..40` | `+420` | `500` |
| `5` | `Lv 41..50` | `+680` | `760` |
| `6` | `Lv 51..60` | `+1020` | `1100` |
| `7` | `Lv 61..70` | `+1480` | `1560` |
| `8` | `Lv 71..80` | `+2120` | `2200` |
| `9` | `Lv 81..90` | `+2920` | `3000` |
| `10` | `Lv 91..99` | `+3920` | `4000` |
| `11` | `Lv 100` | `+5920` | `6000` |

- **Mục tiêu quỹ năm toàn hành trình (`10` map):** `~130 – 180` năm; bot chiến lược chuẩn có tỉ lệ `dead_old_age < 5%`, bot hồi chậm `15%–35%`, bot spam `skipYear()` tăng mạnh chết già và mất Bí cảnh/Truyền thừa.
- **Đóng góp sức mạnh tới Boss Gate:** Trang bị (`+15%..+35%`) + Linh thú (`+5%..+18%`) + Thiên Phú (`+1.5%..+14%`) giúp người chơi chuẩn vượt mốc `g = +30%` (`>= 90%` thắng Boss), trong khi lao vào Boss tay không vẫn giữ rủi ro thua thật (`35%–48%` thắng).
