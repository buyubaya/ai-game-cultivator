# 02.3 — Sự Kiện, Cổng Điều Kiện & Giải Quyết Lựa Chọn (`EVENTS_AND_CHOICES`)

> Quy định vòng đời node **`event`** (luôn tồn tại, không hết hạn theo năm), hệ thống cổng điều kiện **`EventRequirements`**, xáo trộn lựa chọn chống học thuộc lòng, và thứ tự áp dụng hiệu ứng khi người chơi chọn một nhánh.

---

## 1. Tính Khả Dụng & Chống Lặp Sự Kiện

- **Không hết hạn theo năm:** Khác với `secretRealm` và `inheritance`, node `event` cố định của map không hết hạn theo `year` để người chơi luôn giữ được mạch cốt truyện chính.
- **Cửa sổ chống lặp (`RECENT_EVENT_WINDOW = 4` `[TUNE]`):**
  - Khi rút sự kiện ngẫu nhiên từ pool lặp của map `g`, loại bỏ các `eventId` nằm trong `state.recentEventIdsByGroup[g]` (`4` sự kiện gần nhất).
  - Nếu pool sau khi lọc bị rỗng → quay về toàn bộ pool của map `g` để tránh kẹt.
- **Xáo trộn lựa chọn chống học thuộc lòng:**
  - Khi mở `event` / `secretRealm` / `inheritance`, engine tạo bản sao danh sách `choices` và **xáo bằng Fisher–Yates dùng `state.rngState`** (không sửa dữ liệu gốc, không làm mất/trùng `choiceId`, giữ nguyên trạng thái khóa từng lựa chọn).

---

## 2. Hệ Thống Cổng Điều Kiện (`EventRequirements`)

Kiểu `EventRequirements` và `RejectedReason` được chuẩn hóa tại `01_core/CONTRACTS.md`:

| Trường điều kiện | Biểu thức kiểm tra logic | Mã lý do (`RejectedReason`) |
| :--- | :--- | :--- |
| `reqFlags: string[]` | Mọi cờ `f` thỏa `state.flags[f] === true` | `REQ_FLAG_MISSING` |
| `reqCompletedEvents: string[]` | Mọi `e` thuộc `state.completedEventIds` | `REQ_EVENT_PREREQ` |
| `reqMinLevel: number` | `state.level >= reqMinLevel` | `REQ_LEVEL_TOO_LOW` |
| `reqMinRealm: number` | `state.realmId >= reqMinRealm` | `REQ_REALM_TOO_LOW` |
| `reqMinBody: number` | `computedBody(state) >= reqMinBody` | `REQ_BODY_TOO_LOW` |
| `reqMinSpirit: number` | `computedSpirit(state) >= reqMinSpirit` | `REQ_SPIRIT_TOO_LOW` |
| `reqKarmaMin: number` | `state.karma >= reqKarmaMin` *(vd. nhánh chính đạo `> 65`, `> 70`)* | `REQ_KARMA_TOO_LOW` |
| `reqKarmaMax: number` | `state.karma <= reqKarmaMax` *(vd. nhánh ma đạo `< 30`, `< 15`)* | `REQ_KARMA_TOO_HIGH` |
| `reqElement: ElementId` | `state.startingElement === reqElement` | `REQ_ELEMENT_MISMATCH` |

---

## 3. Luật Giải Quyết Lựa Chọn (`resolveEventChoice`)

Khi người chơi gửi `{ type: 'resolveEventChoice', eventId, choiceId }`:

1. **Kiểm tra điều kiện (`EventRequirements`):** Nếu thiếu bất kỳ điều kiện nào của `event` hoặc `choice` → trả `accepted: false` kèm `RejectedReason`, không đổi tài nguyên/trạng thái.
2. **Nhánh trung tính (`noRewardNoPenalty: true` / `outcomeType: 'neutral'`):**
   - Không cộng thưởng (`exp = 0`, `spiritStones = 0`, `stats = {}`, `equipments = []`, `karma = 0`), không phạt (`hpLoss = 0`, `karmaLoss = 0`, không giao tranh).
   - Kết thúc sự kiện bình an.
3. **Nhánh khóa chiến đấu (`boss` hoặc `inheritance` với `requiresCombat: true`):**
   - Mọi lựa chọn có phần thưởng **không được trả thưởng trực tiếp**; bắt buộc mở giao tranh (`allowFlee: false`).
   - **Chỉ khi thắng trận** mới giải ngân phần thưởng của lựa chọn; thua (hoặc rút lui nếu có cơ chế ngoài trận) thì **0 phần thưởng** và **không có thưởng an ủi**.
4. **Nhánh có rủi ro xác suất (`chance < 1` và không bị khóa combat):**
   ```text
   spiritEventBonus = min(0.15, max(0, computedSpirit - 10) * 0.005)   // [TUNE]
   finalChance      = clamp(chance + spiritEventBonus + innateEventChanceBonus, 0.05, 0.95)
   ```
   Rút `roll = nextRandom(rng)`:
   - Nếu `roll > finalChance` → **Thất bại**: chỉ áp dụng `failEffects` (thường trừ HP/linh thạch/EXP; **giữ tối thiểu `1` HP — không sự kiện nào giết ngay**).
   - Nếu `roll <= finalChance` → **Thành công**: áp dụng `effects`.
5. **Thứ tự áp dụng `ChoiceEffectSpec` (khi thành công, hoặc sau khi thắng trận ở bước 3):**
   1. `exp`: nếu `> 0` đi qua pipeline nhân thưởng dương (`05_balance/TUNEABLES_AND_CURVES.md`); nếu `< 0` trừ thẳng (sàn `0`).
   2. `spiritStones`: nếu `> 0` đi qua pipeline nhân thưởng dương; nếu `< 0` trừ thẳng (sàn `0`).
   3. `hp` / `hpPct` / `hpLossPct`: luôn kẹp kết quả trong `[1, computedMaxHp]` (không tụt về `0`).
   4. `chakraPct`: kẹp `[0, computedMaxChakra]`.
   5. `karma` / `karmaLoss`: tuân theo công thức chuẩn tại `01_core/CONTRACTS.md` (kẹp `[0, 100]`; nếu bị trừ `karma` khi đang `karma < 50`, cộng thêm `extraLoss = round(|50 - karma| * KARMA_PENALTY_SCALE_PER_PT)`). Lựa chọn mang phạt trực tiếp vẫn áp dụng `hpLossPct` (sàn `1 HP`) và trừ `karma` ngay cả khi `chance === 1`.
   6. `aptitudeDelta`: nguồn hiếm tăng Tư chất sau khi tạo nhân vật (vẫn bị kẹp trần hiệu quả `10`).
   7. `flags` / `completedEventIds`.
   8. `itemIds` / `equipmentIds` / `skillIds` / `petIds`.
   9. `startStoryChain`: ghi bước kế tiếp vào `activeStoryChains`.
   10. `fightEnemyId`: vào giao tranh bắt buộc (`allowFlee: false`).
   11. `ageDelta`: cập nhật `year` / `age` và kiểm tra `dead_old_age` ngay lập tức (`02_world/TIME_AND_LIFESPAN.md`).
   12. `ending`: kích hoạt kết cục phụ qua hook `06_extensions/EXTENSION_HOOKS.md` nếu được bật.
