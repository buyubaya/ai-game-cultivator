# MAP_PLAN — Quy tắc bộ sinh bản đồ Cửu Châu Sơn Hà

Mô-đun gồm đúng hai tệp, có thể chép nguyên vào bất kỳ dự án web nào:

- `MAP_PLAN.md` — tài liệu này, chứa toàn bộ quy tắc tạo bản đồ và hợp đồng sử dụng.
- `generate-map.ts` — bộ sinh bản đồ tự chứa, **không import gói ngoài hay tệp khác** (không cần `zod`, không cần `create-map.ts`, không cần DOM). Chạy được trong trình duyệt, Node hoặc Web Worker.

## 1. Hợp đồng API

| Xuất khẩu | Kiểu | Mô tả |
| --- | --- | --- |
| `generateMap(seed?)` | `number \| GenerateMapOptions` → `WorldMap` | Sinh một bản đồ hoàn chỉnh. `GenerateMapOptions` gồm `seed?`, `events?` và `layers?` (danh sách lớp cần vẽ). Không truyền `seed` thì lấy số ngẫu nhiên. |
| `mapLayers` | `readonly MapLayer[]` | 15 lớp có thể chọn: `mountains`, `forests`, `snow`, `desert`, `plain`, `volcanic`, `rivers`, `trails`, `volcanoes`, `storms`, `beasts`, `resources`, `bandits`, `regions`, `places`. |
| `eventKinds` | `readonly string[]` | 10 loại sự kiện: `city`, `sect`, `cave`, `realm`, `monster`, `resource`, `bandit`, `storm`, `beast`, `volcano`. |
| `eventConfigSchema` | `{ parse, safeParse }` | Bộ kiểm tra thuần TS (không phải Zod): `parse(input)` ném lỗi tiếng Việt, `safeParse(input)` trả `{ success, data }` hoặc `{ success: false, error: { issues } }`. |
| `parseEventConfig(input)` | `(unknown) → EventConfig` | Kiểm tra và chuẩn hóa cấu hình sự kiện từ object đã parse JSON. |
| `parseEventConfigText(text)` | `(string) → EventConfig` | Bỏ BOM, parse JSON rồi kiểm tra; ném lỗi tiếng Việt nếu JSON hỏng. |
| `validateEventDistribution(config)` | → `{ ok, issues, maxPerCell, gap, cap, quadrants }` | Kiểm tra phân bố đều của sự kiện. |
| `qualifyEventConfig(input)` | `(EventConfig) → EventConfig` | Giữ nguyên nếu đã đều; nếu chưa thì dời sự kiện dồn sang ô lưới thưa hơn. |
| `WorldMap`, `Point`, `EventConfig`, `EventItem`, `EventKind`, `PlaceKind`, `BiomeKind`, `MapLayer`, `GenerateMapOptions` | type | Kiểu dữ liệu đầu ra/đầu vào. |

`WorldMap` có các trường: `title`, `width`, `height`, `start`, `land`, `rivers`, `trails`, `mountains`, `forests`, `biomes?`, `volcanoes?`, `storms?`, `beasts?`, `resources?`, `bandits?`, `regions`, `places`.

Ví dụ tích hợp:

```ts
import { generateMap, parseEventConfigText, qualifyEventConfig } from './generate-map';

// Bản đồ ngẫu nhiên tất định theo hạt giống
const map = generateMap(30);

// Bản đồ theo cấu hình JSON sự kiện
const config = parseEventConfigText(jsonText);
const qualified = qualifyEventConfig(config);
const custom = generateMap({ seed: 7, events: qualified });

// Chỉ vẽ một số lớp nội dung nhất định (ví dụ núi, rừng và tuyết băng)
const mountainsAndForests = generateMap({ layers: ['mountains', 'forests'] });
const snowy = generateMap({ seed: 12, layers: ['mountains', 'forests', 'snow'] });
```

Tệp JSON sự kiện:

```json
{
  "title": "Bản đồ sự kiện",
  "events": [
    { "kind": "city", "name": "Vân An Thành", "at": [110, 70] },
    { "kind": "storm", "at": [180, 30] }
  ]
}
```

## 2. Quy tắc khung và lề an toàn (bắt buộc)

1. Bản đồ luôn rộng **220 × 140 ô** (`WIDTH = 220`, `HEIGHT = 140`), tọa độ nguyên, gốc trên trái, x sang phải, y xuống dưới.
2. **Lề an toàn 6 ô** mỗi phía (`SAFE_MARGIN = 6`): vùng hợp lệ là `x ∈ [6, 213]`, `y ∈ [6, 133]`.
3. **Không được cắt bản đồ**: mọi đỉnh lục đất, đảo, đỉnh sông, đường mòn, địa danh, linh thạch, thổ phỉ, núi lửa, bão, yêu thú, tên vùng, đỉnh núi/rừng/biome và mọi sự kiện đều phải nằm trọn trong lề an toàn. Không dùng clip đa giác để cắt lục đất hay đảo ở rìa.
4. **Lề trong cho nhãn và hiệu ứng** (`insetPoint`): địa danh thu 14 ô ngang / 6 ô trên / 8 ô dưới; bão 13 ô; yêu thú 10 ô; núi lửa 8 ô ngang / 20 ô trên / 8 ô dưới; linh thạch và thổ phỉ 5 ô; tên vùng trên cạn 16 ô ngang, trên biển 12 ô ngang. Nhờ vậy chữ và ký hiệu không chạm rìa khung.

## 3. Quy tắc bố cục lục đất

1. **Không áp ràng buộc tỉ lệ đất/biển** — ưu tiên bố cục hài hòa, cân đối: lục đất chiếm lòng khung, biển nằm ở góc và trong các vịnh.
2. Đại lục chính dựng bằng `buildContinent(rand, landOnly)`:
   - 200 đỉnh quanh tâm khung (110, 70), đường siêu elip bậc `power` (2,1–3,2 cho bản đồ thường; 6 cho bản đồ đặc biệt).
   - Cộng 6 harmonic (tần số 2, 3, 4, 5, 7, 11), 2–4 vịnh ăn sâu (depth 0,10–0,20), 2–4 mũi đất (depth 0,04–0,10) và jitter nhỏ 0,015.
   - Hệ số co giãn theo trục `kx`, `ky` đưa trọn đa giác khít lề an toàn mà không cắt đỉnh nào.
3. Khoảng **1/8 lần sinh** (`rand() < 0,12`) là bản đồ đặc biệt gần như chỉ có đất liền: `power = 6`, không có đảo, chỉ chừa lề biển mỏng 6 ô quanh khung.
   - **Chọn lớp cần vẽ**: truyền `generateMap({ layers: [...] })` với tập con của `mapLayers` (bỏ trống = vẽ tất cả). Bản đồ vẫn dựng đủ địa hình và vị trí như thường lệ, sau đó chỉ giữ các trường dữ liệu thuộc lớp được chọn (các trường còn lại là mảng rỗng); `biomes` lọc theo từng `kind` (`snow`, `desert`, `plain`, `volcanic`) nên có thể chọn lẻ tuyết băng/hoang mạc. Ví dụ `layers: ['mountains', 'forests']` chỉ còn núi và rừng (không có sông, đường mòn, địa danh, tên vùng, linh thạch, thổ phỉ, bão, yêu thú, núi lửa, biome); `layers: ['mountains', 'forests', 'snow']` thêm vùng tuyết băng. `trails` chỉ giữ khi có cả `trails` và `places`. Giá trị lớp không hợp lệ bị bỏ qua; danh sách rỗng cho bản đồ chỉ có lục đất và điểm xuất phát. Mọi đối tượng còn lại vẫn nằm trong lề an toàn và `start` vẫn nằm trên đất liền.
