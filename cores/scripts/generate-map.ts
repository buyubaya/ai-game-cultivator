// Bộ sinh bản đồ ngẫu nhiên có hạt giống cho địa đồ Cửu Châu Sơn Hà.
// Mô-đun tự chứa, không phụ thuộc gói ngoài hay tệp khác; quy tắc chi tiết nằm trong MAP_PLAN.md.
export type Point = [number, number];
export type PlaceKind = 'city' | 'sect' | 'cave' | 'realm' | 'monster';
export type BiomeKind = 'plain' | 'desert' | 'snow' | 'volcanic';
export type WorldMap = {
  title: string;
  width: number;
  height: number;
  start: Point;
  land: Point[][];
  rivers: Point[][];
  trails: Point[][];
  mountains: { at: Point; radius: number; density: number }[];
  forests: { at: Point; radius: number; density: number }[];
  biomes?: { kind: BiomeKind; at: Point; radius: number }[];
  volcanoes?: { at: Point; radius?: number }[];
  storms?: { at: Point; radius?: number }[];
  beasts?: { at: Point; radius?: number; kind?: 'land' | 'sea' }[];
  resources?: { id: string; name: string; at: Point; amount: number }[];
  bandits?: { id: string; name: string; at: Point; level: number; reward?: number }[];
  regions: { name: string; at: Point; water?: boolean }[];
  places: { id: string; name: string; kind: PlaceKind; at: Point; description: string; emphasis?: boolean }[];
};

const WIDTH = 220;
const HEIGHT = 140;
// Không áp ràng buộc tỉ lệ đất/biển: bố cục ưu tiên hài hòa, cân đối (lục đất chiếm lòng khung, biển ở góc và trong vịnh).
// Lề an toàn (ô) mỗi phía: lục đất, đảo, địa danh, sự kiện và nhãn đều nằm trọn trong khung, không cắt hình ở rìa.
const SAFE_MARGIN = 6;
const SAFE = { x0: SAFE_MARGIN, x1: WIDTH - 1 - SAFE_MARGIN, y0: SAFE_MARGIN, y1: HEIGHT - 1 - SAFE_MARGIN };
const SAFE_CX = (SAFE.x0 + SAFE.x1) / 2;
const SAFE_CY = (SAFE.y0 + SAFE.y1) / 2;

/** Kiểm tra một điểm có nằm trong bất kỳ đa giác lục địa nào không (ray casting). */
function onLand(map: Pick<WorldMap, 'land'>, [x, y]: Point) {
  return map.land.some((polygon) => {
    let inside = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
      const [a, b] = polygon[i];
      const [c, d] = polygon[j];
      if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) inside = !inside;
    }
    return inside;
  });
}

// Cấu hình JSON vị trí sự kiện đầu vào cho bộ sinh bản đồ.
export const eventKinds = ['city', 'sect', 'cave', 'realm', 'monster', 'resource', 'bandit', 'storm', 'beast', 'volcano'] as const;
export type EventKind = (typeof eventKinds)[number];
// Các lớp nội dung có thể chọn để vẽ trên bản đồ; biome tách theo từng loại để chọn lẻ tuyết băng/hoang mạc/...
export const mapLayers = [
  'mountains', 'forests', 'snow', 'desert', 'plain', 'volcanic',
  'rivers', 'trails', 'volcanoes', 'storms', 'beasts', 'resources', 'bandits', 'regions', 'places',
] as const;
export type MapLayer = (typeof mapLayers)[number];
export type EventItem = {
  id?: string;
  name?: string;
  kind: EventKind;
  at: Point;
};
export type EventConfig = {
  title?: string;
  events: EventItem[];
};
export type SchemaIssue = { code: string; path: (string | number)[]; message: string };
export type SchemaResult<T> = { success: true; data: T } | { success: false; error: { issues: SchemaIssue[] } };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const invalidIssue = (path: (string | number)[]): SchemaIssue => ({
  code: 'invalid_type',
  path,
  message: `Dữ liệu thiếu hoặc không đúng định dạng ở « ${path.join('.') || 'gốc'} ».`,
});

const trimmedText = (value: unknown, min: number, max: number): string | undefined => {
  if (typeof value !== 'string') return undefined;
  const text = value.trim();
  return text.length >= min && text.length <= max ? text : undefined;
};

function safeParseEventConfig(input: unknown): SchemaResult<EventConfig> {
  if (!isRecord(input)) return { success: false, error: { issues: [invalidIssue([])] } };
  const issues: SchemaIssue[] = [];
  const config: EventConfig = { events: [] };
  if (input.title !== undefined) {
    const title = trimmedText(input.title, 1, 80);
    if (title === undefined) issues.push(invalidIssue(['title']));
    else config.title = title;
  }
  if (!Array.isArray(input.events) || input.events.length < 1 || input.events.length > 200) {
    issues.push(invalidIssue(['events']));
  } else {
    for (const [index, raw] of input.events.entries()) {
      const path: (string | number)[] = ['events', index];
      if (!isRecord(raw)) {
        issues.push(invalidIssue(path));
        continue;
      }
      const event: Partial<EventItem> = {};
      let ok = true;
      if (raw.id !== undefined) {
        const id = trimmedText(raw.id, 1, 60);
        if (id === undefined) {
          issues.push(invalidIssue([...path, 'id']));
          ok = false;
        } else event.id = id;
      }
      if (ok && raw.name !== undefined) {
        const name = trimmedText(raw.name, 1, 120);
        if (name === undefined) {
          issues.push(invalidIssue([...path, 'name']));
          ok = false;
        } else event.name = name;
      }
      if (ok) {
        if (typeof raw.kind !== 'string' || !(eventKinds as readonly string[]).includes(raw.kind)) {
          issues.push(invalidIssue([...path, 'kind']));
          ok = false;
        } else event.kind = raw.kind as EventKind;
      }
      if (ok) {
        const at = raw.at;
        const validAt =
          Array.isArray(at) &&
          at.length === 2 &&
          Number.isInteger(at[0]) &&
          Number.isInteger(at[1]) &&
          (at[0] as number) >= 0 &&
          (at[0] as number) <= WIDTH - 1 &&
          (at[1] as number) >= 0 &&
          (at[1] as number) <= HEIGHT - 1;
        if (!validAt) {
          issues.push(invalidIssue([...path, 'at']));
          ok = false;
        } else event.at = [at[0] as number, at[1] as number];
      }
      if (ok) config.events.push(event as EventItem);
    }
  }
  return issues.length ? { success: false, error: { issues } } : { success: true, data: config };
}

