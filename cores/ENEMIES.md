# HỆ THỐNG ENEMIES — Nhân Gian Ký (AI Game Cultivator 01)

> Nguồn dữ liệu enemy duy nhất cho hệ thống cân bằng mới.
> Mọi thông số ở đây độc lập với `src/data/worldData.ts`; agent chính có thể parse trực tiếp file này để dựng UI/engine.
> **Quy ước:** mỗi enemy là một block `## enemy <id>`; mỗi skill enemy riêng là `## skill <id>` (tiền tố `e_`, KHÔNG trùng skill người chơi trong `src/data/skills.ts`); mỗi passive enemy là `## passive <id>`.

## 1. Thang cảnh giới (11 bậc, đúng theo `CULTIVATION_REALMS_11`)

| Tier | Cảnh giới | Mốc EXP | Chỉ số người chơi chuẩn (HP / ATK / Giáp / NL / Tốc) |
|------|-----------|---------|------------------------------------------------------|
| 0 | Luyện Khí | 0 | 270 / 52–65 / 45 / 350 / 3.2s |
| 1 | Trúc Cơ | 120 | 345 / 71–88 / 59 / 385 / 3.2s |
| 2 | Kết Đan | 300 | 420 / 90–111 / 73 / 420 / 3.2s |
| 3 | Nguyên Anh | 600 | 495 / 109–134 / 87 / 455 / 3.2s |
| 4 | Hóa Thần | 1050 | 570 / 128–157 / 101 / 490 / 3.2s |
| 5 | Luyện Hư | 1700 | 645 / 147–180 / 115 / 525 / 3.2s |
| 6 | Hợp Thể | 2600 | 720 / 166–203 / 129 / 560 / 3.2s |
| 7 | Đại Thừa | 3800 | 795 / 185–226 / 143 / 595 / 3.2s |
| 8 | Chân Tiên | 5200 | 870 / 204–249 / 157 / 630 / 3.2s |
| 9 | Thánh Giả | 7000 | 945 / 223–272 / 171 / 665 / 3.2s |
| 10 | Đạo Tổ | 9200 | 1020 / 242–295 / 185 / 700 / 3.2s |

**Công thức nền người chơi** (theo `roguelike.ts`): mỗi cảnh giới `+75 HP, +19 ATK min, +23 ATK max, +14 giáp, +35 NL`; khởi đầu `atkMin 52 / atkMax 65 / maxHp 270 / maxChakra 350 / armor 45 / speedSec 3.2 / crit 5% / dodge 4% / hit 4% / armorBreak 10 / block 4% / pierce 2% / antiCrit 2%`.
Công thức sát thương engine (`combat.ts`): `DR = effArmor / (effArmor + 400)`, trần 65%; chặn giảm 35%; chí mạng ×1.75; sàn sát thương `max(10, 8% ATK)`; trận hòa ở 180s; đòn đánh mỗi `speedSec` giây (tối thiểu 1.15s). Nhịp trận mục tiêu: tối đa `≤ 30s`, đa phần trận đánh `normal` không đồ kết thúc trong `≤ 15s`.

## 2. Phân hạng quái (rank)

| Rank | Vai trò | Mục tiêu win-rate người chơi cùng cảnh giới (không đồ, "hên xui") | Win-rate tối thiểu khi có đồ hỗ trợ | Đặc trưng |
|------|---------|--------------------------------------------------------------------|--------------------------------------|-----------|
| `normal` | Quái thường | 0.55 – 0.70 | Đồ vừa (+30%): ≥ 0.95 · Đồ mạnh (+50%): ~1.00 (≥ 0.98) | Dễ giết, tiêu hao HP nhẹ, 0–1 passive |
| `elite` | Tinh anh | 0.45 – 0.58 | Đồ vừa (+30%): ≥ 0.95 · Đồ mạnh (+50%): ~1.00 (≥ 0.98) | Kháng cao, có chiêu phản đòn, đúng 1 passive |
| `boss` | Thủ lĩnh | 0.35 – 0.48 | Đồ vừa (+30%): ≥ 0.90 · Đồ mạnh (+50%): ≥ 0.95 | Máu dày, giáp cao, khó bị giết, 1–2 passive |

