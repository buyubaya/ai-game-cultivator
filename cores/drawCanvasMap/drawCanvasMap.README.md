# drawMapCanvas Module

Module sinh bản đồ thế giới tu tiên thuần **Canvas 2D** theo phong cách thủy mặc giấy cổ — không chữ, không sương mù, không phụ thuộc UI hay DOM event, và không giới hạn cứng `min/max` cho hệ số zoom.

Cấu trúc thư mục:

```text
public/drawMapCanvas/
├── drawMapCanvas.js          # Toàn bộ mã nguồn (gộp sinh bản đồ nền, icon, story adapter & chia vùng ngầm)
└── drawMapCanvas.README.md   # Tài liệu kiến trúc, interfaces, code-flow & danh mục hàm nội bộ
```

---

## 1. Nguyên tắc thiết kế cần giữ

- **Thuần rendering & hình học**: không chứa `addEventListener`, `getElementById`, `querySelector`, `fetch`, CSS hay trạng thái UI.
- **Không giới hạn cứng zoom**: chấp nhận mọi giá trị số thực hữu hạn `zoom > 0` (tầng UI tự quyết định `min/max`). Khi zoom thay đổi, địa hình/đường mòn/cầu/tọa độ thay đổi theo `zoom`, còn **kích thước pixel của icon marker và cờ đỏ được giữ nguyên**.
- **Canvas không chữ**: mọi tên vùng, chú thích, chi tiết sự kiện được xuất qua `mapData` để hiển thị ngoài canvas.
- **Chia vùng ngầm không đường biên**: khi `groupByLocation` bật (mặc định `true`), vùng lãnh thổ chỉ dùng để định vị và gom cụm sự kiện theo `locationId`; canvas ghép chính không vẽ đường biên và không phủ màu vùng. Mặt nạ vùng ngầm tách riêng ở `canvas.layers.territories` (chỉ phủ màu nhạt, không đường biên).
- **Tờ giấy da cổ nằm trên nền mây vân trắng (có bóng)**: mặc định toàn bộ bản đồ được vẽ trên một tờ giấy da cổ có rìa răng cưa nhẹ, ố vàng cổ phong và đổ bóng mềm lên nền mây vân trắng ngà bên dưới (`cloudMargin = 76px`, `cloudEdgeStyle = 'floating'`). Nhờ vùng đệm mây này, các icon cao nằm ở rìa bản đồ luôn có khoảng trống an toàn và không bị cắt bởi giới hạn canvas (có thể chọn `cloudEdgeStyle: 'overlap'` để mây tràn mép thẳng hoặc `cloudMargin: 0` để về toàn khung như cũ).
- **Tất định theo seed**: cùng `seed` (hoặc cùng `storyId + group + name`) luôn tạo ra cùng địa hình, sông, hồ và bố cục vị trí.

---

## 2. Cách nạp & sử dụng nhanh

### Trong trình duyệt (`<script>`)

```html
<script src="/drawMapCanvas/drawMapCanvas.js"></script>
<script>
  // 1) Bản đồ nền tùy biến / ngẫu nhiên
  const baseMap = drawMapCanvas({
    width: 1400,
    height: 900,
    zoom: 1,
    hasSea: false,
    playerPosition: { x: 0.5, y: 0.55 },
    settlements: [
      { x: 0.25, y: 0.35, type: 'capital' },
      { x: 0.55, y: 0.45, type: 'sect' },
      { x: 0.72, y: 0.7, type: 'town' },
    ],
    markers: [
      { x: 0.44, y: 0.52, type: 'event' },
      { x: 0.56, y: 0.6, type: 'battle' },
      { x: 0.36, y: 0.42, type: 'bandit' },
      { x: 0.48, y: 0.3, type: 'secretRealm' },
      { x: 0.62, y: 0.48, type: 'inheritance' },
      { x: 0.68, y: 0.28, type: 'boss' },
    ],
    normalizedCoords: true,
  });
  document.body.appendChild(baseMap);

  // 2) Bản đồ dựng trực tiếp từ story.json theo groupIndex (0-based)
  const groupMap = drawMapCanvasForGroup(storyJson, 0, {
    zoom: 0.85,
    groupByLocation: true, // mặc định true
    playerPosition: { x: 0.5, y: 0.55 },
    normalizedCoords: true,
  });
  document.body.appendChild(groupMap);

  // Thao tác cập nhật sau khi render
  groupMap.setZoom(1.5);
  groupMap.updatePlayerLayer({ x: 640, y: 420 }, false); // truyền null để ẩn cờ đỏ
  const region = groupMap.mapData.getTerritoryAt(640, 420);
</script>
```

