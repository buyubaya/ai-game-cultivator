import { BENCHMARK_BUILD_PRESETS, BOSS_PRESETS } from '../../src/data/skills';
import {
  createDefaultPetInstance,
  PET_CATEGORY_META,
  PET_CATEGORY_ORDER,
  PET_SKILL_MAP,
  PET_SPECIES_MAP,
} from '../../src/data/pets';
import { BuildConfig, FormulaRules, SkillOverrides } from '../../src/types/game';
import {
  PetAutoTuneCategoryRow,
  PetAutoTuneChange,
  PetAutoTuneResult,
  PetAutoTuneRound,
  PetBalanceScales,
  PetCategory,
  PetInstance,
  PetSkillOverrides,
  ResolvedPetLoadout,
} from '../../src/types/pet';
import { runSingleBattleSync } from '../../src/engine/combat';
import { getSkillProcChance, getSkillTierValue, resolvePetLoadout } from '../../src/engine/petResolver';

const SAMPLE_SPECIES_BY_CATEGORY: Record<PetCategory, string> = {
  artificial: 'pet_riceball',
  plant: 'pet_maneater',
  channeling: 'pet_soul',
  beast: 'pet_vulture',
  dragon: 'pet_frostdragon',
};

const SPECIAL_AID_CHECKS: { speciesId: string; skillId: string; tuneMode: 'proc' | 'effect' }[] = [
  { speciesId: 'pet_treant', skillId: 'aid_rooted', tuneMode: 'proc' },
  { speciesId: 'pet_sweetpotato', skillId: 'aid_suppression', tuneMode: 'proc' },
  { speciesId: 'pet_bee', skillId: 'aid_bite', tuneMode: 'proc' },
  { speciesId: 'pet_sunflower', skillId: 'aid_solar_strike', tuneMode: 'effect' },
  { speciesId: 'pet_corn', skillId: 'aid_combo', tuneMode: 'proc' },
  { speciesId: 'pet_bat', skillId: 'aid_life_leech', tuneMode: 'proc' },
];

export interface PetABSimResult {
  iterations: number;
  baseWinRatePct: number;
  petWinRatePct: number;
  deltaWinRatePct: number;
  baseAvgDurationSec: number;
  petAvgDurationSec: number;
  avgPetDamage: number;
  avgPetHeal: number;
  avgPetReflect: number;
  avgPetPrevented: number;
  skillBreakdown: { skillId: string; avgProcs: number; avgDamage: number; avgHeal: number }[];
}

export function runPetABSimulation(
  playerBuild: BuildConfig,
  bossBuild: BuildConfig,
  baseMode: 'raw' | 'balanced',
  skillOverrides: SkillOverrides,
  rules: FormulaRules,
  petLoadout: ResolvedPetLoadout,
  iterations: number = 60
): PetABSimResult {
  let baseWins = 0;
  let petWins = 0;
  let baseDur = 0;
  let petDur = 0;
  let totalPetDmg = 0;
  let totalPetHeal = 0;
  let totalPetReflect = 0;
  let totalPetPrev = 0;
  const aggSkills: Record<string, { procs: number; damage: number; heal: number }> = {};

  for (let i = 0; i < iterations; i++) {
    const rBase = runSingleBattleSync(playerBuild, bossBuild, baseMode, skillOverrides, rules, null);
    if (rBase.winner === 'player') baseWins += 1;
    baseDur += rBase.durationSec;

    const rPet = runSingleBattleSync(playerBuild, bossBuild, baseMode, skillOverrides, rules, petLoadout);
    if (rPet.winner === 'player') petWins += 1;
    petDur += rPet.durationSec;

    if (rPet.petSummary) {
      totalPetDmg += rPet.petSummary.totalDamage;
      totalPetHeal += rPet.petSummary.totalHeal;
      totalPetReflect += rPet.petSummary.totalReflect;
      totalPetPrev += rPet.petSummary.totalPrevented;
      for (const [sid, st] of Object.entries(rPet.petSummary.procsBySkill)) {
        if (!aggSkills[sid]) aggSkills[sid] = { procs: 0, damage: 0, heal: 0 };
        aggSkills[sid].procs += st.procs;
        aggSkills[sid].damage += st.damage;
        aggSkills[sid].heal += st.heal;
      }
    }
  }

  const n = Math.max(1, iterations);
  const baseWinRatePct = Number(((baseWins / n) * 100).toFixed(1));
  const petWinRatePct = Number(((petWins / n) * 100).toFixed(1));

  const skillBreakdown = Object.entries(aggSkills)
    .map(([skillId, st]) => ({
      skillId,
      avgProcs: Number((st.procs / n).toFixed(2)),
      avgDamage: Math.round(st.damage / n),
      avgHeal: Math.round(st.heal / n),
    }))
    .sort((a, b) => b.avgDamage + b.avgHeal + b.avgProcs * 20 - (a.avgDamage + a.avgHeal + a.avgProcs * 20));

  return {
    iterations: n,
    baseWinRatePct,
    petWinRatePct,
    deltaWinRatePct: Number((petWinRatePct - baseWinRatePct).toFixed(1)),
    baseAvgDurationSec: Number((baseDur / n).toFixed(1)),
    petAvgDurationSec: Number((petDur / n).toFixed(1)),
    avgPetDamage: Math.round(totalPetDmg / n),
    avgPetHeal: Math.round(totalPetHeal / n),
    avgPetReflect: Math.round(totalPetReflect / n),
    avgPetPrevented: Math.round(totalPetPrev / n),
    skillBreakdown,
  };
}

