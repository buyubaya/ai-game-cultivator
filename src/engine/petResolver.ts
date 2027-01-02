import {
  DEFAULT_PET_BALANCE_SCALES,
  PET_CATEGORY_META,
  PET_FORM_LABELS,
  PET_FORM_MULT,
  PET_QUALITY_META,
  PET_SKILL_MAP,
  PET_SKILLS,
  PET_SPECIES,
  PET_SPECIES_MAP,
} from '../data/pets';
import {
  PetAutoTuneCategoryRow,
  PetAutoTuneChange,
  PetBalanceScales,
  PetCategory,
  PetEvolutionForm,
  PetFeedPillTier,
  PetFeedResult,
  PetInstance,
  PetSkillDef,
  PetSkillOverrides,
  PetSkillTier,
  ResolvedPetLoadout,
  ResolvedPetSkillEntry,
  ResolvedPetSlotStatus,
} from '../types/pet';
import { FighterStats } from './../types/game';

export function getEvolutionForm(enhanceLevel: number): PetEvolutionForm {
  if (enhanceLevel >= 18) return 3;
  if (enhanceLevel >= 9) return 2;
  return 1;
}

export function getFormName(speciesId: string, form: PetEvolutionForm): string {
  const sp = PET_SPECIES_MAP[speciesId];
  if (!sp) return speciesId;
  if (form === 3) return sp.form3Name;
  if (form === 2) return sp.form2Name;
  return sp.name;
}

export function getOpenSlotCount(pet: PetInstance): number {
  return Math.min(6, Math.max(1, pet.baseOpenSlots + Math.floor(Math.max(0, pet.enhanceLevel) / 3)));
}

export function getSlotUnlockEnhance(baseOpenSlots: number, slotIndex: number): number | null {
  if (slotIndex < baseOpenSlots) return 0;
  const needed = (slotIndex - baseOpenSlots + 1) * 3;
  return needed <= 18 ? needed : null;
}

export function isSkillLegalForPet(skill: PetSkillDef, speciesId: string): { legal: boolean; reason?: string } {
  const sp = PET_SPECIES_MAP[speciesId];
  if (!sp) return { legal: false, reason: 'Không tìm thấy loài Linh Thú' };
  if (skill.allowedSpecies && skill.allowedSpecies.length > 0) {
    if (!skill.allowedSpecies.includes(sp.id)) {
      return { legal: false, reason: 'Chỉ dành cho loài đặc thù khác' };
    }
    return { legal: true };
  }
  if (skill.category !== 'all' && skill.category !== sp.category) {
    return { legal: false, reason: `Chỉ dành cho tộc ${PET_CATEGORY_META[skill.category].label}` };
  }
  return { legal: true };
}

export function getLegalSkillPoolForPet(speciesId: string): PetSkillDef[] {
  return PET_SKILLS.filter((s) => isSkillLegalForPet(s, speciesId).legal);
}

export function getSkillTierValue(def: PetSkillDef, tier: PetSkillTier, overrides: PetSkillOverrides): number {
  const ov = overrides[def.id];
  if (tier === 1) return ov?.effectTier1 ?? def.effectValue.tier1;
  if (tier === 2) return ov?.effectTier2 ?? def.effectValue.tier2;
  return ov?.effectTier3 ?? def.effectValue.tier3;
}

export function getSkillProcChance(def: PetSkillDef, overrides: PetSkillOverrides): number {
  return overrides[def.id]?.procChance ?? def.procChance ?? 0;
}