**Nguyên tắc cân bằng:**
- Cùng cảnh giới, **không mặc đồ hỗ trợ**: thắng thua "hên xui" — người chơi chuẩn thắng trong dải mục tiêu theo hạng ở trên (không quá dễ, không bất khả thi).
- Cùng cảnh giới, **có đồ hỗ trợ sức mạnh** (mạnh hơn enemy): người chơi phải **chắc thắng** — đồ vừa (+30%) đạt ≥ 95% với normal/elite và ≥ 90% với boss; đồ mạnh (+50%) đạt ~100% với normal/elite và ≥ 95% với boss.
- Thiếu cảnh giới → rủi ro cao.

### 2.1 Các mức đồ hỗ trợ (mô phỏng trong fine-tune)

Mức đồ `g` (0% / 15% / 30% / 50%) nhân **cùng một hệ số** `(1 + g/100)` vào 4 chỉ số chiến đấu chính của người chơi chuẩn cùng cảnh giới `t` (không cộng vào Né/Chính xác/Bạo kích/Kháng):

| Mức đồ | `g` | Công thức chỉ số người chơi | Ghi chú |
|--------|-----|-----------------------------|---------|
| Không đồ | 0% | HP `270+75t`, ATK `52+19t`–`65+23t`, Giáp `45+14t`, Mana `350+35t` | Mốc "hên xui" (dải mục tiêu theo hạng) |
| Đồ nhẹ | 15% | Mỗi chỉ số trên × `1.15` | Có lợi thế rõ nhưng chưa chắc thắng |
| Đồ vừa | 30% | Mỗi chỉ số trên × `1.30` | Phải thắng chắc: ≥ 95% normal/elite, ≥ 90% boss |
| Đồ mạnh | 50% | Mỗi chỉ số trên × `1.50` | Phải thắng gần như tuyệt đối: ~100% normal/elite, ≥ 95% boss |

Công thức làm tròn: `HP = round((270+75t) × mul)`, `Mana = round((350+35t) × mul)`, `ATK min/max = round((52+19t) × mul)` / `round((65+23t) × mul)`, `Giáp = round((45+14t) × mul)`, với `mul = 1 + g/100`. Skill, tốc độ đánh và các chỉ số phụ (crit/dodge/hit/resist/armorBreak/block/pierce) giữ nguyên. Script `scripts/finetune-enemies.mjs` đo win-rate ở cả 4 mức trên cùng bộ seed để kiểm tra đồng thời hai điều kiện.

## 3. Hệ enemy (10 hệ chiến đấu)

| Hệ | Đặc trưng | Kháng thiên về |
|----|-----------|----------------|
| `fire` | Sát thương đốt nóng, bùng nổ | chống `water` |
| `water` | Bào mòn, hồi phục, phản đòn | chống `fire` |
| `earth` | Giáp cao, phản lực, khóa chân | chống `lightning` |
| `lightning` | Tốc độ, sát thương xuyên giáp | chống `wind` |
| `wind` | Né tránh cao, liên kích | chống `earth` |
| `body` | Máu nhiều, cận chiến nặng | chống `tool` |
| `tool` | Sát thương tầm xa, gây độc | chống `body` |
| `seal` | Khóa kỹ năng, phong ấn | chống `healing` |
| `illusion` | Ảo ảnh, né, hút máu | chống `seal` |
| `healing` | Hồi phục, khiên, trường thọ | chống `illusion` |

## 4. Hệ skill riêng của enemy (KHÔNG dùng skill người chơi)

Mỗi skill enemy có: `element`, `trigger` (`active` = chủ động theo lượt; `reactive` = phản đòn khi bị đánh), `procChance`, `dmgPct`, `cooldown`, `manaCost`, `effectType`, `effectValue`, `effectDuration`, `description`.

### 4.1 Cơ chế mana

- Mỗi lần kích hoạt skill (kể cả `reactive`) enemy tiêu tốn `manaCost` điểm mana (số phẳng).
- Không đủ mana → **không dùng skill** (`active` lẫn `reactive` đều bị chặn), enemy buộc đánh thường.
- Hồi mana: đầu mỗi lượt hành động của bản thân, enemy hồi **8% `mana` tối đa**; khi phải đánh thường (không ra được skill nào), hồi thêm **4% `mana` tối đa**. Có passive `manaRegen` thì cộng thêm đúng `effectValue` % mỗi lượt.
- Nhờ đó mana là tài nguyên thật: skill mạnh (`manaCost` cao) sẽ có nhịp rỗi bắt buộc nếu enemy spam liên tục.