/** Kiểm tra và chuẩn hóa cấu hình sự kiện; ném lỗi tiếng Việt nếu dữ liệu không hợp lệ. */
export function parseEventConfig(input: unknown): EventConfig {
  const result = safeParseEventConfig(input);
  if (!result.success) throw new Error(result.error.issues[0].message);
  return result.data;
}

/** Đọc chuỗi JSON cấu hình sự kiện rồi kiểm tra, chuẩn hóa. */
export function parseEventConfigText(text: string): EventConfig {
  let value: unknown;
  try {
    value = JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch {
    throw new Error('Không đọc được JSON. Hãy kiểm tra cú pháp của tệp.');
  }
  return parseEventConfig(value);
}

export const eventConfigSchema = {
  parse: parseEventConfig,
  safeParse: safeParseEventConfig,
};

const GRID_COLS = 4;
const GRID_ROWS = 3;
const GRID_CELLS = GRID_COLS * GRID_ROWS;
const placeKinds: EventKind[] = ['city', 'sect', 'cave', 'realm', 'monster'];

const eventCell = ([x, y]: Point) =>
  Math.min(GRID_ROWS - 1, Math.floor(y / (HEIGHT / GRID_ROWS))) * GRID_COLS +
  Math.min(GRID_COLS - 1, Math.floor(x / (WIDTH / GRID_COLS)));

const cellBox = (cell: number) => {
  const col = cell % GRID_COLS;
  const row = Math.floor(cell / GRID_COLS);
  return {
    x0: Math.floor((col * WIDTH) / GRID_COLS),
    x1: Math.floor(((col + 1) * WIDTH) / GRID_COLS) - 1,
    y0: Math.floor((row * HEIGHT) / GRID_ROWS),
    y1: Math.floor(((row + 1) * HEIGHT) / GRID_ROWS) - 1,
  };
};

const cellCap = (count: number) => Math.max(2, Math.ceil((count / GRID_CELLS) * 1.75));
const minEventGap = (count: number) =>
  Math.max(10, Math.min(30, Math.sqrt((WIDTH * HEIGHT * 0.6) / Math.max(1, count)) * 0.55));

function countCells(events: EventItem[]) {
  const counts = new Array<number>(GRID_CELLS).fill(0);
  for (const event of events) counts[eventCell(event.at)]++;
  return counts;
}

function spacingOk(events: EventItem[], gap: number) {
  for (let i = 0; i < events.length; i++) {
    for (let j = i + 1; j < events.length; j++) {
      if (Math.hypot(events[i].at[0] - events[j].at[0], events[i].at[1] - events[j].at[1]) < gap) return false;
    }
  }
  return true;
}

/** Kiểm tra cấu hình sự kiện đã phân bố đều chưa: không dồn quá nhiều vào một ô lưới, không quá sát nhau, phủ đủ các góc phần tư. */
export function validateEventDistribution(config: EventConfig) {
  const events = config.events;
  const counts = countCells(events);
  const cap = cellCap(events.length);
  const gap = minEventGap(events.length);
  const crowded = counts.filter((count) => count > cap).length;
  const tooClose = !spacingOk(events, gap);
  const quadrants = new Set(events.map((event) => (event.at[0] < WIDTH / 2 ? 0 : 1) + (event.at[1] < HEIGHT / 2 ? 0 : 2))).size;
  const issues: string[] = [];
  if (crowded) issues.push(`${crowded} ô lưới chứa quá ${cap} sự kiện`);
  if (tooClose) issues.push(`có sự kiện đặt sát nhau dưới ${gap} ô`);
  if (events.length >= 4 && quadrants < 4) issues.push(`sự kiện chỉ phủ ${quadrants}/4 góc phần tư bản đồ`);
  return { ok: issues.length === 0, issues, maxPerCell: Math.max(0, ...counts), gap, cap, quadrants };
}

function nearestLand(point: Point, land: Point[][]): Point | undefined {
  const spot = clampPoint(point);
  if (onLand({ land }, spot)) return spot;
  let best: Point | undefined;
  let bestGap = Infinity;
  for (let y = SAFE.y0; y <= SAFE.y1; y += 4) {
    for (let x = SAFE.x0; x <= SAFE.x1; x += 4) {
      if (!onLand({ land }, [x, y])) continue;
      const gap = Math.hypot(x - spot[0], y - spot[1]);
      if (gap < bestGap) { bestGap = gap; best = [x, y]; }
    }
  }
  return best;
}

/** Chuẩn hóa cấu hình sự kiện: giữ nguyên nếu đã đều, ngược lại dời bớt sự kiện sang ô lưới thưa hơn và giãn khoảng cách. */
export function qualifyEventConfig(input: EventConfig): EventConfig {
  const config = eventConfigSchema.parse(input);
  const events = config.events.map((event) => ({ ...event, at: [clampX(event.at[0]), clampY(event.at[1])] as Point }));
  if (validateEventDistribution({ ...config, events }).ok) return { ...config, events };
  const cap = cellCap(events.length);
  const gap = minEventGap(events.length);
  const rnd = mulberry32(4157 + events.length * 733);
  const counts = new Array<number>(GRID_CELLS).fill(0);
  const placed: EventItem[] = [];
  const pending: EventItem[] = [];
  const farEnough = (spot: Point) =>
    placed.every((other) => Math.hypot(other.at[0] - spot[0], other.at[1] - spot[1]) >= gap);
  for (const event of events) {
    const cell = eventCell(event.at);
    if (counts[cell] < cap && farEnough(event.at)) {
      counts[cell]++;
      placed.push(event);
    } else pending.push(event);
  }
  for (const event of pending) {
    let done = false;
    const order = Array.from({ length: GRID_CELLS }, (_, index) => index).sort((a, b) => counts[a] - counts[b]);
    for (const cell of order) {
      if (counts[cell] >= cap) continue;
      const box = cellBox(cell);
      for (let tries = 0; tries < 120 && !done; tries++) {
        const spot: Point = [
          clampX(box.x0 + Math.floor(rnd() * (box.x1 - box.x0 + 1))),
          clampY(box.y0 + Math.floor(rnd() * (box.y1 - box.y0 + 1))),
        ];
        if (!farEnough(spot)) continue;
        event.at = spot;
        placed.push(event);
        counts[cell]++;
        done = true;
      }
      if (done) break;
    }
    if (!done) {
      counts[eventCell(event.at)]++;
      placed.push(event);
    }
  }
  return { ...config, events: placed };
}
const clampX = (value: number) => Math.max(SAFE.x0, Math.min(SAFE.x1, Math.round(value)));
const clampY = (value: number) => Math.max(SAFE.y0, Math.min(SAFE.y1, Math.round(value)));
const clampPoint = ([x, y]: Point): Point => [clampX(x), clampY(y)];
// Thu một điểm vào trong lòng khung thêm `insetX` ô ngang, `insetTop` ô phía trên và `insetBottom` ô phía dưới
// để ký hiệu, nhãn chữ hay hiệu ứng quanh điểm đó không bị cắt ở rìa khung.
const insetPoint = (point: Point, insetX: number, insetTop: number, insetBottom = insetTop): Point => [
  Math.max(SAFE.x0 + insetX, Math.min(SAFE.x1 - insetX, Math.round(point[0]))),
  Math.max(SAFE.y0 + insetTop, Math.min(SAFE.y1 - insetBottom, Math.round(point[1]))),
];

function mulberry32(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const syllables = [
  'Vân', 'Thanh', 'Huyền', 'Nguyệt', 'Linh', 'Bạch', 'Hắc', 'Tử', 'Kim', 'Mộc',
  'Thủy', 'Hỏa', 'Thổ', 'Phong', 'Vũ', 'Sơn', 'Hà', 'Giang', 'Hải', 'Thiên',
  'Địa', 'Nhật', 'Tinh', 'Long', 'Phượng', 'Hổ', 'Lang', 'Quỷ', 'Ma', 'Tiên',
  'Thần', 'Cổ', 'Tân', 'An', 'Bình', 'Nam', 'Bắc', 'Đông', 'Tây', 'Trường',
];

const titles = ['Cửu Châu Sơn Hà', 'Thiên Nam Địa Đồ', 'Bắc Vực Sơn Hà', 'Vân Mộng Đại Lục', 'Thương Lan Địa Đồ'];

const placeSuffixes: Record<PlaceKind, string> = { city: 'Thành', sect: 'Tông', cave: 'Động', realm: 'Bí Cảnh', monster: 'Cốc' };

const descriptions: Record<PlaceKind, string[]> = {
  city: [
    'Thành cổ bên dòng nước, nơi lữ khách dừng chân trước khi vào núi.',
    'Phố chợ nhộn nhịp dưới chân đèo, tiếng trống canh vọng khắp bến sông.',
    'Tường thành phủ rêu, cổng đông mở ra con đường mòn dẫn về miền hoang dã.',
  ],
  sect: [
    'Mái ngói ẩn trong mây trên sườn núi, tiếng chuông sớm vọng xuống thung lũng.',
    'Cổng đá khắc phù văn, đệ tử luyện kiếm quanh khoảng sân sương mờ.',
    'Tông môn lặng lẽ giữa rừng già, chỉ có gió xuyên qua rặng trúc làm tiếng đàn.',
  ],
  cave: [
    'Một khe tối dưới vách đá, nơi gió thổi qua nghe như tiếng sáo.',
    'Nước nhỏ từng giọt từ nhũ đá, làm mát lối vào hang.',
    'Hang sâu thẳm có vệt sáng xanh lóe lên rồi tắt sau màn đá.',
  ],
  realm: [
    'Sương mờ tụ quanh một cửa đá phủ rêu, hắt ánh bạc giữa ban ngày.',
    'Gió cuốn theo cánh hoa xuyên qua thung lũng tĩnh lặng.',
    'Hòn đảo với một vòng đá cổ, chỉ rõ nét khi nhìn từ trên cao.',
  ],
  monster: [
    'Dấu chân yêu lang in sâu trên bùn, tiếng hú vọng từ phía rừng tối.',
    'Sau màn sương rừng trúc, một bóng hồ ly thoáng qua.',
    'Vùng đất hoang đầy xương thú, khí lạnh bất thường ngay giữa trưa.',
  ],
};

const pick = <T>(rand: () => number, list: readonly T[]): T => list[Math.floor(rand() * list.length)];

function nameMaker(rand: () => number) {
  const used = new Set<string>();
  return (suffix: string) => {
    for (let i = 0; i < 120; i++) {
      const first = pick(rand, syllables);
      let second = pick(rand, syllables);
      for (let guard = 0; second === first && guard < 12; guard++) second = pick(rand, syllables);
      if (second === first) second = syllables[(syllables.indexOf(first) + 7) % syllables.length];
      const name = `${first} ${second} ${suffix}`;
      if (!used.has(name)) {
        used.add(name);
        return name;
      }
    }
    const name = `${pick(rand, syllables)} ${used.size} ${suffix}`;
    used.add(name);
    return name;
  };
}

function makeBlob(rand: () => number, cx: number, cy: number, rx: number, ry: number, count: number, rough: number, rotation = 0) {
  const phase = rand() * Math.PI * 2;
  const f1 = 2 + Math.floor(rand() * 2);
  const f2 = 3 + Math.floor(rand() * 3);
  const f3 = 5 + Math.floor(rand() * 4);
  const cos = Math.cos(rotation);
  const sin = Math.sin(rotation);
  const raw: [number, number][] = [];
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    const wobble =
      1 +
      rough *
        (Math.sin(angle * f1 + phase) * 0.5 +
          Math.sin(angle * f2 + phase * 1.7) * 0.32 +
          Math.sin(angle * f3 + phase * 2.3) * 0.18 +
          (rand() - 0.5) * 0.4);
    const px = Math.cos(angle) * rx * wobble;
    const py = Math.sin(angle) * ry * wobble;
    raw.push([cx + px * cos - py * sin, cy + px * sin + py * cos]);
  }
  return fitIntoFrame(raw);
}

/** Dịch (và co đều nếu cần) toàn bộ đỉnh để mọi đỉnh nằm trọn trong lề an toàn mà không cắt mất phần nào. */
function fitIntoFrame(points: [number, number][]): Point[] {
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const [x, y] of points) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const spanX = SAFE.x1 - SAFE.x0, spanY = SAFE.y1 - SAFE.y0;
  const k = Math.min(1, spanX / Math.max(maxX - minX, 0.001), spanY / Math.max(maxY - minY, 0.001));
  const midX = (minX + maxX) / 2, midY = (minY + maxY) / 2;
  return points.map(([x, y]) => [
    Math.max(SAFE.x0, Math.min(SAFE.x1, Math.round(SAFE_CX + (x - midX) * k))),
    Math.max(SAFE.y0, Math.min(SAFE.y1, Math.round(SAFE_CY + (y - midY) * k))),
  ]);
}

