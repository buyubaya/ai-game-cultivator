# Mộng Đạo Giới — Lõi Chiến Đấu, Chỉ Số & Danh Mục Kỹ Năng (SKILLS.md)

> **Mục đích:** Tài liệu đơn nguồn (single source of truth) tổng hợp toàn bộ cơ chế chiến đấu thời gian thực (`100 ms` tick), công thức sát thương 8 bước, danh mục 53 kỹ năng và tinh thông, hệ thống chỉ số gốc Lv.1, bộ cấu hình mẫu, bộ Stress Test và thuật toán Auto-Tune.  
> **Quy định phân tách:**  
> - Toàn bộ quy chuẩn về giao diện (UI/UX), bố cục màn hình, bảng màu, tài nguyên hình ảnh cắt nền và đồ họa SVG được lưu trữ độc lập tại `cores/UI_THEME.md`.  
> - Toàn bộ thế giới quan, cốt truyện tu tiên, bản đồ khu vực và cơ chế mở khóa tông môn được lưu trữ tại `cores/STORY.md`.  
> - **LƯU Ý:** Khi cần chỉnh sửa cơ chế chiến đấu trong tài liệu này, phải hỏi ý kiến người dùng trước.

---

## 1. Tổng Quan & Kiến Trúc Lõi Chiến Đấu

- **Lõi chiến đấu:** Text-based Roguelike Tu Tiên theo thời gian thực (`100 ms` tick), lấy cảm hứng cơ chế từ **1in8b / Retro Pockie Ninja / Pockie Pirates**, văn phong **Vũ Động Càn Khôn**.
- **Hoạt động:** 100% Client-side offline, không backend, không AI runtime trong luồng giao chiến.

| Đường dẫn tệp | Vai trò lõi |
| :--- | :--- |
| `/src/types/game.ts` | Khai báo TypeScript types/interfaces (`SkillDefinition`, `FighterStats`, `FormulaRules`, `BuildConfig`, `BattleResult`, `AutoTuneChange`, `ProgressionMatrixRow`...). |
| `/src/data/skills.ts` | Dữ liệu 10 `PASSIVES`, 43 `SKILLS` (`raw` & `balanced`), 11 hệ kỹ năng, 3 bộ `FORMULA_PRESETS`, `BASE_LV1_STATS`, `LEVEL_POINT_BUDGETS`, 42 `BUILD_PRESETS` (8 trường phái chuẩn), 2 `STRESS_TEST_BUILDS`, 5 `BOSS_PRESETS`. |
| `/src/engine/combat.ts` | Bộ xử lý trận đấu `100 ms` (`createLiveCombatSession` & `runSingleBattleSync`), vòng lặp `executeTurn`, 8 bước `applyDamage`, cơ chế roll độc lập + ưu tiên ô `1 < 2 < … < 6`. |
| `/cores/fine-tunes/autotune.ts` | Động cơ mô phỏng hàng loạt `runBatchSimulation`, quét Meta `runMetaCheck`, thuật toán cân bằng tự động `runAutoTune` (kèm rollback), ma trận cấp độ `runProgressionMatrix`. |
| `/src/engine/export.ts` | Tạo payload dữ liệu `BalanceExportPayload`, sinh báo cáo Markdown, kiểm tra tính toàn vẹn khi import. |
| `cores/UI_THEME.md` | *(Tài liệu tham chiếu)* Quy chuẩn giao diện, màn hình start, chọn thuộc tính, đấu trường cốt truyện và hệ thống mỹ thuật. |

---

## 2. Hệ Thống Chỉ Số, Cảnh Giới & Bộ Build Mẫu

### 2.1. Mô hình Phi Hệ (Classless) & Chỉ số gốc Lv.1 (`BASE_LV1_STATS`)
Mọi nhân vật phe ta đều xuất phát từ **cùng một bộ chỉ số Lv.1 (0 điểm đầu tư)**. Toàn bộ sự chuyên hóa (Bạo kích, Tốc đánh, Né tránh, Đỡ đòn, Phản thương, Thiêu đốt, Độc sát) được định hình từ phân bổ điểm stats, trang bị và 6 ô kỹ năng + 1 Tinh thông hệ.

| Nhóm | Trường `FighterStats` | Giá trị Lv.1 | Tăng mỗi 1 điểm (`StatAllocKey`) | Khoảng giá trị hợp lệ |
| :--- | :--- | :---: | :--- | :--- |
| **Cốt lõi** | `atkMin` / `atkMax` | `52` / `65` | `+1.9` / `+2.3` | `10 – 3000` (bước `5`) |
| **Cốt lõi** | `speedSec` (nhịp đánh, nhỏ = nhanh) | `3.2s` | `-0.0115s` (sàn builder `1.8s`, sàn combat `1.15s`) | `1.5s – 10s` (bước `0.1`) |
| **Cốt lõi** | `maxHp` | `270` | `+12` | `200 – 50000` (bước `50`) |
| **Cốt lõi** | `maxChakra` (Nguyên lực / MP) | `350` | `+14` | `100 – 10000` (bước `50`) |
| **Cốt lõi** | `armor` (Giáp) | `45` | `+3.5` | `0 – 2000` (bước `10`) |
| **Cốt lõi** | `dodgePct` (Né) | `4%` | `+0.36%` | `0 – 80%` (`1200` nếu Point Mode) |
| **Đối kháng** | `hitPct` (Chính xác) | `4%` | `+0.42%` | `0 – 80%` (`1200` nếu Point Mode) |
| **Đối kháng** | `armorBreak` (Phá giáp) | `10` | `+3.0` | `0 – 1500` (bước `5`) |
| **Đối kháng** | `blockPct` (Chặn) | `4%` | `+0.40%` | `0 – 80%` (`1200` nếu Point Mode) |
| **Đối kháng** | `piercePct` (Xuyên chặn) | `2%` | `+0.36%` | `0 – 80%` (`1200` nếu Point Mode) |
| **Đối kháng** | `critPct` (Bạo kích) | `5%` | `+0.42%` | `0 – 90%` (`1200` nếu Point Mode) |
| **Đối kháng** | `antiCritPct` (Kháng chí) | `2%` | `+0.36%` | `0 – 80%` (`1200` nếu Point Mode) |
| **Bổ trợ** | `critDmgMult` (ST Chí mạng) | `×1.75` | `+0.011` | `×1.20 – ×3.50` (bước `0.05`) |
| **Bổ trợ** | `lifestealPct` (Hút máu) | `0%` | `+0.22%` | `0 – 40%` (bước `1`) |
| **Bổ trợ** | `regenPerAction` (Hồi HP/lượt) | `0` | `+0.4` | `0 – 300` (bước `5`) |

- **Quỹ điểm theo cấp thử nghiệm (`LEVEL_POINT_BUDGETS`):** `Lv.1 = 0đ` · `Lv.20 = 100đ` · `Lv.40 = 220đ` · `Lv.60 = 360đ`.

### 2.2. Công Thức Tăng & Phân Bổ Chỉ Số (`buildStatsFromBudget`)
Chỉ số của nhân vật khi phân bổ điểm được tính toán theo công thức tường minh:
$$\text{Stat} = \text{Base}_{\text{Lv.1}} + (\text{Weight}_{\text{stat}} \times \text{TotalPoints} \times \text{Rate}_{\text{stat}})$$