### Trong Node / CommonJS

```js
const {
  drawMapCanvas,
  extractGroupData,
  addEventsToCanvasMap,
  drawMapCanvasForGroup,
} = require('./public/drawMapCanvas/drawMapCanvas.js');
```

### Kiến trúc Layer

| Layer | Thuộc tính | Nội dung | Ghép vào canvas chính |
| --- | --- | --- | --- |
| Nền tĩnh | `canvas.layers.terrain` | Nền mây vân trắng ngà bao quanh (`cloudMargin = 76px`), bóng đổ và tờ giấy da cổ (`paperRect`) chứa đất/biển, hồ, sông, đồi núi, rừng cây (hoặc viền đôi `17px` khi `cloudMargin = 0`) | Có (tầng 1) |
| Vùng ngầm | `canvas.layers.territories` | Mặt nạ phủ màu thủy mặc nhạt theo `locationId` (không đường biên, không chữ). Chỉ có khi dùng `drawMapCanvasForGroup` | **Không** (chỉ xuất riêng để đối chiếu) |
| Động | `canvas.layers.dynamic` | Đường mòn nét đứt, cầu qua sông, thành trì, các icon `event`/`battle`/`boss`/`bandit`/`secretRealm`/`inheritance` | Có (tầng 2) |
| Người chơi | `canvas.layers.player` | Lá cờ đỏ vị trí user | Có (tầng 3) |

Thứ tự ghép canvas chính (`outputCanvas`): `terrain -> dynamic -> player`.

---

## 3. Public API & Interfaces (Input / Output)

### 3.1. Kiểu dữ liệu chung

```ts
interface Point {
  x: number;
  y: number;
}

type SettlementType = 'capital' | 'sect' | 'town';

type MarkerType =
  | 'event'
  | 'player'
  | 'boss'
  | 'battle'
  | 'bandit'
  | 'secretRealm'
  | 'inheritance';

interface SettlementInput {
  x: number;
  y: number;
  type?: SettlementType;       // mặc định theo vị trí/loại
  radius?: number;             // mặc định theo defaultRadiusForType(type)
}

interface MarkerInput {
  x: number;
  y: number;
  type?: MarkerType;           // mặc định 'event'
  scale?: number;              // hệ số phóng riêng cho marker (mặc định 1.0)
}

interface ZoomResult {
  zoom: number;
  width: number;               // viewWidth = Math.round(mapWidth * zoom)
  height: number;              // viewHeight = Math.round(mapHeight * zoom)
}

interface River {
  points: Array<{ x: number; y: number; w: number }>;
  isTributary: boolean;
}

interface Lake {
  x: number;
  y: number;
  rx: number;
  ry: number;
  points: Point[];
}

interface Road {
  from: number;
  to: number;
  points: Point[];
}

interface Bridge {
  x: number;
  y: number;
  angle: number;
  width: number;
  length: number;
}
```

### 3.2. Interfaces dữ liệu `story.json`