type ContinentParams = {
  count: number;
  phases: number[];
  harmonics: [number, number][];
  bays: { angle: number; width: number; depth: number }[];
  capes: { angle: number; width: number; depth: number }[];
  jitter: number[];
};

const angleGap = (a: number, b: number) => {
  const d = Math.abs(a - b) % (Math.PI * 2);
  return d > Math.PI ? Math.PI * 2 - d : d;
};

function continentParams(rand: () => number): ContinentParams {
  const count = 200;
  const phases = [0, 0, 0, 0, 0, 0].map(() => rand() * Math.PI * 2);
  // Biên độ vừa phải cho bờ biển hữu cơ (vịnh ăn sâu, mũi đất) mà vẫn giữ lục đất cân đối trong khung.
  const harmonics: [number, number][] = [
    [2, 0.05 + rand() * 0.05],
    [3, 0.05 + rand() * 0.05],
    [4, 0.035 + rand() * 0.035],
    [5, 0.03 + rand() * 0.03],
    [7, 0.02 + rand() * 0.02],
    [11, 0.01 + rand() * 0.015],
  ];
  const bays = Array.from({ length: 2 + Math.floor(rand() * 3) }, () => ({
    angle: rand() * Math.PI * 2,
    width: 0.16 + rand() * 0.2,
    depth: 0.1 + rand() * 0.1,
  }));
  const capes = Array.from({ length: 2 + Math.floor(rand() * 3) }, () => ({
    angle: rand() * Math.PI * 2,
    width: 0.1 + rand() * 0.12,
    depth: 0.04 + rand() * 0.06,
  }));
  const jitter = Array.from({ length: count }, () => (rand() - 0.5) * 0.015);
  return { count, phases, harmonics, bays, capes, jitter };
}

