/**
 * locationsBuilder.ts — sinh "locations.json" cho game nhập vai tu tiên từ story.json (một file duy nhất).
 *
 * ============================== CODE FLOW ==============================
 *  locationsBuilder(storyInput, options?)
 *    1. parseStoryInput()            -> nhận object JSON hoặc chuỗi JSON (nội dung file .txt/.json)
 *    2. normalizeStory()             -> kiểm tra nghiêm ngặt: storyId, groups 1..N, events không trùng
 *                                       eventId, mọi event thuộc đúng group 1..N, mỗi group có >= 1 event,
 *                                       bossEventId tồn tại & đúng loại boss.
 *    3. buildTimelineForGroup()      -> mỗi event có khoảng năm hiển thị [startYear..endYear].
 *                                       Dùng trường năm tường minh nếu story có; nếu không, suy ra theo
 *                                       nhóm (group g chiếm yearsPerGroup năm liên tiếp) để event
 *                                       trong nhóm trải theo các cửa sổ năm trượt.
 *    4. mapStoryEventsToPoints()     -> tạo EventConfig (kèm eventId + toạ độ ứng viên) và chuyển loại
 *                                       sự kiện sang EventKind: linh thạch->resource, thổ phỉ->bandit,
 *                                       yêu thú->beast, chợ->city, boss->monster.
 *    5. generateMap({ seed, events })-> bộ sinh địa hình + đặt điểm (tương thích generate-map.ts).
 *                                       Chỉ biết seed + EventConfig, KHÔNG đọc truyện, KHÔNG vẽ canvas.
 *                                       Trả terrain (dữ liệu cho canvas) + points đã điều chỉnh.
 *    6. Kết nối lại theo eventId     -> eventPositions lấy toạ độ CUỐI từ point mang đúng eventId.
 *                                       Không suy ID từ tên/loại/toạ độ/thứ tự. Mất điểm -> thử lại
 *                                       candidate/seed khác; hết lượt -> throw (không xuất map giả).
 *    7. validateDistribution()       -> kiểm tra phân bố không gian cho TẬP EVENT ĐANG ACTIVE ở mọi
 *                                       năm và mọi khoảng [a..b] trong lịch nhóm (lưới 4x4, 4 góc phần
 *                                       tư, khoảng cách gần nhất, độ trải, trọng tâm).
 *    8. refreshMapByYear()           -> chu kỳ năm: chỉ bật/tắt (visible) trên eventPositions,
 *                                       KHÔNG gọi lại generateMap, terrain giữ nguyên tham chiếu.
 *    9. Entrypoint (chạy trực tiếp)  -> đọc file input, gọi locationsBuilder(), ghi locations.json.
 *
 *  Boss: requiresPeakCultivation = true (đỉnh cảnh giới / maxCultivation). Điểm boss luôn được đặt
 *  đúng 1 lần trên map cùng nhóm nhưng visible = false cho tới khi đạt đại viên mãn.
 * =======================================================================
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

// ---------------------------------------------------------------------------
// 1. Kiểu dữ liệu
// ---------------------------------------------------------------------------

/** Loại sự kiện chuẩn của bộ sinh bản đồ (EventConfig.kind). */
export type EventKind = 'resource' | 'bandit' | 'beast' | 'city' | 'monster';

export interface StoryEvent {
  eventId: string;
  group: number;
  kind?: string;
  text?: string;
  unlock?: { groups?: number[]; boss?: boolean; requiresPeakCultivation?: boolean; [k: string]: unknown };
  locationId?: string;
  // Trường thời gian tuỳ chọn (story khác có thể cung cấp tường minh)
  startYear?: number;
  endYear?: number;
  fromYear?: number;
  toYear?: number;
  yearRange?: [number, number];
  year?: number;
  years?: number[];
  [k: string]: unknown;
}

export interface StoryGroup {
  group: number;
  realm?: string;
  name?: string;
  maxCultivation?: number;
  bossEventId?: string;
  chapterRange?: [number, number];
  [k: string]: unknown;
}

export interface StoryData {
  storyId?: string;
  source?: { title?: string; [k: string]: unknown };
  groups: StoryGroup[];
  events: StoryEvent[];
  [k: string]: unknown;
}

/** Sự kiện đưa vào bộ sinh: luôn mang eventId + toạ độ ứng viên. */
export interface EventConfig {
  eventId: string;
  kind: EventKind;
  at: [number, number];
  window: [number, number];
  requiresPeakCultivation: boolean;
}

/** Điểm sau khi bộ sinh điều chỉnh. eventId có thể thiếu ở vài lớp (props/decor). */
export interface GeneratedPoint {
  eventId?: string;
  kind: EventKind;
  at: [number, number];
  movedFrom?: [number, number];
  layer: 'events' | 'props';
}

export interface TerrainLayer {
  cols: number;
  rows: number;
  cellSize: number;
  /** Mã ô: 0 nước, 1 cát, 2 cỏ, 3 rừng, 4 núi */
  tiles: number[][];
  palette: string[];
  rivers: Array<{ from: [number, number]; to: [number, number]; width: number }>;
  roads: Array<{ from: [number, number]; to: [number, number] }>;
}

export interface GeneratedMap {
  seed: number;
  width: number;
  height: number;
  margin: number;
  terrain: TerrainLayer;
  points: GeneratedPoint[];
  dropped: Array<{ eventId: string; reason: string; at: [number, number] }>;
}

export interface EventPosition {
  eventId: string;
  at: [number, number];
  kind: EventKind;
  window: [number, number];
  requiresPeakCultivation: boolean;
  visible: boolean;
}

export interface MapOutput {
  mapId: string;
  group: number;
  storyId: string;
  name: string;
  realm: string;
  maxCultivation: number;
  seed: number;
  width: number;
  height: number;
  margin: number;
  timeline: { startYear: number; endYear: number; yearsPerGroup: number };
  terrain: TerrainLayer;
  eventPositions: EventPosition[];
}

export interface MapBuilderOptions {
  /** Số map / số group cần xuất, mặc định 10. */
  count?: number;
  /** Số năm mỗi group chiếm trên trục thời gian (khi story không có trường năm). */
  yearsPerGroup?: number;
  width?: number;
  height?: number;
  margin?: number;
  /** Số lần thử lại candidate/seed tối đa khi bộ sinh làm mất điểm hoặc phân bố chưa đạt. */
  maxAttempts?: number;
  /** Năm dùng để tính visible ban đầu (mặc định 1). */
  initialYear?: number;
  /** Đã đạt đại viên mãn cho các nhóm chưa? Mặc định false -> boss ẩn. */
  peakCultivation?: boolean;
}

// ---------------------------------------------------------------------------
// 2. Lỗi & tiện ích
// ---------------------------------------------------------------------------