```ts
interface StoryGroup {
  group: number;               // mã số group (1, 2, ..., 10)
  name?: string;
  realm?: string;
  bossEventId?: string;
  [key: string]: any;
}

interface StoryLocation {
  id: string;                  // ví dụ "loc.thanh-nguu-tran"
  name: string;
  group: number;
  anchor?: string;
  mentions?: number;
}

interface StoryEvent {
  eventId: string;
  group: number;
  kind?: string;               // 'boss' | 'battle' | 'dungeon' | ...
  locationId?: string;
  text?: string;
  choices?: Array<{ text: string; [key: string]: any }>;
  boss?: { name?: string; [key: string]: any };
  [key: string]: any;
}

interface SecretRealm {
  id?: string;
  eventId?: string;
  group: number;
  locationId?: string;
  name?: string;
  description?: string;
}

interface Inheritance {
  id?: string;
  eventId?: string;
  group: number;
  locationId?: string;
  name?: string;
  description?: string;
}

interface StoryJson {
  storyId?: string;
  groups: StoryGroup[];
  events?: StoryEvent[];
  locations?: StoryLocation[];
  secretRealms?: SecretRealm[];
  inheritances?: Inheritance[];
}
```

### 3.3. Interfaces trả về cho tích hợp UI

```ts
interface TerritorySummary {
  id: string;
  name: string;
  eventCount: number;
  isEmpty: boolean;
  areaRatio: number;           // tỷ lệ diện tích thực tế [0..1]
  targetRatio: number;         // tỷ lệ diện tích mục tiêu [0..1]
  color: string;               // mã màu swatch hex
}

interface TerritoryDetail extends TerritorySummary {
  anchor: string;
  mentions: number;
  fill: string;                // màu phủ nhạt hex
  edge: string;                // màu đậm tương ứng hex
  centroidX: number;           // trọng tâm vùng theo hệ tọa độ gốc (width x height)
  centroidY: number;
}

interface EventNode {
  index: number;
  x: number;                   // tọa độ gốc (chưa nhân zoom)
  y: number;
  hitY: number;                // tâm hit-test tính theo chiều cao thực tế icon
  hitRadius: number;           // bán kính hit-test theo pixel hiển thị
  visualType: string;          // 'boss' | 'battle' | 'dungeon' | 'event' | 'secretRealm' | 'inheritance'
  visualLabel: string;
  event: StoryEvent;
  secretRealm: SecretRealm | null;
  inheritance: Inheritance | null;
  location: StoryLocation | null;
  territory?: {                // null khi groupByLocation = false (hoặc không có khi gọi addEventsToCanvasMap)
    id: string;
    name: string;
    color: string;
    fill: string;
    eventCount: number;
    isEmpty: boolean;
    areaRatio: number;
    targetRatio: number;
  } | null;
}

interface MapData {
  width: number;               // kích thước logic gốc (mặc định 1400)
  height: number;              // kích thước logic gốc (mặc định 900)
  viewWidth: number;           // kích thước hiển thị theo zoom
  viewHeight: number;
  zoom: number;
  seed: number;
  cloudMargin: number;         // độ rộng dải mây vân trắng quanh giấy da (mặc định 76)
  cloudEdgeStyle: 'floating' | 'overlap'; // mặc định 'floating' (giấy da cổ nằm trên mây có bóng)
  paperRect: {                 // vùng tọa độ tờ giấy da bên trong canvas gốc
    x: number;
    y: number;
    width: number;
    height: number;
  };
  hasSea: boolean;
  seaArchetype: string;
  rivers: River[];
  lakes: Lake[];
  settlements: SettlementInput[];
  markers: MarkerInput[];
  playerPosition: Point | null;
  roads: Road[];
  bridges: Bridge[];
  // Các trường được bổ sung bởi addEventsToCanvasMap / drawMapCanvasForGroup:
  eventNodes?: EventNode[];
  groupByLocation?: boolean;
  territories?: TerritoryDetail[];
  getTerritoryAt?: (x: number, y: number) => TerritorySummary | null;
}

interface MapCanvasElement extends HTMLCanvasElement {
  layers: {
    terrain: HTMLCanvasElement;
    dynamic: HTMLCanvasElement;
    player: HTMLCanvasElement;
    territories?: HTMLCanvasElement; // do drawMapCanvasForGroup gắn thêm
  };
  mapData: MapData;
  setZoom: (nextZoom: number) => ZoomResult;
  getZoom: () => number;
  updatePlayerLayer: (position: Point | null, normalizedCoords?: boolean) => Point | null;
  updateDynamicLayer: (
    configOrSettlements?:
      | {
          settlements?: SettlementInput[];
          markers?: MarkerInput[];
          connections?: Array<[number, number]>;
          normalizedCoords?: boolean;
          playerPosition?: Point | null;
        }
      | SettlementInput[],
    connections?: Array<[number, number]>,
    normalizedCoords?: boolean,
    markers?: MarkerInput[]
  ) => void;
  generateRandomSettlements: (count?: number) => SettlementInput[];
  generateRandomMarkers: (forSettlements?: SettlementInput[]) => MarkerInput[];
  // Các thuộc tính gắn thêm bởi drawMapCanvasForGroup:
  groupInfo?: StoryGroup;
  groupEvents?: StoryEvent[];
  groupLocations?: StoryLocation[];
  groupSecretRealms?: SecretRealm[];
  groupInheritances?: Inheritance[];
  addEventsToCanvasMap?: (nextEvents: StoryEvent[], nextOptions?: AddEventsOptions) => EventNode[];
}
```