export function resolvePetLoadout(
  pet: PetInstance,
  overrides: PetSkillOverrides = {},
  balanceScales: PetBalanceScales = DEFAULT_PET_BALANCE_SCALES
): ResolvedPetLoadout {
  const species = PET_SPECIES_MAP[pet.speciesId] || PET_SPECIES[0];
  const form = getEvolutionForm(pet.enhanceLevel);
  const formName = getFormName(species.id, form);
  const openSlots = getOpenSlotCount(pet);
  const qualityMult = PET_QUALITY_META[pet.quality].mult;
  const formMult = PET_FORM_MULT[form];
  const synMult = species.synValue === 40 ? 1.06 : 1.0;
  const enhanceMult = 1 + Math.max(0, Math.min(18, pet.enhanceLevel)) * 0.02;
  const categoryScale = balanceScales[species.category] ?? 1.0;
  const totalMult = formMult * enhanceMult * qualityMult * synMult * categoryScale;

  // Base species stats scaled (calibrated for Nhân Gian Ký 270 HP / 52-65 ATK curve)
  const statBaseFactor = 0.36;
  const pctBaseFactor = 0.48;
  const flatStatBonuses: Partial<FighterStats> = {
    maxHp: Math.round(species.baseStats.maxHp * statBaseFactor * totalMult),
    maxChakra: Math.round(species.baseStats.maxChakra * statBaseFactor * totalMult),
    atkMin: Math.round(species.baseStats.atkMin * statBaseFactor * totalMult),
    atkMax: Math.round(species.baseStats.atkMax * statBaseFactor * totalMult),
    armor: Math.round(species.baseStats.armor * statBaseFactor * totalMult),
    dodgePct: Number((species.baseStats.dodgePct * pctBaseFactor * categoryScale * (form === 3 ? 1.25 : form === 2 ? 1.1 : 1)).toFixed(1)),
    blockPct: Number((species.baseStats.blockPct * pctBaseFactor * categoryScale * (form === 3 ? 1.25 : form === 2 ? 1.1 : 1)).toFixed(1)),
    critPct: Number((species.baseStats.critPct * pctBaseFactor * categoryScale * (form === 3 ? 1.25 : form === 2 ? 1.1 : 1)).toFixed(1)),
    speedSec: -Number((species.baseStats.speedBonusSec * 0.6 * (form === 3 ? 1.3 : form === 2 ? 1.15 : 1)).toFixed(3)),
    hitPct: 0,
    armorBreak: 0,
    piercePct: 0,
  };

  const pctStatBonuses = { atkPct: 0, hpPct: 0, speedPct: 0 };

  // Pass 1: Determine highest aura per category across OPEN slots
  const activeAuras: Partial<Record<PetCategory, { skillId: string; tier: PetSkillTier }>> = {};
  const openSkillIds = new Set<string>();
  const auraSlotIndices: { slotIndex: number; skillId: string; category: PetCategory; tier: PetSkillTier }[] = [];

  for (let i = 0; i < 6; i++) {
    if (i >= openSlots) continue;
    const slot = pet.slots[i];
    if (!slot?.skillId) continue;
    const def = PET_SKILL_MAP[slot.skillId];
    if (!def) continue;
    openSkillIds.add(def.id);
    if (def.group === 'aura' && def.category !== 'all') {
      auraSlotIndices.push({ slotIndex: i, skillId: def.id, category: def.category, tier: slot.tier });
      const prev = activeAuras[def.category];
      if (!prev || slot.tier > prev.tier) {
        activeAuras[def.category] = { skillId: def.id, tier: slot.tier };
      }
    }
  }

  const hasAnyAura = Object.keys(activeAuras).length > 0;
  const suppressedAuras: ResolvedPetLoadout['suppressedAuras'] = [];
  const slotStatuses: ResolvedPetSlotStatus[] = [];
  const activeSkills: ResolvedPetSkillEntry[] = [];
  const dormantSkills: ResolvedPetLoadout['dormantSkills'] = [];

  // Pass 2: Evaluate each slot
  for (let i = 0; i < 6; i++) {
    const slot = pet.slots[i] || { skillId: null, tier: 1 as const };
    const isLocked = i >= openSlots;
    const unlockAtEnhance = isLocked ? getSlotUnlockEnhance(pet.baseOpenSlots, i) : 0;

    if (isLocked) {
      slotStatuses.push({
        slotIndex: i,
        isLocked: true,
        unlockAtEnhance,
        skillId: slot.skillId,
        tier: slot.tier,
        status: 'locked',
        reason: unlockAtEnhance !== null ? `Mở ở cường hóa +${unlockAtEnhance}` : 'Khóa',
      });
      continue;
    }

    if (!slot.skillId) {
      slotStatuses.push({ slotIndex: i, isLocked: false, unlockAtEnhance: 0, skillId: null, tier: 1, status: 'empty' });
      continue;
    }

    const def = PET_SKILL_MAP[slot.skillId];
    if (!def) {
      slotStatuses.push({ slotIndex: i, isLocked: false, unlockAtEnhance: 0, skillId: slot.skillId, tier: slot.tier, status: 'dormant', reason: 'Kỹ năng không tồn tại' });
      continue;
    }

    const legality = isSkillLegalForPet(def, species.id);
    if (!legality.legal) {
      slotStatuses.push({
        slotIndex: i,
        isLocked: false,
        unlockAtEnhance: 0,
        skillId: def.id,
        tier: slot.tier,
        status: 'wrong_category',
        reason: legality.reason,
      });
      dormantSkills.push({ slotIndex: i, skillId: def.id, reason: legality.reason || 'Khác tộc hệ' });
      continue;
    }

    // Aura override check (only highest tier active)
    if (def.group === 'aura' && def.category !== 'all') {
      const winner = activeAuras[def.category];
      if (winner && (slot.tier < winner.tier || auraSlotIndices.find((a) => a.category === def.category && a.tier === winner.tier)?.slotIndex !== i)) {
        suppressedAuras.push({ slotIndex: i, skillId: def.id, tier: slot.tier, byTier: winner.tier });
        slotStatuses.push({
          slotIndex: i,
          isLocked: false,
          unlockAtEnhance: 0,
          skillId: def.id,
          tier: slot.tier,
          status: 'suppressed',
          reason: `Bị ghi đè bởi Hào Quang bậc ${winner.tier === 3 ? 'Thượng' : winner.tier === 2 ? 'Trung' : 'Sơ'}`,
        });
        continue;
      }
    }

    // Parasitic aura requirement check
    if (def.group === 'parasitic' && def.requiresAuraId) {
      if (def.requiresAuraId === 'ANY_AURA' && !hasAnyAura) {
        const reason = 'Thiếu Hào Quang bất kỳ';
        slotStatuses.push({ slotIndex: i, isLocked: false, unlockAtEnhance: 0, skillId: def.id, tier: slot.tier, status: 'dormant', reason });
        dormantSkills.push({ slotIndex: i, skillId: def.id, reason });
        continue;
      }
      if (def.requiresAuraId !== 'ANY_AURA' && !openSkillIds.has(def.requiresAuraId)) {
        const auraName = PET_SKILL_MAP[def.requiresAuraId]?.viName || def.requiresAuraId;
        const reason = `Thiếu ${auraName}`;
        slotStatuses.push({ slotIndex: i, isLocked: false, unlockAtEnhance: 0, skillId: def.id, tier: slot.tier, status: 'dormant', reason });
        dormantSkills.push({ slotIndex: i, skillId: def.id, reason });
        continue;
      }
    }

    // Cross-skill requirement check (e.g. aid_icy_breath requires aid_attack)
    if (def.requiresSkillId && !openSkillIds.has(def.requiresSkillId)) {
      const reqName = PET_SKILL_MAP[def.requiresSkillId]?.viName || def.requiresSkillId;
      const reason = `Cần trang bị ${reqName} trước`;
      slotStatuses.push({ slotIndex: i, isLocked: false, unlockAtEnhance: 0, skillId: def.id, tier: slot.tier, status: 'dormant', reason });
      dormantSkills.push({ slotIndex: i, skillId: def.id, reason });
      continue;
    }

    // Active!
    const rawVal = getSkillTierValue(def, slot.tier, overrides);
    const val = Number((rawVal * (def.group === 'aura' ? 1 : categoryScale)).toFixed(2));
    const procChance = getSkillProcChance(def, overrides);
    const passiveValue = def.group === 'passive' ? val : 0;

    slotStatuses.push({
      slotIndex: i,
      isLocked: false,
      unlockAtEnhance: 0,
      skillId: def.id,
      tier: slot.tier,
      status: 'active',
    });

    activeSkills.push({
      skillId: def.id,
      def,
      tier: slot.tier,
      procChance,
      value: val,
      passiveValue,
    });

    // Apply passive stat bonuses
    if (def.group === 'passive' && def.passiveStatKey) {
      if (def.passiveStatKey === 'atkPct') pctStatBonuses.atkPct += passiveValue;
      else if (def.passiveStatKey === 'hpPct') pctStatBonuses.hpPct += passiveValue;
      else if (def.passiveStatKey === 'speedPct') pctStatBonuses.speedPct += passiveValue;
      else {
        const key = def.passiveStatKey;
        flatStatBonuses[key] = Number(((flatStatBonuses[key] || 0) + passiveValue).toFixed(2));
      }
    }
  }

  return {
    pet,
    species,
    form,
    formName,
    openSlots,
    totalMult: Number(totalMult.toFixed(3)),
    flatStatBonuses,
    pctStatBonuses,
    slotStatuses,
    activeAuras,
    suppressedAuras,
    activeSkills,
    dormantSkills,
    categoryScale,
  };
}