### 4.2 Hiệu ứng trạng thái tham số hoá

Chỉ các trường dưới đây được script fine-tune đọc và mô phỏng:

| `effectType` | `effectValue` (đơn vị) | `effectDuration` | Ý nghĩa |
|--------------|------------------------|------------------|---------|
| `burn` | % HP tối đa đối thủ mỗi lượt | số lượt | Thiêu đốt (DoT) đầu lượt đối thủ |
| `poison` | % HP tối đa đối thủ mỗi lượt | số lượt | Trúng độc (DoT) đầu lượt đối thủ |
| `armorBreak` | giáp giảm phẳng | số lượt | Giảm giáp đối thủ khi tính DR |
| `stun` | số lượt bị choáng | số lượt | Đối thủ mất lượt hành động |
| `slow` | % tăng khoảng cách đòn đánh của đối thủ | số lượt | `speedSec` đối thủ × (1 + value/100) |
| `lifesteal` | % sát thương gây ra hồi thành HP | 0 | Hút máu khi chiêu trúng đích |
| `heal` | % HP tối đa bản thân hồi | 0 | Tự hồi máu ngay khi kích hoạt |
| `shield` | % HP tối đa thành điểm khiên | số lượt | Khiên hấp thụ sát thương nhận vào |
| `dodgeDown` | % Né bị giảm phẳng của đối thủ | số lượt | Bào mòn Né đối thủ |
| `seal` | số lượt đối thủ bị cấm skill chủ động | số lượt | Đối thủ buộc đánh thường |

### 4.3 Passive enemy

Mỗi passive là một block `## passive <id>` với `effectType`, `effectValue`, `description`; enemy khai báo danh sách ở trường `passive` (cách nhau bởi `;`, `null` nếu không có).

| `effectType` | `effectValue` (đơn vị) | Ý nghĩa |
|--------------|------------------------|---------|
| `dodgeUp` | +% Né phẳng | Tăng Né của bản thân |
| `critUp` | +% Bạo kích phẳng | Tăng tỉ lệ chí mạng |
| `atkUp` | +% Công | Nhân ATK min/max |
| `hpUp` | +% HP tối đa | Nhân HP tối đa |
| `armorUp` | + giáp phẳng | Cộng giáp |
| `lifesteal` | +% hút máu | Hút máu mọi đòn đánh (kể cả đánh thường) |
| `damageReduction` | % giảm sát thương nhận vào | Giảm phẳng sát thương phải chịu |
| `manaRegen` | +% `mana` tối đa mỗi lượt | Hồi thêm mana |
| `regen` | +% HP tối đa mỗi lượt | Tự hồi HP đầu mỗi lượt |

## 5. Danh sách skill enemy

## skill e_ember_lash
name: Viêm Tiên Quất
element: fire
trigger: active
procChance: 30
dmgPct: 135
cooldown: 0
manaCost: 28
effectType: burn
effectValue: 3
effectDuration: 2
description: Quất roi lửa gây sát thương chủ động và thiêu đốt 3% HP tối đa mỗi lượt trong 2 lượt.

## skill e_ash_veil
name: Tro Màn Che
element: fire
trigger: reactive
procChance: 26
dmgPct: 95
cooldown: 2
manaCost: 22
effectType: burn
effectValue: 2
effectDuration: 2
description: Hóa tro né đòn rồi phản công nóng, thiêu đốt 2% HP tối đa trong 2 lượt.

## skill e_tidal_crush
name: Thủy Triều Vỡ
element: water
trigger: active
procChance: 28
dmgPct: 140
cooldown: 0
manaCost: 30
effectType: slow
effectValue: 15
effectDuration: 2
description: Dâng sóng đập vỡ gây sát thương lớn và làm chậm nhịp đòn đối thủ 15% trong 2 lượt.

## skill e_frost_aegis
name: Băng Giáp Phản
element: water
trigger: reactive
procChance: 24
dmgPct: 90
cooldown: 2
manaCost: 22
effectType: shield
effectValue: 8
effectDuration: 2
description: Đóng băng lớp giáp, phản đòn và tạo khiên 8% HP tối đa trong 2 lượt.