Cụ thể theo từng thuộc tính:
- **Công kích tối thiểu (`atkMin`):** $\text{round}(52 + p(\text{'atk'}) \times 1.9)$
- **Công kích tối đa (`atkMax`):** $\text{round}(65 + p(\text{'atk'}) \times 2.3)$
- **Tốc độ ra đòn (`speedSec`):** $\max(1.8, 3.2 - p(\text{'speed'}) \times 0.0115)$ (sàn chiến đấu: $1.15s$)
- **Sinh lực tối đa (`maxHp`):** $\text{round}(270 + p(\text{'hp'}) \times 12)$
- **Nguyên lực tối đa (`maxChakra`):** $\text{round}(350 + p(\text{'chakra'}) \times 14)$
- **Hộ thể Giáp (`armor`):** $\text{round}(45 + p(\text{'armor'}) \times 3.5)$
- **Né tránh (`dodgePct`):** $4\% + p(\text{'dodge'}) \times 0.36\%$
- **Chính xác (`hitPct`):** $4\% + p(\text{'hit'}) \times 0.42\%$
- **Phá giáp (`armorBreak`):** $\text{round}(10 + p(\text{'armorBreak'}) \times 3.0)$
- **Chặn đòn (`blockPct`):** $4\% + p(\text{'block'}) \times 0.40\%$
- **Xuyên chặn (`piercePct`):** $2\% + p(\text{'pierce'}) \times 0.36\%$
- **Bạo kích (`critPct`):** $5\% + p(\text{'crit'}) \times 0.42\%$
- **Kháng chí mạng (`antiCritPct`):** $2\% + p(\text{'antiCrit'}) \times 0.36\%$
- **Sát thương chí mạng (`critDmgMult`):** $\times 1.75 + p(\text{'critDmg'}) \times 0.011$
- **Hút máu (`lifestealPct`):** $0\% + p(\text{'lifesteal'}) \times 0.22\%$
- **Hồi phục mỗi lượt (`regenPerAction`):** $\text{round}(0 + p(\text{'regen'}) \times 0.4)$

*(Trong đó $p(k) = \text{weights}[k] \times \text{totalPoints}$, tổng các trọng số weights luôn $= 1.00$)*.

- **Cơ chế scale Boss trong Ma trận (`scaleBuildForLevel` với `isBoss = true`):**
  - `Lv.1`: `×0.25` (sàn `atkMin ≥ 40`, `atkMax ≥ 50`, `maxHp ≥ 240`, `maxChakra` theo `0.4 + 0.6 × 0.25 = 0.55`).
  - `Lv.20`: `×0.52` · `Lv.40`: `×0.78` · `Lv.60`: `×1.00`. (`speedSec` giữ nguyên ở mọi mốc cấp của Boss).

### 2.3. Công Thức Quy Đổi Cảnh Giới Tu Tiên (`getCultivationRealm`)
Tổng điểm đầu tư quy đổi ngược từ toàn bộ chỉ số thực tế so với chỉ số gốc Lv.1:
$$\text{spentPts} = \sum \frac{\max(0, \text{stat} - \text{base})}{\text{rate}}$$
- $\text{spentPts} = \frac{\text{atkMin}-52}{1.9} \times 0.5 + \frac{\text{atkMax}-65}{2.3} \times 0.5 + \frac{3.2-\text{speedSec}}{0.0115} + \frac{\text{maxHp}-270}{12} + \frac{\text{maxChakra}-350}{14} + \frac{\text{armor}-45}{3.5} + \frac{\text{dodge}-4}{0.36} + \frac{\text{hit}-4}{0.42} + \frac{\text{break}-10}{3.0} + \frac{\text{block}-4}{0.40} + \frac{\text{pierce}-2}{0.36} + \frac{\text{crit}-5}{0.42} + \frac{\text{antiCrit}-2}{0.36} + \frac{\text{critDmg}-1.75}{0.011} + \frac{\text{lifesteal}}{0.22} + \frac{\text{regen}}{0.4}$
- $\text{rawLevel} = \begin{cases} 1 & \text{nếu } \text{spentPts} < 15 \\ \text{clamp}(1, 99, \text{round}(1 + \frac{\text{spentPts}}{360} \times 59)) & \text{ngược lại} \end{cases}$

| Bậc Cấp | Cảnh giới (Phe ta) | Cảnh giới (Boss) |
| :---: | :--- | :--- |
| `Lv. 1 – 9` | Tôi Thể Cảnh (Nhất → Cửu Trọng) | Tôi Thể Cảnh |
| `Lv. 10 – 19` | Địa Nguyên Cảnh (Sơ Kỳ → Hậu Kỳ) | Địa Nguyên Cảnh |
| `Lv. 20 – 29` | Thiên Nguyên Cảnh (Sơ Kỳ → Hậu Kỳ) | Thiên Nguyên Cảnh |
| `Lv. 30 – 39` | Nguyên Đan Cảnh (Tiểu → Đại Viên Mãn) | Nguyên Đan Cảnh |
| `Lv. 40 – 49` | Tạo Hóa Tam Cảnh (Tạo Hình / Khí / Hóa) | Tạo Hóa Tam Cảnh |
| `Lv. 50 – 59` | Niết Bàn Cảnh (Nhất → Cửu Nguyên) | Niết Bàn Cảnh |
| `Lv. 60 – 69` | Sinh Tử Huyền Cảnh (Sinh Huyền & Tử Huyền) | Sinh Tử Huyền Cảnh Đỉnh Phong |
| `Lv. 70 – 79` | Chuyển Luân Cảnh | Chuyển Luân Cảnh Đỉnh Phong |
| `Lv. 80 – 89` | Luân Hồi Cảnh (Nhất → Tam Kiếp) | Luân Hồi Cảnh |
| `Lv. 90 – 99` | Tổ Cảnh (Võ Tổ) | Vực Ngoại Ma Hoàng / Đỉnh Cao Vị Diện |

### 2.4. Bộ Build Phe Ta (`BUILD_PRESETS` — 42 biến thể thuộc 8 trường phái chuẩn, đều dùng chung `360đ` ở Lv.60)
Thay thế toàn bộ bộ build mẫu cũ bằng 8 trường phái chuẩn từ Wiki Pockie Ninja (mỗi trường phái có bộ đại diện trong `BENCHMARK_BUILD_PRESETS` phục vụ Meta Check / Ma trận / Pet Auto-Tune) kèm **2 BỘ STRESS TEST** tách riêng trong `STRESS_TEST_BUILDS`:

| Trường phái | Số biến thể | Bộ đại diện (`BENCHMARK_BUILD_PRESETS`) | 6 Ô Kỹ năng tiêu biểu (`1 → 6`) | Phân bổ trọng số (`statWeights`, tổng `= 1.00`) |
| :--- | :---: | :--- | :--- | :--- |
| **Tank (Chống chịu)** | 6 | `tank_static_ftg` (`p_lightning`) | `static_field`, `flying_thunder_god`, `substitution`, `windstorm_array`, `great_strength`, `pre_healing` | `hp 0.28`, `armor 0.22`, `block 0.18`, `chakra 0.10`, `atk 0.08`, `antiCrit 0.08`, `regen 0.06` |
| **Punisher (Sát lực)** | 7 | `punisher_sunset_chidori` (`p_lightning`) | `sunset`, `bloodboil`, `gale_palm`, `thunderfall`, `chidori`, `detonating_clay` | `atk 0.26`, `hp 0.16`, `chakra 0.10`, `crit 0.14`, `armorBreak 0.12`, `armor 0.10`, `hit 0.08`, `critDmg 0.04` |
| **Speedster (Tốc chiến)** | 7 | `speedster_quickstep_mud` (`p_wind`) | `quickstep`, `great_strength`, `crystal_blade`, `chidori`, `detonating_clay`, `great_mud_river` | `speed 0.28`, `dodge 0.16`, `atk 0.20`, `crit 0.14`, `hp 0.08`, `chakra 0.06`, `hit 0.04`, `critDmg 0.04` |
| **Rebounder (Phản công)** | 5 | `rebounder_mist_seal` (`p_water`) | `mist_hide`, `cursed_seal`, `assasinate`, `pre_healing`, `great_strength`, `dead_demon_seal` | `atk 0.16`, `dodge 0.16`, `block 0.16`, `hp 0.16`, `hit 0.12`, `crit 0.12`, `chakra 0.08`, `armor 0.04` |
| **Bloodluster (Cuồng hỏa)** | 7 | `bloodluster_fire_dot` (`p_fire`) | `bloodboil`, `balsam`, `sunset`, `fireball`, `gale_palm`, `detonating_clay` | `atk 0.28`, `crit 0.18`, `speed 0.16`, `hit 0.14`, `armorBreak 0.12`, `hp 0.08`, `chakra 0.04` |
| **Chakra Eater (Hút khí)** | 5 | `chakra_eater_gates_drain` (`p_healing`) | `eight_inner_gates`, `chakra_blade`, `great_strength`, `death_mirage`, `eight_trigram_palm`, `dead_demon_seal` | `hp 0.30`, `speed 0.24`, `hit 0.18`, `atk 0.12`, `chakra 0.08`, `armor 0.08` |
| **Chip Damager (Bào mòn)** | 4 | `chip_liquor_mirage` (`p_fire`) | `liquor`, `balsam`, `death_mirage`, `puppet`, `dead_demon_seal`, `great_strength` | `hit 0.20`, `chakra 0.16`, `atk 0.24`, `speed 0.22`, `hp 0.12`, `crit 0.06` |
| **Kamikaze (Cảm tử)** | 1 | `kamikaze_cursed_bomb` (`p_fire`) | `cursed_seal`, `creation_rebirth`, `rasengan`, `bloodboil`, `bomb`, `windstorm_array` | `atk 0.30`, `crit 0.16`, `critDmg 0.16`, `speed 0.20`, `chakra 0.10`, `hp 0.04`, `armorBreak 0.04` |
| **`stress_full_dodge`** *(Stress nội bộ)* | — | Stress Test: Full Né (`p_water`) | `mist_hide`, `substitution`, `quickstep`, `snared`, `windstorm_array`, `tailed_beast_heart` | `atk 0.15`, `hp 0.12`, `chakra 0.05`, `speed 0.16`, `dodge 0.44`, `crit 0.05`, `armorBreak 0.03` |
| **`stress_shield_wall`** *(Stress nội bộ)* | — | Stress Test: Tường Khiên (`p_healing`) | `static_field`, `prayer`, `substitution`, `mud_wall`, `mist_hide`, `izanagi` | `atk 0.04`, `hp 0.22`, `chakra 0.09`, `armor 0.27`, `block 0.24`, `antiCrit 0.08`, `regen 0.06` |

*Ghi chú:* Hai bộ `STRESS_TEST_BUILDS` giữ vai trò nội bộ để bộ kiểm thử Auto-Tune phát hiện hiện tượng kẹt trận (không hiển thị trong dropdown chọn build UI):
- `stress_full_dodge`: Đẩy chỉ số né lên cực đại để thử nghiệm tỉ lệ đánh hụt (`zeroDmgHits`) và điều chỉnh trần Né (`maxDodgePct`).
- `stress_shield_wall`: Đẩy lượng giáp, khiên và hồi phục lên cao nhất để phát hiện trận đấu cù cưa quá thời gian (`drawRatePct > 8%`), từ đó kích hoạt tăng sàn sát thương tối thiểu (`minDamageFloorPct`) và giảm hiệu ứng khiên từ `static_field`.

### 2.5. 5 Bộ Boss Thử Nghiệm (`BOSS_PRESETS`)

| ID | Tên & Đặc tính | `enemyKind` | Chỉ số chính (`Atk` / `Spd` / `HP` / `MP` / `Giáp`) | Đối kháng (`Né/Hit/Phá/Chặn/Xuyên/Chí/Kháng/Crit×/Regen`) | Tinh thông & 6 Kỹ năng |
| :--- | :--- | :---: | :--- | :--- | :--- |
| `boss_yeu_vuong` *(Chuẩn)* | Hậu Sơn Yêu Vương · Trấn sơn | `beast` | `185–225` · `2.8s` · `1050` · `950` · `125` | `8% / 5% / 28 / 14% / 3% / 12% / 4% / ×1.75 / 0` | `p_earth` · `fireball, thunderfall, mud_wall, great_strength, mystical_palm, puppet` |
| `boss_tanker` | Huyền Thiết Quy Vương · Máu/Giáp dày | `beast` | `155–185` · `3.1s` · `1280` · `1000` · `185` | `6% / 4% / 14 / 22% / 0% / 6% / 10% / ×1.75 / 3` | `p_earth` · `mud_wall, static_field, prayer, earth_prison, mystical_palm, great_mud_river` |
| `boss_glass_cannon` | Huyết Ảnh Sát Ma · Công to, Giáp mỏng | `human` | `225–275` · `2.7s` · `820` · `900` · `65` | `10% / 10% / 55 / 6% / 10% / 24% / 2% / ×1.90 / 0` | `p_fire` · `amaterasu, rasengan, chidori, great_strength, thunderfall, assasinate` |
| `boss_speed_dodge` | Thanh Phong Ảnh Yêu · Tốc & Né cao | `beast` | `130–160` · `1.95s` · `900` · `850` · `80` | `32% / 12% / 20 / 10% / 4% / 14% / 4% / ×1.75 / 0` | `p_wind` · `quickstep, gale_palm, mist_hide, substitution, windstorm_array, snared` |
| `boss_reflect` | Huyền Âm Gai Giáp · Phản đòn | `beast` | `138–168` · `2.8s` · `960` · `950` · `150` | `8% / 6% / 18 / 18% / 0% / 8% / 10% / ×1.75 / 3` | `p_earth` · `mud_wall, windstorm_array, balsam, mist_hide, mystical_palm, earth_prison` |

---

## 3. Lõi Combat & Công Thức Sát Thương (`src/engine/combat.ts`)

