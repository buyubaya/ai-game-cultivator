# `cores/storyBuilder/` — Kiến trúc, Functions & Code-Flow

Thư mục `cores/storyBuilder/` quản lý toàn bộ pipeline **build-time** (chạy offline trên Node.js, **không** phát sinh AI API call khi người chơi đang chơi trên trình duyệt) để:
1. Trích xuất sự kiện nguyên tác từ tiểu thuyết (`.epub` / `.txt` / raw).
2. Biên soạn lại thành tuyến truyện riêng cho người chơi (tu sĩ cùng thời đại với nhân vật chính nguyên tác).
3. Mở rộng đa dạng lựa chọn, dựng hệ thống đa phần thưởng (EXP, Linh thạch, Stats, Trang bị, Nhân quả, Ma tính) và chạy vòng lặp fine-tune cân bằng đường cong lên cấp (`Lv 1 → 100`).

---

## 1. Tổng quan Data Pipeline & Danh sách Tệp

```
[Novel .epub / .txt]
        │
        ▼  extractStory.js (thuần thuật toán phân tích văn bản)
story.original.json          (75 sự kiện gốc của nhân vật chính nguyên tác)
        │
        ▼  createStory.js (BUILD-TIME ONLY · Gemini Interactions API: gemini-helium)
story.generated.json         (75 sự kiện dưới góc nhìn tu sĩ cùng thời đại, 153 choices)
        │
        ├── tham khảo thuật toán cân bằng: cores/scripts/evaluateEventScores.js
        ├── tham khảo danh mục trang bị thật: cores/EQUIPMENTS.md
        ▼  evaluateStory.js (thuần xác định FNV-1a + calibration loop)
story.evaluated.json         (75 sự kiện, 252 choices, multi-rewards, expCurve Lv 1..100)
        │
        ▼  import tĩnh trên UI (0 API call runtime)
src/components/story/CanvasRegionMap.tsx  +  public/drawCanvasMap/drawCanvasMap.js
```

### Danh sách tệp trong `cores/storyBuilder/`

| Tệp | Vai trò |
| :--- | :--- |
| `extractStory.js` | Trình trích xuất dữ liệu cốt truyện nguyên tác (chuyển từ `cores/scripts/storyBuilder.ts` cũ). |
| `story.original.json` | Dữ liệu sự kiện nguyên bản của nhân vật chính gốc (Hàn Lập) gồm `groups`, `events`, `characters`, `locations`, `rewards`, `secretRealms`, `inheritances`. |
| `createStory.js` | Biên soạn 1 lần duy nhất lúc build bằng `gemini-helium` (`@google/genai` Interactions API) để tạo tuyến truyện cho người chơi cùng thời đại. |
| `story.generated.json` | Output của `createStory.js` (`storyId: "pntt.player-edition"`, `mode: "contemporary-cultivator"`). |
| `evaluateStory.js` | Mở rộng lựa chọn (`choices`), gắn hệ thống đa phần thưởng và chạy vòng lặp fine-tune EXP curve Lv 1–100. |
| `story.evaluated.json` | Output cuối của pipeline; được `CanvasRegionMap.tsx` nạp tĩnh để render bản đồ 10 khu vực và chơi thử tương tác. |
| `storyBuilder.README.md` | Tài liệu mô tả toàn bộ functions và code-flow của thư mục `cores/storyBuilder/`. |

---

## 2. Chi tiết từng module

### 2.1. `extractStory.js` — Trích xuất Cốt truyện Nguyên tác

- **Mục đích:** Đọc nguồn văn bản tiểu thuyết (`.epub`, `.txt`, HTML hoặc định dạng raw) và tách thành cấu trúc bản đồ `10` vùng (`groups 1..10`), danh sách nhân vật, địa danh, bí cảnh, truyền thừa và các sự kiện chính.
- **Exported API:**
  - `extractStory(input, options)` *(async, named & default export)*: Điểm vào chính nhận đường dẫn file / Buffer / `Uint8Array` / raw text, trả về `{ json, raw, report }` (hoặc ghi ra file tùy `options`).
  - `storyBuilder`: Alias giữ tương thích ngược cho `extractStory`.