function buildStandardSamplePet(category: PetCategory): PetInstance {
  const speciesId = SAMPLE_SPECIES_BY_CATEGORY[category];
  const inst = createDefaultPetInstance(speciesId, 3);
  inst.enhanceLevel = 6;
  inst.quality = 'linh';
  if (category === 'dragon') {
    inst.enhanceLevel = 6;
    inst.slots = [
      { skillId: 'aura_holy', tier: 1 },
      { skillId: 'para_dragon_blood', tier: 1 },
      { skillId: 'aid_attack', tier: 1 },
      { skillId: 'aid_icy_breath', tier: 1 },
      { skillId: null, tier: 1 },
      { skillId: null, tier: 1 },
    ];
  } else if (category === 'channeling') {
    inst.slots = [
      { skillId: 'aura_intelligence', tier: 1 },
      { skillId: 'para_perception', tier: 1 },
      { skillId: 'para_mysterious_tech', tier: 1 },
      { skillId: 'aid_attack', tier: 1 },
      { skillId: null, tier: 1 },
      { skillId: null, tier: 1 },
    ];
  }
  return inst;
}

function cloneScales(s: PetBalanceScales): PetBalanceScales {
  return {
    artificial: s.artificial,
    plant: s.plant,
    channeling: s.channeling,
    beast: s.beast,
    dragon: s.dragon,
  };
}

function clonePetOverrides(o: PetSkillOverrides): PetSkillOverrides {
  const out: PetSkillOverrides = {};
  for (const [k, v] of Object.entries(o)) out[k] = { ...v };
  return out;
}

function measureBaseWinRatePct(
  bossBuild: BuildConfig,
  baseMode: 'raw' | 'balanced',
  skillOverrides: SkillOverrides,
  rules: FormulaRules,
  battlesPerBuild: number
): number {
  const builds = BENCHMARK_BUILD_PRESETS;
  let baseWins = 0;
  let baseTotal = 0;
  for (const b of builds) {
    for (let i = 0; i < battlesPerBuild; i++) {
      const r = runSingleBattleSync(b, bossBuild, baseMode, skillOverrides, rules, null);
      if (r.winner === 'player') baseWins += 1;
      baseTotal += 1;
    }
  }
  return Number(((baseWins / Math.max(1, baseTotal)) * 100).toFixed(1));
}

function evaluateSpeciesDelta(
  speciesId: string,
  scales: PetBalanceScales,
  petOverrides: PetSkillOverrides,
  bossBuild: BuildConfig,
  baseMode: 'raw' | 'balanced',
  skillOverrides: SkillOverrides,
  rules: FormulaRules,
  battlesPerBuild: number,
  baseWinRatePct: number
): number {
  const builds = BENCHMARK_BUILD_PRESETS;
  const samplePet = createDefaultPetInstance(speciesId, 3);
  samplePet.enhanceLevel = 6;
  samplePet.quality = 'linh';
  const loadout = resolvePetLoadout(samplePet, petOverrides, scales);

  let petWins = 0;
  let petTotal = 0;
  for (const b of builds) {
    for (let i = 0; i < battlesPerBuild; i++) {
      const r = runSingleBattleSync(b, bossBuild, baseMode, skillOverrides, rules, loadout);
      if (r.winner === 'player') petWins += 1;
      petTotal += 1;
    }
  }
  const withPetWinRatePct = Number(((petWins / Math.max(1, petTotal)) * 100).toFixed(1));
  return Number((withPetWinRatePct - baseWinRatePct).toFixed(1));
}