export class MapBuilderError extends Error {
  code: string;
  details: unknown;
  constructor(code: string, message: string, details?: unknown) {
    super(`[${code}] ${message}`);
    this.name = 'MapBuilderError';
    this.code = code;
    this.details = details;
  }
}

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
const isFiniteNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const frac = (v: number): number => v - Math.floor(v);
const round2 = (v: number): number => Math.round(v * 100) / 100;

/** Băm chuỗi thành số nguyên 32-bit (FNV-1a) — tất định giữa các lần chạy. */
export function hashString(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

/** RNG tất định mulberry32. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Seed ổn định theo gói truyện + nhóm: cùng input -> cùng seed -> cùng bản đồ. */
export function seedForGroup(storyId: string, group: number, attempt = 0): number {
  return hashString(`${storyId}::group::${group}::attempt::${attempt}`);
}

function slugify(text: string): string {
  const s = text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return s || 'map';
}

// ---------------------------------------------------------------------------
// 3. Chuẩn hoá & kiểm tra đầu vào
// ---------------------------------------------------------------------------

export function parseStoryInput(input: unknown): StoryData {
  let data: unknown = input;
  if (typeof input === 'string') {
    try {
      data = JSON.parse(input);
    } catch (err) {
      throw new MapBuilderError('INVALID_JSON', `Nội dung story không phải JSON hợp lệ: ${(err as Error).message}`);
    }
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new MapBuilderError('INVALID_STORY', 'Story phải là một object JSON.');
  }
  return data as StoryData;
}

export interface NormalizedStory {
  storyId: string;
  count: number;
  groups: Array<StoryGroup & { group: number; name: string; realm: string; maxCultivation: number }>;
  eventsByGroup: Map<number, StoryEvent[]>;
}

/**
 * Kiểm tra nghiêm ngặt đầu vào: đủ group 1..N, không trùng eventId, event thuộc đúng group,
 * mỗi group có ít nhất một event, boss hợp lệ.
 */
export function normalizeStory(raw: StoryData, options: MapBuilderOptions = {}): NormalizedStory {
  const count = options.count ?? 10;
  if (!Number.isInteger(count) || count < 1) {
    throw new MapBuilderError('INVALID_OPTION', `count phải là số nguyên >= 1, nhận: ${String(count)}`);
  }

  const storyIdRaw = typeof raw.storyId === 'string' && raw.storyId.trim() ? raw.storyId.trim() : '';
  if (!storyIdRaw) {
    throw new MapBuilderError('INVALID_STORY', 'Thiếu storyId (chuỗi không rỗng) để tạo seed ổn định.');
  }
  const storyId = storyIdRaw;

  if (!Array.isArray(raw.groups) || raw.groups.length === 0) {
    throw new MapBuilderError('INVALID_STORY', 'Story thiếu mảng groups.');
  }
  if (!Array.isArray(raw.events) || raw.events.length === 0) {
    throw new MapBuilderError('INVALID_STORY', 'Story thiếu mảng events.');
  }

  // Gom group theo số hiệu; phát hiện trùng / thiếu.
  const groupMap = new Map<number, StoryGroup>();
  for (const g of raw.groups) {
    if (!g || typeof g !== 'object') {
      throw new MapBuilderError('INVALID_GROUP', 'Phần tử groups không hợp lệ.');
    }
    if (!Number.isInteger(g.group) || g.group < 1) {
      throw new MapBuilderError('INVALID_GROUP', `group không hợp lệ: ${String(g.group)}`);
    }
    if (groupMap.has(g.group)) {
      throw new MapBuilderError('DUPLICATE_GROUP', `group bị lặp: ${g.group}`);
    }
    groupMap.set(g.group, g);
  }

  const groups: NormalizedStory['groups'] = [];
  for (let g = 1; g <= count; g++) {
    const found = groupMap.get(g);
    if (!found) {
      throw new MapBuilderError(
        'MISSING_GROUP',
        `Thiếu group ${g}/${count}; story chỉ có ${groupMap.size} group. Cần đủ group 1..${count}.`,
      );
    }
    groups.push({
      ...found,
      group: g,
      name: typeof found.name === 'string' && found.name.trim() ? found.name.trim() : `Nhóm ${g}`,
      realm: typeof found.realm === 'string' ? found.realm : '',
      maxCultivation: isFiniteNum(found.maxCultivation) ? found.maxCultivation : 0,
    });
  }

  // Events: không trùng eventId, đúng group, có nội dung tối thiểu.
  const seen = new Set<string>();
  const eventsByGroup = new Map<number, StoryEvent[]>();
  for (let g = 1; g <= count; g++) eventsByGroup.set(g, []);

  for (const ev of raw.events) {
    if (!ev || typeof ev !== 'object') {
      throw new MapBuilderError('INVALID_EVENT', 'Phần tử events không hợp lệ.');
    }
    if (typeof ev.eventId !== 'string' || !ev.eventId.trim()) {
      throw new MapBuilderError('INVALID_EVENT', `Event thiếu eventId: ${JSON.stringify(ev).slice(0, 120)}`);
    }
    const eventId = ev.eventId;
    if (seen.has(eventId)) {
      throw new MapBuilderError('DUPLICATE_EVENT', `eventId bị trùng: ${eventId}`);
    }
    seen.add(eventId);
    if (!Number.isInteger(ev.group) || ev.group < 1 || ev.group > count) {
      throw new MapBuilderError(
        'EVENT_GROUP_OUT_OF_RANGE',
        `Event ${eventId} có group=${String(ev.group)} nằm ngoài phạm vi 1..${count}.`,
      );
    }
    eventsByGroup.get(ev.group)!.push(ev);
  }

  for (let g = 1; g <= count; g++) {
    const list = eventsByGroup.get(g)!;
    if (list.length === 0) {
      throw new MapBuilderError('EMPTY_GROUP', `Group ${g} không có event nào; mỗi map cần ít nhất một điểm hợp lệ.`);
    }
    const grp = groups[g - 1];
    if (typeof grp.bossEventId === 'string' && grp.bossEventId) {
      const boss = list.find((e) => e.eventId === grp.bossEventId);
      if (!boss) {
        throw new MapBuilderError(
          'BOSS_NOT_IN_GROUP',
          `bossEventId "${grp.bossEventId}" của group ${g} không nằm trong danh sách event của group.`,
        );
      }
    }
  }

  return { storyId, count, groups, eventsByGroup };
}

// ---------------------------------------------------------------------------
// 4. Lịch thời gian (năm) cho từng sự kiện
// ---------------------------------------------------------------------------

export interface TimedEvent {
  event: StoryEvent;
  window: [number, number];
}

/**
 * Đọc khoảng năm tường minh của một event nếu story cung cấp; ngược lại trả null
 * để bước dựng lịch suy ra theo nhóm.
 */
function readExplicitWindow(ev: StoryEvent): [number, number] | null {
  const pick = (a: unknown, b: unknown): [number, number] | null => {
    if (isFiniteNum(a) && isFiniteNum(b) && b >= a) return [Math.floor(a), Math.floor(b)];
    return null;
  };
  if (Array.isArray(ev.yearRange)) {
    const r = pick(ev.yearRange[0], ev.yearRange[1]);
    if (r) return r;
  }
  const direct = pick(ev.startYear, ev.endYear) ?? pick(ev.fromYear, ev.toYear);
  if (direct) return direct;
  if (isFiniteNum(ev.year)) {
    const y = Math.floor(ev.year);
    return [y, y];
  }
  return null;
}

/**
 * Dựng lịch năm cho các event của một nhóm.
 *  - Nếu mọi event có khoảng năm tường minh -> dùng đúng khoảng đó.
 *  - Nếu không -> trải đều các mốc mở khoá trên trục 1..yearsPerGroup; mỗi event
 *    "dính" (sticky) tới cuối trục: window = [startYear, yearsPerGroup]. Nhờ vậy tập
 *    event đang active tại bất kỳ năm nào (và bất kỳ khoảng [a..b] nào) luôn là một
 *    tiền tố của thứ tự thời gian -> chỉ cần mọi tiền tố được rải đều.
 */
export function buildTimelineForGroup(
  events: StoryEvent[],
  yearsPerGroup: number,
): { items: TimedEvent[]; maxYear: number } {
  const explicit = events.map(readExplicitWindow);
  const allExplicit = explicit.every((w) => w !== null);
  const m = events.length;

  if (allExplicit) {
    const items = events.map((event, i) => ({ event, window: explicit[i] as [number, number] }));
    const maxYear = Math.max(...items.map((it) => it.window[1]));
    return { items, maxYear };
  }

  const span = Math.max(yearsPerGroup, m);
  const items: TimedEvent[] = events.map((event, i) => {
    const w = explicit[i];
    if (w) return { event, window: w };
    const start = m === 1 ? 1 : 1 + Math.round((i * (span - 1)) / (m - 1));
    return { event, window: [start, span] };
  });
  const maxYear = Math.max(span, ...items.map((it) => it.window[1]));
  return { items, maxYear };
}

// ---------------------------------------------------------------------------
// 5. mapStoryEventsToPoints: phân loại sự kiện + tạo toạ độ ứng viên
// ---------------------------------------------------------------------------

/** Từ khoá nhận diện loại sự kiện theo nội dung truyện. */
const KIND_KEYWORDS: Array<{ kind: EventKind; pattern: RegExp }> = [
  { kind: 'resource', pattern: /linh\s*thạch|linh\s*dược|tầm\s*bảo|khoáng\s*thạch/i },
  { kind: 'bandit', pattern: /thổ\s*phỉ|sơn\s*tặc|đạo\s*tặc|cướp/i },
  { kind: 'beast', pattern: /yêu\s*thú|linh\s*thú|hung\s*thú|ma\s*thú/i },
  { kind: 'city', pattern: /chợ|phường\s*thị|thành\s*trấn|trấn\s*nhỏ|tửu\s*lâu/i },
];

/** Loại mặc định theo kind gốc khi nội dung không chứa từ khoá đặc trưng. */
const DEFAULT_KIND_BY_STORY_KIND: Record<string, EventKind> = {
  story: 'city',
  social: 'city',
  ally: 'city',
  secret: 'city',
  ending: 'city',
  travel: 'beast',
  dungeon: 'beast',
  trial: 'bandit',
  battle: 'bandit',
  cultivation: 'resource',
  reward: 'resource',
};

export function isBossEvent(ev: StoryEvent, groupBossEventId?: string): boolean {
  return (
    ev.kind === 'boss' ||
    ev.unlock?.boss === true ||
    ev.unlock?.requiresPeakCultivation === true ||
    (typeof groupBossEventId === 'string' && ev.eventId === groupBossEventId)
  );
}

/** Chuyển loại sự kiện truyện sang EventKind của bộ sinh bản đồ. */
export function classifyEventKind(ev: StoryEvent, groupBossEventId?: string): EventKind {
  if (isBossEvent(ev, groupBossEventId)) return 'monster';
  const text = `${ev.kind ?? ''} ${ev.text ?? ''}`;
  for (const { kind, pattern } of KIND_KEYWORDS) {
    if (pattern.test(text)) return kind;
  }
  return DEFAULT_KIND_BY_STORY_KIND[String(ev.kind ?? '')] ?? 'city';
}

/** Vùng chơi được (trừ lề an toàn) mà mọi điểm tương tác phải nằm trong. */
export interface PlayArea {
  width: number;
  height: number;
  margin: number;
}

const DEFAULT_WIDTH = 1200;
const DEFAULT_HEIGHT = 800;
const DEFAULT_MARGIN = 64;

/**
 * Tạo tọa độ ứng viên rải đều cho n event theo thứ tự thời gian.
 * Dùng chiến lược "best-candidate" tất định: mỗi điểm mới được chọn trong K ứng viên
 * ngẫu nhiên (theo seed) sao cho xa các điểm đã đặt nhất -> mọi tiền tố đều rải đều,
 * không co cụm. Toạ độ ứng viên được "đóng dấu" eventId ngay tại đây.
 */
export function buildCandidatePoints(
  items: TimedEvent[],
  seed: number,
  area: PlayArea,
): Array<{ eventId: string; at: [number, number] }> {
  const rnd = mulberry32(seed ^ 0x9e3779b9);
  const { width, height, margin } = area;
  const w = width - margin * 2;
  const h = height - margin * 2;
  const placed: Array<[number, number]> = [];
  const out: Array<{ eventId: string; at: [number, number] }> = [];
  const K = 28;

  for (let i = 0; i < items.length; i++) {
    let best: [number, number] | null = null;
    let bestScore = -Infinity;
    for (let c = 0; c < K; c++) {
      const cand: [number, number] = [margin + rnd() * w, margin + rnd() * h];
      let minDist = Infinity;
      for (const p of placed) {
        const d = Math.hypot(cand[0] - p[0], cand[1] - p[1]);
        if (d < minDist) minDist = d;
      }
      // Ưu tiên xa điểm gần nhất; cộng nhẹ khoảng cách tới tâm để tránh dồn ra rìa.
      const centerBonus =
        0.08 * (1 - Math.hypot((cand[0] - width / 2) / (w / 2), (cand[1] - height / 2) / (h / 2)) / Math.SQRT2);
      const score = minDist + centerBonus * Math.sqrt((w * h) / Math.max(1, items.length));
      if (score > bestScore) {
        bestScore = score;
        best = cand;
      }
    }
    const at: [number, number] = [round2(best![0]), round2(best![1])];
    placed.push(at);
    out.push({ eventId: items[i].event.eventId, at });
  }
  return out;
}

/**
 * mapStoryEventsToPoints — hàm nội bộ chuyển event truyện thành EventConfig cho bộ sinh:
 *  - gắn eventId vào từng điểm ứng viên (liên kết ID giữ nguyên xuyên suốt),
 *  - phân loại EventKind (linh thạch→resource, thổ phỉ→bandit, yêu thú→beast, chợ→city, boss→monster),
 *  - đánh dấu boss cần đại viên mãn (requiresPeakCultivation).
 */
export function mapStoryEventsToPoints(
  items: TimedEvent[],
  seed: number,
  area: PlayArea,
  groupBossEventId?: string,
): EventConfig[] {
  const candidates = buildCandidatePoints(items, seed, area);
  const byId = new Map(candidates.map((c) => [c.eventId, c.at]));
  return items.map(({ event, window }) => {
    const at = byId.get(event.eventId);
    if (!at) {
      throw new MapBuilderError('CANDIDATE_MISSING', `Không tạo được toạ độ ứng viên cho event ${event.eventId}.`);
    }
    return {
      eventId: event.eventId,
      kind: classifyEventKind(event, groupBossEventId),
      at: [at[0], at[1]],
      window,
      requiresPeakCultivation: isBossEvent(event, groupBossEventId),
    };
  });
}

// ---------------------------------------------------------------------------
// 6. Kiểm tra phân bố không gian cho tập điểm đang active
// ---------------------------------------------------------------------------

export interface DistributionMetrics {
  n: number;
  minDistance: number;
  idealDistance: number;
  occupiedCells: number;
  maxCellCount: number;
  quadrants: [number, number, number, number];
  spanX: number;
  spanY: number;
  centroidOffsetX: number;
  centroidOffsetY: number;
}

export interface DistributionResult {
  ok: boolean;
  reasons: string[];
  metrics: DistributionMetrics;
}

/** Tính các chỉ số phân bố của một tập điểm (toạ độ theo hệ canvas). */
export function measureDistribution(points: Array<[number, number]>, area: PlayArea): DistributionMetrics {
  const { width, height, margin } = area;
  const w = width - margin * 2;
  const h = height - margin * 2;
  const n = points.length;

  let minDistance = Infinity;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const d = Math.hypot(points[i][0] - points[j][0], points[i][1] - points[j][1]);
      if (d < minDistance) minDistance = d;
    }
  }
  if (!Number.isFinite(minDistance)) minDistance = 0;

  // Lưới 4x4 trên vùng chơi được.
  const G = 4;
  const cw = w / G;
  const ch = h / G;
  const counts = new Array<number>(G * G).fill(0);
  const quadrants: [number, number, number, number] = [0, 0, 0, 0];
  let sumX = 0;
  let sumY = 0;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const [x, y] of points) {
    const cx = clamp(Math.floor((x - margin) / cw), 0, G - 1);
    const cy = clamp(Math.floor((y - margin) / ch), 0, G - 1);
    counts[cy * G + cx]++;
    quadrants[(y < margin + h / 2 ? 0 : 2) + (x < margin + w / 2 ? 0 : 1)]++;
    sumX += x;
    sumY += y;
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  }

  return {
    n,
    minDistance,
    idealDistance: n > 0 ? Math.sqrt((w * h) / n) : 0,
    occupiedCells: counts.filter((c) => c > 0).length,
    maxCellCount: n > 0 ? Math.max(...counts) : 0,
    quadrants,
    spanX: n > 1 ? (maxX - minX) / w : 0,
    spanY: n > 1 ? (maxY - minY) / h : 0,
    centroidOffsetX: n > 0 ? Math.abs(sumX / n - (margin + w / 2)) / w : 0,
    centroidOffsetY: n > 0 ? Math.abs(sumY / n - (margin + h / 2)) / h : 0,
  };
}