- **Các hàm nội bộ chính:**
  - **Đọc & giải mã nguồn (`loadInput`, `loadBytes`, `loadTextContent`, `readEpub`, `unzip`, `inflateRaw`, `htmlToText`, `parseXhtml`, `splitTextChapters`):** Tự giải nén chuẩn ZIP/EPUB (tìm EOCD, đọc central directory, `zlib.inflateRaw`), lọc ngoại truyện (`isSideStory`) và chương dẫn nhập dài (`isExpositoryChapter`), tách văn bản thuần thành từng chương.
  - **Phân vùng cảnh giới (`detectRealmMilestones`, `splitGroups`, `finalizeStarts`):** Dò từ khóa đột phá cảnh giới trong văn bản để chia toàn bộ truyện thành `N` group (mặc định `10` map từ Luyện Khí đến Đại Thừa/Độ Kiếp), tính `chapterRange` và `maxCultivation` tăng dần theo map.
  - **Nhận diện thực thể (`detectProperNames`, `detectLocations`, `detectSecretsAndInheritances`, `entitiesInText`):** Thống kê tên riêng nhân vật (`characters`), địa danh theo cụm (`locations`), bí cảnh (`secretRealms`) và truyền thừa (`inheritances`).
  - **Chấm điểm & chọn sự kiện (`scoreText`, `bestSentence`, `chapterScore`, `pickBeats`, `makeEventId`, `makeChoices`, `rewardIdsFor`):** Chấm điểm mật độ sự kiện chiến đấu/bí cảnh/kỳ ngộ trong mỗi chương, chọn `maxEvents` sự kiện tiêu biểu mỗi group, gắn `bossEventId` cho boss cuối group và gán `locationId`/`characterIds`/`rewardIds`.
  - **Đóng gói & kiểm định (`buildFromChapters`, `stringifyRaw`, `parseRaw`, `validateStory`):** Chuyển đổi qua lại giữa JSON và định dạng raw text, kiểm tra tính toàn vẹn trước khi xuất `story.original.json`.
- **Code-flow:**
  1. `loadInput()` nạp file/bytes → `readEpub()` hoặc `splitTextChapters()` tạo mảng `chapters`.
  2. `detectRealmMilestones()` + `splitGroups()` chia mảng chương vào `10` group.
  3. `detectProperNames()`, `detectLocations()`, `detectSecretsAndInheritances()` xây bảng thực thể toàn cục.
  4. `buildFromChapters()` gọi `pickBeats()` cho từng group để tạo `events[]` (75 sự kiện), gán `bossEventId` và `unlock`.
  5. `validateStory()` kiểm tra hợp lệ và trả về JSON (`story.original.json`).

---

### 2.2. `createStory.js` — Sinh Tuyến Truyện Người Chơi (Build-time Only)

> **Ràng buộc quan trọng:** `createStory.js` **chỉ được chạy lúc build / CLI Node.js**, **tuyệt đối không import** vào `src/` (UI trình duyệt) để không phát sinh API call trong runtime của người chơi.

- **Mục đích:** Đọc `story.original.json` và dùng model **`gemini-helium`** qua `@google/genai` (`ai.interactions.create`, ép `response_format` JSON Schema, `store: false`) để viết lại từng group sự kiện dưới góc nhìn người chơi là **một tu sĩ cùng thời đại** (không đóng thế Hàn Lập). Tùy lựa chọn mà người chơi chạm mặt, kết giao (`befriend`), cạnh tranh (`rival`), tình cờ lướt qua (`meet`) hoặc né tránh (`avoid`) mạch truyện gốc.
- **Exported API:**
  - `createStory(originalStory, options)` *(async, named & default export)*: Nhận object `story.original.json` và `options` (`apiKey`, `model`, `seed`, `onlyGroup`, `log`), trả về `generatedStory`.
