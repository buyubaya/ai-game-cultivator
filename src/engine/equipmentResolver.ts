import {
  ACCESSORY_AFFIX_DEFS,
  ACCESSORY_MAP,
  AFFIX_DEF_MAP,
  ARMOR_AFFIX_DEFS,
  ARMOR_MAP,
  DEFAULT_EQUIPMENT_SCALES,
  EQUIPMENT_RARITY_META,
  MAX_EQUIPMENT_ENHANCE,
  WEAPON_AFFIX_DEFS,
  WEAPON_MAP,
} from '../data/equipments';
import { ARTIFACT_MAP } from '../data/worldData';
import type { ArtifactDefinition } from '../types/story';
import type {
  EquipmentAffix,
  EquipmentAffixDef,
  EquipmentBalanceScales,
  EquipmentLoadout,
  EquipmentQuality,
  EquipmentSlot,
  ResolvedEquipmentBonuses,
} from '../types/equipment';
import type { BuildConfig, FighterStats } from '../types/game';

export function clampEquipmentEnhance(level: number | undefined): number {
  if (typeof level !== 'number' || Number.isNaN(level)) return 0;
  return Math.max(0, Math.min(MAX_EQUIPMENT_ENHANCE, Math.round(level)));
}

export function getEquipmentEnhanceMult(level: number): number {
  return 1 + clampEquipmentEnhance(level) * 0.05;
}

export function getAffixEnhanceMult(level: number): number {
  return 1 + clampEquipmentEnhance(level) * 0.025;
}

export function getAffixPoolForSlot(slot: EquipmentSlot): EquipmentAffixDef[] {
  if (slot === 'weapon') return WEAPON_AFFIX_DEFS;
  if (slot === 'helm') return ARMOR_AFFIX_DEFS;
  // ring & necklace can roll any stat (offense, defense, or special)
  return ACCESSORY_AFFIX_DEFS;
}

export function getAffixLineCount(quality: EquipmentQuality, slot: EquipmentSlot = 'weapon'): number {
  const meta = EQUIPMENT_RARITY_META[quality];
  if (!meta) return 1;
  return slot === 'ring' || slot === 'necklace' ? meta.accessoryLines : meta.lines;
}

/**
 * Roll affixes strictly matching slot rules:
 * - weapon => 1..6 offensive affixes only
 * - helm (armor) => 1..6 defensive affixes only
 * - ring / necklace => 1..2 affixes from ANY stat (aptitude locked strictly to max = 1)
 */
export function rollEquipmentAffixes(
  slot: EquipmentSlot,
  itemLevel: number,
  quality: EquipmentQuality,
  scales: EquipmentBalanceScales = DEFAULT_EQUIPMENT_SCALES,
  rng: () => number = Math.random
): EquipmentAffix[] {
  const pool = [...getAffixPoolForSlot(slot)];
  const lineCount = Math.min(pool.length, Math.max(1, getAffixLineCount(quality, slot)));
  const qualityMult = EQUIPMENT_RARITY_META[quality]?.qualityMult ?? 1.0;
  const lvOffset = Math.max(0, itemLevel - 1);

  const picked: EquipmentAffix[] = [];
  for (let i = 0; i < lineCount; i++) {
    const idx = Math.floor(rng() * pool.length);
    const def = pool.splice(idx, 1)[0];
    if (def.lockedFlat) {
      picked.push({ key: def.key, value: Math.min(def.cap, Math.round(def.baseMax)) });
      continue;
    }
    const slotScale =
      def.group === 'offense'
        ? scales.weaponAffixScale
        : def.group === 'defense'
          ? scales.armorAffixScale
          : 1.0;
    const baseRoll = def.baseMin + rng() * (def.baseMax - def.baseMin);
    const rawVal = (baseRoll + lvOffset * def.perLv) * qualityMult * slotScale;
    const capped = Math.min(def.cap, Math.max(def.isInteger ? 1 : 0.1, rawVal));
    picked.push({
      key: def.key,
      value: def.isInteger ? Math.round(capped) : Number(capped.toFixed(1)),
    });
  }
  return picked;
}

/**
 * Deterministic midpoint affix set used by headless fine-tune simulations so
 * weapon vs armor scaling converges cleanly without RNG noise.
 */