/**
 * Đánh giá một tập điểm đang active: không co cụm, không dồn về một khu vực.
 * Ngưỡng nới lỏng cho tập rất nhỏ (2-3 điểm) và chặt hơn khi tập lớn dần.
 */
export function evaluateDistribution(points: Array<[number, number]>, area: PlayArea): DistributionResult {
  const m = measureDistribution(points, area);
  const reasons: string[] = [];
  const n = m.n;
  if (n <= 1) return { ok: true, reasons, metrics: m };

  if (m.minDistance < 0.3 * m.idealDistance) reasons.push(`minDistance=${m.minDistance.toFixed(1)} quá gần (ideal ${m.idealDistance.toFixed(1)})`);

  const minOccupied = Math.ceil(Math.min(16, n) * 0.75);
  if (m.occupiedCells < minOccupied) reasons.push(`chỉ chiếm ${m.occupiedCells}/16 ô (cần >= ${minOccupied})`);
  if (m.maxCellCount > Math.ceil(n / 16) + 1) reasons.push(`một ô chứa ${m.maxCellCount} điểm`);

  const occupiedQuadrants = m.quadrants.filter((q) => q > 0).length;
  const needQuadrants = n === 2 ? 2 : n === 3 ? 3 : 4;
  if (occupiedQuadrants < needQuadrants) reasons.push(`chỉ chiếm ${occupiedQuadrants}/4 góc phần tư (cần >= ${needQuadrants})`);
  if (n >= 4 && Math.max(...m.quadrants) > Math.ceil(n / 4) + 1) reasons.push(`một góc phần tư chứa ${Math.max(...m.quadrants)} điểm`);

  const needSpan = n >= 4 ? 0.45 : n === 3 ? 0.4 : 0.25;
  if (m.spanX < needSpan) reasons.push(`độ trải ngang ${m.spanX.toFixed(2)} < ${needSpan}`);
  if (m.spanY < needSpan) reasons.push(`độ trải dọc ${m.spanY.toFixed(2)} < ${needSpan}`);

  if (n >= 4 && (m.centroidOffsetX > 0.2 || m.centroidOffsetY > 0.2)) {
    reasons.push(`trọng tâm lệch (${m.centroidOffsetX.toFixed(2)}, ${m.centroidOffsetY.toFixed(2)}) > 0.2`);
  }
  return { ok: reasons.length === 0, reasons, metrics: m };
}

