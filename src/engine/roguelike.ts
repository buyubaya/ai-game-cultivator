import {
  CollectedEquipmentItem,
  MapCompletedEventEntry,
  MapEventAppliedSummary,
  MapEventEquipmentSpec,
  MapEventOutcomeInput,
  MapFailedTimedRecord,
  MapNode,
  MapNodeType,
  MapNpcSpawnRecord,
  PlayerCharacter,
  RoguelikeMetaStats,
  RoguelikeRunState,
  SectTaskDifficulty,
  SectTaskItem,
  ShopItem,
  StartingElement,
  StoryChoice,
  StoryEvent,
} from '../types/story';
import type { EquipmentQuality, EquipmentSlot } from '../types/equipment';
import { getInnateTalentById } from '../data/innateTalents';
import {
  ACCESSORY_MAP,
  ARMOR_MAP,
  ARMORS,
  DEFAULT_EQUIPMENT_LOADOUT,
  EQUIPMENT_RARITY_META,
  NECKLACES,
  RINGS,
  WEAPON_MAP,
  WEAPONS,
} from '../data/equipments';
import { rollEquipmentAffixes } from './equipmentResolver';
import {
  ARTIFACT_MAP,
  ARTIFACTS,
  CULTIVATION_REALMS_11,
  ENEMIES,
  REALM_EXP_THRESHOLDS,
  REALM_LIFESPAN,
  REGIONS,
  SECTS,
  STORY_SKILL_ALIASES,
  artifactAllowedAtRegion,
  getShopSkillPool,
} from '../data/worldData';
import {
  EXTRA_SECT_MISSION_TEMPLATES,
  PILLS,
  PILL_MAP,
  SECT_TASK_DIFFICULTY_META,
  SECT_TREASURY_ITEMS,
  getSectProfile,
} from '../data/sectAndMarketData';
import { SKILL_MAP } from '../data/skills';
import { STARTING_ELEMENTS } from '../data/storyData';
import { ParsedStoryData } from './storyParser';
import gameplayData from '../../cores/data/gameplay.json';

export const RUN_STORAGE_KEY = gameplayData.storageKeys.run;
export const META_STORAGE_KEY = gameplayData.storageKeys.meta;

const RECENT_EVENT_WINDOW = gameplayData.recentEventWindow;
const GAMEPLAY_FORMULAS = gameplayData.formulas;
const MAP_NODE_WEIGHTS = gameplayData.mapNodeWeights;

