export interface InnateTalentModifiers {
  dmgPct?: number;
  maxHpPct?: number;
  armorPct?: number;
  armorFlat?: number;
  regenPerActionFlat?: number;
  critPct?: number;
  critDmgMultDelta?: number;
  skillProcBonusPct?: number;
  skillDmgMultPct?: number;
  expPct?: number;
  spiritStonePct?: number;
  lifespanBonus?: number;
  spiritBonusFlat?: number;
}

export interface InnateTalentDef {
  id: string;
  name: string;
  shortTag: string;
  summary: string;
  modifiers: InnateTalentModifiers;
}

/**
 * Flat pool of starting innate talents (no rarity/quality tiers).
 * Selected once at character creation and locked for the entire run.
 */
export const INNATE_TALENTS: InnateTalentDef[] = [
  {
    id: 'inn_battle_fury',
    name: 'Cuồng Chiến Ý',
    shortTag: '+6% Công',
    summary: 'Sát lực bẩm sinh: tăng 6% công kích đầu ra.',
    modifiers: { dmgPct: 6 },
  },
  {
    id: 'inn_enlightened',
    name: 'Ngộ Tính Thông Thiên',
    shortTag: '+10% Tu vi',
    summary: 'Ngộ đạo nhanh nhạy: tăng 10% EXP dương nhận được.',
    modifiers: { expPct: 10 },
  },
  {
    id: 'inn_fortune',
    name: 'Thiên Mệnh Tụ Tài',
    shortTag: '+14% Linh thạch',
    summary: 'Vận khí thương đạo: tăng 14% linh thạch dương nhận được.',
    modifiers: { spiritStonePct: 14 },
  },
  {
    id: 'inn_vital_spring',
    name: 'Sinh Cơ Trường Tồn',
    shortTag: '+10% HP · +4 Hồi',
    summary: 'Sinh lực dồi dào: tăng 10% HP tối đa và hồi +4 HP mỗi lượt.',
    modifiers: { maxHpPct: 10, regenPerActionFlat: 4 },
  },
  {
    id: 'inn_iron_body',
    name: 'Kim Cang Bất Hoại',
    shortTag: '+10% & +10 Giáp',
    summary: 'Thân thể cứng cỏi: tăng 10% giáp và cộng thêm 10 giáp phẳng.',
    modifiers: { armorPct: 10, armorFlat: 10 },
  },
  {
    id: 'inn_keen_edge',
    name: 'Sắc Bén Đao Ý',
    shortTag: '+5% Chí mạng',
    summary: 'Nhạy bén sơ hở: tăng 5% tỷ lệ chí mạng và +0.15× sát thương chí mạng.',
    modifiers: { critPct: 5, critDmgMultDelta: 0.15 },
  },
  {
    id: 'inn_longevity',
    name: 'Thọ Dữ Thiên Tề',
    shortTag: '+60 Thọ · +4 Thần thức',
    summary: 'Khí tức miên trường: +60 năm thọ nguyên tối đa và +4 Thần thức.',
    modifiers: { lifespanBonus: 60, spiritBonusFlat: 4 },
  },
  {
    id: 'inn_rapid_cast',
    name: 'Liên Hoàn Tâm Pháp',
    shortTag: '+2.5% Chiêu · -10% ST chiêu',
    summary: 'Tăng 2.5% tỷ lệ xuất chiêu của kỹ năng, nhưng giảm 10% sát thương riêng của kỹ năng đó (không giảm đánh thường).',
    modifiers: { skillProcBonusPct: 2.5, skillDmgMultPct: -10 },
  },
];

export const DEFAULT_INNATE_TALENT_ID = INNATE_TALENTS[0].id;

export const INNATE_TALENT_MAP: Record<string, InnateTalentDef> = Object.fromEntries(
  INNATE_TALENTS.map((t) => [t.id, t])
);

export function getInnateTalentById(id?: string | null): InnateTalentDef | null {
  if (!id) return null;
  return INNATE_TALENT_MAP[id] || null;
}