- **Các hàm nội bộ chính:**
  - `findCanonProtagonist(originalStory)`: Xác định nhân vật chính nguyên tác có số lần nhắc cao nhất (`Hàn Lập`).
  - `buildSystemInstruction(originalStory, protagonist)`: Tạo system prompt quy định ngôi thứ hai (`"ngươi"`), cấm đóng thế nhân vật gốc, bắt buộc có lựa chọn tiếp cận/tránh mặt khi giao thoa sự kiện gốc, **bắt buộc `boss` & `inheritance` phải chiến đấu thắng mới nhận thưởng** (`requiresCombat: true`, `rewardOnWinOnly: true`), hỗ trợ **lựa chọn trung tính không thưởng/không phạt** (`noRewardNoPenalty: true`, `outcomeType: 'neutral'`), hỗ trợ gắn `karmaRequirement` (`min: 65/70` hoặc `max: 30/15` trên thang ẩn `0..100`) và giữ nguyên mọi `eventId`.
  - `buildGroupPrompt(group, groupEvents, locationsById, charsById, secretRealmsByEvent, inheritancesByEvent, protagonist)`: Đóng gói ngữ cảnh 1 map (địa danh, nhân vật, bí cảnh, truyền thừa, boss, tóm tắt gốc) để gọi AI theo từng group.
  - `callGeminiWithRetry(ai, params, maxAttempts = 3)`: Gọi `ai.interactions.create(...)` với retry exponential backoff (`800ms`, `1600ms`), parse JSON trực tiếp từ `interaction.output_text`.
  - `normalizeKarmaRequirement(req)`: Chuẩn hóa `karmaRequirement` (`min`/`max` kẹp `[0, 100]`, bỏ qua nếu rỗng hoặc `min > max`).
  - `mergeGroupEvents(group, originalEvents, aiResult, protagonist)`: Trộn kết quả AI về đúng object sự kiện gốc, **bảo toàn 100%** các trường bản đồ (`eventId`, `group`, `kind`, `unlock`, `locationId`, `characterIds`, `rewardIds`, `secretRealmId`, `inheritanceId`, `boss`), ép cờ `requiresCombat` / `rewardsOnlyOnCombatWin` cho mọi sự kiện `boss`/`inheritance`, đồng thời bổ sung `title`, `playerPerspective`, `protagonistPresence`, `canonCharacterRef`, `karmaRequirement?` và `choices[]`.
  - `validateGeneratedStory(originalStory, generatedStory)`: Kiểm tra đủ `100%` `eventId`, `groups[].bossEventId` khớp nguyên bản và xác nhận mọi `boss`/`inheritance` không có lựa chọn nhận thưởng miễn phí khi chưa thắng trận.
  - `parseCliArgs(argv)`: Hỗ trợ `--input/-i`, `--output/-o`, `--model/-m`, `--seed`, `--group`.
- **Code-flow:**
  1. Kiểm tra `GEMINI_API_KEY` (throw lỗi rõ ràng nếu thiếu, không tạo mock).
  2. Gọi `findCanonProtagonist()` và `buildSystemInstruction()`.
  3. Lặp từng `group` trong `originalStory.groups` → dựng `buildGroupPrompt()` → `callGeminiWithRetry()` (`model: 'gemini-helium'`).
  4. `mergeGroupEvents()` ghép phần viết mới vào khung ID gốc để giữ khả năng vẽ bản đồ của `drawCanvasMap`.
  5. `validateGeneratedStory()` kiểm định toàn vẹn và ghi `story.generated.json`.

---

### 2.3. `evaluateStory.js` — Mở rộng Lựa chọn, Đa Phần Thưởng & Fine-Tune Cân Bằng