/** Deterministic seeded PRNG (mulberry32) */
export function nextRand(state: { rngState: number }): number {
  let t = (state.rngState += 0x6d2b79f5);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function shuffleWithRng<T>(rngHolder: { rngState: number }, items: T[]): T[] {
  const arr = items.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(nextRand(rngHolder) * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function pickWithRng<T>(rngHolder: { rngState: number }, items: T[]): T {
  const idx = Math.floor(nextRand(rngHolder) * items.length);
  return items[Math.max(0, Math.min(items.length - 1, idx))];
}

export const BASE_LIFESPAN = gameplayData.baseLifespan;
export const STARTING_STONES = gameplayData.startingStones;
export const MAX_EFFECTIVE_APTITUDE = gameplayData.maxEffectiveAptitude;

export function computeLifespan(baseLifespan: number, realmIndex: number): number {
  const idx = Math.max(0, Math.min(REALM_LIFESPAN.length - 1, realmIndex));
  return baseLifespan + REALM_LIFESPAN[idx];
}

/** Map player realmIndex (0..10) + exp progress into cultivation Level 0..100 (Lv 10 = Trúc Cơ, Lv 50 = Luyện Hư, Lv 100 = Đạo Tổ). */
export function getPlayerCultivationLevel(player: PlayerCharacter): number {
  const idx = Math.max(0, Math.min(REALM_EXP_THRESHOLDS.length - 1, Math.floor(player.realmIndex || 0)));
  if (idx >= REALM_EXP_THRESHOLDS.length - 1) return 100;
  const currThreshold = REALM_EXP_THRESHOLDS[idx] ?? 0;
  const nextThreshold = REALM_EXP_THRESHOLDS[idx + 1] ?? currThreshold + 100;
  const span = Math.max(1, nextThreshold - currThreshold);
  const progress = Math.max(0, Math.min(0.9999, (player.exp - currThreshold) / span));
  return Math.min(99, idx * 10 + Math.floor(progress * 10));
}

/** V2 Body formula: derived from ATK avg, Max HP, Armor and Realm (never manually allocated). */
export function computeBody(player: PlayerCharacter): number {
  const atkAvg = (player.stats.atkMin + player.stats.atkMax) / 2;
  return Math.round(
    atkAvg * 0.1 + player.stats.maxHp / 210 + player.stats.armor / 16 + player.realmIndex * 0.8
  );
}

/** V2 Spirit formula: 10 + spiritPoints + realmIndex*3 + artifactSpiritBonus + innateSpiritBonus */
export function computeSpirit(player: PlayerCharacter): number {
  const talent = getInnateTalentById(player.innateTalentId);
  return Math.round(
    10 +
      (player.spiritLevel || 0) +
      player.realmIndex * 3 +
      (player.artifactSpiritBonus || 0) +
      (talent?.modifiers.spiritBonusFlat || 0)
  );
}

/** V2 Spirit event/bicanh bonus: driven by /cores/data/gameplay.json. */
export function computeSpiritEventBonus(player: PlayerCharacter): number {
  const spirit = computeSpirit(player);
  return Math.min(
    GAMEPLAY_FORMULAS.spiritEventBonusCap,
    Math.max(0, spirit - 10) * GAMEPLAY_FORMULAS.spiritEventBonusPerPoint
  );
}

/** V2 Spirit + Innate Talent combat skill proc bonus (capped at 95% in combat). */
export function computeSpiritSkillBonusPct(player: PlayerCharacter): number {
  const spirit = computeSpirit(player);
  const talent = getInnateTalentById(player.innateTalentId);
  const fromSpirit = Math.min(
    GAMEPLAY_FORMULAS.spiritSkillProcCap,
    Math.floor(Math.max(0, spirit - 10) * GAMEPLAY_FORMULAS.spiritSkillProcPerPoint)
  );
  return Number((fromSpirit + (talent?.modifiers.skillProcBonusPct || 0)).toFixed(1));
}

/** V2 Aptitude effective value (hard-capped by /cores/data/gameplay.json). */
export function computeEffectiveAptitude(player: PlayerCharacter): number {
  return Math.max(0, Math.min(MAX_EFFECTIVE_APTITUDE, Math.round(player.aptitude || 0)));
}

/** V2 Aptitude EXP multiplier: driven by /cores/data/gameplay.json. */
export function computeAptitudeExpMult(player: PlayerCharacter): number {
  return 1 + computeEffectiveAptitude(player) * GAMEPLAY_FORMULAS.aptitudeExpPerPoint;
}

/** Apply positive EXP with Aptitude & Innate Talent multipliers. Never scales negative penalties. */
export function grantExp(player: PlayerCharacter, baseExp: number): number {
  if (baseExp <= 0) return 0;
  const talent = getInnateTalentById(player.innateTalentId);
  const innateMult = 1 + (talent?.modifiers.expPct || 0) / 100;
  const gained = Math.round(baseExp * computeAptitudeExpMult(player) * innateMult);
  player.exp += gained;
  return gained;
}

/** Apply positive spirit stones with Innate Talent multiplier. Never scales negative penalties. */
export function grantStones(player: PlayerCharacter, baseStones: number): number {
  if (baseStones <= 0) return 0;
  const talent = getInnateTalentById(player.innateTalentId);
  const innateMult = 1 + (talent?.modifiers.spiritStonePct || 0) / 100;
  const gained = Math.round(baseStones * innateMult);
  player.yangYuanStones += gained;
  return gained;
}

/** V2 Paid rest heal cost formula (GAMEPLAY.md Section 5.1). */
export function computePaidHealOption(
  player: PlayerCharacter,
  healPct: 0.25 | 0.5 | 1.0
): {
  healPct: 0.25 | 0.5 | 1.0;
  healAmount: number;
  stoneCost: number;
  ageCost: number;
} {
  const maxHp = Math.max(1, player.stats.maxHp);
  const missingHp = Math.max(0, maxHp - player.currentHp);
  const healAmount = Math.min(missingHp, Math.round(maxHp * healPct));
  const healRatio = healAmount / maxHp;
  if (healAmount <= 0) {
    return { healPct, healAmount: 0, stoneCost: 0, ageCost: 0 };
  }
  const stoneCost = Math.max(
    GAMEPLAY_FORMULAS.paidHealMinStones,
    Math.ceil(
      ((GAMEPLAY_FORMULAS.paidHealBaseStones +
        player.realmIndex * GAMEPLAY_FORMULAS.paidHealRealmStonesStep) *
        healRatio) /
        0.5
    )
  );
  const ageCost = Math.min(
    GAMEPLAY_FORMULAS.paidHealMaxAge,
    Math.max(
      1,
      Math.ceil(
        healRatio *
          (GAMEPLAY_FORMULAS.paidHealBaseAgeFactor +
            player.realmIndex * GAMEPLAY_FORMULAS.paidHealRealmAgeStep)
      )
    )
  );
  return { healPct, healAmount, stoneCost, ageCost };
}

export function getKarmaLabel(karma: number): string {
  if (karma >= 6) return 'Chính đạo hiển danh';
  if (karma >= 2) return 'Thiện tâm sáng rõ';
  if (karma > -2) return 'Trung lập tự tại';
  if (karma > -6) return 'Tà khí vấn vương';
  return 'Nghiệp chướng nặng';
}

export function loadMetaStats(): RoguelikeMetaStats {
  try {
    const raw = localStorage.getItem(META_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        totalRuns: Number(parsed.totalRuns) || 0,
        highestRealm: Number(parsed.highestRealm) || 0,
        victories: Number(parsed.victories) || 0,
        peacefulEndings: Number(parsed.peacefulEndings) || 0,
        lastSeed: typeof parsed.lastSeed === 'number' ? parsed.lastSeed : undefined,
      };
    }
  } catch {
    // ignore
  }
  return { totalRuns: 0, highestRealm: 0, victories: 0, peacefulEndings: 0 };
}

export function saveMetaStats(meta: RoguelikeMetaStats): void {
  try {
    localStorage.setItem(META_STORAGE_KEY, JSON.stringify(meta));
  } catch {
    // ignore
  }
}

export function recordRunFinishedMeta(state: RoguelikeRunState): void {
  const meta = loadMetaStats();
  meta.totalRuns += 1;
  meta.highestRealm = Math.max(meta.highestRealm, state.player.realmIndex);
  if (state.status === 'victory') meta.victories += 1;
  if (state.status === 'peaceful') meta.peacefulEndings += 1;
  meta.lastSeed = state.seed;
  saveMetaStats(meta);
}

export function loadSavedRun(): RoguelikeRunState | null {
  try {
    const raw = localStorage.getItem(RUN_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as RoguelikeRunState;
    if (parsed && parsed.version === 1 && parsed.player && Array.isArray(parsed.currentMap)) {
      const p = parsed.player;
      const rawFree = Number(p.freeStatPoints);
      p.freeStatPoints = Number.isFinite(rawFree) ? Math.max(0, Math.floor(rawFree)) : 0;
      const rawAlloc = p.allocatedStats || {
        atk: 0,
        hp: 0,
        armor: 0,
        spirit: Math.max(0, Math.floor(Number(p.spiritLevel) || 0)),
      };
      p.allocatedStats = sanitizeFreeStatAllocation(rawAlloc);
      if (!Array.isArray(p.consumableBag)) p.consumableBag = [];
      if (!p.pillUsageCounts || typeof p.pillUsageCounts !== 'object') p.pillUsageCounts = {};
      if (typeof p.sectContribution !== 'number') p.sectContribution = 0;
      if (!Array.isArray(p.sectDefeatedBosses)) p.sectDefeatedBosses = [];
      if (!p.sectTrialCooldowns || typeof p.sectTrialCooldowns !== 'object') {
        p.sectTrialCooldowns = {};
      }
      if (p.sect) {
        const legacyMap: Record<string, string> = {
          sect_am_khoi: 'sect_hon_dien',
          sect_yeu_cung: 'sect_dao_tong',
          sect_vu_minh: 'sect_dai_thien',
        };
        if (legacyMap[p.sect]) {
          p.sect = legacyMap[p.sect];
        }
      }
      if (typeof parsed.mapYear !== 'number' || parsed.mapYear < 1) parsed.mapYear = 1;
      if (typeof parsed.mapHiddenKarma !== 'number') parsed.mapHiddenKarma = 50;
      if (!parsed.mapCompletedEvents || typeof parsed.mapCompletedEvents !== 'object') {
        parsed.mapCompletedEvents = {};
      }
      if (!parsed.mapNpcsByGroup || typeof parsed.mapNpcsByGroup !== 'object') {
        parsed.mapNpcsByGroup = {};
      }
      if (!parsed.mapFailedTimedByKey || typeof parsed.mapFailedTimedByKey !== 'object') {
        parsed.mapFailedTimedByKey = {};
      }
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveRun(state: RoguelikeRunState): void {
  try {
    localStorage.setItem(RUN_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

export function clearSavedRun(): void {
  try {
    localStorage.removeItem(RUN_STORAGE_KEY);
  } catch {
    // ignore
  }
}

function appendLog(
  state: RoguelikeRunState,
  title: string,
  text: string,
  kind: RoguelikeRunState['logs'][number]['kind']
): void {
  state.logs = [
    {
      id: `${state.step}-${state.logs.length}-${Math.floor(state.rngState % 10000)}`,
      step: state.step,
      age: state.player.age,
      title,
      text,
      kind,
    },
    ...state.logs.slice(0, 119),
  ];
}

function unlockLore(state: RoguelikeRunState, loreId?: string): void {
  if (!loreId) return;
  if (!state.unlockedLore.includes(loreId)) {
    state.unlockedLore = [...state.unlockedLore, loreId];
  }
}

function applyArtifactMods(player: PlayerCharacter, artifactId: string): boolean {
  const art = ARTIFACT_MAP[artifactId];
  if (!art || player.artifacts.includes(artifactId)) return false;
  player.artifacts = [...player.artifacts, artifactId];
  if (art.mods.hp) {
    player.stats.maxHp += art.mods.hp;
    player.currentHp = Math.min(player.stats.maxHp, player.currentHp + art.mods.hp);
  }
  if (art.mods.atk) {
    player.stats.atkMin += Math.round(art.mods.atk * 1.4);
    player.stats.atkMax += Math.round(art.mods.atk * 1.7);
  }
  if (art.mods.def) {
    player.stats.armor += Math.round(art.mods.def * 2.5);
  }
  if (art.mods.nl) {
    player.stats.maxChakra += art.mods.nl * 2;
    player.currentChakra = Math.min(player.stats.maxChakra, player.currentChakra + art.mods.nl * 2);
  }
  if (art.mods.lifestealPct) {
    player.stats.lifestealPct += art.mods.lifestealPct;
  }
  if (art.mods.ignoreDefPct) {
    player.stats.armorBreak += art.mods.ignoreDefPct * 3;
  }
  return true;
}

function resolveSkillGrant(player: PlayerCharacter, rawSkillId: string): string | null {
  const alias = STORY_SKILL_ALIASES[rawSkillId];
  const combatId = alias ? alias.combatId : rawSkillId;
  if (alias?.isPassive) {
    if (!player.unlockedPassives.includes(combatId)) {
      player.unlockedPassives = [...player.unlockedPassives, combatId];
    }
    if (!player.passiveId) player.passiveId = combatId;
    return alias.viName;
  }
  if (!player.unlockedSkills.includes(combatId)) {
    player.unlockedSkills = [...player.unlockedSkills, combatId];
  }
  const emptyIdx = player.equippedSkills.findIndex((s) => s === null);
  if (emptyIdx !== -1 && !player.equippedSkills.includes(combatId)) {
    const nextSlots = [...player.equippedSkills];
    nextSlots[emptyIdx] = combatId;
    player.equippedSkills = nextSlots;
  }
  return alias ? alias.viName : combatId;
}

function getBaseLifespan(player: PlayerCharacter): number {
  const talent = getInnateTalentById(player.innateTalentId);
  return BASE_LIFESPAN + (talent?.modifiers.lifespanBonus || 0);
}

function checkRealmBreakthrough(state: RoguelikeRunState): string[] {
  const msgs: string[] = [];
  const p = state.player;
  while (
    p.realmIndex < REALM_EXP_THRESHOLDS.length - 1 &&
    p.exp >= REALM_EXP_THRESHOLDS[p.realmIndex + 1]
  ) {
    p.realmIndex += 1;
    p.maxLifespan = computeLifespan(getBaseLifespan(p), p.realmIndex);
    p.stats.maxHp += 75;
    p.stats.atkMin += 19;
    p.stats.atkMax += 23;
    p.stats.armor += 14;
    p.stats.maxChakra += 35;
    p.currentHp = Math.min(p.stats.maxHp, p.currentHp + Math.round(p.stats.maxHp * 0.35));
    p.currentChakra = p.stats.maxChakra;
    const realmMeta = CULTIVATION_REALMS_11[p.realmIndex];
    const msg = `Đột phá ${realmMeta.name}! Thọ nguyên tăng lên ${p.maxLifespan} tuổi.`;
    msgs.push(msg);
    appendLog(state, `Đột phá: ${realmMeta.name}`, msg, 'realm');
  }
  return msgs;
}

function checkOldAge(state: RoguelikeRunState): boolean {
  if (state.status !== 'playing') return false;
  if (state.player.age >= state.player.maxLifespan) {
    state.status = 'dead';
    state.cause = 'old_age';
    state.endingSummary = `Thọ nguyên ${state.player.maxLifespan} tuổi đã cạn giữa hành trình ở ${REGIONS[state.regionIndex]?.name || 'nhân gian'}.`;
    appendLog(state, 'Tọa hóa vì tuổi già', state.endingSummary, 'ending');
    recordRunFinishedMeta(state);
    return true;
  }
  return false;
}

/** Exact requirement check matching GAMEPLAY.md Section 3.3 */
export function checkRequirement(
  choice: StoryChoice,
  state: RoguelikeRunState
): { ok: boolean; reason?: string } {
  const p = state.player;
  if (choice.reqFlag && !p.flags[choice.reqFlag]) {
    return { ok: false, reason: 'Chưa hội đủ duyên cớ' };
  }
  if (typeof choice.reqKarmaMin === 'number' && p.karma < choice.reqKarmaMin) {
    return { ok: false, reason: `Cần nhân quả ≥ ${choice.reqKarmaMin}` };
  }
  if (typeof choice.reqKarmaMax === 'number' && p.karma > choice.reqKarmaMax) {
    return {
      ok: false,
      reason: `Chỉ kẻ tâm đã vấy đục mới mở được (nhân quả ≤ ${choice.reqKarmaMax})`,
    };
  }
  if (typeof choice.reqRealmMin === 'number' && p.realmIndex < choice.reqRealmMin) {
    const rName = CULTIVATION_REALMS_11[choice.reqRealmMin]?.name || `Cảnh giới ${choice.reqRealmMin}`;
    return { ok: false, reason: `Cần cảnh giới ${rName}` };
  }
  if (choice.reqElement) {
    const normReq = choice.reqElement.toLowerCase();
    const match =
      (normReq === 'phongan' && p.unlockedSkills.some((s) => ['five_element_seal', 'dead_demon_seal', 'cursed_seal'].includes(s))) ||
      normReq === p.affinity;
    if (!match) {
      return { ok: false, reason: 'Chỉ tu sĩ hệ này mới làm được' };
    }
  }
  if (typeof choice.reqBody === 'number') {
    const cur = computeBody(p);
    if (cur < choice.reqBody) {
      return { ok: false, reason: `Cần thể chất ≥ ${choice.reqBody} (hiện ${cur})` };
    }
  }
  if (typeof choice.reqSpirit === 'number') {
    const cur = computeSpirit(p);
    if (cur < choice.reqSpirit) {
      return { ok: false, reason: `Cần thần thức ≥ ${choice.reqSpirit} (hiện ${cur})` };
    }
  }
  return { ok: true };
}

/** Returns a cloned event with Fisher-Yates shuffled choices (never mutates source!) */
export function openEventShuffled(
  event: StoryEvent,
  rngHolder: { rngState: number }
): StoryEvent {
  return {
    ...event,
    choices: shuffleWithRng(rngHolder, event.choices.map((c) => ({ ...c }))),
  };
}

/** Rolling 4-event anti-repeat window scoped to the current region */
export function eventPoolFor(state: RoguelikeRunState): string[] {
  const region = REGIONS[state.regionIndex] || REGIONS[0];
  const recentSet = new Set(state.recentEvents);
  const filtered = region.events.filter((id) => !recentSet.has(id));
  return filtered.length > 0 ? filtered : region.events.slice();
}

function pushRecentEvent(state: RoguelikeRunState, eventId: string): void {
  const region = REGIONS[state.regionIndex] || REGIONS[0];
  if (!region.events.includes(eventId)) return; // bicanh/story steps don't consume anti-repeat slots
  const next = state.recentEvents.filter((id) => id !== eventId);
  next.push(eventId);
  state.recentEvents = next.slice(-RECENT_EVENT_WINDOW);
}

/** Bí cảnh lifecycle helpers */
export function isBicanhReady(
  bicanhId: string,
  state: RoguelikeRunState,
  storyData: ParsedStoryData
): boolean {
  if (!storyData.events[bicanhId] || storyData.events[bicanhId].type !== 'bicanh') {
    return false;
  }
  const rt = state.bicanhStates[bicanhId];
  if (!rt) return true;
  if (rt.isOpen && typeof rt.untilStep === 'number' && state.step < rt.untilStep) {
    return true;
  }
  if (typeof rt.nextAtStep === 'number' && state.step < rt.nextAtStep) {
    return false;
  }
  return true;
}

export function openBicanh(
  bicanhId: string,
  state: RoguelikeRunState,
  storyData: ParsedStoryData
): { opened: boolean; untilStep?: number } {
  const ev = storyData.events[bicanhId];
  if (!ev || ev.type !== 'bicanh') return { opened: false };
  const rt = state.bicanhStates[bicanhId];
  if (rt && rt.isOpen && typeof rt.untilStep === 'number' && state.step < rt.untilStep) {
    return { opened: true, untilStep: rt.untilStep };
  }
  if (rt && typeof rt.nextAtStep === 'number' && state.step < rt.nextAtStep) {
    return { opened: false };
  }
  const ttl = ev.ttl && ev.ttl > 0 ? ev.ttl : 3;
  const untilStep = state.step + ttl;
  state.bicanhStates[bicanhId] = {
    id: bicanhId,
    openedAtStep: state.step,
    untilStep,
    isOpen: true,
  };
  return { opened: true, untilStep };
}

export function closeExpiredBicanh(
  state: RoguelikeRunState,
  storyData: ParsedStoryData
): string[] {
  const closed: string[] = [];
  for (const [id, rt] of Object.entries(state.bicanhStates)) {
    if (rt.isOpen && typeof rt.untilStep === 'number' && state.step >= rt.untilStep) {
      const ev = storyData.events[id];
      const cooldown = ev?.cooldown && ev.cooldown > 0 ? ev.cooldown : 12;
      state.bicanhStates[id] = {
        id,
        isOpen: false,
        nextAtStep: state.step + cooldown,
      };
      closed.push(id);
    }
  }
  return closed;
}

/** Generate 3 nodes for the current layer (or 1 boss node on final layer) */
export function generateMap(
  state: RoguelikeRunState,
  storyData: ParsedStoryData,
  opts?: { eventPool?: string[] }
): MapNode[] {
  const region = REGIONS[state.regionIndex] || REGIONS[0];
  const layer = state.layer;

  // Boss layer (final layer of region)
  if (layer >= region.layers - 1) {
    const boss = ENEMIES[region.bossId];
    return [
      {
        id: `n-${state.regionIndex}-${layer}-boss`,
        type: 'boss',
        layer,
        index: 0,
        label: boss ? boss.name : 'Thủ lĩnh',
        refId: region.bossId,
      },
    ];
  }

  const pool = (opts?.eventPool && opts.eventPool.length > 0) ? opts.eventPool : eventPoolFor(state);

  // Layer 0 fixed: battle — event — battle (no bicanh!)
  if (layer === 0) {
    const e1 = pickWithRng(state, region.enemies);
    const e2 = pickWithRng(state, region.enemies);
    const evId = pickWithRng(state, pool);
    return [
      { id: `n-${state.regionIndex}-0-0`, type: 'battle', layer: 0, index: 0, label: ENEMIES[e1]?.name || 'Chiến đấu', refId: e1 },
      { id: `n-${state.regionIndex}-0-1`, type: 'event', layer: 0, index: 1, label: storyData.events[evId]?.title || 'Kỳ ngộ', refId: evId },
      { id: `n-${state.regionIndex}-0-2`, type: 'battle', layer: 0, index: 2, label: ENEMIES[e2]?.name || 'Chiến đấu', refId: e2 },
    ];
  }

  // Middle layers: weighted draw matching GAMEPLAY.md Section 2.1
  const nodes: MapNode[] = [];
  for (let i = 0; i < 3; i++) {
    const weights: { type: MapNodeType; w: number }[] = [
      { type: 'battle', w: MAP_NODE_WEIGHTS.battle },
      { type: 'event', w: MAP_NODE_WEIGHTS.event },
      { type: 'bicanh', w: MAP_NODE_WEIGHTS.bicanh },
      { type: 'shop', w: MAP_NODE_WEIGHTS.shop },
      { type: 'rest', w: MAP_NODE_WEIGHTS.rest },
      ...(layer >= MAP_NODE_WEIGHTS.eliteMinLayer
        ? [{ type: 'elite' as MapNodeType, w: MAP_NODE_WEIGHTS.elite }]
        : []),
    ];
    const total = weights.reduce((s, x) => s + x.w, 0);
    let r = nextRand(state) * total;
    let picked: MapNodeType = 'battle';
    for (const entry of weights) {
      r -= entry.w;
      if (r <= 0) {
        picked = entry.type;
        break;
      }
    }

    if (picked === 'bicanh') {
      const readyList = region.bicanh.filter((id) => isBicanhReady(id, state, storyData));
      if (readyList.length === 0) {
        picked = 'battle';
      } else {
        const bcId = pickWithRng(state, readyList);
        const { untilStep } = openBicanh(bcId, state, storyData);
        nodes.push({
          id: `n-${state.regionIndex}-${layer}-${i}`,
          type: 'bicanh',
          layer,
          index: i,
          label: storyData.events[bcId]?.title || 'Bí cảnh',
          refId: bcId,
          untilStep,
        });
        continue;
      }
    }

    if (picked === 'event') {
      const evId = pickWithRng(state, pool);
      nodes.push({
        id: `n-${state.regionIndex}-${layer}-${i}`,
        type: 'event',
        layer,
        index: i,
        label: storyData.events[evId]?.title || 'Kỳ ngộ',
        refId: evId,
      });
    } else if (picked === 'elite') {
      const elId = pickWithRng(state, region.elites);
      nodes.push({
        id: `n-${state.regionIndex}-${layer}-${i}`,
        type: 'elite',
        layer,
        index: i,
        label: ENEMIES[elId]?.name || 'Tinh anh',
        refId: elId,
      });
    } else if (picked === 'shop') {
      nodes.push({
        id: `n-${state.regionIndex}-${layer}-${i}`,
        type: 'shop',
        layer,
        index: i,
        label: 'Thương Hội',
      });
    } else if (picked === 'rest') {
      nodes.push({
        id: `n-${state.regionIndex}-${layer}-${i}`,
        type: 'rest',
        layer,
        index: i,
        label: 'Tĩnh Tu',
      });
    } else {
      const eId = pickWithRng(state, region.enemies);
      nodes.push({
        id: `n-${state.regionIndex}-${layer}-${i}`,
        type: 'battle',
        layer,
        index: i,
        label: ENEMIES[eId]?.name || 'Chiến đấu',
        refId: eId,
      });
    }
  }

  return nodes;
}

export function createNewRun(params: {
  name: string;
  affinity: StartingElement;
  startingSkillId?: string;
  innateTalentId?: string;
  originId?: string;
  seed?: number;
  freeAlloc?: { spirit?: number; aptitude?: number; atk?: number; hp?: number; armor?: number; body?: number };
  storyData: ParsedStoryData;
}): RoguelikeRunState {
  const seed = params.seed ?? Math.floor(Math.random() * 1_000_000) + 1;
  const meta = STARTING_ELEMENTS[params.affinity];
  const talent = getInnateTalentById(params.innateTalentId);
  const tMods = talent?.modifiers || {};
  const alloc = params.freeAlloc || {};
  const spiritPts = Math.max(0, Math.round(alloc.spirit || 0));
  const aptitudePts = Math.max(0, Math.min(MAX_EFFECTIVE_APTITUDE, Math.round(alloc.aptitude || 0)));
  const atkPts = Math.max(0, Math.round(alloc.atk || 0));
  const hpPts = Math.max(0, Math.round(alloc.hp || 0));
  const armorPts = Math.max(0, Math.round(alloc.armor || 0));
  const spent = spiritPts + aptitudePts + atkPts + hpPts + armorPts;
  const remaining = Math.max(0, 25 - spent);

  const chosenSkillId =
    params.startingSkillId && meta.starterSkillIds.includes(params.startingSkillId)
      ? params.startingSkillId
      : meta.startingSkillId;

  const baseAtkMin = 52 + atkPts * 1.9;
  const baseAtkMax = 65 + atkPts * 2.3;
  const dmgMult = 1 + (tMods.dmgPct || 0) / 100;
  const baseHp = 270 + hpPts * 12;
  const baseArmor = 45 + armorPts * 3.5;

  const stats = {
    atkMin: Math.round(baseAtkMin * dmgMult),
    atkMax: Math.round(baseAtkMax * dmgMult),
    speedSec: 3.2,
    dodgePct: 4,
    maxHp: Math.round(baseHp * (1 + (tMods.maxHpPct || 0) / 100)),
    maxChakra: Math.round(350 + spiritPts * 6),
    armor: Math.round(baseArmor * (1 + (tMods.armorPct || 0) / 100) + (tMods.armorFlat || 0)),
    critPct: Math.min(55, 5 + (tMods.critPct || 0)),
    hitPct: 4,
    armorBreak: 10,
    blockPct: 4,
    piercePct: 2,
    antiCritPct: 2,
    critDmgMult: Number((1.75 + (tMods.critDmgMultDelta || 0)).toFixed(2)),
    lifestealPct: 0,
    regenPerAction: Math.round(tMods.regenPerActionFlat || 0),
  };

  const player: PlayerCharacter = {
    name: params.name.trim() || 'Vô Danh Tiểu Tốt',
    age: 16,
    maxLifespan: computeLifespan(BASE_LIFESPAN + (tMods.lifespanBonus || 0), 0),
    realmIndex: 0,
    spiritLevel: spiritPts,
    aptitude: aptitudePts,
    artifactSpiritBonus: 0,
    affinity: params.affinity,
    stats,
    currentHp: stats.maxHp,
    currentChakra: stats.maxChakra,
    exp: 0,
    freeStatPoints: remaining,
    allocatedStats: {
      atk: atkPts,
      hp: hpPts,
      armor: armorPts,
      spirit: spiritPts,
    },
    yangYuanStones: STARTING_STONES,
    karma: 0,
    equippedSkills: [chosenSkillId, null, null, null, null, null],
    passiveId: null,
    unlockedSkills: [chosenSkillId],
    unlockedPassives: [],
    artifacts: [],
    equipmentBag: [],
    consumableBag: [],
    pillUsageCounts: {},
    equippedGear: { ...DEFAULT_EQUIPMENT_LOADOUT },
    equippedBagUids: {},
    flags: {},
    activeStories: [],
    completedStories: [],
    visitedEventIds: [],
    sect: null,
    sectContribution: 0,
    sectDefeatedBosses: [],
    sectTrialCooldowns: {},
    title: 'Thiếu niên tu sĩ',
    innateTalentId: talent?.id,
  };

  const state: RoguelikeRunState = {
    version: 1,
    seed,
    rngState: seed,
    status: 'playing',
    cause: null,
    pendingEnding: null,
    pendingStoryId: null,
    pendingStoryStepIndex: 0,
    regionIndex: 0,
    layer: 0,
    step: 0,
    kills: 0,
    reviveUsed: false,
    recentEvents: [],
    unlockedLore: ['lore_viem_thanh'],
    bicanhStates: {},
    currentMap: [],
    activeEvent: null,
    activeEventNodeId: null,
    activeEventResult: null,
    activeShop: null,
    marketItems: [],
    marketGeneratedAge: player.age,
    marketDiscountPct: 0,
    sectTasks: [],
    sectTasksAge: undefined,
    sectTasksSectId: null,
    activeSectBattle: null,
    activeRest: false,
    activeBattle: null,
    mapYear: 1,
    mapHiddenKarma: 50,
    mapCompletedEvents: {},
    mapNpcsByGroup: {},
    mapFailedTimedByKey: {},
    player,
    logs: [],
  };

  state.currentMap = generateMap(state, params.storyData);
  state.marketItems = buildAnnualMarketItems(state);
  state.marketGeneratedAge = player.age;

  appendLog(
    state,
    'Khởi đầu hành trình',
    `${player.name} xuất phát tại ${REGIONS[0].name} với linh căn ${meta.viName} (Tư chất ${aptitudePts}/${MAX_EFFECTIVE_APTITUDE}${talent ? `, Thiên phú: ${talent.name}` : ''}). (Seed: ${seed})`,
    'system'
  );
  return state;
}

function buildShopItems(state: RoguelikeRunState): ShopItem[] {
  const items: ShopItem[] = [];
  const p = state.player;
  const regionIndex = state.regionIndex;

  // 2 region-valid artifacts (matching element or neutral)
  const artCandidates = ARTIFACTS.filter(
    (a) =>
      artifactAllowedAtRegion(a.id, regionIndex) &&
      !p.artifacts.includes(a.id) &&
      (a.element === 'neutral' || a.element === p.affinity)
  );
  const shuffledArts = shuffleWithRng(state, artCandidates).slice(0, 2);
  for (const a of shuffledArts) {
    const price = a.rarity === 'than' ? 180 : a.rarity === 'huyen' ? 110 : 60;
    items.push({
      id: `shop-art-${a.id}`,
      kind: 'artifact',
      refId: a.id,
      name: a.name,
      description: `${a.description} (${a.rarity.toUpperCase()})`,
      price,
    });
  }

  // 2 skills
  const skillPool = shuffleWithRng(state, getShopSkillPool(p.unlockedSkills)).slice(0, 2);
  for (const sk of skillPool) {
    items.push({
      id: `shop-sk-${sk.id}`,
      kind: 'skill',
      refId: sk.id,
      name: sk.viName,
      description: sk.desc,
      price: sk.price,
    });
  }

  // 45% HP pill
  items.push({
    id: 'shop-pill-heal',
    kind: 'pill',
    refId: 'pill_45',
    name: 'Hồi Huyết Đan',
    description: 'Hồi phục 45% sinh lực tối đa (không tốn tuổi).',
    price: 35,
  });

  return items;
}

export function chooseNode(
  prevState: RoguelikeRunState,
  nodeId: string,
  storyData: ParsedStoryData
): RoguelikeRunState {
  const state: RoguelikeRunState = structuredClone(prevState);
  if (state.status !== 'playing') return state;

  const node = state.currentMap.find((n) => n.id === nodeId);
  if (!node) return state;

  if (node.type === 'bicanh') {
    if (typeof node.untilStep === 'number' && state.step >= node.untilStep) {
      closeExpiredBicanh(state, storyData);
      appendLog(
        state,
        'Bí cảnh khép lại',
        'Cấm địa đã khép lại từ lâu, chỉ còn lại một khoảng đất trống.',
        'bicanh'
      );
      state.currentMap = generateMap(state, storyData);
      return state;
    }
    const ev = node.refId ? storyData.events[node.refId] : undefined;
    if (!ev) return state;
    state.activeEvent = openEventShuffled(ev, state);
    state.activeEventNodeId = node.id;
    state.activeEventResult = null;
    return state;
  }

  if (node.type === 'event') {
    const evId = node.refId || pickWithRng(state, eventPoolFor(state));
    const ev = storyData.events[evId];
    if (!ev) return state;
    pushRecentEvent(state, ev.id);
    if (!state.player.visitedEventIds.includes(ev.id)) {
      state.player.visitedEventIds = [...state.player.visitedEventIds, ev.id];
    }
    state.activeEvent = openEventShuffled(ev, state);
    state.activeEventNodeId = node.id;
    state.activeEventResult = null;
    return state;
  }

  if (node.type === 'shop') {
    state.marketDiscountPct = 15;
    state.marketItems = buildAnnualMarketItems(state);
    state.marketGeneratedAge = state.player.age;
    state.activeShop = state.marketItems;
    return state;
  }

  if (node.type === 'rest') {
    state.activeRest = true;
    return state;
  }

  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    const enemyId = node.refId || REGIONS[state.regionIndex].enemies[0];
    const enemy = ENEMIES[enemyId];
    state.activeBattle = {
      enemyId,
      enemyName: enemy?.name || 'Đối thủ',
      fromEvent: false,
      isBoss: node.type === 'boss' || Boolean(enemy?.isBoss),
      rewardExp: enemy?.exp,
      rewardStones: enemy?.stones,
      nodeId: node.id,
    };
    return state;
  }

  return state;
}

export function resolveEventChoice(
  prevState: RoguelikeRunState,
  choiceIndex: number,
  storyData: ParsedStoryData
): { state: RoguelikeRunState; error?: string } {
  const state: RoguelikeRunState = structuredClone(prevState);
  const ev = state.activeEvent;
  if (!ev) return { state };
  const choice = ev.choices[choiceIndex];
  if (!choice) return { state };

  const req = checkRequirement(choice, state);
  if (!req.ok) {
    return { state: prevState, error: `Không thể chọn: ${req.reason}` };
  }

  const p = state.player;
  const deltas: string[] = [];
  const hasChance = typeof choice.chance === 'number' && choice.chance < 1;
  const finalChance = hasChance
    ? Math.min(0.95, (choice.chance as number) + computeSpiritEventBonus(p))
    : 1;
  const failed = hasChance ? nextRand(state) > finalChance : false;

  if (failed) {
    if (choice.failHp) {
      p.currentHp = Math.max(1, p.currentHp + choice.failHp);
      deltas.push(`HP ${choice.failHp}`);
    }
    if (choice.failStones) {
      p.yangYuanStones = Math.max(0, p.yangYuanStones + choice.failStones);
      deltas.push(`Linh thạch ${choice.failStones}`);
    }
    if (choice.failExp) {
      p.exp = Math.max(0, p.exp + choice.failExp);
      deltas.push(`Tu vi ${choice.failExp}`);
    }
    const failText = choice.fail || 'Hành động thất bại, đành lùi bước.';
    state.activeEventResult = {
      title: `${ev.title} · Thất bại`,
      text: failText,
      succeeded: false,
      deltas,
      fromBicanh: ev.type === 'bicanh',
    };
    appendLog(state, ev.title, failText, ev.type === 'bicanh' ? 'bicanh' : 'event');
    return { state };
  }

  // Success effects (in exact GAMEPLAY.md Section 3.2 order)
  if (choice.exp) {
    if (choice.exp > 0) {
      const gained = grantExp(p, choice.exp);
      deltas.push(`Tu vi +${gained}`);
      const bMsgs = checkRealmBreakthrough(state);
      deltas.push(...bMsgs);
    } else {
      p.exp = Math.max(0, p.exp + choice.exp);
      deltas.push(`Tu vi ${choice.exp}`);
    }
  }
  if (choice.stones) {
    if (choice.stones > 0) {
      const gained = grantStones(p, choice.stones);
      deltas.push(`Linh thạch +${gained}`);
    } else {
      p.yangYuanStones = Math.max(0, p.yangYuanStones + choice.stones);
      deltas.push(`Linh thạch ${choice.stones}`);
    }
  }
  if (choice.hp) {
    p.currentHp = Math.max(1, Math.min(p.stats.maxHp, p.currentHp + choice.hp));
    deltas.push(`HP ${choice.hp > 0 ? `+${choice.hp}` : choice.hp}`);
  }
  if (choice.hpPct) {
    const heal = Math.round(p.stats.maxHp * choice.hpPct);
    p.currentHp = Math.max(1, Math.min(p.stats.maxHp, p.currentHp + heal));
    deltas.push(`Hồi ${heal} HP`);
  }
  if (choice.nlPct) {
    const nl = Math.round(p.stats.maxChakra * choice.nlPct);
    p.currentChakra = Math.max(0, Math.min(p.stats.maxChakra, p.currentChakra + nl));
    deltas.push(`Hồi ${nl} NL`);
  }
  if (choice.karma) {
    p.karma = Math.max(-10, Math.min(10, p.karma + choice.karma));
    deltas.push(`Nhân quả ${choice.karma > 0 ? `+${choice.karma}` : choice.karma}`);
  }
  if (choice.flags) {
    for (const flag of choice.flags.split(';').map((f) => f.trim()).filter(Boolean)) {
      p.flags[flag] = true;
      deltas.push(`Cờ: ${flag}`);
    }
  }
  if (choice.lore) {
    unlockLore(state, choice.lore);
    deltas.push(`Mở Sổ tay`);
  }
  if (choice.artifact) {
    if (applyArtifactMods(p, choice.artifact)) {
      const aName = ARTIFACT_MAP[choice.artifact]?.name || choice.artifact;
      deltas.push(`Bảo vật: ${aName}`);
    }
  }
  if (choice.skill) {
    const skName = resolveSkillGrant(p, choice.skill);
    if (skName) deltas.push(`Kỹ năng: ${skName}`);
  }
  if (choice.startStory && !p.completedStories.includes(choice.startStory)) {
    const alreadyActive = p.activeStories.some((s) => s.storyId === choice.startStory);
    if (!alreadyActive && storyData.stories[choice.startStory]) {
      p.activeStories = [...p.activeStories, { storyId: choice.startStory, stepIndex: 0 }];
      state.pendingStoryId = choice.startStory;
      state.pendingStoryStepIndex = 0;
      deltas.push(`Mở ngoại truyện: ${storyData.stories[choice.startStory].title}`);
    }
  }
  if (choice.age) {
    p.age += choice.age;
    deltas.push(`Tuổi ${choice.age > 0 ? `+${choice.age}` : choice.age}`);
  }
  if (choice.ending === 'peaceful') {
    state.pendingEnding = 'peaceful';
  }

  // Handle fight transition (non-retreatable event combat)
  if (choice.fight) {
    const enemy = ENEMIES[choice.fight];
    appendLog(state, ev.title, choice.outcome || 'Giao chiến bắt đầu!', 'event');
    state.activeEvent = null;
    state.activeEventResult = null;
    state.activeBattle = {
      enemyId: choice.fight,
      enemyName: enemy?.name || 'Đối thủ',
      fromEvent: true,
      isBoss: Boolean(enemy?.isBoss),
      rewardExp: choice.fightExp ?? enemy?.exp,
      rewardStones: choice.fightStones ?? enemy?.stones,
      rewardArtifact: choice.fightArtifact,
    };
    return { state };
  }

  // Advance story chain automatically on success if this event belongs to a chain
  if (ev.chain && storyData.stories[ev.chain]) {
    const arc = storyData.stories[ev.chain];
    const currentStepIdx = arc.steps.indexOf(ev.id);
    if (currentStepIdx !== -1) {
      if (currentStepIdx + 1 < arc.steps.length) {
        state.pendingStoryId = arc.id;
        state.pendingStoryStepIndex = currentStepIdx + 1;
        p.activeStories = p.activeStories.map((s) =>
          s.storyId === arc.id ? { ...s, stepIndex: currentStepIdx + 1 } : s
        );
      } else {
        // Completed the story arc!
        if (!p.completedStories.includes(arc.id)) {
          p.completedStories = [...p.completedStories, arc.id];
          p.activeStories = p.activeStories.filter((s) => s.storyId !== arc.id);
          if (arc.rewardExp) {
            const arcGained = grantExp(p, arc.rewardExp);
            deltas.push(`Thưởng ngoại truyện: +${arcGained} EXP`);
            deltas.push(...checkRealmBreakthrough(state));
          }
          if (arc.rewardStones) {
            const sGained = grantStones(p, arc.rewardStones);
            deltas.push(`+${sGained} Linh thạch`);
          }
          if (arc.rewardArtifact && applyArtifactMods(p, arc.rewardArtifact)) {
            deltas.push(`Bảo vật: ${ARTIFACT_MAP[arc.rewardArtifact]?.name || arc.rewardArtifact}`);
          }
          if (arc.rewardSkill) {
            const sk = resolveSkillGrant(p, arc.rewardSkill);
            if (sk) deltas.push(`Kỹ năng: ${sk}`);
          }
          if (arc.lore) unlockLore(state, arc.lore);
        }
      }
    }
  }

  const outText = choice.outcome || 'Sự kiện đã hoàn tất.';
  state.activeEventResult = {
    title: ev.title,
    text: outText,
    succeeded: true,
    deltas,
    fromBicanh: ev.type === 'bicanh',
  };
  appendLog(state, ev.title, outText, ev.chain ? 'story' : ev.type === 'bicanh' ? 'bicanh' : 'event');

  return { state };
}

/** Advance to next layer / region, incrementing step/age and closing expired bí cảnh */
export function advanceLayer(
  prevState: RoguelikeRunState,
  storyData: ParsedStoryData,
  opts?: { fromBossWin?: boolean }
): RoguelikeRunState {
  const state: RoguelikeRunState = structuredClone(prevState);
  if (state.status !== 'playing') return state;

  state.activeEvent = null;
  state.activeEventNodeId = null;
  state.activeEventResult = null;
  state.activeShop = null;
  state.activeRest = false;

  // Pending peaceful ending takes effect immediately upon closing event result
  if (state.pendingEnding === 'peaceful') {
    state.status = 'peaceful';
    state.cause = 'peaceful';
    state.endingSummary = `Ngươi buông bỏ tranh đấu, trở về làm một người bình thường đến cuối đời ở tuổi ${state.player.age}.`;
    appendLog(state, 'Kết thúc bình yên', state.endingSummary, 'ending');
    recordRunFinishedMeta(state);
    return state;
  }

  // Pending story chain step opens immediately before moving the map!
  if (state.pendingStoryId) {
    const arc = storyData.stories[state.pendingStoryId];
    const nextEventId = arc?.steps[state.pendingStoryStepIndex];
    const nextEv = nextEventId ? storyData.events[nextEventId] : undefined;
    state.pendingStoryId = null;
    state.pendingStoryStepIndex = 0;
    if (nextEv) {
      state.activeEvent = openEventShuffled(nextEv, state);
      state.activeEventResult = null;
      return state;
    }
  }

  const region = REGIONS[state.regionIndex] || REGIONS[0];
  state.step += 1;

  if (opts?.fromBossWin) {
    if (state.regionIndex >= REGIONS.length - 1) {
      state.status = 'victory';
      state.cause = 'slain';
      state.endingSummary = `Đạo hữu đã trảm diệt Tà Thần, lưu danh muôn thuở trên Thương Khung Bảng!`;
      appendLog(state, 'Nghịch Thiên Thành Công', state.endingSummary, 'ending');
      recordRunFinishedMeta(state);
      return state;
    }
    // Enter next region (+2 age, NO auto-heal HP, +1 step, reset anti-repeat window for new region)
    state.regionIndex += 1;
    state.layer = 0;
    state.step += 1;
    state.recentEvents = [];
    state.player.age += 2;
    const nextReg = REGIONS[state.regionIndex];
    unlockLore(state, nextReg.loreId);
    appendLog(
      state,
      `Tiến vào ${nextReg.name}`,
      `Qua 2 năm hành trình, giữ nguyên ${state.player.currentHp}/${state.player.stats.maxHp} HP và bước sang vực mới.`,
      'system'
    );
  } else {
    state.layer = Math.min(region.layers - 1, state.layer + 1);
    state.player.age += 1;
  }

  closeExpiredBicanh(state, storyData);
  if (checkOldAge(state)) return state;
  refreshAnnualStateInPlace(state);
  state.currentMap = generateMap(state, storyData);
  return state;
}


export type RestActionType = 'heal' | 'heal_25' | 'heal_50' | 'heal_100' | 'slow_heal' | 'train' | 'craft';

export function applyRestAction(
  prevState: RoguelikeRunState,
  action: RestActionType,
  storyData: ParsedStoryData
): RoguelikeRunState {
  const state: RoguelikeRunState = structuredClone(prevState);
  const p = state.player;
  if (action === 'heal_25' || action === 'heal_50' || action === 'heal_100' || action === 'heal') {
    const pct: 0.25 | 0.5 | 1.0 =
      action === 'heal_25' ? 0.25 : action === 'heal_100' ? 1.0 : 0.5;
    const opt = computePaidHealOption(p, pct);
    if (opt.healAmount <= 0 || p.yangYuanStones < opt.stoneCost) {
      return prevState;
    }
    p.yangYuanStones -= opt.stoneCost;
    p.currentHp = Math.min(p.stats.maxHp, p.currentHp + opt.healAmount);
    p.currentChakra = p.stats.maxChakra;
    p.age += opt.ageCost;
    appendLog(
      state,
      'Dưỡng thương bằng linh thạch',
      `Tốn ${opt.stoneCost} linh thạch và ${opt.ageCost} năm để hồi ${opt.healAmount} HP, đầy nguyên lực.`,
      'system'
    );
  } else if (action === 'slow_heal') {
    const h = Math.round(p.stats.maxHp * GAMEPLAY_FORMULAS.slowRestHealPct);
    p.currentHp = Math.min(p.stats.maxHp, p.currentHp + h);
    p.age += GAMEPLAY_FORMULAS.slowRestAgeCost;
    appendLog(
      state,
      'Tự tĩnh dưỡng chậm',
      `Tĩnh dưỡng ${GAMEPLAY_FORMULAS.slowRestAgeCost} năm không tốn linh thạch, hồi ${h} HP.`,
      'system'
    );
  } else if (action === 'train') {
    const gained = grantExp(p, GAMEPLAY_FORMULAS.trainExpGain);
    p.age += GAMEPLAY_FORMULAS.trainAgeCost;
    appendLog(
      state,
      'Bế quan tu luyện',
      `Khổ luyện ${GAMEPLAY_FORMULAS.trainAgeCost} năm nhận +${gained} tu vi (gốc ${GAMEPLAY_FORMULAS.trainExpGain}).`,
      'system'
    );
    checkRealmBreakthrough(state);
  } else {
    const baseGain = 12 + Math.floor(nextRand(state) * 14);
    const gain = grantStones(p, baseGain);
    p.age += 1;
    appendLog(state, 'Luyện phù bán đá', `Vẽ phù 1 năm đổi được ${gain} linh thạch.`, 'system');
  }
  state.activeRest = false;
  if (checkOldAge(state)) return state;
  return advanceLayer(state, storyData);
}

export function buyShopItem(prevState: RoguelikeRunState, shopItemId: string): RoguelikeRunState {
  const state: RoguelikeRunState = structuredClone(prevState);
  if (!state.activeShop) return state;
  const item = state.activeShop.find((i) => i.id === shopItemId);
  if (!item || item.purchased) return state;
  if (state.player.yangYuanStones < item.price) return state;

  state.player.yangYuanStones -= item.price;
  item.purchased = true;

  if (item.kind === 'artifact') {
    applyArtifactMods(state.player, item.refId);
    appendLog(state, 'Mua bảo vật', `Đã mua ${item.name} (${item.price} linh thạch).`, 'system');
  } else if (item.kind === 'skill') {
    resolveSkillGrant(state.player, item.refId);
    appendLog(state, 'Mua kỹ năng', `Đã lĩnh ngộ ${item.name} (${item.price} linh thạch).`, 'system');
  } else if (item.kind === 'pill') {
    const h = Math.round(state.player.stats.maxHp * 0.45);
    state.player.currentHp = Math.min(state.player.stats.maxHp, state.player.currentHp + h);
    appendLog(state, 'Mua đan hồi lực', `Dùng Hồi Huyết Đan hồi ${h} HP.`, 'system');
  }

  return state;
}

export function applyBattleResult(
  prevState: RoguelikeRunState,
  outcome: 'win' | 'loss',
  storyData: ParsedStoryData,
  remainingHpRatio?: number
): RoguelikeRunState {
  const state: RoguelikeRunState = structuredClone(prevState);
  const battle = state.activeBattle;
  if (!battle) return state;
  state.activeBattle = null;

  const p = state.player;
  p.nextBattleDmgBuffPct = 0;
  const enemy = ENEMIES[battle.enemyId];

  if (outcome === 'loss') {
    // Check revive artifact once
    const hasRevive = p.artifacts.some((id) => ARTIFACT_MAP[id]?.mods.revive);
    if (hasRevive && !state.reviveUsed) {
      state.reviveUsed = true;
      p.currentHp = Math.max(1, Math.round(p.stats.maxHp * 0.35));
      appendLog(state, 'Bảo vật hộ thân!', 'Cổ bảo phát sáng, hồi sinh 35% sinh lực thoát khỏi tử kiếp.', 'system');
      return battle.fromEvent ? state : advanceLayer(state, storyData);
    }
    p.currentHp = 0;
    state.status = 'dead';
    state.cause = 'battle';
    state.endingSummary = `Ngã xuống trước ${battle.enemyName} tại ${REGIONS[state.regionIndex]?.name || 'chiến trường'}.`;
    appendLog(state, 'Bại trận tử vong', state.endingSummary, 'ending');
    recordRunFinishedMeta(state);
    return state;
  }

  // Victory! NO auto-heal post-battle (GAMEPLAY.md V2: keep remaining HP!)
  state.kills += 1;
  const baseHpLeft =
    typeof remainingHpRatio === 'number'
      ? Math.max(1, Math.round(p.stats.maxHp * Math.max(0.01, Math.min(1, remainingHpRatio))))
      : p.currentHp;
  p.currentHp = Math.min(p.stats.maxHp, baseHpLeft);

  const baseExp = battle.rewardExp ?? enemy?.exp ?? 30;
  const expGain = grantExp(p, baseExp);
  const baseStones = battle.rewardStones ?? enemy?.stones ?? 15;
  const stonesGain = grantStones(p, baseStones);

  let dropText = '';
  if (battle.rewardArtifact && applyArtifactMods(p, battle.rewardArtifact)) {
    dropText = ` · Bảo vật: ${ARTIFACT_MAP[battle.rewardArtifact]?.name || battle.rewardArtifact}`;
  } else {
    const dropChance = battle.isBoss ? 1.0 : 0.16;
    if (nextRand(state) < dropChance) {
      const candidates = ARTIFACTS.filter(
        (a) =>
          artifactAllowedAtRegion(a.id, state.regionIndex) &&
          !p.artifacts.includes(a.id) &&
          (a.element === 'neutral' || a.element === p.affinity)
      );
      if (candidates.length > 0) {
        const picked = pickWithRng(state, candidates);
        if (applyArtifactMods(p, picked.id)) {
          dropText = ` · Rơi bảo vật: ${picked.name}`;
        }
      }
    }
  }

  // Roll equipment drop into Túi trữ vật
  const gearDropChance = battle.isBoss ? 1.0 : 0.3;
  if (nextRand(state) < gearDropChance) {
    const dropped = rollEquipmentDrop(state, battle.isBoss);
    if (dropped) {
      if (!p.equipmentBag) p.equipmentBag = [];
      p.equipmentBag.push(dropped);
      const defName =
        dropped.slot === 'weapon'
          ? WEAPON_MAP[dropped.itemId]?.viName
          : dropped.slot === 'helm'
            ? ARMOR_MAP[dropped.itemId]?.viName
            : ACCESSORY_MAP[dropped.itemId]?.viName;
      const qualityLabel = EQUIPMENT_RARITY_META[dropped.quality]?.shortLabel || dropped.quality;
      dropText += ` · Trang bị: ${defName || dropped.itemId} (${qualityLabel})`;
    }
  }

  appendLog(
    state,
    `Chiến thắng ${battle.enemyName}`,
    `Nhận +${expGain} EXP, +${stonesGain} linh thạch (còn ${p.currentHp}/${p.stats.maxHp} HP)${dropText}.`,
    'battle'
  );
  checkRealmBreakthrough(state);

  if (battle.fromEvent) {
    // Event fight may unlock pending story step immediately
    if (state.pendingStoryId) {
      return advanceLayer(state, storyData);
    }
    return advanceLayer(state, storyData);
  }

  return advanceLayer(state, storyData, { fromBossWin: battle.enemyId === REGIONS[state.regionIndex]?.bossId });
}

function rollEquipmentDrop(state: RoguelikeRunState, isBoss: boolean): CollectedEquipmentItem | null {
  const slots: EquipmentSlot[] = ['weapon', 'helm', 'ring', 'necklace'];
  const slot = pickWithRng(state, slots);
  const regionRanges: [number, number][] = [
    [1, 18],
    [12, 32],
    [25, 48],
    [40, 62],
    [52, 75],
  ];
  const [minLv, maxLv] = regionRanges[Math.max(0, Math.min(regionRanges.length - 1, state.regionIndex))];

  let itemId: string | null = null;
  let itemLevel = minLv;

  if (slot === 'weapon') {
    const pool = WEAPONS.filter((w) => w.level >= minLv && w.level <= maxLv);
    const chosen = pickWithRng(state, pool.length > 0 ? pool : WEAPONS);
    if (chosen) {
      itemId = chosen.id;
      itemLevel = chosen.level;
    }
  } else if (slot === 'helm') {
    const pool = ARMORS.filter((a) => a.level >= minLv && a.level <= maxLv);
    const chosen = pickWithRng(state, pool.length > 0 ? pool : ARMORS);
    if (chosen) {
      itemId = chosen.id;
      itemLevel = chosen.level;
    }
  } else if (slot === 'ring') {
    const pool = RINGS.filter((r) => r.level >= minLv && r.level <= maxLv);
    const chosen = pickWithRng(state, pool.length > 0 ? pool : RINGS);
    if (chosen) {
      itemId = chosen.id;
      itemLevel = chosen.level;
    }
  } else {
    const pool = NECKLACES.filter((n) => n.level >= minLv && n.level <= maxLv);
    const chosen = pickWithRng(state, pool.length > 0 ? pool : NECKLACES);
    if (chosen) {
      itemId = chosen.id;
      itemLevel = chosen.level;
    }
  }

  if (!itemId) return null;

  const r = nextRand(state);
  let quality: EquipmentQuality = 'pham';
  if (isBoss) {
    if (state.regionIndex >= 3 && r < 0.25) quality = 'thien';
    else if (r < 0.55) quality = 'dia';
    else if (r < 0.85) quality = 'huyen';
    else quality = 'linh';
  } else {
    if (r < 0.08 && state.regionIndex >= 2) quality = 'dia';
    else if (r < 0.28) quality = 'huyen';
    else if (r < 0.68) quality = 'linh';
    else quality = 'pham';
  }

  const affixes = rollEquipmentAffixes(slot, itemLevel, quality, undefined, () => nextRand(state));
  const uid = `eq-${state.step}-${state.kills}-${Math.floor(nextRand(state) * 1_000_000)}`;
  return {
    uid,
    slot,
    itemId,
    enhance: 0,
    quality,
    affixes,
  };
}

export function unequipGearSlot(
  prevState: RoguelikeRunState,
  slot: EquipmentSlot
): RoguelikeRunState {
  const state: RoguelikeRunState = structuredClone(prevState);
  const p = state.player;
  const gear = { ...DEFAULT_EQUIPMENT_LOADOUT, ...(p.equippedGear || {}) };
  const uids = { ...(p.equippedBagUids || {}) };

  if (slot === 'weapon') {
    gear.weaponId = null;
    gear.weaponEnhance = 0;
    gear.weaponQuality = 'pham';
    gear.weaponAffixes = [];
  } else if (slot === 'helm') {
    gear.helmId = null;
    gear.helmEnhance = 0;
    gear.helmQuality = 'pham';
    gear.helmAffixes = [];
  } else if (slot === 'ring') {
    gear.ringId = null;
    gear.ringEnhance = 0;
    gear.ringQuality = 'pham';
    gear.ringAffixes = [];
  } else if (slot === 'necklace') {
    gear.necklaceId = null;
    gear.necklaceEnhance = 0;
    gear.necklaceQuality = 'pham';
    gear.necklaceAffixes = [];
  }

  delete uids[slot];
  p.equippedGear = gear;
  p.equippedBagUids = uids;
  return state;
}

export function equipBagItem(
  prevState: RoguelikeRunState,
  uid: string
): RoguelikeRunState {
  const bag = prevState.player.equipmentBag || [];
  const item = bag.find((it) => it.uid === uid);
  if (!item) return prevState;

  if (prevState.player.equippedBagUids?.[item.slot] === item.uid) {
    return unequipGearSlot(prevState, item.slot);
  }

  const state: RoguelikeRunState = structuredClone(prevState);
  const p = state.player;
  const gear = { ...DEFAULT_EQUIPMENT_LOADOUT, ...(p.equippedGear || {}) };
  const uids = { ...(p.equippedBagUids || {}) };

  if (item.slot === 'weapon') {
    gear.weaponId = item.itemId;
    gear.weaponEnhance = item.enhance;
    gear.weaponQuality = item.quality;
    gear.weaponAffixes = item.affixes.map((a) => ({ ...a }));
  } else if (item.slot === 'helm') {
    gear.helmId = item.itemId;
    gear.helmEnhance = item.enhance;
    gear.helmQuality = item.quality;
    gear.helmAffixes = item.affixes.map((a) => ({ ...a }));
  } else if (item.slot === 'ring') {
    gear.ringId = item.itemId;
    gear.ringEnhance = item.enhance;
    gear.ringQuality = item.quality;
    gear.ringAffixes = item.affixes.map((a) => ({ ...a }));
  } else if (item.slot === 'necklace') {
    gear.necklaceId = item.itemId;
    gear.necklaceEnhance = item.enhance;
    gear.necklaceQuality = item.quality;
    gear.necklaceAffixes = item.affixes.map((a) => ({ ...a }));
  }

  uids[item.slot] = item.uid;
  p.equippedGear = gear;
  p.equippedBagUids = uids;
  return state;
}

export interface FreeStatAllocation {
  atk: number;
  hp: number;
  armor: number;
  spirit: number;
}

export interface FreeStatAllocationDelta {
  spent: number;
  atkMinGain: number;
  atkMaxGain: number;
  hpGain: number;
  armorGain: number;
  chakraGain: number;
  spiritGain: number;
}

export function sanitizeFreeStatAllocation(alloc: Partial<FreeStatAllocation>): FreeStatAllocation {
  return {
    atk: Math.max(0, Math.floor(Number(alloc.atk) || 0)),
    hp: Math.max(0, Math.floor(Number(alloc.hp) || 0)),
    armor: Math.max(0, Math.floor(Number(alloc.armor) || 0)),
    spirit: Math.max(0, Math.floor(Number(alloc.spirit) || 0)),
  };
}

export function computeFreeStatAllocationDelta(
  player: Pick<PlayerCharacter, 'innateTalentId'>,
  rawAlloc: Partial<FreeStatAllocation>
): FreeStatAllocationDelta {
  const alloc = sanitizeFreeStatAllocation(rawAlloc);
  const tMods = getInnateTalentById(player.innateTalentId)?.modifiers || {};
  const dmgMult = 1 + (tMods.dmgPct || 0) / 100;
  const hpMult = 1 + (tMods.maxHpPct || 0) / 100;
  const armorMult = 1 + (tMods.armorPct || 0) / 100;

  return {
    spent: alloc.atk + alloc.hp + alloc.armor + alloc.spirit,
    atkMinGain: Math.round(alloc.atk * 1.9 * dmgMult),
    atkMaxGain: Math.round(alloc.atk * 2.3 * dmgMult),
    hpGain: Math.round(alloc.hp * 12 * hpMult),
    armorGain: Math.round(alloc.armor * 3.5 * armorMult),
    chakraGain: Math.round(alloc.spirit * 6),
    spiritGain: alloc.spirit,
  };
}

/** Permanently commit free stat points (no reset/refund). Aptitude remains creation-only. */
export function commitFreeStatAllocation(
  prevState: RoguelikeRunState,
  rawAlloc: Partial<FreeStatAllocation>
): RoguelikeRunState {
  const alloc = sanitizeFreeStatAllocation(rawAlloc);
  const available = Math.max(0, Math.floor(prevState.player.freeStatPoints || 0));
  const delta = computeFreeStatAllocationDelta(prevState.player, alloc);

  if (delta.spent <= 0 || delta.spent > available) {
    return prevState;
  }

  const state: RoguelikeRunState = structuredClone(prevState);
  const p = state.player;

  if (delta.atkMinGain > 0 || delta.atkMaxGain > 0) {
    p.stats.atkMin += delta.atkMinGain;
    p.stats.atkMax += delta.atkMaxGain;
  }
  if (delta.hpGain > 0) {
    p.stats.maxHp += delta.hpGain;
    p.currentHp = Math.min(p.stats.maxHp, p.currentHp + delta.hpGain);
  }
  if (delta.armorGain > 0) {
    p.stats.armor += delta.armorGain;
  }
  if (delta.spiritGain > 0) {
    p.spiritLevel = (p.spiritLevel || 0) + delta.spiritGain;
    p.stats.maxChakra += delta.chakraGain;
    p.currentChakra = Math.min(p.stats.maxChakra, p.currentChakra + delta.chakraGain);
  }

  const prevAlloc = sanitizeFreeStatAllocation(
    p.allocatedStats || {
      atk: 0,
      hp: 0,
      armor: 0,
      spirit: Math.max(0, Math.floor(Number(p.spiritLevel) || 0)),
    }
  );
  p.allocatedStats = {
    atk: prevAlloc.atk + alloc.atk,
    hp: prevAlloc.hp + alloc.hp,
    armor: prevAlloc.armor + alloc.armor,
    spirit: prevAlloc.spirit + alloc.spirit,
  };
  p.freeStatPoints = Math.max(0, available - delta.spent);

  const parts: string[] = [];
  if (alloc.atk > 0) parts.push(`Công +${alloc.atk} (${delta.atkMinGain}/${delta.atkMaxGain})`);
  if (alloc.hp > 0) parts.push(`Sinh lực +${alloc.hp} (+${delta.hpGain} HP)`);
  if (alloc.armor > 0) parts.push(`Hộ giáp +${alloc.armor} (+${delta.armorGain} Giáp)`);
  if (alloc.spirit > 0) parts.push(`Thần thức +${alloc.spirit} (+${delta.chakraGain} NL)`);

  appendLog(
    state,
    'Phân bổ điểm tiềm năng',
    `Đã xác nhận dùng ${delta.spent} điểm: ${parts.join(', ')}. Còn lại ${p.freeStatPoints} điểm.`,
    'system'
  );

  return state;
}

// ============================================================================
// CHỢ GIAO DỊCH (MỞ CỐ ĐỊNH, LÀM MỚI MỖI 1 NĂM, MUA TRANG BỊ / ĐAN DƯỢC & BÁN ĐỒ)
// ============================================================================

const SLOT_LABELS_VI: Record<EquipmentSlot, string> = {
  weapon: 'Vũ khí',
  helm: 'Giáp',
  ring: 'Nhẫn',
  necklace: 'Dây chuyền',
};

export function getEquipmentDisplayMeta(item: CollectedEquipmentItem): {
  name: string;
  level: number;
  slotLabel: string;
} {
  if (item.slot === 'weapon') {
    const def = WEAPON_MAP[item.itemId];
    return {
      name: def?.viName || item.itemId,
      level: def?.level || 1,
      slotLabel: SLOT_LABELS_VI.weapon,
    };
  }
  if (item.slot === 'helm') {
    const def = ARMOR_MAP[item.itemId];
    return {
      name: def?.viName || item.itemId,
      level: def?.level || 1,
      slotLabel: SLOT_LABELS_VI.helm,
    };
  }
  const def = ACCESSORY_MAP[item.itemId];
  return {
    name: def?.viName || item.itemId,
    level: def?.level || 1,
    slotLabel: SLOT_LABELS_VI[item.slot],
  };
}

export function getEquipmentBuyPrice(item: CollectedEquipmentItem): number {
  const meta = getEquipmentDisplayMeta(item);
  const qualityMult = EQUIPMENT_RARITY_META[item.quality]?.qualityMult ?? 1.0;
  const slotFactor = item.slot === 'weapon' ? 1.15 : item.slot === 'helm' ? 1.05 : 1.0;
  const enhanceFactor = 1 + (item.enhance || 0) * 0.14;
  return Math.max(22, Math.round((20 + meta.level * 1.45) * qualityMult * slotFactor * enhanceFactor));
}

export function getEquipmentSellPrice(item: CollectedEquipmentItem): number {
  return Math.max(8, Math.round(getEquipmentBuyPrice(item) * 0.42));
}

export function getPillSellPrice(pillId: string): number {
  const pill = PILL_MAP[pillId];
  if (!pill) return 5;
  return Math.max(6, Math.round(pill.basePrice * 0.45));
}

function rollMarketEquipmentForSlot(
  state: RoguelikeRunState,
  slot: EquipmentSlot,
  indexSalt: number
): CollectedEquipmentItem | null {
  const effectiveLevelAnchor = Math.max(state.regionIndex, Math.floor(state.player.realmIndex / 2));
  const regionRanges: [number, number][] = [
    [1, 18],
    [12, 32],
    [25, 48],
    [40, 62],
    [52, 75],
  ];
  const [minLv, maxLv] =
    regionRanges[Math.max(0, Math.min(regionRanges.length - 1, effectiveLevelAnchor))];

  let itemId: string | null = null;
  let itemLevel = minLv;

  if (slot === 'weapon') {
    const pool = WEAPONS.filter((w) => w.level >= minLv && w.level <= maxLv);
    const chosen = pickWithRng(state, pool.length > 0 ? pool : WEAPONS);
    if (chosen) {
      itemId = chosen.id;
      itemLevel = chosen.level;
    }
  } else if (slot === 'helm') {
    const pool = ARMORS.filter((a) => a.level >= minLv && a.level <= maxLv);
    const chosen = pickWithRng(state, pool.length > 0 ? pool : ARMORS);
    if (chosen) {
      itemId = chosen.id;
      itemLevel = chosen.level;
    }
  } else if (slot === 'ring') {
    const pool = RINGS.filter((r) => r.level >= minLv && r.level <= maxLv);
    const chosen = pickWithRng(state, pool.length > 0 ? pool : RINGS);
    if (chosen) {
      itemId = chosen.id;
      itemLevel = chosen.level;
    }
  } else {
    const pool = NECKLACES.filter((n) => n.level >= minLv && n.level <= maxLv);
    const chosen = pickWithRng(state, pool.length > 0 ? pool : NECKLACES);
    if (chosen) {
      itemId = chosen.id;
      itemLevel = chosen.level;
    }
  }

  if (!itemId) return null;

  const r = nextRand(state);
  let quality: EquipmentQuality = 'pham';
  if (r < 0.08 && effectiveLevelAnchor >= 2) quality = 'thien';
  else if (r < 0.24 && effectiveLevelAnchor >= 1) quality = 'dia';
  else if (r < 0.52) quality = 'huyen';
  else if (r < 0.84) quality = 'linh';
  else quality = 'pham';

  const affixes = rollEquipmentAffixes(slot, itemLevel, quality, undefined, () => nextRand(state));
  const uid = `mkt-eq-${state.player.age}-${state.step}-${indexSalt}-${Math.floor(nextRand(state) * 1_000_000)}`;
  return {
    uid,
    slot,
    itemId,
    enhance: 0,
    quality,
    affixes,
  };
}

export function buildAnnualMarketItems(state: RoguelikeRunState): ShopItem[] {
  const items: ShopItem[] = [];
  const p = state.player;
  const ageTag = p.age;

  // 1) 4 trang bị đủ cả 4 loại (Vũ khí, Giáp, Nhẫn, Dây chuyền)
  const slots: EquipmentSlot[] = ['weapon', 'helm', 'ring', 'necklace'];
  slots.forEach((slot, idx) => {
    const eq = rollMarketEquipmentForSlot(state, slot, idx);
    if (!eq) return;
    const meta = getEquipmentDisplayMeta(eq);
    const rarityLabel = EQUIPMENT_RARITY_META[eq.quality]?.label || eq.quality;
    items.push({
      id: `mkt-gear-${ageTag}-${slot}-${idx}`,
      kind: 'equipment',
      refId: eq.itemId,
      name: meta.name,
      description: `${meta.slotLabel} · Cấp ${meta.level} · ${rarityLabel} (${eq.affixes.length} dòng)`,
      price: getEquipmentBuyPrice(eq),
      equipmentData: eq,
      stock: 1,
      soldCount: 0,
    });
  });

  // 2) Đan dược cất vào túi (3 đan cơ bản luôn có + 2 đan luân phiên cao cấp, không trùng bùa độc quyền Tông Môn)
  const corePillIds = ['pill_hoi_huyet_tieu', 'pill_tu_khi', 'pill_tich_linh'];
  const rotatingPool = PILLS.filter(
    (pill) => pill.itemKind !== 'talisman' && !corePillIds.includes(pill.id)
  );
  const pickedRotating = shuffleWithRng(state, rotatingPool).slice(0, 2);
  const selectedPills = [
    ...corePillIds.map((id) => PILL_MAP[id]).filter(Boolean),
    ...pickedRotating,
  ];

  selectedPills.forEach((pill, idx) => {
    items.push({
      id: `mkt-pill-${ageTag}-${pill.id}-${idx}`,
      kind: 'pill',
      refId: pill.id,
      name: pill.name,
      description: pill.description,
      price: pill.basePrice,
      stock: pill.maxUsesPerRun ? 1 : 3,
      soldCount: 0,
    });
  });

  // 3) 1 Bảo vật hoặc 1 Kỹ năng hiếm nếu còn hàng phù hợp khu vực
  const artCandidates = ARTIFACTS.filter(
    (a) =>
      artifactAllowedAtRegion(a.id, state.regionIndex) &&
      !p.artifacts.includes(a.id) &&
      (a.element === 'neutral' || a.element === p.affinity)
  );
  if (artCandidates.length > 0) {
    const pickedArt = pickWithRng(state, artCandidates);
    const price = pickedArt.rarity === 'than' ? 180 : pickedArt.rarity === 'huyen' ? 110 : 60;
    items.push({
      id: `mkt-art-${ageTag}-${pickedArt.id}`,
      kind: 'artifact',
      refId: pickedArt.id,
      name: pickedArt.name,
      description: `${pickedArt.description}`,
      price,
      stock: 1,
      soldCount: 0,
    });
  }

  const skillCandidates = getShopSkillPool(p.unlockedSkills);
  if (skillCandidates.length > 0) {
    const pickedSkill = pickWithRng(state, skillCandidates);
    items.push({
      id: `mkt-skill-${ageTag}-${pickedSkill.id}`,
      kind: 'skill',
      refId: pickedSkill.id,
      name: pickedSkill.viName,
      description: pickedSkill.desc,
      price: pickedSkill.price,
      stock: 1,
      soldCount: 0,
    });
  }

  return items;
}

function sectTasksNeedRefresh(state: RoguelikeRunState): boolean {
  if (!state.player.sect) return false;
  if (state.sectTasksSectId !== state.player.sect) return true;
  if (state.sectTasksAge !== state.player.age) return true;
  if (!state.sectTasks || state.sectTasks.length < 5) return true;
  return state.sectTasks.some((t) => !t.difficulty);
}

function refreshAnnualStateInPlace(state: RoguelikeRunState): void {
  if (state.marketGeneratedAge !== state.player.age || !state.marketItems?.length) {
    state.marketItems = buildAnnualMarketItems(state);
    state.marketGeneratedAge = state.player.age;
    state.marketDiscountPct = 0;
  }
  if (sectTasksNeedRefresh(state)) {
    state.sectTasks = buildSectTasksForYear(state, state.player.sect!);
    state.sectTasksAge = state.player.age;
    state.sectTasksSectId = state.player.sect;
  }
}

export function ensureMarketAndSectFresh(prevState: RoguelikeRunState): RoguelikeRunState {
  const needsMarket =
    prevState.marketGeneratedAge !== prevState.player.age ||
    !prevState.marketItems ||
    prevState.marketItems.length === 0;
  const needsSectTasks = sectTasksNeedRefresh(prevState);

  if (!needsMarket && !needsSectTasks) return prevState;
  const state: RoguelikeRunState = structuredClone(prevState);
  refreshAnnualStateInPlace(state);
  return state;
}

export function getEffectiveShopPrice(basePrice: number, discountPct = 0): number {
  if (!discountPct || discountPct <= 0) return basePrice;
  return Math.max(1, Math.round(basePrice * (1 - discountPct / 100)));
}

export function buyMarketItem(
  prevState: RoguelikeRunState,
  itemId: string
): { state: RoguelikeRunState; notice?: string; error?: string } {
  const baseState = ensureMarketAndSectFresh(prevState);
  const state: RoguelikeRunState = structuredClone(baseState);
  const list = state.marketItems || [];
  const item = list.find((i) => i.id === itemId);
  if (!item) return { state: prevState, error: 'Vật phẩm không còn trong chợ.' };

  const maxStock = typeof item.stock === 'number' ? item.stock : 1;
  const soldCount = item.soldCount || (item.purchased ? 1 : 0);
  if (soldCount >= maxStock) {
    return { state: prevState, error: 'Mặt hàng này đã hết trong năm nay.' };
  }

  const finalPrice = getEffectiveShopPrice(item.price, state.marketDiscountPct || 0);
  if (state.player.yangYuanStones < finalPrice) {
    return { state: prevState, error: `Không đủ linh thạch (cần ${finalPrice}).` };
  }

  state.player.yangYuanStones -= finalPrice;
  item.soldCount = soldCount + 1;
  item.purchased = item.soldCount >= maxStock;

  if (state.activeShop) {
    const mirror = state.activeShop.find((x) => x.id === itemId);
    if (mirror) {
      mirror.soldCount = item.soldCount;
      mirror.purchased = item.purchased;
    }
  }

  let notice = '';
  if (item.kind === 'equipment' && item.equipmentData) {
    if (!state.player.equipmentBag) state.player.equipmentBag = [];
    const clonedGear: CollectedEquipmentItem = {
      ...item.equipmentData,
      uid: `bag-eq-${state.player.age}-${Date.now()}-${Math.floor(nextRand(state) * 10000)}`,
      affixes: item.equipmentData.affixes.map((a) => ({ ...a })),
    };
    state.player.equipmentBag.push(clonedGear);
    notice = `Đã mua ${item.name} (-${finalPrice} linh thạch) và cất vào Túi trữ vật.`;
    appendLog(state, 'Mua trang bị', notice, 'system');
  } else if (item.kind === 'pill') {
    if (!state.player.consumableBag) state.player.consumableBag = [];
    const existing = state.player.consumableBag.find((s) => s.pillId === item.refId);
    if (existing) {
      existing.quantity += 1;
    } else {
      state.player.consumableBag.push({ pillId: item.refId, quantity: 1 });
    }
    notice = `Đã mua 1 ${item.name} (-${finalPrice} linh thạch) và cất vào Túi trữ vật.`;
    appendLog(state, 'Mua đan dược', notice, 'system');
  } else if (item.kind === 'artifact') {
    applyArtifactMods(state.player, item.refId);
    notice = `Đã mua bảo vật ${item.name} (-${finalPrice} linh thạch).`;
    appendLog(state, 'Mua bảo vật', notice, 'system');
  } else if (item.kind === 'skill') {
    resolveSkillGrant(state.player, item.refId);
    notice = `Đã lĩnh ngộ bí kíp ${item.name} (-${finalPrice} linh thạch).`;
    appendLog(state, 'Mua kỹ năng', notice, 'system');
  }

  return { state, notice };
}

export function sellBagEquipment(
  prevState: RoguelikeRunState,
  uid: string
): { state: RoguelikeRunState; notice?: string; error?: string } {
  const bag = prevState.player.equipmentBag || [];
  const item = bag.find((it) => it.uid === uid);
  if (!item) return { state: prevState, error: 'Không tìm thấy trang bị trong túi.' };
  if (prevState.player.equippedBagUids?.[item.slot] === uid) {
    return { state: prevState, error: 'Hãy tháo trang bị đang mặc trước khi bán.' };
  }

  const state: RoguelikeRunState = structuredClone(prevState);
  const price = getEquipmentSellPrice(item);
  const meta = getEquipmentDisplayMeta(item);
  state.player.equipmentBag = (state.player.equipmentBag || []).filter((it) => it.uid !== uid);
  state.player.yangYuanStones += price;

  const notice = `Đã bán ${meta.name} thu về +${price} linh thạch.`;
  appendLog(state, 'Bán trang bị', notice, 'system');
  return { state, notice };
}

export function sellBagPill(
  prevState: RoguelikeRunState,
  pillId: string,
  amount: number = 1
): { state: RoguelikeRunState; notice?: string; error?: string } {
  const bag = prevState.player.consumableBag || [];
  const stack = bag.find((s) => s.pillId === pillId);
  if (!stack || stack.quantity <= 0) {
    return { state: prevState, error: 'Không có đan dược này trong túi.' };
  }
  const sellQty = Math.max(1, Math.min(stack.quantity, Math.floor(amount)));
  const pill = PILL_MAP[pillId];
  const unitPrice = getPillSellPrice(pillId);
  const totalGain = unitPrice * sellQty;

  const state: RoguelikeRunState = structuredClone(prevState);
  const target = (state.player.consumableBag || []).find((s) => s.pillId === pillId);
  if (target) {
    target.quantity -= sellQty;
  }
  state.player.consumableBag = (state.player.consumableBag || []).filter((s) => s.quantity > 0);
  state.player.yangYuanStones += totalGain;

  const notice = `Đã bán ${sellQty} ${pill?.name || pillId} thu về +${totalGain} linh thạch.`;
  appendLog(state, 'Bán đan dược', notice, 'system');
  return { state, notice };
}

export function useConsumablePill(
  prevState: RoguelikeRunState,
  pillId: string
): { state: RoguelikeRunState; notice?: string; error?: string } {
  const pill = PILL_MAP[pillId];
  if (!pill) return { state: prevState, error: 'Không rõ loại đan dược.' };
  const bag = prevState.player.consumableBag || [];
  const stack = bag.find((s) => s.pillId === pillId);
  if (!stack || stack.quantity <= 0) {
    return { state: prevState, error: 'Trong túi đã hết loại đan này.' };
  }

  const usedCount = prevState.player.pillUsageCounts?.[pillId] || 0;
  if (pill.maxUsesPerRun && usedCount >= pill.maxUsesPerRun) {
    return {
      state: prevState,
      error: `Đã đạt giới hạn sử dụng ${pill.name} (${usedCount}/${pill.maxUsesPerRun} viên/lượt).`,
    };
  }

  if (pill.effectType === 'heal_hp_pct' && prevState.player.currentHp >= prevState.player.stats.maxHp) {
    return { state: prevState, error: 'Sinh lực đang đầy, không cần dùng đan hồi máu.' };
  }
  if (
    pill.effectType === 'restore_nl_pct' &&
    prevState.player.currentChakra >= prevState.player.stats.maxChakra
  ) {
    return { state: prevState, error: 'Nguyên lực đang đầy, không cần bổ sung.' };
  }

  if (
    pill.effectType === 'buff_next_battle_dmg_pct' &&
    (prevState.player.nextBattleDmgBuffPct || 0) >= pill.value
  ) {
    return {
      state: prevState,
      error: `Đang có bùa +${prevState.player.nextBattleDmgBuffPct}% sát thương cho trận tiếp theo, hãy vào trận trước khi dùng thêm.`,
    };
  }

  const state: RoguelikeRunState = structuredClone(prevState);
  const p = state.player;
  const targetStack = (p.consumableBag || []).find((s) => s.pillId === pillId);
  if (!targetStack || targetStack.quantity <= 0) return { state: prevState };

  targetStack.quantity -= 1;
  p.consumableBag = (p.consumableBag || []).filter((s) => s.quantity > 0);
  if (!p.pillUsageCounts) p.pillUsageCounts = {};

  let notice = '';
  if (pill.effectType === 'heal_hp_pct') {
    const heal = Math.max(1, Math.round((p.stats.maxHp * pill.value) / 100));
    const before = p.currentHp;
    p.currentHp = Math.min(p.stats.maxHp, p.currentHp + heal);
    const actual = p.currentHp - before;
    notice = `Dùng ${pill.name}, hồi phục +${actual} HP (${p.currentHp}/${p.stats.maxHp}).`;
  } else if (pill.effectType === 'restore_nl_pct') {
    const restore = Math.max(1, Math.round((p.stats.maxChakra * pill.value) / 100));
    const before = p.currentChakra;
    p.currentChakra = Math.min(p.stats.maxChakra, p.currentChakra + restore);
    const actual = p.currentChakra - before;
    notice = `Dùng ${pill.name}, hồi phục +${actual} Nguyên lực.`;
  } else if (pill.effectType === 'add_exp') {
    const gained = grantExp(p, pill.value);
    const breaks = checkRealmBreakthrough(state);
    notice = `Dùng ${pill.name}, hấp thu +${gained} Tu Vi${breaks.length ? ` · ${breaks.join(' ')}` : ''}.`;
  } else if (pill.effectType === 'boost_atk') {
    p.stats.atkMin += pill.value;
    p.stats.atkMax += pill.value;
    p.pillUsageCounts[pillId] = usedCount + 1;
    notice = `Dùng ${pill.name}, Công Min/Max tăng vĩnh viễn +${pill.value} (${p.pillUsageCounts[pillId]}/${pill.maxUsesPerRun}).`;
  } else if (pill.effectType === 'boost_hp_armor') {
    const armorGain = pill.secondaryValue || 0;
    p.stats.maxHp += pill.value;
    p.currentHp = Math.min(p.stats.maxHp, p.currentHp + pill.value);
    p.stats.armor += armorGain;
    p.pillUsageCounts[pillId] = usedCount + 1;
    notice = `Dùng ${pill.name}, tăng vĩnh viễn +${pill.value} HP tối đa và +${armorGain} Giáp (${p.pillUsageCounts[pillId]}/${pill.maxUsesPerRun}).`;
  } else if (pill.effectType === 'buff_next_battle_dmg_pct') {
    p.nextBattleDmgBuffPct = pill.value;
    notice = `Đã kích hoạt ${pill.name}: +${pill.value}% tổng sát thương cho trận đánh tiếp theo!`;
  }

  appendLog(state, `Sử dụng ${pill.name}`, notice, 'system');
  return { state, notice };
}

// ============================================================================
// TÔNG MÔN (GIA NHẬP, ĐỔI TÔNG MÔN MẤT CỐNG HIẾN, NHIỆM VỤ THƯỜNG, BOSS TÔNG MÔN)
// ============================================================================

function applySectBonusStats(player: PlayerCharacter, sectId: string, sign: 1 | -1): void {
  const sect = SECTS.find((s) => s.id === sectId);
  if (!sect?.bonusStats) return;
  const b = sect.bonusStats;

  if (b.maxHp) {
    player.stats.maxHp = Math.max(50, player.stats.maxHp + sign * b.maxHp);
    if (sign > 0) {
      player.currentHp = Math.min(player.stats.maxHp, player.currentHp + b.maxHp);
    } else {
      player.currentHp = Math.min(player.stats.maxHp, Math.max(1, player.currentHp));
    }
  }
  if (b.maxChakra) {
    player.stats.maxChakra = Math.max(50, player.stats.maxChakra + sign * b.maxChakra);
    if (sign > 0) {
      player.currentChakra = Math.min(player.stats.maxChakra, player.currentChakra + b.maxChakra);
    } else {
      player.currentChakra = Math.min(player.stats.maxChakra, Math.max(0, player.currentChakra));
    }
  }
  if (b.atkMin) player.stats.atkMin = Math.max(10, player.stats.atkMin + sign * b.atkMin);
  if (b.atkMax) player.stats.atkMax = Math.max(player.stats.atkMin, player.stats.atkMax + sign * b.atkMax);
  if (b.armor) player.stats.armor = Math.max(0, player.stats.armor + sign * b.armor);
  if (b.speedSec) {
    player.stats.speedSec = Number(Math.max(1.2, player.stats.speedSec + sign * b.speedSec).toFixed(2));
  }
  if (b.critPct) player.stats.critPct = Math.max(0, player.stats.critPct + sign * b.critPct);
  if (b.hitPct) player.stats.hitPct = Math.max(0, player.stats.hitPct + sign * b.hitPct);
  if (b.blockPct) player.stats.blockPct = Math.max(0, player.stats.blockPct + sign * b.blockPct);
  if (b.armorBreak) player.stats.armorBreak = Math.max(0, player.stats.armorBreak + sign * b.armorBreak);
  if (b.piercePct) player.stats.piercePct = Math.max(0, player.stats.piercePct + sign * b.piercePct);
  if (b.critDmgMult) {
    player.stats.critDmgMult = Number(Math.max(1.2, player.stats.critDmgMult + sign * b.critDmgMult).toFixed(2));
  }
  if (b.regenPerAction) {
    player.stats.regenPerAction = Math.max(0, player.stats.regenPerAction + sign * b.regenPerAction);
  }
}

function addPillToBag(player: PlayerCharacter, pillId: string, qty = 1): void {
  if (!player.consumableBag) player.consumableBag = [];
  const existing = player.consumableBag.find((s) => s.pillId === pillId);
  if (existing) {
    existing.quantity += qty;
  } else {
    player.consumableBag.push({ pillId, quantity: qty });
  }
}

function rollSectEquipmentByDifficulty(
  state: RoguelikeRunState,
  difficulty: SectTaskDifficulty
): CollectedEquipmentItem | null {
  const slots: EquipmentSlot[] = ['weapon', 'helm', 'ring', 'necklace'];
  const slot = pickWithRng(state, slots);
  const effectiveLevelAnchor = Math.max(state.regionIndex, Math.floor(state.player.realmIndex / 2));
  const regionRanges: [number, number][] = [
    [1, 18],
    [12, 32],
    [25, 48],
    [40, 62],
    [52, 75],
  ];
  const [minLv, maxLv] =
    regionRanges[Math.max(0, Math.min(regionRanges.length - 1, effectiveLevelAnchor))];

  let itemId: string | null = null;
  let itemLevel = minLv;

  if (slot === 'weapon') {
    const pool = WEAPONS.filter((w) => w.level >= minLv && w.level <= maxLv);
    const chosen = pickWithRng(state, pool.length > 0 ? pool : WEAPONS);
    if (chosen) {
      itemId = chosen.id;
      itemLevel = chosen.level;
    }
  } else if (slot === 'helm') {
    const pool = ARMORS.filter((a) => a.level >= minLv && a.level <= maxLv);
    const chosen = pickWithRng(state, pool.length > 0 ? pool : ARMORS);
    if (chosen) {
      itemId = chosen.id;
      itemLevel = chosen.level;
    }
  } else if (slot === 'ring') {
    const pool = RINGS.filter((r) => r.level >= minLv && r.level <= maxLv);
    const chosen = pickWithRng(state, pool.length > 0 ? pool : RINGS);
    if (chosen) {
      itemId = chosen.id;
      itemLevel = chosen.level;
    }
  } else {
    const pool = NECKLACES.filter((n) => n.level >= minLv && n.level <= maxLv);
    const chosen = pickWithRng(state, pool.length > 0 ? pool : NECKLACES);
    if (chosen) {
      itemId = chosen.id;
      itemLevel = chosen.level;
    }
  }

  if (!itemId) return null;

  const r = nextRand(state);
  let quality: EquipmentQuality = 'pham';
  if (difficulty === 'extreme') {
    quality = r < 0.55 ? 'thien' : 'dia';
  } else if (difficulty === 'danger') {
    if (r < 0.16) quality = 'thien';
    else if (r < 0.72) quality = 'dia';
    else quality = 'huyen';
  } else if (difficulty === 'hard') {
    if (r < 0.12) quality = 'dia';
    else if (r < 0.58) quality = 'huyen';
    else quality = 'linh';
  } else {
    quality = r < 0.3 ? 'linh' : 'pham';
  }

  const affixes = rollEquipmentAffixes(slot, itemLevel, quality, undefined, () => nextRand(state));
  const uid = `sect-eq-${state.player.age}-${state.step}-${Math.floor(nextRand(state) * 1_000_000)}`;
  return {
    uid,
    slot,
    itemId,
    enhance: 0,
    quality,
    affixes,
  };
}

function rollSectTaskBonusLoot(
  state: RoguelikeRunState,
  difficulty: SectTaskDifficulty,
  gearChancePct: number,
  pillChancePct: number
): string[] {
  const lootParts: string[] = [];
  const p = state.player;

  if (gearChancePct > 0 && nextRand(state) * 100 < gearChancePct) {
    const eq = rollSectEquipmentByDifficulty(state, difficulty);
    if (eq) {
      if (!p.equipmentBag) p.equipmentBag = [];
      p.equipmentBag.push(eq);
      const meta = getEquipmentDisplayMeta(eq);
      const rarityLabel = EQUIPMENT_RARITY_META[eq.quality]?.shortLabel || eq.quality;
      lootParts.push(`Trang bị: ${meta.name} (${rarityLabel})`);
    }
  }

  if (pillChancePct > 0 && nextRand(state) * 100 < pillChancePct) {
    const pillPoolByDiff: Record<SectTaskDifficulty, string[]> = {
      normal: ['pill_hoi_huyet_tieu'],
      hard: ['pill_hoi_huyet_tieu', 'pill_tu_khi', 'pill_tich_linh'],
      danger: ['pill_hoi_huyet_dai', 'pill_tich_linh', 'talisman_chien_y_20'],
      extreme: ['pill_pha_canh', 'pill_hoi_huyet_dai', 'talisman_chien_y_20', 'talisman_pha_tran_35'],
    };
    const pool = pillPoolByDiff[difficulty];
    const pickedId = pickWithRng(state, pool);
    const pillDef = PILL_MAP[pickedId];
    if (pillDef) {
      addPillToBag(p, pillDef.id, 1);
      lootParts.push(`Vật phẩm: ${pillDef.name}`);
    }
  }

  return lootParts;
}

export function buildSectTasksForYear(state: RoguelikeRunState, sectId: string): SectTaskItem[] {
  const sect = SECTS.find((s) => s.id === sectId);
  const profile = getSectProfile(sectId);
  const scaleTier = Math.max(sect?.realmReq || 0, state.player.realmIndex);
  const baseScaleMult = 1 + scaleTier * 0.14;

  // Pool phong phú để chọn ngẫu nhiên đúng 5 nhiệm vụ mỗi năm
  const candidateTemplates = [...profile.taskTemplates, ...EXTRA_SECT_MISSION_TEMPLATES];
  const pickedTemplates = shuffleWithRng(state, candidateTemplates).slice(0, 5);

  const bonusDifficulty = pickWithRng<SectTaskDifficulty>(state, [
    'normal',
    'hard',
    'danger',
    'extreme',
  ]);
  const difficulties = shuffleWithRng<SectTaskDifficulty>(state, [
    'normal',
    'hard',
    'danger',
    'extreme',
    bonusDifficulty,
  ]);

  return pickedTemplates.map((tpl, idx) => {
    const difficulty = difficulties[idx] || 'normal';
    const diffMeta = SECT_TASK_DIFFICULTY_META[difficulty];
    return {
      id: `st-${sectId}-${state.player.age}-${tpl.key}-${idx}`,
      sectId,
      title: tpl.title,
      description: tpl.description,
      kind: tpl.kind,
      difficulty,
      expReward: Math.round(tpl.expBase * baseScaleMult * diffMeta.rewardMult),
      stoneReward: Math.round(tpl.stoneBase * baseScaleMult * diffMeta.rewardMult),
      contributionReward: Math.round(tpl.contribution * diffMeta.rewardMult),
      gearDropChancePct: diffMeta.gearDropChancePct,
      pillDropChancePct: diffMeta.pillDropChancePct,
      enemyTierOffset: (tpl.enemyTierOffset ?? 0) + diffMeta.tierDelta,
      checkStat: tpl.checkStat,
      completed: false,
    };
  });
}

export function buySectTreasuryItem(
  prevState: RoguelikeRunState,
  pillId: string
): { state: RoguelikeRunState; notice?: string; error?: string } {
  const pPrev = prevState.player;
  if (!pPrev.sect) {
    return { state: prevState, error: 'Cần gia nhập Tông Môn để đổi vật phẩm cống hiến.' };
  }
  const item = SECT_TREASURY_ITEMS.find((i) => i.id === pillId);
  if (!item || !item.sectContributionPrice) {
    return { state: prevState, error: 'Vật phẩm không có trong Tàng Bảo Các.' };
  }
  const cost = item.sectContributionPrice;
  const currentContrib = pPrev.sectContribution || 0;
  if (currentContrib < cost) {
    return {
      state: prevState,
      error: `Không đủ điểm cống hiến (cần ${cost}, hiện có ${currentContrib}).`,
    };
  }

  const state: RoguelikeRunState = structuredClone(prevState);
  state.player.sectContribution = (state.player.sectContribution || 0) - cost;
  addPillToBag(state.player, item.id, 1);

  const notice = `Đã đổi 1 ${item.name} (-${cost} cống hiến) và cất vào Túi trữ vật.`;
  appendLog(state, 'Đổi bảo vật Tông Môn', notice, 'system');
  return { state, notice };
}

export interface SectTrialInspection {
  sectId: string;
  playerLevel: number;
  minLevel: number;
  levelMet: boolean;
  body: number;
  spirit: number;
  minBody: number;
  minSpirit: number;
  statsMet: boolean;
  onYearlyCooldown: boolean;
  retryAvailableAtAge: number;
  isCurrentSect: boolean;
  willSwitchSect: boolean;
  oldSectName: string | null;
  lostContribution: number;
}

export function inspectSectTrial(state: RoguelikeRunState, targetSectId: string): SectTrialInspection | null {
  const targetSect = SECTS.find((s) => s.id === targetSectId);
  if (!targetSect) return null;
  const p = state.player;
  const playerLevel = getPlayerCultivationLevel(p);
  const minLevel = targetSect.minLevel || (targetSect.tier === 'high' ? 50 : 10);
  const body = computeBody(p);
  const spirit = computeSpirit(p);
  const minBody = targetSect.trialReq?.minBody ?? (targetSect.tier === 'high' ? 32 : 15);
  const minSpirit = targetSect.trialReq?.minSpirit ?? (targetSect.tier === 'high' ? 30 : 14);
  const cooldownAge = p.sectTrialCooldowns?.[targetSectId];
  const onYearlyCooldown = typeof cooldownAge === 'number' && cooldownAge >= p.age;
  const oldSectName = p.sect ? SECTS.find((s) => s.id === p.sect)?.name || p.sect : null;

  return {
    sectId: targetSectId,
    playerLevel,
    minLevel,
    levelMet: playerLevel >= minLevel,
    body,
    spirit,
    minBody,
    minSpirit,
    statsMet: body >= minBody && spirit >= minSpirit,
    onYearlyCooldown,
    retryAvailableAtAge: onYearlyCooldown ? cooldownAge + 1 : p.age,
    isCurrentSect: p.sect === targetSectId,
    willSwitchSect: Boolean(p.sect && p.sect !== targetSectId),
    oldSectName,
    lostContribution: p.sect ? p.sectContribution || 0 : 0,
  };
}

function commitSectAdmission(
  state: RoguelikeRunState,
  targetSectId: string,
  viaLabel: string
): string {
  const targetSect = SECTS.find((s) => s.id === targetSectId)!;
  const p = state.player;
  const oldSectId = p.sect;
  const lostContribution = p.sectContribution || 0;

  if (oldSectId) {
    applySectBonusStats(p, oldSectId, -1);
    p.sectContribution = 0;
  } else if (typeof p.sectContribution !== 'number') {
    p.sectContribution = 0;
  }

  p.sect = targetSectId;
  if (p.sectTrialCooldowns && p.sectTrialCooldowns[targetSectId] !== undefined) {
    delete p.sectTrialCooldowns[targetSectId];
  }
  applySectBonusStats(p, targetSectId, 1);
  if (targetSect.loreId) unlockLore(state, targetSect.loreId);

  state.sectTasks = buildSectTasksForYear(state, targetSectId);
  state.sectTasksAge = p.age;
  state.sectTasksSectId = targetSectId;

  const oldName = oldSectId ? SECTS.find((s) => s.id === oldSectId)?.name || oldSectId : null;
  const notice = oldName
    ? `${viaLabel} thành công! Đã rời ${oldName} (xóa ${lostContribution} cống hiến & buff cũ) để gia nhập ${targetSect.name}.`
    : `${viaLabel} thành công! Chính thức gia nhập ${targetSect.name}.`;

  appendLog(state, oldName ? 'Thăng tông / Đổi tông môn' : 'Vượt khảo hạch nhập môn', notice, 'system');
  return notice;
}

function validateSectTrialEligibility(
  prevState: RoguelikeRunState,
  targetSectId: string
): { error?: string; inspection?: SectTrialInspection } {
  const inspection = inspectSectTrial(prevState, targetSectId);
  const targetSect = SECTS.find((s) => s.id === targetSectId);
  if (!inspection || !targetSect) {
    return { error: 'Không tìm thấy tông môn.' };
  }
  if (inspection.isCurrentSect) {
    return { error: `Bạn đang là đệ tử của ${targetSect.name}.` };
  }
  if (!inspection.levelMet) {
    return {
      error:
        targetSect.tier === 'high'
          ? `Tông môn cấp cao yêu cầu tối thiểu Cấp ${inspection.minLevel} (hiện Cấp ${inspection.playerLevel}).`
          : `Tông môn yêu cầu tối thiểu Cấp ${inspection.minLevel} mới được tham gia khảo hạch (hiện Cấp ${inspection.playerLevel}).`,
    };
  }
  if (inspection.onYearlyCooldown) {
    return {
      error: `Bạn đã thất bại khảo hạch ${targetSect.name} trong năm nay (Tuổi ${prevState.player.age}). Hãy chờ sang năm sau (Tuổi ${inspection.retryAvailableAtAge}) để thử lại.`,
    };
  }
  return { inspection };
}

export function attemptSectTrialByStats(
  prevState: RoguelikeRunState,
  targetSectId: string
): { state: RoguelikeRunState; notice?: string; error?: string } {
  const check = validateSectTrialEligibility(prevState, targetSectId);
  if (check.error || !check.inspection) {
    return { state: prevState, error: check.error };
  }
  const ins = check.inspection;
  if (!ins.statsMet) {
    return {
      state: prevState,
      error: `Chưa đạt điều kiện miễn chiến (Cần Thể chất ≥ ${ins.minBody} [hiện ${ins.body}] và Thần thức ≥ ${ins.minSpirit} [hiện ${ins.spirit}]). Hãy chọn Đấu khảo hạch hoặc tu luyện thêm.`,
    };
  }
  const state: RoguelikeRunState = structuredClone(prevState);
  const notice = commitSectAdmission(state, targetSectId, 'Kiểm tra chỉ số khảo hạch');
  return { state, notice };
}

export function startSectTrialCombat(
  prevState: RoguelikeRunState,
  targetSectId: string
): { state: RoguelikeRunState; error?: string } {
  const check = validateSectTrialEligibility(prevState, targetSectId);
  if (check.error || !check.inspection) {
    return { state: prevState, error: check.error };
  }
  const targetSect = SECTS.find((s) => s.id === targetSectId)!;
  const state: RoguelikeRunState = structuredClone(prevState);
  const examiner = targetSect.trialExaminer || {
    name: `Khảo Hạch Sứ ${targetSect.name}`,
    title: 'Khảo Hạch Sứ Nhập Môn',
    tier: targetSect.tier === 'high' ? 5 : 1,
  };
  state.activeSectBattle = {
    kind: 'trial',
    refId: targetSect.id,
    sectId: targetSect.id,
    enemyName: examiner.name,
    enemyRoleLabel: `${targetSect.name} · ${examiner.title}`,
    tier: examiner.tier,
    isBoss: false,
    rewardExp: targetSect.tier === 'high' ? 95 : 28,
    rewardStones: targetSect.tier === 'high' ? 55 : 18,
    rewardContribution: 0,
  };
  return { state };
}

/** Legacy compatibility wrapper — enforces stat trial gate before allowing instant join. */
export function joinOrSwitchSect(
  prevState: RoguelikeRunState,
  targetSectId: string
): { state: RoguelikeRunState; notice?: string; error?: string } {
  return attemptSectTrialByStats(prevState, targetSectId);
}

export interface SectErrandChallengeInfo {
  checkStat: 'body' | 'spirit';
  statLabel: string;
  currentStat: number;
  reqStat: number;
  mpCost: number;
  canPayMp: boolean;
  successChancePct: number;
  backlashHp: number;
  ambushTier: number;
}

function inferErrandCheckStat(task: SectTaskItem): 'body' | 'spirit' {
  if (task.checkStat === 'body' || task.checkStat === 'spirit') {
    return task.checkStat;
  }
  const text = `${task.title} ${task.description}`.toLowerCase();
  if (
    /áp tiêu|tuần tra|kiếm|lôi|dược viên|hái|âm thạch|huyết|rèn|biên ải|mật thư|hộ tống/.test(
      text
    )
  ) {
    return 'body';
  }
  return 'spirit';
}

export function getSectErrandChallengeInfo(
  state: RoguelikeRunState,
  task: SectTaskItem
): SectErrandChallengeInfo {
  const diff: SectTaskDifficulty = task.difficulty || 'normal';
  const checkStat = inferErrandCheckStat(task);
  const sect = SECTS.find((s) => s.id === (task.sectId || state.player.sect));
  const scaleTier = Math.max(sect?.realmReq || 0, state.player.realmIndex);

  const mpRatioMap: Record<SectTaskDifficulty, number> = {
    normal: 0.25,
    hard: 0.35,
    danger: 0.45,
    extreme: 0.55,
  };
  const maxChakra = Math.max(1, state.player.stats.maxChakra);
  const mpCost = Math.min(maxChakra, Math.max(30, Math.round(maxChakra * mpRatioMap[diff])));
  const canPayMp = state.player.currentChakra >= mpCost;

  const diffDeltaMap: Record<SectTaskDifficulty, number> = {
    normal: 0,
    hard: 3,
    danger: 6,
    extreme: 10,
  };
  const reqStat =
    checkStat === 'body'
      ? Math.round(11 + scaleTier * 3.5 + diffDeltaMap[diff])
      : Math.round(11 + scaleTier * 2.8 + diffDeltaMap[diff]);
  const currentStat =
    checkStat === 'body' ? computeBody(state.player) : computeSpirit(state.player);

  const baseChanceMap: Record<SectTaskDifficulty, number> = {
    normal: 0.78,
    hard: 0.68,
    danger: 0.56,
    extreme: 0.44,
  };
  const rawChance = baseChanceMap[diff] + (currentStat - reqStat) * 0.025;
  const successChancePct = Math.round(Math.max(0.25, Math.min(0.94, rawChance)) * 100);

  const backlashMap: Record<SectTaskDifficulty, number> = {
    normal: 0.12,
    hard: 0.17,
    danger: 0.22,
    extreme: 0.28,
  };
  const backlashHp = Math.max(15, Math.round(state.player.stats.maxHp * backlashMap[diff]));
  const ambushTier = Math.max(0, Math.min(10, state.player.realmIndex + (task.enemyTierOffset || 0)));

  return {
    checkStat,
    statLabel: checkStat === 'body' ? 'Thể chất' : 'Thần thức',
    currentStat,
    reqStat,
    mpCost,
    canPayMp,
    successChancePct,
    backlashHp,
    ambushTier,
  };
}

export function attemptSectErrandTask(
  prevState: RoguelikeRunState,
  taskId: string,
  mode: 'skill' | 'combat'
): {
  state: RoguelikeRunState;
  outcome: 'success' | 'ambush' | 'combat' | 'blocked';
  notice?: string;
  error?: string;
} {
  const baseState = ensureMarketAndSectFresh(prevState);
  const pPrev = baseState.player;
  if (!pPrev.sect) {
    return { state: prevState, outcome: 'blocked', error: 'Bạn chưa gia nhập tông môn nào.' };
  }

  const task = (baseState.sectTasks || []).find((t) => t.id === taskId);
  if (!task || task.sectId !== pPrev.sect) {
    return { state: prevState, outcome: 'blocked', error: 'Nhiệm vụ không tồn tại.' };
  }
  if (task.completed) {
    return {
      state: prevState,
      outcome: 'blocked',
      error: 'Nhiệm vụ này đã hoàn thành trong năm nay.',
    };
  }
  if (task.kind !== 'errand') {
    return {
      state: prevState,
      outcome: 'blocked',
      error: 'Nhiệm vụ này cần giao chiến trực tiếp.',
    };
  }

  const info = getSectErrandChallengeInfo(baseState, task);
  const diffMeta = SECT_TASK_DIFFICULTY_META[task.difficulty || 'normal'];
  const sect = SECTS.find((s) => s.id === pPrev.sect);

  if (mode === 'combat') {
    const state: RoguelikeRunState = structuredClone(baseState);
    state.activeSectBattle = {
      kind: 'task',
      refId: task.id,
      sectId: pPrev.sect,
      enemyName: `Trấn áp: ${task.title}`,
      enemyRoleLabel: `${sect?.name || 'Tông môn'} · ${diffMeta.label}`,
      tier: info.ambushTier,
      isBoss: false,
      rewardExp: task.expReward,
      rewardStones: task.stoneReward,
      rewardContribution: task.contributionReward,
      difficulty: task.difficulty || 'normal',
      gearDropChancePct: task.gearDropChancePct ?? diffMeta.gearDropChancePct,
      pillDropChancePct: task.pillDropChancePct ?? diffMeta.pillDropChancePct,
    };
    return { state, outcome: 'combat' };
  }

  if (!info.canPayMp) {
    return {
      state: prevState,
      outcome: 'blocked',
      error: `Không đủ Nguyên lực để vận công (cần ${info.mpCost} NL, hiện có ${Math.round(pPrev.currentChakra)} NL). Hãy chọn Chủ động xuất chiến hoặc hồi phục Nguyên lực.`,
    };
  }

  const state: RoguelikeRunState = structuredClone(baseState);
  const targetTask = (state.sectTasks || []).find((t) => t.id === taskId);
  if (!targetTask) return { state: prevState, outcome: 'blocked' };

  const p = state.player;
  p.currentChakra = Math.max(0, p.currentChakra - info.mpCost);

  const rolledSuccess = nextRand(state) < info.successChancePct / 100;
  if (rolledSuccess) {
    targetTask.completed = true;
    const expGain = grantExp(p, targetTask.expReward);
    const stoneGain = grantStones(p, targetTask.stoneReward);
    p.sectContribution = (p.sectContribution || 0) + targetTask.contributionReward;
    const lootParts = rollSectTaskBonusLoot(
      state,
      targetTask.difficulty || 'normal',
      targetTask.gearDropChancePct ?? diffMeta.gearDropChancePct,
      targetTask.pillDropChancePct ?? diffMeta.pillDropChancePct
    );
    const breaks = checkRealmBreakthrough(state);

    const lootSuffix = lootParts.length ? ` · Nhận thêm: ${lootParts.join(', ')}` : '';
    const notice = `Vận công hoàn thành "${targetTask.title}" (${diffMeta.label}, -${info.mpCost} NL): +${expGain} EXP, +${stoneGain} linh thạch, +${targetTask.contributionReward} cống hiến${lootSuffix}${breaks.length ? ` · ${breaks.join(' ')}` : ''}.`;
    appendLog(state, 'Nhiệm vụ tông môn', notice, 'system');
    return { state, outcome: 'success', notice };
  }

  p.currentHp = Math.max(1, p.currentHp - info.backlashHp);
  state.activeSectBattle = {
    kind: 'task',
    refId: targetTask.id,
    sectId: p.sect!,
    enemyName: `Phục kích: ${targetTask.title}`,
    enemyRoleLabel: `${sect?.name || 'Tông môn'} · Biến cố ${diffMeta.label}`,
    tier: info.ambushTier,
    isBoss: false,
    rewardExp: targetTask.expReward,
    rewardStones: targetTask.stoneReward,
    rewardContribution: targetTask.contributionReward,
    difficulty: targetTask.difficulty || 'normal',
    gearDropChancePct: targetTask.gearDropChancePct ?? diffMeta.gearDropChancePct,
    pillDropChancePct: targetTask.pillDropChancePct ?? diffMeta.pillDropChancePct,
  };
  const ambushErr = `Gặp biến cố khi chấp hành "${targetTask.title}"! Hao tổn ${info.mpCost} NL, phản phệ mất ${info.backlashHp} HP và bị phục kích — hãy đánh bại kẻ địch để hoàn thành nhiệm vụ!`;
  appendLog(state, 'Biến cố sự vụ tông môn', ambushErr, 'battle');
  return { state, outcome: 'ambush', error: ambushErr };
}

export function startSectCombat(
  prevState: RoguelikeRunState,
  params: { kind: 'task' | 'boss'; refId: string }
): { state: RoguelikeRunState; error?: string } {
  const baseState = ensureMarketAndSectFresh(prevState);
  const p = baseState.player;
  if (!p.sect) return { state: prevState, error: 'Bạn chưa gia nhập tông môn nào.' };

  const state: RoguelikeRunState = structuredClone(baseState);
  const sect = SECTS.find((s) => s.id === p.sect);
  const profile = getSectProfile(p.sect);

  if (params.kind === 'task') {
    const task = (state.sectTasks || []).find((t) => t.id === params.refId);
    if (!task || task.completed || task.kind !== 'combat') {
      return { state: prevState, error: 'Nhiệm vụ chiến đấu không khả dụng.' };
    }
    const diffMeta = SECT_TASK_DIFFICULTY_META[task.difficulty || 'normal'];
    const tier = Math.max(0, Math.min(10, p.realmIndex + (task.enemyTierOffset || 0)));
    state.activeSectBattle = {
      kind: 'task',
      refId: task.id,
      sectId: p.sect,
      enemyName: task.title,
      enemyRoleLabel: `${sect?.name || 'Tông môn'} · ${diffMeta.label}`,
      tier,
      isBoss: false,
      rewardExp: task.expReward,
      rewardStones: task.stoneReward,
      rewardContribution: task.contributionReward,
      difficulty: task.difficulty || 'normal',
      gearDropChancePct: task.gearDropChancePct ?? diffMeta.gearDropChancePct,
      pillDropChancePct: task.pillDropChancePct ?? diffMeta.pillDropChancePct,
    };
    return { state };
  }

  const boss = profile.bosses.find((b) => b.id === params.refId);
  if (!boss) return { state: prevState, error: 'Không tìm thấy Boss tông môn.' };
  if (p.realmIndex < boss.realmReq) {
    const reqName = CULTIVATION_REALMS_11[boss.realmReq]?.name || `Cảnh giới ${boss.realmReq}`;
    return {
      state: prevState,
      error: `Cần đạt cảnh giới ${reqName} để khiêu chiến ${boss.name}.`,
    };
  }

  const tier = Math.max(boss.realmReq, Math.min(10, boss.realmReq + boss.tierOffset));
  state.activeSectBattle = {
    kind: 'boss',
    refId: boss.id,
    sectId: p.sect,
    enemyName: boss.name,
    enemyRoleLabel: `${sect?.name || 'Tông môn'} · ${boss.title}`,
    tier,
    isBoss: true,
    rewardExp: boss.rewardExp,
    rewardStones: boss.rewardStones,
    rewardContribution: boss.rewardContribution,
    unlockSkillId: boss.unlockSkillId,
  };
  return { state };
}

export function resolveSectBattleResult(
  prevState: RoguelikeRunState,
  outcome: 'win' | 'loss',
  remainingHpRatio?: number
): { state: RoguelikeRunState; notice?: string } {
  const battle = prevState.activeSectBattle;
  if (!battle) return { state: prevState };

  const state: RoguelikeRunState = structuredClone(prevState);
  state.activeSectBattle = null;
  const p = state.player;
  p.nextBattleDmgBuffPct = 0;

  if (outcome === 'loss') {
    if (battle.kind === 'trial') {
      p.currentHp = 1;
      if (!p.sectTrialCooldowns) p.sectTrialCooldowns = {};
      p.sectTrialCooldowns[battle.sectId] = p.age;
      const targetName = SECTS.find((s) => s.id === battle.sectId)?.name || battle.sectId;
      const notice = `Thất bại khảo hạch ${targetName} trước ${battle.enemyName}! Bạn rời khảo hạch với 1 HP và chỉ có thể thử lại vào năm sau (Tuổi ${p.age + 1}).`;
      appendLog(state, `Trượt khảo hạch: ${targetName}`, notice, 'battle');
      return { state, notice };
    }
    p.currentHp = Math.max(1, Math.min(p.currentHp, Math.round(p.stats.maxHp * 0.15)));
    const notice = `Thất bại trong khảo nghiệm "${battle.enemyName}". Hãy dưỡng thương, cường hóa trang bị rồi thử lại!`;
    appendLog(state, 'Thất bại thí luyện tông môn', notice, 'battle');
    return { state, notice };
  }

  state.kills += 1;
  if (typeof remainingHpRatio === 'number') {
    p.currentHp = Math.max(
      1,
      Math.min(p.stats.maxHp, Math.round(p.stats.maxHp * Math.max(0.01, Math.min(1, remainingHpRatio))))
    );
  }

  const expGain = grantExp(p, battle.rewardExp);
  const stoneGain = grantStones(p, battle.rewardStones);

  if (battle.kind === 'trial') {
    const breaks = checkRealmBreakthrough(state);
    const joinMsg = commitSectAdmission(state, battle.sectId, 'Đấu khảo hạch');
    const notice = `${joinMsg} (+${expGain} EXP, +${stoneGain} linh thạch${breaks.length ? ` · ${breaks.join(' ')}` : ''})`;
    return { state, notice };
  }

  p.sectContribution = (p.sectContribution || 0) + battle.rewardContribution;

  let skillNotice = '';
  let lootNotice = '';
  if (battle.kind === 'task') {
    const t = (state.sectTasks || []).find((item) => item.id === battle.refId);
    if (t) t.completed = true;
    const diff = battle.difficulty || t?.difficulty || 'normal';
    const diffMeta = SECT_TASK_DIFFICULTY_META[diff];
    const lootParts = rollSectTaskBonusLoot(
      state,
      diff,
      battle.gearDropChancePct ?? t?.gearDropChancePct ?? diffMeta.gearDropChancePct,
      battle.pillDropChancePct ?? t?.pillDropChancePct ?? diffMeta.pillDropChancePct
    );
    if (lootParts.length) {
      lootNotice = ` · Nhận thêm: ${lootParts.join(', ')}`;
    }
  } else if (battle.kind === 'boss') {
    if (!p.sectDefeatedBosses) p.sectDefeatedBosses = [];
    if (!p.sectDefeatedBosses.includes(battle.refId)) {
      p.sectDefeatedBosses.push(battle.refId);
    }
    if (battle.unlockSkillId) {
      const alreadyHas = p.unlockedSkills.includes(battle.unlockSkillId);
      const grantedName = resolveSkillGrant(p, battle.unlockSkillId);
      const viName = SKILL_MAP[battle.unlockSkillId]?.viName || grantedName || battle.unlockSkillId;
      skillNotice = alreadyHas
        ? ` (đã sở hữu tuyệt kỹ ${viName})`
        : ` · Mở khóa kỹ năng mới: ${viName}!`;
    }
  }

  const breaks = checkRealmBreakthrough(state);
  const notice = `Chiến thắng ${battle.enemyName}! Nhận +${expGain} EXP, +${stoneGain} linh thạch, +${battle.rewardContribution} cống hiến${lootNotice}${skillNotice}${breaks.length ? ` · ${breaks.join(' ')}` : ''}`;
  appendLog(
    state,
    battle.isBoss ? `Hạ Boss Tông Môn: ${battle.enemyName}` : `Hoàn thành: ${battle.enemyName}`,
    notice,
    'battle'
  );
  return { state, notice };
}

const VALID_MAP_EQ_SLOTS: EquipmentSlot[] = ['weapon', 'helm', 'ring', 'necklace'];
const VALID_MAP_EQ_QUALITIES: EquipmentQuality[] = ['pham', 'linh', 'huyen', 'dia', 'thien', 'than'];

function createEquipmentFromMapSpec(
  state: RoguelikeRunState,
  spec: MapEventEquipmentSpec
): CollectedEquipmentItem | null {
  const slot = VALID_MAP_EQ_SLOTS.includes(spec.slot as EquipmentSlot)
    ? (spec.slot as EquipmentSlot)
    : null;
  if (!slot) return null;

  const quality: EquipmentQuality = VALID_MAP_EQ_QUALITIES.includes(spec.quality as EquipmentQuality)
    ? (spec.quality as EquipmentQuality)
    : 'pham';

  let itemLevel = Math.max(1, Math.round(spec.level || 1));
  if (slot === 'weapon' && WEAPON_MAP[spec.itemId]) {
    itemLevel = WEAPON_MAP[spec.itemId].level;
  } else if (slot === 'helm' && ARMOR_MAP[spec.itemId]) {
    itemLevel = ARMOR_MAP[spec.itemId].level;
  } else if (ACCESSORY_MAP[spec.itemId]) {
    itemLevel = ACCESSORY_MAP[spec.itemId].level;
  } else {
    return null;
  }

  const affixes = rollEquipmentAffixes(slot, itemLevel, quality, undefined, () => nextRand(state));
  const uid = `map-eq-${state.player.age}-${state.step}-${Math.floor(nextRand(state) * 1_000_000)}-${Math.floor(Math.random() * 1000)}`;
  return {
    uid,
    slot,
    itemId: spec.itemId,
    enhance: 0,
    quality,
    affixes,
  };
}

function applyMapStatBonuses(
  player: PlayerCharacter,
  stats: Record<string, number>
): Record<string, number> {
  const applied: Record<string, number> = {};
  for (const [key, rawVal] of Object.entries(stats)) {
    const val = Math.round(Number(rawVal) || 0);
    if (!val) continue;

    switch (key) {
      case 'maxHp': {
        const before = player.stats.maxHp;
        player.stats.maxHp = Math.max(50, before + val);
        const delta = player.stats.maxHp - before;
        if (delta > 0) {
          player.currentHp = Math.min(player.stats.maxHp, player.currentHp + delta);
        } else {
          player.currentHp = Math.max(1, Math.min(player.stats.maxHp, player.currentHp));
        }
        applied.maxHp = delta;
        break;
      }
      case 'maxChakra': {
        const before = player.stats.maxChakra;
        player.stats.maxChakra = Math.max(50, before + val);
        const delta = player.stats.maxChakra - before;
        if (delta > 0) {
          player.currentChakra = Math.min(player.stats.maxChakra, player.currentChakra + delta);
        } else {
          player.currentChakra = Math.max(0, Math.min(player.stats.maxChakra, player.currentChakra));
        }
        applied.maxChakra = delta;
        break;
      }
      case 'atkMin': {
        const before = player.stats.atkMin;
        player.stats.atkMin = Math.max(10, before + val);
        if (player.stats.atkMax < player.stats.atkMin) {
          player.stats.atkMax = player.stats.atkMin;
        }
        applied.atkMin = player.stats.atkMin - before;
        break;
      }
      case 'atkMax': {
        const before = player.stats.atkMax;
        player.stats.atkMax = Math.max(player.stats.atkMin, before + val);
        applied.atkMax = player.stats.atkMax - before;
        break;
      }
      case 'armor': {
        const before = player.stats.armor;
        player.stats.armor = Math.max(0, before + val);
        applied.armor = player.stats.armor - before;
        break;
      }
      case 'critPct': {
        const before = player.stats.critPct;
        player.stats.critPct = Math.max(0, Math.min(55, before + val));
        applied.critPct = player.stats.critPct - before;
        break;
      }
      case 'dodgePct': {
        const before = player.stats.dodgePct;
        player.stats.dodgePct = Math.max(0, Math.min(38, before + val));
        applied.dodgePct = player.stats.dodgePct - before;
        break;
      }
      case 'blockPct': {
        const before = player.stats.blockPct;
        player.stats.blockPct = Math.max(0, Math.min(45, before + val));
        applied.blockPct = player.stats.blockPct - before;
        break;
      }
      case 'regenPerAction': {
        const before = player.stats.regenPerAction;
        player.stats.regenPerAction = Math.max(0, before + val);
        applied.regenPerAction = player.stats.regenPerAction - before;
        break;
      }
      case 'spirit': {
        const before = player.artifactSpiritBonus || 0;
        player.artifactSpiritBonus = Math.max(0, before + val);
        applied.spirit = player.artifactSpiritBonus - before;
        break;
      }
      default:
        break;
    }
  }
  return applied;
}

function applyMapEventEffectsInPlace(
  state: RoguelikeRunState,
  input: MapEventOutcomeInput,
  skipExpAndStones = false
): MapEventAppliedSummary {
  const p = state.player;
  let expActual = 0;
  let stonesActual = 0;
  let hpLostActual = 0;
  let karmaDeltaApplied = 0;
  let statsApplied: Record<string, number> = {};
  const equipmentsAdded: string[] = [];

  if (!skipExpAndStones) {
    const rawExp = Math.round(Number(input.exp) || 0);
    if (rawExp > 0) {
      expActual = grantExp(p, rawExp);
    } else if (rawExp < 0) {
      const before = p.exp;
      p.exp = Math.max(0, p.exp + rawExp);
      expActual = p.exp - before;
    }

    const rawStones = Math.round(Number(input.spiritStones) || 0);
    if (rawStones > 0) {
      stonesActual = grantStones(p, rawStones);
    } else if (rawStones < 0) {
      const before = p.yangYuanStones;
      p.yangYuanStones = Math.max(0, p.yangYuanStones + rawStones);
      stonesActual = p.yangYuanStones - before;
    }
  }

  if (input.stats && Object.keys(input.stats).length > 0) {
    statsApplied = applyMapStatBonuses(p, input.stats);
  }

  if (Array.isArray(input.equipments) && input.equipments.length > 0) {
    if (!Array.isArray(p.equipmentBag)) p.equipmentBag = [];
    for (const spec of input.equipments) {
      const eq = createEquipmentFromMapSpec(state, spec);
      if (eq) {
        p.equipmentBag.push(eq);
        equipmentsAdded.push(spec.name || getEquipmentDisplayMeta(eq).name);
      }
    }
  }

  const hpLossPct = Number(input.hpLossPct) || 0;
  if (hpLossPct > 0) {
    const hpFloor = Math.max(1, Math.round(Number(input.hpFloor) || 1));
    const loss = Math.max(1, Math.round((p.stats.maxHp * hpLossPct) / 100));
    const beforeHp = p.currentHp;
    p.currentHp = Math.max(hpFloor, Math.min(p.stats.maxHp, p.currentHp - loss));
    hpLostActual = Math.max(0, beforeHp - p.currentHp);
  }

  if (typeof input.nextHiddenKarma === 'number') {
    state.mapHiddenKarma = Math.max(0, Math.min(100, Math.round(input.nextHiddenKarma)));
  }

  const rawKarmaDelta = Number(input.karmaDelta) || 0;
  if (rawKarmaDelta !== 0) {
    const scaled =
      rawKarmaDelta > 0
        ? Math.max(1, Math.round(rawKarmaDelta / 5))
        : Math.min(-1, Math.round(rawKarmaDelta / 5));
    const beforeKarma = p.karma;
    p.karma = Math.max(-10, Math.min(10, p.karma + scaled));
    karmaDeltaApplied = p.karma - beforeKarma;
  }

  const breakthroughs = skipExpAndStones ? [] : checkRealmBreakthrough(state);

  if (input.completedRecord) {
    if (!state.mapCompletedEvents) state.mapCompletedEvents = {};
    const savedRecord: MapCompletedEventEntry = {
      ...input.completedRecord,
      expGained: skipExpAndStones ? input.completedRecord.expGained : expActual,
      stonesGained: skipExpAndStones ? input.completedRecord.stonesGained : stonesActual,
      hpLostActual,
      karmaDeltaApplied,
      breakthroughs: skipExpAndStones ? input.completedRecord.breakthroughs : breakthroughs,
    };
    state.mapCompletedEvents[input.eventId] = savedRecord;
  }

  return {
    expActual,
    stonesActual,
    hpLostActual,
    karmaDeltaApplied,
    statsApplied,
    equipmentsAdded,
    breakthroughs,
  };
}

export function applyMapEventOutcome(
  prevState: RoguelikeRunState,
  input: MapEventOutcomeInput
): { state: RoguelikeRunState; summary: MapEventAppliedSummary } {
  const state: RoguelikeRunState = structuredClone(prevState);
  const summary = applyMapEventEffectsInPlace(state, input, false);

  const parts: string[] = [];
  if (summary.expActual !== 0) {
    parts.push(`${summary.expActual > 0 ? '+' : ''}${summary.expActual} EXP`);
  }
  if (summary.stonesActual !== 0) {
    parts.push(`${summary.stonesActual > 0 ? '+' : ''}${summary.stonesActual} linh thạch`);
  }
  if (summary.equipmentsAdded.length > 0) {
    parts.push(`Trang bị: ${summary.equipmentsAdded.join(', ')}`);
  }
  const statParts = Object.entries(summary.statsApplied)
    .filter(([, v]) => v !== 0)
    .map(([k, v]) => `${v > 0 ? '+' : ''}${v} ${k}`);
  if (statParts.length > 0) {
    parts.push(statParts.join(', '));
  }
  if (summary.hpLostActual > 0) {
    parts.push(`-${summary.hpLostActual} HP`);
  }
  if (summary.karmaDeltaApplied !== 0) {
    parts.push(`NQ ${summary.karmaDeltaApplied > 0 ? '+' : ''}${summary.karmaDeltaApplied}`);
  }
  if (summary.breakthroughs.length > 0) {
    parts.push(...summary.breakthroughs);
  }

  const label = input.eventTitle || input.eventId;
  appendLog(
    state,
    input.failed ? `Biến cố: ${label}` : `Sự kiện: ${label}`,
    parts.length > 0 ? parts.join(' · ') : 'Bình an vô sự, không nhận thưởng hay chịu phạt.',
    'event'
  );

  return { state, summary };
}

export function applyArenaRewardsForMapCombat(
  prevState: RoguelikeRunState,
  params: {
    remainingHp: number;
    expGain: number;
    stoneGain: number;
    enemyName: string;
    eventOutcome?: MapEventOutcomeInput;
    npcVictory?: {
      npcKey: string;
      npcId: string;
      fallbackList: MapNpcSpawnRecord[];
    };
  }
): { state: RoguelikeRunState; summary: MapEventAppliedSummary } {
  const state: RoguelikeRunState = structuredClone(prevState);
  const p = state.player;
  p.nextBattleDmgBuffPct = 0;
  state.kills += 1;
  p.currentHp = Math.max(1, Math.min(p.stats.maxHp, params.remainingHp));
  const actualExp = grantExp(p, Math.max(0, Math.round(params.expGain)));
  const actualStones = grantStones(p, Math.max(0, Math.round(params.stoneGain)));

  let summary: MapEventAppliedSummary = {
    expActual: actualExp,
    stonesActual: actualStones,
    hpLostActual: 0,
    karmaDeltaApplied: 0,
    statsApplied: {},
    equipmentsAdded: [],
    breakthroughs: [],
  };

  if (params.eventOutcome) {
    const extra = applyMapEventEffectsInPlace(state, params.eventOutcome, true);
    summary = {
      ...extra,
      expActual: actualExp,
      stonesActual: actualStones,
    };
  }

  const breaks = checkRealmBreakthrough(state);
  summary.breakthroughs = breaks;

  if (params.eventOutcome?.completedRecord && state.mapCompletedEvents?.[params.eventOutcome.eventId]) {
    state.mapCompletedEvents[params.eventOutcome.eventId] = {
      ...state.mapCompletedEvents[params.eventOutcome.eventId],
      expGained: actualExp,
      stonesGained: actualStones,
      breakthroughs: breaks,
    };
  }

  if (params.npcVictory) {
    if (!state.mapNpcsByGroup) state.mapNpcsByGroup = {};
    const existingList = state.mapNpcsByGroup[params.npcVictory.npcKey] || params.npcVictory.fallbackList;
    state.mapNpcsByGroup[params.npcVictory.npcKey] = existingList.map((it) =>
      it.id === params.npcVictory!.npcId ? { ...it, defeated: true } : { ...it }
    );
  }

  const extraParts: string[] = [];
  if (summary.equipmentsAdded.length > 0) {
    extraParts.push(`Trang bị: ${summary.equipmentsAdded.join(', ')}`);
  }
  const statParts = Object.entries(summary.statsApplied)
    .filter(([, v]) => v !== 0)
    .map(([k, v]) => `${v > 0 ? '+' : ''}${v} ${k}`);
  if (statParts.length > 0) extraParts.push(statParts.join(', '));
  if (summary.hpLostActual > 0) extraParts.push(`-${summary.hpLostActual} HP phản phệ`);
  if (summary.karmaDeltaApplied !== 0) {
    extraParts.push(`NQ ${summary.karmaDeltaApplied > 0 ? '+' : ''}${summary.karmaDeltaApplied}`);
  }
  if (breaks.length > 0) extraParts.push(...breaks);

  appendLog(
    state,
    `Chiến thắng ${params.enemyName}`,
    `Nhận +${actualExp} EXP, +${actualStones} linh thạch${extraParts.length ? ` · ${extraParts.join(' · ')}` : ''} (còn ${p.currentHp}/${p.stats.maxHp} HP).`,
    'battle'
  );
  return { state, summary };
}

export function applyArenaDefeatForMapCombat(
  prevState: RoguelikeRunState,
  enemyName: string,
  failedTimedUpdate?: { key: string; record: MapFailedTimedRecord }
): RoguelikeRunState {
  const state: RoguelikeRunState = structuredClone(prevState);
  const p = state.player;
  p.nextBattleDmgBuffPct = 0;
  const maxHp = Math.max(1, p.stats.maxHp);
  p.currentHp = Math.max(1, Math.min(p.currentHp, Math.round(maxHp * 0.1)));
  if (failedTimedUpdate) {
    if (!state.mapFailedTimedByKey) state.mapFailedTimedByKey = {};
    state.mapFailedTimedByKey[failedTimedUpdate.key] = failedTimedUpdate.record;
  }
  appendLog(
    state,
    `Bại trận trước ${enemyName}`,
    `Không vượt qua được khảo nghiệm — không nhận được phần thưởng nào (còn ${p.currentHp}/${maxHp} HP).`,
    'battle'
  );
  return state;
}


