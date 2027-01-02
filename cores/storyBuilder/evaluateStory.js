/**
 * evaluateStory.js — BUILD-TIME Story Option Expander, Multi-Reward Builder & Fine-Tuner
 * -------------------------------------------------------------------------------------
 * Chức năng:
 *   1. Đọc `story.generated.json` (do `createStory.js` tạo).
 *   2. Mở rộng đa dạng lựa chọn (`expandEventChoices`) cho từng sự kiện
 *      (thêm lựa chọn mạo hiểm, ngộ đạo/tu luyện, thu thập/giao dịch, chiến thuật boss,
 *      hoặc lựa chọn an toàn để tránh trùng lặp lối chơi).
 *   3. Tham khảo thuật toán từ `cores/scripts/evaluateEventScores.js` để xây dựng hệ thống
 *      đa phần thưởng cho cả cấp sự kiện (`onSuccess`) lẫn từng lựa chọn (`choices[].rewards`):
 *        - `exp` (tu vi / kinh nghiệm)
 *        - `spiritStones` (linh thạch)
 *        - `stats` (chỉ số nhân vật: maxHp, atkMin, atkMax, armor, maxChakra, spirit, critPct, ...)
 *        - `equipments` (trang bị thật đối chiếu từ `cores/EQUIPMENTS.md` theo cấp & phẩm chất)
 *        - `karma` / `demonicAffinity` / `otherRewards`
 *      Một sự kiện / lựa chọn có thể trao ĐỒNG THỜI nhiều loại phần thưởng (vd: exp + linh thạch + trang bị).
 *   4. Chạy vòng lặp fine-tune xác định (bounded calibration loop) để dựng `expCurve` (Lv 1..100)
 *      và cân chỉnh phần thưởng từng map/lựa chọn sao cho người chơi KHÔNG lên cấp quá nhanh
 *      (nhảy vọt nhiều cấp đầu game) cũng KHÔNG quá chậm (kẹt cấp ở cuối game).
 *
 * Nguyên tắc bắt buộc:
 *   - CHỈ dùng trong quá trình build / CLI Node hoặc kiểm thử offline.
 *   - Thuần xác định (không Math.random): dùng hash FNV-1a theo eventId + salt.
 *   - Giữ nguyên 100% ID và trường bản đồ (`groups`, `events[].eventId`, `locations`,
 *     `characters`, `rewards`, `secretRealms`, `inheritances`) để `drawMapCanvasForGroup`
 *     có thể render trực tiếp `story.evaluated.json`.
 *
 * Cách chạy CLI:
 *   npm run evaluate:story
 *   # hoặc:
 *   node cores/storyBuilder/evaluateStory.js [--input path] [--output path] [--max-level 100]
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DEFAULT_INPUT = path.join(__dirname, 'story.generated.json');
const DEFAULT_OUTPUT = path.join(__dirname, 'story.evaluated.json');
const DEFAULT_EQUIPMENTS_MD = path.resolve(__dirname, '../EQUIPMENTS.md');

/* ============================================================================
 * 1. HẰNG SỐ CALIBRATION (Kế thừa & mở rộng từ evaluateEventScores.js)
 * ========================================================================== */

const DEFAULT_MAX_LEVEL = 100;
const BASE_EXP = 50;
const FIRST_EVENT_EXP_SHARE = 0.95; // Sự kiện đầu cho ~1 cấp (~45-55 EXP)
const MAX_GROWTH_RATE = 1.12;

const TARGET_SHARE = 0.89; // Đường cân bằng đạt Lv 100 cuối Map 9 (~67/75 sự kiện)
const MIN_SHARE = 0.83;
const MAX_SHARE = 0.95;

const MAX_ITERATIONS = 40;
const BISECTION_STEPS = 60;
const SECONDARY_SOFTEN = 0.55;
const MAX_LEVEL_JUMP_PER_EVENT = 3;

const KIND_DIFFICULTY = {
  story: 1,
  social: 1,
  ally: 1,
  travel: 2,
  reward: 2,
  secret: 2,
  cultivation: 2,
  battle: 3,
  trial: 3,
  dungeon: 4,
  boss: 5,
  ending: 2,
};

const DIFFICULTY_MULTIPLIER = [0, 0.82, 1.0, 1.18, 1.35, 1.55];

const FALLBACK_GROUP_UNIT = 100;
const FALLBACK_GROUP_GROWTH = 1.6;
const STONE_BASE = 25; // Khớp 10_BALANCE_CURVES: stoneUnit(g) ~ 25 + 18g + 2.5g^2

const DARK_KINDS = new Set(['battle', 'dungeon', 'boss', 'trial']);
const DARK_KEYWORDS = ['ma ', 'ma tộc', 'ma giới', 'ma tu', 'cổ ma', 'quỷ', 'huyết', 'tà ', 'trụy', 'âm ', 'độc', 'yêu thú', 'cấm địa'];

// Hệ thống chỉ số ẩn Nhân Quả (karma: 0..100, mốc trung lập 50)
export const KARMA_MIN = 0;
export const KARMA_MAX = 100;
export const KARMA_NEUTRAL = 50;
export const KARMA_DMG_PER_POINT = 0.003; // +0.3% sát thương mỗi điểm dưới 50 (tối đa +15% ở karma = 0)
export const KARMA_PENALTY_SCALE_PER_PT = 0.08; // extraLoss = round(|50 - karma| * 0.08) khi karma < 50

export function computeKarmaDamageMult(karma = KARMA_NEUTRAL) {
  const k = clamp(Number.isFinite(Number(karma)) ? Number(karma) : KARMA_NEUTRAL, KARMA_MIN, KARMA_MAX);
  const gap = k < KARMA_NEUTRAL ? Math.abs(KARMA_NEUTRAL - k) : 0;
  return Number((1 + gap * KARMA_DMG_PER_POINT).toFixed(4));
}

export function computeKarmaPenalty(currentKarma = KARMA_NEUTRAL, baseLoss = 0) {
  const base = Math.max(0, Math.round(Number(baseLoss) || 0));
  const k = clamp(Number.isFinite(Number(currentKarma)) ? Number(currentKarma) : KARMA_NEUTRAL, KARMA_MIN, KARMA_MAX);
  if (base <= 0) return { baseLoss: 0, extraLoss: 0, totalLoss: 0, nextKarma: k };
  const extraLoss = k < KARMA_NEUTRAL ? Math.round(Math.abs(KARMA_NEUTRAL - k) * KARMA_PENALTY_SCALE_PER_PT) : 0;
  const totalLoss = base + extraLoss;
  return {
    baseLoss: base,
    extraLoss,
    totalLoss,
    nextKarma: clamp(k - totalLoss, KARMA_MIN, KARMA_MAX),
  };
}

// Fallback catalog tối thiểu phòng khi chạy ngoài Node không đọc được cores/EQUIPMENTS.md
const FALLBACK_EQUIPMENTS = [
  { itemId: 'wp_sharp_01', name: 'Thái Đao Quỷ Ảnh', slot: 'weapon', level: 1 },
  { itemId: 'ar_helm_01', name: 'Đồng Tử Thảo Mão', slot: 'helm', level: 3 },
  { itemId: 'ac_ring_01', name: 'Đồng Giới Sơ Tâm', slot: 'ring', level: 5 },
  { itemId: 'wp_sharp_02', name: 'Lợi Bút Phá Phong', slot: 'weapon', level: 6 },
  { itemId: 'ac_neck_01', name: 'Thảo Mộc Hộ Thân Phù', slot: 'necklace', level: 8 },
  { itemId: 'wp_sharp_03', name: 'Cốt Thích Huyết Đao', slot: 'weapon', level: 11 },
  { itemId: 'ar_helm_02', name: 'Thiết Oa Đấu Lạp', slot: 'helm', level: 13 },
  { itemId: 'ac_ring_02', name: 'Thanh Ngọc Giới', slot: 'ring', level: 15 },
  { itemId: 'wp_sharp_05', name: 'Phong Trảm Đao', slot: 'weapon', level: 21 },
  { itemId: 'ar_helm_03', name: 'Khinh Bì Liệp Mão', slot: 'helm', level: 23 },
  { itemId: 'ac_ring_03', name: 'Linh Thạch Chỉ Hoàn', slot: 'ring', level: 25 },
  { itemId: 'wp_sharp_07', name: 'Tật Quang Lợi Kiếm', slot: 'weapon', level: 31 },
  { itemId: 'ar_helm_04', name: 'Ẩn Ảnh Diện Giáp', slot: 'helm', level: 33 },
  { itemId: 'ac_ring_04', name: 'Huyết Thiết Chiến Giới', slot: 'ring', level: 35 },
  { itemId: 'wp_sharp_09', name: 'Lạc Nhật Xuyên Dương', slot: 'weapon', level: 41 },
  { itemId: 'ar_helm_05', name: 'Hỏa Vân Chiến Khôi', slot: 'helm', level: 43 },
  { itemId: 'ac_ring_05', name: 'Vân Ấn Linh Giới', slot: 'ring', level: 45 },
  { itemId: 'wp_sharp_11', name: 'Bích Ảnh Hàn Kiếm', slot: 'weapon', level: 51 },
  { itemId: 'ar_helm_06', name: 'Linh Báo Dực Khôi', slot: 'helm', level: 53 },
  { itemId: 'ac_ring_06', name: 'Tinh Thần Đạo Giới', slot: 'ring', level: 55 },
  { itemId: 'wp_sharp_13', name: 'Phá Vân Bảo Đao', slot: 'weapon', level: 61 },
  { itemId: 'ar_helm_07', name: 'U Hàn Chiến Khôi', slot: 'helm', level: 63 },
  { itemId: 'ac_ring_07', name: 'Hỗn Nguyên Thần Giới', slot: 'ring', level: 65 },
  { itemId: 'wp_sharp_15', name: 'Long Ngư Cốt Kiếm', slot: 'weapon', level: 71 },
  { itemId: 'wp_sharp_16', name: 'Kim Bối Thần Đao', slot: 'weapon', level: 76 },
];

