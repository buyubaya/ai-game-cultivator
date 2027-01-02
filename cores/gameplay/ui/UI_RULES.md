# UI Rules — Quy Chuẩn Hiển Thị, Nhãn Ngôn Ngữ & Tích Hợp Canvas (TÁCH RỜI)

> **Lưu ý kiến trúc:** Tệp này **KHÔNG** thuộc lớp logic gameplay (`01_core` → `06_extensions`). Mọi thay đổi chỉ thuộc `ui/UI_RULES.md` được loại trừ khỏi Hash-Gate trong `cores/fine-tunes/sync-cores.ts` và **không** kích hoạt chạy lại Fine-Tune.

---

## 1. Giao Tiếp 1 Chiều Giữa UI Và Headless Engine

UI chỉ làm **2 việc**: gửi `EngineCommand` (`01_core/CONTRACTS.md`) vào engine và render lại dựa trên `EngineStepResult` / `RunState` engine trả về.

- **Nhóm lệnh UI gửi vào:**
  - Khởi tạo & lượt: `createRun`, `moveToNode(nodeId)` *(chỉ gửi khi hit-test trúng node `status === 'active'`)*, `skipYear`
  - Sự kiện & chiến đấu: `resolveEventChoice(eventId, choiceId)`, `fleeCombat`
  - Cửa hàng & hồi phục: `buyShopItem`, `sellItem`, `equipItem`, `enhanceEquipment`, `useItem`, `paidHeal`, `slowRest`, `train`
  - Nhân vật, kỹ năng, linh thú & nhiệm vụ: `setEquippedSkills`, `allocateStatPoint`, `setActivePet`, `enhancePet`, `feedPet`, `acceptQuest`, `claimQuest`
- **Dữ liệu UI đọc:** `RunState` (chỉ đọc), `GroupMapState` (`nodes[]` với tọa độ `[0, 1]²`), `CombatResult` kèm `CombatEvent[]`, `ChoiceResolution`, `RejectedReason`, `FineTuneReport`.

---

## 2. Từ Điển Nhãn Cảnh Giới Cấu Hình Được (`realmLabels`)

Engine chỉ trả số nguyên `realmId` (`0..11`) và `level` (`0..100`, xem `03_combat/CHARACTER_AND_STATS.md`). Lớp UI tra bảng dưới đây để hiển thị:

```ts
export const DEFAULT_REALM_LABELS: Record<number, { name: string; levels: string }> = {
  0:  { name: 'Phàm nhân',  levels: 'Lv 0' },
  1:  { name: 'Luyện khí',  levels: 'Lv 1 → 10' },
  2:  { name: 'Trúc cơ',    levels: 'Lv 11 → 20' },
  3:  { name: 'Kết đan',    levels: 'Lv 21 → 30' },
  4:  { name: 'Nguyên anh', levels: 'Lv 31 → 40' },
  5:  { name: 'Hóa thần',   levels: 'Lv 41 → 50' },
  6:  { name: 'Luyện hư',   levels: 'Lv 51 → 60' },
  7:  { name: 'Hợp thể',    levels: 'Lv 61 → 70' },
  8:  { name: 'Đại thừa',   levels: 'Lv 71 → 80' },
  9:  { name: 'Chân tiên',  levels: 'Lv 81 → 90' },
  10: { name: 'Thánh giả',  levels: 'Lv 91 → 99' },
  11: { name: 'Đạo tổ',     levels: 'Lv 100 (MAX)' },
};
```

- **Cổng Boss (`level = 10, 20, …, 100`):** Hiển thị rõ tiến độ `exp / expRequired(level)` và trạng thái đã mở khóa Boss hay cần thêm EXP.
- **Tư chất (`aptitude`):** Khi `aptitude >= 10`, hiển thị chỉ báo đạt trần hiệu quả **`10/10`**.
- **Nhân quả (`karma`, `0..100`):** Chỉ số **ẩn** (`01_core/CONTRACTS.md`) — UI **không** hiển thị con số `karma` hay thanh Chính khí/Ma tính trên bảng chỉ số; chỉ thể hiện gián tiếp qua trạng thái khóa/mở lựa chọn có `karmaRequirement` và dòng thông báo hậu quả.
- **Bí cảnh / Truyền thừa:** Dùng `endYear - state.year + 1` để hiển thị *"Còn N năm trước khi khép lại"* (`active`), *"Mở năm X–Y"* (`upcoming`), hoặc ẩn khi `expired`/`failed`.

---

## 3. Tích Hợp Script Bản Đồ Canvas (`drawMapCanvasForGroup`)

Khớp trực tiếp với API sẵn có trong `cores/drawCanvasMap`:

- **4 Layer của canvas:**
  1. `canvas.layers.terrain` — nền giấy da cổ (`paperRect`), nền mây đệm (`cloudMargin`), sông/hồ/núi/rừng.
  2. `canvas.layers.territories` — mặt nạ vùng `locationId` ngầm (chỉ dùng đối chiếu).
  3. `canvas.layers.dynamic` — đường mòn, thành trì (`'capital' | 'sect' | 'town'`), icon node (`'event' | 'boss' | 'battle' | 'bandit' | 'secretRealm' | 'inheritance'`).
  4. `canvas.layers.player` — lá cờ đỏ vị trí người chơi (`updatePlayerLayer({ x, y }, true)`).