/** Dựng đường bờ lục đất: siêu elip bậc `power` + harmonic + vịnh + mũi đất, khớp trọn vào lề an toàn (không cắt đa giác). */
function continentOutline(params: ContinentParams, power: number): Point[] {
  const raw: [number, number][] = [];
  for (let i = 0; i < params.count; i++) {
    const theta = (i / params.count) * Math.PI * 2;
    let factor = 1;
    params.harmonics.forEach(([frequency, amplitude], index) => {
      factor += amplitude * Math.sin(theta * frequency + params.phases[index]);
    });
    for (const bay of params.bays) factor -= bay.depth * Math.exp(-((angleGap(theta, bay.angle) / bay.width) ** 2));
    for (const cape of params.capes) factor += cape.depth * Math.exp(-((angleGap(theta, cape.angle) / cape.width) ** 2));
    factor = Math.max(0.55, Math.min(1.35, factor + params.jitter[i]));
    const cos = Math.cos(theta), sin = Math.sin(theta);
    raw.push([
      Math.sign(cos) * Math.pow(Math.abs(cos), 2 / power) * 100 * factor,
      Math.sign(sin) * Math.pow(Math.abs(sin), 2 / power) * 66 * factor,
    ]);
  }
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const [x, y] of raw) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const kx = (SAFE.x1 - SAFE.x0) / (maxX - minX), ky = (SAFE.y1 - SAFE.y0) / (maxY - minY);
  const midX = (minX + maxX) / 2, midY = (minY + maxY) / 2;
  return raw.map(([x, y]) => [
    Math.max(SAFE.x0, Math.min(SAFE.x1, Math.round(SAFE_CX + (x - midX) * kx))),
    Math.max(SAFE.y0, Math.min(SAFE.y1, Math.round(SAFE_CY + (y - midY) * ky))),
  ]);
}

/** Dựng lục đất cân đối trong lề an toàn: dáng bầu dục hữu cơ (hệ số siêu elip thấp) để biển còn chỗ ở góc và trong vịnh. */
function buildContinent(rand: () => number, landOnly: boolean): Point[] {
  const params = continentParams(rand);
  const power = landOnly ? 6 : 2.1 + rand() * 1.1;
  return continentOutline(params, power);
}

function pickOnLand(
  rand: () => number,
  land: Point[][],
  box: { x: [number, number]; y: [number, number] },
  taken: Point[],
  minGap: number,
  tries = 600
): Point | undefined {
  for (let i = 0; i < tries; i++) {
    const x = clampX(box.x[0] + Math.floor(rand() * (box.x[1] - box.x[0] + 1)));
    const y = clampY(box.y[0] + Math.floor(rand() * (box.y[1] - box.y[0] + 1)));
    const point: Point = [x, y];
    if (!onLand({ land }, point)) continue;
    if (taken.some((other) => Math.hypot(other[0] - x, other[1] - y) < minGap)) continue;
    return point;
  }
  return undefined;
}

function pickOnWater(
  rand: () => number,
  land: Point[][],
  taken: Point[],
  minGap: number,
  box: { x: [number, number]; y: [number, number] } = { x: [SAFE.x0, SAFE.x1], y: [SAFE.y0, SAFE.y1] },
  tries = 600
): Point | undefined {
  for (let i = 0; i < tries; i++) {
    const x = clampX(box.x[0] + Math.floor(rand() * Math.max(0, box.x[1] - box.x[0] + 1)));
    const y = clampY(box.y[0] + Math.floor(rand() * Math.max(0, box.y[1] - box.y[0] + 1)));
    const point: Point = [x, y];
    if (onLand({ land }, point)) continue;
    if (taken.some((other) => Math.hypot(other[0] - x, other[1] - y) < minGap)) continue;
    return point;
  }
  return undefined;
}