/**
 * Sinh mọi tập event đang active cần kiểm tra:
 *  - từng năm y trong 1..maxYear (event có window chứa y),
 *  - từng khoảng [a..b] trong 1..maxYear (event có window giao với [a..b]).
 * Các tập trùng nhau được khử theo chữ ký để không kiểm tra lặp.
 */
export function collectActiveSets(
  items: TimedEvent[],
  maxYear: number,
): Array<{ label: string; eventIds: string[] }> {
  const seen = new Set<string>();
  const sets: Array<{ label: string; eventIds: string[] }> = [];
  const push = (label: string, eventIds: string[]) => {
    const sorted = [...eventIds].sort();
    const key = sorted.join('|');
    if (seen.has(key)) return;
    seen.add(key);
    sets.push({ label, eventIds: sorted });
  };

  for (let y = 1; y <= maxYear; y++) {
    const active = items.filter((it) => it.window[0] <= y && y <= it.window[1]).map((it) => it.event.eventId);
    if (active.length > 0) push(`year ${y}`, active);
  }
  for (let a = 1; a <= maxYear; a++) {
    for (let b = a; b <= maxYear; b++) {
      const active = items
        .filter((it) => it.window[0] <= b && it.window[1] >= a)
        .map((it) => it.event.eventId);
      if (active.length > 0) push(`window ${a}..${b}`, active);
    }
  }
  return sets;
}