4. Bản đồ thường có thêm:
   - Tối đa **3 đảo lớn** (bán kính 5–11, kéo dài 0,6–1,6 lần, cách nhau ≥ 40 ô, 14–21 đỉnh, độ gồ ghề 0,24).
   - Tối đa **4 đảo nhỏ** (bán kính 2–4,5, cách nhau ≥ 18 ô, 8–11 đỉnh, độ gồ ghề 0,28).
   - Đảo dựng bằng `makeBlob` rồi đưa qua `fitIntoFrame`: chỉ dịch và co đều nếu cần, không làm biến dạng và không cắt đỉnh.
5. Mọi phép chọn điểm trên cạn/dưới biển (`pickOnLand`, `pickOnWater`) đều kẹp vào lề an toàn (`clampX`/`clampY`).

## 4. Quy tắc thành phần bản đồ

| Thành phần | Số lượng | Vị trí và ràng buộc |
| --- | --- | --- |
| Dãy núi lớn phía bắc | 3 | `x ∈ [46, 173]`, `y ∈ [14, 44]`, cách nhau ≥ 40 ô; bán kính 13–19, mật độ 44–63. |
| Cụm núi rải rác | ~12 | Trong lề +4 ô, cách tâm núi khác ≥ 34 ô; bán kính 8–15, mật độ 22–47. |
| Rừng | ~12 | Trong lề +4 ô, tránh cả tâm núi lẫn tâm rừng ≥ 28 ô; bán kính 7–13, mật độ 40–109. |
| Vùng tuyết | đúng 1 | Phía bắc (`x ∈ [46, 173]`, `y ∈ [12, 32]`), bán kính 26–32. |
| Hoang mạc | tối đa 2 | Phía nam (`x ∈ [22, 197]`, `y ∈ [88, 129]`), cách nhau ≥ 38 ô; bán kính 15–23. |
| Đồng bằng | tối đa 5 | Trong lề +4 ô, `y ≥ 36`, cách nhau ≥ 30 ô; bán kính 12–26. |
| Đất núi lửa | đúng 1 | Cạnh vùng tuyết (mặc định) hoặc quanh cụm núi lửa theo sự kiện; bán kính 15–19. |
| Núi lửa | 4–6 (mặc định) | Cụm quanh vị trí cạnh vùng tuyết (`x` lệch ±16, `y` lệch +14…+34), cách nhau ≥ 5 ô, bán kính 4–6; theo sự kiện thì dùng vị trí sự kiện. |
| Sông | ~5 | Bắt nguồn từ 5 tâm núi đầu tiên, bước 2,6 ô, tối đa 120 bước, dừng khi chạm lề hoặc rời đất liền; mỗi sông ≥ 2 điểm. |
| Đường mòn | tối đa 9 | Nối hai địa danh cách nhau ≥ 28 ô; 2–4 khúc gấp khúc; toàn bộ tuyến phải nằm trên đất liền (thử lại tối đa 4 lần); tối đa 24 lần thử. |
| Địa danh | 20–21 | Thành khởi đầu + kế hoạch 4 thành, 5 tông môn, 4 hang động, 3 bí cảnh, 4 quái cốc; trong lề (14/6/8), cách nhau ≥ 22 ô; id và tọa độ không trùng. Nếu có sự kiện địa danh thì lấy theo sự kiện. |
| Linh thạch | 8 | Trong lề (5 ô), cách nhau ≥ 14 ô; `amount` 10–30; id/tọa độ không trùng. |
| Thổ phỉ | 7 | Trong lề (5 ô), cách nhau ≥ 16 ô; `level` 1–9; id/tọa độ không trùng. |
| Bão | tối đa 2 | Trong lề (13 ô), cách nhau ≥ 40 ô; bão đầu 60% khả năng nằm trên cạn, còn lại trên biển; bán kính 6–9. |
| Yêu thú | 9 | 5 trên cạn + 4 dưới biển, trong lề (10 ô), cách nhau ≥ 24 ô; bán kính 5–8; `kind` là `land` hoặc `sea`. |
| Tên vùng | 7 | 4 trên cạn (trong lề 16 ô ngang) + 3 trên biển (trong lề 12 ô ngang), cách nhau ≥ 40 ô; tên viết hoa, không trùng. |