### 3.4. Chữ ký 4 hàm public

#### `drawMapCanvas(options?) => MapCanvasElement`
- **Input** (`DrawMapOptions`, tùy chọn):
  ```ts
  interface DrawMapOptions {
    width?: number;            // mặc định 1400
    height?: number;           // mặc định 900
    zoom?: number;             // mặc định 1; nhận mọi số hữu hạn > 0
    seed?: number;             // bỏ trống để sinh ngẫu nhiên
    cloudMargin?: number;      // lề mây vân bao quanh tờ giấy da (mặc định 76; truyền 0 để tắt)
    cloudEdgeStyle?: 'floating' | 'overlap'; // mặc định 'floating' (giấy cổ nổi trên mây có bóng)
    hasSea?: boolean;          // mặc định false (đất liền thuần)
    settlements?: SettlementInput[];
    markers?: MarkerInput[];
    connections?: Array<[number, number]>;
    playerPosition?: Point | null;
    normalizedCoords?: boolean;// true nếu tọa độ đầu vào nằm trong [0..1]
    autoMarkers?: boolean;     // tự sinh marker mẫu nếu bật hoặc khi gọi thuần không truyền dữ liệu động
  }
  ```
- **Output**: `MapCanvasElement` với 3 layer (`terrain`, `dynamic`, `player`) và các hàm cập nhật độc lập.

#### `extractGroupData(jsonData, groupIndex?) => ExtractedGroupData`
- **Input**:
  - `jsonData: StoryJson` (bắt buộc có mảng `groups`, nếu không sẽ throw `Error`)
  - `groupIndex?: number` (0-based, mặc định `0`; throw `Error` nếu không tìm thấy group)
- **Output**:
  ```ts
  interface ExtractedGroupData {
    group: StoryGroup;
    events: StoryEvent[];
    locations: StoryLocation[];          // gồm TẤT CẢ location khai báo loc.group === group.group (cả 0 event)
                                         // + fallback cho locationId nằm ngoài group + 1 vùng mặc định nếu rỗng
    secretRealms: SecretRealm[];
    inheritances: Inheritance[];
    locationsById: Record<string, StoryLocation>;
  }
  ```

#### `addEventsToCanvasMap(mapCanvas, events, options?) => EventNode[]`
- **Input**:
  - `mapCanvas: MapCanvasElement` (bắt buộc có `updateDynamicLayer`)
  - `events: StoryEvent[]`
  - `options?: { group?: StoryGroup; secretRealms?: SecretRealm[]; inheritances?: Inheritance[]; locationsById?: Record<string, StoryLocation>; seed?: number }`
- **Output**: `EventNode[]` (đồng thời cập nhật `mapCanvas.mapData.eventNodes` và gọi `mapCanvas.updateDynamicLayer(...)`).
- **Ghi chú**: Đặt tọa độ theo Grid Jitter rải đều toàn bản đồ, tránh hồ/sông. Bí cảnh/truyền thừa trùng `eventId` sẽ nâng cấp icon tại chỗ (không vẽ trùng).

