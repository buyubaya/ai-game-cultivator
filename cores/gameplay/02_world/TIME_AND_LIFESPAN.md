# 02.2 — Thời Gian, Thọ Nguyên, `skipYear()` & Bí Cảnh/Truyền Thừa (`TIME_AND_LIFESPAN`)

> Quy định đơn vị **năm (`year`)**, **tuổi & thọ nguyên (`maxLifespan`)**, trình tự xử lý tất định của **`skipYear()`**, và vòng đời cố định của **Bí cảnh (`secretRealm`) / Truyền thừa (`inheritance`)**.

---

## 1. Biến Thời Gian & Công Thức Thọ Nguyên (`maxLifespan`)

- **Đơn vị thời gian chuẩn:** **Năm (`year`, số nguyên dương, khởi đầu `year = 1`)**.
- **Tuổi nhân vật (`age`):** Khởi đầu `age = BASE_START_AGE` (`16` `[TUNE]`). Mọi hành động tiêu tốn `n` năm sẽ đồng thời tăng `year += n` và `age += n`.
- **Công thức thọ nguyên tối đa:**
  ```text
  maxLifespan = BASE_LIFESPAN + REALM_LIFESPAN_BONUS[realmId] + innateLifespanBonus + itemLifespanBonus
  ```
  *(Mọi giá trị `BASE_LIFESPAN = 80` và bảng `REALM_LIFESPAN_BONUS[0..11]` đặt chuẩn tại `05_balance/TUNEABLES_AND_CURVES.md`.)*
- **Điều kiện chết già (kiểm tra sau MỌI thao tác tăng `age`):**
  ```text
  if (state.age >= state.maxLifespan) {
    state.status = 'dead_old_age';
    // Dừng xử lý và kết thúc lượt chơi ngay lập tức
  }
  ```

---

## 2. Bảng Tiêu Tốn Thời Gian Theo Hành Động

| Hành động | `year` tăng | `age` tăng | Ghi chú |
| :--- | :---: | :---: | :--- |
| Chủ động bỏ qua năm (`skipYear`) | `+1` | `+1` | Reset NPC (`1–3` con), cập nhật Bí cảnh/TT, làm mới nhiệm vụ nhỏ |
| Đánh NPC / Tinh anh / Boss | `0` `[TUNE]` | `0` `[TUNE]` | Có thể chỉnh `+1` trong fine-tune nếu nhịp cày quá nhanh |
| Dưỡng thương trả phí (linh thạch + tuổi) | `+1..+4` | `+1..+4` | Theo công thức tại `04_systems/ECONOMY_AND_QUESTS.md` |
| Tự tĩnh dưỡng chậm (0 linh thạch) | `+2` `[TUNE]` | `+2` `[TUNE]` | Hồi `20%` HP tối đa |
| Bế quan tu luyện (`train`) | `+2` `[TUNE]` | `+2` `[TUNE]` | Nhận EXP gốc scaled theo map (`05_balance/TUNEABLES_AND_CURVES.md`) |
| Làm nhiệm vụ nhỏ (`mini-quest`) | `0..+1` `[TUNE]` | `0..+1` `[TUNE]` | Săn trong năm: `0`; hộ tống/thu thập xa: `+1` |
| Lựa chọn sự kiện có `ageDelta` | `+max(0, ageDelta)` | `+ageDelta` | `ageDelta > 0`: năm trôi; `ageDelta < 0`: trẻ lại / tăng thọ còn lại |
| Di chuyển giữa 2 node trên map | `0` `[TUNE]` | `0` `[TUNE]` | Tùy chọn chế độ khoảng cách (`02_world/MAP_AND_MOVEMENT.md`) |
| Chuyển map sau khi thắng Boss | `+1` `[TUNE]` | `+1` `[TUNE]` | Mở map mới, sinh `1–3` NPC cho năm mới |
| Cấm thuật đổi thọ (`ending` / rủi ro) | theo `ageDelta` | theo `ageDelta` | Nếu chạm `maxLifespan` → `dead_old_age` |