- **Ánh xạ `MapNodeType` → `MarkerType` / `SettlementType`:**
  - `settlement` → `capital` / `sect` / `town` · `event` → `event` · `secretRealm` → `secretRealm` · `inheritance` → `inheritance` · `npc` → `battle` / `bandit` · `boss` → `boss`.
- **Toàn bộ map luôn hiển thị:** Không vẽ màn che khuất; làm mờ trực quan các node không `active`.
- **Hit-test khi click vào canvas (BẮT BUỘC):**
  1. Quy đổi `(clientX, clientY)` (đã tính `zoom` và `paperRect`) sang `{ nx, ny } ∈ [0, 1]²`.
  2. Tìm node trong `map.nodes` có `dist <= HIT_RADIUS` (`0.035..0.05`).
  3. Không trúng node nào → **bỏ qua click**.
  4. Trúng node nhưng `status !== 'active'` → hiện tooltip lý do từ bảng `RejectedReason`.
  5. Trúng node `status === 'active'` → gửi `moveToNode(node.id)` và gọi `updatePlayerLayer({ x: node.x, y: node.y }, true)`.

---

## 4. Nguyên Tắc Trình Bày Lựa Chọn Sự Kiện & Farm NPC

- Xếp các lựa chọn thành **từng hàng ngang nhỏ gọn** (list row, tránh thẻ lớn).
- **Ẩn hoàn toàn thông tin thưởng/phạt trước khi bấm chọn:** Không hiển thị trước EXP, linh thạch, HP, vật phẩm, kỹ năng, xác suất `chance`, hay hình phạt `fail*`; chỉ hiện **nội dung hành động** (và lý do bị khóa nếu thiếu `EventRequirements`).
- Sau khi chọn mới hiển thị kết quả thực tế từ `ChoiceResolution`.
- **Lựa chọn trung tính (`noRewardNoPenalty: true`):** Hiện trạng thái bình an vô sự (*"Không thu hoạch, cũng không tổn hao."*), không tô khung thưởng xanh hay khung phạt đỏ.
- **Sự kiện `boss` / `inheritance` (`requiresCombat: true`):** Không trả thưởng ngay khi bấm — bắt buộc mở trận chiến (cấm bỏ chạy), chỉ trao thưởng sau khi thắng.
- **Farm `npc` (`1–3` con/năm):** Hiển thị trên bản đồ kèm nút `Qua năm (+1 tuổi)` (`skipYear()`) để sinh lại `1–3` quái NPC mới.

---

## 5. Hoạt Ảnh & Phát Lại Chiến Đấu (`CombatResult`)

- Engine chạy mô phỏng tức thời (`03_combat/COMBAT_ENGINE.md`) và trả về `CombatEvent[]` theo thời gian logic `t`.
- Lớp UI tự quyết định tốc độ phát lại: chế độ thường (vd. `100ms` tick hoặc `60fps`, tua `×1 / ×2 / ×4`) hoặc bỏ qua nhanh về trạng thái cuối trận. Thay đổi tốc độ animation không bao giờ làm sai lệch kết quả engine.

---

## 6. Bảng Ánh Xạ Mã Lý Do Từ Chối (`RejectedReason`) → Nhãn UI

| Mã từ engine (`01_core/CONTRACTS.md`) | Gợi ý nhãn UI mặc định |
| :--- | :--- |
| `BOSS_GATE_LOCKED` | Cần đạt cấp cuối map và tích lũy đầy 100% EXP |
| `NOT_OPEN_YET` | Chưa tới năm mở cửa |
| `EXPIRED_PERMANENTLY` | Đã khép lại vĩnh viễn |
| `ALREADY_DEFEATED` | Đã bị hạ trong năm nay |
| `ALREADY_COMPLETED` | Đã hoàn thành |
| `REQ_FLAG_MISSING` | Chưa hội đủ duyên cớ |
| `REQ_EVENT_PREREQ` | Cần hoàn thành sự kiện tiên quyết trước |
| `REQ_LEVEL_TOO_LOW` | Chưa đủ cấp độ yêu cầu |
| `REQ_REALM_TOO_LOW` | Chưa đạt cảnh giới yêu cầu |
| `REQ_BODY_TOO_LOW` | Chưa đủ Thể chất |
| `REQ_SPIRIT_TOO_LOW` | Chưa đủ Thần thức |
| `REQ_KARMA_TOO_LOW` / `HIGH` | Nhân quả chưa phù hợp |
| `REQ_ELEMENT_MISMATCH` | Chỉ tu sĩ đúng hệ mới thực hiện được |
| `TRIAL_COOLDOWN_NEXT_YEAR` | Đã trượt khảo hạch năm nay — hãy chờ sang năm sau để thử lại |

---

## 7. Danh Sách Tông Môn 2 Cấp & Khảo Hạch Nhập Môn

- Hiển thị rõ 2 nhóm: **5 Tông Môn Cấp Thấp (tối thiểu `Lv 10`)** và **5 Tông Môn Cấp Cao (tối thiểu `Lv 50`)**.
- Nút thao tác mở modal **Khảo Hạch Nhập Môn** với 2 lựa chọn rõ ràng: **Kiểm tra chỉ số đạt** (hiển thị `Thể chất` & `Thần thức` hiện có/yêu cầu) hoặc **Đấu khảo hạch** (cảnh báo trước nếu đang ở tông cũ rằng thắng sẽ mất toàn bộ cống hiến và buff tông cũ; thua còn `1 HP` và khóa tới năm sau).