function buildMap(rand: () => number, eventConfig?: EventConfig, layers?: readonly MapLayer[]): WorldMap {
  const eventItems = eventConfig?.events ?? [];
  const hasEvents = eventItems.length > 0;
  const placeEvents = eventItems.filter((event) => (placeKinds as EventKind[]).includes(event.kind));
  const resourceEvents = eventItems.filter((event) => event.kind === 'resource');
  const banditEvents = eventItems.filter((event) => event.kind === 'bandit');
  const stormEvents = eventItems.filter((event) => event.kind === 'storm');
  const beastEvents = eventItems.filter((event) => event.kind === 'beast');
  const volcanoEvents = eventItems.filter((event) => event.kind === 'volcano');
  const landOnly = rand() < 0.12;
  const wants = (layer: MapLayer) => !layers || layers.includes(layer);
  const land: Point[][] = [];
  const centerX = 110;
  const centerY = 70;
  land.push(buildContinent(rand, landOnly));
  if (!landOnly) {
    // Vài đảo lớn dạng dải và cụm đảo nhỏ rải ở phần biển còn lại, luôn nằm trọn trong lề an toàn.
    const islandCenters: Point[] = [];
    for (let i = 0; i < 160 && islandCenters.length < 3; i++) {
      const size = 5 + rand() * 6;
      const stretch = 0.6 + rand() * 1.0;
      const rx = size * stretch, ry = size / Math.sqrt(stretch);
      const cx = SAFE.x0 + rx * 1.5 + rand() * Math.max(1, SAFE.x1 - SAFE.x0 - rx * 3);
      const cy = SAFE.y0 + ry * 1.5 + rand() * Math.max(1, SAFE.y1 - SAFE.y0 - ry * 3);
      const spot: Point = [Math.round(cx), Math.round(cy)];
      if (onLand({ land }, spot)) continue;
      if (islandCenters.some((other) => Math.hypot(other[0] - spot[0], other[1] - spot[1]) < 40)) continue;
      islandCenters.push(spot);
      land.push(makeBlob(rand, cx, cy, rx, ry, 14 + Math.floor(rand() * 8), 0.24, rand() * Math.PI));
    }
    for (let i = 0; i < 160 && islandCenters.length < 7; i++) {
      const size = 2 + rand() * 2.5;
      const rx = size * (0.8 + rand() * 0.7), ry = size * (0.7 + rand() * 0.5);
      const cx = SAFE.x0 + rx * 1.5 + rand() * Math.max(1, SAFE.x1 - SAFE.x0 - rx * 3);
      const cy = SAFE.y0 + ry * 1.5 + rand() * Math.max(1, SAFE.y1 - SAFE.y0 - ry * 3);
      const spot: Point = [Math.round(cx), Math.round(cy)];
      if (onLand({ land }, spot)) continue;
      if (islandCenters.some((other) => Math.hypot(other[0] - spot[0], other[1] - spot[1]) < 18)) continue;
      islandCenters.push(spot);
      land.push(makeBlob(rand, cx, cy, rx, ry, 8 + Math.floor(rand() * 4), 0.28, rand() * Math.PI));
    }
  }

  const startCity = placeEvents.find((event) => event.kind === 'city');
  const start =
    (startCity ? nearestLand(insetPoint(startCity.at, 14, 6, 8), land) : undefined) ??
    pickOnLand(rand, land, { x: [88, 132], y: [60, 82] }, [], 0) ??
    [Math.round(centerX), Math.round(centerY)];

  const mountains: { at: Point; radius: number; density: number }[] = [];
  const mountainCenters: Point[] = [];
  for (let i = 0; i < 3; i++) {
    const spot = pickOnLand(rand, land, { x: [SAFE.x0 + 40, SAFE.x1 - 40], y: [SAFE.y0 + 8, 44] }, mountainCenters, 40);
    if (!spot) continue;
    mountainCenters.push(spot);
    mountains.push({ at: spot, radius: 13 + Math.floor(rand() * 7), density: 44 + Math.floor(rand() * 20) });
  }
  for (let i = 0; i < 12; i++) {
    const spot = pickOnLand(rand, land, { x: [SAFE.x0 + 4, SAFE.x1 - 4], y: [SAFE.y0 + 4, SAFE.y1 - 4] }, mountainCenters, 34);
    if (!spot) continue;
    mountainCenters.push(spot);
    mountains.push({ at: spot, radius: 8 + Math.floor(rand() * 8), density: 22 + Math.floor(rand() * 26) });
  }

  const forests: { at: Point; radius: number; density: number }[] = [];
  const forestCenters: Point[] = [];
  for (let i = 0; i < 12; i++) {
    const spot = pickOnLand(rand, land, { x: [SAFE.x0 + 4, SAFE.x1 - 4], y: [SAFE.y0 + 4, SAFE.y1 - 4] }, [...forestCenters, ...mountainCenters], 28);
    if (!spot) continue;
    forestCenters.push(spot);
    forests.push({ at: spot, radius: 7 + Math.floor(rand() * 7), density: 40 + Math.floor(rand() * 70) });
  }

  const biomes: { kind: 'plain' | 'desert' | 'snow' | 'volcanic'; at: Point; radius: number }[] = [];
  const snowSpot = pickOnLand(rand, land, { x: [SAFE.x0 + 40, SAFE.x1 - 40], y: [SAFE.y0 + 6, 32] }, [], 0);
  if (snowSpot) biomes.push({ kind: 'snow', at: snowSpot, radius: 26 + Math.floor(rand() * 7) });
  for (let i = 0; i < 2; i++) {
    const spot = pickOnLand(rand, land, { x: [SAFE.x0 + 16, SAFE.x1 - 16], y: [88, SAFE.y1 - 4] }, biomes.map((b) => b.at), 38);
    if (spot) biomes.push({ kind: 'desert', at: spot, radius: 15 + Math.floor(rand() * 9) });
  }
  for (let i = 0; i < 5; i++) {
    const spot = pickOnLand(rand, land, { x: [SAFE.x0 + 4, SAFE.x1 - 4], y: [36, SAFE.y1 - 4] }, biomes.map((b) => b.at), 30);
    if (spot) biomes.push({ kind: 'plain', at: spot, radius: 12 + Math.floor(rand() * 15) });
  }

  const rivers: Point[][] = [];
  for (const center of mountainCenters.slice(0, 5)) {
    const route: Point[] = [center];
    let [x, y] = center;
    let angle = rand() * Math.PI * 2;
    for (let step = 0; step < 120; step++) {
      angle += (rand() - 0.5) * 0.7;
      x += Math.cos(angle) * 2.6;
      y += Math.sin(angle) * 2.6 * 0.75;
      if (x < SAFE.x0 || y < SAFE.y0 || x > SAFE.x1 || y > SAFE.y1) break;
      const next: Point = [Math.round(x), Math.round(y)];
      const last = route[route.length - 1];
      if (next[0] === last[0] && next[1] === last[1]) continue;
      route.push(next);
      if (!onLand({ land }, next)) break;
    }
    if (route.length >= 2) rivers.push(route);
  }

  const makeName = nameMaker(rand);
  const places: { id: string; name: string; kind: PlaceKind; at: Point; description: string; emphasis?: boolean }[] = [];
  const placed: Point[] = [];
  const usedIds = new Set<string>();
  const addPlace = (kind: PlaceKind, at: Point, emphasis = false, fixedName?: string, fixedId?: string) => {
    let id = fixedId && !usedIds.has(fixedId) ? fixedId : `${kind}-${places.length + 1}`;
    while (usedIds.has(id)) id = `${kind}-${places.length + 1}-${usedIds.size}`;
    usedIds.add(id);
    places.push({
      id,
      name: fixedName ?? makeName(placeSuffixes[kind]),
      kind,
      at,
      description: pick(rand, descriptions[kind]),
      ...(emphasis ? { emphasis: true } : {}),
    });
    placed.push(at);
  };
  addPlace('city', start);
  const plan: [PlaceKind, number][] = [
    ['city', 4],
    ['sect', 5],
    ['cave', 4],
    ['realm', 3],
    ['monster', 4],
  ];
  if (hasEvents && placeEvents.length > 0) {
    for (const [index, event] of placeEvents.entries()) {
      const kind = event.kind as PlaceKind;
      const at = nearestLand(insetPoint(event.at, 14, 6, 8), land);
      if (!at || placed.some((point) => point[0] === at[0] && point[1] === at[1])) continue;
      addPlace(kind, at, kind === 'realm' && index === 0, event.name, event.id);
    }
  } else {
    for (const [kind, count] of plan) {
      for (let i = 0; i < count; i++) {
        const spot = pickOnLand(rand, land, { x: [SAFE.x0 + 14, SAFE.x1 - 14], y: [SAFE.y0 + 6, SAFE.y1 - 8] }, placed, 22);
        if (!spot) continue;
        addPlace(kind, spot, kind === 'realm' && i === 0);
      }
    }
  }

  const trails: Point[][] = [];
  const dryRoute = (route: Point[]) => {
    for (let k = 0; k < route.length - 1; k++) {
      const [x0, y0] = route[k], [x1, y1] = route[k + 1];
      const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
      for (let s = 0; s <= steps; s++) {
        const px = Math.round(x0 + ((x1 - x0) * s) / steps);
        const py = Math.round(y0 + ((y1 - y0) * s) / steps);
        if (!onLand({ land }, [px, py])) return false;
      }
    }
    return true;
  };
  const buildTrail = (a: Point, b: Point): Point[] => {
    const route: Point[] = [a];
    const bends = 2 + Math.floor(rand() * 3);
    for (let step = 1; step <= bends; step++) {
      const t = step / (bends + 1);
      route.push(
        clampPoint([
          a[0] + (b[0] - a[0]) * t + (rand() - 0.5) * 18,
          a[1] + (b[1] - a[1]) * t + (rand() - 0.5) * 14,
        ])
      );
    }
    route.push(b);
    return route;
  };
  for (let i = 0; i < 24 && trails.length < 9; i++) {
    const a = pick(rand, places);
    const b = pick(rand, places);
    if (a === b || Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1]) < 28) continue;
    let route = buildTrail(a.at, b.at);
    for (let tries = 0; tries < 4 && !dryRoute(route); tries++) route = buildTrail(a.at, b.at);
    if (dryRoute(route)) trails.push(route);
  }

  const volcanoes: { at: Point; radius: number }[] = [];
  if (hasEvents && volcanoEvents.length > 0) {
    for (const event of volcanoEvents) {
      const at = nearestLand(insetPoint(event.at, 8, 20, 8), land);
      if (!at || volcanoes.some((item) => item.at[0] === at[0] && item.at[1] === at[1])) continue;
      volcanoes.push({ at, radius: 4 + Math.floor(rand() * 3) });
    }
    if (volcanoes.length) {
      const cx = volcanoes.reduce((sum, item) => sum + item.at[0], 0) / volcanoes.length;
      const cy = volcanoes.reduce((sum, item) => sum + item.at[1], 0) / volcanoes.length;
      biomes.push({ kind: 'volcanic', at: [Math.round(cx), Math.round(cy)], radius: 15 + Math.floor(rand() * 5) });
    }
  } else {
    const snowBiome = biomes.find((b) => b.kind === 'snow');
    const cluster = snowBiome
      ? pickOnLand(rand, land, { x: [Math.max(SAFE.x0 + 2, snowBiome.at[0] - 16), Math.min(SAFE.x1 - 4, snowBiome.at[0] + 16)], y: [Math.min(SAFE.y1 - 6, snowBiome.at[1] + 14), Math.min(SAFE.y1 - 2, snowBiome.at[1] + 34)] }, [], 0)
      : undefined;
    if (cluster) {
      const count = 4 + Math.floor(rand() * 3);
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + rand() * 0.6;
        const d = 3 + rand() * 7;
        const spot = clampPoint([cluster[0] + Math.cos(angle) * d, cluster[1] + Math.sin(angle) * d * 0.7]);
        if (!onLand({ land }, spot)) continue;
        if (volcanoes.some((v) => Math.hypot(v.at[0] - spot[0], v.at[1] - spot[1]) < 5)) continue;
        volcanoes.push({ at: spot, radius: 4 + Math.floor(rand() * 3) });
      }
      if (volcanoes.length) biomes.push({ kind: 'volcanic', at: cluster, radius: 15 + Math.floor(rand() * 5) });
    }
  }

  const storms: { at: Point; radius: number }[] = [];
  if (hasEvents && stormEvents.length > 0) {
    for (const event of stormEvents) {
      const at = insetPoint(event.at, 13, 13);
      if (storms.some((item) => item.at[0] === at[0] && item.at[1] === at[1])) continue;
      storms.push({ at, radius: 6 + Math.floor(rand() * 4) });
    }
  } else {
    for (let i = 0; i < 2; i++) {
      const onLand = i === 0 && rand() > 0.4;
      const box = { x: [SAFE.x0 + 13, SAFE.x1 - 13] as [number, number], y: [SAFE.y0 + 13, SAFE.y1 - 13] as [number, number] };
      const spot = onLand
        ? pickOnLand(rand, land, box, storms.map((s) => s.at), 40)
        : pickOnWater(rand, land, storms.map((s) => s.at), 40, box);
      if (spot) storms.push({ at: spot, radius: 6 + Math.floor(rand() * 4) });
    }
  }

  const beasts: { at: Point; radius: number; kind: 'land' | 'sea' }[] = [];
  if (hasEvents && beastEvents.length > 0) {
    for (const event of beastEvents) {
      const at = insetPoint(event.at, 10, 10);
      if (beasts.some((item) => item.at[0] === at[0] && item.at[1] === at[1])) continue;
      beasts.push({ at, radius: 5 + Math.floor(rand() * 4), kind: onLand({ land }, at) ? 'land' : 'sea' });
    }
  } else {
    const box = { x: [SAFE.x0 + 10, SAFE.x1 - 10] as [number, number], y: [SAFE.y0 + 10, SAFE.y1 - 10] as [number, number] };
    for (let i = 0; i < 5; i++) {
      const spot = pickOnLand(rand, land, box, beasts.map((b) => b.at), 24);
      if (spot) beasts.push({ at: spot, radius: 5 + Math.floor(rand() * 4), kind: 'land' });
    }
    for (let i = 0; i < 4; i++) {
      const spot = pickOnWater(rand, land, beasts.map((b) => b.at), 24, box);
      if (spot) beasts.push({ at: spot, radius: 5 + Math.floor(rand() * 4), kind: 'sea' });
    }
  }

  const resources: { id: string; name: string; at: Point; amount: number }[] = [];
  if (hasEvents && resourceEvents.length > 0) {
    for (const [index, event] of resourceEvents.entries()) {
      const at = nearestLand(insetPoint(event.at, 5, 5), land);
      if (!at || resources.some((item) => item.at[0] === at[0] && item.at[1] === at[1])) continue;
      resources.push({
        id: event.id ?? `stone-${index + 1}`,
        name: event.name ?? `Mạch Linh Thạch ${pick(rand, syllables)} ${pick(rand, syllables)}`,
        at,
        amount: 10 + Math.floor(rand() * 21),
      });
    }
  } else {
    for (let i = 0; i < 8; i++) {
      const spot = pickOnLand(rand, land, { x: [SAFE.x0 + 5, SAFE.x1 - 5], y: [SAFE.y0 + 5, SAFE.y1 - 5] }, resources.map((r) => r.at), 14);
      if (!spot) continue;
      resources.push({
        id: `stone-${i + 1}`,
        name: `Mạch Linh Thạch ${pick(rand, syllables)} ${pick(rand, syllables)}`,
        at: spot,
        amount: 10 + Math.floor(rand() * 21),
      });
    }
  }

  const bandits: { id: string; name: string; at: Point; level: number }[] = [];
  if (hasEvents && banditEvents.length > 0) {
    for (const [index, event] of banditEvents.entries()) {
      const at = nearestLand(insetPoint(event.at, 5, 5), land);
      if (!at || bandits.some((item) => item.at[0] === at[0] && item.at[1] === at[1])) continue;
      bandits.push({
        id: event.id ?? `bandit-${index + 1}`,
        name: event.name ?? `Thổ Phỉ ${pick(rand, syllables)} ${pick(rand, syllables)}`,
        at,
        level: 1 + Math.floor(rand() * 9),
      });
    }
  } else {
    for (let i = 0; i < 7; i++) {
      const spot = pickOnLand(rand, land, { x: [SAFE.x0 + 5, SAFE.x1 - 5], y: [SAFE.y0 + 5, SAFE.y1 - 5] }, bandits.map((b) => b.at), 16);
      if (!spot) continue;
      bandits.push({
        id: `bandit-${i + 1}`,
        name: `Thổ Phỉ ${pick(rand, syllables)} ${pick(rand, syllables)}`,
        at: spot,
        level: 1 + Math.floor(rand() * 9),
      });
    }
  }

  const regions: { name: string; at: Point; water?: boolean }[] = [];
  const regionNames = new Set<string>();
  const makeRegionName = (suffix: string) => {
    for (let i = 0; i < 80; i++) {
      const first = pick(rand, syllables);
      let second = pick(rand, syllables);
      for (let guard = 0; second === first && guard < 12; guard++) second = pick(rand, syllables);
      if (second === first) second = syllables[(syllables.indexOf(first) + 7) % syllables.length];
      const name = `${first} ${second} ${suffix}`.toUpperCase();
      if (!regionNames.has(name)) {
        regionNames.add(name);
        return name;
      }
    }
    return `${suffix.toUpperCase()} ${regionNames.size + 1}`;
  };
  for (let i = 0; i < 4; i++) {
    const spot = pickOnLand(rand, land, { x: [SAFE.x0 + 16, SAFE.x1 - 16], y: [SAFE.y0 + 6, SAFE.y1 - 6] }, regions.map((r) => r.at), 40);
    if (spot) regions.push({ name: makeRegionName(pick(rand, ['SƠN MẠCH', 'LÂM', 'HOANG', 'GIANG', 'CỐC'])), at: spot });
  }
  for (let i = 0; i < 3; i++) {
    const spot = pickOnWater(rand, land, regions.map((r) => r.at), 40, { x: [SAFE.x0 + 12, SAFE.x1 - 12], y: [SAFE.y0 + 6, SAFE.y1 - 6] });
    if (spot) regions.push({ name: makeRegionName(pick(rand, ['HẢI', 'DƯƠNG', 'LOẠN HẢI'])), at: spot, water: true });
  }

  return {
    title: pick(rand, titles),
    width: WIDTH,
    height: HEIGHT,
    start,
    land,
    rivers: wants('rivers') ? rivers : [],
    trails: wants('trails') && wants('places') ? trails : [],
    mountains: wants('mountains') ? mountains : [],
    forests: wants('forests') ? forests : [],
    biomes: biomes.filter((biome) => wants(biome.kind)),
    volcanoes: wants('volcanoes') ? volcanoes : [],
    storms: wants('storms') ? storms : [],
    beasts: wants('beasts') ? beasts : [],
    resources: wants('resources') ? resources : [],
    bandits: wants('bandits') ? bandits : [],
    regions: wants('regions') ? regions : [],
    places: wants('places') ? places : [],
  };
}