#### `drawMapCanvasForGroup(jsonData, groupIndex?, options?) => MapCanvasElement`
- **Input**:
  - `jsonData: StoryJson`
  - `groupIndex?: number` (0-based, mặc định `0`)
  - `options?: DrawGroupOptions`:
    ```ts
    interface DrawGroupOptions {
      width?: number;            // mặc định 1400
      height?: number;           // mặc định 900
      zoom?: number;             // mặc định 1
      seed?: number;             // bỏ trống -> băm từ storyId + group + name
      cloudMargin?: number;      // lề mây vân bao quanh tờ giấy da (mặc định 76; truyền 0 để tắt)
      cloudEdgeStyle?: 'floating' | 'overlap'; // mặc định 'floating' (giấy cổ nổi trên mây có bóng)
      hasSea?: boolean;          // mặc định false
      groupByLocation?: boolean; // mặc định true (chia vùng ngầm theo locationId)
      playerPosition?: Point | null;
      normalizedCoords?: boolean;
    }
    ```
- **Output**: `MapCanvasElement` đã ghép `terrain -> dynamic -> player`, gắn thêm `layers.territories`, `mapData.groupByLocation`, `mapData.territories`, `mapData.getTerritoryAt(x, y)`, `mapData.eventNodes`, `groupInfo`, `groupEvents`, `groupLocations`, `groupSecretRealms`, `groupInheritances`, `addEventsToCanvasMap`.
- **Hành vi khi bọc hàm**: `setZoom`, `updatePlayerLayer`, `updateDynamicLayer` được bọc lại để luôn đồng bộ kích thước `layers.territories` và ghép lại đúng thứ tự 3 layer chính.

---

## 4. Code-Flow (Luồng xử lý chi tiết)

### 4.1. Pipeline sinh bản đồ nền — `drawMapCanvas(options)`

1. **Khởi tạo kích thước giấy da (`paperRect`), bảng màu & PRNG**: chuẩn hóa `cloudMargin` (mặc định `76`, giới hạn tối đa `32%` cạnh ngắn, `0` để tắt) và tính `paperRect = { x, y, width, height }`; dùng `PALETTE` (thủy mặc giấy cổ), `createRNG(seed)` (Mulberry32) và `createNoise2D(rng)` (value noise + `fbm`).
2. **Sinh lưới cao độ, biển & biome (`buildTerrainGrids`)**:
   - Tạo ma trận cao độ và độ ẩm có biến dạng domain warp mượt trên kích thước `paperRect.width × paperRect.height`.
   - Nếu `hasSea === true`, áp dụng `computeSeaDrop` theo hình thái bờ biển ngẫu nhiên; mặc định `false` để tạo đất liền trọn tờ giấy da.
3. **Sinh thủy văn (`generateLakes`, `generateRivers`)**:
   - Đặt hồ nội địa và lần theo gradient cao độ (`traceStream`) trong không gian `paperRect`; sau khi vẽ xong sẽ dịch toàn bộ tọa độ sông/hồ/núi và bọc các hàm lấy mẫu `terrain` sang hệ tọa độ canvas gốc `[0..width, 0..height]`.
4. **Chuẩn hóa / tự sinh thành trì (`normalizeSettlements`, `autoGenerateSettlements`)**:
   - Đổi tọa độ chuẩn hóa `[0..1]` sang pixel nếu `normalizedCoords === true`, hoặc tự đặt số lượng thành trì hợp lý trên đất khô ráo bên trong `paperRect`.
5. **Sinh núi đồi & rừng cây (`generateMountainsAndHills`, `generateTrees`)**:
   - Đặt dãy núi, đồi tròn và cụm cây tránh sông, hồ và vùng thành trì (`avoidPoints`) trong phạm vi `paperRect`.