const STAT_POOL = [
  { key: 'maxHp', base: 10, growthPerGroup: 5, isPct: false },
  { key: 'atkMin', base: 2, growthPerGroup: 1.0, isPct: false },
  { key: 'atkMax', base: 2, growthPerGroup: 1.2, isPct: false },
  { key: 'armor', base: 2, growthPerGroup: 1.2, isPct: false },
  { key: 'maxChakra', base: 12, growthPerGroup: 5, isPct: false },
  { key: 'spirit', base: 1, growthPerGroup: 0.15, isPct: false },
  { key: 'regenPerAction', base: 1, growthPerGroup: 0.2, isPct: false },
  { key: 'critPct', base: 1, growthPerGroup: 0, isPct: true },
  { key: 'dodgePct', base: 1, growthPerGroup: 0, isPct: true },
  { key: 'blockPct', base: 1, growthPerGroup: 0, isPct: true },
];

/* ============================================================================
 * 2. TIỆN ÍCH THUẦN XÁC ĐỊNH
 * ========================================================================== */

function fnv1a(str) {
  let h = 0x811c9dc5;
  const s = String(str);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

function unitHash(seed, salt) {
  return fnv1a(`${seed}|${salt}`) / 4294967296;
}

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

function clamp(x, lo, hi) {
  return Math.max(lo, Math.min(hi, x));
}

function nonNegInt(x) {
  const n = Math.round(Number(x));
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function scaleReward(value, factor) {
  if (!(value > 0)) return 0;
  return Math.max(1, Math.round(value * factor));
}

function cloneJson(obj) {
  return JSON.parse(JSON.stringify(obj));
}

/* ============================================================================
 * 3. ĐỌC INPUT & DANH MỤC TRANG BỊ
 * ========================================================================== */

export function readStoryInput(storyInput) {
  let story = storyInput;
  if (typeof story === 'string') {
    try {
      story = JSON.parse(story);
    } catch (err) {
      throw new Error(`[evaluateStory] Đầu vào không phải JSON hợp lệ: ${err.message}`);
    }
  }
  if (!isPlainObject(story) || !Array.isArray(story.groups) || !Array.isArray(story.events)) {
    throw new Error('[evaluateStory] Đầu vào phải là object có đầy đủ mảng "groups" và "events".');
  }
  if (story.events.length === 0) {
    throw new Error('[evaluateStory] Danh sách events rỗng — không có sự kiện để đánh giá.');
  }
  const seen = new Set();
  for (let i = 0; i < story.events.length; i++) {
    const ev = story.events[i];
    if (!isPlainObject(ev) || typeof ev.eventId !== 'string' || !ev.eventId.trim()) {
      throw new Error(`[evaluateStory] events[${i}] thiếu eventId hợp lệ.`);
    }
    if (seen.has(ev.eventId)) {
      throw new Error(`[evaluateStory] Trùng eventId: "${ev.eventId}".`);
    }
    seen.add(ev.eventId);
    if (typeof ev.group !== 'number' || !Number.isFinite(ev.group)) {
      throw new Error(`[evaluateStory] "${ev.eventId}" thiếu trường group hợp lệ.`);
    }
  }
  return story;
}

export function parseEquipmentCatalogFromMarkdown(mdText) {
  if (!mdText || typeof mdText !== 'string') return FALLBACK_EQUIPMENTS.slice();
  const stripTicks = (s) => String(s || '').trim().replace(/^`+|`+$/g, '').trim();
  const parseNum = (s) => {
    const cleaned = stripTicks(s).replace(/[^\d.-]/g, '');
    const n = Number(cleaned);
    return Number.isFinite(n) && cleaned !== '' ? n : null;
  };
  const items = [];
  for (const line of mdText.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed.startsWith('|')) continue;
    const cols = trimmed
      .split('|')
      .map((c) => c.trim())
      .filter((_, idx, arr) => idx > 0 && idx < arr.length - 1);
    if (cols.length < 7) continue;
    const id = stripTicks(cols[1]);
    const viName = stripTicks(cols[3]) || stripTicks(cols[2]);
    const level = parseNum(cols[4]);
    if (!id || level === null) continue;
    let slot = null;
    if (id.startsWith('wp_')) slot = 'weapon';
    else if (id.startsWith('ar_helm_')) slot = 'helm';
    else if (id.startsWith('ac_ring_')) slot = 'ring';
    else if (id.startsWith('ac_neck_')) slot = 'necklace';
    if (!slot) continue;
    if (viName.includes('Chưa rõ tên')) continue;
    items.push({ itemId: id, name: viName, slot, level });
  }
  return items.length > 0 ? items : FALLBACK_EQUIPMENTS.slice();
}

export async function loadEquipmentCatalog(mdPath = DEFAULT_EQUIPMENTS_MD) {
  try {
    const raw = await fs.readFile(mdPath, 'utf8');
    return parseEquipmentCatalogFromMarkdown(raw);
  } catch {
    return FALLBACK_EQUIPMENTS.slice();
  }
}

function qualityForGroup(group, isMajor = false) {
  if (group <= 1) return isMajor ? 'linh' : 'pham';
  if (group <= 2) return isMajor ? 'huyen' : 'linh';
  if (group <= 4) return isMajor ? 'dia' : 'huyen';
  if (group <= 6) return isMajor ? 'thien' : 'dia';
  if (group <= 8) return isMajor ? 'than' : 'thien';
  return 'than';
}

function pickEquipmentForEvent(ev, choiceTag, equipmentCatalog) {
  const g = Math.max(1, Math.min(10, Number(ev.group) || 1));
  const minLv = Math.max(1, (g - 1) * 7 + 1);
  const maxLv = Math.min(76, g * 8 + 4);
  const candidates = equipmentCatalog.filter((it) => it.level >= minLv && it.level <= maxLv);
  const pool = candidates.length > 0 ? candidates : equipmentCatalog;
  const idx = Math.floor(unitHash(ev.eventId, `equip:${choiceTag}`) * pool.length) % pool.length;
  const picked = pool[idx];
  const isMajor =
    ev.kind === 'boss' ||
    Boolean(ev.secretRealmId) ||
    Boolean(ev.inheritanceId) ||
    choiceTag === 'risky';
  return {
    itemId: picked.itemId,
    name: picked.name,
    slot: picked.slot,
    quality: qualityForGroup(g, isMajor),
    level: picked.level,
  };
}

/* ============================================================================
 * 4. MỞ RỘNG LỰA CHỌN SỰ KIỆN (DIVERSIFY OPTIONS)
 * ========================================================================== */

function classifyExistingChoiceTag(ev, ch) {
  const txt = `${ch.text || ''} ${ch.outcome || ''}`.toLowerCase();
  if (ev.kind === 'boss' || /(quyết chiến|toàn lực|tử chiến|chặn đánh)/.test(txt)) return 'combat';
  if (ch.contactEffect === 'avoid' || /(tránh|giấu|lặng lẽ|rời|ẩn|đường vòng|giữ sức)/.test(txt)) return 'safe';
  if (ch.contactEffect === 'rival' || /(tranh|cướp|xông|liều|đoạt|phá cấm)/.test(txt)) return 'risky';
  if (/(tu luyện|ngộ|tâm đắc|bế quan|công pháp|điều tức)/.test(txt)) return 'cultivate';
  if (/(tìm|thu thập|mua|trao đổi|kho|bảo vật|đan)/.test(txt)) return 'loot';
  return 'balanced';
}

function isBossEvent(ev) {
  return String(ev?.kind || '').toLowerCase() === 'boss' || Boolean(ev?.boss);
}

function isInheritanceEvent(ev) {
  return Boolean(ev?.inheritanceId);
}

function isCombatGatedEvent(ev) {
  return isBossEvent(ev) || isInheritanceEvent(ev);
}

function isNeutralChoice(ch) {
  return ch?.noRewardNoPenalty === true || ch?.outcomeType === 'neutral' || ch?.tag === 'neutral';
}

function normalizeExistingChoices(ev) {
  const rawChoices = Array.isArray(ev.choices) ? ev.choices : [];
  const bossFlag = isBossEvent(ev);
  const inhFlag = isInheritanceEvent(ev);

  return rawChoices.map((ch, idx) => {
    const requestedNeutral = !bossFlag && isNeutralChoice(ch);
    const enforceCombat = bossFlag || (inhFlag && !requestedNeutral);
    const tag = requestedNeutral
      ? 'neutral'
      : enforceCombat
        ? ch.tag === 'risky' || ch.tag === 'tactical'
          ? ch.tag
          : 'combat'
        : ch.tag || classifyExistingChoiceTag(ev, ch);
    const isRisky = tag === 'risky' && ev.kind !== 'ending' && !requestedNeutral;
    const chance = requestedNeutral
      ? 1
      : typeof ch.chance === 'number'
        ? clamp(ch.chance, 0.35, 1)
        : isRisky
          ? Number((0.72 + unitHash(ev.eventId, `origChance:${idx}`) * 0.12).toFixed(2))
          : 1;
    const outcomeType = requestedNeutral
      ? 'neutral'
      : enforceCombat
        ? 'combat'
        : ch.outcomeType || (isRisky ? 'risky' : 'reward');

    return {
      choiceId:
        typeof ch.choiceId === 'string' && ch.choiceId.trim()
          ? ch.choiceId.trim()
          : `${ev.eventId}.choice-${idx + 1}`,
      text: String(ch.text || '').trim(),
      contactEffect: ch.contactEffect || 'none',
      tag,
      outcomeType,
      ...(requestedNeutral ? { noRewardNoPenalty: true } : {}),
      ...(enforceCombat ? { requiresCombat: true, rewardOnWinOnly: true } : {}),
      chance,
      outcome: String(ch.outcome || '').trim(),
      ...(chance < 1
        ? {
            failOutcome:
              ch.failOutcome ||
              (enforceCombat
                ? 'Ngươi không thể vượt qua khảo nghiệm trước trận, buộc phải rút lui tay không.'
                : 'Cục diện biến đổi bất ngờ khiến ngươi tổn hao chân khí, phải lùi bước điều tức rồi mới thoát thân.'),
          }
        : {}),
      isAddedOption: Boolean(ch.isAddedOption),
    };
  });
}

function buildAddedOptionTemplates(ev, ctx) {
  const locName = ctx.locationsById[ev.locationId]?.name || ctx.groupInfo?.name || 'vùng đất này';
  const realmName = ctx.groupInfo?.realm || 'cảnh giới hiện tại';
  const charNames = (ev.characterIds || [])
    .map((cid) => ctx.charactersById[cid]?.name)
    .filter((n) => n && n !== ctx.canonName);
  const npcHint = charNames[0] || 'tu sĩ quanh vùng';
  const canonName = ctx.canonName || 'Hàn Lập';
  const kind = String(ev.kind || 'story').toLowerCase();
  const h = unitHash(ev.eventId, 'tpl');

  if (kind === 'boss') {
    const bossName = ev.boss?.name || 'Thủ lĩnh khu vực';
    return [
      {
        choiceId: `${ev.eventId}.opt-bo-tran`,
        tag: 'tactical',
        outcomeType: 'combat',
        requiresCombat: true,
        rewardOnWinOnly: true,
        contactEffect: ev.protagonistPresence === 'direct_encounter' ? 'befriend' : 'none',
        chance: 1,
        text: `Bày trận khóa linh mạch trước khi quyết chiến ${bossName}`,
        outcome: `Ngươi mượn địa thế ${locName} cắt bớt hậu chiêu của ${bossName}, rồi trực tiếp giao chiến toàn lực để đoạt chiến lợi phẩm.`,
        isAddedOption: true,
      },
      {
        choiceId: `${ev.eventId}.opt-lieu-chet`,
        tag: 'risky',
        outcomeType: 'combat',
        requiresCombat: true,
        rewardOnWinOnly: true,
        contactEffect: 'rival',
        chance: 0.72,
        text: `Thi triển bí thuật thiêu đốt chân nguyên, trực diện áp chế ${bossName}`,
        outcome: `Đòn phủ đầu kinh người đánh văng hộ thuẫn của ${bossName}; sau trận quyết chiến thắng lợi, ngươi thu trọn chiến lợi phẩm quý nhất.`,
        failOutcome: `Khí huyết phản phệ khi cưỡng ép bí thuật, ngươi vẫn buộc phải quyết chiến chính diện và không thu thêm lợi lộc nào nếu thất bại.`,
        isAddedOption: true,
      },
    ];
  }

  if (isInheritanceEvent(ev)) {
    return [
      {
        choiceId: `${ev.eventId}.opt-khieu-chien-thu-ho`,
        tag: 'combat',
        outcomeType: 'combat',
        requiresCombat: true,
        rewardOnWinOnly: true,
        contactEffect: 'none',
        chance: 1,
        text: `Phá cấm chế và khiêu chiến thủ hộ truyền thừa tại ${locName}`,
        outcome: `Ngươi vượt qua khảo nghiệm chiến đấu của thủ hộ truyền thừa và chính thức nhận được cơ duyên lưu lại nơi đây.`,
        isAddedOption: true,
      },
      {
        choiceId: `${ev.eventId}.opt-rut-lui-truyen-thua`,
        tag: 'neutral',
        outcomeType: 'neutral',
        noRewardNoPenalty: true,
        contactEffect: 'avoid',
        chance: 1,
        text: `Nhìn thấu sát cơ trong truyền thừa, chủ động dừng bước rời đi`,
        outcome: `Ngươi không mạo hiểm khiêu chiến thủ hộ nên không nhận được truyền thừa, nhưng cũng bảo toàn nguyên vẹn khí huyết rời khỏi ${locName}.`,
        isAddedOption: true,
      },
    ];
  }

  if (kind === 'ending') {
    return [
      {
        choiceId: `${ev.eventId}.opt-luu-dao-an`,
        tag: 'cultivate',
        contactEffect: 'befriend',
        chance: 1,
        text: `Khắc lại ngọc giản truyền thừa tặng cho hậu bối cùng thời đại`,
        outcome: `Đạo ấn của ngươi lưu lại nơi ${locName}, tâm cảnh viên mãn và khí vận tăng vọt trước ngưỡng cửa cuối.`,
        isAddedOption: true,
      },
      {
        choiceId: `${ev.eventId}.opt-an-cu-ngo-dao`,
        tag: 'safe',
        contactEffect: 'avoid',
        chance: 1,
        text: `Thu liễm phong mang, mượn kỳ cảnh thiên địa củng cố căn cơ`,
        outcome: `Ngươi không tranh hư danh, lặng lẽ hấp thu dư vận đại đạo để bước đi bước cuối cùng thật vững chắc.`,
        isAddedOption: true,
      },
    ];
  }

  const templates = {
    cultivate: {
      choiceId: `${ev.eventId}.opt-tinh-toa`,
      tag: 'cultivate',
      contactEffect: 'none',
      chance: 1,
      text: `Tĩnh tọa ba ngày tại ${locName}, điều hòa linh khí cảm ngộ ${realmName}`,
      outcome: `Tâm thần hợp nhất cùng thiên địa linh khí, kinh mạch thông suốt hơn trước và ngươi ngộ ra thêm vài phần ảo diệu của cảnh giới ${realmName}.`,
      isAddedOption: true,
    },
    scavenge: {
      choiceId: `${ev.eventId}.opt-tim-tan-bao`,
      tag: 'loot',
      contactEffect: h > 0.5 ? 'none' : 'avoid',
      chance: 1,
      text: `Rà soát khu vực lân cận ${locName} tìm kiếm linh thạch và tàn bảo thất lạc`,
      outcome: `Trong khe đá và dấu tích giao thủ cũ quanh ${locName}, ngươi nhặt được túi trữ vật còn sót lại cùng trang bị hữu dụng.`,
      isAddedOption: true,
    },
    risky: {
      choiceId: `${ev.eventId}.opt-mao-hiem`,
      tag: 'risky',
      contactEffect: ev.protagonistPresence === 'independent' ? 'none' : 'rival',
      chance: Number((0.64 + h * 0.14).toFixed(2)),
      text:
        kind === 'battle' || kind === 'trial' || kind === 'dungeon'
          ? `Xông thẳng vào tâm điểm cấm chế trước ${npcHint} để tranh đoạt cơ duyên tối thượng`
          : `Đánh cược chân nguyên xông sâu vào vùng dị biến tại ${locName}`,
      outcome: `Ngươi vượt qua lớp phòng hộ hiểm ác ngay trước mắt mọi người, thu về tinh hoa tu vi dồi dào và chiến lợi phẩm hiếm có.`,
      failOutcome: `Cấm chế phản kích khiến ngươi bị thương ngoài da, may mắn vẫn rút lui kịp với chút linh thạch nhặt dọc đường.`,
      isAddedOption: true,
    },
    social_trade: {
      choiceId: `${ev.eventId}.opt-giao-dich`,
      tag: 'loot',
      contactEffect: ev.protagonistPresence === 'direct_encounter' ? 'meet' : 'none',
      chance: 1,
      text: `Đem tin tức hành trình đổi lấy linh thạch và pháp khí hộ thân với ${npcHint}`,
      outcome: `Cuộc trao đổi kín đáo đôi bên cùng có lợi; ngươi vừa nắm thêm manh mối về ${canonName}, vừa bổ sung hành trang.`,
      isAddedOption: true,
    },
    safe: {
      choiceId: `${ev.eventId}.opt-giu-khoang-cach`,
      tag: 'safe',
      contactEffect: 'avoid',
      chance: 1,
      text: `Thu liễm khí tức đi đường vòng qua ${locName}, tránh mọi tranh chấp vô ích`,
      outcome: `Ngươi an toàn rút khỏi vòng xoáy thị phi, nhân lúc yên tĩnh củng cố lại căn cơ tu luyện của bản thân.`,
      isAddedOption: true,
    },
    neutral: {
      choiceId: `${ev.eventId}.opt-dung-ngoai`,
      tag: 'neutral',
      outcomeType: 'neutral',
      noRewardNoPenalty: true,
      contactEffect: 'avoid',
      chance: 1,
      text: `Đứng ngoài quan sát rồi lặng lẽ rời đi, không can dự thị phi tại ${locName}`,
      outcome: `Ngươi lặng lẽ rời khỏi ${locName}, không thu hoạch thêm cơ duyên nào nhưng cũng chẳng chuốc lấy bất kỳ tổn hao hay nhân quả gì.`,
      isAddedOption: true,
    },
  };

  const candidates = [];
  if (kind === 'battle' || kind === 'dungeon' || kind === 'trial' || kind === 'secret') {
    candidates.push(templates.risky, templates.scavenge, templates.neutral);
  } else if (kind === 'cultivation' || kind === 'reward') {
    candidates.push(templates.cultivate, templates.risky, templates.scavenge, templates.neutral);
  } else if (kind === 'social' || kind === 'ally') {
    candidates.push(templates.social_trade, templates.neutral, templates.cultivate);
  } else {
    candidates.push(templates.cultivate, templates.scavenge, templates.neutral, templates.risky);
  }
  return candidates;
}

/**
 * Mở rộng thêm 1-2 lựa chọn mới cho mỗi sự kiện để tăng tính đa dạng và đảm bảo
 * sự kiện thường luôn có lựa chọn an toàn lẫn nhánh mạo hiểm/thu hoạch riêng.
 */
export function expandEventChoices(ev, groupInfo, ctx) {
  const existing = normalizeExistingChoices(ev);
  const existingTags = new Set(existing.map((c) => c.tag));
  const existingTexts = new Set(existing.map((c) => c.text.toLowerCase()));
  const targetCount =
    ev.kind === 'boss'
      ? Math.max(existing.length, 3)
      : ev.kind === 'ending'
        ? Math.max(existing.length, 3)
        : existing.length <= 2
          ? unitHash(ev.eventId, 'choiceCount') < 0.42
            ? 4
            : 3
          : Math.min(4, existing.length + 1);

  const templates = buildAddedOptionTemplates(ev, { ...ctx, groupInfo });
  const expanded = existing.slice();

  // Ưu tiên thêm nhánh còn thiếu (risky / loot / cultivate / safe)
  for (const tpl of templates) {
    if (expanded.length >= targetCount) break;
    if (existingTags.has(tpl.tag) && tpl.tag !== 'loot') continue;
    if (existingTexts.has(tpl.text.toLowerCase())) continue;
    expanded.push(tpl);
    existingTags.add(tpl.tag);
    existingTexts.add(tpl.text.toLowerCase());
  }

  // Bảo đảm sự kiện truyền thừa luôn có 1 lựa chọn rút lui trung tính (0 thưởng, 0 phạt)
  if (isInheritanceEvent(ev) && !expanded.some((c) => isNeutralChoice(c))) {
    const neutralTpl = templates.find((t) => isNeutralChoice(t));
    if (neutralTpl) expanded.push(neutralTpl);
  }

  // Bảo đảm một tỉ lệ rõ rệt sự kiện thường có lựa chọn trung tính (không thưởng, không phạt)
  const addNeutralEvent =
    !isBossEvent(ev) &&
    !isInheritanceEvent(ev) &&
    ev.kind !== 'ending' &&
    !expanded.some((c) => isNeutralChoice(c)) &&
    unitHash(ev.eventId, 'hasNeutralOpt') < 0.45;
  if (addNeutralEvent) {
    const neutralTpl = templates.find((t) => isNeutralChoice(t));
    if (neutralTpl && !existingTexts.has(neutralTpl.text.toLowerCase())) {
      expanded.push(neutralTpl);
    }
  }

  // Bảo đảm không sự kiện thường nào thiếu lựa chọn an toàn (chance === 1)
  if (!isBossEvent(ev) && !expanded.some((c) => c.chance >= 1)) {
    const safeTpl = templates.find((t) => t.chance >= 1);
    if (safeTpl) expanded.push(safeTpl);
  }

  return expanded;
}

/* ============================================================================
 * 5. XÂY DỰNG ĐA PHẦN THƯỞNG (EXP + LINH THẠCH + STATS + TRANG BỊ + KARMA)
 * ========================================================================== */

function computeDifficulty(ev) {
  const kind = String(ev.kind || 'story').toLowerCase();
  let score = KIND_DIFFICULTY[kind] !== undefined ? KIND_DIFFICULTY[kind] : 2;
  if (isPlainObject(ev.unlock) && ev.unlock.requiresPeakCultivation === true) score += 1;
  if (ev.secretRealmId) score += 1;
  if (ev.inheritanceId) score += 1;
  if (ev.boss) score += 2;
  return clamp(score, 1, 5);
}

function resolveGroupUnit(group, groupIndex) {
  const info = groupIndex[group];
  if (info && info.maxCultivation > 0) return info.maxCultivation;
  return Math.round(FALLBACK_GROUP_UNIT * Math.pow(FALLBACK_GROUP_GROWTH, Math.max(0, group - 1)));
}

function stoneUnit(group) {
  return Math.round(STONE_BASE + group * 18 + group * group * 2.5);
}

function buildChoiceStats(ev, ch, group, difficulty) {
  const tag = ch.tag || 'balanced';
  const kind = String(ev.kind || '').toLowerCase();
  const stats = {};

  // Xác định liệu lựa chọn có thưởng stats (khoảng 75% các nhánh trừ tránh né thuần túy)
  const statChanceRoll = unitHash(ev.eventId, `hasStat:${ch.choiceId}`);
  const alwaysStat =
    tag === 'cultivate' ||
    tag === 'tactical' ||
    tag === 'risky' ||
    kind === 'boss' ||
    Boolean(ev.inheritanceId) ||
    Boolean(ev.secretRealmId);

  if (!alwaysStat && tag === 'safe' && statChanceRoll > 0.45) {
    return stats;
  }
  if (!alwaysStat && statChanceRoll > 0.85) {
    return stats;
  }

  const count = tag === 'cultivate' || kind === 'boss' || ev.inheritanceId ? 2 : 1;
  const gScale = 1 + (group - 1) * 0.25;
  const tagMult =
    tag === 'risky' ? 1.35 : tag === 'cultivate' ? 1.25 : tag === 'tactical' ? 1.2 : tag === 'safe' ? 0.7 : 1.0;

  for (let k = 0; k < count; k++) {
    const idx = Math.floor(unitHash(ev.eventId, `statPick:${ch.choiceId}:${k}`) * STAT_POOL.length) % STAT_POOL.length;
    const picked = STAT_POOL[(idx + k) % STAT_POOL.length];
    if (picked.isPct) {
      stats[picked.key] = 1;
      continue;
    }
    const rawVal = (picked.base + (group - 1) * picked.growthPerGroup * 0.35) * (0.75 + 0.15 * difficulty) * tagMult;
    const val = Math.max(1, Math.round(rawVal * (picked.key === 'spirit' ? 0.5 : 1)));
    stats[picked.key] = (stats[picked.key] || 0) + val;
  }

  // Truyền thừa có thể cộng +1 Tư chất (tôn trọng trần 10 của game) ở lựa chọn tu luyện/mạo hiểm
  if (ev.inheritanceId && (tag === 'cultivate' || tag === 'risky')) {
    stats.aptitude = 1;
  }

  return stats;
}

function shouldDropEquipment(ev, ch) {
  const kind = String(ev.kind || '').toLowerCase();
  const tag = ch.tag || 'balanced';
  if (kind === 'boss') return true;
  if (ev.secretRealmId && (tag === 'risky' || tag === 'loot' || tag === 'balanced')) return true;
  if (tag === 'loot') return unitHash(ev.eventId, `eqLoot:${ch.choiceId}`) < 0.78;
  if (tag === 'risky') return unitHash(ev.eventId, `eqRisk:${ch.choiceId}`) < 0.65;
  if (kind === 'battle' || kind === 'dungeon' || kind === 'reward') {
    return unitHash(ev.eventId, `eqBat:${ch.choiceId}`) < 0.45;
  }
  return unitHash(ev.eventId, `eqDef:${ch.choiceId}`) < 0.18;
}

function computeRawChoiceRewards(ev, ch, ctx) {
  if (isNeutralChoice(ch)) {
    return {
      exp: 0,
      spiritStones: 0,
      stats: {},
      equipments: [],
      karma: 0,
      demonicAffinity: 0,
      otherRewards: [],
      penalties: null,
      failPenalties: null,
    };
  }

  const group = ev.group;
  const unit = resolveGroupUnit(group, ctx.groupIndex);
  const difficulty = computeDifficulty(ev);
  const diffMult = DIFFICULTY_MULTIPLIER[difficulty];
  const tag = ch.tag || 'balanced';
  const kind = String(ev.kind || '').toLowerCase();

  // EXP cơ sở theo loại lựa chọn & vai trò sự kiện (biên độ vừa phải tránh nhảy >3 cấp/sự kiện)
  const baseEventExpShare =
    kind === 'boss'
      ? 0.24
      : ev.secretRealmId || ev.inheritanceId
        ? 0.22
        : kind === 'cultivation' || kind === 'battle' || kind === 'dungeon'
          ? 0.19
          : 0.17;

  const choiceExpMult =
    tag === 'risky'
      ? 1.28
      : tag === 'cultivate'
        ? 1.18
        : tag === 'tactical'
          ? 1.12
          : tag === 'loot'
            ? 0.82
            : tag === 'safe'
              ? 0.84
              : 1.0;

  const expDiffMult = 0.88 + difficulty * 0.07; // 0.95 .. 1.23
  const rawExp = Math.max(8, Math.round(unit * baseEventExpShare * expDiffMult * choiceExpMult));

  // Linh thạch theo stoneUnit(group)
  const stoneBase = stoneUnit(group);
  const stoneTagMult =
    tag === 'loot'
      ? 1.65
      : tag === 'risky'
        ? 1.35
        : tag === 'tactical'
          ? 1.15
          : tag === 'cultivate'
            ? 0.45
            : tag === 'safe'
              ? 0.55
              : 0.95;
  const stoneKindMult = kind === 'boss' ? 2.1 : kind === 'dungeon' || ev.secretRealmId ? 1.45 : 1.0;
  const rawSpiritStones = Math.max(
    4,
    Math.round(stoneBase * stoneTagMult * stoneKindMult * (0.85 + 0.12 * difficulty))
  );

  // Stats
  const rawStats = buildChoiceStats(ev, ch, group, difficulty);

  // Trang bị (nhiều lựa chọn trả cả exp + linh thạch + stats + trang bị)
  const equipments = shouldDropEquipment(ev, ch)
    ? [pickEquipmentForEvent(ev, `${tag}:${ch.choiceId}`, ctx.equipmentCatalog)]
    : [];

  // Nhân quả (karma, thang 0..100, khởi đầu 50) & Ma tính (demonicAffinity)
  let karma = 0;
  if (ch.contactEffect === 'befriend' || kind === 'ally' || kind === 'social') {
    karma = tag === 'safe' ? 2 : tag === 'cultivate' ? 5 : 4;
  } else if (kind === 'ending' && tag !== 'risky') {
    karma = 6;
  } else if (ch.contactEffect === 'rival' && tag === 'risky') {
    karma = -4;
  }

  let demonicAffinity = 0;
  const isDark =
    DARK_KINDS.has(kind) ||
    DARK_KEYWORDS.some((kw) => String(ev.text || '').toLowerCase().includes(kw));
  if (isDark && (tag === 'risky' || ch.contactEffect === 'rival') && unitHash(ev.eventId, `dem:${ch.choiceId}`) < 0.6) {
    demonicAffinity = Math.max(1, Math.round(diffMult));
    karma = Math.min(karma, -Math.max(3, Math.round(diffMult * 3)));
  }

  // Other rewards catalog IDs
  const otherRewards = Array.isArray(ev.rewardIds) ? ev.rewardIds.slice() : [];
  if (equipments.length > 0 && !otherRewards.includes('reward.phap-bao')) {
    otherRewards.push('reward.phap-bao');
  }

  const karmaLossRule = {
    belowThreshold: KARMA_NEUTRAL,
    scalePerPoint: KARMA_PENALTY_SCALE_PER_PT,
  };

  // Phạt trực tiếp (tradeoff) cho một số lựa chọn mạo hiểm/tà đạo/cưỡng ép bí thuật kể cả khi thành công
  let penalties = null;
  const directPenaltyRoll = unitHash(ev.eventId, `directPen:${ch.choiceId}`);
  const hasDirectPenalty =
    (tag === 'risky' && (isDark || ch.contactEffect === 'rival') && directPenaltyRoll < 0.55) ||
    (kind === 'boss' && tag === 'risky');
  if (hasDirectPenalty) {
    const baseHpLoss = kind === 'boss' ? 12 : isDark ? 9 : 7;
    const baseKarmaLoss = isDark ? 5 : 3;
    penalties = {
      hpLossPct: baseHpLoss,
      hpFloor: 1,
      karmaLoss: baseKarmaLoss,
      karmaLossRule,
    };
    // Đảm bảo karma delta ròng trên lựa chọn mang phạt trực tiếp không dương
    karma = Math.min(karma, -baseKarmaLoss);
  }

  // Fail penalties cho lựa chọn mạo hiểm (chance < 1)
  // Với boss / truyền thừa: thua hoặc thất bại TUYỆT ĐỐI không có thưởng an ủi (exp = 0, spiritStones = 0)
  const combatGated = isCombatGatedEvent(ev);
  const failPenalties =
    ch.chance < 1
      ? {
          hpLossPct: tag === 'risky' ? (isDark ? 15 : 12) : 8,
          hpFloor: 1,
          karmaLoss: tag === 'risky' ? (isDark ? 5 : 3) : 2,
          karmaLossRule,
          exp: combatGated ? 0 : Math.max(3, Math.round(rawExp * 0.25)),
          spiritStones: combatGated ? 0 : Math.max(2, Math.round(rawSpiritStones * 0.2)),
        }
      : null;

  return {
    exp: rawExp,
    spiritStones: rawSpiritStones,
    stats: rawStats,
    equipments,
    karma,
    demonicAffinity,
    otherRewards,
    penalties,
    failPenalties,
  };
}

/* ============================================================================
 * 6. ĐƯỜNG CONG EXP & VÒNG LẶP FINE-TUNE CÂN BẰNG (THAM KHẢO evaluateEventScores.js)
 * ========================================================================== */

function buildCosts(N, baseExp, growth) {
  const costs = new Array(N);
  let weight = 1;
  for (let L = 1; L < N; L++) {
    costs[L] = Math.max(1, Math.round(baseExp * weight));
    weight *= growth;
  }
  return costs;
}

function totalForGrowth(N, baseExp, growth) {
  let total = 0;
  let weight = 1;
  for (let L = 1; L < N; L++) {
    total += Math.max(1, Math.round(baseExp * weight));
    weight *= growth;
  }
  return total;
}

function fitGrowth(N, baseExp, maxGrowth, budget) {
  const minTotal = totalForGrowth(N, baseExp, 1);
  const maxTotal = totalForGrowth(N, baseExp, maxGrowth);
  if (budget <= minTotal) return { growth: 1, total: minTotal, clamped: 'low' };
  if (budget >= maxTotal) return { growth: maxGrowth, total: maxTotal, clamped: 'high' };
  let lo = 1;
  let hi = maxGrowth;
  for (let i = 0; i < BISECTION_STEPS; i++) {
    const mid = (lo + hi) / 2;
    if (totalForGrowth(N, baseExp, mid) < budget) lo = mid;
    else hi = mid;
  }
  const growth = (lo + hi) / 2;
  return { growth, total: totalForGrowth(N, baseExp, growth), clamped: null };
}

function buildLevels(N, costs, totalGroups = 10) {
  const levels = [];
  let cumulative = 0;
  for (let L = 1; L <= N; L++) {
    const realmGroup = Math.min(totalGroups, Math.max(1, Math.ceil(L / (N / totalGroups))));
    levels.push({
      level: L,
      expToNext: L < N ? costs[L] : 0,
      totalExp: cumulative,
      realmGroup,
    });
    if (L < N) cumulative += costs[L];
  }
  return levels;
}

function pickChoiceByStrategy(ev, strategy) {
  const choices = ev.choices || [];
  if (choices.length === 0) return null;
  if (strategy === 'safe') {
    const safes = choices.filter((c) => (c.chance ?? 1) >= 1);
    const pool = safes.length > 0 ? safes : choices;
    return pool.find((c) => c.tag === 'safe') || pool[0];
  }
  if (strategy === 'risky') {
    return (
      choices.find((c) => c.tag === 'risky') ||
      choices.slice().sort((a, b) => (b._rawRewards?.exp || 0) - (a._rawRewards?.exp || 0))[0]
    );
  }
  // balanced: luân phiên tất định giữa safe / balanced / cultivate / loot / thỉnh thoảng risky
  const idx = Math.floor(unitHash(ev.eventId, 'simBalanced') * choices.length) % choices.length;
  return choices[idx];
}

function expectedExpForStrategy(ev, strategy, globalScale, groupScales) {
  const ch = pickChoiceByStrategy(ev, strategy);
  if (!ch) return 0;
  const gScale = groupScales[ev.group] ?? 1;
  const successExp = scaleReward(ch._rawRewards.exp, globalScale * gScale);
  const chance = ch.chance ?? 1;
  if (chance >= 1 || !ch._rawRewards.failPenalties) return successExp;
  const failExp = scaleReward(ch._rawRewards.failPenalties.exp, globalScale * gScale);
  return Math.round(chance * successExp + (1 - chance) * failExp);
}

function simulateProgression(orderedEvents, levels, N, expPicker) {
  const totalExpToLevel = new Array(N + 1);
  for (let L = 1; L <= N; L++) totalExpToLevel[L] = levels[L - 1].totalExp;

  let level = 1;
  let cumulative = 0;
  let reachedAt = -1;
  let maxJump = 0;
  let prevLevel = 1;
  const byGroup = {};

  const groupMaxJump = {};
  for (let i = 0; i < orderedEvents.length; i++) {
    const ev = orderedEvents[i];
    const gained = expPicker(ev, i);
    cumulative += gained;
    const lvBefore = level;
    while (level < N && cumulative >= totalExpToLevel[level + 1]) level++;
    const jump = level - lvBefore;
    if (jump > maxJump) maxJump = jump;
    groupMaxJump[ev.group] = Math.max(groupMaxJump[ev.group] || 0, jump);
    if (level === N && reachedAt === -1) reachedAt = i + 1;
    byGroup[ev.group] = {
      group: ev.group,
      endLevel: level,
      cumulativeExp: cumulative,
      maxJumpInGroup: groupMaxJump[ev.group],
    };
  }

  return {
    finalLevel: level,
    reachedAt,
    reachedShare: reachedAt === -1 ? Infinity : Number((reachedAt / orderedEvents.length).toFixed(3)),
    maxJump,
    byGroup: Object.values(byGroup).sort((a, b) => a.group - b.group),
  };
}

function runStoryCalibration(evaluatedEvents, groups, maxLevel, cfg, warnings) {
  // Sắp xếp thứ tự chuẩn: group tăng dần, giữ thứ tự xuất hiện gốc
  const orderedEvents = evaluatedEvents
    .map((ev, idx) => ({ ev, idx }))
    .sort((a, b) => (a.ev.group !== b.ev.group ? a.ev.group - b.ev.group : a.idx - b.idx))
    .map((x) => x.ev);

  const M = orderedEvents.length;
  const totalGroups = groups.length || 10;

  // Khởi tạo groupScales = 1 cho mọi group
  const groupScales = {};
  for (const g of groups) groupScales[g.group] = 1;

  // Điểm EXP gốc trung bình trên mỗi event (dùng cho calibration đường cong chuẩn)
  const rawBalanced = orderedEvents.map((ev) => {
    const ch = pickChoiceByStrategy(ev, 'balanced');
    return ch ? ch._rawRewards.exp : 0;
  });

  // Neo đầu game: sự kiện có thưởng nhóm 1 ≈ cfg.firstEventExpShare * baseExp
  const firstGroup = orderedEvents[0].group;
  const firstGroupExps = orderedEvents
    .map((ev, i) => (ev.group === firstGroup ? rawBalanced[i] : 0))
    .filter((v) => v > 0);
  const avgFirstGroup =
    firstGroupExps.length > 0
      ? firstGroupExps.reduce((a, b) => a + b, 0) / firstGroupExps.length
      : cfg.baseExp;
  let globalScale = (cfg.firstEventExpShare * cfg.baseExp) / Math.max(1, avgFirstGroup);

  let kTarget = clamp(Math.round(cfg.targetShare * M), 1, M);
  let growth = 1;
  let costs = buildCosts(maxLevel, cfg.baseExp, 1);
  let levels = buildLevels(maxLevel, costs, totalGroups);
  let clamped = null;
  let simBalanced = null;
  let converged = false;
  let iterations = 0;

  // Mốc cấp mục tiêu cuối mỗi group (đạt Lv 100 ở group 9 để vừa khớp TARGET_SHARE ~82%)
  const targetEndLevelForGroup = (g) => {
    const reachGroup = Math.max(2, totalGroups - 1);
    return clamp(Math.round((g / reachGroup) * maxLevel), 1, maxLevel);
  };

  for (let iter = 1; iter <= cfg.maxIterations; iter++) {
    iterations = iter;

    // Tính ngân sách EXP tại mốc kTarget theo groupScales hiện hành
    let budget = 0;
    for (let i = 0; i < kTarget; i++) {
      const ev = orderedEvents[i];
      budget += rawBalanced[i] * globalScale * (groupScales[ev.group] ?? 1);
    }

    const fit = fitGrowth(maxLevel, cfg.baseExp, cfg.maxGrowthRate, budget);
    growth = fit.growth;
    clamped = fit.clamped;

    if (clamped) {
      let rawPrefix = 0;
      for (let i = 0; i < kTarget; i++) {
        rawPrefix += rawBalanced[i] * (groupScales[orderedEvents[i].group] ?? 1);
      }
      if (rawPrefix > 0) globalScale = fit.total / rawPrefix;
    }

    costs = buildCosts(maxLevel, cfg.baseExp, growth);
    levels = buildLevels(maxLevel, costs, totalGroups);

    simBalanced = simulateProgression(orderedEvents, levels, maxLevel, (ev) =>
      expectedExpForStrategy(ev, 'balanced', globalScale, groupScales)
    );

    // 1. Điều chỉnh kTarget nếu đạt maxLevel quá sớm hoặc quá muộn
    let adjusted = false;
    if (simBalanced.reachedShare < cfg.minShare && kTarget < M) {
      kTarget = Math.min(M, kTarget + 1);
      adjusted = true;
    } else if (simBalanced.reachedShare > cfg.maxShare && kTarget > 1) {
      kTarget = Math.max(1, kTarget - 1);
      adjusted = true;
    }

    // 2. Cân chỉnh tỉ lệ từng group theo ngân sách EXP giữa các mốc cấp mục tiêu,
    //    đồng thời giữ nguyên tỉ lệ nhóm 1 và bảo toàn tổng ngân sách kTarget để growth không bị sụp.
    let prevCum = 0;
    const desiredPrefixBefore = budget;
    for (const gp of simBalanced.byGroup) {
      const actualGroupExp = Math.max(1, gp.cumulativeExp - prevCum);
      prevCum = gp.cumulativeExp;
      if (gp.group === 1 || gp.group >= totalGroups) continue;

      const prevTargetLv = targetEndLevelForGroup(gp.group - 1);
      const currTargetLv = targetEndLevelForGroup(gp.group);
      const targetGroupExp = Math.max(
        1,
        levels[currTargetLv - 1].totalExp - levels[prevTargetLv - 1].totalExp
      );

      const relErr = Math.abs(gp.endLevel - currTargetLv);
      if (relErr > 2 || gp.maxJumpInGroup > MAX_LEVEL_JUMP_PER_EVENT) {
        const ratio = clamp(targetGroupExp / actualGroupExp, 0.82, 1.22);
        const damped = 1 + (ratio - 1) * 0.45;
        const jumpDamp = gp.maxJumpInGroup > MAX_LEVEL_JUMP_PER_EVENT ? 0.92 : 1;
        const nextScale = Number(
          clamp(groupScales[gp.group] * damped * jumpDamp, 0.45, 1.65).toFixed(4)
        );
        if (Math.abs(nextScale - groupScales[gp.group]) >= 0.005) {
          groupScales[gp.group] = nextScale;
          adjusted = true;
        }
      }
    }
    groupScales[totalGroups] = groupScales[totalGroups - 1] ?? 1;

    // Bảo toàn ngân sách trung bình ở kTarget để growthRate ổn định
    let newBudget = 0;
    for (let i = 0; i < kTarget; i++) {
      newBudget += rawBalanced[i] * globalScale * (groupScales[orderedEvents[i].group] ?? 1);
    }
    if (adjusted && newBudget > 0 && desiredPrefixBefore > 0) {
      const renorm = clamp(desiredPrefixBefore / newBudget, 0.94, 1.06);
      for (let g = 2; g <= totalGroups; g++) {
        if (groupScales[g] !== undefined) {
          groupScales[g] = Number(clamp(groupScales[g] * renorm, 0.45, 1.65).toFixed(4));
        }
      }
    }

    const shareOk = simBalanced.reachedShare >= cfg.minShare && simBalanced.reachedShare <= cfg.maxShare;
    const jumpOk = simBalanced.maxJump <= MAX_LEVEL_JUMP_PER_EVENT;
    if (!adjusted && shareOk && jumpOk) {
      converged = true;
      break;
    }
    if (!adjusted) {
      converged = shareOk && jumpOk;
      break;
    }
  }

  if (!converged) {
    warnings.push(
      `[evaluateStory] Calibration dừng sau ${iterations} vòng (reachedShare=${simBalanced?.reachedShare}).`
    );
  }

  // Mô phỏng đủ 3 chiến lược sau khi chốt scale
  const simSafe = simulateProgression(orderedEvents, levels, maxLevel, (ev) =>
    expectedExpForStrategy(ev, 'safe', globalScale, groupScales)
  );
  const simRisky = simulateProgression(orderedEvents, levels, maxLevel, (ev) =>
    expectedExpForStrategy(ev, 'risky', globalScale, groupScales)
  );

  return {
    orderedEvents,
    globalScale,
    secondaryScale: Math.pow(globalScale, SECONDARY_SOFTEN),
    groupScales,
    growth,
    clamped,
    costs,
    levels,
    iterations,
    converged,
    kTarget,
    simulations: {
      safe: {
        finalLevel: simSafe.finalLevel,
        eventsToReachMaxLevel: simSafe.reachedAt === -1 ? null : simSafe.reachedAt,
        achievedEventShare: simSafe.reachedShare === Infinity ? null : simSafe.reachedShare,
        maxLevelsGainedInOneEvent: simSafe.maxJump,
      },
      balanced: {
        finalLevel: simBalanced.finalLevel,
        eventsToReachMaxLevel: simBalanced.reachedAt === -1 ? null : simBalanced.reachedAt,
        achievedEventShare: simBalanced.reachedShare === Infinity ? null : simBalanced.reachedShare,
        maxLevelsGainedInOneEvent: simBalanced.maxJump,
      },
      risky: {
        finalLevel: simRisky.finalLevel,
        eventsToReachMaxLevel: simRisky.reachedAt === -1 ? null : simRisky.reachedAt,
        achievedEventShare: simRisky.reachedShare === Infinity ? null : simRisky.reachedShare,
        maxLevelsGainedInOneEvent: simRisky.maxJump,
      },
    },
    groupPacing: simBalanced.byGroup,
  };
}

function finalizeChoiceRewards(raw, expFactor, secondaryFactor) {
  const stats = {};
  for (const [k, v] of Object.entries(raw.stats || {})) {
    if (k === 'aptitude' || k.endsWith('Pct')) {
      stats[k] = Math.min(1, Math.max(1, Math.round(v))); // Bảo toàn trần bất biến
      continue;
    }
    const scaled = scaleReward(v, secondaryFactor);
    if (scaled > 0) stats[k] = scaled;
  }

  const rewards = {
    exp: scaleReward(raw.exp, expFactor),
    spiritStones: scaleReward(raw.spiritStones, secondaryFactor),
    stats,
    equipments: cloneJson(raw.equipments || []),
    karma: raw.karma || 0,
    demonicAffinity: raw.demonicAffinity || 0,
    otherRewards: (raw.otherRewards || []).slice(),
  };

  if (raw.penalties) {
    rewards.penalties = {
      hpLossPct: raw.penalties.hpLossPct,
      hpFloor: raw.penalties.hpFloor ?? 1,
      karmaLoss: raw.penalties.karmaLoss,
      karmaLossRule: cloneJson(raw.penalties.karmaLossRule),
    };
  }

  if (raw.failPenalties) {
    rewards.failPenalties = {
      hpLossPct: raw.failPenalties.hpLossPct,
      hpFloor: raw.failPenalties.hpFloor ?? 1,
      karmaLoss: raw.failPenalties.karmaLoss,
      karmaLossRule: cloneJson(raw.failPenalties.karmaLossRule),
      exp: scaleReward(raw.failPenalties.exp, expFactor),
      spiritStones: scaleReward(raw.failPenalties.spiritStones, secondaryFactor),
    };
  }
  return rewards;
}

function normalizeKarmaReq(req) {
  if (!isPlainObject(req)) return null;
  const out = {};
  if (typeof req.min === 'number' && Number.isFinite(req.min)) {
    out.min = clamp(Math.round(req.min), KARMA_MIN, KARMA_MAX);
  }
  if (typeof req.max === 'number' && Number.isFinite(req.max)) {
    out.max = clamp(Math.round(req.max), KARMA_MIN, KARMA_MAX);
  }
  if (out.min === undefined && out.max === undefined) return null;
  if (out.min !== undefined && out.max !== undefined && out.min > out.max) return null;
  if (typeof req.label === 'string' && req.label.trim()) out.label = req.label.trim();
  return out;
}

function assignKarmaRequirements(ev, choices) {
  const existingEvReq = normalizeKarmaReq(ev.karmaRequirement);
  const kind = String(ev.kind || '').toLowerCase();
  const isDark =
    DARK_KINDS.has(kind) ||
    DARK_KEYWORDS.some((kw) => String(ev.text || '').toLowerCase().includes(kw));

  let eventKarmaReq = existingEvReq;
  const updatedChoices = choices.map((ch) => {
    const existingChReq = normalizeKarmaReq(ch.karmaRequirement);
    if (existingChReq) return { ...ch, karmaRequirement: existingChReq };
    return ch;
  });

  // Đếm xem đã có sẵn nhánh an toàn/trung tính không bị khóa bởi karmaRequirement hay chưa
  const safeIdx = updatedChoices.findIndex(
    (c) =>
      (c.chance ?? 1) >= 1 &&
      (c.tag === 'safe' || isNeutralChoice(c)) &&
      !c.karmaRequirement &&
      !c.rewards?.penalties
  );

  // Gắn cổng karma xác định trên một số lựa chọn để thể hiện rõ nhánh Chính khí / Ma tính
  for (let i = 0; i < updatedChoices.length; i++) {
    const ch = updatedChoices[i];
    if (ch.karmaRequirement) continue;
    if (i === safeIdx) continue; // Không bao giờ khóa nhánh an toàn/trung tính duy nhất
    if (isNeutralChoice(ch)) continue; // Không khóa lựa chọn trung tính
    if (ch.tag === 'safe' && (ch.chance ?? 1) >= 1) continue;

    const roll = unitHash(ev.eventId, `karmaGate:${ch.choiceId}`);
    if (isDark && (ch.tag === 'risky' || ch.rewards?.demonicAffinity > 0) && roll < 0.36) {
      const maxThreshold = ev.group >= 5 && roll < 0.14 ? 15 : 30;
      updatedChoices[i] = {
        ...ch,
        karmaRequirement: {
          max: maxThreshold,
          label:
            maxThreshold <= 15
              ? 'Yêu cầu sát ý ma tâm cực thịnh mới dám cưỡng hành.'
              : 'Yêu cầu đạo tâm thiên về ma tính để không bị phản phệ.',
        },
      };
    } else if (
      (ch.contactEffect === 'befriend' || ch.tag === 'cultivate' || kind === 'ally' || kind === 'ending') &&
      roll > 0.76
    ) {
      const minThreshold = ev.group >= 5 && roll > 0.9 ? 70 : 65;
      updatedChoices[i] = {
        ...ch,
        karmaRequirement: {
          min: minThreshold,
          label:
            minThreshold >= 70
              ? 'Chỉ người có chính khí thâm hậu mới được truyền tâm ấn.'
              : 'Đòi hỏi thiện duyên chính đạo đủ sâu để kết giao.',
        },
      };
    }
  }

  // Một số sự kiện đặc biệt ở map >= 3 (không phải boss đầu/giữa, không chặn safe-route) lưu gợi ý cổng cấp sự kiện
  if (!eventKarmaReq && ev.group >= 3 && kind !== 'boss' && kind !== 'ending') {
    const evRoll = unitHash(ev.eventId, 'evKarmaGate');
    if (evRoll < 0.12 && isDark) {
      eventKarmaReq = {
        max: evRoll < 0.05 ? 15 : 30,
        label: 'Dị tượng ma khí nặng nề, tu sĩ tâm chính dễ bị bài xích.',
      };
    } else if (evRoll > 0.92 && (kind === 'social' || kind === 'ally' || kind === 'secret')) {
      eventKarmaReq = {
        min: evRoll > 0.96 ? 70 : 65,
        label: 'Cơ duyên chính đạo chỉ hiển lộ với người mang thiện tâm.',
      };
    }
  }

  return { eventKarmaReq, choices: updatedChoices };
}

function buildEventSummaryRewards(choices) {
  // Lấy lựa chọn cân bằng / đại diện (không lấy nhánh trung tính) làm onSuccess chuẩn của sự kiện
  const nonNeutral = choices.filter((c) => !isNeutralChoice(c));
  const pool = nonNeutral.length > 0 ? nonNeutral : choices;
  const rep =
    pool.find((c) => c.tag === 'balanced') ||
    pool.find((c) => c.tag === 'cultivate') ||
    pool.find((c) => c.tag === 'combat') ||
    pool[0];
  const r = rep?.rewards || {
    exp: 0,
    spiritStones: 0,
    stats: {},
    equipments: [],
    karma: 0,
    demonicAffinity: 0,
    otherRewards: [],
  };
  return {
    cultivation: r.exp,
    exp: r.exp,
    spiritStones: r.spiritStones,
    stats: cloneJson(r.stats || {}),
    equipments: cloneJson(r.equipments || []),
    righteousness: Math.max(0, r.karma || 0),
    karma: r.karma || 0,
    demonicAffinity: r.demonicAffinity || 0,
    otherRewards: (r.otherRewards || []).slice(),
  };
}

/* ============================================================================
 * 7. API CÔNG KHAI: evaluateStoryWithReport & evaluateStory
 * ========================================================================== */

export function evaluateStoryWithReport(generatedStoryInput, options = {}) {
  const story = cloneJson(readStoryInput(generatedStoryInput));
  const maxLevel = Number.isInteger(options.maxLevel) && options.maxLevel >= 2
    ? options.maxLevel
    : DEFAULT_MAX_LEVEL;
  const equipmentCatalog =
    Array.isArray(options.equipmentCatalog) && options.equipmentCatalog.length > 0
      ? options.equipmentCatalog
      : FALLBACK_EQUIPMENTS;

  const warnings = [];
  const cfg = {
    targetShare: typeof options.targetShare === 'number' ? options.targetShare : TARGET_SHARE,
    minShare: typeof options.minShare === 'number' ? options.minShare : MIN_SHARE,
    maxShare: typeof options.maxShare === 'number' ? options.maxShare : MAX_SHARE,
    baseExp: typeof options.baseExp === 'number' ? options.baseExp : BASE_EXP,
    firstEventExpShare:
      typeof options.firstEventExpShare === 'number'
        ? options.firstEventExpShare
        : FIRST_EVENT_EXP_SHARE,
    maxGrowthRate: typeof options.maxGrowthRate === 'number' ? options.maxGrowthRate : MAX_GROWTH_RATE,
    maxIterations:
      Number.isInteger(options.maxIterations) && options.maxIterations > 0
        ? Math.min(options.maxIterations, 200)
        : MAX_ITERATIONS,
  };

  const groupIndex = Object.fromEntries(story.groups.map((g) => [g.group, g]));
  const locationsById = Object.fromEntries((story.locations || []).map((l) => [l.id, l]));
  const charactersById = Object.fromEntries((story.characters || []).map((c) => [c.id, c]));
  const canonName = story.canonProtagonist?.name || 'Hàn Lập';

  const ctx = {
    groupIndex,
    locationsById,
    charactersById,
    canonName,
    equipmentCatalog,
  };

  // Bước 1: Mở rộng lựa chọn cho từng sự kiện & tính thưởng thô
  let originalChoicesCount = 0;
  let expandedChoicesCount = 0;
  const preparedEvents = story.events.map((ev) => {
    originalChoicesCount += Array.isArray(ev.choices) ? ev.choices.length : 0;
    const expandedChoices = expandEventChoices(ev, groupIndex[ev.group], ctx);
    expandedChoicesCount += expandedChoices.length;
    const choicesWithRaw = expandedChoices.map((ch) => ({
      ...ch,
      _rawRewards: computeRawChoiceRewards(ev, ch, ctx),
    }));
    return {
      ...ev,
      choices: choicesWithRaw,
    };
  });

  // Bước 2: Chạy vòng lặp fine-tune cân bằng EXP curve & nhịp tăng cấp
  const cal = runStoryCalibration(preparedEvents, story.groups, maxLevel, cfg, warnings);

  // Bước 3: Áp dụng hệ số scale đã hiệu chỉnh lên mọi lựa chọn và sự kiện
  let totalEquipDrops = 0;
  let eventsWithKarmaGate = 0;
  let choicesWithKarmaGate = 0;
  let choicesWithDirectPenalty = 0;
  let choicesWithFailPenalty = 0;
  let bossEventsCount = 0;
  let inheritanceEventsCount = 0;
  let neutralChoicesCount = 0;

  const finalEvents = preparedEvents.map((ev) => {
    const gScale = cal.groupScales[ev.group] ?? 1;
    const expFactor = cal.globalScale * gScale;
    const secFactor = cal.secondaryScale * Math.pow(gScale, 0.35);
    const bossFlag = isBossEvent(ev);
    const inhFlag = isInheritanceEvent(ev);
    const combatGated = bossFlag || inhFlag;
    if (bossFlag) bossEventsCount += 1;
    if (inhFlag) inheritanceEventsCount += 1;

    const finalizedChoices = ev.choices.map((ch) => {
      const { _rawRewards, ...publicChoice } = ch;
      const rewards = finalizeChoiceRewards(_rawRewards, expFactor, secFactor);
      if (isNeutralChoice(publicChoice)) neutralChoicesCount += 1;
      if (rewards.equipments.length > 0) totalEquipDrops += 1;
      if (rewards.penalties) choicesWithDirectPenalty += 1;
      if (rewards.failPenalties) choicesWithFailPenalty += 1;
      return {
        ...publicChoice,
        rewards,
      };
    });

    const { eventKarmaReq, choices: gatedChoices } = assignKarmaRequirements(ev, finalizedChoices);
    if (eventKarmaReq) eventsWithKarmaGate += 1;
    for (const c of gatedChoices) {
      if (c.karmaRequirement) choicesWithKarmaGate += 1;
    }

    const onSuccess = buildEventSummaryRewards(gatedChoices);

    return {
      ...ev,
      ...(combatGated
        ? {
            requiresCombat: true,
            rewardsOnlyOnCombatWin: true,
            combatType: bossFlag ? 'boss' : 'inheritance_guardian',
          }
        : {}),
      ...(eventKarmaReq ? { karmaRequirement: eventKarmaReq } : {}),
      choices: gatedChoices,
      onSuccess,
    };
  });

  const evaluated = {
    ...story,
    storyId: `${(story.storyId || 'story').replace(/\.evaluated$/, '')}.evaluated`,
    evaluatedBy: {
      script: 'cores/storyBuilder/evaluateStory.js',
      referencedEvaluator: 'cores/scripts/evaluateEventScores.js',
      evaluatedAt: new Date().toISOString(),
    },
    combatRewardRule: {
      bossAndInheritanceRequireWin: true,
      noConsolationOnCombatLoss: true,
      bossEventsCount,
      inheritanceEventsCount,
      combatGatedEventsCount: bossEventsCount + inheritanceEventsCount,
    },
    neutralOptionRule: {
      supported: true,
      neutralChoicesCount,
    },
    npcFarmRule: {
      minPerYear: 1,
      maxPerYear: 3,
      respawnOnSkipYear: true,
      rewards: ['exp', 'spiritStones'],
    },
    karmaSystem: {
      min: KARMA_MIN,
      max: KARMA_MAX,
      neutral: KARMA_NEUTRAL,
      hidden: true,
      demonicDamageRule: {
        belowThreshold: KARMA_NEUTRAL,
        bonusPctPerPoint: Number((KARMA_DMG_PER_POINT * 100).toFixed(2)),
        maxBonusPct: Number((KARMA_NEUTRAL * KARMA_DMG_PER_POINT * 100).toFixed(2)),
      },
      penaltyRule: {
        belowThreshold: KARMA_NEUTRAL,
        scalePerPoint: KARMA_PENALTY_SCALE_PER_PT,
      },
      eventsWithKarmaGate,
      choicesWithKarmaGate,
      choicesWithDirectPenalty,
      choicesWithFailPenalty,
    },
    rewardSystem: {
      supportedTypes: ['exp', 'spiritStones', 'stats', 'equipments', 'karma', 'demonicAffinity', 'otherRewards'],
      multiRewardPerEvent: true,
      equipmentCatalogCount: equipmentCatalog.length,
      choiceOptionsWithEquipment: totalEquipDrops,
    },
    expCurve: {
      maxLevel,
      totalEvents: finalEvents.length,
      eventsToReachMaxLevel: cal.simulations.balanced.eventsToReachMaxLevel,
      achievedEventShare: cal.simulations.balanced.achievedEventShare,
      targetEventShare: cfg.targetShare,
      acceptableShareRange: [cfg.minShare, cfg.maxShare],
      growthRate: Number(cal.growth.toFixed(5)),
      baseExp: cfg.baseExp,
      totalExpToMaxLevel: cal.levels[maxLevel - 1].totalExp,
      levels: cal.levels,
    },
    calibration: {
      iterations: cal.iterations,
      converged: cal.converged,
      clamped: cal.clamped,
      scale: Number(cal.globalScale.toFixed(4)),
      secondaryScale: Number(cal.secondaryScale.toFixed(4)),
      groupScales: cal.groupScales,
      maxLevelsGainedInOneEvent: cal.simulations.balanced.maxLevelsGainedInOneEvent,
      simulations: cal.simulations,
      groupPacing: cal.groupPacing,
    },
    events: finalEvents,
  };

  const report = {
    eventsCount: finalEvents.length,
    originalChoicesCount,
    expandedChoicesCount,
    addedChoicesCount: expandedChoicesCount - originalChoicesCount,
    choiceOptionsWithEquipment: totalEquipDrops,
    combatGatedEventsCount: bossEventsCount + inheritanceEventsCount,
    bossEventsCount,
    inheritanceEventsCount,
    neutralChoicesCount,
    karmaSummary: {
      eventsWithKarmaGate,
      choicesWithKarmaGate,
      choicesWithDirectPenalty,
      choicesWithFailPenalty,
    },
    expCurveSummary: {
      maxLevel,
      growthRate: evaluated.expCurve.growthRate,
      totalExpToMaxLevel: evaluated.expCurve.totalExpToMaxLevel,
      converged: cal.converged,
      simulations: cal.simulations,
    },
    warnings,
  };

  return { evaluated, report, warnings };
}

export function evaluateStory(generatedStoryInput, options = {}) {
  return evaluateStoryWithReport(generatedStoryInput, options).evaluated;
}

/* ============================================================================
 * 8. CLI RUNNER (Node build-time)
 * ========================================================================== */

function parseCliArgs(argv) {
  const args = {
    input: DEFAULT_INPUT,
    output: DEFAULT_OUTPUT,
    maxLevel: DEFAULT_MAX_LEVEL,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if ((a === '--input' || a === '-i') && argv[i + 1]) args.input = path.resolve(argv[++i]);
    else if ((a === '--output' || a === '-o') && argv[i + 1]) args.output = path.resolve(argv[++i]);
    else if (a === '--max-level' && argv[i + 1]) args.maxLevel = Number(argv[++i]) || DEFAULT_MAX_LEVEL;
  }
  return args;
}

const isCliRun =
  process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;

if (isCliRun) {
  (async () => {
    const args = parseCliArgs(process.argv.slice(2));
    const [rawStory, equipmentCatalog] = await Promise.all([
      fs.readFile(args.input, 'utf8'),
      loadEquipmentCatalog(DEFAULT_EQUIPMENTS_MD),
    ]);
    const { evaluated, report } = evaluateStoryWithReport(rawStory, {
      maxLevel: args.maxLevel,
      equipmentCatalog,
    });
    await fs.writeFile(args.output, JSON.stringify(evaluated, null, 2) + '\n', 'utf8');
    console.log(
      `[evaluateStory] Đã xuất ${report.eventsCount} sự kiện (${report.originalChoicesCount} -> ${report.expandedChoicesCount} lựa chọn, +${report.addedChoicesCount} lựa chọn mới) vào ${args.output}`
    );
    console.log(
      `[evaluateStory] EXP Curve: maxLv=${args.maxLevel}, growth=${report.expCurveSummary.growthRate}, converged=${report.expCurveSummary.converged}, balanced=${JSON.stringify(report.expCurveSummary.simulations.balanced)}, safe=${JSON.stringify(report.expCurveSummary.simulations.safe)}, risky=${JSON.stringify(report.expCurveSummary.simulations.risky)}`
    );
    if (report.warnings.length > 0) {
      for (const w of report.warnings) console.warn(w);
    }
  })().catch((err) => {
    console.error(err?.message || err);
    process.exit(1);
  });
}

export default evaluateStory;