### 3.1. Nhịp đồng hồ, Real-time Scaling & Điều kiện kết thúc
- **Độ phân giải thời gian thực:** `tickMs = 100 ms` (`0.1s` logic/step).
- **Khởi đầu trận (`t = 0`):** Kích hoạt nhóm kỹ năng nội tại `in_combat` (`runInCombatSkills`) cho cả hai bên.
- **Thứ tự lượt độc lập & Ưu tiên tốc độ:** Mỗi đấu sĩ duy trì `nextActionTime = now + currentInterval`. Mỗi bước chỉ xử lý tối đa **1 lượt hành động**: khi cả hai cùng chạm mốc lượt (`nextActionTime <= now`), nhân vật có **tốc độ cao hơn** (`currentInterval` nhỏ hơn, tức đánh nhanh hơn; nếu bằng nhau tuyệt đối thì ưu tiên Phe ta) sẽ ra đòn trước, bên còn lại phải **chờ sau khi bên tốc độ cao hơn ra đòn xong** mới được ra đòn (trừ khi đã gục hoặc bị khống chế/đẩy lùi nhịp). Ví dụ: Ta tốc `2.0s`, Quái tốc `4.0s` → đến mốc `4.0s`, Ta ra đòn trước, Quái chờ Ta kết thúc lượt rồi mới ra đòn tiếp theo.
- **Giới hạn thời gian:** Mặc định `maxBattleSec = 180s`. Hết giờ chưa phân định sinh tử → xử **Hòa (`draw`)**.
- **Tốc độ đánh động (`getCurrentInterval`):**
  - Khởi đầu từ `stats.speedSec`.
  - Mở Bát Môn (`gatesOpen > 0`): `interval = interval / (1 + gatesOpen * 0.08)`.
  - Trúng **Thổ Lưu Hà**: `interval *= 1.45`.
  - Trúng **Suy Yếu** Liên Hoa: `interval *= 1.25`.
  - **Sàn tốc đánh cứng:** `Math.max(1.15, interval)` (không đánh nhanh hơn `1.15s`/lượt).

### 3.2. Trình tự 1 Lượt Hành Động (`executeTurn`)
0. **Nổ Đất Sét Nổ:** Nếu mục tiêu có `clayUntil > 0 && now >= clayUntil`, phát nổ gây `round(clayAccumulatedDmg * clayDetonatePct / 100)` sát thương trực tiếp.
1. **DoT & Hồi phục trước lượt:**
   - Bỏng: `-round(maxHp * 3%)`.
   - Độc: `-round(maxHp * 3%)`.
   - Thiên Chiếu: Trừ 1 lượt, mất `round(amaterasuBurnDmg)` (không thể xóa).
   - Tử Vong Huyễn Cảnh: Trừ `%` maxHP và `%` maxChakra.
   - Dự Trị Liệu / Regen nội tại: Hồi HP trực tiếp.
2. **Hắc Vân (`flying_thunder_god`):** Nếu ít nhất 1 bên sở hữu, duy trì **1 Hắc Vân chung suốt trận** (`Stk = 0` không giới hạn). Đầu mỗi lượt, mây chuyển sang đánh `target` (nếu chỉ 1 bên có — đánh luân phiên cả 2 phe) hoặc chọn ngẫu nhiên 50/50 giữa 2 bên (nếu cả 2 cùng trang bị); giáng `round(victim.maxHp * cloudHpPct%)`, bị chặn bởi Kỳ Đảo/Khiên, xóa Choáng & Mị Hoặc và sạc điểm khiên nếu `victim` có `static_field`.
3. **Kiểm tra Khống chế:** Nếu dính Choáng hoặc Mị Hoặc → mất lượt hành động.
4. **Kỹ năng phản ứng `before_enemy_moves` của `target`:** Duyệt ô `1..6`: `giant_waterfall` (cắt đòn, xóa Bỏng, gây Choáng), `great_mud_river` (làm chậm), `earth_prison` (hút chakra, trừ giáp), `static_field` (nạp khiên).
5. **Kỹ năng `before_action` của `actor`:** Duyệt ô `1..6`: `bloodboil`, `detonating_clay`, `quickstep` (đánh phụ trước lượt), `snared`, `tailed_beast_heart`.
6. **Chiêu thức chính (`by_yourself` & `auto`):**
   - **Quy tắc Roll Độc Lập & Ưu Tiên Ô Nhỏ Hơn (`1 < 2 < … < 6`):**
     - Mọi chiêu hợp lệ trong 6 ô đều được roll xác suất độc lập.
     - Các chiêu trúng roll được đưa vào hàng đợi theo thứ tự ô tăng dần (`0 → 5`).
     - Chiêu đầu tiên trúng roll đủ điều kiện Chakra sẽ được xuất chiêu và kết thúc kiểm tra. **Các chiêu đứng sau không bị trừ Chakra, không tính hồi chiêu và không mất số lần dùng.**
   - Nếu không có chiêu nào trúng → **Đánh thường** (`1.0 × baseAtk`, cận chiến).
7. **Đòn phụ (`additional_attack`):** Roll độc lập và ưu tiên ô nhỏ nhất (`thunderfall`, `gale_palm`, `puppet`, `death_mirage`). Tối đa 1 đòn phụ mỗi lượt.
8. **Đặt lịch lượt kế tiếp:** `actor.nextActionTime = now + getCurrentInterval(actor, now)`.

### 3.3. Đường Ống Tính Toán Sát Thương 8 Bước (`applyDamage`)

1. **Né tránh vs Chính xác (`Dodge − Hit`):**
   - `effDodge = clamp((dodge - snaredPenalty) - (hit - liquorPenalty), 0, maxDodgePct)`.
   - Né thành công → `0 dmg`, kích hoạt trạng thái né.
2. **Kỳ Đảo (`prayerUntil > now`):** Chặn toàn bộ sát thương trực tiếp về `0 dmg` (trừ khi bị `water_colliding_wave` bỏ qua).
3. **Vụ Ẩn (`mistHideActive`):** Triệt tiêu đòn đánh chính và phản đòn theo tỉ lệ `dmgPct%` baseAtk.
4. **Phản ứng phòng thủ `under_attack`:** Kích hoạt `prayer`, `eight_inner_gates`, `substitution` (xung khắc Thổ Bích), `mud_wall` (chỉ đòn cận chiến), `windstorm_array`, `mystical_palm`, `izanagi`.
5. **Sát Thương Thô & Giáp (`Armor / Armor Break`):**
   - `rawDmg = rollBaseAtk(atkMin, atkMax) * dmgMult * passiveMult`.
   - Áp dụng các buff/debuff: Chú ấn, Băng tinh kiếm, Thiên chiếu (+4%/stack), Thi quỷ phong tận (-dmg%), Quái lực.
   - `effArmor = max(0, rawArmor * (1 - ignoreArmorPct / 100) - armorBreak)`.
   - `armorDr = min(maxArmorDrPct / 100, effArmor / (effArmor + max(1, armorConstantK)))`.
   - `finalDmg = rawDmg * (1 - armorDr)`.
6. **Chặn Đòn vs Xuyên Chặn (`Block − Pierce`):**
   - `effBlock = clamp(block - lotusPenalty - pierce, 0, maxBlockPct)`.
   - Chặn thành công → `finalDmg *= (1 - blockReductionPct / 100)`.
7. **Bạo Kích vs Kháng Chí (`Crit − AntiCrit`):**
   - `effCrit = clamp(crit + liquorBonus - antiCrit - pirateAntiCrit, 0, maxCritPct)`.
   - Bạo kích thành công → nhân hệ số `critDmgMult` hoặc `rules.globalCritMult`.
   - Áp dụng tiếp: Tịch Dương (nhân đôi ngũ hành), Thế Thân (giảm sát thương), Lôi Từ Thuẫn (tiêu 1 khiên giảm dmg), Izanagi.
