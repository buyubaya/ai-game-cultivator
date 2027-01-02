import type { PetCombatSummary } from './pet';

export type SkillCategory =
  | 'fire'
  | 'water'
  | 'earth'
  | 'lightning'
  | 'wind'
  | 'body'
  | 'tool'
  | 'seal'
  | 'illusion'
  | 'healing'
  | 'scroll';

export type TriggerType =
  | 'by_yourself'
  | 'additional_attack'
  | 'before_action'
  | 'before_enemy_moves'
  | 'under_attack'
  | 'after_injury'
  | 'in_combat'
  | 'on_death'
  | 'auto';

export interface PassiveEntry {
  id: string;
  name: string;
  viName: string;
  category: Exclude<SkillCategory, 'scroll'>;
  iconUrl: string;
  effectText: string;
  bonusPct: number; // Optional toggleable mastery bonus (0 = display only)
}

export interface TunableSkillParams {
  procChance: number; // % (0.5 step)
  dmgPct: number; // % of basic attack
  hpPctDmg: number; // % of target max HP (e.g. Flying Thunder God, Great Strength, Puppet)
  chakraPctDmg: number; // % of target max chakra (e.g. Death Mirage)
  healPct: number; // % heal (lost HP or max HP depending on skill)
  chakraCostPct: number; // % of caster max chakra
  durationSec: number; // seconds (0 = instant/ongoing)
  maxUses: number; // 0 = unlimited
  cooldownSec: number; // internal CD seconds (0 = none)
  effectValue: number; // primary secondary strength (e.g. reflect %, shield mitigation %, seal DR %, slow %, etc.)
  maxStacks: number; // shield pts, gates, layers (0 = N/A)
}

export interface SkillDefinition {
  id: string;
  index: number;
  name: string;
  viName: string;
  category: SkillCategory;
  iconUrl: string;
  trigger: TriggerType;
  triggerLabel: string;
  limitation: string;
  effectSummary: string;
  rawEffectNote: string;
  lockedByDefault?: boolean;
  isRanged?: boolean;
  isChakraSkill?: boolean;
  isElemental?: boolean;
  isFiveElement?: boolean;
  raw: TunableSkillParams;
  balanced: TunableSkillParams;
}

export type SkillOverrides = Record<string, Partial<TunableSkillParams>>;

export interface FighterStats {
  atkMin: number;
  atkMax: number;
  speedSec: number; // attack interval 1.5 - 10.0s
  dodgePct: number;
  maxHp: number;
  maxChakra: number;
  armor: number;
  critPct: number;
  // Opposing & balance stats
  hitPct: number;
  armorBreak: number;
  blockPct: number;
  piercePct: number;
  antiCritPct: number;
  critDmgMult: number; // e.g. 1.75
  lifestealPct: number;
  regenPerAction: number;
  reflectPct?: number;
  manaRegenPerAction?: number;
}

export interface FormulaRules {
  presetName: 'balanced' | 'pockieNinja' | 'pockiePirates' | 'custom';
  maxDodgePct: number; // Hard cap (e.g. 38%)
  maxBlockPct: number; // Hard cap (e.g. 45%)
  blockReductionPct: number; // Damage reduction on block (35% / 40% / 50%)
  armorConstantK: number; // Armor / (Armor + K)
  maxArmorDrPct: number; // Hard cap (e.g. 65%)
  maxCritPct: number; // Hard cap (e.g. 55%)
  globalCritMult: number; // Multiplier override (1.5 / 1.75 / 2.0)
  minDamageFloorPct: number; // Minimum % of base atk on landed hit (e.g. 8%)
  minDamageFlat: number; // Minimum flat dmg (e.g. 15)
  pointsPerPercent: number; // Reference conversion (default 16)
  usePointMode: boolean; // Toggle between % direct entry & point conversion display
  usePirateAntiCrit: boolean; // HP*75%/1000 + Speed*25%/1000
  applyPassiveMasteryBonus: boolean; // Whether selected passive grants +5% category boost
  allowLockedSkills: boolean; // Unlock Creation Rebirth for testing
  maxBattleSec: number; // Draw timeout (default 180s)
  tickMs: number; // Fixed 100ms
  baseTimeToAttackSec: number; // Real-time display pacing for the faster fighter (default 0.65s, range 0.4–1.5s)
}

export type StatAllocKey =
  | 'atk'
  | 'hp'
  | 'chakra'
  | 'armor'
  | 'armorBreak'
  | 'speed'
  | 'dodge'
  | 'crit'
  | 'critDmg'
  | 'block'
  | 'hit'
  | 'pierce'
  | 'antiCrit'
  | 'lifesteal'
  | 'regen';

export interface BuildConfig {
  id: string;
  name: string;
  roleLabel: string;
  archetype?: string;
  description: string;
  enemyKind?: 'beast' | 'human';
  stats: FighterStats;
  /** Weight distribution (sums to ~1.0) applied on top of identical Lv.1 base stats using the shared point budget. */
  statWeights?: Partial<Record<StatAllocKey, number>>;
  slots: (string | null)[]; // length 6
  passiveId: string | null;
  /** Optional starting HP override (used by Story Mode to carry HP between fights). */
  initialHp?: number;
  /** Optional additive skill proc chance bonus in % (used by Story Mode Spirit stat, capped at 95%). */
  skillProcBonusPct?: number;
  /** Optional % adjustment applied ONLY to skill damage (e.g. -10 => x0.90; basic attacks unaffected). */
  skillDmgMultPct?: number;
  /** Optional % multiplier applied to all outgoing combat damage (e.g. +20 => x1.20 from battle talismans). */
  allDmgMultPct?: number;
  /** Optional ID referencing a core enemy in cores/ENEMIES.md (enables flat manaCost, 8%/+4% mana regen, 10 status effects, 9 passives). */
  coreEnemyId?: string;
  /** Optional flat elemental resistance % (capped at 60%, used by core enemies). */
  resistPct?: number;
  /** Optional rank for core enemies. */
  enemyRank?: 'normal' | 'elite' | 'boss';
  /** Optional combat element key for core enemies. */
  enemyElement?: string;
  /** Optional core enemy passive IDs (from cores/ENEMIES.md). */
  enemyPassiveIds?: string[];
  /** Optional cultivation tier (0..10) for core enemies. */
  enemyTier?: number;
}