6. **Vẽ Layer Tĩnh (`terrainCanvas`)**:
   - Nếu `cloudMargin > 0` và `cloudEdgeStyle === 'floating'` (mặc định):
     - Sinh viền giấy da cổ (`buildParchmentEdgePoints`) → vẽ nền sương mây (`drawCloudSeaBase`) → vẽ cụm mây vân trắng cuộn dưới giấy (`drawCloudSeaBackground`) → đổ bóng nhiều tầng xuống nền mây (`drawParchmentShadow`).
     - Clip theo đường viền giấy da (`traceParchmentPath`) và dịch vào `paperRect` để vẽ `drawBaseTerrainAndPaper` → `drawLakes` → `drawRivers` → `drawMountainPeak`/`drawRollingHill` → `drawTree` → `drawAncientParchmentRim` (viền ố vàng nâu cổ, góc sờn, mép nổi và đường chỉ cổ mảnh bên trong).
   - Nếu `cloudMargin > 0` và `cloudEdgeStyle === 'overlap'`: vẽ nền mây sương → clip chữ nhật vẽ map → phủ mây hòa mép thẳng (`drawCloudSeaFrame`).
   - Nếu `cloudMargin === 0`: bỏ qua nền mây và vẽ viền đôi cổ (`drawScrollBorder`) cách mép `17px` như cũ.
7. **Tính đường mòn & cầu (`buildConnections`, `buildRoadCurve`, `findBridges`)**:
   - Nối các thành trì bằng cây khung / cạnh gần nhất (hoặc dùng `connections` tùy chỉnh).
   - Dò giao điểm giữa từng đoạn đường với sông (`segmentIntersection`) để đặt cầu gỗ đúng góc chảy.
8. **Vẽ Layer Động (`dynamicCanvas`) & Layer Player (`playerCanvas`)**:
   - Chiều ngược lại với bản đồ zoom: scale tọa độ theo `zoom`, giữ kích thước icon marker/cờ đỏ không đổi.
   - Các icon được hỗ trợ bởi `drawMarker`:
     - `event`: dấu `!` cổ phong
     - `player`: lá cờ đỏ trên `playerCanvas`
     - `boss`: mặt quỷ (scale chuẩn đồng nhất)
     - `battle`: 2 kiếm chéo trong vòng tròn đỏ
     - `bandit`: sơn tặc đội nón lá bịt mặt cầm đao
     - `secretRealm`: cổng đá cổ có xoáy linh khí xanh ngọc
     - `inheritance`: cổ thư / ngọc giản truyền thừa đóng triện đỏ
9. **Ghép canvas chính & xuất API**: `composite()` vẽ `terrain -> dynamic -> player` lên `outputCanvas`; `setZoom(nextZoom)` cập nhật `viewWidth/viewHeight` và vẽ lại đúng 2 layer động/player + ghép lại (không vẽ lại núi sông nếu không cần hoặc scale lại mượt mà).

### 4.2. Pipeline bản đồ theo `story.json` — `drawMapCanvasForGroup(jsonData, groupIndex, options)`

1. **Trích xuất dữ liệu (`extractGroupData`)**:
   - Lọc `events`, `secretRealms`, `inheritances` có `.group === group.group`.
   - Gom **mọi** `location` có `loc.group === group.group` (kể cả location 0 event).
   - Nếu có event trỏ tới `locationId` chưa khai báo trong group thì bổ sung từ bảng `locationsById` (hoặc tạo location dự phòng từ slug).
   - Nếu group hoàn toàn chưa có location nào thì tạo 1 location bao trùm cả bản đồ.
2. **Seed & bản đồ nền**:
   - Tạo `groupSeed = hashStringToSeed(storyId + '::group-' + group.group + '::' + group.name)` (trừ khi truyền `opts.seed`).
   - Gọi `drawMapCanvas({ width, height, zoom, seed: groupSeed, hasSea, cloudMargin: opts.cloudMargin, cloudEdgeStyle: opts.cloudEdgeStyle, playerPosition, normalizedCoords })`.
3. **Gom entries (`buildEntries`)**:
   - Nối `secretRealms` và `inheritances` vào event có cùng `eventId` để nâng cấp icon trực tiếp (tránh vẽ trùng 2 điểm).
   - Các bí cảnh / truyền thừa không trùng `eventId` nào vẫn được thêm thành entry riêng.
