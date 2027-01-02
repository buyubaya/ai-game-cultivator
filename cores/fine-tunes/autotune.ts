import {
  BENCHMARK_BUILD_PRESETS,
  BOSS_PRESETS,
  buildStatsFromBudget,
  LEVEL_POINT_BUDGETS,
  resolveSkillParams,
  SKILL_MAP,
  STRESS_TEST_BUILDS,
} from '../../src/data/skills';
import {
  AutoTuneChange,
  AutoTuneRoundSummary,
  BatchSimulationResult,
  BuildConfig,
  FormulaRules,
  MetaCheckRow,
  ProgressionCell,
  ProgressionLevel,
  ProgressionMatrixRow,
  SkillAggregateStat,
  SkillOverrides,
  TunableSkillParams,
} from '../../src/types/game';
import { runSingleBattleSync } from '../../src/engine/combat';

export function runBatchSimulation(
  label: string,
  playerBuild: BuildConfig,
  bossBuild: BuildConfig,
  baseMode: 'raw' | 'balanced',
  overrides: SkillOverrides,
  rules: FormulaRules,
  iterations: number = 50
): BatchSimulationResult {
  let playerWins = 0;
  let enemyWins = 0;
  let draws = 0;
  let totalDuration = 0;
  let totalPlayerDmg = 0;
  let totalEnemyDmg = 0;
  let totalHitsAttempted = 0;
  let totalZeroDmg = 0;
  let totalDodges = 0;
  let totalBlocks = 0;
  let totalCrits = 0;
  let maxStreak = 0;

  const skillAgg: Record<string, { procs: number; damage: number; heal: number; attempts: number }> = {};
  for (const sid of playerBuild.slots) {
    if (sid) skillAgg[sid] = { procs: 0, damage: 0, heal: 0, attempts: 0 };
  }

  for (let i = 0; i < iterations; i++) {
    const res = runSingleBattleSync(playerBuild, bossBuild, baseMode, overrides, rules);
    if (res.winner === 'player') playerWins += 1;
    else if (res.winner === 'enemy') enemyWins += 1;
    else draws += 1;

    totalDuration += res.durationSec;
    totalPlayerDmg += res.playerDamageDealt;
    totalEnemyDmg += res.enemyDamageDealt;
    totalHitsAttempted += res.playerHitsAttempted + res.enemyHitsAttempted;
    totalZeroDmg += res.playerZeroDmgHits + res.enemyZeroDmgHits;
    totalDodges += res.playerDodges + res.enemyDodges;
    totalBlocks += res.playerBlocks + res.enemyBlocks;
    totalCrits += res.playerCrits + res.enemyCrits;
    maxStreak = Math.max(maxStreak, res.longestMissOrZeroStreak);

    for (const [sid, st] of Object.entries(res.playerSkillStats)) {
      if (!skillAgg[sid]) skillAgg[sid] = { procs: 0, damage: 0, heal: 0, attempts: 0 };
      skillAgg[sid].procs += st.procs;
      skillAgg[sid].damage += st.damage;
      skillAgg[sid].heal += st.heal;
      skillAgg[sid].attempts += st.attempts;
    }
  }

  const totalOutput = Object.values(skillAgg).reduce((s, x) => s + x.damage + x.heal, 0) || 1;
  const totalDealtBasis = Math.max(1, totalPlayerDmg);

  const skillBreakdown: SkillAggregateStat[] = playerBuild.slots
    .filter((sid): sid is string => Boolean(sid))
    .map((sid) => {
      const def = SKILL_MAP[sid];
      const st = skillAgg[sid] || { procs: 0, damage: 0, heal: 0, attempts: 0 };
      const avgProcs = st.procs / iterations;
      const actualProcPct = st.attempts > 0 ? (st.procs / st.attempts) * 100 : avgProcs > 0 ? 100 : 0;
      const avgDamage = st.damage / iterations;
      const avgHeal = st.heal / iterations;
      const share = ((st.damage + st.heal) / Math.max(totalDealtBasis, totalOutput)) * 100;
      let flag: SkillAggregateStat['flag'] = 'ok';
      if (share > 35) flag = 'overpowered';
      else if (avgProcs < 0.4 && def.trigger !== 'in_combat' && def.trigger !== 'on_death') flag = 'underperforming';
      return {
        skillId: sid,
        skillName: def.name,
        viName: def.viName,
        avgProcs: Number(avgProcs.toFixed(2)),
        actualProcPct: Number(actualProcPct.toFixed(1)),
        avgDamage: Math.round(avgDamage),
        avgHeal: Math.round(avgHeal),
        outputSharePct: Number(share.toFixed(1)),
        flag,
      };
    });

  const safeHits = Math.max(1, totalHitsAttempted);
  const safeDur = Math.max(0.1, totalDuration);
  const winRatePct = Number(((playerWins / iterations) * 100).toFixed(1));
  const drawRatePct = Number(((draws / iterations) * 100).toFixed(1));
  const zeroDmgPct = Number(((totalZeroDmg / safeHits) * 100).toFixed(1));

  return {
    id: `sim_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    label,
    timestamp: new Date().toLocaleTimeString('vi-VN'),
    iterations,
    playerWins,
    enemyWins,
    draws,
    winRatePct,
    drawRatePct,
    avgDurationSec: Number((totalDuration / iterations).toFixed(1)),
    avgPlayerDps: Math.round(totalPlayerDmg / safeDur),
    avgEnemyDps: Math.round(totalEnemyDmg / safeDur),
    zeroDmgPct,
    dodgePct: Number(((totalDodges / safeHits) * 100).toFixed(1)),
    blockPct: Number(((totalBlocks / safeHits) * 100).toFixed(1)),
    critPct: Number(((totalCrits / safeHits) * 100).toFixed(1)),
    maxMissOrZeroStreak: maxStreak,
    stallWarning: zeroDmgPct > 40 || drawRatePct > 10,
    skillBreakdown,
  };
}

export function runMetaCheck(
  bossBuild: BuildConfig,
  baseMode: 'raw' | 'balanced',
  overrides: SkillOverrides,
  rules: FormulaRules,
  iterationsPerBuild: number = 40
): MetaCheckRow[] {
  return [...BENCHMARK_BUILD_PRESETS, ...STRESS_TEST_BUILDS].map((preset) => ({
    buildId: preset.id,
    buildName: preset.name,
    isStressTest: preset.id.startsWith('stress_'),
    result: runBatchSimulation(preset.name, preset, bossBuild, baseMode, overrides, rules, iterationsPerBuild),
  }));
}

function cloneOverrides(o: SkillOverrides): SkillOverrides {
  const out: SkillOverrides = {};
  for (const [k, v] of Object.entries(o)) out[k] = { ...v };
  return out;
}

function roundToHalf(v: number): number {
  return Math.round(v * 2) / 2;
}

/**
 * Automated multi-round Auto-Tune Engine for Mộng Đạo Giới.
 * Tests all preset builds + Stress Tests against the Boss each round,
 * makes conservative bounded adjustments, logs EVERY change with before/after metrics,
 * and saves per-round snapshots for instant rollback.
 */
export function runAutoTune(
  bossBuild: BuildConfig,
  baseMode: 'raw' | 'balanced',
  initialOverrides: SkillOverrides,
  initialRules: FormulaRules,
  maxRounds: number = 8,
  battlesPerMatchup: number = 40
): {
  finalOverrides: SkillOverrides;
  finalRules: FormulaRules;
  changes: AutoTuneChange[];
  rounds: AutoTuneRoundSummary[];
  converged: boolean;
} {
  let workingOverrides = cloneOverrides(initialOverrides);
  let workingRules: FormulaRules = { ...initialRules };
  const allChanges: AutoTuneChange[] = [];
  const rounds: AutoTuneRoundSummary[] = [];
  let converged = false;

  const setSkillParam = (
    skillId: string,
    field: keyof TunableSkillParams,
    newVal: number
  ) => {
    workingOverrides[skillId] = { ...(workingOverrides[skillId] || {}), [field]: newVal };
  };

  for (let round = 1; round <= maxRounds; round++) {
    const meta = runMetaCheck(bossBuild, baseMode, workingOverrides, workingRules, battlesPerMatchup);
    const standardRows = meta.filter((r) => !r.isStressTest);
    const stressRows = meta.filter((r) => r.isStressTest);

    const avgWin = standardRows.reduce((s, r) => s + r.result.winRatePct, 0) / Math.max(1, standardRows.length);
    const avgZero = standardRows.reduce((s, r) => s + r.result.zeroDmgPct, 0) / Math.max(1, standardRows.length);
    const avgDraw = standardRows.reduce((s, r) => s + r.result.drawRatePct, 0) / Math.max(1, standardRows.length);
    const avgDur = standardRows.reduce((s, r) => s + r.result.avgDurationSec, 0) / Math.max(1, standardRows.length);

    const roundChanges: AutoTuneChange[] = [];

    // 1. Check anti-stall stress tests (accept stress_shield_wall drawing since pure-defense builds lack boss DPS)
    const drawCheckRows = [...standardRows, ...stressRows.filter((r) => r.buildId !== 'stress_shield_wall')];
    const worstZero = Math.max(...stressRows.map((r) => r.result.zeroDmgPct), avgZero);
    const worstDraw = Math.max(...drawCheckRows.map((r) => r.result.drawRatePct), avgDraw);

    if (worstZero > 38 && workingRules.maxDodgePct > 30) {
      const oldV = workingRules.maxDodgePct;
      const newV = Math.max(30, oldV - 2);
      if (newV !== oldV) {
        workingRules = { ...workingRules, maxDodgePct: newV, presetName: 'custom' };
        roundChanges.push({
          id: `at_r${round}_dodge`,
          round,
          targetType: 'rule',
          targetId: 'maxDodgePct',
          targetLabel: 'Trần Né tối đa',
          field: 'maxDodgePct',
          fieldLabel: 'Max Dodge',
          oldValue: oldV,
          newValue: newV,
          reason: `Tỉ lệ 0 dmg cao (${worstZero.toFixed(1)}%), siết trần Né chống kẹt trận.`,
          winRateBefore: Number(avgWin.toFixed(1)),
          winRateAfter: 0,
          zeroDmgBefore: Number(worstZero.toFixed(1)),
          zeroDmgAfter: 0,
          drawBefore: Number(worstDraw.toFixed(1)),
          drawAfter: 0,
        });
      }
    }

    if (worstDraw > 8 && workingRules.minDamageFloorPct < 14) {
      const oldV = workingRules.minDamageFloorPct;
      const newV = Math.min(14, oldV + 2);
      workingRules = { ...workingRules, minDamageFloorPct: newV, presetName: 'custom' };
      roundChanges.push({
        id: `at_r${round}_floor`,
        round,
        targetType: 'rule',
        targetId: 'minDamageFloorPct',
        targetLabel: 'Sát thương sàn',
        field: 'minDamageFloorPct',
        fieldLabel: 'Floor Dmg %',
        oldValue: oldV,
        newValue: newV,
        reason: `Tỉ lệ Hòa 180s cao (${worstDraw.toFixed(1)}%), tăng sát thương sàn để dứt trận.`,
        winRateBefore: Number(avgWin.toFixed(1)),
        winRateAfter: 0,
        zeroDmgBefore: Number(worstZero.toFixed(1)),
        zeroDmgAfter: 0,
        drawBefore: Number(worstDraw.toFixed(1)),
        drawAfter: 0,
      });
    }

    // 2. Check shield/block zero-dmg stall on Shield Wall stress test (draws are expected for pure defense)
    const shieldRow = stressRows.find((r) => r.buildId === 'stress_shield_wall');
    if (shieldRow && shieldRow.result.zeroDmgPct > 45) {
      const sfParams = resolveSkillParams(SKILL_MAP.static_field, baseMode, workingOverrides);
      if (sfParams.effectValue > 40) {
        const oldV = sfParams.effectValue;
        const newV = Math.max(40, oldV - 5);
        setSkillParam('static_field', 'effectValue', newV);
        roundChanges.push({
          id: `at_r${round}_sf`,
          round,
          targetType: 'skill',
          targetId: 'static_field',
          targetLabel: 'Lôi Từ Thuẫn',
          field: 'effectValue',
          fieldLabel: 'Giảm dmg khiên %',
          oldValue: oldV,
          newValue: newV,
          reason: `Stress Tường Khiên kẹt trận (0-dmg ${shieldRow.result.zeroDmgPct}%, Hòa ${shieldRow.result.drawRatePct}%).`,
          winRateBefore: Number(avgWin.toFixed(1)),
          winRateAfter: 0,
          zeroDmgBefore: Number(shieldRow.result.zeroDmgPct.toFixed(1)),
          zeroDmgAfter: 0,
          drawBefore: Number(shieldRow.result.drawRatePct.toFixed(1)),
          drawAfter: 0,
        });
      }
    }

    // 3. Check overpowered skills (> 35% output share) across standard builds
    const seenOver = new Set<string>();
    for (const row of standardRows) {
      for (const st of row.result.skillBreakdown) {
        if (st.flag === 'overpowered' && !seenOver.has(st.skillId) && roundChanges.length < 4) {
          seenOver.add(st.skillId);
          const def = SKILL_MAP[st.skillId];
          const p = resolveSkillParams(def, baseMode, workingOverrides);
          if (p.hpPctDmg > 2.5) {
            const oldV = p.hpPctDmg;
            const newV = roundToHalf(Math.max(2.5, oldV - 0.5));
            setSkillParam(def.id, 'hpPctDmg', newV);
            roundChanges.push({
              id: `at_r${round}_${def.id}_hp`,
              round,
              targetType: 'skill',
              targetId: def.id,
              targetLabel: def.viName,
              field: 'hpPctDmg',
              fieldLabel: '% HP max',
              oldValue: oldV,
              newValue: newV,
              reason: `Chiếm ${st.outputSharePct}% tổng output trong "${row.buildName}" (> 35%).`,
              winRateBefore: Number(avgWin.toFixed(1)),
              winRateAfter: 0,
              zeroDmgBefore: Number(worstZero.toFixed(1)),
              zeroDmgAfter: 0,
              drawBefore: Number(worstDraw.toFixed(1)),
              drawAfter: 0,
            });
          } else if (p.dmgPct > 105) {
            const oldV = p.dmgPct;
            const newV = Math.max(95, Math.round(oldV - 10));
            setSkillParam(def.id, 'dmgPct', newV);
            roundChanges.push({
              id: `at_r${round}_${def.id}_dmg`,
              round,
              targetType: 'skill',
              targetId: def.id,
              targetLabel: def.viName,
              field: 'dmgPct',
              fieldLabel: 'Sát thương %',
              oldValue: oldV,
              newValue: newV,
              reason: `Chiếm ${st.outputSharePct}% tổng output trong "${row.buildName}" (> 35%).`,
              winRateBefore: Number(avgWin.toFixed(1)),
              winRateAfter: 0,
              zeroDmgBefore: Number(worstZero.toFixed(1)),
              zeroDmgAfter: 0,
              drawBefore: Number(worstDraw.toFixed(1)),
              drawAfter: 0,
            });
          } else if (p.procChance > 14) {
            const oldV = p.procChance;
            const newV = roundToHalf(Math.max(12, oldV - 2));
            setSkillParam(def.id, 'procChance', newV);
            roundChanges.push({
              id: `at_r${round}_${def.id}_proc`,
              round,
              targetType: 'skill',
              targetId: def.id,
              targetLabel: def.viName,
              field: 'procChance',
              fieldLabel: 'Tỉ lệ kích hoạt %',
              oldValue: oldV,
              newValue: newV,
              reason: `Nổ quá nhiều (${st.outputSharePct}% output trong "${row.buildName}").`,
              winRateBefore: Number(avgWin.toFixed(1)),
              winRateAfter: 0,
              zeroDmgBefore: Number(worstZero.toFixed(1)),
              zeroDmgAfter: 0,
              drawBefore: Number(worstDraw.toFixed(1)),
              drawAfter: 0,
            });
          }
        }
      }
    }

    // 4. Overall win rate nudging (if no overpower/stall edits left or winrate far off 45-55%)
    if (roundChanges.length === 0 && (avgWin > 57 || avgWin < 43)) {
      const candidate = avgWin > 57 ? 'rasengan' : 'gale_palm';
      const def = SKILL_MAP[candidate];
      const p = resolveSkillParams(def, baseMode, workingOverrides);
      const oldV = p.procChance;
      const newV = roundToHalf(avgWin > 57 ? Math.max(12, oldV - 2) : Math.min(40, oldV + 2));
      if (newV !== oldV) {
        setSkillParam(candidate, 'procChance', newV);
        roundChanges.push({
          id: `at_r${round}_${candidate}_bal`,
          round,
          targetType: 'skill',
          targetId: candidate,
          targetLabel: def.viName,
          field: 'procChance',
          fieldLabel: 'Tỉ lệ kích hoạt %',
          oldValue: oldV,
          newValue: newV,
          reason: `Tỉ lệ thắng TB ${avgWin.toFixed(1)}% lệch vùng mục tiêu (45%–55%).`,
          winRateBefore: Number(avgWin.toFixed(1)),
          winRateAfter: 0,
          zeroDmgBefore: Number(worstZero.toFixed(1)),
          zeroDmgAfter: 0,
          drawBefore: Number(worstDraw.toFixed(1)),
          drawAfter: 0,
        });
      }
    }

    // If no changes needed, we've converged!
    if (roundChanges.length === 0) {
      rounds.push({
        round,
        avgWinRatePct: Number(avgWin.toFixed(1)),
        avgZeroDmgPct: Number(avgZero.toFixed(1)),
        avgDrawPct: Number(avgDraw.toFixed(1)),
        avgDurationSec: Number(avgDur.toFixed(1)),
        changesCount: 0,
        overridesSnapshot: cloneOverrides(workingOverrides),
        rulesSnapshot: { ...workingRules },
      });
      converged = true;
      break;
    }

    // Measure after-metrics for this round (standard benchmark averages)
    const afterMeta = runMetaCheck(bossBuild, baseMode, workingOverrides, workingRules, battlesPerMatchup);
    const afterStd = afterMeta.filter((r) => !r.isStressTest);
    const afterWin = afterStd.reduce((s, r) => s + r.result.winRatePct, 0) / Math.max(1, afterStd.length);
    const afterZero = afterStd.reduce((s, r) => s + r.result.zeroDmgPct, 0) / Math.max(1, afterStd.length);
    const afterDraw = afterStd.reduce((s, r) => s + r.result.drawRatePct, 0) / Math.max(1, afterStd.length);
    const afterDur = afterStd.reduce((s, r) => s + r.result.avgDurationSec, 0) / Math.max(1, afterStd.length);

    for (const c of roundChanges) {
      c.winRateAfter = Number(afterWin.toFixed(1));
      c.zeroDmgAfter = Number(afterZero.toFixed(1));
      c.drawAfter = Number(afterDraw.toFixed(1));
      allChanges.push(c);
    }

    rounds.push({
      round,
      avgWinRatePct: Number(afterWin.toFixed(1)),
      avgZeroDmgPct: Number(afterZero.toFixed(1)),
      avgDrawPct: Number(afterDraw.toFixed(1)),
      avgDurationSec: Number(afterDur.toFixed(1)),
      changesCount: roundChanges.length,
      overridesSnapshot: cloneOverrides(workingOverrides),
      rulesSnapshot: { ...workingRules },
    });
  }

  return {
    finalOverrides: workingOverrides,
    finalRules: workingRules,
    changes: allChanges,
    rounds,
    converged,
  };
}

export const LEVEL_TIERS: ProgressionLevel[] = [1, 20, 40, 60];

/**
 * Classless progression scaling:
 * - Players (isBoss = false): ALWAYS start with IDENTICAL Lv.1 base stats (0 pts),
 *   and allocate the EXACT same point budget at Lv.20 (100đ), Lv.40 (220đ), Lv.60 (360đ).
 *   Zero hardcoded class bonuses!
 * - Bosses (isBoss = true): Scale smoothly from Lv.1 monster stats up to Lv.60 archetype stats.
 */
export function scaleBuildForLevel(
  build: BuildConfig,
  level: ProgressionLevel,
  isBoss = false
): BuildConfig {
  if (!isBoss && build.statWeights) {
    const budget = LEVEL_POINT_BUDGETS[level];
    return {
      ...build,
      name: `${build.name} (Lv.${level})`,
      slots: [...build.slots],
      stats: buildStatsFromBudget(build.statWeights, budget),
    };
  }

  const s = build.stats;
  const curve = {
    1: { core: 0.25, armor: 0.25, sec: 0.25 },
    20: { core: 0.52, armor: 0.52, sec: 0.52 },
    40: { core: 0.78, armor: 0.78, sec: 0.78 },
    60: { core: 1.0, armor: 1.0, sec: 1.0 },
  }[level];

  return {
    ...build,
    name: `${build.name} (Lv.${level})`,
    slots: [...build.slots],
    stats: {
      ...s,
      atkMin: Math.max(40, Math.round(s.atkMin * curve.core)),
      atkMax: Math.max(50, Math.round(s.atkMax * curve.core)),
      maxHp: Math.max(240, Math.round(s.maxHp * curve.core)),
      maxChakra: Math.max(320, Math.round(s.maxChakra * (0.4 + 0.6 * curve.core))),
      armor: Math.round(s.armor * curve.armor),
      armorBreak: Math.round(s.armorBreak * curve.sec),
      dodgePct: Number((s.dodgePct * curve.sec).toFixed(1)),
      critPct: Number((s.critPct * curve.sec).toFixed(1)),
      blockPct: Number((s.blockPct * curve.sec).toFixed(1)),
      hitPct: Number((s.hitPct * curve.sec).toFixed(1)),
      piercePct: Number((s.piercePct * curve.sec).toFixed(1)),
      antiCritPct: Number((s.antiCritPct * curve.sec).toFixed(1)),
      critDmgMult: level === 60 ? s.critDmgMult : Number((1.75 + (s.critDmgMult - 1.75) * curve.sec).toFixed(2)),
      lifestealPct: Number((s.lifestealPct * curve.sec).toFixed(1)),
      regenPerAction: Math.round(s.regenPerAction * curve.core),
    },
  };
}

export function runProgressionMatrix(
  bossIdOrAll: string,
  baseMode: 'raw' | 'balanced',
  overrides: SkillOverrides,
  rules: FormulaRules,
  iterationsPerCell: number = 25
): ProgressionMatrixRow[] {
  const bosses =
    bossIdOrAll === 'all'
      ? BOSS_PRESETS
      : BOSS_PRESETS.filter((b) => b.id === bossIdOrAll);
  const activeBosses = bosses.length > 0 ? bosses : [BOSS_PRESETS[0]];

  return [...BENCHMARK_BUILD_PRESETS, ...STRESS_TEST_BUILDS].map((preset) => {
    const cells: ProgressionCell[] = LEVEL_TIERS.map((level) => {
      const scaledPlayer = scaleBuildForLevel(preset, level, false);
      let sumWin = 0;
      let sumDraw = 0;
      let sumDps = 0;
      let sumDur = 0;

      for (const boss of activeBosses) {
        const scaledBoss = scaleBuildForLevel(boss, level, true);
        const res = runBatchSimulation(
          `${preset.id}_lv${level}_${boss.id}`,
          scaledPlayer,
          scaledBoss,
          baseMode,
          overrides,
          rules,
          iterationsPerCell
        );
        sumWin += res.winRatePct;
        sumDraw += res.drawRatePct;
        sumDps += res.avgPlayerDps;
        sumDur += res.avgDurationSec;
      }

      const n = activeBosses.length;
      return {
        level,
        winRatePct: Number((sumWin / n).toFixed(1)),
        drawRatePct: Number((sumDraw / n).toFixed(1)),
        avgDps: Math.round(sumDps / n),
        avgDurationSec: Number((sumDur / n).toFixed(1)),
      };
    });

    return {
      buildId: preset.id,
      buildName: preset.name,
      isStressTest: preset.id.startsWith('stress_'),
      cells,
    };
  });
}