export function applyPetStatsToOwner(ownerStats: FighterStats, loadout: ResolvedPetLoadout | null | undefined): FighterStats {
  if (!loadout) return ownerStats;
  const f = loadout.flatStatBonuses;
  const p = loadout.pctStatBonuses;

  const baseAtkMin = ownerStats.atkMin + (f.atkMin || 0);
  const baseAtkMax = ownerStats.atkMax + (f.atkMax || 0);
  const baseHp = ownerStats.maxHp + (f.maxHp || 0);
  const speedAfterFlat = ownerStats.speedSec + (f.speedSec || 0);

  return {
    ...ownerStats,
    atkMin: Math.round(baseAtkMin * (1 + p.atkPct / 100)),
    atkMax: Math.round(baseAtkMax * (1 + p.atkPct / 100)),
    maxHp: Math.round(baseHp * (1 + p.hpPct / 100)),
    maxChakra: Math.round(ownerStats.maxChakra + (f.maxChakra || 0)),
    armor: Math.round(ownerStats.armor + (f.armor || 0)),
    armorBreak: Math.round(ownerStats.armorBreak + (f.armorBreak || 0)),
    dodgePct: Number((ownerStats.dodgePct + (f.dodgePct || 0)).toFixed(1)),
    blockPct: Number((ownerStats.blockPct + (f.blockPct || 0)).toFixed(1)),
    hitPct: Number((ownerStats.hitPct + (f.hitPct || 0)).toFixed(1)),
    piercePct: Number((ownerStats.piercePct + (f.piercePct || 0)).toFixed(1)),
    critPct: Number((ownerStats.critPct + (f.critPct || 0)).toFixed(1)),
    speedSec: Math.max(1.15, Number((speedAfterFlat * (1 - Math.min(35, p.speedPct) / 100)).toFixed(2))),
  };
}