export function createDeterministicAffixes(
  slot: EquipmentSlot,
  itemLevel: number,
  quality: EquipmentQuality,
  keys?: string[],
  scales: EquipmentBalanceScales = DEFAULT_EQUIPMENT_SCALES
): EquipmentAffix[] {
  const pool = getAffixPoolForSlot(slot);
  const lineCount = Math.min(pool.length, Math.max(1, getAffixLineCount(quality, slot)));
  const qualityMult = EQUIPMENT_RARITY_META[quality]?.qualityMult ?? 1.0;
  const lvOffset = Math.max(0, itemLevel - 1);

  const selectedDefs = keys?.length
    ? keys
        .map((k) => pool.find((d) => d.key === k))
        .filter((d): d is EquipmentAffixDef => Boolean(d))
        .slice(0, lineCount)
    : pool.slice(0, lineCount);

  return selectedDefs.map((def) => {
    if (def.lockedFlat) {
      return { key: def.key, value: Math.min(def.cap, Math.round(def.baseMax)) };
    }
    const slotScale =
      def.group === 'offense'
        ? scales.weaponAffixScale
        : def.group === 'defense'
          ? scales.armorAffixScale
          : 1.0;
    const mid = (def.baseMin + def.baseMax) / 2;
    const rawVal = (mid + lvOffset * def.perLv) * qualityMult * slotScale;
    const capped = Math.min(def.cap, Math.max(def.isInteger ? 1 : 0.1, rawVal));
    return {
      key: def.key,
      value: def.isInteger ? Math.round(capped) : Number(capped.toFixed(1)),
    };
  });
}

export function scaleAffixValue(
  affix: EquipmentAffix,
  enhanceLevel: number,
  slotScale: number = 1.0
): number {
  const def = AFFIX_DEF_MAP[affix.key];
  if (!def) return 0;
  // Strictly lock aptitude (and any lockedFlat stat) to max = def.cap (1)
  if (def.lockedFlat) {
    return Math.min(def.cap, Math.max(1, Math.round(affix.value)));
  }
  const val = affix.value * getAffixEnhanceMult(enhanceLevel) * slotScale;
  const capped = Math.min(def.cap, val);
  return def.isInteger ? Math.round(capped) : Number(capped.toFixed(1));
}

export function formatAffixLabel(affix: EquipmentAffix, enhanceLevel: number = 0, slotScale: number = 1.0): string {
  const def = AFFIX_DEF_MAP[affix.key];
  if (!def) return `${affix.key} +${affix.value}`;
  const val = scaleAffixValue(affix, enhanceLevel, slotScale);
  return `+${val}${def.unit} ${def.viLabel}`;
}

function accumulateAffixes(
  out: ResolvedEquipmentBonuses,
  affixes: EquipmentAffix[],
  enhanceLevel: number,
  scales: EquipmentBalanceScales
) {
  for (const af of affixes) {
    const def = AFFIX_DEF_MAP[af.key];
    if (!def) continue;
    const slotScale =
      def.group === 'offense'
        ? scales.weaponAffixScale
        : def.group === 'defense'
          ? scales.armorAffixScale
          : 1.0;
    const v = scaleAffixValue(af, enhanceLevel, slotScale);
    switch (af.key) {
      case 'atkFlat':
        out.atkMin += v;
        out.atkMax += v;
        break;
      case 'dmgPct':
        out.dmgPct += v;
        break;
      case 'critPct':
        out.critPct += v;
        break;
      case 'critDmgPct':
        out.critDmgPct += v;
        break;
      case 'armorBreak':
        out.armorBreak += v;
        break;
      case 'lifestealPct':
        out.lifestealPct += v;
        break;
      case 'speedPct':
        out.speedPct += v;
        break;
      case 'hitPct':
        out.hitPct += v;
        break;
      case 'piercePct':
        out.piercePct += v;
        break;
      case 'maxHp':
        out.maxHp += v;
        break;
      case 'maxChakra':
        out.maxChakra += v;
        break;
      case 'spiritPct':
        out.spiritPct += v;
        break;
      case 'armor':
        out.armor += v;
        break;
      case 'dodgePct':
        out.dodgePct += v;
        break;
      case 'blockPct':
        out.blockPct += v;
        break;
      case 'antiCritPct':
        out.antiCritPct += v;
        break;
      case 'reflectPct':
        out.reflectPct += v;
        break;
      case 'regenPerAction':
        out.regenPerAction += v;
        break;
      case 'manaRegenPerAction':
        out.manaRegenPerAction += v;
        break;
      case 'aptitude':
        out.aptitude += Math.min(1, v);
        break;
      case 'expPct':
        out.expPct += v;
        break;
      case 'skillCastPct':
        out.skillCastPct += v;
        break;
      case 'spiritStonePct':
        out.spiritStonePct += v;
        break;
    }
  }
}