// ---------------------------------------------------------------------------
// 7. Bộ sinh bản đồ tương thích generateMap({ seed, events })
//    (thay thế cho generate-map.ts vì repo không có sẵn file này)
// ---------------------------------------------------------------------------

export const TILE_WATER = 0;
export const TILE_SAND = 1;
export const TILE_GRASS = 2;
export const TILE_FOREST = 3;
export const TILE_MOUNTAIN = 4;
const TERRAIN_PALETTE = ['#2f6fb0', '#e3d5a3', '#7cb35a', '#3f7f45', '#8b8f96'];

/**
 * Liên kết bí mật giữa object điểm và eventId. Bộ sinh có thể trả về object mới
 * (hoặc bỏ trống trường eventId ở một số lớp); liên kết theo tham chiếu object
 * đảm bảo locationsBuilder luôn biết điểm nào thuộc event nào mà không suy diễn.
 */
const EVENT_LINKS = new WeakMap<object, string>();

/** Đọc eventId đã gắn với một điểm do bộ sinh trả về. */
export function getLinkedEventId(point: object): string | undefined {
  return EVENT_LINKS.get(point);
}

function smoothstep(t: number): number {
  return t * t * (3 - 2 * t);
}

/** Sinh nhiễu giá trị 2D tất định từ RNG. */
function makeValueNoise(rng: () => number, cols: number, rows: number, scale: number): (x: number, y: number) => number {
  const gw = Math.ceil(cols / scale) + 2;
  const gh = Math.ceil(rows / scale) + 2;
  const grid: number[][] = Array.from({ length: gh }, () => Array.from({ length: gw }, () => rng()));
  return (x: number, y: number): number => {
    const fx = x / scale;
    const fy = y / scale;
    const x0 = Math.floor(fx);
    const y0 = Math.floor(fy);
    const tx = smoothstep(fx - x0);
    const ty = smoothstep(fy - y0);
    const a = grid[y0][x0];
    const b = grid[y0][x0 + 1];
    const c = grid[y0 + 1][x0];
    const d = grid[y0 + 1][x0 + 1];
    return (a * (1 - tx) + b * tx) * (1 - ty) + (c * (1 - tx) + d * tx) * ty;
  };
}

/** Sinh dữ liệu địa hình (tiles + sông) chỉ từ seed; không đọc truyện, không vẽ canvas. */
export function generateTerrain(
  seed: number,
  width: number,
  height: number,
  margin: number,
  rng: () => number,
): TerrainLayer {
  const cols = 48;
  const cellSize = width / cols;
  const rows = Math.max(8, Math.round(height / cellSize));
  const heightNoise = makeValueNoise(rng, cols, rows, 9);
  const detailNoise = makeValueNoise(rng, cols, rows, 4);
  const moistureNoise = makeValueNoise(rng, cols, rows, 7);

  const tiles: number[][] = [];
  for (let y = 0; y < rows; y++) {
    const row: number[] = [];
    for (let x = 0; x < cols; x++) {
      const h = 0.68 * heightNoise(x, y) + 0.32 * detailNoise(x, y);
      const moist = moistureNoise(x, y);
      let tile: number;
      if (h < 0.3) tile = TILE_WATER;
      else if (h < 0.36) tile = TILE_SAND;
      else if (h > 0.74) tile = TILE_MOUNTAIN;
      else if (moist > 0.56) tile = TILE_FOREST;
      else tile = TILE_GRASS;
      row.push(tile);
    }
    tiles.push(row);
  }

  // Một dòng sông chảy từ cạnh trên xuống cạnh dưới (bước ngẫu nhiên có kiểm soát).
  const rivers: TerrainLayer['rivers'] = [];
  const startCol = 4 + Math.floor(rng() * (cols - 8));
  let cx = startCol;
  let prev: [number, number] = [cx * cellSize, 0];
  for (let y = 0; y < rows; y++) {
    const step = rng() < 0.45 ? (rng() < 0.5 ? -1 : 1) : 0;
    cx = clamp(cx + step, 2, cols - 3);
    const t = tiles[y][cx];
    if (t !== TILE_MOUNTAIN) tiles[y][cx] = TILE_WATER;
    const pt: [number, number] = [(cx + 0.5) * cellSize, (y + 0.5) * cellSize];
    rivers.push({ from: prev, to: pt, width: cellSize * 0.9 });
    prev = pt;
  }

  // Bảo đảm vùng giữa luôn có đất đi được: lấp các ô nước/mountain quá lớn ở trung tâm.
  const midX = Math.floor(cols / 2);
  const midY = Math.floor(rows / 2);
  for (let dy = -2; dy <= 2; dy++) {
    for (let dx = -2; dx <= 2; dx++) {
      const tx = midX + dx;
      const ty = midY + dy;
      if (tx >= 0 && tx < cols && ty >= 0 && ty < rows && tiles[ty][tx] !== TILE_WATER) {
        if (tiles[ty][tx] === TILE_MOUNTAIN) tiles[ty][tx] = TILE_GRASS;
      }
    }
  }

  return {
    cols,
    rows,
    cellSize,
    tiles,
    palette: TERRAIN_PALETTE,
    rivers,
    roads: [],
  };
}

function tileAt(terrain: TerrainLayer, x: number, y: number): number {
  const cx = clamp(Math.floor(x / terrain.cellSize), 0, terrain.cols - 1);
  const cy = clamp(Math.floor(y / terrain.cellSize), 0, terrain.rows - 1);
  return terrain.tiles[cy][cx];
}

function isWalkableAt(terrain: TerrainLayer, x: number, y: number): boolean {
  const t = tileAt(terrain, x, y);
  return t !== TILE_WATER && t !== TILE_MOUNTAIN;
}

function inArea(x: number, y: number, area: PlayArea): boolean {
  return x >= area.margin && x <= area.width - area.margin && y >= area.margin && y <= area.height - area.margin;
}

function clampToArea(x: number, y: number, area: PlayArea): [number, number] {
  return [clamp(x, area.margin, area.width - area.margin), clamp(y, area.margin, area.height - area.margin)];
}

