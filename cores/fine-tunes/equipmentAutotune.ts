import { BENCHMARK_BUILD_PRESETS, BOSS_PRESETS } from '../../src/data/skills';
import {
  ARMOR_MAP,
  DEFAULT_EQUIPMENT_SCALES,
  EQUIPMENT_RARITY_META,
  EQUIPMENT_RARITY_ORDER,
  WEAPON_MAP,
} from '../../src/data/equipments';
import { runSingleBattleSync } from '../../src/engine/combat';
import { applyEquipmentToBuild, createDeterministicAffixes } from '../../src/engine/equipmentResolver';
import type {
  EquipmentAutoTuneResult,
  EquipmentAutoTuneRow,
  EquipmentBalanceScales,
  EquipmentLoadout,
  EquipmentQuality,
} from '../../src/types/equipment';
import type { BuildConfig, FormulaRules, SkillOverrides } from '../../src/types/game';

const BENCH_WEAPON_ID = 'wp_sharp_07'; // Lv.31 representative mid-tier blade
const BENCH_HELM_ID = 'ar_helm_04'; // Lv.33 representative mid-tier helm

const WEAPON_TEST_KEYS = ['atkFlat', 'dmgPct', 'critPct', 'armorBreak', 'speedPct', 'lifestealPct'];
const ARMOR_TEST_KEYS = ['maxHp', 'armor', 'dodgePct', 'blockPct', 'reflectPct', 'regenPerAction'];

function clampScale(v: number): number {
  return Number(Math.max(0.4, Math.min(1.8, v)).toFixed(2));
}

function buildLoadout(
  quality: EquipmentQuality,
  includeWeapon: boolean,
  includeHelm: boolean,
  scales: EquipmentBalanceScales,
  withAffixes: boolean = true
): EquipmentLoadout {
  const wDef = WEAPON_MAP[BENCH_WEAPON_ID];
  const hDef = ARMOR_MAP[BENCH_HELM_ID];
  return {
    weaponId: includeWeapon ? BENCH_WEAPON_ID : null,
    weaponEnhance: 0,
    weaponQuality: quality,
    weaponAffixes: withAffixes && includeWeapon && wDef
      ? createDeterministicAffixes('weapon', wDef.level, quality, WEAPON_TEST_KEYS, scales)
      : [],
    helmId: includeHelm ? BENCH_HELM_ID : null,
    helmEnhance: 0,
    helmQuality: quality,
    helmAffixes: withAffixes && includeHelm && hDef
      ? createDeterministicAffixes('helm', hDef.level, quality, ARMOR_TEST_KEYS, scales)
      : [],
  };
}

function evalWinRate(
  builds: BuildConfig[],
  bossBuild: BuildConfig,
  loadout: EquipmentLoadout | null,
  scales: EquipmentBalanceScales,
  baseMode: 'raw' | 'balanced',
  skillOverrides: SkillOverrides,
  rules: FormulaRules,
  iterationsPerBuild: number
): number {
  let wins = 0;
  let total = 0;
  for (const b of builds) {
    const eff = loadout ? applyEquipmentToBuild(b, loadout, scales) : b;
    for (let i = 0; i < iterationsPerBuild; i++) {
      const res = runSingleBattleSync(eff, bossBuild, baseMode, skillOverrides, rules, null);
      if (res.winner === 'player') wins += 1;
      total += 1;
    }
  }
  return Number(((wins / Math.max(1, total)) * 100).toFixed(1));
}