## skill e_stone_hammer
name: Thạch Chùy Nặng
element: earth
trigger: active
procChance: 27
dmgPct: 150
cooldown: 0
manaCost: 32
effectType: armorBreak
effectValue: 12
effectDuration: 2
description: Búa đá giáng xuống, sát thương cao và phá 12 giáp đối thủ trong 2 lượt.

## skill e_quake_shell
name: Chấn Giáp
element: earth
trigger: reactive
procChance: 18
dmgPct: 80
cooldown: 3
manaCost: 24
effectType: stun
effectValue: 1
effectDuration: 1
description: Rung chấn địa mạch phản đòn và làm choáng đối thủ 1 lượt.

## skill e_storm_bolt
name: Lôi Kích Xuyên
element: lightning
trigger: active
procChance: 30
dmgPct: 130
cooldown: 0
manaCost: 26
effectType: armorBreak
effectValue: 10
effectDuration: 1
description: Tia sét xuyên giáp gây sát thương nhanh, phá 10 giáp trong 1 lượt.

## skill e_static_ward
name: Tĩnh Điện Hộ
element: lightning
trigger: reactive
procChance: 25
dmgPct: 95
cooldown: 2
manaCost: 20
effectType: shield
effectValue: 7
effectDuration: 1
description: Vỏ tĩnh điện phản đòn và tạo khiên 7% HP tối đa trong 1 lượt.

## skill e_gale_slash
name: Phong Nhận
element: wind
trigger: active
procChance: 26
dmgPct: 118
cooldown: 0
manaCost: 24
effectType: dodgeDown
effectValue: 6
effectDuration: 2
description: Lưỡi gió cắt nhanh, giảm 6% Né đối thủ trong 2 lượt.

## skill e_whirl_evade
name: Cuồng Xoáy Né
element: wind
trigger: reactive
procChance: 24
dmgPct: 75
cooldown: 2
manaCost: 18
effectType: dodgeDown
effectValue: 5
effectDuration: 1
description: Xoáy tránh đòn rồi phản lại bằng lưỡi gió, giảm 5% Né đối thủ 1 lượt.

## skill e_iron_fist
name: Thiết Quyền
element: body
trigger: active
procChance: 28
dmgPct: 155
cooldown: 0
manaCost: 30
effectType: lifesteal
effectValue: 12
effectDuration: 0
description: Quyền thép nặng gây sát thương cận chiến lớn và hút 12% sát thương thành HP.

## skill e_blood_roar
name: Huyết Rống
element: body
trigger: reactive
procChance: 20
dmgPct: 80
cooldown: 3
manaCost: 20
effectType: lifesteal
effectValue: 15
effectDuration: 0
description: Gầm máu phản chấn nhẹ và hút 15% sát thương gây ra thành HP.

## skill e_needle_rain
name: Phi Châm Mưa
element: tool
trigger: active
procChance: 30
dmgPct: 120
cooldown: 0
manaCost: 26
effectType: poison
effectValue: 3
effectDuration: 2
description: Mưa kim châm tầm xa gây sát thương và trúng độc 3% HP tối đa mỗi lượt trong 2 lượt.

## skill e_trap_snare
name: Cạm Bẫy
element: tool
trigger: reactive
procChance: 24
dmgPct: 90
cooldown: 2
manaCost: 20
effectType: slow
effectValue: 12
effectDuration: 2
description: Đặt bẫy khóa chân kẻ tấn công, làm chậm 12% trong 2 lượt.

## skill e_ward_seal
name: Phong Ấn Phù
element: seal
trigger: active
procChance: 22
dmgPct: 110
cooldown: 1
manaCost: 30
effectType: seal
effectValue: 1
effectDuration: 1
description: Phù ấn khóa kỹ năng đối thủ: cấm dùng skill chủ động 1 lượt.

## skill e_binding_chain
name: Trói Hồn Xích
element: seal
trigger: reactive
procChance: 20
dmgPct: 75
cooldown: 3
manaCost: 22
effectType: slow
effectValue: 10
effectDuration: 2
description: Xích hồn trói buộc, phản đòn và làm chậm nhịp đòn đối thủ 15% trong 2 lượt.

## skill e_mirage_strike
name: Ảo Ảnh Kích
element: illusion
trigger: active
procChance: 28
dmgPct: 130
cooldown: 0
manaCost: 26
effectType: lifesteal
effectValue: 10
effectDuration: 0
description: Đòn ảnh khó đoán hướng, hút 10% sát thương gây ra thành HP.