/** Kiểm tra cấu trúc và tính hợp lệ của bản đồ do bộ sinh tạo ra (tương đương mapSchema của lõi địa đồ). */
function validateMap(map: WorldMap): string[] {
  const issues: string[] = [];
  const inBounds = ([x, y]: Point) => x >= 0 && y >= 0 && x < map.width && y < map.height;
  if (!map.title.trim() || map.title.length > 350) issues.push('Tiêu đề bản đồ không hợp lệ.');
  if (!Number.isInteger(map.width) || map.width < 20 || map.width > 500) issues.push('Chiều rộng bản đồ không hợp lệ.');
  if (!Number.isInteger(map.height) || map.height < 20 || map.height > 500) issues.push('Chiều cao bản đồ không hợp lệ.');
  if (!Array.isArray(map.land) || map.land.length < 1 || map.land.length > 100) issues.push('Số đa giác lục địa không hợp lệ.');
  if (map.land.some((polygon) => polygon.length < 3 || polygon.some((point) => !inBounds(point)))) {
    issues.push('Có đa giác lục địa thiếu đỉnh hoặc nằm ngoài bản đồ.');
  }
  for (const route of [...map.rivers, ...map.trails]) {
    if (route.length < 2 || route.some((point) => !inBounds(point))) issues.push('Có tuyến đường hoặc sông không hợp lệ.');
  }
  const features = [
    ...map.mountains,
    ...map.forests,
    ...(map.biomes ?? []),
    ...(map.volcanoes ?? []),
    ...(map.storms ?? []),
    ...(map.beasts ?? []),
    ...(map.resources ?? []),
    ...(map.bandits ?? []),
    ...map.regions,
    ...map.places,
  ];
  if ([map.start, ...features.map((item) => item.at)].some((point) => !inBounds(point))) {
    issues.push('Có tọa độ nằm ngoài giới hạn bản đồ.');
  }
  if (!onLand(map, map.start)) issues.push('Điểm xuất phát phải nằm trên đất liền.');
  if (new Set(map.places.map((place) => place.id)).size !== map.places.length) issues.push('Mỗi địa danh cần một id duy nhất.');
  if (new Set(map.places.map((place) => place.at.join(','))).size !== map.places.length) {
    issues.push('Hai địa danh không thể trùng tọa độ.');
  }
  for (const [label, list] of [
    ['mỏ linh thạch', map.resources ?? []],
    ['thổ phỉ', map.bandits ?? []],
  ] as const) {
    if (new Set(list.map((item) => item.id)).size !== list.length) issues.push(`Mỗi ${label} cần một id duy nhất.`);
    if (new Set(list.map((item) => item.at.join(','))).size !== list.length) issues.push(`Hai ${label} không thể trùng tọa độ.`);
  }
  return issues;
}

