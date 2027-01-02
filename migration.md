# Migration Guide — Tích Hợp Bản Đồ Canvas (`drawCanvasMap`) Vào `StoryPlayingView`

Tài liệu này ghi lại toàn bộ nguyên nhân, danh sách tệp thay đổi và các bước áp dụng lại sang repo gốc `https://github.com/buyubaya/ai-game-cultivator-01`.

---

## 1. Vấn Đề Gốc Trong Repo

- Repo gốc đã có sẵn bộ vẽ bản đồ cổ phong `cores/drawCanvasMap/drawCanvasMap.js`, nhưng **chưa nạp vào `index.html`** và **chưa gắn vào `src/components/story/StoryPlayingView.tsx`**.
- Do đó khi vào tab **Map**, người chơi chỉ nhìn thấy **danh sách 3 nút chọn tầng** (`Trận Đánh / Kỳ Ngộ / Bí Cảnh / Cửa Hàng / Tĩnh Tu` từ `runState.currentMap`), không thấy bản đồ canvas.

---

## 2. Danh Sách Tệp Đã Thêm / Sửa

| Thao tác | Đường dẫn | Mục đích |
| :---: | :--- | :--- |
| **Thêm** | `cores/gameplay/` *(12 tệp `.md`)* | Module quy tắc gameplay độc lập (11 tệp Gameplay Rules thuần logic + 1 tệp `UI_RULES.md` tách riêng). Không ảnh hưởng build hiện tại. |
| **Thêm** | `public/drawCanvasMap/drawCanvasMap.js` | Sao chép nguyên bản từ `cores/drawCanvasMap/drawCanvasMap.js` để Vite serve tĩnh ở đường dẫn `/drawCanvasMap/drawCanvasMap.js`. |
| **Sửa** | `index.html` | Thêm `<script src="/drawCanvasMap/drawCanvasMap.js"></script>` trước `/src/main.tsx`. |
| **Thêm** | `src/components/story/CanvasRegionMap.tsx` | Component bọc `window.drawMapCanvas(...)`, phân bố các `MapNode` theo tọa độ chuẩn hóa `[0, 1]²`, hiển thị cờ đỏ vị trí hiện tại (`updatePlayerLayer`), thực hiện hit-test click và **chặn click vào vùng trống**. |
| **Sửa** | `src/components/story/StoryPlayingView.tsx` | Import `CanvasRegionMap` và thay khối danh sách nút `runState.currentMap.map(...)` trong `activeTab === 'map'` bằng `<CanvasRegionMap ... />`. |

---

## 3. Chi Tiết Kỹ Thuật Cần Lưu Ý Khi Port Sang Repo Gốc

1. **Hệ tọa độ của `drawCanvasMap.js`:**
   - Khi truyền `normalizedCoords: true`, các giá trị `x, y ∈ [0, 1]` được nhân trực tiếp với **`canvas.width` / `canvas.height`** (không phải `paperRect`).
   - Do đó `CanvasRegionMap` kẹp vị trí node trong dải an toàn `x ∈ [0.17, 0.84]`, `y ∈ [0.22, 0.76]` để icon luôn nằm trọn trong tờ giấy da (tránh `cloudMargin = 64px`).
   - Hit-test click quy đổi trực tiếp `(clientX - rect.left) / rect.width` và `(clientY - rect.top) / rect.height`, khớp 1:1 ở mọi kích thước màn hình.
2. **Ánh xạ `MapNodeType` → `drawCanvasMap`:**
   - `shop` → settlement `'town'`
   - `rest` → settlement `'sect'`
   - `event` → marker `'event'`
   - `bicanh` → marker `'secretRealm'`
   - `elite` → marker `'bandit'`
   - `boss` → marker `'boss'` (scale `1.25`)
   - `battle` → marker `'battle'`
3. **Quy tắc tương tác (khớp `cores/gameplay/03_MAP_AND_MOVEMENT.md` & `UI_RULES.md`):**
   - Toàn bộ map luôn hiển thị, **không** chia lưới ô, **không** có sương mù.
   - Người chơi **chỉ di chuyển được tới node khả dụng** (trong bán kính `HIT_RADIUS_NORM = 0.068` hoặc nhấn trực tiếp nhãn dưới icon).
   - Click ra **vùng trống** không đổi vị trí và hiển thị nhắc ngắn: *"Vị trí trống — chỉ có thể di chuyển tới điểm có sự kiện / NPC / bí cảnh."*
   - Bí cảnh đã hết hạn (`node.expired === true`) bị khóa, không cho di chuyển vào.
