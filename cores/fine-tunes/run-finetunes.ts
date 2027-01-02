import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BOSS_PRESETS, FORMULA_PRESETS } from '../../src/data/skills';
import { DEFAULT_PET_BALANCE_SCALES } from '../../src/data/pets';
import { DEFAULT_EQUIPMENT_SCALES } from '../../src/data/equipments';
import { runAutoTune } from './autotune';
import { runPetAutoTune } from './petAutotune';
import { runEquipmentAutoTune } from './equipmentAutotune';
import { computeCoreHashes, syncAllCores } from './sync-cores';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const STATE_PATH = path.join(__dirname, '.cores-state.json');
const REPORT_PATH = path.join(__dirname, 'finetune-report.json');

export function executeFineTunes(opts?: {
  skillRounds?: number;
  skillIterations?: number;
  petRounds?: number;
  petIterations?: number;
  equipmentRounds?: number;
  equipmentIterations?: number;
}) {
  const skillRounds = opts?.skillRounds ?? 6;
  const skillIterations = opts?.skillIterations ?? 50;
  const petRounds = opts?.petRounds ?? 6;
  const petIterations = opts?.petIterations ?? 50;
  const equipmentRounds = opts?.equipmentRounds ?? 5;
  const equipmentIterations = opts?.equipmentIterations ?? 24;
  const bossBuild = BOSS_PRESETS[0];

  syncAllCores();
  const startedAt = new Date().toISOString();
  console.log(`[finetune] Running Skill Auto-Tune (${skillRounds} rounds x ${skillIterations} battles)...`);
  const skillTune = runAutoTune(
    bossBuild,
    'balanced',
    {},
    { ...FORMULA_PRESETS.balanced },
    skillRounds,
    skillIterations
  );

  console.log(`[finetune] Running Pet Auto-Tune (${petRounds} rounds x ${petIterations} battles)...`);
  const petTune = runPetAutoTune(
    bossBuild,
    'balanced',
    skillTune.finalOverrides,
    skillTune.finalRules,
    { ...DEFAULT_PET_BALANCE_SCALES },
    {},
    petRounds,
    petIterations
  );

  console.log(`[finetune] Running Equipment Auto-Tune (${equipmentRounds} rounds x ${equipmentIterations} battles/build)...`);
  const equipTune = runEquipmentAutoTune(
    bossBuild,
    'balanced',
    skillTune.finalOverrides,
    skillTune.finalRules,
    { ...DEFAULT_EQUIPMENT_SCALES },
    equipmentRounds,
    equipmentIterations
  );

  const hashes = computeCoreHashes();
  const report = {
    startedAt,
    completedAt: new Date().toISOString(),
    combinedBalanceHash: hashes.combinedBalanceHash,
    skills: {
      converged: skillTune.converged,
      roundsRun: skillTune.rounds.length,
      changesCount: skillTune.changes.length,
      lastRound: skillTune.rounds[skillTune.rounds.length - 1] ?? null,
      changes: skillTune.changes,
    },
    pets: {
      converged: petTune.converged,
      roundsRun: petTune.rounds.length,
      changesCount: petTune.changes.length,
      finalAvgDeltaPct: petTune.finalAvgDeltaPct,
      finalSpreadPct: petTune.finalSpreadPct,
      finalScales: petTune.finalScales,
    },
    equipments: {
      converged: equipTune.converged,
      roundsRun: equipTune.roundsRun,
      initialScales: equipTune.initialScales,
      finalScales: equipTune.finalScales,
      avgWeaponDeltaPct: equipTune.avgWeaponDeltaPct,
      avgArmorDeltaPct: equipTune.avgArmorDeltaPct,
      finalSpreadPct: equipTune.finalSpreadPct,
      rows: equipTune.rows,
    },
  };

  fs.writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2) + '\n', 'utf8');
  fs.writeFileSync(
    STATE_PATH,
    JSON.stringify(
      {
        lastRunAt: report.completedAt,
        combinedBalanceHash: hashes.combinedBalanceHash,
        balanceAffecting: hashes.balanceAffecting,
      },
      null,
      2
    ) + '\n',
    'utf8'
  );

  console.log(
    `[finetune] Done! Skills converged=${skillTune.converged} (${skillTune.changes.length} adjustments) | Pets converged=${petTune.converged} (avgDelta=${petTune.finalAvgDeltaPct.toFixed(1)}%, spread=${petTune.finalSpreadPct.toFixed(1)}%) | Equip converged=${equipTune.converged} (wScale=${equipTune.finalScales.weaponAffixScale}, aScale=${equipTune.finalScales.armorAffixScale}, spread=${equipTune.finalSpreadPct.toFixed(1)}%).`
  );
  return report;
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  executeFineTunes();
}