Quy tắc đặt tên:

- 40 âm tiết tiếng Việt ghép hai âm tiết khác nhau + hậu tố loại (`Thành`, `Tông`, `Động`, `Bí Cảnh`, `Cốc`) cho địa danh; `Mạch Linh Thạch …` cho linh thạch; `Thổ Phỉ …` cho thổ phỉ; tên vùng ghép hai âm tiết + hậu tố (`SƠN MẠCH`, `LÂM`, `HOANG`, `GIANG`, `CỐC` trên cạn; `HẢI`, `DƯƠNG`, `LOẠN HẢI` trên biển), tối đa 80–120 lần thử để không trùng.
- Tiêu đề chọn trong 5 tên: `Cửu Châu Sơn Hà`, `Thiên Nam Địa Đồ`, `Bắc Vực Sơn Hà`, `Vân Mộng Đại Lục`, `Thương Lan Địa Đồ`.
- Mỗi địa danh có mô tả riêng theo loại (3 mô tả mẫu cho mỗi loại).
- Bí cảnh đầu tiên được gắn `emphasis: true`.

## 5. Quy tắc cấu hình sự kiện JSON

1. Định dạng: `{ title?: string (1–80 ký tự), events: EventItem[] (1–200 mục) }`.
2. Mỗi sự kiện: `{ id?: string (1–60), name?: string (1–120), kind: EventKind, at: [x, y] }` với `x` nguyên `0–219`, `y` nguyên `0–139`. Chuỗi được cắt khoảng trắng hai đầu.
3. `kind` gồm 10 loại: 5 loại địa danh (`city`, `sect`, `cave`, `realm`, `monster`) và 5 loại khác (`resource`, `bandit`, `storm`, `beast`, `volcano`).
4. **Phân bố đều** (`validateEventDistribution`):
   - Chia bản đồ thành lưới **4 cột × 3 hàng = 12 ô**; sức chứa mỗi ô `cellCap(count) = max(2, ceil(count / 12 × 1,75))`.
   - Khoảng cách tối thiểu giữa hai sự kiện `minEventGap(count) = max(10, min(30, sqrt(220 × 140 × 0,6 / count) × 0,55))`.
   - Khi có từ 4 sự kiện, phải phủ đủ cả 4 góc phần tư của bản đồ.
   - `validateEventDistribution` trả `{ ok, issues, maxPerCell, gap, cap, quadrants }`; `issues` là các câu tiếng Việt mô tả vi phạm.
5. **Chuẩn hóa** (`qualifyEventConfig`): kẹp mọi tọa độ vào lề an toàn; nếu cấu hình đã đạt thì giữ nguyên; nếu chưa thì giữ các sự kiện đạt, dời sự kiện dồn cục sang ô lưới thưa hơn (ưu tiên ô ít sự kiện nhất), mỗi ô thử tối đa 120 vị trí với PRNG hạt giống `4157 + count × 733`; sự kiện không tìm được chỗ vẫn được giữ lại.
6. **Đặt sự kiện lên bản đồ**:
   - Địa danh, linh thạch, thổ phỉ, núi lửa: thu vào lề trong tương ứng rồi dời về điểm đất liền gần nhất (`nearestLand`) nếu tọa độ rơi xuống biển; bỏ qua nếu trùng tọa độ với mục đã có.
   - Bão, yêu thú: thu vào lề trong tương ứng, giữ nguyên trên cạn hay dưới biển theo tọa độ; yêu thú tự gán `kind` theo đất/biển.
   - Nếu có sự kiện địa danh thì không sinh địa danh theo kế hoạch; nếu có sự kiện núi lửa thì không sinh cụm núi lửa mặc định; nếu có sự kiện bão/yêu thú/linh thạch/thổ phỉ thì thay thế danh sách mặc định tương ứng.
   - `title` trong cấu hình sự kiện ghi đè tiêu đề bản đồ.