## skill e_fade_step
name: Biến Mất
element: illusion
trigger: reactive
procChance: 30
dmgPct: 80
cooldown: 2
manaCost: 18
effectType: dodgeDown
effectValue: 6
effectDuration: 1
description: Tan vào ảo ảnh né đòn rồi phản lại, giảm 6% Né đối thủ 1 lượt.

## skill e_vital_mend
name: Sinh Cơ Hồi
element: healing
trigger: active
procChance: 25
dmgPct: 100
cooldown: 2
manaCost: 28
effectType: heal
effectValue: 10
effectDuration: 0
description: Hồi 10% HP tối đa bản thân và gây sát thương nhẹ lên đối thủ.

## skill e_guard_aura
name: Hộ Thể Quang
element: healing
trigger: reactive
procChance: 24
dmgPct: 90
cooldown: 2
manaCost: 22
effectType: shield
effectValue: 10
effectDuration: 2
description: Quang giáp phản đòn nhẹ và tạo khiên 10% HP tối đa trong 2 lượt.

## 6. Danh sách passive enemy

## passive e_p_wind
name: Phong Hành
effectType: dodgeUp
effectValue: 4
description: +4% Né phẳng.

## passive e_p_fire
name: Hỏa Tâm
effectType: atkUp
effectValue: 6
description: +6% Công.

## passive e_p_water
name: Thủy Nhuận
effectType: manaRegen
effectValue: 4
description: +4% mana tối đa mỗi lượt.

## passive e_p_earth
name: Thổ Giáp
effectType: armorUp
effectValue: 8
description: +8 giáp phẳng.

## passive e_p_lightning
name: Lôi Tốc
effectType: critUp
effectValue: 4
description: +4% Bạo kích phẳng.

## passive e_p_body
name: Nhục Thân
effectType: hpUp
effectValue: 8
description: +8% HP tối đa.

## passive e_p_tool
name: Cơ Quan Độc
effectType: lifesteal
effectValue: 5
description: Hút 5% sát thương mọi đòn đánh thành HP.

## passive e_p_seal
name: Ấn Thủ
effectType: damageReduction
effectValue: 5
description: Giảm phẳng 5% sát thương nhận vào.

## passive e_p_illusion
name: Ảo Thân
effectType: dodgeUp
effectValue: 5
description: +5% Né phẳng.

## passive e_p_healing
name: Sinh Cơ
effectType: regen
effectValue: 2
description: Hồi 2% HP tối đa đầu mỗi lượt.

## passive e_p_boss_savage
name: Hung Sát
effectType: atkUp
effectValue: 6
description: +6% Công (passive cấp thủ lĩnh).

## passive e_p_boss_overlord
name: Bá Thể
effectType: damageReduction
effectValue: 6
description: Giảm phẳng 6% sát thương nhận vào (passive cấp thủ lĩnh).

## 7. Danh sách enemy theo tier (33 enemy)

### Tier 0 — Luyện Khí

## enemy e_t0_normal
name: Sơn Lang Hoang
tier: 0
realm: Luyện Khí
rank: normal
element: wind
hp: 258
armor: 41
mana: 260
speed: 3.1
atkMin: 47
atkMax: 59
critPct: 4
dodgePct: 6
hitPct: 4
resist: 0
skills: e_gale_slash; e_whirl_evade
passive: e_p_wind

## enemy e_t0_elite
name: Lâm Gia Đấu Sĩ
tier: 0
realm: Luyện Khí
rank: elite
element: body
hp: 267
armor: 41
mana: 300
speed: 3.0
atkMin: 40
atkMax: 50
critPct: 6
dodgePct: 5
hitPct: 5
resist: 8
skills: e_iron_fist; e_blood_roar
passive: e_p_body

## enemy e_t0_boss
name: Huyết Lang Bang Chủ
tier: 0
realm: Luyện Khí
rank: boss
element: tool
hp: 257
armor: 40
mana: 340
speed: 2.9
atkMin: 35
atkMax: 44
critPct: 8
dodgePct: 5
hitPct: 7
resist: 12
skills: e_needle_rain; e_trap_snare; e_iron_fist
passive: e_p_tool; e_p_boss_overlord

### Tier 1 — Trúc Cơ