/** Bản đồ dự phòng tối giản, tự chứa, luôn hợp lệ khi mọi lần sinh đều thất bại. */
function fallbackMap(): WorldMap {
  return {
    title: 'Cửu Châu Sơn Hà',
    width: WIDTH,
    height: HEIGHT,
    start: [110, 70],
    land: [
      [
        [SAFE.x0, SAFE.y0],
        [SAFE.x1, SAFE.y0],
        [SAFE.x1, SAFE.y1],
        [SAFE.x0, SAFE.y1],
      ],
    ],
    rivers: [],
    trails: [],
    mountains: [],
    forests: [],
    biomes: [],
    volcanoes: [],
    storms: [],
    beasts: [],
    resources: [],
    bandits: [],
    regions: [],
    places: [
      {
        id: 'city-1',
        name: 'Vân An Thành',
        kind: 'city',
        at: [110, 70],
        description: 'Thành cổ bên dòng nước, nơi lữ khách dừng chân trước khi vào núi.',
      },
    ],
  };
}

export type GenerateMapOptions = {
  seed?: number;
  events?: EventConfig | EventConfig['events'];
  /** Chỉ vẽ các lớp nội dung được chọn (ví dụ ['mountains', 'forests', 'snow']); bỏ trống = vẽ tất cả các lớp. */
  layers?: readonly MapLayer[];
};