4. **Hiệu ứng di chuyển ngắn:** Khi click trúng node hợp lệ, cờ đỏ `updatePlayerLayer({ x, y }, true)` nhảy tới node đó rồi gọi `onSelectNode(node.id)` sau `180ms` để mở giao tranh/kỳ ngộ/cửa hàng/tĩnh tu tương ứng.
5. **Tệp không cần chạm khi port:** `src/engine/roguelike.ts`, `src/types/story.ts`, `src/data/*`, `cores/drawCanvasMap/*` đều giữ nguyên 100%.

---

## 4. Các Bước Áp Dụng Lại Bên Repo Gốc

1. Chép thư mục `cores/gameplay/` vào `cores/` của repo gốc (tùy chọn khi bắt đầu chuyển đổi sang gameplay 10 map / Lv 0–100).
2. Chạy lệnh copy script vẽ bản đồ:
   ```bash
   mkdir -p public/drawCanvasMap
   cp cores/drawCanvasMap/drawCanvasMap.js public/drawCanvasMap/drawCanvasMap.js
   ```
3. Thêm dòng nạp script vào `index.html` ngay trước `<script type="module" src="/src/main.tsx"></script>`:
   ```html
   <script src="/drawCanvasMap/drawCanvasMap.js"></script>
   ```
4. Chép `src/components/story/CanvasRegionMap.tsx` sang repo gốc.
5. Cập nhật `src/components/story/StoryPlayingView.tsx`:
   - Thêm import `import { CanvasRegionMap } from './CanvasRegionMap';`
   - Thay khối danh sách nút `runState.currentMap.map(...)` bằng:
     ```tsx
     <CanvasRegionMap
       seed={runState.seed}
       regionIndex={runState.regionIndex}
       layer={runState.layer}
       step={runState.step}
       nodes={runState.currentMap}
       onSelectNode={handleChooseNode}
     />
     ```
6. **Ghi chú dọn dẹp / nâng cấp tiếp theo:**
   - Hàm `renderNodeMeta` trong `StoryPlayingView.tsx` hiện không còn dùng ở tab Map nữa (có thể xóa hoặc giữ lại nếu còn dùng ở màn hình khác).
   - Khi chuyển sang engine mới theo `cores/gameplay/` (bản đồ 10 group, `moveToNode(nodeId)`, `skipYear()`, `secretRealms`/`inheritances` theo năm và `Lv 0 → 100 + Full EXP`), chỉ cần truyền `map.nodes` thật từ `RunState` vào `CanvasRegionMap` thay vì vị trí sinh tự động từ `seed + regionIndex + layer`.
   - `cores/scripts/storyBuilder.ts` trong repo gốc đang có sẵn một số lỗi TypeScript nghiêm ngặt khi chạy `tsc --noEmit` (không ảnh hưởng `vite build`).

---

## 5. Cập Nhật Cân Bằng Chiến Đấu & Fine-Tune (Sau Kiểm Thử)

1. **Sửa `avgDrawPct` & chấp nhận `stress_shield_wall` hòa (`cores/fine-tunes/autotune.ts`):**
   - `avgDraw` / `afterDraw` tính đúng trung bình `drawRatePct` trên `8` build chuẩn (trước đây lấy `Math.max(...afterStress)` khiến luôn báo `100%`).
   - Loại `stress_shield_wall` khỏi kiểm tra phạt hòa vì build thuần thủ chủ đích thiếu sát thương giết Boss (chỉ can thiệp nếu `zeroDmgPct > 45%`).
2. **Rút ngắn độ dài trận (`<= 30s` tối đa, đa phần `normal` không đồ `<= 15s`):**
   - Điều chỉnh đường cong nền nhân vật trong `src/data/skills.ts`, `src/engine/roguelike.ts`, `src/components/story/AttributeSelectionScreen.tsx`, `src/engine/storyParser.ts` và `scripts/finetune-enemies.mjs`: khởi đầu `270 HP / 52–65 ATK / 45 Giáp` (mỗi cảnh giới `+75 HP, +19/+23 ATK`, hệ số điểm `hp ×12, atk ×1.9/2.3, armor ×3.5, regen ×0.4`, sàn `minDamageFlat = 10`).
   - Hiệu chỉnh `BOSS_PRESETS`, `DEFAULT_PET_BALANCE_SCALES` + `statBaseFactor = 0.36` (`src/engine/petResolver.ts`), và `scripts/finetune-enemies.mjs` (seed cố định theo `enemy.id`) rồi chạy lại `finetune-enemies.mjs --all --write` và `npm run finetune`.