4. **Quy đổi biểu tượng (`mapEventToVisual` + ưu tiên đặc biệt)**:
   - Ưu tiên: `secretRealm` → `inheritance` → `boss` (hoặc trùng `group.bossEventId`) → `battle` → `dungeon` (thành trì `sect`) → `event` (`!`).
5. **Phân vùng ngầm & đặt tọa độ**:
   - Khi `groupByLocation !== false` (**mặc định `true`**):
     - `buildTerritoryPartition`: chia lưới `8px` bên trong `paperRect` (lề trong `16px` khi có mây, `18px` khi tắt mây) bằng **Power Diagram (Laguerre–Voronoi)** có domain-warp 2 tầng mượt.
     - Trọng số vùng: `weight = eventCount > 0 ? Math.max(1, eventCount) : 0.65` (vùng trống vẫn giữ diện tích nhỏ rõ ràng).
     - Chạy 18 vòng lặp cân bằng diện tích + thả lỏng trọng tâm ở 6 vòng đầu để diện tích thực tế (`areaRatio`) khớp sát `targetRatio`.
     - Quét khoảng cách Chamfer 2 chiều (`borderDist`) từ mỗi ô tới mép vùng.
     - `placeEntriesInsideTerritories`: gom entries theo vùng; chọn vị trí bằng **farthest-point sampling** ưu tiên khô ráo và cách mép vùng (nới dần ngưỡng biên nếu vùng nhỏ nhưng **không bao giờ vượt sang vùng khác** hay tràn ra phần mây ngoài `paperRect`).
     - `renderTerritoriesLayer`: tạo ảnh màu nhạt (`washCanvas`) rồi phóng mượt lên `territoriesCanvas` đúng vùng `paperRect` (alpha `52/255` cho vùng có event, `32/255` cho vùng trống). **Không vẽ đường biên, không vẽ chữ.**
   - Khi `groupByLocation === false`:
     - `partition = null`, `territoriesCanvas` trống.
     - `placeEntriesAcrossMap`: rải đều toàn bộ entries khắp vùng đất khô bên trong `paperRect` (farthest-point sampling), `node.territory = null`.
6. **Cập nhật layer động, mặt nạ vùng ngầm & ghép canvas chính**:
   - Gọi `mapCanvas.updateDynamicLayer({ settlements, markers })`.
   - Gọi `renderTerritoriesLayer(...)` trên `layers.territories` (tách riêng).
   - Gọi `compositeMain()` chỉ ghép `terrain -> dynamic -> player`.
   - Bọc `setZoom`, `updatePlayerLayer`, `updateDynamicLayer` để giữ đồng bộ `layers.territories` và luôn gọi `compositeMain()`.

---

## 5. Danh mục hàm nội bộ (để tiện tách file sau này)