/** Nếu điểm rơi vào nước/núi, dời ra ô đi được gần nhất (theo vòng xoắn ốc). */
function snapToWalkable(terrain: TerrainLayer, x: number, y: number, area: PlayArea): [number, number] {
  if (isWalkableAt(terrain, x, y)) return [x, y];
  const cs = terrain.cellSize;
  for (let ring = 1; ring <= 14; ring++) {
    for (let dy = -ring; dy <= ring; dy++) {
      for (let dx = -ring; dx <= ring; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== ring) continue;
        const nx = x + dx * cs;
        const ny = y + dy * cs;
        if (inArea(nx, ny, area) && isWalkableAt(terrain, nx, ny)) return [nx, ny];
      }
    }
  }
  return clampToArea(x, y, area);
}

interface PlacementResult {
  points: GeneratedPoint[];
  dropped: Array<{ eventId: string; reason: string; at: [number, number] }>;
}

/**
 * Đặt điểm cho các event: dời khỏi nước/núi, tránh chồng điểm, bỏ điểm trùng toạ độ.
 * Mỗi điểm được tạo ra sẽ được gắn eventId qua EVENT_LINKS ngay lúc đặt.
 */
function placeEventPoints(
  events: EventConfig[],
  terrain: TerrainLayer,
  area: PlayArea,
  rng: () => number,
  minSpacing: number,
  maxTries: number,
): PlacementResult {
  const points: GeneratedPoint[] = [];
  const dropped: PlacementResult['dropped'] = [];
  const occupied: Array<[number, number]> = [];
  const seenCandidate = new Set<string>();

  for (const ev of events) {
    const key = `${ev.at[0]},${ev.at[1]}`;
    if (seenCandidate.has(key)) {
      // Bộ sinh bỏ điểm trùng toạ độ ứng viên (không tạo 2 điểm cùng chỗ).
      dropped.push({ eventId: ev.eventId, reason: 'duplicate-candidate', at: [ev.at[0], ev.at[1]] });
      continue;
    }
    seenCandidate.add(key);

    const start = clampToArea(ev.at[0], ev.at[1], area);
    let chosen: [number, number] | null = null;
    const snapped = snapToWalkable(terrain, start[0], start[1], area);
    if (snapped.every((v, i) => Math.abs(v - start[i]) < 1e-9)) {
      // Ứng viên đã nằm trên ô đi được.
      const clear = occupied.every((p) => Math.hypot(p[0] - snapped[0], p[1] - snapped[1]) >= minSpacing);
      if (clear) chosen = snapped;
    }

    if (!chosen) {
      const baseAngle = rng() * Math.PI * 2;
      for (let t = 0; t < maxTries && !chosen; t++) {
        const radius = minSpacing * (0.8 + 0.55 * Math.floor(t / 10));
        const angle = baseAngle + t * 2.399963;
        const nx = snapped[0] + Math.cos(angle) * radius;
        const ny = snapped[1] + Math.sin(angle) * radius;
        if (!inArea(nx, ny, area) || !isWalkableAt(terrain, nx, ny)) continue;
        if (occupied.every((p) => Math.hypot(p[0] - nx, p[1] - ny) >= minSpacing)) {
          chosen = [nx, ny];
        }
      }
    }

    if (!chosen) {
      dropped.push({ eventId: ev.eventId, reason: 'no-free-spot', at: [ev.at[0], ev.at[1]] });
      continue;
    }

    const at: [number, number] = [round2(chosen[0]), round2(chosen[1])];
    const point: GeneratedPoint = {
      kind: ev.kind,
      at,
      movedFrom: [ev.at[0], ev.at[1]],
      layer: 'events',
    };
    // Liên kết ID được thiết lập ngay khi điểm được đặt — không phụ thuộc trường eventId
    // (lớp 'events' cố tình không trả eventId) và không suy ra từ tên/loại/toạ độ/thứ tự.
    EVENT_LINKS.set(point, ev.eventId);
    occupied.push(at);
    points.push(point);
  }

  return { points, dropped };
}

function buildRoads(points: GeneratedPoint[], width: number, height: number): TerrainLayer['roads'] {
  const hubs = points.filter((p) => p.kind === 'city' || p.kind === 'monster').map((p) => p.at);
  const roads: TerrainLayer['roads'] = [];
  if (hubs.length < 2) return roads;
  for (let i = 0; i < hubs.length; i++) {
    let nearest = -1;
    let best = Infinity;
    for (let j = 0; j < hubs.length; j++) {
      if (i === j) continue;
      const d = Math.hypot(hubs[i][0] - hubs[j][0], hubs[i][1] - hubs[j][1]);
      if (d < best) {
        best = d;
        nearest = j;
      }
    }
    if (nearest > i) {
      roads.push({
        from: [round2(hubs[i][0]), round2(hubs[i][1])],
        to: [round2(hubs[nearest][0]), round2(hubs[nearest][1])],
      });
    }
  }
  return roads.slice(0, Math.max(0, 6));
}

export interface GenerateMapParams {
  seed: number;
  events: EventConfig[];
  width?: number;
  height?: number;
  margin?: number;
}

/**
 * generateMap({ seed, events }) — bộ sinh bản đồ tất định:
 *  - tạo địa hình từ seed,
 *  - đặt từng event lên vùng chơi được (dời khỏi nước/núi, tránh chồng điểm, bỏ điểm trùng),
 *  - nếu lượt chặt làm mất điểm thì chạy lượt dự phòng (nới khoảng cách tối thiểu),
 *  - trả về terrain (cho canvas) + points đã điều chỉnh + danh sách điểm bị bỏ.
 * Bộ sinh KHÔNG đọc truyện và KHÔNG vẽ canvas.
 */
export function generateMap(params: GenerateMapParams): GeneratedMap {
  const { seed, events } = params;
  const width = params.width ?? DEFAULT_WIDTH;
  const height = params.height ?? DEFAULT_HEIGHT;
  const margin = params.margin ?? DEFAULT_MARGIN;
  const area: PlayArea = { width, height, margin };
  const rng = mulberry32(seed);
  const terrain = generateTerrain(seed, width, height, margin, rng);

  const strict = placeEventPoints(events, terrain, area, rng, 30, 40);
  let points = strict.points;
  let dropped = strict.dropped;

  if (dropped.length > 0) {
    // Lượt dự phòng: giữ đúng thứ tự gốc, nới khoảng cách tối thiểu và tăng số lần thử.
    const droppedIds = new Set(dropped.map((d) => d.eventId));
    const remaining = events.filter((e) => droppedIds.has(e.eventId));
    const fallback = placeEventPoints(remaining, terrain, area, rng, 12, 400);
    const recovered = new Map(fallback.points.map((p) => [getLinkedEventId(p) as string, p]));
    points = events
      .map((e) => points.find((p) => getLinkedEventId(p) === e.eventId) ?? recovered.get(e.eventId))
      .filter((p): p is GeneratedPoint => Boolean(p));
    dropped = fallback.dropped;
  }

  terrain.roads = buildRoads(points, width, height);

  return { seed, width, height, margin, terrain, points, dropped };
}