- **Mục đích:** Đọc `story.generated.json`, mở rộng thêm lựa chọn cho mỗi sự kiện, xây dựng hệ thống **đa phần thưởng** cho cả sự kiện lẫn từng lựa chọn (tham khảo thuật toán từ `cores/scripts/evaluateEventScores.js` và bảng trang bị thật `cores/EQUIPMENTS.md`), sau đó chạy **calibration loop xác định** (không `Math.random`, dùng hash FNV-1a) để dựng đường cong EXP `Lv 1 → 100` cân bằng.
- **Exported API:**
  - `KARMA_MIN` (`0`), `KARMA_MAX` (`100`), `KARMA_NEUTRAL` (`50`), `KARMA_DMG_PER_POINT` (`0.003`), `KARMA_PENALTY_SCALE_PER_PT` (`0.08`): Hằng số chuẩn cho chỉ số ẩn `karma`.
  - `computeKarmaDamageMult(karma)`: Trả về hệ số sát thương cho nhánh ma tính (`karma < 50`: `1 + |50 - karma| × 0.003`, trần `×1.15`).
  - `computeKarmaPenalty(currentKarma, baseLoss)`: Tính phạt trừ `karma` có khuếch đại khi `currentKarma < 50` (`extraLoss = round(|50 - currentKarma| × 0.08)`, kẹp kết quả trong `[0, 100]`).
  - `readStoryInput(storyInput)`: Parse và validate cấu trúc `groups` / `events` / `eventId` duy nhất.
  - `parseEquipmentCatalogFromMarkdown(mdText)` & `loadEquipmentCatalog(mdPath)`: Parse danh sách vũ khí (`wp_*`), mũ (`ar_helm_*`), nhẫn (`ac_ring_*`), dây chuyền (`ac_neck_*`) từ `cores/EQUIPMENTS.md` (bỏ qua mục `"Chưa rõ tên"`, fallback an toàn sang `FALLBACK_EQUIPMENTS`).
  - `expandEventChoices(ev, groupInfo, ctx)`: Mở rộng lựa chọn cho từng sự kiện (`153 -> 252 choices`, `+99` nhánh mới), phân loại `tag` (`safe`, `balanced`, `risky`, `cultivate`, `loot`, `tactical`, `combat`), gán xác suất thành công `chance` (`< 1` cho `risky` kèm `failOutcome`) và đảm bảo mọi sự kiện thường luôn có ít nhất 1 lựa chọn an toàn (`chance === 1`).
  - `evaluateStoryWithReport(generatedStoryInput, options)` & `evaluateStory(generatedStoryInput, options)`: Chạy toàn bộ quá trình mở rộng lựa chọn, tính thưởng, gắn cổng `karmaRequirement` + phạt (`penalties` / `failPenalties`), fine-tune `expCurve` và trả về `{ evaluated, report, warnings }` (hoặc `evaluated`).