## enemy e_t1_normal
name: Lôi Uyên Tạp Dịch
tier: 1
realm: Trúc Cơ
rank: normal
element: lightning
hp: 317
armor: 52
mana: 300
speed: 3.0
atkMin: 62
atkMax: 76
critPct: 5
dodgePct: 5
hitPct: 5
resist: 4
skills: e_storm_bolt; e_static_ward
passive: e_p_lightning

## enemy e_t1_elite
name: Độc Xà Trại Chủ
tier: 1
realm: Trúc Cơ
rank: elite
element: earth
hp: 341
armor: 54
mana: 340
speed: 2.9
atkMin: 54
atkMax: 67
critPct: 7
dodgePct: 5
hitPct: 6
resist: 10
skills: e_stone_hammer; e_quake_shell
passive: e_p_earth

## enemy e_t1_boss
name: Lôi Yêu Soái
tier: 1
realm: Trúc Cơ
rank: boss
element: lightning
hp: 346
armor: 54
mana: 380
speed: 2.8
atkMin: 51
atkMax: 62
critPct: 9
dodgePct: 6
hitPct: 8
resist: 15
skills: e_storm_bolt; e_static_ward; e_gale_slash
passive: e_p_lightning; e_p_boss_savage

### Tier 2 — Kết Đan

## enemy e_t2_normal
name: Sa Mạc Lang Vương
tier: 2
realm: Kết Đan
rank: normal
element: wind
hp: 416
armor: 67
mana: 340
speed: 2.95
atkMin: 83
atkMax: 103
critPct: 6
dodgePct: 7
hitPct: 6
resist: 6
skills: e_gale_slash; e_whirl_evade
passive: e_p_wind

## enemy e_t2_elite
name: Âm Khôi Pháp Sư
tier: 2
realm: Kết Đan
rank: elite
element: illusion
hp: 434
armor: 68
mana: 380
speed: 2.85
atkMin: 71
atkMax: 87
critPct: 8
dodgePct: 7
hitPct: 7
resist: 12
skills: e_mirage_strike; e_fade_step
passive: e_p_illusion

## enemy e_t2_boss
name: Hoàng Phủ Thạch
tier: 2
realm: Kết Đan
rank: boss
element: earth
hp: 366
armor: 63
mana: 420
speed: 2.75
atkMin: 57
atkMax: 70
critPct: 10
dodgePct: 5
hitPct: 8
resist: 18
skills: e_stone_hammer; e_quake_shell; e_trap_snare
passive: e_p_earth; e_p_boss_overlord

### Tier 3 — Nguyên Anh

## enemy e_t3_normal
name: Hải Tặc Thủy Quái
tier: 3
realm: Nguyên Anh
rank: normal
element: water
hp: 455
armor: 77
mana: 380
speed: 2.9
atkMin: 95
atkMax: 117
critPct: 7
dodgePct: 6
hitPct: 7
resist: 8
skills: e_tidal_crush; e_frost_aegis
passive: e_p_water

## enemy e_t3_elite
name: Phù Sư Hộ Pháp
tier: 3
realm: Nguyên Anh
rank: elite
element: seal
hp: 556
armor: 82
mana: 420
speed: 2.8
atkMin: 92
atkMax: 113
critPct: 9
dodgePct: 6
hitPct: 8
resist: 15
skills: e_ward_seal; e_binding_chain
passive: e_p_seal

## enemy e_t3_boss
name: Loạn Ma Hải Chủ
tier: 3
realm: Nguyên Anh
rank: boss
element: water
hp: 462
armor: 78
mana: 460
speed: 2.7
atkMin: 73
atkMax: 90
critPct: 11
dodgePct: 6
hitPct: 9
resist: 22
skills: e_tidal_crush; e_frost_aegis; e_ward_seal
passive: e_p_water; e_p_boss_overlord

### Tier 4 — Hóa Thần

## enemy e_t4_normal
name: Xích Diệm Yêu Hổ
tier: 4
realm: Hóa Thần
rank: normal
element: fire
hp: 524
armor: 89
mana: 420
speed: 2.85
atkMin: 111
atkMax: 136
critPct: 8
dodgePct: 6
hitPct: 7
resist: 10
skills: e_ember_lash; e_ash_veil
passive: e_p_fire

