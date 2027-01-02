import type { ArtifactDefinition } from './story';

export type WeaponCategory = 'sharp' | 'blunt' | 'fist';

export type ArmorSlot = 'helm';

export type AccessorySlot = 'ring' | 'necklace';

export type EquipmentSlot = 'weapon' | 'helm' | 'ring' | 'necklace';

export type EquipmentQuality = 'pham' | 'linh' | 'huyen' | 'dia' | 'thien' | 'than';

export type WeaponAffixKey =
  | 'atkFlat'
  | 'dmgPct'
  | 'critPct'
  | 'critDmgPct'
  | 'armorBreak'
  | 'lifestealPct'
  | 'speedPct'
  | 'hitPct'
  | 'piercePct';

export type ArmorAffixKey =
  | 'maxHp'
  | 'maxChakra'
  | 'spiritPct'
  | 'armor'
  | 'dodgePct'
  | 'blockPct'
  | 'antiCritPct'
  | 'reflectPct'
  | 'regenPerAction'
  | 'manaRegenPerAction';

export type SpecialAccessoryAffixKey =
  | 'aptitude'
  | 'expPct'
  | 'skillCastPct'
  | 'spiritStonePct';

export type EquipmentAffixKey = WeaponAffixKey | ArmorAffixKey | SpecialAccessoryAffixKey;

export interface EquipmentAffixDef {
  key: EquipmentAffixKey;
  group: 'offense' | 'defense' | 'special';
  viLabel: string;
  unit: '' | '%';
  baseMin: number;
  baseMax: number;
  perLv: number;
  cap: number;
  isInteger: boolean;
  /** If true, value is strictly locked to base/cap without scaling by rarity/enhance/fine-tune. */
  lockedFlat?: boolean;
}

export interface EquipmentAffix {
  key: EquipmentAffixKey;
  value: number;
}

export interface EquipmentRarityMeta {
  id: EquipmentQuality;
  label: string;
  shortLabel: string;
  lines: number; // 1..6 for weapon/helm
  accessoryLines: number; // 1..2 for ring/necklace
  qualityMult: number;
  textClass: string;
  borderClass: string;
  bgClass: string;
}

export interface EquipmentBalanceScales {
  weaponAffixScale: number;
  armorAffixScale: number;
}

export interface WeaponDef {
  id: string;
  index: number;
  category: WeaponCategory;
  name: string;
  viName: string;
  level: number;
  atkMin: number;
  atkMax: number;
  description: string;
  viDescription: string;
  iconUrl: string;
  isUnknown?: boolean;
}

export interface ArmorDef {
  id: string;
  index: number;
  slot: ArmorSlot;
  name: string;
  viName: string;
  level: number;
  defense: number;
  description: string;
  viDescription: string;
  isUnknown?: boolean;
}

export interface AccessoryDef {
  id: string;
  index: number;
  slot: AccessorySlot;
  name: string;
  viName: string;
  level: number;
  description: string;
  viDescription: string;
}

export interface EquipmentLoadout {
  weaponId: string | null;
  weaponEnhance: number; // 0..12
  weaponQuality?: EquipmentQuality;
  weaponAffixes?: EquipmentAffix[];
  helmId: string | null;
  helmEnhance: number; // 0..12
  helmQuality?: EquipmentQuality;
  helmAffixes?: EquipmentAffix[];
  ringId?: string | null;
  ringEnhance?: number; // 0..12
  ringQuality?: EquipmentQuality;
  ringAffixes?: EquipmentAffix[];
  necklaceId?: string | null;
  necklaceEnhance?: number; // 0..12
  necklaceQuality?: EquipmentQuality;
  necklaceAffixes?: EquipmentAffix[];
  artifact1Id?: string | null;
  artifact2Id?: string | null;
}

export interface ResolvedEquipmentBonuses {
  weapon: WeaponDef | null;
  helm: ArmorDef | null;
  ring: AccessoryDef | null;
  necklace: AccessoryDef | null;
  artifact1: ArtifactDefinition | null;
  artifact2: ArtifactDefinition | null;
  weaponEnhance: number;
  helmEnhance: number;
  ringEnhance: number;
  necklaceEnhance: number;
  weaponQuality: EquipmentQuality;
  helmQuality: EquipmentQuality;
  ringQuality: EquipmentQuality;
  necklaceQuality: EquipmentQuality;
  weaponAffixes: EquipmentAffix[];
  helmAffixes: EquipmentAffix[];
  ringAffixes: EquipmentAffix[];
  necklaceAffixes: EquipmentAffix[];
  // Offensive totals
  atkMin: number;
  atkMax: number;
  dmgPct: number;
  critPct: number;
  critDmgPct: number;
  armorBreak: number;
  lifestealPct: number;
  speedPct: number;
  hitPct: number;
  piercePct: number;
  // Defensive totals
  maxHp: number;
  maxChakra: number;
  spiritPct: number;
  armor: number;
  dodgePct: number;
  blockPct: number;
  antiCritPct: number;
  reflectPct: number;
  regenPerAction: number;
  manaRegenPerAction: number;
  // Special accessory & artifact totals
  aptitude: number;
  expPct: number;
  skillCastPct: number;
  spiritStonePct: number;
  elemDmgPct: number;
  shieldPct: number;
  hasRevive: boolean;
}

export interface EquipmentAutoTuneRow {
  quality: EquipmentQuality;
  label: string;
  lines: number;
  baseWinRatePct: number;
  weaponWinRatePct: number;
  weaponDeltaPct: number;
  armorWinRatePct: number;
  armorDeltaPct: number;
  bothWinRatePct: number;
  bothDeltaPct: number;
}

export interface EquipmentAutoTuneResult {
  converged: boolean;
  roundsRun: number;
  finalScales: EquipmentBalanceScales;
  initialScales: EquipmentBalanceScales;
  finalSpreadPct: number;
  avgWeaponDeltaPct: number;
  avgArmorDeltaPct: number;
  rows: EquipmentAutoTuneRow[];
}