8. **Sàn Sát Thương & Hậu Xử Lý:**
   - `floorDmg = minDamageFloorPct > 0 ? max(minDamageFlat, round(baseAtk * minDamageFloorPct / 100)) : 0`.
   - `dmgInt = max(floorDmg, round(finalDmg))`.
   - Tích lũy sát thương bọc Đất Sét, hồi phục hút máu (`lifestealPct`), phản đòn Thổ Bích, phản đòn Phong Bạo Trận và kích hoạt nhóm `after_injury` (`balsam`, `pre_healing`).
   - Kiểm tra hồi sinh `creation_rebirth` khi sinh lực chạm 0 (chỉ khi `allowLockedSkills=true` và không dính Choáng từ Quái Lực).

### 3.4. Ba Cấu Hình Quy Tắc Tham Khảo (`FORMULA_PRESETS`)

| Tham số (`FormulaRules`) | `balanced` *(Cân bằng v2 - Mặc định)* | `pockieNinja` | `pockiePirates` |
| :--- | :---: | :---: | :---: |
| `maxDodgePct` (Trần Né) | `38%` | `65%` | `55%` |
| `maxBlockPct` (Trần Chặn) | `45%` | `65%` | `60%` |
| `blockReductionPct` (Giảm sát thương khi Chặn) | `35%` | `40%` | `50%` |
| `armorConstantK` (Hằng số Giáp K) | `400` | `360` | `420` |
| `maxArmorDrPct` (Trần giảm sát thương từ Giáp) | `65%` | `75%` | `70%` |
| `maxCritPct` (Trần Bạo kích) | `55%` | `75%` | `65%` |
| `globalCritMult` (Hệ số Bạo kích toàn cục) | `×1.75` | `×2.00` | `×1.50` |
| `minDamageFloorPct` / `minDamageFlat` | `8%` / `10` | `0%` / `0` | `4%` / `8` |
| `pointsPerPercent` / `usePointMode` | `16` / `false` | `16` / `true` | `16` / `false` |
| `usePirateAntiCrit` | `false` | `false` | `true` |
| `applyPassiveMasteryBonus` (`+5%`) | `true` | `false` | `false` |
| `allowLockedSkills` (`Creation Rebirth`) | `false` | `false` | `false` |
| `maxBattleSec` / `tickMs` / `baseTimeToAttackSec` | `180s` / `100ms` / `0.65s` | `180s` / `100ms` / `0.65s` | `180s` / `100ms` / `0.65s` |

---

## 4. Danh Mục 53 Kỹ Năng & Tinh Thông (`src/data/skills.ts`)

### 4.1. 10 Tinh Thông Hệ (`PASSIVES`)
Khi `rules.applyPassiveMasteryBonus === true` (mặc định bật), kỹ năng cùng hệ nhận thêm `+5%` sát thương thô.

| ID | Tên Việt | Tên gốc | Hệ (`category`) |
| :--- | :--- | :--- | :--- |
| `p_fire` | Hỏa Tinh Thông | Fire Release | `fire` |
| `p_water` | Thủy Tinh Thông | Water Release | `water` |
| `p_earth` | Thổ Tinh Thông | Earth Release | `earth` |
| `p_lightning` | Lôi Tinh Thông | Thunder Release | `lightning` |
| `p_wind` | Phong Tinh Thông | Wind Release | `wind` |
| `p_body` | Thể Thuật Tinh Thông | Body Technique | `body` |
| `p_tool` | Nhẫn Cụ Tinh Thông | Ninja Tool | `tool` |
| `p_seal` | Phong Ấn Tinh Thông | Sealing Technique | `seal` |
| `p_illusion` | Ảo Thuật Tinh Thông | Illusionary Technique | `illusion` |
| `p_healing` | Y Thuật Tinh Thông | Healing Jutsu | `healing` |

### 4.2. 43 Kỹ Năng Chủ Động & Bị Động (`SKILLS`, `index 1 → 43`)
> Tham số: `Proc%` / `Dmg%` / `HP%` / `MPdmg%` / `Heal%` / `Cost%` / `Dur(s)` / `MaxUse` (`0=∞`) / `CD(s)` / `Eff` / `Stack`.  
> Cờ: `R` = Tầm xa, `C` = Tiêu hao Chakra, `E` = Nguyên tố, `5` = Ngũ Hành (nhân đôi với Tịch Dương, bị khóa bởi Ngũ Hành Phong Ấn).

