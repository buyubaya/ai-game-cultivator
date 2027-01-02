import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Layers,
  Lock,
  Swords,
  Users,
  Sparkles,
  BookOpen,
  X,
  Compass,
  AlertTriangle,
  Calendar,
} from 'lucide-react';
import storyJsonRaw from '../../../cores/storyBuilder/story.evaluated.json';
import type {
  MapCompletedEventEntry,
  MapEventAppliedSummary,
  MapEventEquipmentSpec,
  MapEventOutcomeInput,
  MapFailedTimedRecord,
  MapNode,
  MapNpcSpawnRecord,
} from '../../types/story';
import { NEGATIVE_TEXT_CLASS, POSITIVE_TEXT_CLASS } from '../../utils/signedText';

type ContactEffect = 'meet' | 'befriend' | 'rival' | 'avoid' | 'none';
type ProtagonistPresence = 'direct_encounter' | 'rumor_echo' | 'shared_location' | 'independent';
type ChoiceTag = 'safe' | 'balanced' | 'risky' | 'cultivate' | 'loot' | 'tactical' | 'combat';

interface KarmaRequirement {
  min?: number;
  max?: number;
  label?: string;
}

interface EquipmentRewardItem {
  itemId: string;
  name: string;
  slot: string;
  quality: string;
  level: number;
}

interface ChoicePenaltySpec {
  hpLossPct?: number;
  hpFloor?: number;
  karmaLoss?: number;
  karmaLossRule?: {
    belowThreshold?: number;
    scalePerPoint?: number;
  };
  exp?: number;
  spiritStones?: number;
}

interface ChoiceRewards {
  exp?: number;
  spiritStones?: number;
  stats?: Record<string, number>;
  equipments?: EquipmentRewardItem[];
  karma?: number;
  demonicAffinity?: number;
  otherRewards?: string[];
  penalties?: ChoicePenaltySpec;
  failPenalties?: ChoicePenaltySpec;
}

interface StoryChoiceItem {
  choiceId?: string;
  text: string;
  contactEffect?: ContactEffect;
  tag?: ChoiceTag | string;
  outcomeType?: 'neutral' | 'reward' | 'risky' | 'combat';
  requiresCombat?: boolean;
  rewardOnWinOnly?: boolean;
  noRewardNoPenalty?: boolean;
  chance?: number;
  outcome?: string;
  failOutcome?: string;
  isAddedOption?: boolean;
  karmaRequirement?: KarmaRequirement;
  rewards?: ChoiceRewards;
}

interface StoryEventItem {
  eventId: string;
  group: number;
  kind?: string;
  title?: string;
  playerPerspective?: string;
  protagonistPresence?: ProtagonistPresence;
  canonCharacterRef?: { id?: string; name?: string };
  karmaRequirement?: KarmaRequirement;
  requiresCombat?: boolean;
  rewardsOnlyOnCombatWin?: boolean;
  combatType?: 'boss' | 'inheritance_guardian';
  text?: string;
  choices?: StoryChoiceItem[];
  locationId?: string;
  characterIds?: string[];
  rewardIds?: string[];
  inheritanceId?: string;
  secretRealmId?: string;
  recurrence?: 'once' | 'periodic';
  cycleYears?: number;
  openDurationYears?: number;
  disappearOnCombatLoss?: boolean;
  boss?: {
    name?: string;
    [key: string]: unknown;
  };
}

interface StoryGroupItem {
  group: number;
  realm?: string;
  maxCultivation?: number;
  bossEventId?: string;
  name?: string;
  playerSummary?: string;
  chapterRange?: number[];
}

interface StoryLocationItem {
  id: string;
  name: string;
  group: number;
  anchor?: string;
  mentions?: number;
}

interface StoryCharacterItem {
  id: string;
  name: string;
  firstChapter?: number;
  mentions?: number;
}

interface StoryRewardItem {
  id: string;
  description: string;
}

interface StorySecretRealmItem {
  id?: string;
  name?: string;
  group: number;
  description?: string;
  eventId?: string;
  recurrence?: 'once' | 'periodic';
  cycleYears?: number;
  openDurationYears?: number;
  disappearOnCombatLoss?: boolean;
}

interface StoryInheritanceItem {
  id?: string;
  name?: string;
  group: number;
  description?: string;
  eventId?: string;
  recurrence?: 'once' | 'periodic';
  cycleYears?: number;
  openDurationYears?: number;
  disappearOnCombatLoss?: boolean;
}

interface ExpCurveLevel {
  level: number;
  expToNext: number;
  totalExp: number;
  realmGroup?: number;
}

interface StoryJsonData {
  storyId?: string;
  mode?: string;
  source?: {
    title?: string;
    author?: string;
    chapterCount?: number;
  };
  canonProtagonist?: {
    id?: string;
    name?: string;
    role?: string;
  };
  expCurve?: {
    maxLevel: number;
    totalEvents: number;
    growthRate: number;
    baseExp: number;
    totalExpToMaxLevel: number;
    levels: ExpCurveLevel[];
  };
  groups: StoryGroupItem[];
  events?: StoryEventItem[];
  characters?: StoryCharacterItem[];
  locations?: StoryLocationItem[];
  rewards?: StoryRewardItem[];
  secretRealms?: StorySecretRealmItem[];
  inheritances?: StoryInheritanceItem[];
}

interface TerritoryInfo {
  id: string;
  name: string;
  anchor?: string;
  mentions?: number;
  eventCount: number;
  isEmpty: boolean;
  areaRatio: number;
  targetRatio: number;
  color: string;
  fill?: string;
  edge?: string;
  centroidX?: number;
  centroidY?: number;
}