function evaluateCategories(
  scales: PetBalanceScales,
  petOverrides: PetSkillOverrides,
  bossBuild: BuildConfig,
  baseMode: 'raw' | 'balanced',
  skillOverrides: SkillOverrides,
  rules: FormulaRules,
  battlesPerBuild: number,
  fixedBaseWinRatePct?: number
): PetAutoTuneCategoryRow[] {
  const builds = BENCHMARK_BUILD_PRESETS;

  const baseWinRatePct =
    fixedBaseWinRatePct !== undefined
      ? fixedBaseWinRatePct
      : measureBaseWinRatePct(bossBuild, baseMode, skillOverrides, rules, battlesPerBuild);

  return PET_CATEGORY_ORDER.map((category) => {
    const samplePet = buildStandardSamplePet(category);
    const sp = PET_SPECIES_MAP[samplePet.speciesId];
    const loadout = resolvePetLoadout(samplePet, petOverrides, scales);

    let petWins = 0;
    let petTotal = 0;
    let totalDmg = 0;
    let totalHeal = 0;

    for (const b of builds) {
      for (let i = 0; i < battlesPerBuild; i++) {
        const r = runSingleBattleSync(b, bossBuild, baseMode, skillOverrides, rules, loadout);
        if (r.winner === 'player') petWins += 1;
        petTotal += 1;
        if (r.petSummary) {
          totalDmg += r.petSummary.totalDamage;
          totalHeal += r.petSummary.totalHeal;
        }
      }
    }

    const withPetWinRatePct = Number(((petWins / Math.max(1, petTotal)) * 100).toFixed(1));
    const deltaWinRatePct = Number((withPetWinRatePct - baseWinRatePct).toFixed(1));
    let status: PetAutoTuneCategoryRow['status'] = 'ok';
    if (deltaWinRatePct > 18) status = 'overpowered';
    else if (deltaWinRatePct < 8) status = 'underperforming';

    return {
      category,
      label: PET_CATEGORY_META[category].label,
      synValue: PET_CATEGORY_META[category].synValue,
      sampleSpeciesName: sp.name,
      baseWinRatePct,
      withPetWinRatePct,
      deltaWinRatePct,
      avgPetDamage: Math.round(totalDmg / Math.max(1, petTotal)),
      avgPetHeal: Math.round(totalHeal / Math.max(1, petTotal)),
      scaleBefore: scales[category],
      scaleAfter: scales[category],
      status,
    };
  });
}

function clampScale(v: number): number {
  return Math.max(0.55, Math.min(1.5, Number(v.toFixed(2))));
}