function rollTierByPill(pill: PetFeedPillTier): PetSkillTier {
  const r = Math.random() * 100;
  if (pill === 'high') return r < 15 ? 1 : r < 65 ? 2 : 3;
  if (pill === 'mid') return r < 50 ? 1 : r < 92 ? 2 : 3;
  return r < 85 ? 1 : 2;
}

export function feedPetForRandomSkill(pet: PetInstance, pill: PetFeedPillTier): { updatedPet: PetInstance; result: PetFeedResult } {
  const openSlots = getOpenSlotCount(pet);
  const pool = getLegalSkillPoolForPet(pet.speciesId);
  if (pool.length === 0) {
    return {
      updatedPet: pet,
      result: { success: false, action: 'none', slotIndex: -1, skillId: '', newTier: 1, message: 'Không có kỹ năng hợp lệ.' },
    };
  }

  const nextSlots = pet.slots.map((s) => ({ ...s }));
  const emptyIndices: number[] = [];
  for (let i = 0; i < openSlots; i++) {
    if (!nextSlots[i].skillId) emptyIndices.push(i);
  }

  const rolledSkill = pool[Math.floor(Math.random() * pool.length)];
  const rolledTier = rollTierByPill(pill);

  // If already equipped in an open slot and can upgrade
  const existingIdx = nextSlots.findIndex((s, i) => i < openSlots && s.skillId === rolledSkill.id);
  if (existingIdx >= 0 && nextSlots[existingIdx].tier < 3) {
    const oldTier = nextSlots[existingIdx].tier;
    const newTier = Math.min(3, Math.max(oldTier + 1, rolledTier)) as PetSkillTier;
    nextSlots[existingIdx] = { skillId: rolledSkill.id, tier: newTier };
    return {
      updatedPet: { ...pet, slots: nextSlots },
      result: {
        success: true,
        action: 'upgraded',
        slotIndex: existingIdx,
        skillId: rolledSkill.id,
        oldTier,
        newTier,
        message: `Nâng bậc ${rolledSkill.viName} từ bậc ${oldTier} lên bậc ${newTier} (ô ${existingIdx + 1}).`,
      },
    };
  }

  if (emptyIndices.length > 0) {
    const targetIdx = emptyIndices[0];
    nextSlots[targetIdx] = { skillId: rolledSkill.id, tier: rolledTier };
    return {
      updatedPet: { ...pet, slots: nextSlots },
      result: {
        success: true,
        action: 'learned',
        slotIndex: targetIdx,
        skillId: rolledSkill.id,
        newTier: rolledTier,
        message: `Lĩnh ngộ ${rolledSkill.viName} (bậc ${rolledTier}) vào ô ${targetIdx + 1}.`,
      },
    };
  }

  // All open slots filled: replace a random open slot
  const replaceIdx = Math.floor(Math.random() * openSlots);
  const old = nextSlots[replaceIdx];
  nextSlots[replaceIdx] = { skillId: rolledSkill.id, tier: rolledTier };
  const oldName = old.skillId ? PET_SKILL_MAP[old.skillId]?.viName || old.skillId : 'Trống';
  return {
    updatedPet: { ...pet, slots: nextSlots },
    result: {
      success: true,
      action: 'replaced',
      slotIndex: replaceIdx,
      skillId: rolledSkill.id,
      oldSkillId: old.skillId || undefined,
      oldTier: old.tier,
      newTier: rolledTier,
      message: `Ghi đè ô ${replaceIdx + 1}: ${oldName} → ${rolledSkill.viName} (bậc ${rolledTier}).`,
    },
  };
}