## enemy e_t4_elite
name: Kim Bằng Yêu Tướng
tier: 4
realm: Hóa Thần
rank: elite
element: wind
hp: 564
armor: 92
mana: 460
speed: 2.75
atkMin: 97
atkMax: 119
critPct: 10
dodgePct: 8
hitPct: 9
resist: 18
skills: e_gale_slash; e_whirl_evade; e_blood_roar
passive: e_p_wind

## enemy e_t4_boss
name: Thiên Long Yêu Soái
tier: 4
realm: Hóa Thần
rank: boss
element: wind
hp: 572
armor: 92
mana: 500
speed: 2.65
atkMin: 90
atkMax: 111
critPct: 12
dodgePct: 8
hitPct: 10
resist: 26
skills: e_gale_slash; e_whirl_evade; e_iron_fist
passive: e_p_wind; e_p_boss_savage

### Tier 5 — Luyện Hư

## enemy e_t5_normal
name: Dị Ma Ảo Ảnh
tier: 5
realm: Luyện Hư
rank: normal
element: illusion
hp: 638
armor: 105
mana: 460
speed: 2.8
atkMin: 135
atkMax: 166
critPct: 9
dodgePct: 7
hitPct: 8
resist: 12
skills: e_mirage_strike; e_fade_step
passive: e_p_illusion

## enemy e_t5_elite
name: Hắc Lôi Ma Tướng
tier: 5
realm: Luyện Hư
rank: elite
element: lightning
hp: 591
armor: 102
mana: 500
speed: 2.7
atkMin: 104
atkMax: 128
critPct: 11
dodgePct: 8
hitPct: 10
resist: 22
skills: e_storm_bolt; e_static_ward; e_binding_chain
passive: e_p_lightning

## enemy e_t5_boss
name: Dị Ma Vương
tier: 5
realm: Luyện Hư
rank: boss
element: illusion
hp: 615
armor: 103
mana: 540
speed: 2.6
atkMin: 100
atkMax: 123
critPct: 13
dodgePct: 9
hitPct: 11
resist: 30
skills: e_mirage_strike; e_fade_step; e_ward_seal
passive: e_p_illusion; e_p_boss_savage

### Tier 6 — Hợp Thể

## enemy e_t6_normal
name: Đấu Giả Gia Mã
tier: 6
realm: Hợp Thể
rank: normal
element: fire
hp: 662
armor: 114
mana: 500
speed: 2.75
atkMin: 144
atkMax: 177
critPct: 10
dodgePct: 7
hitPct: 9
resist: 14
skills: e_ember_lash; e_ash_veil
passive: e_p_fire

## enemy e_t6_elite
name: Hồn Điện Hộ Pháp
tier: 6
realm: Hợp Thể
rank: elite
element: seal
hp: 611
armor: 111
mana: 540
speed: 2.65
atkMin: 111
atkMax: 136
critPct: 12
dodgePct: 8
hitPct: 11
resist: 26
skills: e_ward_seal; e_binding_chain; e_ash_veil
passive: e_p_seal

## enemy e_t6_boss
name: Hồn Điện Đan Tôn
tier: 6
realm: Hợp Thể
rank: boss
element: healing
hp: 569
armor: 110
mana: 580
speed: 2.55
atkMin: 97
atkMax: 119
critPct: 14
dodgePct: 8
hitPct: 12
resist: 34
skills: e_vital_mend; e_guard_aura; e_ward_seal
passive: e_p_healing; e_p_boss_overlord

### Tier 7 — Đại Thừa

## enemy e_t7_normal
name: Bắc Linh Học Viên
tier: 7
realm: Đại Thừa
rank: normal
element: seal
hp: 787
armor: 131
mana: 540
speed: 2.7
atkMin: 171
atkMax: 208
critPct: 11
dodgePct: 8
hitPct: 10
resist: 16
skills: e_ward_seal; e_binding_chain
passive: e_p_seal

## enemy e_t7_elite
name: Bắc Linh Thủ Tịch
tier: 7
realm: Đại Thừa
rank: elite
element: lightning
hp: 680
armor: 123
mana: 580
speed: 2.6
atkMin: 125
atkMax: 152
critPct: 13
dodgePct: 9
hitPct: 12
resist: 30
skills: e_storm_bolt; e_static_ward; e_mirage_strike
passive: e_p_lightning