// ---------------------------------------------------------------------------
// 8. Làm mới theo chu kỳ năm: chỉ bật/tắt điểm, KHÔNG dựng lại địa hình
// ---------------------------------------------------------------------------

export interface RefreshOptions {
  /** Đã đạt đại viên mãn (đỉnh cảnh giới / maxCultivation) hay chưa. */
  peakCultivation?: boolean;
}

/**
 * Cập nhật cờ visible của từng điểm theo năm hiện tại.
 * Chỉ sửa eventPositions[i].visible; terrain và các toạ độ giữ nguyên tham chiếu,
 * không gọi lại generateMap.
 */
export function refreshMapByYear(map: MapOutput, year: number, opts: RefreshOptions = {}): MapOutput {
  const peak = opts.peakCultivation === true;
  for (const pos of map.eventPositions) {
    const inWindow = pos.window[0] <= year && year <= pos.window[1];
    // Boss chỉ hiển thị khi đạt đại viên mãn; các điểm khác hiển thị theo khoảng năm.
    pos.visible = inWindow && (!pos.requiresPeakCultivation || peak);
  }
  return map;
}

// ---------------------------------------------------------------------------
// 9. Kiểm tra kết quả cuối
// ---------------------------------------------------------------------------

export interface ValidateOptions {
  count: number;
  peakCultivation?: boolean;
}

/** Kiểm tra nghiêm ngặt mảng map đầu ra; vi phạm bất kỳ điều kiện nào -> throw. */
export function validateMaps(maps: MapOutput[], normalized: NormalizedStory, options: ValidateOptions): void {
  if (!Array.isArray(maps) || maps.length !== options.count) {
    throw new MapBuilderError('MAP_COUNT_MISMATCH', `Cần đúng ${options.count} map, nhận ${Array.isArray(maps) ? maps.length : 'không phải mảng'}.`);
  }
  const seenMapIds = new Set<string>();
  for (let i = 0; i < maps.length; i++) {
    const map = maps[i];
    const expectedGroup = i + 1;
    if (map.group !== expectedGroup) {
      throw new MapBuilderError('MAP_GROUP_ORDER', `Map thứ ${i} phải có group=${expectedGroup}, nhận ${map.group}.`);
    }
    if (typeof map.mapId !== 'string' || !map.mapId || seenMapIds.has(map.mapId)) {
      throw new MapBuilderError('MAP_ID_INVALID', `mapId không hợp lệ hoặc bị trùng: ${String(map.mapId)}`);
    }
    seenMapIds.add(map.mapId);

    const area: PlayArea = { width: map.width, height: map.height, margin: map.margin };
    const expectedEvents = normalized.eventsByGroup.get(expectedGroup) ?? [];
    const expectedIds = new Set(expectedEvents.map((e) => e.eventId));
    const bossEventId = normalized.groups[expectedGroup - 1].bossEventId;

    if (!Array.isArray(map.eventPositions) || map.eventPositions.length === 0) {
      throw new MapBuilderError('MAP_EMPTY', `Map group ${expectedGroup} không có eventPositions.`);
    }
    const gotIds = new Set<string>();
    const coordKeys = new Set<string>();
    for (const pos of map.eventPositions) {
      if (!expectedIds.has(pos.eventId)) {
        throw new MapBuilderError('EVENT_WRONG_GROUP', `Event ${pos.eventId} không thuộc group ${expectedGroup}.`);
      }
      if (gotIds.has(pos.eventId)) {
        throw new MapBuilderError('DUPLICATE_POINT', `Event ${pos.eventId} xuất hiện nhiều hơn một điểm trên map group ${expectedGroup}.`);
      }
      gotIds.add(pos.eventId);

      const [x, y] = pos.at;
      if (!isFiniteNum(x) || !isFiniteNum(y) || !inArea(x, y, area)) {
        throw new MapBuilderError(
          'POINT_OUT_OF_BOUNDS',
          `Điểm của ${pos.eventId} (${x}, ${y}) nằm ngoài vùng chơi được [${area.margin}..${area.width - area.margin}] x [${area.margin}..${area.height - area.margin}].`,
        );
      }
      const key = `${x},${y}`;
      if (coordKeys.has(key)) {
        throw new MapBuilderError('COINCIDENT_POINTS', `Hai event trùng toạ độ ${key} trên map group ${expectedGroup}.`);
      }
      coordKeys.add(key);

      const isBoss = pos.eventId === bossEventId || pos.requiresPeakCultivation;
      if (isBoss && pos.visible && options.peakCultivation !== true) {
        throw new MapBuilderError('BOSS_VISIBLE_EARLY', `Điểm boss ${pos.eventId} hiển thị khi chưa đạt đại viên mãn.`);
      }
    }
    for (const id of expectedIds) {
      if (!gotIds.has(id)) {
        throw new MapBuilderError('MISSING_POINT', `Thiếu điểm cho event bắt buộc ${id} trên map group ${expectedGroup}.`);
      }
    }
  }
}

// ---------------------------------------------------------------------------
// 10. locationsBuilder — điều phối toàn bộ quy trình
// ---------------------------------------------------------------------------

interface AttemptLog {
  attempt: number;
  seed: number;
  reasons: string[];
}

/**
 * locationsBuilder(storyInput, options?) -> MapOutput[]
 *
 * Với mỗi group 1..N:
 *   timeline  -> mapStoryEventsToPoints -> generateMap({seed, events}) -> nối lại eventId
 *   -> kiểm tra đủ điểm -> kiểm tra phân bố mọi tập active -> tạo MapOutput.
 * Nếu bộ sinh làm mất điểm hoặc phân bố chưa đạt, thử seed kế tiếp (cùng storyId+group).
 * Hết lượt thử -> throw MapBuilderError (không bao giờ xuất map hợp lệ giả).
 */