export function generatePetsMarkdown(
  overrides: PetSkillOverrides,
  balanceScales: PetBalanceScales,
  categoryRows?: PetAutoTuneCategoryRow[],
  changes?: PetAutoTuneChange[]
): string {
  const auraRows = PET_SKILLS.filter((s) => s.group === 'aura' || s.group === 'parasitic').map((s) => {
    const t1 = getSkillTierValue(s, 1, overrides);
    const t2 = getSkillTierValue(s, 2, overrides);
    const t3 = getSkillTierValue(s, 3, overrides);
    const suffix = s.group === 'aura' ? '' : '%';
    const req = s.requiresAuraId ? `\`${s.requiresAuraId}\`` : '—';
    const note = s.tradeoffNote ? `${s.tradeoffNote}` : s.summary;
    return `| ${s.index} | \`${s.id}\` | ${s.viName} | ${s.rawName} | \`${s.category}\` | ${s.group === 'aura' ? 'Aura' : 'Parasitic'} | ${req} | ${t1}${suffix} | ${t2}${suffix} | ${t3}${suffix} | ${note} |`;
  });

  const aidRows = PET_SKILLS.filter((s) => s.group === 'aid').map((s) => {
    const scope = s.allowedSpecies?.length ? s.allowedSpecies.map((x) => `\`${x}\``).join(', ') : '`all`';
    const req = s.requiresSkillId ? `Cần \`${s.requiresSkillId}\`` : s.allowedSpecies?.length ? 'Đúng loài' : '—';
    const pc = getSkillProcChance(s, overrides);
    const val = getSkillTierValue(s, 1, overrides);
    return `| ${s.index} | \`${s.id}\` | ${s.viName} | ${s.rawName} | ${scope} | ${req} | ${pc}% | ${val}% | ${s.summary} |`;
  });

  const passiveRows = PET_SKILLS.filter((s) => s.group === 'passive').map((s) => {
    const val = getSkillTierValue(s, 1, overrides);
    const isPct = s.passiveStatKey?.endsWith('Pct');
    return `| ${s.index} | \`${s.id}\` | ${s.viName} | ${s.rawName} | \`${s.category}\` | ${s.rawPointNote || '—'} | \`${s.passiveStatKey || ''}\` | +${val}${isPct ? '%' : ''} |`;
  });

  const scaleLines = (Object.keys(balanceScales) as PetCategory[]).map(
    (c) => `| \`${c}\` (${PET_CATEGORY_META[c].label}) | \`×${balanceScales[c].toFixed(2)}\` |`
  );

  const histTable = categoryRows?.length
    ? [
        '| Tộc | Syn | Mẫu | Không Pet | Có Pet | Delta | Scale Cũ → Mới | Đánh giá |',
        '| :--- | :---: | :--- | :---: | :---: | :---: | :---: | :--- |',
        ...categoryRows.map(
          (r) =>
            `| ${r.label} | ${r.synValue} | ${r.sampleSpeciesName} | ${r.baseWinRatePct}% | ${r.withPetWinRatePct}% | +${r.deltaWinRatePct}% | ×${r.scaleBefore.toFixed(2)} → ×${r.scaleAfter.toFixed(2)} | ${r.status} |`
        ),
      ].join('\n')
    : '*(Chưa có dữ liệu Auto-Tune)*';

  const changeCount = changes?.length || 0;

  return `# Bản Đồng Bộ Cân Bằng Sau Auto-Tune — PETS.md

> Cập nhật lúc: ${new Date().toISOString()} · Tổng số tinh chỉnh: **${changeCount}**
> *(Chỉ chứa dữ liệu lõi & cân bằng — không chứa thông tin UI.)*

## Hệ Số Cân Bằng 5 Tộc (` + '`balanceScales`' + `)

| Tộc | Hệ số cân bằng |
| :--- | :---: |
${scaleLines.join('\n')}

## Bảng Tổng Hợp Kết Quả Auto-Tune

${histTable}

## 5.1. Nhóm A — 24 Kỹ Năng Hào Quang & Ký Sinh

<!-- AUTOTUNE_AURA_TABLE_START -->
| # | Mã (\`id\`) | Tên Tiên Hiệp | Gốc Pockie Ninja | Hệ | Loại | Điều kiện | Sơ | Trung | Thượng | Đánh đổi / Ghi chú |
| :---: | :--- | :--- | :--- | :--- | :--- | :--- | :---: | :---: | :---: | :--- |
${auraRows.join('\n')}
<!-- AUTOTUNE_AURA_TABLE_END -->

## 5.2. Nhóm B — 17 Kỹ Năng Trợ Chiến (\`Aid\`)

<!-- AUTOTUNE_AID_TABLE_START -->
| # | Mã (\`id\`) | Tên Tiên Hiệp | Gốc Pockie Ninja | Phạm vi | Điều kiện | Tỉ lệ (%) | Hệ số (%) | Ghi chú hiệu ứng |
| :---: | :--- | :--- | :--- | :--- | :--- | :---: | :---: | :--- |
${aidRows.join('\n')}
<!-- AUTOTUNE_AID_TABLE_END -->

## 5.3. Nhóm C — 29 Kỹ Năng Bị Động (\`Passive\`)

<!-- AUTOTUNE_PASSIVE_TABLE_START -->
| # | Mã (\`id\`) | Tên Tiên Hiệp | Gốc Pockie Ninja | Phạm vi | Gốc (Pockie) | Chỉ số cộng | Giá trị quy đổi |
| :---: | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
${passiveRows.join('\n')}
<!-- AUTOTUNE_PASSIVE_TABLE_END -->
`;
}