- **Các hàm nội bộ chính:**
  - **Mở rộng lựa chọn (`classifyExistingChoiceTag`, `normalizeExistingChoices`, `buildAddedOptionTemplates`):** Sinh lựa chọn mới theo ngữ cảnh địa danh/cảnh giới/NPC (`tĩnh tọa`, `tầm bảo`, `mạo hiểm` có `chance < 1`, `giao dịch`, `đi đường vòng`, hoặc `bày trận` / `bí thuật` cho boss và `lưu đạo ấn` cho ending).
  - **Tính đa phần thưởng (`computeDifficulty`, `resolveGroupUnit`, `stoneUnit`, `buildChoiceStats`, `shouldDropEquipment`, `pickEquipmentForEvent`, `computeRawChoiceRewards`):**
    - `exp`: Neo theo `maxCultivation` của group × `baseEventExpShare` (`0.17..0.24`) × `choiceExpMult` × độ khó `1..5`.
    - `spiritStones`: Theo công thức `stoneUnit(g) = 25 + 18g + 2.5g²` nhân hệ số loại lựa chọn (`loot` `×1.65`, `boss` `×2.1`).
    - `stats`: Cộng chỉ số (`maxHp`, `atkMin`, `atkMax`, `armor`, `maxChakra`, `spirit`, `regenPerAction`, `critPct`, `dodgePct`, `blockPct`, và `aptitude: +1` tại truyền thừa); các chỉ số phần trăm & `aptitude` luôn giới hạn `+1` mỗi nhánh.
    - `equipments`: Chọn trang bị thật từ `EQUIPMENTS.md` khớp dải cấp `[(g-1)*7+1 .. g*8+4]` và gán phẩm chất `pham` → `linh` → `huyen` → `dia` → `thien` → `than` theo map.
    - `karma`, `demonicAffinity`, `otherRewards`, `penalties` (phạt trực tiếp: `hpLossPct` giữ sàn `1 HP` + `karmaLoss` + `karmaLossRule`), và `failPenalties` (phạt khi thất bại ở lựa chọn `chance < 1`: `hpLossPct`, `karmaLoss`, `karmaLossRule`, EXP/Linh thạch an ủi).
  - **Gắn cổng đạo tâm (`normalizeKarmaReq`, `assignKarmaRequirements`):** Gắn `karmaRequirement` (`min: 65/70` hoặc `max: 30/15`) cho các nhánh chính đạo/ma đạo đặc biệt mà không bao giờ khóa toàn bộ sự kiện hay nhánh an toàn duy nhất.
  - **Calibration & Fine-tune (`buildCosts`, `totalForGrowth`, `fitGrowth`, `buildLevels`, `pickChoiceByStrategy`, `expectedExpForStrategy`, `simulateProgression`, `runStoryCalibration`):**
    - `fitGrowth()` dùng chia đôi `60` bước (`BISECTION_STEPS`) tìm `growthRate` của chuỗi cấp số nhân `expToNext(L) = baseExp × growth^(L-1)` khớp ngân sách EXP tại `TARGET_SHARE = 0.89` (khoảng `83%–95%` tổng sự kiện đạt `Lv 100`).
    - Vòng lặp tối đa `40` bước điều chỉnh `kTarget` và `groupScales[2..10]` (giữ nhóm `1` neo ở ~`95%` `baseExp` của Lv 1 để sự kiện đầu lên ngay ~1 cấp, chuẩn hóa lại tổng ngân sách prefix `desiredPrefixBefore` và giới hạn bước nhảy mỗi sự kiện `<= 3` cấp).
    - `simulateProgression()` kiểm thử cả `3` chiến lược (`safe`, `balanced`, `risky`) để xác nhận không chiến lược nào lên cấp quá nhanh đầu game hoặc kẹt trước `Lv 100` ở cuối game.
  - **Đóng gói kết quả (`finalizeChoiceRewards`, `buildEventSummaryRewards`, `parseCliArgs`):** Áp hệ số `expFactor` & `secondaryFactor` lên mọi `choices[].rewards`, dựng `event.onSuccess` đại diện cho tương thích ngược với `evaluateEventScores.js`, ghi `expCurve` + `calibration` + `rewardSystem` vào `story.evaluated.json`.
- **Code-flow:**
  1. `readStoryInput()` nạp `story.generated.json` và `loadEquipmentCatalog()` nạp bảng trang bị từ `cores/EQUIPMENTS.md`.
  2. Với từng sự kiện, `expandEventChoices()` thêm 1–2 lựa chọn mới và `computeRawChoiceRewards()` tính thưởng thô đa loại.
  3. `runStoryCalibration()` lặp tối đa `40` vòng tìm `growthRate`, `globalScale` và `groupScales[1..10]` hội tụ (`converged: true`).
  4. `finalizeChoiceRewards()` và `buildEventSummaryRewards()` chuẩn hóa phần thưởng cuối từng choice và từng event.
  5. Xuất `story.evaluated.json` (75 sự kiện, 252 choices, `growthRate = 1.04032`, `totalExpToMaxLevel = 60,834`, đạt `Lv 100` tại sự kiện `69/75` theo lối chơi cân bằng).

---

## 3. Lệnh CLI & Đồng bộ

| Lệnh | Tác dụng |
| :--- | :--- |
| `npm run build:story` | Chạy `createStory.js` (cần `GEMINI_API_KEY`) để sinh lại `story.generated.json` từ `story.original.json`. |
| `npm run evaluate:story` | Chạy `evaluateStory.js` (không cần API key) để mở rộng lựa chọn, tính đa phần thưởng và fine-tune ra `story.evaluated.json`. |
| `npm run finetune:check` | Đồng bộ `cores/` và chạy fine-tune chiến đấu/kỹ năng/thú cưng/trang bị toàn game. |
| `npm run sync:cores` | Cập nhật `cores/cores.manifest.json` sau khi thêm hoặc sửa tệp trong `cores/`. |