7. Cấu hình sai định dạng: `generateMap` ném `Error('Cấu hình sự kiện thiếu hoặc không đúng định dạng.')`; `parseEventConfig` ném thông báo lỗi tiếng Việt chỉ rõ đường dẫn trường sai.

## 6. Tính tất định, kiểm tra và dự phòng

1. PRNG là **Mulberry32**; cùng `seed` luôn cho cùng bản đồ, khác `seed` cho bố cục khác.
2. `generateMap` thử tối đa **8 lần** với hạt giống dẫn xuất `base + attempt × 104729`; mỗi ứng viên được kiểm bằng `validateMap` (nội bộ, tương đương `mapSchema` của lõi địa đồ):
   - tiêu đề 1–350 ký tự; `width`/`height` nguyên 20–500;
   - 1–100 đa giác lục đất, mỗi đa giác ≥ 3 đỉnh và trong biên;
   - sông/đường mòn ≥ 2 điểm và trong biên;
   - mọi tọa độ trong biên; `start` nằm trên đất liền;
   - id và tọa độ địa danh không trùng; id và tọa độ linh thạch/thổ phỉ không trùng.
3. Nếu cả 8 lần đều không đạt, thử thêm một lần với hạt giống gốc; cuối cùng quay về `fallbackMap()` — bản đồ tối giản tự chứa (một lục đất chữ nhật trong lề, một thành khởi đầu) luôn hợp lệ.

## 7. Tham số có thể chỉnh

Các hằng ở đầu tệp hoặc trong hàm tương ứng:

| Tham số | Giá trị hiện tại | Vị trí |
| --- | --- | --- |
| Kích thước bản đồ | 220 × 140 | `WIDTH`, `HEIGHT` |
| Lề an toàn | 6 ô | `SAFE_MARGIN` |
| Lưới phân bố sự kiện | 4 × 3 | `GRID_COLS`, `GRID_ROWS` |
| Tỉ lệ bản đồ đặc biệt | 12% | `landOnly = rand() < 0.12` trong `buildMap` |
| Số lần thử lại | 8 | vòng lặp trong `generateMap` |

Khi đổi kích thước bản đồ, phải rà lại các dải tọa độ trong `buildMap` (dải `x`, `y` của núi, tuyết, hoang mạc, địa danh, vùng) vì chúng được viết theo khung 220 × 140.

## 8. Danh sách kiểm tra trước khi bàn giao

- Biên dịch riêng `generate-map.ts` với `tsc --strict` trong thư mục không có `create-map.ts` hay `zod`: phải đạt.
- 200 hạt giống liên tiếp: không lỗi `validateMap`, không đỉnh nào ngoài lề an toàn, không đối tượng nào ngoài lề, không rơi về `fallbackMap`, lục đất cân đối giữa 4 góc phần tư.
- Cùng một hạt giống gọi hai lần cho kết quả giống nhau.
- Cấu hình sự kiện dồn cục (ví dụ 26 sự kiện trong vùng nhỏ) sau `qualifyEventConfig` phải đạt `validateEventDistribution(...).ok === true`, và bản đồ sinh ra đặt đủ sự kiện trong lề.
- Cấu hình sai (thiếu `events`, `kind` lạ, tọa độ ngoài bản đồ) phải báo lỗi tiếng Việt.
- `generateMap({ layers: ['mountains', 'forests'] })`: chỉ có `mountains` và `forests`; `rivers`, `trails`, `biomes`, `volcanoes`, `storms`, `beasts`, `resources`, `bandits`, `regions`, `places` đều rỗng. `generateMap({ layers: ['mountains', 'forests', 'snow'] })`: có thêm đúng biome `snow`, không có `plain`/`desert`/`volcanic`. Mọi lớp được chọn vẫn nằm trong lề an toàn, `start` nằm trên đất liền, không rơi về `fallbackMap`.