## enemy e_t7_boss
name: Hắc Long Chí Tôn
tier: 7
realm: Đại Thừa
rank: boss
element: body
hp: 579
armor: 119
mana: 620
speed: 2.5
atkMin: 101
atkMax: 123
critPct: 15
dodgePct: 8
hitPct: 13
resist: 38
skills: e_iron_fist; e_blood_roar; e_quake_shell
passive: e_p_body; e_p_boss_savage

### Tier 8 — Chân Tiên

## enemy e_t8_normal
name: Thương Khung Thủ Vệ
tier: 8
realm: Chân Tiên
rank: normal
element: tool
hp: 830
armor: 141
mana: 580
speed: 2.65
atkMin: 183
atkMax: 223
critPct: 12
dodgePct: 8
hitPct: 11
resist: 18
skills: e_needle_rain; e_trap_snare
passive: e_p_tool

## enemy e_t8_elite
name: Lôi Đế Khí Linh
tier: 8
realm: Chân Tiên
rank: elite
element: lightning
hp: 705
armor: 133
mana: 620
speed: 2.55
atkMin: 132
atkMax: 160
critPct: 14
dodgePct: 10
hitPct: 13
resist: 34
skills: e_storm_bolt; e_static_ward; e_needle_rain
passive: e_p_lightning

## enemy e_t8_boss
name: Khí Linh Thương Khung
tier: 8
realm: Chân Tiên
rank: boss
element: tool
hp: 704
armor: 134
mana: 660
speed: 2.45
atkMin: 122
atkMax: 148
critPct: 16
dodgePct: 9
hitPct: 14
resist: 42
skills: e_needle_rain; e_trap_snare; e_iron_fist
passive: e_p_tool; e_p_boss_overlord

### Tier 9 — Thánh Giả

## enemy e_t9_normal
name: Hư Ảnh Chí Tôn
tier: 9
realm: Thánh Giả
rank: normal
element: illusion
hp: 869
armor: 151
mana: 620
speed: 2.6
atkMin: 194
atkMax: 236
critPct: 13
dodgePct: 9
hitPct: 12
resist: 20
skills: e_mirage_strike; e_fade_step
passive: e_p_illusion

## enemy e_t9_elite
name: Tam Đạo Ấn Linh
tier: 9
realm: Thánh Giả
rank: elite
element: seal
hp: 850
armor: 150
mana: 660
speed: 2.5
atkMin: 157
atkMax: 191
critPct: 15
dodgePct: 9
hitPct: 14
resist: 38
skills: e_ward_seal; e_binding_chain; e_vital_mend
passive: e_p_seal

## enemy e_t9_boss
name: Thượng Cổ Chí Tôn
tier: 9
realm: Thánh Giả
rank: boss
element: body
hp: 641
armor: 139
mana: 700
speed: 2.4
atkMin: 115
atkMax: 140
critPct: 17
dodgePct: 9
hitPct: 15
resist: 46
skills: e_iron_fist; e_blood_roar; e_quake_shell
passive: e_p_body; e_p_boss_savage

### Tier 10 — Đạo Tổ

## enemy e_t10_normal
name: Dị Ma Tàn Quân
tier: 10
realm: Đạo Tổ
rank: normal
element: illusion
hp: 866
armor: 159
mana: 660
speed: 2.55
atkMin: 197
atkMax: 241
critPct: 14
dodgePct: 10
hitPct: 13
resist: 22
skills: e_mirage_strike; e_fade_step
passive: e_p_illusion

## enemy e_t10_elite
name: Tà Thần Thị Vệ
tier: 10
realm: Đạo Tổ
rank: elite
element: seal
hp: 715
armor: 150
mana: 700
speed: 2.45
atkMin: 138
atkMax: 169
critPct: 16
dodgePct: 10
hitPct: 15
resist: 42
skills: e_ward_seal; e_binding_chain; e_guard_aura
passive: e_p_seal

## enemy e_t10_boss
name: Tà Thần
tier: 10
realm: Đạo Tổ
rank: boss
element: seal
hp: 768
armor: 155
mana: 760
speed: 2.35
atkMin: 136
atkMax: 165
critPct: 18
dodgePct: 10
hitPct: 16
resist: 50
skills: e_ward_seal; e_binding_chain; e_vital_mend; e_mirage_strike
passive: e_p_seal; e_p_boss_overlord
