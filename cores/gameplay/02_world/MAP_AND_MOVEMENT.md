# 02.1 — Bản Đồ Tọa Độ & Quy Tắc Di Chuyển (`MAP_AND_MOVEMENT`)

> Đặc tả cấu trúc bản đồ **tọa độ liên tục `[0, 1]²`**:
> - **Không** chia lưới ô; **không** sương mù che khuất (toàn bộ map và node luôn hiển thị).
> - **Không** tìm đường qua chướng ngại vật.
> - Người chơi **chỉ di chuyển tới node có `status === 'active'`**. Mọi lệnh di chuyển tới tọa độ trống hoặc node không hợp lệ đều bị **từ chối (`accepted: false`)**.

---

## 1. Cấu Trúc Map & Phân Bố Node (`GroupMapState`)

Kiểu `MapNodeType`, `MapNodeStatus`, `MapNode`, `GroupMapState` được định nghĩa chuẩn tại `01_core/CONTRACTS.md`. Mỗi `group` (`1..10`) sở hữu một `GroupMapState` độc lập:

- **Miền tọa độ hợp lệ:** Mọi `{ x, y }` nằm trong `[MAP_SAFE_MARGIN, 1 - MAP_SAFE_MARGIN]` (`MAP_SAFE_MARGIN = 0.08` `[TUNE]`).
- **Khoảng cách tối thiểu giữa hai node:**
  - `dist(a, b) = sqrt((a.x - b.x)² + (a.y - b.y)²)`
  - Hai node cùng tồn tại trên map phải thỏa **`dist(a, b) >= MIN_NODE_SPACING`** (`MIN_NODE_SPACING = 0.08` `[TUNE]`).
  - Khi đặt tọa độ ngẫu nhiên (NPC hoặc node thiếu tọa độ sẵn), lấy mẫu tối đa `60` lần bằng `rngState`; nếu vẫn xung đột do mật độ cao thì giảm dần ngưỡng khoảng cách `× 0.85` (sàn `0.04`).
- **Tất định theo seed:** Các node tĩnh (`settlement`, `event`, `secretRealm`, `inheritance`, `boss`) được gán tọa độ 1 lần khi tạo map (ưu tiên `location.coord` từ `story.json`, nếu thiếu thì phân bố đều theo `seed + group`).

---

## 2. Quy Tắc Di Chuyển Nguyên Tử (`moveToNode`)

```text
moveToNode(state, nodeId):
  1. Nếu state.status !== 'playing'          → từ chối (RUN_NOT_PLAYING)
  2. Nếu state.pendingEncounter !== null   → từ chối (ENCOUNTER_PENDING)
  3. Tìm node theo nodeId trong state.maps[state.currentGroup].nodes
  4. Nếu không tìm thấy node               → từ chối (INVALID_NODE_OR_EMPTY_COORD)
  5. Kiểm tra node.status:
     - 'active'    → HỢP LỆ
     - 'locked'    → TỪ CHỐI ('BOSS_GATE_LOCKED' hoặc 'REQUIREMENT_NOT_MET')
     - 'upcoming'  → TỪ CHỐI ('NOT_OPEN_YET')
     - 'expired'   → TỪ CHỐI ('EXPIRED_PERMANENTLY')
     - 'failed'    → TỪ CHỐI ('EXPIRED_PERMANENTLY' / 'NOT_OPEN_YET')
     - 'defeated'  → TỪ CHỐI ('ALREADY_DEFEATED')
     - 'completed' → TỪ CHỐI ('ALREADY_COMPLETED')
  6. Áp dụng chi phí thời gian di chuyển (mục 3)
  7. Cập nhật state.playerPos = { x: node.x, y: node.y }
  8. Mở state.pendingEncounter tương ứng với node.type
```

**Định nghĩa trường hợp "vùng trống":** Nếu lớp UI hoặc caller gửi tọa độ `{ x, y }` thô không khớp bất kỳ `nodeId` nào có `status === 'active'`, engine giữ nguyên `playerPos`, không thay đổi `year`/`age`, và không kích hoạt sự kiện nào.