interface StoryMapEventNode {
  index: number;
  x: number;
  y: number;
  hitY: number;
  hitRadius: number;
  visualType: string;
  visualLabel: string;
  event: StoryEventItem;
  secretRealm: StorySecretRealmItem | null;
  inheritance: StoryInheritanceItem | null;
  location: StoryLocationItem | null;
  territory: {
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

interface DrawMapCanvasForGroupOptions {
  width?: number;
  height?: number;
  zoom?: number;
  seed?: number;
  cloudMargin?: number;
  cloudEdgeStyle?: 'floating' | 'overlap';
  hasSea?: boolean;
  groupByLocation?: boolean;
  playerPosition?: { x: number; y: number } | null;
  normalizedCoords?: boolean;
}

interface DrawMapSettlement {
  x: number;
  y: number;
  type: string;
  radius?: number;
}

interface DrawMapMarker {
  x: number;
  y: number;
  type: string;
  scale?: number;
}

interface DrawMapCanvasElement extends HTMLCanvasElement {
  layers?: {
    terrain: HTMLCanvasElement;
    dynamic: HTMLCanvasElement;
    player: HTMLCanvasElement;
    territories?: HTMLCanvasElement;
  };
  updatePlayerLayer: (
    position: { x: number; y: number } | null,
    normalizedCoords?: boolean
  ) => { x: number; y: number } | null;
  updateDynamicLayer?: (options: {
    settlements?: DrawMapSettlement[];
    markers?: DrawMapMarker[];
    connections?: [number, number][];
    normalizedCoords?: boolean;
  }) => unknown;
  mapData: {
    width: number;
    height: number;
    viewWidth?: number;
    viewHeight?: number;
    zoom?: number;
    seed?: number;
    cloudMargin?: number;
    paperRect?: { x: number; y: number; width: number; height: number };
    settlements?: DrawMapSettlement[];
    markers?: DrawMapMarker[];
    eventNodes?: StoryMapEventNode[];
    groupByLocation?: boolean;
    territories?: TerritoryInfo[];
    getTerritoryAt?: (x: number, y: number) => TerritoryInfo | null;
  };
  groupInfo?: StoryGroupItem;
}

declare global {
  interface Window {
    drawMapCanvasForGroup?: (
      jsonData: StoryJsonData,
      groupIndex: number,
      options?: DrawMapCanvasForGroupOptions
    ) => DrawMapCanvasElement;
  }
}

type CompletedEventRecord = MapCompletedEventEntry;
export type NpcSpawn = MapNpcSpawnRecord;
type FailedTimedRecord = MapFailedTimedRecord;

export interface MapCombatRequest {
  enemyType: 'boss' | 'inheritance' | 'npc_normal' | 'npc_elite';
  group: number;
  enemyName: string;
  rewardExp: number;
  rewardStones: number;
  noFlee: boolean;
  eventOutcome?: MapEventOutcomeInput;
  npcVictory?: {
    npcKey: string;
    npcId: string;
    fallbackList: MapNpcSpawnRecord[];
  };
  getFailedTimedUpdate?: () => { key: string; record: MapFailedTimedRecord } | undefined;
  onVictory: (summary?: MapEventAppliedSummary) => void;
  onDefeat: () => void;
}

const STAT_VI_LABELS: Record<string, string> = {
  maxHp: 'Sinh lực',
  atkMin: 'Công min',
  atkMax: 'Công max',
  armor: 'Giáp',
  maxChakra: 'Nguyên lực',
  spirit: 'Thần thức',
  aptitude: 'Tư chất',
  critPct: 'Bạo kích%',
  dodgePct: 'Né%',
  blockPct: 'Chặn%',
  regenPerAction: 'Hồi máu',
};

const KARMA_MIN = 0;
const KARMA_MAX = 100;
const KARMA_NEUTRAL = 50;
const KARMA_PENALTY_SCALE_PER_PT = 0.08;

function applyKarmaDelta(current: number, delta: number, isPenalty: boolean): number {
  if (!delta) return current;
  let actual = delta;
  if (isPenalty && delta < 0 && current < KARMA_NEUTRAL) {
    const extraLoss = Math.round(Math.abs(KARMA_NEUTRAL - current) * KARMA_PENALTY_SCALE_PER_PT);
    actual = delta - extraLoss;
  }
  return Math.max(KARMA_MIN, Math.min(KARMA_MAX, current + actual));
}

function meetsKarmaRequirement(karma: number, req?: KarmaRequirement): boolean {
  if (!req) return true;
  if (typeof req.min === 'number' && karma < req.min) return false;
  if (typeof req.max === 'number' && karma > req.max) return false;
  return true;
}

function isBossEvent(ev?: StoryEventItem | null): boolean {
  if (!ev) return false;
  return String(ev.kind || '').toLowerCase() === 'boss' || Boolean(ev.boss);
}

function isInheritanceEvent(ev?: StoryEventItem | null): boolean {
  return Boolean(ev?.inheritanceId);
}

function isSecretRealmEvent(ev?: StoryEventItem | null): boolean {
  return Boolean(ev?.secretRealmId);
}

function isCombatGatedEvent(ev?: StoryEventItem | null): boolean {
  if (!ev) return false;
  return Boolean(ev.requiresCombat) || isBossEvent(ev) || isInheritanceEvent(ev);
}

function isNeutralChoice(ch?: StoryChoiceItem | null): boolean {
  if (!ch) return false;
  return ch.noRewardNoPenalty === true || ch.outcomeType === 'neutral' || ch.tag === 'neutral';
}

function hashSeed(input: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

const NPC_NORMAL_NAMES = [
  'Yêu lang hoang dã',
  'Tán tu cướp bóc',
  'Huyết bức động',
  'Thiết giáp yêu thú',
  'Âm hồn du đãng',
  'Độc xà cổ lâm',
];

const NPC_ELITE_NAMES = [
  'Thủ lĩnh sơn tặc',
  'Yêu tướng tuần sơn',
  'Hộ vệ tàn tích',
  'Ác tu truy sát',
];

function spawnNpcsForGroup(
  group: StoryGroupItem | undefined,
  year: number,
  seed: number
): NpcSpawn[] {
  const g = group?.group || 1;
  const baseHash = hashSeed(`${seed}|npc-spawn|g:${g}|y:${year}`);
  const count = 1 + (baseHash % 3); // Strictly 1..3 NPCs per year
  const stoneUnit = Math.round(25 + g * 18 + g * g * 2.5);
  const expUnit = Math.max(12, Math.round((group?.maxCultivation || 100) * 0.14));
  const minLv = g === 1 ? 1 : (g - 1) * 10 + 1;
  const maxLv = g * 10;

  const placed: NpcSpawn[] = [];
  let eliteCount = 0;
  for (let i = 0; i < count; i++) {
    const h = hashSeed(`${seed}|npc|g:${g}|y:${year}|i:${i}`);
    const h2 = hashSeed(`${seed}|npc-pos|g:${g}|y:${year}|i:${i}`);
    const eliteRoll = (h % 100) / 100;
    const isElite = eliteRoll < 0.2 && !(count <= 2 && eliteCount >= 1);
    if (isElite) eliteCount += 1;

    let x = 0.2 + ((h2 & 0xff) / 255) * 0.6;
    let y = 0.22 + (((h2 >>> 8) & 0xff) / 255) * 0.56;
    for (let attempt = 0; attempt < 24; attempt++) {
      const ha = hashSeed(`${seed}|npc-try|g:${g}|y:${year}|i:${i}|a:${attempt}`);
      const cx = 0.18 + ((ha & 0xff) / 255) * 0.64;
      const cy = 0.2 + (((ha >>> 8) & 0xff) / 255) * 0.58;
      if (placed.every((p) => Math.hypot(p.x - cx, p.y - cy) >= 0.12)) {
        x = cx;
        y = cy;
        break;
      }
    }

    const namePool = isElite ? NPC_ELITE_NAMES : NPC_NORMAL_NAMES;
    const name = namePool[h % namePool.length];
    const level = Math.min(maxLv, Math.max(minLv, minLv + (h % Math.max(1, maxLv - minLv + 1))));

    placed.push({
      id: `npc-g${g}-y${year}-${i + 1}`,
      group: g,
      year,
      name,
      rank: isElite ? 'elite' : 'normal',
      level,
      x,
      y,
      expReward: Math.round(expUnit * (isElite ? 2.1 : 1.0)),
      stoneReward: Math.round(stoneUnit * (isElite ? 2.2 : 1.0)),
      defeated: false,
    });
  }
  return placed;
}

function computeProgressFromRecords(
  records: Record<string, CompletedEventRecord>,
  levels: ExpCurveLevel[],
  extraExp = 0,
  extraStones = 0
) {
  let totalExp = extraExp;
  let totalStones = extraStones;
  let totalEquipments = 0;
  for (const r of Object.values(records)) {
    totalExp += r.expGained;
    totalStones += r.stonesGained;
    totalEquipments += r.equipmentsGained.length;
  }
  let level = 1;
  let nextTotalExp = levels[1]?.totalExp ?? 50;
  if (levels.length > 0) {
    for (let i = 0; i < levels.length; i++) {
      if (totalExp >= levels[i].totalExp) {
        level = levels[i].level;
        nextTotalExp = levels[i + 1]?.totalExp ?? levels[i].totalExp;
      } else {
        break;
      }
    }
  }
  return { level, totalExp, nextTotalExp, totalStones, totalEquipments };
}

const storyJson = storyJsonRaw as StoryJsonData;
const CANON_NAME = storyJson.canonProtagonist?.name || 'Nhân vật gốc';

const CANVAS_W = 1400;
const CANVAS_H = 900;
const CLOUD_MARGIN = 64;

const KIND_META: Record<string, { label: string; textClass: string }> = {
  boss: { label: 'Boss', textClass: 'text-[#8F2424]' },
  battle: { label: 'Chiến đấu', textClass: 'text-[#7A2A1E]' },
  secretRealm: { label: 'Bí cảnh', textClass: 'text-[#5C2D7A]' },
  inheritance: { label: 'Truyền thừa', textClass: 'text-[#8A5A1A]' },
  dungeon: { label: 'Bí phủ', textClass: 'text-[#254738]' },
  event: { label: 'Sự kiện', textClass: 'text-[#2F4B66]' },
};

function getVisualMeta(visualType: string) {
  return KIND_META[visualType] || KIND_META.event;
}

function getNodeTitle(node: StoryMapEventNode): string {
  if (node.event.title?.trim()) return node.event.title.trim();
  if (node.secretRealm?.name) return node.secretRealm.name;
  if (node.inheritance?.name) return node.inheritance.name;
  if (node.event.boss?.name) return `Boss: ${node.event.boss.name}`;
  const raw = node.event.text?.trim() || '';
  if (raw.length > 0) {
    const firstSentence = raw.split(/[.!?]/)[0]?.trim() || raw;
    return firstSentence.length > 48 ? `${firstSentence.slice(0, 48)}…` : firstSentence;
  }
  return node.visualLabel || node.event.eventId;
}

function getEventKindLabel(kind?: string): string {
  switch ((kind || '').toLowerCase()) {
    case 'boss': return 'Thủ lĩnh';
    case 'battle': return 'Giao chiến';
    case 'dungeon': return 'Bí phủ';
    case 'cultivation': return 'Tu luyện';
    case 'social': return 'Giao hảo';
    case 'secret': return 'Bí mật';
    case 'trial': return 'Thử thách';
    case 'ally': return 'Đồng hành';
    case 'travel': return 'Hành lộ';
    case 'reward': return 'Cơ duyên';
    case 'ending': return 'Kết cục';
    case 'story':
    default: return 'Cốt truyện';
  }
}

function getPresenceLabel(presence?: ProtagonistPresence): string {
  switch (presence) {
    case 'direct_encounter': return `Chạm mặt ${CANON_NAME}`;
    case 'rumor_echo': return `Dư âm về ${CANON_NAME}`;
    case 'shared_location': return 'Cùng hiện diện trong vùng';
    case 'independent':
    default: return 'Cơ duyên độc lập';
  }
}

function getContactEffectLabel(effect?: ContactEffect): string {
  switch (effect) {
    case 'befriend': return `Kết giao ${CANON_NAME}`;
    case 'meet': return `Chạm mặt ${CANON_NAME}`;
    case 'rival': return 'Cạnh tranh / lập uy';
    case 'avoid': return 'Độc hành / tránh mặt';
    case 'none':
    default: return 'Độc lập';
  }
}

function computeRelationshipSummary(records: Record<string, CompletedEventRecord>): {
  label: string;
  detail: string;
  toneClass: string;
} {
  const counts = { befriend: 0, meet: 0, rival: 0, avoid: 0 };
  for (const r of Object.values(records)) {
    if (r.contactEffect === 'befriend') counts.befriend += 1;
    else if (r.contactEffect === 'meet') counts.meet += 1;
    else if (r.contactEffect === 'rival') counts.rival += 1;
    else if (r.contactEffect === 'avoid') counts.avoid += 1;
  }

  const totalEngaged = counts.befriend + counts.meet + counts.rival;
  if (totalEngaged === 0 && counts.avoid === 0) {
    return {
      label: 'Chưa từng tiếp xúc',
      detail: `Chưa giao thoa với ${CANON_NAME}`,
      toneClass: 'text-ink-800',
    };
  }
  if (totalEngaged === 0 && counts.avoid > 0) {
    return {
      label: 'Giữ khoảng cách độc hành',
      detail: `${counts.avoid} lần chủ động rẽ lối`,
      toneClass: 'text-[#6A5842]',
    };
  }
  if (counts.befriend >= counts.rival && counts.befriend > 0) {
    return {
      label: 'Kết giao đồng đạo',
      detail: `${counts.befriend} lần hợp lực · ${counts.meet} lần gặp`,
      toneClass: 'text-[#254738]',
    };
  }
  if (counts.rival > counts.befriend) {
    return {
      label: 'Đối thủ cạnh tranh',
      detail: `${counts.rival} lần tranh phong · ${counts.avoid} lần né`,
      toneClass: 'text-[#8F2424]',
    };
  }
  return {
    label: 'Từng chạm mặt',
    detail: `${counts.meet} lần gặp · ${counts.avoid} lần lướt qua`,
    toneClass: 'text-[#2F4B66]',
  };
}

function isSeaGroup(group: StoryGroupItem | undefined): boolean {
  const name = group?.name || '';
  return name.includes('Loạn Tinh Hải') || name.includes('Biển');
}

type TimedFeatureStatus = 'upcoming' | 'active' | 'expired' | 'completed' | 'failed';

interface TimedFeatureBase {
  key: string;
  id: string;
  kind: 'secretRealm' | 'inheritance';
  name: string;
  description: string;
  group: number;
  eventId?: string;
  startYear: number;
  endYear: number;
  recurrence: 'once' | 'periodic';
  cycleYears?: number;
  openDurationYears: number;
  disappearOnCombatLoss: boolean;
}

interface TimedFeatureEvaluation {
  status: TimedFeatureStatus;
  windowStartYear: number;
  windowEndYear: number;
  currentCycle: number;
  nextOpenYear: number | null;
}

interface TimedFeatureEntry extends TimedFeatureBase, TimedFeatureEvaluation {}

function computeFeatureSchedule(
  seed: number,
  kind: 'secretRealm' | 'inheritance',
  id: string,
  group: number,
  meta?: {
    recurrence?: 'once' | 'periodic';
    cycleYears?: number;
    openDurationYears?: number;
    disappearOnCombatLoss?: boolean;
  }
): {
  startYear: number;
  endYear: number;
  recurrence: 'once' | 'periodic';
  cycleYears?: number;
  openDurationYears: number;
  disappearOnCombatLoss: boolean;
} {
  const h = hashSeed(`${seed}|timed|${kind}|g:${group}|id:${id}`);
  // Open in Year 1 (~50%) or Year 2 (~50%), lasting 2–3 years by default
  const startYear = (h % 2) === 0 ? 1 : 2;
  const defaultDuration = 2 + ((h >> 3) % 2);

  // Existing story.evaluated.json items without declared recurrence strictly default to 'once'
  const rawCycle = Number(meta?.cycleYears);
  const isPeriodic =
    meta?.recurrence === 'periodic' && Number.isInteger(rawCycle) && rawCycle >= 2;
  const rawDuration = Number(meta?.openDurationYears);
  const baseDuration =
    Number.isInteger(rawDuration) && rawDuration >= 1 ? rawDuration : defaultDuration;
  const openDurationYears = isPeriodic
    ? Math.min(baseDuration, rawCycle - 1)
    : baseDuration;

  return {
    startYear,
    endYear: startYear + openDurationYears - 1,
    recurrence: isPeriodic ? 'periodic' : 'once',
    ...(isPeriodic ? { cycleYears: rawCycle } : {}),
    openDurationYears,
    disappearOnCombatLoss: meta?.disappearOnCombatLoss !== false,
  };
}

function evaluateTimedFeature(
  feat: TimedFeatureBase,
  year: number,
  completed: boolean,
  failedRecord?: FailedTimedRecord
): TimedFeatureEvaluation {
  if (completed) {
    return {
      status: 'completed',
      windowStartYear: feat.startYear,
      windowEndYear: feat.endYear,
      currentCycle: 0,
      nextOpenYear: null,
    };
  }

  if (feat.recurrence === 'periodic' && feat.cycleYears && feat.cycleYears >= 2) {
    if (failedRecord?.permanent) {
      return {
        status: 'failed',
        windowStartYear: feat.startYear,
        windowEndYear: feat.endYear,
        currentCycle: failedRecord.failedCycle,
        nextOpenYear: null,
      };
    }

    if (year < feat.startYear) {
      return {
        status: 'upcoming',
        windowStartYear: feat.startYear,
        windowEndYear: feat.startYear + feat.openDurationYears - 1,
        currentCycle: 0,
        nextOpenYear: feat.startYear,
      };
    }

    const cycleIndex = Math.floor((year - feat.startYear) / feat.cycleYears);
    const cycleStart = feat.startYear + cycleIndex * feat.cycleYears;
    const cycleEnd = cycleStart + feat.openDurationYears - 1;
    const nextCycleStart = feat.startYear + (cycleIndex + 1) * feat.cycleYears;

    if (year <= cycleEnd) {
      if (failedRecord && failedRecord.failedCycle === cycleIndex) {
        return {
          status: 'failed',
          windowStartYear: cycleStart,
          windowEndYear: cycleEnd,
          currentCycle: cycleIndex,
          nextOpenYear: nextCycleStart,
        };
      }
      return {
        status: 'active',
        windowStartYear: cycleStart,
        windowEndYear: cycleEnd,
        currentCycle: cycleIndex,
        nextOpenYear: nextCycleStart,
      };
    }

    return {
      status: 'upcoming',
      windowStartYear: nextCycleStart,
      windowEndYear: nextCycleStart + feat.openDurationYears - 1,
      currentCycle: cycleIndex,
      nextOpenYear: nextCycleStart,
    };
  }

  // One-time recurrence ('once'): disappears permanently on defeat or after endYear
  if (failedRecord) {
    return {
      status: 'failed',
      windowStartYear: feat.startYear,
      windowEndYear: feat.endYear,
      currentCycle: 0,
      nextOpenYear: null,
    };
  }
  if (year < feat.startYear) {
    return {
      status: 'upcoming',
      windowStartYear: feat.startYear,
      windowEndYear: feat.endYear,
      currentCycle: 0,
      nextOpenYear: feat.startYear,
    };
  }
  if (year > feat.endYear) {
    return {
      status: 'expired',
      windowStartYear: feat.startYear,
      windowEndYear: feat.endYear,
      currentCycle: 0,
      nextOpenYear: null,
    };
  }
  return {
    status: 'active',
    windowStartYear: feat.startYear,
    windowEndYear: feat.endYear,
    currentCycle: 0,
    nextOpenYear: null,
  };
}

export interface CanvasRegionMapProps {
  seed: number;
  regionIndex: number;
  layer: number;
  step: number;
  nodes: MapNode[];
  playerAge?: number;
  playerMaxLifespan?: number;
  playerLevel?: number;
  playerExp?: number;
  playerNextRealmExp?: number;
  playerStones?: number;
  playerEquipmentCount?: number;
  mapYear?: number;
  mapHiddenKarma?: number;
  mapCompletedEvents?: Record<string, MapCompletedEventEntry>;
  mapNpcsByGroup?: Record<string, MapNpcSpawnRecord[]>;
  mapFailedTimedByKey?: Record<string, MapFailedTimedRecord>;
  onSelectNode: (nodeId: string) => void;
  onApplyMapEvent?: (input: MapEventOutcomeInput) => MapEventAppliedSummary;
  onRecordMapTimedFail?: (key: string, record: MapFailedTimedRecord) => void;
  onStartMapCombat?: (req: MapCombatRequest) => void;
  onAdvanceYear?: (
    nextYear: number,
    summary?: string,
    npcUpdate?: { key: string; npcs: MapNpcSpawnRecord[] }
  ) => void;
}

export const CanvasRegionMap: React.FC<CanvasRegionMapProps> = ({
  seed,
  regionIndex,
  nodes,
  playerAge,
  playerMaxLifespan,
  playerLevel,
  playerExp,
  playerNextRealmExp,
  playerStones,
  playerEquipmentCount,
  mapYear,
  mapHiddenKarma,
  mapCompletedEvents,
  mapNpcsByGroup,
  mapFailedTimedByKey,
  onSelectNode,
  onApplyMapEvent,
  onRecordMapTimedFail,
  onStartMapCombat,
  onAdvanceYear,
}) => {
  const groups = storyJson.groups || [];
  const clampedInitialGroup = Math.max(0, Math.min(groups.length - 1, regionIndex));

  const [groupIndex, setGroupIndex] = useState<number>(clampedInitialGroup);
  const [localYear, setLocalYear] = useState<number>(mapYear ?? 1);
  const [localNpcsByGroup, setLocalNpcsByGroup] = useState<Record<string, NpcSpawn[]>>(
    mapNpcsByGroup ?? {}
  );
  const [npcFarmExp, setNpcFarmExp] = useState<number>(0);
  const [npcFarmStones, setNpcFarmStones] = useState<number>(0);
  const [activeNpcModal, setActiveNpcModal] = useState<NpcSpawn | null>(null);
  const [combatDefeatNotice, setCombatDefeatNotice] = useState<string | null>(null);
  const [groupByLocation, setGroupByLocation] = useState<boolean>(true);
  const [showTerritories, setShowTerritories] = useState<boolean>(false);
  const [scriptReady, setScriptReady] = useState<boolean>(
    () => typeof window !== 'undefined' && typeof window.drawMapCanvasForGroup === 'function'
  );
  const [eventNodes, setEventNodes] = useState<StoryMapEventNode[]>([]);
  const [canvasDims, setCanvasDims] = useState<{ width: number; height: number }>({
    width: CANVAS_W,
    height: CANVAS_H,
  });
  const [hoveredNodeIndex, setHoveredNodeIndex] = useState<number | null>(null);
  const [hoveredNpcId, setHoveredNpcId] = useState<string | null>(null);
  const [activeModalNode, setActiveModalNode] = useState<StoryMapEventNode | null>(null);
  const [activeModalResult, setActiveModalResult] = useState<CompletedEventRecord | null>(null);
  const [rejectedHint, setRejectedHint] = useState<string | null>(null);
  const [yearTransitionNotice, setYearTransitionNotice] = useState<string | null>(null);
  const [localCompletedEvents, setLocalCompletedEvents] = useState<
    Record<string, CompletedEventRecord>
  >(mapCompletedEvents ?? {});
  const [localFailedTimedByKey, setLocalFailedTimedByKey] = useState<
    Record<string, FailedTimedRecord>
  >(mapFailedTimedByKey ?? {});
  // Hidden karma state (0..100, neutral 50 — never displayed directly on UI)
  const [localHiddenKarma, setLocalHiddenKarma] = useState<number>(
    mapHiddenKarma ?? KARMA_NEUTRAL
  );

  // Prefer persisted runState props whenever provided (single source of truth)
  const year = typeof mapYear === 'number' ? mapYear : localYear;
  const hiddenKarma = typeof mapHiddenKarma === 'number' ? mapHiddenKarma : localHiddenKarma;
  const completedEvents = mapCompletedEvents ?? localCompletedEvents;
  const npcsByGroup = mapNpcsByGroup ?? localNpcsByGroup;
  const failedTimedByKey = mapFailedTimedByKey ?? localFailedTimedByKey;

  const hostRef = useRef<HTMLDivElement | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const mapCanvasRef = useRef<DrawMapCanvasElement | null>(null);
  const baseSettlementsRef = useRef<DrawMapSettlement[]>([]);
  const baseMarkersRef = useRef<DrawMapMarker[]>([]);
  const modalBodyRef = useRef<HTMLDivElement | null>(null);
  const resultSectionRef = useRef<HTMLDivElement | null>(null);
  const lastPlayerPosRef = useRef<{ x: number; y: number } | null>(null);

  const charactersById = useMemo(() => {
    const map: Record<string, StoryCharacterItem> = {};
    for (const c of storyJson.characters || []) map[c.id] = c;
    return map;
  }, []);

  const relationship = useMemo(
    () => computeRelationshipSummary(completedEvents),
    [completedEvents]
  );

  const storyProgress = useMemo(
    () =>
      computeProgressFromRecords(
        completedEvents,
        storyJson.expCurve?.levels || [],
        npcFarmExp,
        npcFarmStones
      ),
    [completedEvents, npcFarmExp, npcFarmStones]
  );

  // Reset local fallback state when a new run seed starts
  useEffect(() => {
    setLocalYear(mapYear ?? 1);
    setLocalNpcsByGroup(mapNpcsByGroup ?? {});
    setLocalFailedTimedByKey(mapFailedTimedByKey ?? {});
    setLocalCompletedEvents(mapCompletedEvents ?? {});
    setLocalHiddenKarma(mapHiddenKarma ?? KARMA_NEUTRAL);
    setNpcFarmExp(0);
    setNpcFarmStones(0);
    setYearTransitionNotice(null);
    setActiveNpcModal(null);
  }, [seed]);

  // Precompute deterministic annual/cyclic schedules for all secret realms & inheritances
  const allTimedFeatures = useMemo<TimedFeatureBase[]>(() => {
    const list: TimedFeatureBase[] = [];
    for (const sr of storyJson.secretRealms || []) {
      const id = sr.id || sr.eventId || sr.name || `sr-${sr.group}`;
      const name = sr.name || 'Bí cảnh chưa rõ tên';
      const schedule = computeFeatureSchedule(seed, 'secretRealm', id, sr.group, sr);
      list.push({
        key: `secretRealm:${id}`,
        id,
        kind: 'secretRealm',
        name,
        description: sr.description || '',
        group: sr.group,
        eventId: sr.eventId,
        ...schedule,
      });
    }
    for (const inh of storyJson.inheritances || []) {
      const id = inh.id || inh.eventId || inh.name || `inh-${inh.group}`;
      const name = inh.name || 'Truyền thừa chưa rõ tên';
      const schedule = computeFeatureSchedule(seed, 'inheritance', id, inh.group, inh);
      list.push({
        key: `inheritance:${id}`,
        id,
        kind: 'inheritance',
        name,
        description: inh.description || '',
        group: inh.group,
        eventId: inh.eventId,
        ...schedule,
      });
    }
    return list;
  }, [seed]);

  // Filter out completed events and any secret realm / inheritance not currently active
  const remainingStoryJson = useMemo<StoryJsonData>(() => {
    const completedIds = new Set(Object.keys(completedEvents));
    const inactiveTimedEventIds = new Set<string>();
    const activeSecretIds = new Set<string>();
    const activeInheritIds = new Set<string>();

    for (const feat of allTimedFeatures) {
      const done = Boolean(feat.eventId && completedIds.has(feat.eventId));
      const { status } = evaluateTimedFeature(feat, year, done, failedTimedByKey[feat.key]);
      if (status === 'active') {
        if (feat.kind === 'secretRealm') activeSecretIds.add(feat.id);
        else activeInheritIds.add(feat.id);
      } else if (feat.eventId) {
        inactiveTimedEventIds.add(feat.eventId);
      }
    }

    return {
      ...storyJson,
      events: (storyJson.events || []).filter(
        (ev) => !completedIds.has(ev.eventId) && !inactiveTimedEventIds.has(ev.eventId)
      ),
      secretRealms: (storyJson.secretRealms || []).filter((sr) => {
        const id = sr.id || sr.eventId || sr.name || `sr-${sr.group}`;
        return activeSecretIds.has(id);
      }),
      inheritances: (storyJson.inheritances || []).filter((inh) => {
        const id = inh.id || inh.eventId || inh.name || `inh-${inh.group}`;
        return activeInheritIds.has(id);
      }),
    };
  }, [completedEvents, allTimedFeatures, year, failedTimedByKey]);

  useEffect(() => {
    if (scriptReady) return;
    let tries = 0;
    const id = window.setInterval(() => {
      tries += 1;
      if (typeof window.drawMapCanvasForGroup === 'function') {
        setScriptReady(true);
        window.clearInterval(id);
      } else if (tries > 50) {
        window.clearInterval(id);
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [scriptReady]);

  const activeGroup = groups[groupIndex] || groups[0];
  const activeGroupNumber = activeGroup?.group ?? groupIndex + 1;

  // Hide all non-active secret realms & inheritances completely until they reopen (if periodic)
  const currentGroupTimedFeatures = useMemo<TimedFeatureEntry[]>(() => {
    const completedIds = new Set(Object.keys(completedEvents));
    return allTimedFeatures
      .filter((f) => f.group === activeGroupNumber)
      .map((f) => ({
        ...f,
        ...evaluateTimedFeature(
          f,
          year,
          Boolean(f.eventId && completedIds.has(f.eventId)),
          failedTimedByKey[f.key]
        ),
      }))
      .filter((f) => f.status === 'active');
  }, [allTimedFeatures, activeGroupNumber, year, completedEvents, failedTimedByKey]);

  const npcKey = `${activeGroupNumber}-y${year}`;
  const currentNpcs = useMemo<NpcSpawn[]>(() => {
    if (npcsByGroup[npcKey]) return npcsByGroup[npcKey];
    return spawnNpcsForGroup(activeGroup, year, seed);
  }, [npcsByGroup, npcKey, activeGroup, year, seed]);

  // Reset stored player flag position when switching maps
  useEffect(() => {
    lastPlayerPosRef.current = null;
    setYearTransitionNotice(null);
  }, [groupIndex]);

  const handleSkipYear = () => {
    const nextYear = year + 1;
    const completedIds = new Set(Object.keys(completedEvents));
    const openedNow: string[] = [];
    const closedNow: string[] = [];

    for (const feat of allTimedFeatures) {
      if (feat.group !== activeGroupNumber) continue;
      const done = Boolean(feat.eventId && completedIds.has(feat.eventId));
      if (done) continue;
      const failRec = failedTimedByKey[feat.key];
      const prevEval = evaluateTimedFeature(feat, year, false, failRec);
      const nextEval = evaluateTimedFeature(feat, nextYear, false, failRec);
      const kindLabel = feat.kind === 'secretRealm' ? 'Bí cảnh' : 'Truyền thừa';
      if (prevEval.status !== 'active' && nextEval.status === 'active') {
        openedNow.push(`${kindLabel} ${feat.name}`);
      } else if (prevEval.status === 'active' && nextEval.status !== 'active') {
        closedNow.push(`${kindLabel} ${feat.name}`);
      }
    }

    const fresh = spawnNpcsForGroup(activeGroup, nextYear, seed);
    const eliteCount = fresh.filter((n) => n.rank === 'elite').length;
    const nextKey = `${activeGroupNumber}-y${nextYear}`;

    const changeParts: string[] = [
      `Sinh mới ${fresh.length} quái NPC${eliteCount > 0 ? ` (${eliteCount} Tinh anh)` : ''}`,
    ];
    if (openedNow.length > 0) changeParts.push(`Mở: ${openedNow.join(', ')}`);
    if (closedNow.length > 0) changeParts.push(`Đóng: ${closedNow.join(', ')}`);
    const summary = `Năm ${nextYear} — ${changeParts.join(' · ')}.`;

    if (typeof mapYear !== 'number') setLocalYear(nextYear);
    setActiveNpcModal(null);
    setActiveModalNode(null);
    setActiveModalResult(null);
    setRejectedHint(null);
    setYearTransitionNotice(summary);
    if (!mapNpcsByGroup) {
      setLocalNpcsByGroup((prev) => ({ ...prev, [nextKey]: fresh }));
    }
    onAdvanceYear?.(nextYear, summary, { key: nextKey, npcs: fresh });
  };

  // Render map directly from remaining story events via drawMapCanvasForGroup
  useEffect(() => {
    const host = hostRef.current;
    if (!host || !scriptReady || typeof window.drawMapCanvasForGroup !== 'function') return;

    const canvas = window.drawMapCanvasForGroup(remainingStoryJson, groupIndex, {
      width: CANVAS_W,
      height: CANVAS_H,
      zoom: 1,
      cloudMargin: CLOUD_MARGIN,
      hasSea: isSeaGroup(activeGroup),
      groupByLocation,
      playerPosition: null,
      normalizedCoords: false,
    });

    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    canvas.className = 'block w-full h-full select-none';

    host.innerHTML = '';
    host.appendChild(canvas);
    mapCanvasRef.current = canvas;

    const renderedNodes = canvas.mapData?.eventNodes || [];
    const dims = {
      width: canvas.mapData?.width || CANVAS_W,
      height: canvas.mapData?.height || CANVAS_H,
    };

    baseSettlementsRef.current = (canvas.mapData?.settlements || []).map((s) => ({ ...s }));
    baseMarkersRef.current = (canvas.mapData?.markers || []).map((m) => ({ ...m }));

    setCanvasDims(dims);
    setEventNodes(renderedNodes);
    setHoveredNodeIndex(null);
    setHoveredNpcId(null);
    setRejectedHint(null);

    if (lastPlayerPosRef.current) {
      canvas.updatePlayerLayer(lastPlayerPosRef.current, false);
    } else {
      const startNode =
        renderedNodes.find((n) => n.visualType !== 'boss' && n.visualType !== 'battle') ||
        renderedNodes[0] ||
        null;
      if (startNode) {
        lastPlayerPosRef.current = { x: startNode.x, y: startNode.y };
        canvas.updatePlayerLayer({ x: startNode.x, y: startNode.y }, false);
      }
    }
  }, [scriptReady, groupIndex, groupByLocation, activeGroup, remainingStoryJson]);

  // Render active annual farm NPCs directly on the map canvas using built-in 'bandit' marker
  useEffect(() => {
    const canvas = mapCanvasRef.current;
    if (!canvas || !scriptReady || typeof canvas.updateDynamicLayer !== 'function') return;

    const w = canvas.mapData?.width || canvasDims.width || CANVAS_W;
    const h = canvas.mapData?.height || canvasDims.height || CANVAS_H;

    const banditMarkers: DrawMapMarker[] = currentNpcs
      .filter((npc) => !npc.defeated)
      .map((npc) => ({
        x: Math.max(28, Math.min(w - 28, npc.x * w)),
        y: Math.max(38, Math.min(h - 22, npc.y * h)),
        type: 'bandit',
        scale: 1,
      }));

    canvas.updateDynamicLayer({
      settlements: baseSettlementsRef.current,
      markers: [...baseMarkersRef.current, ...banditMarkers],
    });
  }, [scriptReady, eventNodes, currentNpcs, canvasDims.width, canvasDims.height]);

  // Optional debug overlay for implicit territory masks (layers.territories)
  useEffect(() => {
    const overlay = overlayRef.current;
    if (!overlay) return;
    overlay.innerHTML = '';
    const territoriesCanvas = mapCanvasRef.current?.layers?.territories;
    if (!showTerritories || !groupByLocation || !territoriesCanvas) return;

    const clone = document.createElement('canvas');
    clone.width = territoriesCanvas.width;
    clone.height = territoriesCanvas.height;
    const ctx = clone.getContext('2d');
    if (ctx) ctx.drawImage(territoriesCanvas, 0, 0);
    clone.style.width = '100%';
    clone.style.height = '100%';
    clone.style.display = 'block';
    clone.className = 'pointer-events-none block w-full h-full select-none';
    overlay.appendChild(clone);
  }, [showTerritories, groupByLocation, eventNodes]);

  // Auto-scroll to reward / penalty result at the bottom of the modal after choosing an option
  useEffect(() => {
    if (!activeModalResult) return;
    const timer = window.setTimeout(() => {
      if (resultSectionRef.current) {
        resultSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
      } else if (modalBodyRef.current) {
        modalBodyRef.current.scrollTo({
          top: modalBodyRef.current.scrollHeight,
          behavior: 'smooth',
        });
      }
    }, 60);
    return () => window.clearTimeout(timer);
  }, [activeModalResult]);

  // Allow closing modal via Escape key
  useEffect(() => {
    if (!activeModalNode) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeModal();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeModalNode]);

  const closeModal = () => {
    setActiveModalNode(null);
    setActiveModalResult(null);
    setCombatDefeatNotice(null);
  };

  const toLogicalCoords = (clientX: number, clientY: number): { x: number; y: number } | null => {
    const canvas = mapCanvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      x: ((clientX - rect.left) / rect.width) * canvasDims.width,
      y: ((clientY - rect.top) / rect.height) * canvasDims.height,
    };
  };

  const getBanditLogicalPos = (npc: NpcSpawn): { x: number; y: number; hitY: number } => {
    const x = Math.max(28, Math.min(canvasDims.width - 28, npc.x * canvasDims.width));
    const y = Math.max(38, Math.min(canvasDims.height - 22, npc.y * canvasDims.height));
    return { x, y, hitY: y - 28 };
  };

  const findHitNpc = (lx: number, ly: number): NpcSpawn | null => {
    let best: NpcSpawn | null = null;
    let bestDist = Infinity;
    for (const npc of currentNpcs) {
      if (npc.defeated) continue;
      const pos = getBanditLogicalPos(npc);
      const d = Math.hypot(pos.x - lx, pos.hitY - ly);
      const dBase = Math.hypot(pos.x - lx, pos.y - ly);
      const effective = Math.min(d, dBase);
      if (effective <= 34 && effective < bestDist) {
        bestDist = effective;
        best = npc;
      }
    }
    return best;
  };

  const openNpcModal = (npc: NpcSpawn) => {
    if (npc.defeated) return;
    const pos = getBanditLogicalPos(npc);
    setRejectedHint(null);
    setHoveredNodeIndex(null);
    setHoveredNpcId(null);
    lastPlayerPosRef.current = { x: pos.x, y: pos.y };
    if (mapCanvasRef.current && typeof mapCanvasRef.current.updatePlayerLayer === 'function') {
      mapCanvasRef.current.updatePlayerLayer({ x: pos.x, y: pos.y }, false);
    }
    setActiveNpcModal(npc);
  };

  const findHitNode = (lx: number, ly: number): StoryMapEventNode | null => {
    let best: StoryMapEventNode | null = null;
    let bestDist = Infinity;
    for (const node of eventNodes) {
      const radius = Math.max(26, node.hitRadius || 30);
      const d = Math.hypot(node.x - lx, node.hitY - ly);
      const dBase = Math.hypot(node.x - lx, node.y - ly);
      const effective = Math.min(d, dBase);
      if (effective <= radius && effective < bestDist) {
        bestDist = effective;
        best = node;
      }
    }
    return best;
  };

  const openEventModal = (node: StoryMapEventNode) => {
    setRejectedHint(null);
    setHoveredNodeIndex(null);
    setHoveredNpcId(null);
    lastPlayerPosRef.current = { x: node.x, y: node.y };
    if (mapCanvasRef.current && typeof mapCanvasRef.current.updatePlayerLayer === 'function') {
      mapCanvasRef.current.updatePlayerLayer({ x: node.x, y: node.y }, false);
    }
    setActiveModalNode(node);
    setActiveModalResult(null);
  };

  const handleCanvasMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const pt = toLogicalCoords(e.clientX, e.clientY);
    if (!pt) {
      setHoveredNodeIndex(null);
      setHoveredNpcId(null);
      return;
    }
    const hitNpc = findHitNpc(pt.x, pt.y);
    if (hitNpc) {
      setHoveredNpcId(hitNpc.id);
      setHoveredNodeIndex(null);
      return;
    }
    setHoveredNpcId(null);
    const hit = findHitNode(pt.x, pt.y);
    setHoveredNodeIndex(hit ? hit.index : null);
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const pt = toLogicalCoords(e.clientX, e.clientY);
    if (!pt) return;
    const hitNpc = findHitNpc(pt.x, pt.y);
    if (hitNpc) {
      openNpcModal(hitNpc);
      return;
    }
    const hit = findHitNode(pt.x, pt.y);
    if (!hit) {
      setRejectedHint('Vị trí trống — chỉ có thể di chuyển tới điểm sự kiện hoặc thổ phỉ trên bản đồ.');
      return;
    }
    openEventModal(hit);
  };

  const handlePickChoice = (eventId: string, choice: StoryChoiceItem, idx: number) => {
    if (activeModalResult) return;
    if (!meetsKarmaRequirement(hiddenKarma, choice.karmaRequirement)) return;
    setCombatDefeatNotice(null);

    const ev = activeModalNode?.event;
    const eventTitle = activeModalNode ? getNodeTitle(activeModalNode) : eventId;

    // Rule 3: Neutral option — strictly 0 rewards & 0 penalties
    if (isNeutralChoice(choice)) {
      const neutralRecord: CompletedEventRecord = {
        choiceId: choice.choiceId || `${eventId}.choice-${idx + 1}`,
        choiceText: choice.text,
        contactEffect: choice.contactEffect || 'avoid',
        outcome:
          choice.outcome ||
          'Ngươi lặng lẽ rời đi, không thu hoạch thêm cơ duyên nào nhưng cũng không chịu bất kỳ tổn hao gì.',
        failed: false,
        isNeutral: true,
        expGained: 0,
        stonesGained: 0,
        equipmentsGained: [],
        statsGained: {},
        hpLossPct: 0,
        hpLostActual: 0,
        karmaShift: 'none',
        karmaDeltaApplied: 0,
      };
      if (onApplyMapEvent) {
        onApplyMapEvent({
          eventId,
          eventTitle,
          failed: false,
          exp: 0,
          spiritStones: 0,
          hpLossPct: 0,
          karmaDelta: 0,
          nextHiddenKarma: hiddenKarma,
          completedRecord: neutralRecord,
        });
      } else {
        setLocalCompletedEvents((prev) => ({ ...prev, [eventId]: neutralRecord }));
      }
      setActiveModalResult(neutralRecord);
      return;
    }

    const rw = choice.rewards || {};
    const requiresWin =
      Boolean(choice.requiresCombat) ||
      Boolean(choice.rewardOnWinOnly) ||
      isCombatGatedEvent(ev);
    const chance = requiresWin ? 1 : typeof choice.chance === 'number' ? choice.chance : 1;
    const failed = chance < 1 && Math.random() > chance;

    let expGained = 0;
    let stonesGained = 0;
    let equipmentsGained: MapEventEquipmentSpec[] = [];
    let statsGained: Record<string, number> = {};
    let hpLossPct = 0;
    let hpFloor = 1;
    let outcomeText = choice.outcome || 'Ngươi ghi nhớ lựa chọn này và tiếp tục hành trình.';
    let nextKarma = hiddenKarma;
    let karmaShift: 'up' | 'down' | 'none' = 'none';

    if (failed && rw.failPenalties) {
      const fp = rw.failPenalties;
      expGained = fp.exp || 0;
      stonesGained = fp.spiritStones || 0;
      hpLossPct = fp.hpLossPct || 0;
      hpFloor = fp.hpFloor || 1;
      outcomeText =
        choice.failOutcome ||
        'Cục diện biến đổi bất ngờ khiến ngươi chịu tổn hao, buộc phải lùi bước điều tức.';
      if (fp.karmaLoss && fp.karmaLoss > 0) {
        nextKarma = applyKarmaDelta(hiddenKarma, -fp.karmaLoss, true);
        karmaShift = 'down';
      }
    } else {
      expGained = rw.exp || 0;
      stonesGained = rw.spiritStones || 0;
      equipmentsGained = rw.equipments || [];
      statsGained = { ...(rw.stats || {}) };

      if (rw.penalties) {
        hpLossPct = rw.penalties.hpLossPct || 0;
        hpFloor = rw.penalties.hpFloor || 1;
        if (typeof rw.penalties.exp === 'number') expGained += rw.penalties.exp;
        if (typeof rw.penalties.spiritStones === 'number') stonesGained += rw.penalties.spiritStones;
        if (rw.penalties.karmaLoss && rw.penalties.karmaLoss > 0) {
          nextKarma = applyKarmaDelta(hiddenKarma, -rw.penalties.karmaLoss, true);
          karmaShift = 'down';
        }
      } else if (rw.karma && rw.karma !== 0) {
        const isLoss = rw.karma < 0;
        nextKarma = applyKarmaDelta(hiddenKarma, rw.karma, isLoss);
        karmaShift = isLoss ? 'down' : 'up';
      }
    }

    const karmaDelta = nextKarma - hiddenKarma;

    const record: CompletedEventRecord = {
      choiceId: choice.choiceId || `${eventId}.choice-${idx + 1}`,
      choiceText: choice.text,
      contactEffect: choice.contactEffect || 'none',
      outcome: outcomeText,
      failed,
      combatRequired: requiresWin,
      expGained,
      stonesGained,
      equipmentsGained,
      statsGained,
      hpLossPct,
      karmaShift,
    };

    const outcomeInput: MapEventOutcomeInput = {
      eventId,
      eventTitle,
      failed,
      exp: expGained,
      spiritStones: stonesGained,
      stats: statsGained,
      equipments: equipmentsGained,
      hpLossPct,
      hpFloor,
      karmaDelta,
      nextHiddenKarma: nextKarma,
      completedRecord: record,
    };

    // Rule 1: Boss, Inheritance & combat-gated Secret Realms strictly require winning combat before granting ANY reward!
    if (requiresWin) {
      const bossFlag = isBossEvent(ev);
      const linkedTimedFeat = !bossFlag
        ? allTimedFeatures.find(
            (f) =>
              f.eventId === eventId ||
              (ev?.inheritanceId && f.kind === 'inheritance' && f.id === ev.inheritanceId) ||
              (ev?.secretRealmId && f.kind === 'secretRealm' && f.id === ev.secretRealmId)
          ) || null
        : null;
      const secretFlag = linkedTimedFeat?.kind === 'secretRealm' || isSecretRealmEvent(ev);
      const enemyTitle = bossFlag
        ? ev?.boss?.name || `Thủ lĩnh ${activeGroup?.name || ''}`
        : secretFlag
          ? `Thủ hộ ${linkedTimedFeat?.name || activeModalNode?.secretRealm?.name || 'Bí cảnh'}`
          : `Thủ hộ ${linkedTimedFeat?.name || activeModalNode?.inheritance?.name || 'Truyền thừa'}`;

      const getFailedTimedUpdate = () => {
        if (!bossFlag && linkedTimedFeat && linkedTimedFeat.disappearOnCombatLoss) {
          const evalNow = evaluateTimedFeature(
            linkedTimedFeat,
            year,
            false,
            failedTimedByKey[linkedTimedFeat.key]
          );
          const isPeriodic =
            linkedTimedFeat.recurrence === 'periodic' && Boolean(evalNow.nextOpenYear);
          return {
            key: linkedTimedFeat.key,
            record: {
              permanent: !isPeriodic,
              failedCycle: evalNow.currentCycle,
            },
          };
        }
        return undefined;
      };

      if (onStartMapCombat) {
        onStartMapCombat({
          enemyType: bossFlag ? 'boss' : 'inheritance',
          group: ev?.group || groupIndex + 1,
          enemyName: enemyTitle,
          rewardExp: expGained,
          rewardStones: stonesGained,
          noFlee: true,
          eventOutcome: outcomeInput,
          getFailedTimedUpdate,
          onVictory: (summary) => {
            const finalRecord: CompletedEventRecord = summary
              ? {
                  ...record,
                  expGained: summary.expActual,
                  stonesGained: summary.stonesActual,
                  hpLostActual: summary.hpLostActual,
                  karmaDeltaApplied: summary.karmaDeltaApplied,
                  breakthroughs: summary.breakthroughs,
                }
              : record;
            if (typeof mapHiddenKarma !== 'number') setLocalHiddenKarma(nextKarma);
            if (!mapCompletedEvents) {
              setLocalCompletedEvents((prev) => ({
                ...prev,
                [eventId]: finalRecord,
              }));
            }
            setActiveModalResult(finalRecord);
          },
          onDefeat: () => {
            if (!bossFlag && linkedTimedFeat && linkedTimedFeat.disappearOnCombatLoss) {
              const evalNow = evaluateTimedFeature(
                linkedTimedFeat,
                year,
                false,
                failedTimedByKey[linkedTimedFeat.key]
              );
              const isPeriodic =
                linkedTimedFeat.recurrence === 'periodic' && Boolean(evalNow.nextOpenYear);
              const kindLabel = linkedTimedFeat.kind === 'secretRealm' ? 'Bí cảnh' : 'Truyền thừa';
              const failRec: FailedTimedRecord = {
                permanent: !isPeriodic,
                failedCycle: evalNow.currentCycle,
              };
              if (!mapFailedTimedByKey) {
                setLocalFailedTimedByKey((prev) => ({
                  ...prev,
                  [linkedTimedFeat.key]: failRec,
                }));
              } else {
                onRecordMapTimedFail?.(linkedTimedFeat.key, failRec);
              }
              closeModal();
              setYearTransitionNotice(
                isPeriodic
                  ? `Bại trận tại ${kindLabel} ${linkedTimedFeat.name} — đã khép lại (mở lại năm ${evalNow.nextOpenYear}).`
                  : `Bại trận tại ${kindLabel} ${linkedTimedFeat.name} — đã biến mất vĩnh viễn.`
              );
              return;
            }
            setCombatDefeatNotice(
              bossFlag
                ? 'Ngươi đã bại trận trước Thủ lĩnh — không nhận được bất kỳ phần thưởng nào.'
                : 'Ngươi đã bại trận — không nhận được bất kỳ phần thưởng nào.'
            );
          },
        });
        return;
      }

      // Fallback when no battle callback is attached: route to matched roguelike combat node (never grant free reward)
      const fallbackBattle = findMatchingRoguelikeBattleNode(bossFlag ? 'boss' : 'inheritance');
      if (fallbackBattle) {
        closeModal();
        onSelectNode(fallbackBattle.id);
        return;
      }
      setCombatDefeatNotice('Sự kiện này bắt buộc phải chiến đấu thắng mới nhận được phần thưởng.');
      return;
    }

    // Non-combat choice: apply rewards / penalties immediately to character state
    if (onApplyMapEvent) {
      const summary = onApplyMapEvent(outcomeInput);
      const finalRecord: CompletedEventRecord = {
        ...record,
        expGained: summary.expActual,
        stonesGained: summary.stonesActual,
        hpLostActual: summary.hpLostActual,
        karmaDeltaApplied: summary.karmaDeltaApplied,
        breakthroughs: summary.breakthroughs,
      };
      setActiveModalResult(finalRecord);
    } else {
      setLocalHiddenKarma(nextKarma);
      setActiveModalResult(record);
      setLocalCompletedEvents((prev) => ({
        ...prev,
        [eventId]: record,
      }));
    }
  };

  const handleChallengeNpc = (npc: NpcSpawn) => {
    if (npc.defeated) return;
    if (onStartMapCombat) {
      onStartMapCombat({
        enemyType: npc.rank === 'elite' ? 'npc_elite' : 'npc_normal',
        group: npc.group,
        enemyName: `${npc.name} (Lv.${npc.level})`,
        rewardExp: npc.expReward,
        rewardStones: npc.stoneReward,
        noFlee: false,
        npcVictory: {
          npcKey,
          npcId: npc.id,
          fallbackList: currentNpcs,
        },
        onVictory: (summary) => {
          const gainedExp = summary ? summary.expActual : npc.expReward;
          const gainedStones = summary ? summary.stonesActual : npc.stoneReward;
          if (!mapNpcsByGroup) {
            setLocalNpcsByGroup((prev) => {
              const list = prev[npcKey] || currentNpcs;
              return {
                ...prev,
                [npcKey]: list.map((it) => (it.id === npc.id ? { ...it, defeated: true } : it)),
              };
            });
          }
          setNpcFarmExp((v) => v + gainedExp);
          setNpcFarmStones((v) => v + gainedStones);
          setActiveNpcModal(null);
          const breakNote =
            summary && summary.breakthroughs.length > 0
              ? ` · ${summary.breakthroughs.join(' ')}`
              : '';
          setRejectedHint(
            `Hạ gục ${npc.name}: +${gainedExp} EXP, +${gainedStones} Linh thạch${breakNote}.`
          );
        },
        onDefeat: () => {
          setActiveNpcModal(null);
          setRejectedHint(`Không thắng được ${npc.name} — không nhận EXP/linh thạch.`);
        },
      });
      return;
    }
    const fallbackNode =
      nodes.find((n) => n.type === (npc.rank === 'elite' ? 'elite' : 'battle')) ||
      nodes.find((n) => n.type === 'battle');
    if (fallbackNode) {
      setActiveNpcModal(null);
      onSelectNode(fallbackNode.id);
    }
  };

  const findMatchingRoguelikeBattleNode = (visualType: string): MapNode | null => {
    if (visualType === 'boss') {
      return nodes.find((n) => n.type === 'boss') || nodes.find((n) => n.type === 'elite' || n.type === 'battle') || null;
    }
    if (visualType === 'inheritance') {
      return nodes.find((n) => n.type === 'elite' || n.type === 'battle') || null;
    }
    if (visualType === 'battle') {
      return nodes.find((n) => n.type === 'battle' || n.type === 'elite') || null;
    }
    if (visualType === 'dungeon' || visualType === 'secretRealm') {
      return nodes.find((n) => n.type === 'bicanh') || nodes.find((n) => n.type === 'battle') || null;
    }
    return null;
  };

  const hoveredNode =
    hoveredNodeIndex !== null
      ? eventNodes.find((n) => n.index === hoveredNodeIndex) || null
      : null;

  const hoveredNpc =
    hoveredNpcId !== null
      ? currentNpcs.find((n) => n.id === hoveredNpcId && !n.defeated) || null
      : null;
  const hoveredNpcPos = hoveredNpc ? getBanditLogicalPos(hoveredNpc) : null;

  const matchedCombatNode = activeModalNode
    ? findMatchingRoguelikeBattleNode(activeModalNode.visualType)
    : null;

  const modalEventLockedByKarma = activeModalNode
    ? !meetsKarmaRequirement(hiddenKarma, activeModalNode.event.karmaRequirement)
    : false;

  const resultStatEntries = activeModalResult ? Object.entries(activeModalResult.statsGained) : [];

  return (
    <div className="space-y-3">
      {/* Group header & selector */}
      <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-paper-line/80">
        <div className="min-w-0 space-y-1 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-ink-800">
            <span className="font-semibold text-gold tabular-nums">
              Map {activeGroup?.group ?? groupIndex + 1}/{groups.length}
            </span>
            {activeGroup?.realm && (
              <>
                <span aria-hidden="true">·</span>
                <span>{activeGroup.realm}</span>
              </>
            )}
            {activeGroup?.chapterRange && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tab text-ink-800/75">
                  Ch.{activeGroup.chapterRange[0]}–{activeGroup.chapterRange[1]}
                </span>
              </>
            )}
          </div>
          <h2 className="font-display text-lg sm:text-xl font-bold text-ink-950">
            {activeGroup?.name || 'Bản đồ thế giới'}
          </h2>
          {activeGroup?.playerSummary && (
            <p className="text-xs text-ink-800 leading-relaxed max-w-2xl">
              {activeGroup.playerSummary}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setGroupIndex((i) => Math.max(0, i - 1))}
            disabled={groupIndex <= 0}
            className="h-9 w-9 rounded-[3px] border border-paper-line bg-paper-canvas hover:bg-paper-hover disabled:opacity-35 flex items-center justify-center cursor-pointer"
            title="Map trước"
          >
            <ChevronLeft className="w-4 h-4 text-ink-950" />
          </button>
          <select
            aria-label="Chọn khu vực bản đồ"
            value={groupIndex}
            onChange={(e) => setGroupIndex(Number(e.target.value))}
            className="h-9 px-2.5 rounded-[3px] border border-paper-line bg-paper-canvas text-xs text-ink-950 font-medium focus:border-gold focus:outline-none cursor-pointer max-w-[210px]"
          >
            {groups.map((g, idx) => (
              <option key={g.group} value={idx}>
                {g.group}. {g.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setGroupIndex((i) => Math.min(groups.length - 1, i + 1))}
            disabled={groupIndex >= groups.length - 1}
            className="h-9 w-9 rounded-[3px] border border-paper-line bg-paper-canvas hover:bg-paper-hover disabled:opacity-35 flex items-center justify-center cursor-pointer"
            title="Map kế tiếp"
          >
            <ChevronRight className="w-4 h-4 text-ink-950" />
          </button>

          <button
            type="button"
            onClick={() => setGroupByLocation((v) => !v)}
            className={`h-9 px-2.5 rounded-[3px] border text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
              groupByLocation
                ? 'bg-paper-muted border-gold text-ink-950'
                : 'bg-paper-canvas border-paper-line text-ink-800 hover:bg-paper-hover'
            }`}
            title="Phân bố sự kiện theo cụm"
          >
            <Layers className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Theo vùng</span>
          </button>

          <button
            type="button"
            onClick={() => setShowTerritories((v) => !v)}
            disabled={!groupByLocation}
            className={`h-9 px-2.5 rounded-[3px] border text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors disabled:opacity-35 whitespace-nowrap shrink-0 ${
              showTerritories && groupByLocation
                ? 'bg-paper-muted border-gold text-ink-950'
                : 'bg-paper-canvas border-paper-line text-ink-800 hover:bg-paper-hover'
            }`}
            title="Hiện/ẩn lớp mặt nạ vùng ngầm để kiểm thử"
          >
            {showTerritories && groupByLocation ? (
              <Eye className="w-3.5 h-3.5" />
            ) : (
              <EyeOff className="w-3.5 h-3.5" />
            )}
            <span className="hidden sm:inline">Vùng</span>
          </button>
          <button
            type="button"
            onClick={handleSkipYear}
            className="h-9 px-3 rounded-[3px] border border-gold bg-gold hover:brightness-95 text-[#FAF6EC] text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-all whitespace-nowrap shrink-0 shadow-[0_1px_4px_rgba(36,38,34,0.12)]"
            title="Sang năm tiếp theo (+1 tuổi): làm mới 1–3 quái NPC và cập nhật cửa sổ Bí cảnh / Truyền thừa trên bản đồ"
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Năm tiếp theo</span>
            <ChevronRight className="w-3.5 h-3.5 -ml-0.5" />
          </button>
        </div>
      </div>

      {/* Subtle unboxed status line (karma stays strictly hidden) */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-800 px-0.5">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <Compass className="w-3.5 h-3.5 text-gold shrink-0" />
          <span className="font-mono-tab font-semibold text-ink-950">
            Năm {year}
            {typeof playerAge === 'number' && typeof playerMaxLifespan === 'number'
              ? ` · Tuổi ${playerAge}/${playerMaxLifespan}`
              : ''}
          </span>
          <span aria-hidden="true" className="text-ink-800/50">·</span>
          <span>Quan hệ với {CANON_NAME}:</span>
          <strong className={relationship.toneClass}>{relationship.label}</strong>
          <span aria-hidden="true" className="text-ink-800/50">·</span>
          <span className="text-ink-800/80">{relationship.detail}</span>
        </div>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono-tab text-ink-800/85 tabular-nums">
          <span>
            Cấp {typeof playerLevel === 'number' ? playerLevel : storyProgress.level}/100
          </span>
          <span aria-hidden="true" className="text-ink-800/45">·</span>
          <span>
            EXP {typeof playerExp === 'number' ? playerExp : storyProgress.totalExp}
            {typeof playerNextRealmExp === 'number'
              ? `/${playerNextRealmExp}`
              : typeof playerExp === 'number'
                ? ''
                : `/${storyProgress.nextTotalExp}`}
          </span>
          <span aria-hidden="true" className="text-ink-800/45">·</span>
          <span>{typeof playerStones === 'number' ? playerStones : storyProgress.totalStones} Đá</span>
          <span aria-hidden="true" className="text-ink-800/45">·</span>
          <span>
            {typeof playerEquipmentCount === 'number'
              ? playerEquipmentCount
              : storyProgress.totalEquipments}{' '}
            Trang bị
          </span>
          <span aria-hidden="true" className="text-ink-800/45">·</span>
          <span>
            {Object.keys(completedEvents).length}/{storyJson.events?.length || 0} sự kiện
          </span>
        </div>
      </div>

      {/* Annual world transition summary banner */}
      {yearTransitionNotice && (
        <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-[3px] border border-gold/55 bg-paper-muted/75 text-xs text-ink-950">
          <div className="flex items-center gap-2 min-w-0">
            <Calendar className="w-3.5 h-3.5 text-gold shrink-0" />
            <span className="truncate sm:whitespace-normal">{yearTransitionNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setYearTransitionNotice(null)}
            aria-label="Đóng thông báo sang năm"
            className="p-0.5 text-ink-800/70 hover:text-ink-950 cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main parchment canvas locked strictly to canvasDims aspect ratio */}
      <div
        style={{ aspectRatio: `${canvasDims.width} / ${canvasDims.height}` }}
        className={`relative w-full overflow-hidden rounded-[4px] border border-gold/55 bg-[#F4EAD2] shadow-[0_6px_20px_rgba(36,38,34,0.09)] ${
          hoveredNode || hoveredNpc ? 'cursor-pointer' : 'cursor-default'
        }`}
        onMouseMove={handleCanvasMove}
        onMouseLeave={() => {
          setHoveredNodeIndex(null);
          setHoveredNpcId(null);
        }}
        onClick={handleCanvasClick}
      >
        <div ref={hostRef} className="w-full h-full flex items-center justify-center">
          {!scriptReady && (
            <span className="text-xs text-ink-800">
              Đang dựng bản đồ khu vực…
            </span>
          )}
        </div>

        {/* Optional debug overlay showing territories mask */}
        <div ref={overlayRef} className="pointer-events-none absolute inset-0" />

        {/* Subtle ring indicator for hovered event node */}
        {scriptReady && hoveredNode && (
          <div
            style={{
              left: `${(hoveredNode.x / canvasDims.width) * 100}%`,
              top: `${(hoveredNode.y / canvasDims.height) * 100}%`,
            }}
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
          >
            <div className="w-10 h-10 rounded-full border-2 border-gold bg-gold/10 transition-transform duration-150" />
          </div>
        )}

        {/* Subtle ring indicator for hovered canvas bandit marker */}
        {scriptReady && hoveredNpc && hoveredNpcPos && (
          <div
            style={{
              left: `${(hoveredNpcPos.x / canvasDims.width) * 100}%`,
              top: `${(hoveredNpcPos.hitY / canvasDims.height) * 100}%`,
            }}
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
          >
            <div className="w-12 h-12 rounded-full border-2 border-[#8F2424] bg-[#8F2424]/10 transition-transform duration-150" />
          </div>
        )}

        {/* Floating hover tooltip for event node (no place names, no reward spoilers) */}
        {scriptReady && hoveredNode && (
          <div
            style={{
              left: `${Math.max(14, Math.min(86, (hoveredNode.x / canvasDims.width) * 100))}%`,
              top: `${Math.max(12, (hoveredNode.hitY / canvasDims.height) * 100 - 4)}%`,
            }}
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-full z-10 max-w-[260px] px-3 py-2 rounded-[3px] bg-[#1F1C16]/95 border border-gold/65 text-[#FAF5E8] shadow-[0_6px_16px_rgba(0,0,0,0.3)]"
          >
            <div className="text-[11px] font-medium text-[#E6C574]">
              {getVisualMeta(hoveredNode.visualType).label}
            </div>
            <div className="text-xs font-semibold leading-snug mt-0.5 line-clamp-2">
              {getNodeTitle(hoveredNode)}
            </div>
            <div className="text-[11px] text-[#FAF5E8]/75 mt-0.5">
              {getPresenceLabel(hoveredNode.event.protagonistPresence)}
            </div>
          </div>
        )}

        {/* Floating hover tooltip for canvas bandit marker */}
        {scriptReady && hoveredNpc && hoveredNpcPos && (
          <div
            style={{
              left: `${Math.max(14, Math.min(86, (hoveredNpcPos.x / canvasDims.width) * 100))}%`,
              top: `${Math.max(12, (hoveredNpcPos.hitY / canvasDims.height) * 100 - 4)}%`,
            }}
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-full z-10 max-w-[240px] px-3 py-2 rounded-[3px] bg-[#1F1C16]/95 border border-[#C98574]/75 text-[#FAF5E8] shadow-[0_6px_16px_rgba(0,0,0,0.3)]"
          >
            <div className="text-[11px] font-medium text-[#E6C574]">
              {hoveredNpc.rank === 'elite' ? 'Thổ phỉ Tinh anh' : 'Thổ phỉ'}
            </div>
            <div className="text-xs font-semibold leading-snug mt-0.5">
              {hoveredNpc.name} (Lv.{hoveredNpc.level})
            </div>
            <div className="text-[11px] text-[#FAF5E8]/75 mt-0.5">
              Nhấn để khiêu chiến
            </div>
          </div>
        )}
      </div>

      {/* Status / hover feedback bar (no place names) */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-800 px-0.5">
        <span className="min-w-0 truncate">
          {hoveredNpc
            ? `${hoveredNpc.rank === 'elite' ? 'Thổ phỉ Tinh anh' : 'Thổ phỉ'}: ${hoveredNpc.name} (Lv.${hoveredNpc.level})`
            : hoveredNode
              ? `${getVisualMeta(hoveredNode.visualType).label}: ${getNodeTitle(hoveredNode)}`
              : rejectedHint
                ? rejectedHint
                : eventNodes.length === 0
                  ? 'Đã hoàn thành toàn bộ sự kiện ở khu vực này.'
                  : 'Nhấn vào biểu tượng trên bản đồ (sự kiện / thổ phỉ) để tương tác.'}
        </span>
        <span className="font-mono-tab text-ink-800/80 shrink-0 tabular-nums">
          {eventNodes.length} sự kiện còn lại
        </span>
      </div>

      {/* Active Secret Realms & Inheritances in this region (disappeared/upcoming/expired are hidden) */}
      {currentGroupTimedFeatures.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
          {currentGroupTimedFeatures.map((feat) => {
            const isLastYear = year === feat.windowEndYear;
            const kindLabel = feat.kind === 'secretRealm' ? 'Bí cảnh' : 'Truyền thừa';
            const statusText = isLastYear
              ? `Năm cuối (${feat.windowStartYear}–${feat.windowEndYear})`
              : `Đang mở (${feat.windowStartYear}–${feat.windowEndYear})`;
            const linkedNode = feat.eventId
              ? eventNodes.find((n) => n.event.eventId === feat.eventId) || null
              : null;
            return (
              <button
                key={`${feat.kind}-${feat.id}`}
                type="button"
                disabled={!linkedNode}
                onClick={() => linkedNode && openEventModal(linkedNode)}
                className={`px-3 py-2 rounded-[3px] border text-left transition-colors flex items-center justify-between gap-2 ${
                  feat.kind === 'secretRealm'
                    ? 'bg-[#F5EFF8] border-[#5C2D7A]/45 hover:border-[#5C2D7A] cursor-pointer'
                    : 'bg-[#FAF3E6] border-[#8A5A1A]/45 hover:border-[#8A5A1A] cursor-pointer'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[11px]">
                    <span
                      className={`font-semibold ${
                        feat.kind === 'secretRealm' ? 'text-[#5C2D7A]' : 'text-[#8A5A1A]'
                      }`}
                    >
                      {kindLabel}
                    </span>
                    <span aria-hidden="true" className="text-ink-800/40">·</span>
                    <span className="text-ink-800/75 truncate">{feat.name}</span>
                  </div>
                </div>
                <span
                  className={`text-[10px] font-mono-tab font-semibold shrink-0 ${
                    isLastYear ? 'text-[#9E322B]' : POSITIVE_TEXT_CLASS
                  }`}
                >
                  {statusText}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Farmable bandits spawned this year (1–3 rendered on canvas as type: 'bandit') */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 pt-1">
        {currentNpcs.map((npc) => (
          <button
            key={npc.id}
            type="button"
            disabled={npc.defeated}
            onClick={() => openNpcModal(npc)}
            onMouseEnter={() => !npc.defeated && setHoveredNpcId(npc.id)}
            onMouseLeave={() => setHoveredNpcId(null)}
            className={`px-3 py-2 rounded-[3px] border text-left transition-colors flex items-center justify-between gap-2 ${
              npc.defeated
                ? 'bg-paper-card/55 border-paper-line/55 text-ink-800/55 cursor-default'
                : 'bg-paper-canvas border-[#6E4C2E]/45 hover:border-[#6E4C2E] hover:bg-paper-muted/60 cursor-pointer'
            }`}
          >
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px]">
                <Swords className={`w-3 h-3 shrink-0 ${npc.defeated ? 'text-ink-800/45' : 'text-[#6E4C2E]'}`} />
                <span className={`font-semibold ${npc.defeated ? 'text-ink-800/55' : 'text-[#6E4C2E]'}`}>
                  {npc.rank === 'elite' ? 'Thổ phỉ Tinh anh' : 'Thổ phỉ'} · Lv.{npc.level}
                </span>
              </div>
              <div className={`text-xs font-medium truncate mt-0.5 ${npc.defeated ? 'line-through text-ink-800/55' : 'text-ink-950'}`}>
                {npc.name}
              </div>
            </div>
            {npc.defeated && (
              <span className="text-[10px] font-mono-tab text-ink-800/75 shrink-0">
                Đã dẹp
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Clickable list of remaining (incomplete) events in this group (no place names) */}
      {eventNodes.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
          {eventNodes.map((node) => {
            const meta = getVisualMeta(node.visualType);
            const isSelected = activeModalNode?.event.eventId === node.event.eventId;
            return (
              <button
                key={`${node.event.eventId}-${node.index}`}
                type="button"
                onClick={() => openEventModal(node)}
                onMouseEnter={() => setHoveredNodeIndex(node.index)}
                onMouseLeave={() => setHoveredNodeIndex(null)}
                className={`px-3 py-2.5 rounded-[3px] border text-left transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                  isSelected
                    ? 'bg-paper-muted border-gold'
                    : 'bg-paper-canvas border-paper-line hover:border-gold/60 hover:bg-paper-muted/60'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[11px] text-ink-800/80">
                    <span className={`font-semibold ${meta.textClass}`}>
                      {meta.label}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{getEventKindLabel(node.event.kind)}</span>
                  </div>
                  <div className="text-xs font-medium text-ink-950 truncate mt-0.5">
                    {getNodeTitle(node)}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Event Choice & Resolution Modal */}
      {activeModalNode && (
        <div
          className="fixed inset-0 z-50 bg-[#1B1813]/60 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="event-modal-title"
            className="relative w-full max-w-xl max-h-[88vh] flex flex-col bg-paper-canvas border border-gold/65 rounded-[4px] shadow-[0_16px_48px_rgba(20,16,12,0.38)] overflow-hidden"
          >
            {/* Sticky Modal Header (no place names) */}
            <div className="flex items-start justify-between gap-3 px-4 py-3.5 sm:px-5 border-b border-paper-line/80 bg-paper-card shrink-0">
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-ink-800">
                  <span className={`font-semibold ${getVisualMeta(activeModalNode.visualType).textClass}`}>
                    {getVisualMeta(activeModalNode.visualType).label}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{getEventKindLabel(activeModalNode.event.kind)}</span>
                  <span aria-hidden="true">·</span>
                  <span>{getPresenceLabel(activeModalNode.event.protagonistPresence)}</span>
                </div>
                <h3
                  id="event-modal-title"
                  className="font-display text-base sm:text-lg font-bold text-ink-950 leading-snug"
                >
                  {getNodeTitle(activeModalNode)}
                </h3>
                {activeModalNode.event.playerPerspective && (
                  <p className="text-xs text-ink-800/85 italic">
                    {activeModalNode.event.playerPerspective}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={closeModal}
                className="w-8 h-8 rounded-[3px] border border-paper-line bg-paper-canvas hover:bg-paper-hover flex items-center justify-center cursor-pointer shrink-0"
                aria-label="Đóng"
              >
                <X className="w-4 h-4 text-ink-800" />
              </button>
            </div>

            {/* Scrollable Modal Body */}
            <div
              ref={modalBodyRef}
              className="overflow-y-auto px-4 py-4 sm:px-5 sm:py-4 space-y-3.5"
            >
              {activeModalNode.event.text && (
                <p className="text-sm text-ink-900 leading-relaxed max-w-[70ch]">
                  {activeModalNode.event.text}
                </p>
              )}

              {activeModalNode.secretRealm?.description && (
                <div className="text-xs text-[#5C2D7A] pt-2 border-t border-paper-line/60 flex items-start gap-2">
                  <Sparkles className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                  <span>
                    <strong>Bí cảnh {activeModalNode.secretRealm.name}:</strong>{' '}
                    {activeModalNode.secretRealm.description}
                  </span>
                </div>
              )}

              {activeModalNode.inheritance?.description && (
                <div className="text-xs text-[#8A5A1A] pt-2 border-t border-paper-line/60 flex items-start gap-2">
                  <BookOpen className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                  <span>
                    <strong>Truyền thừa {activeModalNode.inheritance.name}:</strong>{' '}
                    {activeModalNode.inheritance.description}
                  </span>
                </div>
              )}

              {/* Characters only — rewards are strictly hidden before choosing */}
              {activeModalNode.event.characterIds && activeModalNode.event.characterIds.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 text-xs text-ink-800 pt-2 border-t border-paper-line/70">
                  <Users className="w-3.5 h-3.5 text-steel shrink-0" />
                  <span>
                    {activeModalNode.event.characterIds
                      .map((cid) => charactersById[cid]?.name || cid)
                      .join(' · ')}
                  </span>
                </div>
              )}

              {modalEventLockedByKarma && (
                <div className="flex items-start gap-2 text-xs text-[#7A2A1E] pt-2 border-t border-paper-line/70">
                  <Lock className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                  <span>
                    {activeModalNode.event.karmaRequirement?.label ||
                      'Nhân quả chưa phù hợp với cơ duyên này.'}
                  </span>
                </div>
              )}

              {/* Choices: compact rows, strictly hiding rewards / penalties / probabilities / tags before click */}
              {activeModalNode.event.choices && activeModalNode.event.choices.length > 0 && (
                <div className="space-y-1.5 pt-2 border-t border-paper-line/70">
                  {activeModalNode.event.choices.map((ch, idx) => {
                    const choiceKey = ch.choiceId || `${activeModalNode.event.eventId}.choice-${idx + 1}`;
                    const picked = activeModalResult?.choiceId === choiceKey;
                    const lockedByKarma =
                      modalEventLockedByKarma ||
                      !meetsKarmaRequirement(hiddenKarma, ch.karmaRequirement);
                    const disabled = Boolean(activeModalResult) || lockedByKarma;

                    return (
                      <button
                        key={choiceKey}
                        type="button"
                        disabled={disabled}
                        onClick={() => handlePickChoice(activeModalNode.event.eventId, ch, idx)}
                        className={`w-full py-2.5 px-3.5 rounded-[3px] border text-left transition-colors ${
                          picked
                            ? 'bg-paper-muted border-gold text-ink-950 cursor-default'
                            : lockedByKarma
                              ? 'bg-paper-card/60 border-paper-line/60 text-ink-800/55 cursor-not-allowed'
                              : activeModalResult
                                ? 'bg-paper-card/60 border-paper-line/60 text-ink-800/60 cursor-default'
                                : 'bg-paper-card border-paper-line hover:border-gold hover:bg-paper-muted/70 text-ink-950 cursor-pointer'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2.5">
                          <span className={`min-w-0 text-xs sm:text-sm ${picked ? 'font-semibold' : 'font-medium'}`}>
                            {ch.text}
                          </span>
                          {picked && <CheckCircle2 className="w-4 h-4 text-jade shrink-0 mt-0.5" />}
                          {!picked && lockedByKarma && (
                            <Lock className="w-3.5 h-3.5 text-ink-800/55 shrink-0 mt-0.5" />
                          )}
                        </div>
                        {lockedByKarma && !activeModalResult && (
                          <div className="text-[11px] text-ink-800/65 mt-1">
                            {ch.karmaRequirement?.label || 'Nhân quả chưa phù hợp.'}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Combat defeat notice (0 rewards granted) */}
              {combatDefeatNotice && !activeModalResult && (
                <div className={`flex items-start gap-2 text-xs ${NEGATIVE_TEXT_CLASS} bg-[#9E322B]/[0.08] border border-[#9E322B]/35 rounded-[3px] px-3 py-2`}>
                  <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                  <span>{combatDefeatNotice}</span>
                </div>
              )}

              {/* Optional bridge note for non-gated combat nodes (shown before choice finishes) */}
              {!activeModalResult &&
                matchedCombatNode &&
                !isCombatGatedEvent(activeModalNode.event) && (
                  <div className="pt-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        closeModal();
                        onSelectNode(matchedCombatNode.id);
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[3px] bg-crimson hover:bg-crimson-hover text-paper-card text-xs font-semibold cursor-pointer whitespace-nowrap"
                    >
                      <Swords className="w-3.5 h-3.5" />
                      <span>Đấu thử ({matchedCombatNode.label})</span>
                    </button>
                  </div>
                )}

              {/* Reward / Penalty Result Section — revealed at bottom of modal after choosing & auto-scrolled into view */}
              {activeModalResult && (
                <div
                  ref={resultSectionRef}
                  className="pt-3 mt-1 border-t border-gold/65 space-y-2.5"
                >
                  <div className="flex items-start gap-2">
                    {activeModalResult.failed ? (
                      <AlertTriangle className={`w-4 h-4 mt-0.5 shrink-0 ${NEGATIVE_TEXT_CLASS}`} />
                    ) : (
                      <CheckCircle2 className={`w-4 h-4 mt-0.5 shrink-0 ${POSITIVE_TEXT_CLASS}`} />
                    )}
                    <div className="min-w-0 space-y-1">
                      <div
                        className={`text-xs font-semibold ${
                          activeModalResult.failed ? NEGATIVE_TEXT_CLASS : POSITIVE_TEXT_CLASS
                        }`}
                      >
                        {activeModalResult.failed ? 'Biến cố' : 'Kết quả'} ·{' '}
                        {getContactEffectLabel(activeModalResult.contactEffect)}
                      </div>
                      <p className="text-xs sm:text-sm text-ink-900 leading-relaxed">
                        {activeModalResult.outcome}
                      </p>
                    </div>
                  </div>

                  {/* Rewards gained */}
                  {(activeModalResult.expGained > 0 ||
                    activeModalResult.stonesGained > 0 ||
                    resultStatEntries.some(([, v]) => v > 0) ||
                    activeModalResult.equipmentsGained.length > 0 ||
                    activeModalResult.karmaShift === 'up' ||
                    (activeModalResult.breakthroughs && activeModalResult.breakthroughs.length > 0)) && (
                    <div className={`text-xs ${POSITIVE_TEXT_CLASS} bg-[#2D6340]/[0.07] border border-[#2D6340]/25 rounded-[3px] px-3 py-2 space-y-1`}>
                      <div className="font-semibold">Thu hoạch:</div>
                      <div className="flex flex-wrap gap-x-3 gap-y-0.5 font-mono-tab font-medium">
                        {activeModalResult.expGained > 0 && (
                          <span>+{activeModalResult.expGained} EXP</span>
                        )}
                        {activeModalResult.stonesGained > 0 && (
                          <span>+{activeModalResult.stonesGained} Linh thạch</span>
                        )}
                        {resultStatEntries
                          .filter(([, v]) => v > 0)
                          .map(([k, v]) => (
                            <span key={k} className={POSITIVE_TEXT_CLASS}>
                              +{v} {STAT_VI_LABELS[k] || k}
                            </span>
                          ))}
                        {activeModalResult.equipmentsGained.map((eq) => (
                          <span key={eq.itemId}>Trang bị: {eq.name} (đã vào túi)</span>
                        ))}
                        {(activeModalResult.karmaShift === 'up' ||
                          (activeModalResult.karmaDeltaApplied ?? 0) > 0) && (
                          <span>
                            Đạo tâm chính khí khởi sắc
                            {(activeModalResult.karmaDeltaApplied ?? 0) > 0
                              ? ` (NQ +${activeModalResult.karmaDeltaApplied})`
                              : ''}
                          </span>
                        )}
                      </div>
                      {activeModalResult.breakthroughs &&
                        activeModalResult.breakthroughs.length > 0 && (
                          <div className="font-semibold text-gold pt-0.5">
                            {activeModalResult.breakthroughs.join(' ')}
                          </div>
                        )}
                    </div>
                  )}

                  {/* Neutral result notice (no reward, no penalty) */}
                  {activeModalResult.isNeutral && (
                    <div className="text-xs text-ink-800 bg-paper-muted/75 border border-paper-line rounded-[3px] px-3 py-2">
                      Bình an vô sự — không thu hoạch thêm, cũng không tổn hao gì.
                    </div>
                  )}

                  {/* Penalties suffered */}
                  {!activeModalResult.isNeutral &&
                    (activeModalResult.hpLossPct > 0 ||
                      (activeModalResult.hpLostActual ?? 0) > 0 ||
                      activeModalResult.expGained < 0 ||
                      activeModalResult.stonesGained < 0 ||
                      resultStatEntries.some(([, v]) => v < 0) ||
                      activeModalResult.karmaShift === 'down' ||
                      (activeModalResult.karmaDeltaApplied ?? 0) < 0) && (
                      <div className={`text-xs ${NEGATIVE_TEXT_CLASS} bg-[#9E322B]/[0.07] border border-[#9E322B]/25 rounded-[3px] px-3 py-2 space-y-1`}>
                        <div className="font-semibold">Tổn hao / Hình phạt:</div>
                        <div className="flex flex-wrap gap-x-3 gap-y-0.5 font-mono-tab font-medium">
                          {(activeModalResult.hpLossPct > 0 ||
                            (activeModalResult.hpLostActual ?? 0) > 0) && (
                            <span>
                              {(activeModalResult.hpLostActual ?? 0) > 0
                                ? `-${activeModalResult.hpLostActual} HP (-${activeModalResult.hpLossPct}% Sinh lực, tối thiểu 1 HP)`
                                : `-${activeModalResult.hpLossPct}% Sinh lực (tối thiểu 1 HP)`}
                            </span>
                          )}
                          {activeModalResult.expGained < 0 && (
                            <span>{activeModalResult.expGained} EXP</span>
                          )}
                          {activeModalResult.stonesGained < 0 && (
                            <span>{activeModalResult.stonesGained} Linh thạch</span>
                          )}
                          {resultStatEntries
                            .filter(([, v]) => v < 0)
                            .map(([k, v]) => (
                              <span key={k}>
                                {v} {STAT_VI_LABELS[k] || k}
                              </span>
                            ))}
                          {(activeModalResult.karmaShift === 'down' ||
                            (activeModalResult.karmaDeltaApplied ?? 0) < 0) && (
                            <span>
                              Đạo tâm nhiễm tạp, sát ý tăng lên
                              {(activeModalResult.karmaDeltaApplied ?? 0) < 0
                                ? ` (NQ ${activeModalResult.karmaDeltaApplied})`
                                : ''}
                            </span>
                          )}
                        </div>
                      </div>
                    )}

                  <div className="pt-1 flex justify-end">
                    <button
                      type="button"
                      onClick={closeModal}
                      className="px-5 py-2 rounded-[3px] bg-gold hover:bg-gold/90 text-[#1B1813] text-xs sm:text-sm font-semibold cursor-pointer transition-colors"
                    >
                      Tiếp tục
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* NPC Farm Combat Modal */}
      {activeNpcModal && (
        <div
          className="fixed inset-0 z-50 bg-[#1B1813]/60 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveNpcModal(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md bg-paper-canvas border border-gold/65 rounded-[4px] shadow-[0_16px_48px_rgba(20,16,12,0.38)] overflow-hidden"
          >
            <div className="flex items-start justify-between gap-3 px-4 py-3.5 border-b border-paper-line/80 bg-paper-card">
              <div className="space-y-0.5 min-w-0">
                <div className="text-xs font-semibold text-[#6E4C2E]">
                  {activeNpcModal.rank === 'elite' ? 'Thổ phỉ Tinh anh' : 'Thổ phỉ'} · Năm {year}
                </div>
                <h3 className="font-display text-base sm:text-lg font-bold text-ink-950">
                  {activeNpcModal.name} (Lv.{activeNpcModal.level})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveNpcModal(null)}
                className="w-8 h-8 rounded-[3px] border border-paper-line bg-paper-canvas hover:bg-paper-hover flex items-center justify-center cursor-pointer shrink-0"
                aria-label="Đóng"
              >
                <X className="w-4 h-4 text-ink-800" />
              </button>
            </div>
            <div className="p-4 space-y-3.5 text-sm text-ink-900">
              <p className="text-xs sm:text-sm leading-relaxed">
                Đám thổ phỉ / yêu tu đang hoành hành tại khu vực.
              </p>
              <div className="p-2.5 bg-paper-card rounded-[3px] border border-paper-line flex items-center justify-between text-xs font-mono-tab">
                <div>
                  <span className="text-ink-800">Tu vi ngươi: </span>
                  <strong className="text-gold font-bold">
                    Cấp {typeof playerLevel === 'number' ? playerLevel : storyProgress.level}/100
                  </strong>
                </div>
                <span className="text-ink-800/40 font-bold">VS</span>
                <div>
                  <span className="text-ink-800">Đối thủ: </span>
                  <strong
                    className={
                      activeNpcModal.level >
                      (typeof playerLevel === 'number' ? playerLevel : storyProgress.level)
                        ? 'text-[#A83232] font-bold'
                        : 'text-jade font-bold'
                    }
                  >
                    Cấp {activeNpcModal.level}
                  </strong>
                </div>
              </div>
              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setActiveNpcModal(null)}
                  className="px-4 py-2 rounded-[3px] border border-paper-line bg-paper-card hover:bg-paper-hover text-xs font-medium text-ink-950 cursor-pointer"
                >
                  Để sau
                </button>
                <button
                  type="button"
                  onClick={() => handleChallengeNpc(activeNpcModal)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[3px] bg-crimson hover:bg-crimson-hover text-paper-card text-xs font-semibold cursor-pointer"
                >
                  <Swords className="w-3.5 h-3.5" />
                  <span>Khiêu chiến</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