---

## 6. Render Bản Đồ Trực Tiếp Từ `cores/scripts/generated/story.json`

- `src/components/story/CanvasRegionMap.tsx` đã chuyển từ `window.drawMapCanvas(...)` (với 3 node ngẫu nhiên) sang **`window.drawMapCanvasForGroup(storyJson, groupIndex, ...)`** nạp trực tiếp từ `cores/scripts/generated/story.json` (10 group, 75 sự kiện, 31 địa danh, 9 bí cảnh, 5 truyền thừa).
- Hỗ trợ chuyển qua lại giữa 10 Map (`group 1..10`), bật/tắt **Theo vùng (`groupByLocation`)**, bật/tắt lớp mặt nạ **Vùng (`layers.territories`)** để kiểm thử chia vùng ngầm, hover xem tooltip/tên vùng qua `getTerritoryAt`, và nhấn vào node để dời cờ đỏ + xem chi tiết sự kiện/lựa chọn từ `story.json` (các node `battle` / `boss` / `dungeon` / `secretRealm` có nút **Đấu thử** nối về combat hiện tại).
- `src/components/story/StoryPlayingView.tsx` đã bỏ header `Vực 1/9` trùng lặp phía trên `CanvasRegionMap` để header `Map 1/10` của `story.json` là nguồn hiển thị duy nhất.

---

## 7. Tái Tổ Chức `cores/storyBuilder/` & Tách Tuyến Truyện Người Chơi (`story.generated.json`)

- **Chuyển tệp trích xuất gốc:**
  - `cores/scripts/storyBuilder.ts` → `cores/storyBuilder/extractStory.js` (giữ named export tương thích ngược `storyBuilder`).
  - `cores/scripts/generated/story.json` → `cores/storyBuilder/story.original.json` (dữ liệu sự kiện nguyên bản của nhân vật gốc Hàn Lập).
  - Xóa 2 tệp cũ trong `cores/scripts/`, đồng thời loại bỏ hoàn toàn các lỗi `tsc --noEmit` trước đây từ `storyBuilder.ts`.
- **Thêm `cores/storyBuilder/createStory.js` (chỉ chạy lúc build, KHÔNG bao giờ import vào UI):**
  - Script Node ESM gọi `@google/genai` Interactions API (`model: 'gemini-helium'`, `store: false`, `response_format` JSON schema) đọc `story.original.json` và biên soạn tuyến truyện người chơi (tu sĩ cùng thời, có thể gặp gỡ, kết giao, cạnh tranh hoặc tránh mặt Hàn Lập tùy lựa chọn).
  - Chạy thủ công qua `npm run build:story` (yêu cầu `GEMINI_API_KEY` trong môi trường shell; không có fallback giả lập bên trong `createStory.js`).
  - Bảo toàn 100% ID và dữ liệu bản đồ (`eventId`, `group`, `kind`, `locationId`, `characterIds`, `rewardIds`, `secretRealmId`, `inheritanceId`, `boss`, `groups[].bossEventId`, `locations`, `characters`, `rewards`, `secretRealms`, `inheritances`) để vẽ trực tiếp bằng `window.drawMapCanvasForGroup`.
- **Tích hợp `cores/storyBuilder/story.generated.json` vào bản đồ:**
  - `src/components/story/CanvasRegionMap.tsx` import tĩnh `cores/storyBuilder/story.generated.json` (0 API call trên trình duyệt), hiển thị góc nhìn tu sĩ cùng thời (`playerPerspective`), trạng thái liên hệ với Hàn Lập (`Chưa từng tiếp xúc` / `Giữ khoảng cách độc hành` / `Từng chạm mặt` / `Kết giao đồng đạo` / `Đối thủ cạnh tranh`), và kết quả/hiệu ứng lựa chọn (`outcome`, `contactEffect`).
  - Đã cập nhật `migration.md` và chạy `npm run sync:cores` để đồng bộ `cores.manifest.json`.

---

## 8. Mở Rộng Lựa Chọn, Đa Phần Thưởng & Fine-Tune Cân Bằng (`evaluateStory.js` → `story.evaluated.json`)