export function generateMap(seed?: number | GenerateMapOptions): WorldMap {
  const options = typeof seed === 'object' && seed !== null ? seed : { seed };
  const base = options.seed ?? Math.floor(Math.random() * 0xffffffff);
  const layers = options.layers
    ? options.layers.filter((layer): layer is MapLayer => (mapLayers as readonly string[]).includes(layer))
    : undefined;
  let eventConfig: EventConfig | undefined;
  if (options.events) {
    const raw = Array.isArray(options.events) ? { events: options.events } : options.events;
    const parsed = eventConfigSchema.safeParse(raw);
    if (!parsed.success) throw new Error('Cấu hình sự kiện thiếu hoặc không đúng định dạng.');
    eventConfig = qualifyEventConfig(parsed.data);
  }
  for (let attempt = 0; attempt < 8; attempt++) {
    const rand = mulberry32((base + attempt * 104729) >>> 0);
    const candidate = buildMap(rand, eventConfig, layers);
    if (validateMap(candidate).length === 0) return eventConfig ? withEventConfig(candidate, eventConfig) : candidate;
  }
  if (eventConfig) {
    const candidate = buildMap(mulberry32(base), eventConfig, layers);
    if (validateMap(candidate).length === 0) return withEventConfig(candidate, eventConfig);
  }
  return fallbackMap();
}

function withEventConfig(map: WorldMap, config: EventConfig): WorldMap {
  return { ...map, title: config.title ?? map.title };
}