| # | ID | Tên Kỹ Năng | Hệ | Trigger & Cờ | Gốc Wiki (`raw`) | Cân bằng v2 (`balanced`) | Cơ chế & Giới hạn xung khắc |
| :-: | :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| 1 | `fireball` | Viêm Cầu (Fireball) | `fire` | `by_yourself` · `R C E 5` | `33 / 130 / 0 / 0 / 0 / 4 / 12 / 0 / 0 / 3 / 0` | *(giữ nguyên)* | Tầm xa; nếu địch Say & không có Vụ Ẩn → gây Bỏng `3% HP/lượt`. Bị xóa bởi Thủy. |
| 2 | `balsam` | Tán Hỏa Liên (Balsam) | `fire` | `after_injury` · `R C E 5` | `38 / 40 / 0 / 0 / 0 / 4 / 12 / 0 / 0 / 3 / 0` | `38 / 60 / 0 / 0 / 0 / 2 / 12 / 0 / 1.5 / 3 / 0` | Phản kích trực tiếp theo `dmgPct%`; gia hạn Bỏng nếu địch Say. |
| 3 | `bloodboil` | Phần Huyết Quyết (Bloodboil) | `fire` | `before_action` · `C E 5` | `32 / 0 / 0 / 0 / 0 / 4 / 21 / 1 / 0 / 20 / 0` | `32 / 0 / 0 / 0 / 0 / 4 / 21 / 1 / 0 / 15 / 0` | 1 lần/trận; +10% proc chiêu chính; dùng chiêu `C` mất `1.5%` maxHP. Bị Băng Tinh Kiếm xóa. |
| 4 | `sunset` | Tịch Dương (Sunset) | `fire` | `in_combat` · `E 5` | `100 / 0 / 0 / 0 / 0 / 0 / 0 / 1 / 0 / 30 / 12` | `100 / 0 / 0 / 0 / 0 / 0 / 0 / 1 / 0 / 28 / 12` | 1 lần/trận · **xung khắc Vụ Ẩn**; tỉ lệ kích hoạt nhân đôi sát thương chiêu Ngũ Hành. |
| 5 | `mist_hide` | Vụ Ẩn (Mist-hide) | `water` | `in_combat` · `E 5` | `100 / 60 / 0 / 0 / 0 / 0 / 0 / 1 / 0 / 30 / 12` | `100 / 50 / 0 / 0 / 0 / 0 / 0 / 1 / 5 / 25 / 10` | 1 lần/trận · **xung khắc Tịch Dương**; miễn Bỏng; triệt tiêu đòn đánh chính và phản đòn. |
| 6 | `giant_waterfall` | Đại Bộc Bố (Giant Waterfall) | `water` | `before_enemy_moves` · `C E 5` | `43 / 0 / 0 / 0 / 0 / 4 / 6 / 3 / 0 / 100 / 0` | `40 / 0 / 0 / 0 / 0 / 4 / 4.5 / 2 / 4 / 100 / 0` | Khi bản thân dính debuff: cắt lượt địch, gây Choáng và giải Bỏng. |
| 7 | `crystal_blade` | Băng Tinh Kiếm (Crystal Blade) | `water` | `by_yourself` · `C E 5` | `26 / 100 / 0 / 0 / 0 / 4 / 23 / 0 / 0 / 200 / 0` | `24 / 100 / 0 / 0 / 0 / 4 / 16 / 0 / 6 / 175 / 0` | Đóng băng địch `Dur`s (đòn sau nhân `Eff%`), xóa Phần Huyết & Bỏng của địch. |
| 8 | `prayer` | Kỳ Đảo (Prayer) | `water` | `under_attack` · `C E 5` | `28 / 0 / 0 / 0 / 0 / 4 / 9 / 1 / 0 / 100 / 0` | `24 / 0 / 0 / 0 / 0 / 4 / 5.5 / 1 / 0 / 100 / 0` | 1 lần/trận; miễn sát thương trực tiếp & Hắc Vân (bị Thủy Ba Bạo xuyên). |
| 9 | `great_mud_river` | Thổ Lưu Hà (Great Mud River) | `earth` | `before_enemy_moves` · `C E 5` | `32 / 0 / 0 / 0 / 0 / 4 / 12 / 1 / 0 / 50 / 0` | `30 / 0 / 0 / 0 / 0 / 4 / 10 / 1 / 0 / 35 / 0` | 1 lần/trận; làm chậm nhịp đánh địch (`interval *= 1.45`). |
| 10 | `detonating_clay` | Đất Sét Nổ (Detonating Clay) | `earth` | `before_action` · `C E 5` | `35 / 0 / 0 / 0 / 0 / 4 / 11 / 1 / 0 / 100 / 0` | `28 / 0 / 0 / 0 / 0 / 4 / 8 / 1 / 0 / 65 / 0` | 1 lần/trận; bọc đất lên địch, hết giờ nổ gây `Eff%` tổng dmg tích lũy. |
| 11 | `earth_prison` | Thổ Lao (Earth Prison) | `earth` | `before_enemy_moves` · `C E 5` | `18 / 0 / 0 / 3 / 0 / 4 / 0 / 0 / 0 / 50 / 3` | `22 / 0 / 0 / 4 / 0 / 4 / 0 / 0 / 4 / 60 / 3` | Hút `MPd%` maxChakra địch và trừ `Eff` Giáp (cộng dồn 3 tầng = -180 giáp). |
| 12 | `mud_wall` | Thổ Bích (Mud Wall) | `earth` | `under_attack` · `C E 5` | `19 / 0 / 0 / 0 / 0 / 4 / 0 / 0 / 0 / 60 / 0` | `24 / 0 / 0 / 0 / 0 / 2 / 0 / 0 / 3 / 50 / 0` | Chỉ phản đòn cận chiến; phản `Eff%` sát thương thực; **xung khắc Thế Thân cùng lượt**. |
| 13 | `thunderfall` | Lôi Giáng (Thunderfall) | `lightning` | `additional_attack` · `R C E 5` | `24 / 80 / 0 / 0 / 0 / 4 / 3.5 / 0 / 0 / 0 / 0` | `20 / 75 / 0 / 0 / 0 / 6 / 1.5 / 0 / 6 / 0 / 0` | Đòn phụ tầm xa; đẩy chậm nhịp địch; xóa Choáng & Mị Hoặc; giảm 1/3 trước Lôi Từ Thuẫn. |
| 14 | `chidori` | Lôi Thiết (Chidori) | `lightning` | `by_yourself` · `C E 5` | `17 / 160 / 0 / 0 / 0 / 4 / 3.5 / 0 / 0 / 0 / 0` | `18 / 150 / 0 / 0 / 0 / 4 / 3.0 / 0 / 0 / 0 / 0` | Đòn cận chiến mạnh; đẩy lùi nhịp địch; xóa Choáng & Mị Hoặc; giảm 1/3 trước Lôi Từ Thuẫn. |
| 15 | `static_field` | Lôi Từ Thuẫn (Static Field) | `lightning` | `before_enemy_moves` · `C E 5` | `24 / 0 / 0 / 0 / 0 / 4 / 0 / 0 / 0 / 100 / 5` | `20 / 0 / 0 / 0 / 0 / 4 / 0 / 0 / 6 / 55 / 3` | Nạp +2 điểm khiên; tiêu 1 điểm giảm `Eff%` dmg; nạp từ Hắc Vân. |
| 16 | `flying_thunder_god` | Phi Lôi Thần (Flying Thunder God) | `lightning` | `in_combat` · `E 5` | `100 / 0 / 7 / 0 / 0 / 0 / 0 / 1 / 0 / 0 / 0` | `100 / 0 / 2.5 / 0 / 0 / 0 / 0 / 1 / 0 / 0 / 0` | 1 Hắc Vân chung suốt trận (`Stk = 0`); mỗi lượt đổi bên đánh cả 2 phe (ngẫu nhiên 50/50 nếu cả 2 cùng trang bị), gây `HP%` maxHP mục tiêu, xóa Choáng/Mị Hoặc. |
| 17 | `quickstep` | Thuấn Bộ (Quickstep) | `wind` | `before_action` · `E 5` | `20 / 65 / 0 / 0 / 0 / 4 / 0 / 0 / 0 / 0 / 0` | `18 / 60 / 0 / 0 / 0 / 6 / 0 / 0 / 0 / 0 / 0` | Đánh trước lượt một đòn phụ cận chiến gây `dmgPct%`. |
| 18 | `windstorm_array` | Phong Bạo Trận (Windstorm Array) | `wind` | `under_attack` · `C E 5` | `22 / 144 / 0 / 0 / 0 / 4 / 0 / 0 / 0 / 0 / 0` | `28 / 95 / 0 / 0 / 0 / 2 / 0 / 0 / 2 / 0 / 0` | Phản đòn trực tiếp `dmgPct%` baseAtk lên kẻ tấn công (trừ Bạo Viêm Châu). |
| 19 | `gale_palm` | Liệt Phong Chưởng (Gale Palm) | `wind` | `additional_attack` · `C E 5` | `27 / 108 / 0 / 0 / 0 / 4 / 0 / 0 / 0 / 0 / 0` | `26 / 108 / 0 / 0 / 0 / 4 / 0 / 0 / 0 / 0 / 0` | Đòn phụ cận chiến đánh bồi `dmgPct%`. |
| 20 | `rasengan` | Loa Toàn Hoàn (Rasengan) | `wind` | `by_yourself` · `C E 5` | `26 / 180 / 0 / 0 / 0 / 4 / 0 / 0 / 0 / 30 / 0` | `25 / 165 / 0 / 0 / 0 / 4 / 0 / 0 / 0 / 25 / 0` | Sát thương cực lớn; bản thân chịu phản lực `Eff%` sát thương vừa gây. |
| 21 | `lotus_skill` | Liên Hoa (Lotus Skill) | `body` | `by_yourself` | `23 / 250 / 0 / 0 / 0 / 4 / 8 / 0 / 0 / 25 / 0` | `22 / 210 / 0 / 0 / 0 / 4 / 6 / 0 / 5 / 20 / 0` | Đòn bùng nổ cao nhất; tự rơi vào Suy Yếu (`-Eff%` Chặn, `interval *= 1.25`). |
| 22 | `great_strength` | Quái Lực (Great Strength) | `body` | `by_yourself` | `15 / 100 / 7 / 0 / 0 / 4 / 6 / 3 / 0 / 0 / 0` | `14 / 100 / 4.5 / 0 / 0 / 4 / 4.5 / 2 / 6 / 0 / 0` | Đánh `100% + HP%` maxHP địch; gây Choáng cấm phản đòn `under_attack` & cấm hồi sinh. |
| 23 | `eight_trigram_palm` | Bát Quái Chưởng (Eight Trigram) | `body` | `by_yourself` | `28 / 150 / 0 / 0 / 0 / 4 / 0 / 0 / 0 / 200 / 0` | `25 / 135 / 0 / 0 / 0 / 4 / 0 / 0 / 0 / 160 / 0` | Áp lên địch trạng thái tăng chi phí Chakra mọi kỹ năng suốt trận. |
| 24 | `eight_inner_gates` | Bát Môn Độn Giáp (Eight Inner) | `body` | `under_attack` | `100 / 0 / 0 / 0 / 0 / 0 / 0 / 0 / 10 / 10 / 8` | `100 / 0 / 0 / 0 / 0 / 0 / 0 / 0 / 14 / 5 / 5` | Mỗi `CD`s khi bị đánh mở 1 cổng (tối đa `Stk` cổng), tăng tốc đánh. |
| 25 | `puppet` | Khôi Lỗi (Puppet) | `tool` | `additional_attack` · `R` | `33 / 48 / 3 / 0 / 0 / 4 / 60 / 1 / 0 / 0 / 0` | `33 / 60 / 3 / 0 / 0 / 4 / 40 / 1 / 0 / 0 / 0` | 1 lần/trận; đòn phụ tầm xa kèm Độc rút `3%` maxHP/lượt. |
| 26 | `bomb` | Bạo Viêm Châu (Bomb) | `tool` | `by_yourself` · `R` | `33 / 210 / 0 / 0 / 0 / 4 / 0 / 0 / 0 / 25 / 0` | `30 / 185 / 0 / 0 / 0 / 4 / 0 / 0 / 0 / 25 / 0` | Tầm xa (miễn Thổ Bích & Phong Bạo Trận); có tỉ lệ tự trúng đòn ngược. |
| 27 | `liquor` | Túy Tửu (Liquor) | `tool` | `in_combat` | `100 / 0 / 0 / 0 / 0 / 0 / 0 / 1 / 0 / 12 / 0` | `100 / 0 / 0 / 0 / 0 / 0 / 0 / 1 / 0 / 10 / 0` | 1 lần/trận; khiến địch Say (`-Hit%` địch, `+4%` Crit bản thân), mở khóa Bỏng. |
| 28 | `snared` | Cạm Bẫy (Snared) | `tool` | `before_action` | `37 / 0 / 0 / 0 / 0 / 4 / 0 / 0 / 0 / 6 / 0` | `35 / 0 / 0 / 0 / 0 / 4 / 0 / 0 / 0 / 8 / 0` | Trừ `Eff%` Né của địch cho 1 đòn trong lượt đó. |
| 29 | `tailed_beast_heart` | Vĩ Thú Chi Tâm (Tailed Beast) | `seal` | `before_action` | `30 / 0 / 0 / 0 / 0 / 0 / 0 / 0 / 4 / 1 / 0` | `35 / 0 / 0 / 0 / 0 / 0 / 0 / 0 / 4 / 1 / 0` | Giải Bỏng/Độc/Thổ Lưu Hà/Tử Vong Huyễn Cảnh (không giải Choáng/Mị Hoặc). |
| 30 | `cursed_seal` | Thiên Chi Chú Ấn (Cursed Seal) | `seal` | `in_combat` | `100 / 0 / 0 / 0 / 0 / 0 / 0 / 1 / 0 / 50 / 0` | `100 / 0 / 0 / 0 / 0 / 0 / 0 / 1 / 0 / 32 / 0` | 1 lần/trận; tăng công theo máu đã mất và giảm 50% thời lượng Phong Ấn nhận vào. |
| 31 | `five_element_seal` | Ngũ Hành Phong Ấn (Five Element) | `seal` | `by_yourself` · `C` | `27 / 100 / 0 / 0 / 0 / 4 / 25 / 1 / 0 / 0 / 0` | `24 / 100 / 0 / 0 / 0 / 4 / 15 / 1 / 0 / 0 / 0` | 1 lần/trận; khóa toàn bộ kỹ năng Ngũ Hành (`5`) của địch trong `Dur`s. |
| 32 | `dead_demon_seal` | Thi Quỷ Phong Tận (Dead Demon) | `seal` | `by_yourself` · `C` | `27 / 100 / 0 / 0 / 0 / 4 / 25 / 1 / 0 / 70 / 0` | `24 / 100 / 0 / 0 / 0 / 4 / 16 / 1 / 0 / 45 / 0` | 1 lần/trận; giảm `Eff%` dmg (và trần 80% với Thể thuật/Ám sát) + giảm hồi máu của địch. |
| 33 | `assasinate` | Ám Sát (Assasinate) | `illusion` | `by_yourself` | `28 / 100 / 0 / 0 / 0 / 4 / 0 / 0 / 0 / 50 / 0` | `26 / 100 / 0 / 0 / 0 / 4 / 0 / 0 / 0 / 35 / 0` | Hút máu theo `Eff%` sát thương gây ra; **xóa Say, Độc, Bỏng trên mục tiêu** khi trúng. |
| 34 | `substitution` | Thế Thân Thuật (Substitution) | `illusion` | `under_attack` | `17 / 0 / 0 / 0 / 0 / 4 / 0 / 0 / 0 / 100 / 0` | `18 / 0 / 0 / 0 / 0 / 4 / 0 / 4 / 5 / 75 / 0` | Giảm `Eff%` sát thương đòn chính; lây Bỏng; **xung khắc Thổ Bích cùng lượt**. |
| 35 | `sexy_technique` | Mị Hoặc Thuật (Sexy Technique) | `illusion` | `by_yourself` · `C` | `27 / 0 / 0 / 0 / 0 / 4 / 15 / 0 / 0 / 0 / 0` | `24 / 0 / 0 / 0 / 0 / 4 / 8 / 0 / 6 / 0 / 0` | Khóa chân địch nếu địch đang có buff; bị Lôi xóa. |
| 36 | `death_mirage` | Tử Vong Huyễn Cảnh (Death Mirage)| `illusion` | `additional_attack` · `C` | `28 / 0 / 6 / 6 / 0 / 4 / 0 / 0 / 0 / 0 / 0` | `20 / 0 / 2.5 / 5 / 0 / 6 / 0 / 0 / 9 / 0 / 0` | Đòn phụ gieo ảo giác rút HP và Chakra mỗi lượt; biến mất khi địch dùng chiêu `C`. |
| 37 | `mystical_palm` | Hồi Xuân Chưởng (Mystical Palm) | `healing` | `under_attack` · `C` | `22 / 0 / 0 / 0 / 11 / 5 / 0 / 3 / 0 / 0 / 0` | `24 / 0 / 0 / 0 / 14 / 5 / 0 / 3 / 3 / 0 / 0` | Kích hoạt khi HP < 90%; hồi máu theo % máu đã mất và giải Độc. |
| 38 | `pre_healing` | Dự Trị Liệu (Pre-Healing) | `healing` | `after_injury` · `C` | `31 / 0 / 0 / 0 / 3 / 4 / 0 / 3 / 0 / 2 / 0` | `30 / 0 / 0 / 0 / 3.5 / 4 / 0 / 3 / 4 / 2 / 0` | Cài bùa hồi `Heal%` maxHP trong 2 lượt kế tiếp và giải Độc. |
| 39 | `chakra_blade` | Linh Lực Nhận (Chakra Blade) | `healing` | `by_yourself` · `C` | `24 / 100 / 0 / 15 / 0 / 4 / 0 / 0 / 0 / 0 / 0` | `24 / 100 / 0 / 10 / 0 / 4 / 0 / 0 / 0 / 0 / 0` | Đánh `100%` đồng thời đốt lượng Chakra địch bằng `MPd%` maxHP người đánh. |
| 40 | `creation_rebirth` | Tạo Hóa Hồi Sinh (Creation Rebirth)| `healing` | `on_death` · **KHÓA** | `100 / 0 / 0 / 0 / 25 / 0 / 0 / 0 / 0 / 25 / 4` | `60 / 0 / 0 / 0 / 20 / 0 / 0 / 2 / 0 / 20 / 3` | Tỉ lệ hồi sinh với `Heal%` maxHP (chỉ bật khi `allowLockedSkills=true`; bị Choáng Quái Lực chặn). |
| 41 | `amaterasu` | Thiên Chiếu (Amaterasu) | `scroll` | `auto` · `R C E` | `20 / 200 / 0 / 0 / 0 / 4 / 0 / 0 / 0 / 40 / 4` | `18 / 165 / 0 / 0 / 0 / 4 / 0 / 0 / 0 / 30 / 3` | Quyển trục; cộng dồn +4%/tầng sát thương Hỏa + đốt 2 lượt (không thể xóa). |
| 42 | `water_colliding_wave`| Thủy Ba Bạo (Water Colliding) | `scroll` | `auto` · `R C E` | `20 / 250 / 0 / 0 / 0 / 4 / 0 / 0 / 0 / 25 / 0` | `18 / 195 / 0 / 0 / 0 / 4 / 0 / 0 / 0 / 20 / 0` | Quyển trục; **xuyên Kỳ Đảo** và có cơ hội xuyên Giáp. |
| 43 | `izanagi` | Y Tà Na Kỳ (Izanagi) | `scroll` | `under_attack` | `5 / 0 / 0 / 0 / 0 / 4 / 0 / 0 / 0 / 50 / 30` | `5 / 0 / 0 / 0 / 0 / 4 / 0 / 0 / 8 / 35 / 22` | Quyển trục; giảm `Eff%` sát thương nhận vào trong 1 đòn. |