export function runPetAutoTune(
  bossBuild: BuildConfig = BOSS_PRESETS[0],
  baseMode: 'raw' | 'balanced' = 'balanced',
  skillOverrides: SkillOverrides = {},
  rules: FormulaRules,
  initialScales: PetBalanceScales,
  initialPetOverrides: PetSkillOverrides = {},
  maxRounds: number = 6,
  battlesPerBuild: number = 50
): PetAutoTuneResult {
  const TARGET_MIN = 8;
  const TARGET_MAX = 18;
  const TARGET_CENTER = 13;
  const MAX_SPREAD = 6;

  const workingScales = cloneScales(initialScales);
  const workingOverrides = clonePetOverrides(initialPetOverrides);
  const startScales = cloneScales(initialScales);
  const rounds: PetAutoTuneRound[] = [];
  const changes: PetAutoTuneChange[] = [];

  // Measure baseline once with 2x sample budget so round-to-round comparison is stable
  const stableBaseWinRate = measureBaseWinRatePct(
    bossBuild,
    baseMode,
    skillOverrides,
    rules,
    Math.max(80, battlesPerBuild * 2)
  );

  let initialAvgDeltaPct = 0;
  let initialSpreadPct = 0;
  let finalAvgDeltaPct = 0;
  let finalSpreadPct = 0;
  let finalRows: PetAutoTuneCategoryRow[] = [];
  let converged = false;

  for (let round = 1; round <= maxRounds; round++) {
    const rows = evaluateCategories(
      workingScales,
      workingOverrides,
      bossBuild,
      baseMode,
      skillOverrides,
      rules,
      battlesPerBuild,
      stableBaseWinRate
    );

    const deltas = rows.map((r) => r.deltaWinRatePct);
    const avgDelta = Number((deltas.reduce((a, b) => a + b, 0) / Math.max(1, deltas.length)).toFixed(1));
    const spread = Number((Math.max(...deltas) - Math.min(...deltas)).toFixed(1));

    if (round === 1) {
      initialAvgDeltaPct = avgDelta;
      initialSpreadPct = spread;
    }

    const roundChanges: PetAutoTuneChange[] = [];
    const allInBand = rows.every((r) => r.deltaWinRatePct >= TARGET_MIN && r.deltaWinRatePct <= TARGET_MAX);
    const spreadOk = spread <= MAX_SPREAD;

    // 1. Category scale tuning
    if (!allInBand || !spreadOk) {
      for (const row of rows) {
        const cat = row.category;
        const oldScale = workingScales[cat];
        let step = 0;
        let reason = '';

        if (row.deltaWinRatePct > TARGET_MAX) {
          step = row.deltaWinRatePct > TARGET_MAX + 6 ? -0.14 : -0.08;
          reason = `Delta +${row.deltaWinRatePct}% vượt ngưỡng +${TARGET_MAX}%`;
        } else if (row.deltaWinRatePct < TARGET_MIN) {
          step = row.deltaWinRatePct < TARGET_MIN - 5 ? 0.14 : 0.08;
          reason = `Delta +${row.deltaWinRatePct}% thấp hơn ngưỡng +${TARGET_MIN}%`;
        } else if (!spreadOk) {
          const diff = row.deltaWinRatePct - TARGET_CENTER;
          if (Math.abs(diff) > 3) {
            step = diff > 0 ? -0.05 : 0.05;
            reason = `Thu hẹp biên độ chênh lệch (${spread}% > ${MAX_SPREAD}%)`;
          }
        }

        if (step !== 0) {
          const newScale = clampScale(oldScale + step);
          if (newScale !== oldScale) {
            workingScales[cat] = newScale;
            const ch: PetAutoTuneChange = {
              id: `pat_r${round}_${cat}`,
              round,
              targetType: 'categoryScale',
              targetId: cat,
              targetLabel: `Hệ số ${row.label}`,
              field: 'scale',
              oldValue: oldScale,
              newValue: newScale,
              reason,
              deltaBefore: row.deltaWinRatePct,
              deltaAfter: row.deltaWinRatePct,
            };
            roundChanges.push(ch);
            changes.push(ch);
          }
        }
      }
    }

    // 2. Species-specific Aid skill outlier check (handles stun/poison/hit-debuff outliers)
    let speciesOutliers = 0;
    for (const check of SPECIAL_AID_CHECKS) {
      const def = PET_SKILL_MAP[check.skillId];
      if (!def) continue;
      const spDelta = evaluateSpeciesDelta(
        check.speciesId,
        workingScales,
        workingOverrides,
        bossBuild,
        baseMode,
        skillOverrides,
        rules,
        battlesPerBuild,
        stableBaseWinRate
      );

      if (spDelta > TARGET_MAX + 1.5 || spDelta < TARGET_MIN - 0.5) {
        if (check.tuneMode === 'proc') {
          const oldProc = getSkillProcChance(def, workingOverrides);
          const newProc =
            spDelta > TARGET_MAX + 1.5
              ? Math.max(9, oldProc - (spDelta > TARGET_MAX + 5 ? 4 : 2))
              : Math.min(28, oldProc + 2);
          if (newProc !== oldProc) {
            speciesOutliers += 1;
            const prevOv = workingOverrides[def.id] || {};
            const scaleEffect =
              (def.id === 'aid_rooted' || def.id === 'aid_suppression') && newProc < oldProc;
            workingOverrides[def.id] = {
              ...prevOv,
              procChance: newProc,
              ...(scaleEffect
                ? {
                    effectTier1: Math.max(65, getSkillTierValue(def, 1, workingOverrides) - 10),
                    effectTier2: Math.max(75, getSkillTierValue(def, 2, workingOverrides) - 10),
                    effectTier3: Math.max(85, getSkillTierValue(def, 3, workingOverrides) - 10),
                  }
                : {}),
            };
            const ch: PetAutoTuneChange = {
              id: `pat_r${round}_${def.id}_proc`,
              round,
              targetType: 'skill',
              targetId: def.id,
              targetLabel: `${def.viName} (${PET_SPECIES_MAP[check.speciesId]?.name || check.speciesId})`,
              field: 'procChance',
              oldValue: oldProc,
              newValue: newProc,
              reason:
                spDelta > TARGET_MAX + 1.5
                  ? `Loài mẫu Delta +${spDelta}% vượt ngưỡng +${TARGET_MAX}%`
                  : `Loài mẫu Delta +${spDelta}% thấp hơn ngưỡng +${TARGET_MIN}%`,
              deltaBefore: spDelta,
              deltaAfter: spDelta,
            };
            roundChanges.push(ch);
            changes.push(ch);
          }
        } else {
          const oldVal = getSkillTierValue(def, 1, workingOverrides);
          const stepVal = spDelta < TARGET_MIN - 0.5 ? 1.5 : -1.0;
          const newVal = Number(Math.max(0.5, Math.min(8, oldVal + stepVal)).toFixed(1));
          if (newVal !== oldVal) {
            speciesOutliers += 1;
            workingOverrides[def.id] = {
              ...(workingOverrides[def.id] || {}),
              effectTier1: newVal,
              effectTier2: Number((newVal + 1).toFixed(1)),
              effectTier3: Number((newVal + 2).toFixed(1)),
            };
            const ch: PetAutoTuneChange = {
              id: `pat_r${round}_${def.id}_val`,
              round,
              targetType: 'skill',
              targetId: def.id,
              targetLabel: `${def.viName} (${PET_SPECIES_MAP[check.speciesId]?.name || check.speciesId})`,
              field: 'effectTier1',
              oldValue: oldVal,
              newValue: newVal,
              reason:
                spDelta < TARGET_MIN - 0.5
                  ? `Loài mẫu Delta +${spDelta}% thấp hơn ngưỡng +${TARGET_MIN}%`
                  : `Loài mẫu Delta +${spDelta}% vượt ngưỡng +${TARGET_MAX}%`,
              deltaBefore: spDelta,
              deltaAfter: spDelta,
            };
            roundChanges.push(ch);
            changes.push(ch);
          }
        }
      }
    }

    if (allInBand && spreadOk && speciesOutliers === 0) {
      converged = true;
      finalRows = rows.map((r) => ({
        ...r,
        scaleBefore: startScales[r.category],
        scaleAfter: workingScales[r.category],
      }));
      finalAvgDeltaPct = avgDelta;
      finalSpreadPct = spread;
      rounds.push({
        round,
        avgDeltaWinRatePct: avgDelta,
        spreadPct: spread,
        categoryRows: finalRows,
        changesCount: 0,
      });
      break;
    }

    const displayRows = rows.map((r) => ({
      ...r,
      scaleBefore: startScales[r.category],
      scaleAfter: workingScales[r.category],
    }));

    finalRows = displayRows;
    finalAvgDeltaPct = avgDelta;
    finalSpreadPct = spread;

    rounds.push({
      round,
      avgDeltaWinRatePct: avgDelta,
      spreadPct: spread,
      categoryRows: displayRows,
      changesCount: roundChanges.length,
    });

    if (roundChanges.length === 0) break;
  }

  // Final evaluation pass if changes happened on the last round
  if (changes.length > 0 && !converged) {
    const verifyRows = evaluateCategories(
      workingScales,
      workingOverrides,
      bossBuild,
      baseMode,
      skillOverrides,
      rules,
      battlesPerBuild,
      stableBaseWinRate
    );
    const deltas = verifyRows.map((r) => r.deltaWinRatePct);
    finalAvgDeltaPct = Number((deltas.reduce((a, b) => a + b, 0) / Math.max(1, deltas.length)).toFixed(1));
    finalSpreadPct = Number((Math.max(...deltas) - Math.min(...deltas)).toFixed(1));
    finalRows = verifyRows.map((r) => ({
      ...r,
      scaleBefore: startScales[r.category],
      scaleAfter: workingScales[r.category],
    }));
    converged =
      verifyRows.every((r) => r.deltaWinRatePct >= TARGET_MIN && r.deltaWinRatePct <= TARGET_MAX) &&
      finalSpreadPct <= MAX_SPREAD;
  }

  return {
    converged,
    targetDeltaMin: TARGET_MIN,
    targetDeltaMax: TARGET_MAX,
    maxSpreadPct: MAX_SPREAD,
    initialAvgDeltaPct,
    finalAvgDeltaPct,
    initialSpreadPct,
    finalSpreadPct,
    finalScales: workingScales,
    finalOverrides: workingOverrides,
    finalRows,
    rounds,
    changes,
    generatedAt: new Date().toISOString(),
  };
}