export type CombatSide = 'player' | 'enemy';

export interface CombatLogEntry {
  id: number;
  timeSec: number;
  side: CombatSide | 'system';
  targetSide?: CombatSide;
  actorName: string;
  skillName?: string;
  skillId?: string;
  text: string;
  damage?: number;
  heal?: number;
  tags: string[]; // 'CHÍ MẠNG', 'NÉ', 'CHẶN', 'BỎNG', 'ĐỘC', 'PHẢN ĐÒN', 'HỒI SINH', 'KHIÊN', 'XUNG KHẮC'
}

export interface CombatCallout {
  id: number;
  side: CombatSide;
  targetSide?: CombatSide;
  skillId?: string;
  skillName: string;
  valueText: string;
  kind: 'damage' | 'crit' | 'heal' | 'dodge' | 'block' | 'status' | 'miss';
  role?: 'main' | 'additional' | 'reactive' | 'pet' | 'status';
  slotNumber?: number;
  timestamp: number;
}

export interface FighterSnapshot {
  hp: number;
  maxHp: number;
  chakra: number;
  maxChakra: number;
  nextActionIn: number;
  actionInterval: number;
  statuses: string[];
  shieldPoints: number;
  coreShield?: number;
  gatesOpen: number;
  revivesUsed: number;
  clayProgress?: number;
}

export interface BattleResult {
  winner: CombatSide | 'draw';
  durationSec: number;
  logs: CombatLogEntry[];
  playerFinalHp?: number;
  playerDamageDealt: number;
  enemyDamageDealt: number;
  playerHitsAttempted: number;
  enemyHitsAttempted: number;
  playerZeroDmgHits: number;
  enemyZeroDmgHits: number;
  playerDodges: number;
  enemyDodges: number;
  playerBlocks: number;
  enemyBlocks: number;
  playerCrits: number;
  enemyCrits: number;
  longestMissOrZeroStreak: number;
  playerSkillStats: Record<string, { procs: number; damage: number; heal: number; attempts: number }>;
  enemySkillStats: Record<string, { procs: number; damage: number; heal: number; attempts: number }>;
  petSummary?: PetCombatSummary;
}

export interface SkillAggregateStat {
  skillId: string;
  skillName: string;
  viName: string;
  avgProcs: number;
  actualProcPct: number;
  avgDamage: number;
  avgHeal: number;
  outputSharePct: number;
  flag: 'ok' | 'overpowered' | 'underperforming';
}

export interface BatchSimulationResult {
  id: string;
  label: string;
  timestamp: string;
  iterations: number;
  playerWins: number;
  enemyWins: number;
  draws: number;
  winRatePct: number;
  drawRatePct: number;
  avgDurationSec: number;
  avgPlayerDps: number;
  avgEnemyDps: number;
  zeroDmgPct: number;
  dodgePct: number;
  blockPct: number;
  critPct: number;
  maxMissOrZeroStreak: number;
  stallWarning: boolean;
  skillBreakdown: SkillAggregateStat[];
}

export interface AutoTuneChange {
  id: string;
  round: number;
  targetType: 'skill' | 'rule';
  targetId: string;
  targetLabel: string;
  field: string;
  fieldLabel: string;
  oldValue: number;
  newValue: number;
  reason: string;
  winRateBefore: number;
  winRateAfter: number;
  zeroDmgBefore: number;
  zeroDmgAfter: number;
  drawBefore: number;
  drawAfter: number;
  reverted?: boolean;
}

export interface AutoTuneRoundSummary {
  round: number;
  avgWinRatePct: number;
  avgZeroDmgPct: number;
  avgDrawPct: number;
  avgDurationSec: number;
  changesCount: number;
  overridesSnapshot: SkillOverrides;
  rulesSnapshot: FormulaRules;
}

export interface MetaCheckRow {
  buildId: string;
  buildName: string;
  isStressTest: boolean;
  result: BatchSimulationResult;
}

export type ProgressionLevel = 1 | 20 | 40 | 60;

export interface ProgressionCell {
  level: ProgressionLevel;
  winRatePct: number;
  drawRatePct: number;
  avgDps: number;
  avgDurationSec: number;
}

export interface ProgressionMatrixRow {
  buildId: string;
  buildName: string;
  isStressTest: boolean;
  cells: ProgressionCell[];
}

export interface BalanceExportPayload {
  version: string;
  exportedAt: string;
  baseMode: 'raw' | 'balanced';
  formulaRules: FormulaRules;
  skillOverrides: SkillOverrides;
  resolvedSkills: Record<string, TunableSkillParams>;
  playerBuild: BuildConfig;
  bossBuild: BuildConfig;
  lastSimulation?: BatchSimulationResult | null;
  autoTuneLog: AutoTuneChange[];
}

export type AppTab = 'arena' | 'equipments' | 'skills' | 'pets' | 'simulate' | 'stats' | 'export';