export function resolveEquipmentBonuses(
  loadout: EquipmentLoadout | null | undefined,
  scales: EquipmentBalanceScales = DEFAULT_EQUIPMENT_SCALES
): ResolvedEquipmentBonuses {
  const empty: ResolvedEquipmentBonuses = {
    weapon: null,
    helm: null,
    ring: null,
    necklace: null,
    artifact1: null,
    artifact2: null,
    weaponEnhance: 0,
    helmEnhance: 0,
    ringEnhance: 0,
    necklaceEnhance: 0,
    weaponQuality: 'pham',
    helmQuality: 'pham',
    ringQuality: 'pham',
    necklaceQuality: 'pham',
    weaponAffixes: [],
    helmAffixes: [],
    ringAffixes: [],
    necklaceAffixes: [],
    atkMin: 0,
    atkMax: 0,
    dmgPct: 0,
    critPct: 0,
    critDmgPct: 0,
    armorBreak: 0,
    lifestealPct: 0,
    speedPct: 0,
    hitPct: 0,
    piercePct: 0,
    maxHp: 0,
    maxChakra: 0,
    spiritPct: 0,
    armor: 0,
    dodgePct: 0,
    blockPct: 0,
    antiCritPct: 0,
    reflectPct: 0,
    regenPerAction: 0,
    manaRegenPerAction: 0,
    aptitude: 0,
    expPct: 0,
    skillCastPct: 0,
    spiritStonePct: 0,
    elemDmgPct: 0,
    shieldPct: 0,
    hasRevive: false,
  };
  if (!loadout) return empty;

  const weapon = loadout.weaponId ? WEAPON_MAP[loadout.weaponId] || null : null;
  const helm = loadout.helmId ? ARMOR_MAP[loadout.helmId] || null : null;
  const ring = loadout.ringId ? ACCESSORY_MAP[loadout.ringId] || null : null;
  const necklace = loadout.necklaceId ? ACCESSORY_MAP[loadout.necklaceId] || null : null;
  const artifact1 = loadout.artifact1Id ? ARTIFACT_MAP[loadout.artifact1Id] || null : null;
  const artifact2 =
    loadout.artifact2Id && loadout.artifact2Id !== loadout.artifact1Id
      ? ARTIFACT_MAP[loadout.artifact2Id] || null
      : null;

  const weaponEnhance = clampEquipmentEnhance(loadout.weaponEnhance);
  const helmEnhance = clampEquipmentEnhance(loadout.helmEnhance);
  const ringEnhance = clampEquipmentEnhance(loadout.ringEnhance);
  const necklaceEnhance = clampEquipmentEnhance(loadout.necklaceEnhance);

  const weaponQuality: EquipmentQuality = loadout.weaponQuality || 'pham';
  const helmQuality: EquipmentQuality = loadout.helmQuality || 'pham';
  const ringQuality: EquipmentQuality = loadout.ringQuality || 'pham';
  const necklaceQuality: EquipmentQuality = loadout.necklaceQuality || 'pham';

  // Enforce strict slot affix group rules even on older/edited localStorage payloads
  const weaponAffixes = (loadout.weaponAffixes || []).filter(
    (a) => AFFIX_DEF_MAP[a.key]?.group === 'offense'
  );
  const helmAffixes = (loadout.helmAffixes || []).filter(
    (a) => AFFIX_DEF_MAP[a.key]?.group === 'defense'
  );
  const ringAffixes = (loadout.ringAffixes || []).filter((a) => Boolean(AFFIX_DEF_MAP[a.key])).slice(0, 2);
  const necklaceAffixes = (loadout.necklaceAffixes || []).filter((a) => Boolean(AFFIX_DEF_MAP[a.key])).slice(0, 2);

  const wMult = getEquipmentEnhanceMult(weaponEnhance);
  const hMult = getEquipmentEnhanceMult(helmEnhance);

  const out: ResolvedEquipmentBonuses = {
    ...empty,
    weapon,
    helm,
    ring,
    necklace,
    artifact1,
    artifact2,
    weaponEnhance,
    helmEnhance,
    ringEnhance,
    necklaceEnhance,
    weaponQuality,
    helmQuality,
    ringQuality,
    necklaceQuality,
    weaponAffixes: weapon ? weaponAffixes : [],
    helmAffixes: helm ? helmAffixes : [],
    ringAffixes: ring ? ringAffixes : [],
    necklaceAffixes: necklace ? necklaceAffixes : [],
    atkMin: weapon ? Math.round(weapon.atkMin * wMult) : 0,
    atkMax: weapon ? Math.round(weapon.atkMax * wMult) : 0,
    armor: helm ? Math.round(helm.defense * hMult) : 0,
  };

  if (weapon) accumulateAffixes(out, weaponAffixes, weaponEnhance, scales);
  if (helm) accumulateAffixes(out, helmAffixes, helmEnhance, scales);
  if (ring) accumulateAffixes(out, ringAffixes, ringEnhance, scales);
  if (necklace) accumulateAffixes(out, necklaceAffixes, necklaceEnhance, scales);

  const applyArtifact = (art: ArtifactDefinition | null) => {
    if (!art) return;
    const m = art.mods;
    if (m.hp) out.maxHp += m.hp;
    if (m.atk) {
      out.atkMin += Math.round(m.atk * 1.4);
      out.atkMax += Math.round(m.atk * 1.7);
    }
    if (m.def) out.armor += Math.round(m.def * 2.5);
    if (m.nl) out.maxChakra += m.nl * 2;
    if (m.dmgPct) out.dmgPct += m.dmgPct;
    if (m.elemDmgPct) out.elemDmgPct += m.elemDmgPct;
    if (m.ignoreDefPct) out.armorBreak += m.ignoreDefPct * 3;
    if (m.lifestealPct) out.lifestealPct += m.lifestealPct;
    if (m.shieldPct) out.shieldPct += m.shieldPct;
    if (m.expPct) out.expPct += m.expPct;
    if (m.stonesPct) out.spiritStonePct += m.stonesPct;
    if (m.revive) out.hasRevive = true;
  };
  applyArtifact(artifact1);
  applyArtifact(artifact2);

  out.expPct = Number(out.expPct.toFixed(1));
  out.skillCastPct = Number(out.skillCastPct.toFixed(1));
  out.spiritStonePct = Number(out.spiritStonePct.toFixed(1));

  return out;
}