- **Thêm `cores/storyBuilder/evaluateStory.js` & script `npm run evaluate:story`:**
  - Tham khảo thuật toán cân bằng từ `cores/scripts/evaluateEventScores.js` và đọc danh mục trang bị thật từ `cores/EQUIPMENTS.md`.
  - `expandEventChoices` mở rộng lựa chọn từ `153 → 252` (`+99` nhánh mới gồm `risky` có `chance < 1` + `failPenalties`, `cultivate`, `loot`, `safe`, `tactical` cho boss, đảm bảo mọi sự kiện thường luôn có lựa chọn an toàn).
  - Hệ thống đa phần thưởng (`choices[].rewards` & `onSuccess`) hỗ trợ trao đồng thời nhiều loại phần thưởng trên cùng sự kiện/lựa chọn: `exp`, `spiritStones`, `stats`, `equipments`, `karma`, `demonicAffinity`, `otherRewards`.
  - Vòng lặp fine-tune xác định dựng `expCurve` (`Lv 1 → 100`, `baseExp = 50`, `growthRate = 1.04032`, `totalExpToMaxLevel = 60,834`, `converged = true`): người chơi theo lối cân bằng đạt `Lv 100` tại sự kiện `69/75` (~10 cấp mỗi Map, tối đa `<= 3` cấp/sự kiện).
- **Chạy lại `npm run finetune:check -- --force`:** Toàn bộ cân bằng kỹ năng (`5 adjustments`), thú cưng (`avgDelta=14.3%`, `spread=3.0%`) và trang bị (`wScale=1.12, aScale=0.88, spread=2.3%`) đều hội tụ.
- **Tích hợp `cores/storyBuilder/story.evaluated.json` vào UI & tài liệu hóa:**
  - `src/components/story/CanvasRegionMap.tsx` chuyển sang import tĩnh `cores/storyBuilder/story.evaluated.json`, hiển thị nhãn chiến thuật, xác suất, chuỗi đa phần thưởng (`+EXP · +Linh thạch · +Chỉ số · Trang bị · Nhân quả / Ma tính`) và thanh tiến độ Cấp `1..100` tính trực tiếp theo `expCurve`.
  - Thêm `cores/storyBuilder/storyBuilder.README.md` mô tả đầy đủ các function và code-flow của `extractStory.js`, `createStory.js` và `evaluateStory.js`.

---

## 9. Chuẩn Hóa `karma` Ẩn (`0–100`), Thiên Phú Nội Tại Mới & Cơ Chế Phạt Trong `storyBuilder`

- **Quy tắc gameplay (`cores/gameplay/`):**
  - Chuyển `karma` sang chỉ số **ẩn** `0 <= karma <= 100` (khởi đầu `50`; cập nhật `README.md`, `04_TIME_LIFESPAN_AND_EVENTS.md`, `05_CHARACTER_LEVELS_AND_STATS.md`, `07_COMBAT_SKILLS_AND_ENEMIES.md`, `11_FINETUNE_SYSTEM.md`, `UI_RULES.md`).
  - Nhánh ma tính (`karma < 50`): cộng sát thương thô **`+0.3% × |50 − karma|`** (trần **`+15%`** tại `karma = 0`) và chịu phạt trừ `karma` nặng hơn theo **`extraLoss = round(|50 − karma| × 0.08)`**.
  - Bỏ ràng buộc chia phẩm chất cho Thiên Phú trong `06_INNATE_TALENTS.md` (bể nội tại phẳng chọn đầu game), thêm `skillDmgMultPct` và bổ sung thiên phú **`inn_rapid_cast`** (`skillProcBonusPct: +2.5`, `skillDmgMultPct: -10` chỉ áp dụng cho đòn kỹ năng).
- **`cores/storyBuilder/createStory.js`:** Mở rộng schema, system prompt và hàm `normalizeKarmaRequirement` để hỗ trợ sinh cổng `karmaRequirement` (`min: 65/70`, `max: 30/15`) cho sự kiện và lựa chọn khi chạy build-time.
- **`cores/storyBuilder/evaluateStory.js` → `story.evaluated.json`:** Xuất `computeKarmaDamageMult` / `computeKarmaPenalty`, gắn `karmaRequirement` xác định (`2` sự kiện, `29` lựa chọn; `min: 65/70` và `max: 30/15`), thêm `penalties` trực tiếp (`20` lựa chọn) và `failPenalties` kèm `karmaLoss` (`39` lựa chọn), đảm bảo `0` sự kiện thường nào bị mất nhánh an toàn và đường cong EXP `Lv 1 → 100` giữ `converged = true` (`growth = 1.04032`, `balanced = 69/75`).