---

## 3. Hành Động `skipYear()` — Thứ Tự Xử Lý Tất Định

Chỉ hợp lệ khi `state.status === 'playing'` và `state.pendingEncounter === null`:

1. `state.year += 1`
2. `state.age += 1`
3. Kiểm tra chết già: nếu `state.age >= state.maxLifespan` → gán `status = 'dead_old_age'`, dừng xử lý.
4. **Cập nhật cửa sổ Bí cảnh & Truyền thừa** trên map hiện tại (và các map khác để giữ đồng bộ thời gian thế giới) theo Mục 4.
5. **Reset & spawn lại NPC** trên map hiện tại (`02_world/MAP_AND_MOVEMENT.md`): xóa NPC cũ (cả đã diệt lẫn chưa diệt), sinh ngẫu nhiên `1–3` NPC mới tại tọa độ hợp lệ mới.
6. **Làm mới danh sách nhiệm vụ nhỏ & cửa hàng** trong năm (`completedQuestIdsThisYear = []`, sinh lại `3` nhiệm vụ mới và hàng hóa tại `settlement`).
7. **Điểm móc mở rộng (`onYearAdvance`):** Chạy các hook ở `06_extensions/EXTENSION_HOOKS.md` (vd. sự kiện cột mốc tuổi `[Optional]`).

> **Khi một hành động tiêu tốn `n > 1` năm** (như bế quan `+2`, dưỡng thương `+3`): chạy tuần tự bước `4 → 7` (hoặc tối thiểu kiểm tra chết già + quét trạng thái `expired` theo `state.year` mới) trước khi trả kết quả.

---

## 4. Vòng Đời Cố Định Của Bí Cảnh & Truyền Thừa

- **Hai chế độ chu kỳ:**
  - **`recurrence: 'once'` (mặc định nếu JSON chưa khai báo):** Mở đúng 1 lần trong `[startYear, endYear]`. Nếu `year > endYear` hoặc thua trận → đánh dấu `expired` và **ẩn hoàn toàn vĩnh viễn**.
  - **`recurrence: 'periodic'` (chu kỳ cố định từ `startYear`, vd. `60` hoặc `100` năm):**
    - Với `year >= startYear`, chỉ số chu kỳ là `k = floor((year - startYear) / cycleYears)`.
    - Cửa sổ mở của chu kỳ `k` là `[startYear + k * cycleYears, startYear + k * cycleYears + openDurationYears - 1]`.
    - Chỉ đặt `status = 'active'` khi đang trong cửa sổ chu kỳ `k`, chưa hoàn tất (`claimed`), và chưa thua trong chính chu kỳ `k` (`failedPeriodicCycles[id] !== k`). Ngoài cửa sổ hoặc đã thua ở chu kỳ `k` → **ẩn hoàn toàn** cho tới khi chu kỳ `k + 1` mở lại (không tính hồi chiêu từ năm thua).
- **Thua trận tại Bí cảnh / Truyền thừa (`disappearOnCombatLoss: true`):**
  - Không nhận thưởng an ủi, đóng tương tác ngay và **ẩn ngay khỏi bản đồ/danh sách**.
- **Chống spam `skipYear()`:** Người chơi bỏ qua năm liên tục để đổi NPC sẽ vừa tiêu hao `maxLifespan`, vừa bỏ lỡ vĩnh viễn Bí cảnh/Truyền thừa loại `once` hoặc phải chờ rất lâu tới chu kỳ kế tiếp.
- **Bắt buộc chiến đấu ở Truyền thừa (`inheritance`):** Mọi node `inheritance` đều đặt `requiresCombat: true` và `rewardsOnlyOnCombatWin: true` — bắt buộc đánh thắng thủ hộ (cấm bỏ chạy) mới được nhận thưởng.
