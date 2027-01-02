import { FighterStats } from './game';

export type PetCategory = 'artificial' | 'plant' | 'channeling' | 'beast' | 'dragon';

export type PetQuality = 'pham' | 'linh' | 'huyen' | 'dia' | 'thien';

export type PetSkillGroup = 'aura' | 'parasitic' | 'aid' | 'passive';

export type PetSkillTier = 1 | 2 | 3; // 1 = Sơ, 2 = Trung, 3 = Thượng

export type PetEvolutionForm = 1 | 2 | 3; // 1 = Ấu Thể (+0), 2 = Thành Trưởng (+9), 3 = Hoàn Toàn Thể (+18)

export interface PetSpeciesDef {
  id: string;
  name: string;
  form2Name: string;
  form3Name: string;
  rawName: string;
  category: PetCategory;
  synValue: 30 | 40;
  specialAidSkillId: string | null;
  baseStats: {
    maxHp: number;
    maxChakra: number;
    atkMin: number;
    atkMax: number;
    armor: number;
    dodgePct: number;
    blockPct: number;
    critPct: number;
    speedBonusSec: number; // positive number subtracted from attack interval (e.g. 0.04)
  };
}

export interface PetSkillTierValues {
  tier1: number;
  tier2: number;
  tier3: number;
}

export interface PetSkillDef {
  id: string;
  index: number;
  viName: string;
  rawName: string;
  category: PetCategory | 'all';
  allowedSpecies?: string[]; // If defined, restricted to those pet IDs
  group: PetSkillGroup;
  requiresAuraId?: string | 'ANY_AURA';
  requiresSkillId?: string; // e.g., aid_icy_breath requires aid_attack
  rawPointNote?: string;
  passiveStatKey?: keyof FighterStats | 'speedPct' | 'atkPct' | 'hpPct';
  passiveValue?: number;
  procChance?: number; // For aid / triggered skills (%)
  effectValue: PetSkillTierValues; // Primary effect (%, flat, or aura level 1/2/3)
  tradeoffNote?: string;
  summary: string;
}

export interface PetSkillSlot {
  skillId: string | null;
  tier: PetSkillTier;
}

export interface PetInstance {
  uid: string;
  speciesId: string;
  nickname?: string;
  quality: PetQuality;
  enhanceLevel: number; // 0..18
  baseOpenSlots: 1 | 2 | 3;
  slots: PetSkillSlot[]; // length 6
}

export interface PetSkillOverride {
  procChance?: number;
  effectTier1?: number;
  effectTier2?: number;
  effectTier3?: number;
  passiveValue?: number;
}

export type PetSkillOverrides = Record<string, PetSkillOverride>;

export type PetBalanceScales = Record<PetCategory, number>;

export interface ResolvedPetSlotStatus {
  slotIndex: number;
  isLocked: boolean;
  unlockAtEnhance: number | null;
  skillId: string | null;
  tier: PetSkillTier;
  status: 'empty' | 'locked' | 'active' | 'dormant' | 'suppressed' | 'wrong_category';
  reason?: string;
}

export interface ResolvedPetSkillEntry {
  skillId: string;
  def: PetSkillDef;
  tier: PetSkillTier;
  procChance: number;
  value: number;
  passiveValue: number;
}

export interface ResolvedPetLoadout {
  pet: PetInstance;
  species: PetSpeciesDef;
  form: PetEvolutionForm;
  formName: string;
  openSlots: number;
  totalMult: number;
  flatStatBonuses: Partial<FighterStats>;
  pctStatBonuses: {
    atkPct: number;
    hpPct: number;
    speedPct: number;
  };
  slotStatuses: ResolvedPetSlotStatus[];
  activeAuras: Partial<Record<PetCategory, { skillId: string; tier: PetSkillTier }>>;
  suppressedAuras: { slotIndex: number; skillId: string; tier: PetSkillTier; byTier: PetSkillTier }[];
  activeSkills: ResolvedPetSkillEntry[];
  dormantSkills: { slotIndex: number; skillId: string; reason: string }[];
  categoryScale: number;
}

export interface PetCombatSummary {
  petName: string;
  speciesId: string;
  category: PetCategory;
  totalDamage: number;
  totalHeal: number;
  totalReflect: number;
  totalPrevented: number;
  procsBySkill: Record<string, { procs: number; damage: number; heal: number }>;
}

export type PetFeedPillTier = 'low' | 'mid' | 'high';

export interface PetFeedResult {
  success: boolean;
  action: 'learned' | 'upgraded' | 'replaced' | 'none';
  slotIndex: number;
  skillId: string;
  oldSkillId?: string;
  oldTier?: PetSkillTier;
  newTier: PetSkillTier;
  message: string;
}

export interface PetAutoTuneCategoryRow {
  category: PetCategory;
  label: string;
  synValue: 30 | 40;
  sampleSpeciesName: string;
  baseWinRatePct: number;
  withPetWinRatePct: number;
  deltaWinRatePct: number;
  avgPetDamage: number;
  avgPetHeal: number;
  scaleBefore: number;
  scaleAfter: number;
  status: 'ok' | 'overpowered' | 'underperforming';
}

export interface PetAutoTuneChange {
  id: string;
  round: number;
  targetType: 'categoryScale' | 'skill';
  targetId: string;
  targetLabel: string;
  field: string;
  oldValue: number;
  newValue: number;
  reason: string;
  deltaBefore: number;
  deltaAfter: number;
}

export interface PetAutoTuneRound {
  round: number;
  avgDeltaWinRatePct: number;
  spreadPct: number;
  categoryRows: PetAutoTuneCategoryRow[];
  changesCount: number;
}

export interface PetAutoTuneResult {
  converged: boolean;
  targetDeltaMin: number;
  targetDeltaMax: number;
  maxSpreadPct: number;
  initialAvgDeltaPct: number;
  finalAvgDeltaPct: number;
  initialSpreadPct: number;
  finalSpreadPct: number;
  finalScales: PetBalanceScales;
  finalOverrides: PetSkillOverrides;
  finalRows: PetAutoTuneCategoryRow[];
  rounds: PetAutoTuneRound[];
  changes: PetAutoTuneChange[];
  generatedAt: string;
}