---

## 5. Thuật Toán Cân Bằng Tự Động & Bộ Stress Test (`cores/fine-tunes/autotune.ts`)

Thuật toán Auto-Tune được thiết kế để tự động tìm kiếm điểm cân bằng tối ưu giữa các kỹ năng và thông số toàn cục thông qua mô phỏng hàng loạt.

### 5.1. Quy trình chạy Auto-Tune (`runAutoTune`)
- **Số vòng lặp:** Mặc định `6` vòng (khoảng cấu hình `2 – 12` vòng).
- **Quy mô mẫu:** Mặc định `40` trận mỗi cặp đấu (`20 – 100` trận/kèo).
- **Giới hạn an toàn:** Tối đa `4` điều chỉnh mỗi vòng để tránh hội tụ quá đà (overfitting).
- **Các quy tắc điều chỉnh tự động:**
  1. **Siết trần Né (`maxDodgePct`):** Nếu `worstZero > 38%` (khi đối đầu với bộ `stress_full_dodge`), giảm `maxDodgePct` mỗi lần `-2%` (sàn giới hạn `30%`).
  2. **Nâng sàn Sát thương (`minDamageFloorPct`):** Nếu `worstDraw > 8%` trên các build chuẩn + `stress_full_dodge` (loại trừ `stress_shield_wall` vì build thuần thủ chấp nhận hòa), tăng `minDamageFloorPct` mỗi lần `+2%` (trần giới hạn `14%`).
  3. **Kiểm tra Lôi Từ Thuẫn (`static_field.effectValue`):** Chấp nhận `stress_shield_wall` hòa; chỉ hạ hiệu ứng khiên `-5%` (sàn `40%`) khi `zeroDmgPct > 45%`.
  4. **Giảm sức mạnh chiêu thức vượt trội (`Outlier Nerf`):** Nếu một kỹ năng đóng góp `> 35%` tổng sát thương gây ra của đấu sĩ, ưu tiên hạ theo thứ tự:
     - `hpPctDmg`: `-0.5%` (nếu có).
     - `dmgPct`: `-10%`.
     - `procChance`: `-2%`.
  5. **Cân chỉnh kỹ năng cốt lõi:** Nếu tỉ lệ thắng trung bình của bộ Kiếm Khách Cân Bằng lệch khỏi khoảng lý tưởng `43% – 57%`, điều chỉnh `±2% procChance` cho `rasengan` hoặc `gale_palm`.
  6. **Lưu vết & Khả năng Rollback:** Mọi thay đổi đều được ghi lại vào nhật ký Audit Log (`AutoTuneChange`) kèm snapshot từng vòng (`AutoTuneRoundSummary`), cho phép hoàn tác từng dòng hoặc quay về trạng thái trước thử nghiệm.
  *(Ghi chú: `avgDrawPct` tính trung bình trên 8 build chuẩn, không lấy `max` từ stress test.)*