export function applyEquipmentToStats(
  stats: FighterStats,
  loadout: EquipmentLoadout | null | undefined,
  scales: EquipmentBalanceScales = DEFAULT_EQUIPMENT_SCALES
): FighterStats {
  const b = resolveEquipmentBonuses(loadout, scales);
  if (!b.weapon && !b.helm && !b.ring && !b.necklace && !b.artifact1 && !b.artifact2) return stats;

  const dmgMult = 1 + (b.dmgPct + b.elemDmgPct * 0.5) / 100;
  const nextAtkMin = Math.round((stats.atkMin + b.atkMin) * dmgMult);
  const nextAtkMax = Math.round((stats.atkMax + b.atkMax) * dmgMult);
  const speedMult = 1 - Math.min(35, b.speedPct) / 100;

  return {
    ...stats,
    atkMin: nextAtkMin,
    atkMax: Math.max(nextAtkMin, nextAtkMax),
    speedSec:
      b.speedPct > 0
        ? Math.max(1.15, Number((stats.speedSec * speedMult).toFixed(2)))
        : stats.speedSec,
    maxHp: Math.round(stats.maxHp + b.maxHp),
    maxChakra: Math.round(stats.maxChakra + b.maxChakra),
    armor: Math.round(stats.armor + b.armor),
    armorBreak: Math.round(stats.armorBreak + b.armorBreak),
    dodgePct: Number((stats.dodgePct + b.dodgePct).toFixed(1)),
    hitPct: Number((stats.hitPct + b.hitPct).toFixed(1)),
    blockPct: Number((stats.blockPct + b.blockPct).toFixed(1)),
    piercePct: Number((stats.piercePct + b.piercePct).toFixed(1)),
    critPct: Number((stats.critPct + b.critPct).toFixed(1)),
    antiCritPct: Number((stats.antiCritPct + b.antiCritPct).toFixed(1)),
    critDmgMult: Number((stats.critDmgMult + b.critDmgPct / 100).toFixed(2)),
    lifestealPct: Number((stats.lifestealPct + b.lifestealPct).toFixed(1)),
    regenPerAction: Math.round(stats.regenPerAction + b.regenPerAction),
    reflectPct: Number(((stats.reflectPct || 0) + b.reflectPct).toFixed(1)),
    manaRegenPerAction: Math.round((stats.manaRegenPerAction || 0) + b.manaRegenPerAction),
  };
}

export function applyEquipmentToBuild(
  build: BuildConfig,
  loadout: EquipmentLoadout | null | undefined,
  scales: EquipmentBalanceScales = DEFAULT_EQUIPMENT_SCALES
): BuildConfig {
  const b = resolveEquipmentBonuses(loadout, scales);
  if (!b.weapon && !b.helm && !b.ring && !b.necklace && !b.artifact1 && !b.artifact2) return build;
  const procBonus = b.spiritPct + b.skillCastPct;
  return {
    ...build,
    stats: applyEquipmentToStats(build.stats, loadout, scales),
    skillProcBonusPct:
      procBonus > 0
        ? Number(((build.skillProcBonusPct || 0) + procBonus).toFixed(1))
        : build.skillProcBonusPct,
  };
}