export function evaluateEquipmentMatrix(
  bossBuild: BuildConfig,
  baseMode: 'raw' | 'balanced',
  skillOverrides: SkillOverrides,
  rules: FormulaRules,
  scales: EquipmentBalanceScales,
  iterationsPerBuild: number = 14
): {
  rows: EquipmentAutoTuneRow[];
  avgWeaponDeltaPct: number;
  avgArmorDeltaPct: number;
  spreadPct: number;
} {
  const sampleBuilds = BENCHMARK_BUILD_PRESETS.slice(0, 3);
  // Compare affixes against the 0-affix equipped baseline so base weapon ATK doesn't skew affix tuning
  const baseWeaponNoAffix = buildLoadout('pham', true, false, scales, false);
  const baseArmorNoAffix = buildLoadout('pham', false, true, scales, false);
  const baseBothNoAffix = buildLoadout('pham', true, true, scales, false);

  const wBaseWr = evalWinRate(sampleBuilds, bossBuild, baseWeaponNoAffix, scales, baseMode, skillOverrides, rules, iterationsPerBuild);
  const aBaseWr = evalWinRate(sampleBuilds, bossBuild, baseArmorNoAffix, scales, baseMode, skillOverrides, rules, iterationsPerBuild);
  const bBaseWr = evalWinRate(sampleBuilds, bossBuild, baseBothNoAffix, scales, baseMode, skillOverrides, rules, iterationsPerBuild);

  const rows: EquipmentAutoTuneRow[] = [];
  for (const quality of EQUIPMENT_RARITY_ORDER) {
    const meta = EQUIPMENT_RARITY_META[quality];
    const weaponOnly = buildLoadout(quality, true, false, scales, true);
    const armorOnly = buildLoadout(quality, false, true, scales, true);
    const bothSet = buildLoadout(quality, true, true, scales, true);

    const wWr = evalWinRate(sampleBuilds, bossBuild, weaponOnly, scales, baseMode, skillOverrides, rules, iterationsPerBuild);
    const aWr = evalWinRate(sampleBuilds, bossBuild, armorOnly, scales, baseMode, skillOverrides, rules, iterationsPerBuild);
    const bWr = evalWinRate(sampleBuilds, bossBuild, bothSet, scales, baseMode, skillOverrides, rules, iterationsPerBuild);

    rows.push({
      quality,
      label: meta.label,
      lines: meta.lines,
      baseWinRatePct: bBaseWr,
      weaponWinRatePct: wWr,
      weaponDeltaPct: Number((wWr - wBaseWr).toFixed(1)),
      armorWinRatePct: aWr,
      armorDeltaPct: Number((aWr - aBaseWr).toFixed(1)),
      bothWinRatePct: bWr,
      bothDeltaPct: Number((bWr - bBaseWr).toFixed(1)),
    });
  }

  const avgWeaponDeltaPct = Number(
    (rows.reduce((s, r) => s + r.weaponDeltaPct, 0) / rows.length).toFixed(1)
  );
  const avgArmorDeltaPct = Number(
    (rows.reduce((s, r) => s + r.armorDeltaPct, 0) / rows.length).toFixed(1)
  );
  const spreadPct = Number(Math.abs(avgWeaponDeltaPct - avgArmorDeltaPct).toFixed(1));

  return { rows, avgWeaponDeltaPct, avgArmorDeltaPct, spreadPct };
}

/**
 * Headless / shared fine-tuner for EQUIPMENTS.md affix scaling.
 * Calibrates weaponAffixScale (offensive lines) and armorAffixScale (defensive lines)
 * so both pools yield balanced win-rate contributions across rarities (1–6 lines).
 */
export function runEquipmentAutoTune(
  bossBuild: BuildConfig = BOSS_PRESETS[0],
  baseMode: 'raw' | 'balanced' = 'balanced',
  skillOverrides: SkillOverrides = {},
  rules: FormulaRules,
  initialScales: EquipmentBalanceScales = DEFAULT_EQUIPMENT_SCALES,
  maxRounds: number = 4,
  iterationsPerBuild: number = 12
): EquipmentAutoTuneResult {
  const scales: EquipmentBalanceScales = { ...initialScales };
  const targetBandMin = 4.0;
  const targetBandMax = 18.0;
  const maxAllowedSpread = 6.0;

  let converged = false;
  let roundsRun = 0;
  let lastEval = evaluateEquipmentMatrix(bossBuild, baseMode, skillOverrides, rules, scales, iterationsPerBuild);

  for (let r = 1; r <= maxRounds; r++) {
    roundsRun = r;
    const { avgWeaponDeltaPct, avgArmorDeltaPct, spreadPct } = lastEval;
    const inBandW = avgWeaponDeltaPct >= targetBandMin && avgWeaponDeltaPct <= targetBandMax;
    const inBandA = avgArmorDeltaPct >= targetBandMin && avgArmorDeltaPct <= targetBandMax;

    if (spreadPct <= maxAllowedSpread && inBandW && inBandA) {
      converged = true;
      break;
    }

    const avgAll = (avgWeaponDeltaPct + avgArmorDeltaPct) / 2;
    let nextW = scales.weaponAffixScale;
    let nextA = scales.armorAffixScale;

    // 1. Reduce spread between offensive weapon affixes and defensive armor affixes
    if (spreadPct > maxAllowedSpread) {
      if (avgWeaponDeltaPct > avgArmorDeltaPct) {
        nextW -= 0.06;
        nextA += 0.06;
      } else {
        nextW += 0.06;
        nextA -= 0.06;
      }
    }

    // 2. Keep overall power curve inside target band
    if (avgAll > targetBandMax) {
      nextW -= 0.08;
      nextA -= 0.08;
    } else if (avgAll < targetBandMin) {
      nextW += 0.08;
      nextA += 0.08;
    }

    const clampedW = clampScale(nextW);
    const clampedA = clampScale(nextA);
    if (clampedW === scales.weaponAffixScale && clampedA === scales.armorAffixScale) {
      break;
    }
    scales.weaponAffixScale = clampedW;
    scales.armorAffixScale = clampedA;
    lastEval = evaluateEquipmentMatrix(bossBuild, baseMode, skillOverrides, rules, scales, iterationsPerBuild);
  }

  // Final convergence check after last adjustment
  if (!converged && lastEval.spreadPct <= maxAllowedSpread) {
    converged = true;
  }

  return {
    converged,
    roundsRun,
    initialScales: { ...initialScales },
    finalScales: { ...scales },
    finalSpreadPct: lastEval.spreadPct,
    avgWeaponDeltaPct: lastEval.avgWeaponDeltaPct,
    avgArmorDeltaPct: lastEval.avgArmorDeltaPct,
    rows: lastEval.rows,
  };
}