### 5.2. Vai trò của 2 Bộ Stress Test trong Auto-Tune
- **`stress_full_dodge` (Full Né):** Thử nghiệm áp lực cực đại lên hệ thống Né vs Chính xác. Ngăn chặn meta né bất tử khiến trận đấu bị kéo dài không có sát thương (`zero-damage stall`).
- **`stress_shield_wall` (Tường Khiên):** Thử nghiệm áp lực cực đại lên hệ thống Hồi phục / Giáp / Khiên. Chấp nhận kịch bản hòa khi build thuần thủ thiếu sát thương giết Boss; chỉ can thiệp nếu `zeroDmgPct > 45%`.

---

## 6. Ghi Chú Kỹ Thuật Tham Số Trong Lõi Chiến Đấu

1. **Hằng số Bát Môn (`eight_inner_gates`):**
   - Hàm `getCurrentInterval()` trong `src/engine/combat.ts` hiện áp dụng hệ số tăng tốc đánh cố định `perGate = 0.08` mỗi cổng mở.
2. **Hằng số Túy Tửu (`liquor`):**
   - Khi vào trận, `liquorCritBonus` được cộng cố định `+4%` vào chỉ số bạo kích của người dùng (trong khi tham số `effectValue` dùng để trừ Chính xác của kẻ địch).
3. **Vòng lặp bảo vệ trong mô phỏng đồng bộ (`runSingleBattleSync`):**
   - Có cờ bảo vệ `guard < 2500` (tương đương `250s` logic ở nhịp `100ms`). Nếu nâng `maxBattleSec > 250s`, cần cập nhật ngưỡng `guard` tương ứng.