---

## 3. Chi Phí Thời Gian Khi Di Chuyển `[TUNE]`

Mọi hằng số xem `05_balance/TUNEABLES_AND_CURVES.md`:
- **Mặc định (`MOVE_TIME_COST_MODE = 'none'`):** Di chuyển tới node tốn **`0` năm** (áp lực thời gian dồn vào `skipYear()`, dưỡng thương, bế quan, nhiệm vụ và lựa chọn sự kiện).
- **Chế độ khoảng cách (`MOVE_TIME_COST_MODE = 'distance'`):**
  - `travelProgress += dist(playerPos, node) * DISTANCE_YEAR_FACTOR`
  - Mỗi phần nguyên `floor(travelProgress)` cộng vào `year` & `age` (giữ phần dư, kiểm tra `dead_old_age`).

---

## 4. Spawn Quái Vật NPC Theo Năm (Nguồn Farm Chính)

1. **Số lượng ngẫu nhiên:** Rút `count = randomInt(rng, NPC_MIN_PER_YEAR, NPC_MAX_PER_YEAR)` (mặc định `1..3` `[TUNE]`).
2. **Xóa NPC năm cũ:** Xóa sạch toàn bộ node `type === 'npc'` của năm trước trước khi sinh mới.
3. **Vị trí mới:** Đặt `count` node `npc` tại tọa độ hợp lệ trong vùng an toàn, giữ `MIN_NODE_SPACING` với toàn bộ node đang có trên map.
4. **Cấp & hạng NPC:**
   - `minLv = (group === 1 ? 1 : (group - 1) * 10 + 1)`, `maxLv = group * 10`.
   - `enemyLevel = clamp(playerLevel + randomInt(-1, 1), minLv, maxLv)` `[TUNE]`.
   - Xác suất `elite`: `NPC_ELITE_CHANCE = 0.20` `[TUNE]` (tối đa `1` elite mỗi năm nếu `count <= 2`).
5. **Phần thưởng & Không hồi sinh trong năm:**
   - Thưởng EXP & linh thạch theo `05_balance/TUNEABLES_AND_CURVES.md` (cộng tỷ lệ rơi đồ tại `04_systems/EQUIPMENTS_AND_ITEMS.md`).
   - Khi thắng, NPC chuyển sang `status = 'defeated'` và bị loại khỏi tương tác hợp lệ trong suốt năm đó; sang năm mới (`skipYear()`) mới random lại `1..3` NPC mới.

---

## 5. Vòng Đời Trạng Thái Node

| Loại node | Khi mới vào map | Khi sang năm mới | Khi hoàn tất / hết hạn |
| :--- | :--- | :--- | :--- |
| `settlement` | `active` | Giữ `active` (làm mới cửa hàng & nhiệm vụ nhỏ) | Không bao giờ `expired` |
| `event` | `active` hoặc `locked` (theo `req*`) | Giữ nguyên; kiểm tra lại điều kiện `req*` | Nếu 1 lần → `completed`; nếu lặp → giữ `active` |
| `secretRealm` | `upcoming` hoặc `active` (ẩn khi không `active`) | Cập nhật theo cửa sổ `[startYear, endYear]` / chu kỳ cố định | Thắng → `completed`; thua → `failed` (ẩn ngay) |
| `inheritance` | Tương tự `secretRealm` | Tương tự `secretRealm` | Tương tự `secretRealm` (bắt buộc thắng trận mới nhận thưởng) |
| `npc` | Spawn ngẫu nhiên `1..3` (`active`) | Xóa toàn bộ NPC cũ, spawn lại `1..3` (`active`) | Thắng → `defeated` (không respawn trong năm) |
| `boss` | `locked` | Kiểm tra lại điều kiện Boss Gate | Mở khi `level === group*10 && exp >= expRequired`; thắng → `defeated` & mở map kế |