export function locationsBuilder(storyInput: unknown, options: MapBuilderOptions = {}): MapOutput[] {
  const raw = parseStoryInput(storyInput);
  const normalized = normalizeStory(raw, options);
  const { storyId, count, groups, eventsByGroup } = normalized;

  const width = options.width ?? DEFAULT_WIDTH;
  const height = options.height ?? DEFAULT_HEIGHT;
  const margin = options.margin ?? DEFAULT_MARGIN;
  const area: PlayArea = { width, height, margin };
  const yearsPerGroup = options.yearsPerGroup ?? 10;
  const maxAttempts = options.maxAttempts ?? 24;
  const initialYear = options.initialYear ?? 1;
  const peakCultivation = options.peakCultivation === true;

  if (!(margin >= 0 && margin * 2 < width && margin * 2 < height)) {
    throw new MapBuilderError('INVALID_OPTION', `Lề an toàn không hợp lệ: margin=${margin}, kích thước ${width}x${height}.`);
  }

  const maps: MapOutput[] = [];
  const usedMapIds = new Set<string>();

  for (let g = 1; g <= count; g++) {
    const grp = groups[g - 1];
    const events = eventsByGroup.get(g)!;
    const timeline = buildTimelineForGroup(events, yearsPerGroup);
    const activeSets = collectActiveSets(timeline.items, timeline.maxYear);
    const logs: AttemptLog[] = [];
    let built: MapOutput | null = null;

    for (let attempt = 0; attempt < maxAttempts && !built; attempt++) {
      const seed = seedForGroup(storyId, g, attempt);
      const reasons: string[] = [];

      // Bước 1: chuyển event -> EventConfig kèm eventId + toạ độ ứng viên + EventKind.
      const configs = mapStoryEventsToPoints(timeline.items, seed, area, grp.bossEventId);
      const configById = new Map(configs.map((c) => [c.eventId, c]));

      // Bước 2: bộ sinh địa hình + đặt điểm (có thể dời, bỏ điểm trùng, không trả eventId).
      const generated = generateMap({ seed, events: configs, width, height, margin });

      // Bước 3: nối lại theo liên kết eventId (WeakMap), KHÔNG suy diễn từ tên/loại/toạ độ/thứ tự.
      const pointById = new Map<string, GeneratedPoint>();
      for (const p of generated.points) {
        const id = getLinkedEventId(p);
        if (!id) {
          reasons.push(`điểm không có liên kết eventId (${p.layer})`);
          continue;
        }
        if (pointById.has(id)) {
          reasons.push(`event ${id} có nhiều hơn một điểm`);
          continue;
        }
        pointById.set(id, p);
      }
      const missing = configs.filter((c) => !pointById.has(c.eventId)).map((c) => c.eventId);
      if (missing.length > 0) {
        reasons.push(`mất điểm bắt buộc: ${missing.join(', ')}`);
      }

      if (reasons.length === 0) {
        // Bước 4: dựng eventPositions từ toạ độ CUỐI của bộ sinh.
        const eventPositions: EventPosition[] = timeline.items.map(({ event, window }) => {
          const cfg = configById.get(event.eventId)!;
          const pt = pointById.get(event.eventId)!;
          return {
            eventId: event.eventId,
            at: [pt.at[0], pt.at[1]],
            kind: cfg.kind,
            window,
            requiresPeakCultivation: cfg.requiresPeakCultivation,
            visible: false,
          };
        });
        const posById = new Map(eventPositions.map((p) => [p.eventId, p]));

        // Bước 5: kiểm tra phân bố trên MỌI tập active (mọi năm, mọi khoảng [a..b]).
        const failedSets: string[] = [];
        for (const set of activeSets) {
          const pts = set.eventIds.map((id) => posById.get(id)!.at);
          const res = evaluateDistribution(pts, area);
          if (!res.ok) failedSets.push(`${set.label}: ${res.reasons.join('; ')}`);
        }
        if (failedSets.length > 0) {
          reasons.push(`phân bố chưa đều (${failedSets.length} tập active): ${failedSets.slice(0, 3).join(' | ')}`);
        } else {
          // Bước 6: mapId duy nhất + làm mới theo năm ban đầu (chỉ bật/tắt điểm).
          const baseId = `map.${slugify(grp.name)}`;
          const mapId = usedMapIds.has(baseId) ? `${baseId}-g${g}` : baseId;
          usedMapIds.add(mapId);

          const map: MapOutput = {
            mapId,
            group: g,
            storyId,
            name: grp.name,
            realm: grp.realm,
            maxCultivation: grp.maxCultivation,
            seed,
            width,
            height,
            margin,
            timeline: { startYear: 1, endYear: timeline.maxYear, yearsPerGroup },
            terrain: generated.terrain,
            eventPositions,
          };
          refreshMapByYear(map, initialYear, { peakCultivation });
          built = map;
        }
      }

      if (!built) logs.push({ attempt, seed, reasons });
    }

    if (!built) {
      throw new MapBuilderError(
        'MAP_BUILD_FAILED',
        `Không dựng được map hợp lệ cho group ${g} sau ${maxAttempts} lần thử. Lý do cuối: ${logs[logs.length - 1]?.reasons.join('; ') ?? 'không rõ'}`,
        logs,
      );
    }
    maps.push(built);
  }

  validateMaps(maps, normalized, { count, peakCultivation });
  return maps;
}

// ---------------------------------------------------------------------------
// 11. Entrypoint: đọc file story (.txt/.json), gọi locationsBuilder(), ghi locations.json
// ---------------------------------------------------------------------------

export interface CliResult {
  inputPath: string;
  outputPath: string;
  maps: number;
  eventPositions: number;
}

/** Đọc file input (JSON string hoặc JSON thuần), sinh map và ghi ra outputPath. */
export function buildMapFile(inputPath: string, outputPath: string, options: MapBuilderOptions = {}): CliResult {
  let content: string;
  try {
    content = readFileSync(inputPath, 'utf8');
  } catch (err) {
    throw new MapBuilderError('INPUT_READ_FAILED', `Không đọc được file input ${inputPath}: ${(err as Error).message}`);
  }
  const maps = locationsBuilder(content, options);
  try {
    writeFileSync(outputPath, JSON.stringify(maps, null, 2), 'utf8');
  } catch (err) {
    throw new MapBuilderError('OUTPUT_WRITE_FAILED', `Không ghi được file output ${outputPath}: ${(err as Error).message}`);
  }
  return {
    inputPath,
    outputPath,
    maps: maps.length,
    eventPositions: maps.reduce((sum, m) => sum + m.eventPositions.length, 0),
  };
}

function runCli(): void {
  const inputPath = resolve(process.argv[2] ?? '/workspace/attachments/paste-text.txt');
  const outputPath = resolve(process.argv[3] ?? '/workspace/locations.json');
  const countArg = process.argv[4];
  const options: MapBuilderOptions = countArg ? { count: Number(countArg) } : {};
  const result = buildMapFile(inputPath, outputPath, options);
  // eslint-disable-next-line no-console
  console.log(
    JSON.stringify({
      status: 'ok',
      input: result.inputPath,
      output: result.outputPath,
      maps: result.maps,
      eventPositions: result.eventPositions,
    }),
  );
}

// Chỉ chạy khi file được gọi trực tiếp (node locationsBuilder.ts ...), không chạy khi bị import.
const invokedPath = process.argv[1] ? pathToFileURL(resolve(process.argv[1])).href : '';
if (invokedPath && import.meta.url === invokedPath) {
  runCli();
}