| Nhóm module gợi ý | Hàm nội bộ | Vai trò |
| --- | --- | --- |
| `constants` | `PALETTE`, `TERRITORY_PALETTE` | Bảng màu giấy cổ thủy mặc và bảng màu mặt nạ vùng ngầm |
| `utils` | `hashStringToSeed`, `createRNG`, `clamp`, `lerp`, `smoothstep`, `mixColor`, `dist`, `hexToRgb`, `shuffleInPlace`, `createNoise2D`, `createSmoothNoise2D`, `createCanvas` | Tiện ích toán học, PRNG tất định, nhiễu mượt, màu sắc & tạo canvas |
| `terrain` | `buildTerrainGrids`, `generateLakes`, `isPointInLake`, `generateRivers`, `minDistanceToRivers`, `generateMountainsAndHills`, `generateTrees` | Sinh dữ liệu địa lý, thủy văn, núi rừng |
| `settlements` | `defaultRadiusForType`, `normalizeSettlements`, `autoGenerateSettlements` | Chuẩn hóa / tự sinh thành trì |
| `roads` | `buildConnections`, `buildRoadCurve`, `segmentIntersection`, `findBridges` | Tạo đường mòn nối thành trì & dò điểm bắc cầu |
| `renderStatic` | `drawBaseTerrainAndPaper`, `traceSmoothClosedPath`, `drawLakes`, `drawRivers`, `drawMountainPeak`, `drawRollingHill`, `drawTree`, `drawScrollBorder`, `drawCloudSeaBase`, `drawSwirlingCloudPuff`, `drawCloudSeaFrame`, `buildParchmentEdgePoints`, `traceParchmentPath`, `drawCloudSeaBackground`, `drawParchmentShadow`, `drawAncientParchmentRim` | Vẽ toàn bộ `terrainCanvas` (biển mây, bóng đổ & tờ giấy da cổ) |
| `renderDynamic` | `drawRoads`, `drawBridges`, `drawCurvedRoof`, `drawSettlementClearing`, `drawSettlement`, `normalizeMarkers`, `normalizePlayerPosition`, `autoGenerateMarkers`, `drawEventMarker`, `drawPlayerFlagMarker`, `drawBossMaskMarker`, `drawBattleSwordsMarker`, `drawBanditMarker`, `drawSecretRealmMarker`, `drawInheritanceMarker`, `drawMarker` | Vẽ `dynamicCanvas` & `playerCanvas` (giữ nguyên cỡ icon khi zoom) |
| `core` | `drawMapCanvas` | Điều phối sinh & cập nhật bản đồ nền 3 layer |
| `storyAdapter` | `extractGroupData`, `mapEventToVisual`, `buildEntries`, `distributePositionsEvenly`, `addEventsToCanvasMap` | Đọc `story.json`, gom bí cảnh/truyền thừa, ánh xạ icon, rải đều sự kiện |
| `territory` | `buildTerritoryPartition`, `renderTerritoriesLayer`, `placeEntriesInsideTerritories`, `placeEntriesAcrossMap` | Chia vùng ngầm Power Diagram, vẽ mặt nạ không đường biên & đặt sự kiện |
| `groupEntry` | `drawMapCanvasForGroup` | Điều phối bản đồ theo group (`groupByLocation` mặc định `true`) |

### Gợi ý tách nhỏ khi dự án lớn dần

Có thể tách thẳng theo cột **Nhóm module gợi ý** ở trên mà không cần đổi bất kỳ chữ ký API public nào:

```text
public/drawMapCanvas/
├── constants.js
├── utils.js
├── terrain.js
├── roads.js
├── renderStatic.js
├── renderDynamic.js
├── territory.js
├── storyAdapter.js
├── index.js              # export drawMapCanvas, extractGroupData, addEventsToCanvasMap, drawMapCanvasForGroup
└── drawMapCanvas.README.md
```

---

## 6. Ghi chú kiểm thử & invariants

Khi refactor hoặc tách file, cần đảm bảo 6 điều kiện sau:
1. `drawMapCanvas({ zoom })` chạy tốt với zoom rất nhỏ (`0.25`) và rất lớn (`3.0+`), không bị kẹp `min/max` trong module.
2. `drawMapCanvasForGroup(story, idx)` mặc định trả về `mapData.groupByLocation === true`, mọi `eventNodes` đều thỏa `mapData.getTerritoryAt(n.x, n.y).id === n.territory.id`.
3. `drawMapCanvasForGroup(story, idx, { groupByLocation: false })` trả về `mapData.groupByLocation === false`, `mapData.territories.length === 0`, `mapData.getTerritoryAt(...) === null`, và mọi `node.territory === null`.
4. `layers.territories` không bao giờ được vẽ lên canvas chính và không gọi `stroke()`/`setLineDash()`.
5. Không có bất kỳ `addEventListener`, `getElementById`, `querySelector`, `innerHTML`, `fetch`, `MIN_ZOOM` hay `MAX_ZOOM` nào trong mã nguồn module.
6. Khi `cloudMargin > 0` (mặc định `76`), mọi vùng ngầm và `eventNodes` đều nằm trọn bên trong `mapData.paperRect` (cách mép canvas tối thiểu `cloudMargin`), và `getTerritoryAt` ở ngoài `paperRect` (trên nền mây) luôn trả về `null`.
