import React, { useMemo, useState } from 'react';
import { Lock, RotateCcw, ArrowLeftRight, Search, Swords, Shield, Sparkles } from 'lucide-react';
import {
  CATEGORY_META,
  CATEGORY_ORDER,
  PARAM_LABELS,
  PASSIVE_MAP,
  PASSIVES,
  resolveSkillParams,
  SKILL_MAP,
  SKILLS,
} from '../data/skills';
import { SkillIcon } from '../data/skillIcons';
import {
  BuildConfig,
  FormulaRules,
  SkillOverrides,
  TunableSkillParams,
} from '../types/game';
import {
  PET_CATEGORY_META,
  PET_FORM_LABELS,
  PET_SKILL_MAP,
  PET_SPECIES_MAP,
  PET_TIER_LABELS,
} from '../data/pets';
import { getEvolutionForm, getFormName, resolvePetLoadout } from '../engine/petResolver';
import { PetBalanceScales, PetInstance, PetSkillOverrides } from '../types/pet';
import { PetIcon } from '../data/petIcons';
import { PetSkillIcon } from '../data/petSkillIcons';

interface SkillWorkbenchProps {
  targetSide: 'player' | 'enemy';
  onChangeTargetSide: (side: 'player' | 'enemy') => void;
  playerBuild: BuildConfig;
  bossBuild: BuildConfig;
  onUpdateSlots: (side: 'player' | 'enemy', slots: (string | null)[]) => void;
  onUpdatePassive: (side: 'player' | 'enemy', passiveId: string | null) => void;
  baseMode: 'raw' | 'balanced';
  overrides: SkillOverrides;
  onChangeParam: (skillId: string, field: keyof TunableSkillParams, value: number) => void;
  onResetSkill: (skillId: string) => void;
  rules: FormulaRules;
  petRoster?: PetInstance[];
  activePetId?: string | null;
  onSetActivePetId?: (speciesId: string | null) => void;
  onUpdatePet?: (pet: PetInstance) => void;
  petOverrides?: PetSkillOverrides;
  petBalanceScales?: PetBalanceScales;
  onOpenPetWorkbench?: (speciesId: string) => void;
}

const KEY_TUNABLE_FIELDS: (keyof TunableSkillParams)[] = [
  'procChance',
  'dmgPct',
  'hpPctDmg',
  'healPct',
  'durationSec',
  'cooldownSec',
  'effectValue',
  'maxUses',
  'chakraCostPct',
  'maxStacks',
];

export const SkillWorkbench: React.FC<SkillWorkbenchProps> = ({
  targetSide,
  onChangeTargetSide,
  playerBuild,
  bossBuild,
  onUpdateSlots,
  onUpdatePassive,
  baseMode,
  overrides,
  onChangeParam,
  onResetSkill,
  rules,
  petRoster = [],
  activePetId = null,
  onSetActivePetId,
  onUpdatePet,
  petOverrides = {},
  petBalanceScales,
  onOpenPetWorkbench,
}) => {
  const [boardMode, setBoardMode] = useState<'skills' | 'passives' | 'pets'>('skills');
  const [selectedSkillId, setSelectedSkillId] = useState<string>('great_strength');
  const [selectedPassiveId, setSelectedPassiveId] = useState<string>('p_fire');
  const [inspectedPetId, setInspectedPetId] = useState<string>(activePetId || petRoster[0]?.speciesId || 'pet_riceball');
  const [activeSlotIdx, setActiveSlotIdx] = useState<number | null>(null);
  const [pendingReplaceSkillId, setPendingReplaceSkillId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);

  const inspectedPet = useMemo(
    () => petRoster.find((p) => p.speciesId === inspectedPetId) || petRoster[0] || null,
    [petRoster, inspectedPetId]
  );
  const inspectedPetLoadout = useMemo(
    () => (inspectedPet ? resolvePetLoadout(inspectedPet, petOverrides, petBalanceScales) : null),
    [inspectedPet, petOverrides, petBalanceScales]
  );

  const currentBuild = targetSide === 'player' ? playerBuild : bossBuild;
  const slots = currentBuild.slots;

  const groupedSkills = useMemo(() => {
    return CATEGORY_ORDER.map((cat) => ({
      cat,
      meta: CATEGORY_META[cat],
      items: SKILLS.filter((s) => s.category === cat),
    }));
  }, []);

  const filteredGroupedSkills = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return CATEGORY_ORDER.map((cat) => {
      const items = SKILLS.filter((s) => {
        if (s.category !== cat) return false;
        if (!q) return true;
        return (
          s.viName.toLowerCase().includes(q) ||
          s.name.toLowerCase().includes(q) ||
          s.effectSummary.toLowerCase().includes(q)
        );
      });
      return {
        cat,
        meta: CATEGORY_META[cat],
        items,
      };
    }).filter((g) => g.items.length > 0);
  }, [searchQuery]);

  const selectedSkill = SKILL_MAP[selectedSkillId] || SKILLS[0];
  const selectedParams = resolveSkillParams(selectedSkill, baseMode, overrides);
  const baseParams = baseMode === 'raw' ? selectedSkill.raw : selectedSkill.balanced;
  const isSkillModified = Boolean(
    overrides[selectedSkill.id] &&
      Object.entries(overrides[selectedSkill.id]).some(
        ([k, v]) => v !== baseParams[k as keyof TunableSkillParams]
      )
  );
  const isSkillLocked = Boolean(selectedSkill.lockedByDefault && !rules.allowLockedSkills);
  const selectedPassive = PASSIVE_MAP[selectedPassiveId] || PASSIVES[0];

  const handleEquipSkill = (skillId: string) => {
    const def = SKILL_MAP[skillId];
    if (!def) return;
    setSelectedSkillId(skillId);
    setBoardMode('skills');

    if (def.lockedByDefault && !rules.allowLockedSkills) {
      return;
    }

    const next = [...slots];
    const existingIdx = next.indexOf(skillId);

    // If user clicked a specific slot first, place/swap into that slot
    if (activeSlotIdx !== null) {
      if (existingIdx !== -1 && existingIdx !== activeSlotIdx) {
        const temp = next[activeSlotIdx];
        next[activeSlotIdx] = skillId;
        next[existingIdx] = temp;
      } else {
        next[activeSlotIdx] = skillId;
      }
      onUpdateSlots(targetSide, next);
      setActiveSlotIdx(null);
      setPendingReplaceSkillId(null);
      return;
    }

    // Clicking an already-equipped skill does nothing disruptive (already selected for inspection)
    if (existingIdx !== -1) {
      return;
    }

    // Auto-fill first empty slot
    const emptyIdx = next.indexOf(null);
    if (emptyIdx !== -1) {
      next[emptyIdx] = skillId;
      onUpdateSlots(targetSide, next);
      setPendingReplaceSkillId(null);
      return;
    }

    // All 6 slots full -> prompt user which slot to replace
    setPendingReplaceSkillId(skillId);
  };

  const handleConfirmReplace = (slotIdx: number) => {
    if (!pendingReplaceSkillId) return;
    const next = [...slots];
    next[slotIdx] = pendingReplaceSkillId;
    onUpdateSlots(targetSide, next);
    setPendingReplaceSkillId(null);
    setActiveSlotIdx(null);
  };

  const handleRemoveSlot = (slotIdx: number, e: React.MouseEvent) => {
    e.stopPropagation();
    const next = [...slots];
    next[slotIdx] = null;
    onUpdateSlots(targetSide, next);
    if (activeSlotIdx === slotIdx) setActiveSlotIdx(null);
  };

  // Which parameters are meaningful to show prominently for this skill
  const visibleFields = useMemo(() => {
    const base = KEY_TUNABLE_FIELDS.filter((f) => {
      if (f === 'procChance' || f === 'cooldownSec' || f === 'chakraCostPct') return true;
      return selectedParams[f] > 0 || baseParams[f] > 0 || selectedSkill.raw[f] > 0;
    });
    return base.slice(0, 8);
  }, [selectedParams, baseParams, selectedSkill]);

  return (
    <section className="flex flex-col bg-[#FAF6EC] border border-[#CFC3AA] rounded-[4px] shadow-[0_2px_8px_rgba(36,31,24,0.04)] overflow-hidden lg:sticky lg:top-[68px] lg:max-h-[calc(100vh-84px)]">
      {/* Header Toolbar */}
      <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-[#CFC3AA] bg-[#EFE9DA] shrink-0">
        <div className="flex items-center gap-1 bg-[#FAF6EC] p-0.5 rounded-[3px] border border-[#CFC3AA]">
          <button
            type="button"
            onClick={() => setBoardMode('skills')}
            className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-[2px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              boardMode === 'skills'
                ? 'bg-[#241F18] text-[#FAF6EC]'
                : 'text-[#5B5244] hover:text-[#241F18]'
            }`}
          >
            <Swords className="w-3.5 h-3.5" />
            43 Kỹ năng
          </button>
          <button
            type="button"
            onClick={() => setBoardMode('passives')}
            className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-[2px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              boardMode === 'passives'
                ? 'bg-[#241F18] text-[#FAF6EC]'
                : 'text-[#5B5244] hover:text-[#241F18]'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            10 Tinh thông
          </button>
          {petRoster.length > 0 && (
            <button
              type="button"
              onClick={() => setBoardMode('pets')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-[2px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                boardMode === 'pets'
                  ? 'bg-gold/15 text-gold font-semibold'
                  : activePetId
                    ? 'text-gold hover:text-[#241F18]'
                    : 'text-[#5B5244] hover:text-[#241F18]'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              {petRoster.length} Linh thú
            </button>
          )}
        </div>

        <div className="flex items-center gap-1 bg-[#FAF6EC] p-0.5 rounded-[3px] border border-[#CFC3AA]">
          <button
            type="button"
            onClick={() => {
              onChangeTargetSide('player');
              setActiveSlotIdx(null);
              setPendingReplaceSkillId(null);
            }}
            className={`px-2.5 py-1 text-xs font-medium rounded-[2px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              targetSide === 'player'
                ? 'bg-[#2D6340]/15 text-[#255436] border border-[#2D6340]/45 font-semibold'
                : 'text-[#5B5244] hover:text-[#241F18] border border-transparent'
            }`}
          >
            Ô phe ta
          </button>
          <button
            type="button"
            onClick={() => {
              onChangeTargetSide('enemy');
              setActiveSlotIdx(null);
              setPendingReplaceSkillId(null);
            }}
            className={`px-2.5 py-1 text-xs font-medium rounded-[2px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              targetSide === 'enemy'
                ? 'bg-[#A83232]/15 text-[#8F2424] border border-[#A83232]/45 font-semibold'
                : 'text-[#5B5244] hover:text-[#241F18] border border-transparent'
            }`}
          >
            Ô Yêu Vương
          </button>
        </div>
      </div>

      {/* TIER 1 (TOP): Compact Icon Grid (Pinned top inside workbench) */}
      <div className="px-3 py-2.5 border-b border-[#CFC3AA] bg-[#FAF6EC] overflow-y-auto shrink-0 max-h-[280px] space-y-2.5">
        {boardMode === 'skills' ? (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-[#5B5244]">
                Kho Kỹ Năng (Icon) · bấm để xem chi tiết / gắn chiêu
              </span>
              <button
                type="button"
                onClick={() => setShowSearch((s) => !s)}
                className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded-[3px] border cursor-pointer transition-colors ${
                  showSearch || searchQuery.trim() !== ''
                    ? 'border-gold bg-gold/12 text-gold font-semibold'
                    : 'border-[#CFC3AA] bg-[#F4EFE2] text-[#5B5244] hover:text-[#241F18]'
                }`}
              >
                <Search className="w-3 h-3" />
                {showSearch ? 'Ẩn tìm kiếm' : 'Tìm kiếm'}
              </button>
            </div>

            {showSearch && (
              <div className="relative w-full">
                <Search className="w-3 h-3 text-[#5B5244] absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm tên Việt, tiếng Anh hoặc tác dụng..."
                  className="w-full pl-7 pr-2 py-1 text-xs bg-[#FAF6EC] border border-[#CFC3AA] rounded-[3px] text-[#241F18] placeholder:text-[#756A59] focus:outline-none focus:border-gold"
                />
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-3 gap-y-2">
              {filteredGroupedSkills.map(({ cat, meta, items }) => (
                <div key={cat} className="min-w-0">
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <span className="font-semibold truncate flex items-center gap-1" style={{ color: meta.inkColor }}>
                      <span className="font-serif font-bold text-xs">{meta.hanzi}</span>
                      <span>{meta.label}</span>
                    </span>
                    <span className="text-[#5B5244] font-mono-tab">{items.length}</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {items.map((skill) => {
                      const equippedIdx = slots.indexOf(skill.id);
                      const isSelected = selectedSkillId === skill.id;
                      const locked = Boolean(skill.lockedByDefault && !rules.allowLockedSkills);
                      const modified = Boolean(overrides[skill.id]);
                      return (
                        <button
                          key={skill.id}
                          type="button"
                          title={`${skill.viName} (${skill.name})${locked ? ' · Đang khóa' : ''}`}
                          onClick={() => {
                            if (equippedIdx !== -1 && activeSlotIdx === null) {
                              setSelectedSkillId(skill.id);
                            } else {
                              handleEquipSkill(skill.id);
                            }
                          }}
                          className={`relative min-w-[44px] min-h-[44px] sm:min-w-[38px] sm:min-h-[38px] flex items-center justify-center p-0.5 rounded-[3px] transition-transform duration-150 hover:scale-105 cursor-pointer ${
                            isSelected
                              ? 'ring-2 ring-gold bg-gold/15'
                              : 'hover:bg-[#E3DAC5]'
                          } ${locked ? 'opacity-45' : ''}`}
                        >
                          <SkillIcon
                            id={skill.id}
                            name={skill.viName}
                            category={skill.category}
                            size={34}
                          />
                          {equippedIdx !== -1 && (
                            <span
                              className={`absolute -top-1 -right-1 w-3.5 h-3.5 text-[9px] font-mono-tab font-bold flex items-center justify-center rounded-[2px] border border-[#FAF6EC] ${
                                targetSide === 'player'
                                  ? 'bg-[#2D6340] text-[#FAF6EC]'
                                  : 'bg-[#A83232] text-[#FAF6EC]'
                              }`}
                            >
                              {equippedIdx + 1}
                            </span>
                          )}
                          {modified && equippedIdx === -1 && (
                            <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-[1px] bg-gold border border-[#FAF6EC]" />
                          )}
                          {locked && (
                            <Lock className="w-2.5 h-2.5 text-[#FAF6EC] absolute bottom-0 left-0 bg-[#241F18]/85 p-[1px]" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : boardMode === 'passives' ? (
          <div>
            <p className="text-xs text-[#5B5244] mb-2">
              10 Tinh thông hệ nằm ngoài 6 ô kỹ năng. Bấm để xem và gắn cho{' '}
              <span className={targetSide === 'player' ? 'text-[#255436] font-semibold' : 'text-[#8F2424] font-semibold'}>
                {targetSide === 'player' ? 'Phe ta' : 'Yêu Vương'}
              </span>
              .
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {PASSIVES.map((p) => {
                const isEquipped = currentBuild.passiveId === p.id;
                const isSelected = selectedPassiveId === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setSelectedPassiveId(p.id);
                      onUpdatePassive(targetSide, isEquipped ? null : p.id);
                    }}
                    className={`flex flex-col items-center gap-1 p-2 rounded-[3px] border text-center transition-colors cursor-pointer ${
                      isEquipped
                        ? 'border-gold bg-gold/12'
                        : isSelected
                          ? 'border-gold/60 bg-[#ECE5D5]'
                          : 'border-[#CFC3AA] bg-[#F4EFE2] hover:bg-[#E3DAC5]'
                    }`}
                  >
                    <SkillIcon id={p.id} name={p.viName} category={p.category} size={34} />
                    <span className="text-[11px] font-medium text-[#241F18] leading-tight line-clamp-1">
                      {p.viName}
                    </span>
                    <span className="text-[10px] text-[#5B5244] leading-tight">
                      {isEquipped ? (
                        <span className="text-gold font-semibold">Đang chọn</span>
                      ) : (
                        <>
                          <span className="font-serif font-bold mr-0.5" style={{ color: CATEGORY_META[p.category].inkColor }}>
                            {CATEGORY_META[p.category].hanzi}
                          </span>
                          {CATEGORY_META[p.category].label}
                        </>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <p className="text-xs text-[#5B5244]">
                Bấm Linh Thú để gắn xuất chiến ngay cho Phe ta (hoặc bấm lại để gỡ).
              </p>
              {activePetId && (
                <button
                  type="button"
                  onClick={() => onSetActivePetId?.(null)}
                  className="text-[11px] text-[#8F2424] hover:underline cursor-pointer shrink-0 font-medium"
                >
                  Gỡ linh thú
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {petRoster.map((pet) => {
                const sp = PET_SPECIES_MAP[pet.speciesId];
                if (!sp) return null;
                const form = getEvolutionForm(pet.enhanceLevel);
                const formName = getFormName(sp.id, form);
                const isEquipped = activePetId === pet.speciesId;
                const isInspected = inspectedPet?.speciesId === pet.speciesId;
                return (
                  <button
                    key={pet.speciesId}
                    type="button"
                    onClick={() => {
                      setInspectedPetId(pet.speciesId);
                      onSetActivePetId?.(isEquipped ? null : pet.speciesId);
                    }}
                    className={`flex items-center gap-2 p-1.5 rounded-[3px] border text-left transition-colors cursor-pointer min-w-0 ${
                      isEquipped
                        ? 'border-gold bg-gold/12'
                        : isInspected
                          ? 'border-gold/60 bg-[#ECE5D5]'
                          : 'border-[#CFC3AA] bg-[#F4EFE2] hover:bg-[#E3DAC5]'
                    }`}
                  >
                    <PetIcon
                      speciesId={sp.id}
                      category={sp.category}
                      form={form}
                      name={formName}
                      size={32}
                      className="shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-[11px] font-medium text-[#241F18] truncate leading-tight">
                        {formName}
                      </div>
                      <div className="text-[10px] text-[#5B5244] truncate font-mono-tab">
                        {PET_CATEGORY_META[sp.category].short} · +{pet.enhanceLevel}
                        {isEquipped ? ' · Đang dùng' : ''}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* TIER 2 (MIDDLE): Fixed-height Detail & Live Parameter Tuner (NEVER shifts layout!) */}
      <div className="px-3.5 py-3 border-b border-[#CFC3AA] bg-[#ECE5D5] h-[288px] overflow-y-auto shrink-0">
        {boardMode === 'skills' ? (
          <div className="flex flex-col gap-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2.5 min-w-0">
                <SkillIcon
                  id={selectedSkill.id}
                  name={selectedSkill.viName}
                  category={selectedSkill.category}
                  size={46}
                />
                <div className="min-w-0">
                  <div className="flex items-baseline gap-2 flex-wrap">
                    <h3 className="text-sm font-semibold text-[#241F18] truncate">
                      {selectedSkill.viName}
                    </h3>
                    <span className="text-xs text-[#5B5244] truncate">
                      {selectedSkill.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-[#5B5244] flex-wrap mt-0.5">
                    <span
                      className="inline-flex items-center gap-1 font-semibold"
                      style={{ color: CATEGORY_META[selectedSkill.category].inkColor }}
                    >
                      <span className="font-serif font-bold">{CATEGORY_META[selectedSkill.category].hanzi}</span>
                      <span>{CATEGORY_META[selectedSkill.category].label}</span>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tab">
                      {selectedSkill.triggerLabel.replace(/^\d+(\.\d+)?%/, `${selectedParams.procChance}%`)}
                    </span>
                    {isSkillLocked && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#8F2424] font-medium">Đang khóa (bật trong tab Chỉ số)</span>
                      </>
                    )}
                    {isSkillModified && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-gold font-semibold">Đã tinh chỉnh</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {!isSkillLocked && (
                  <button
                    type="button"
                    onClick={() => handleEquipSkill(selectedSkill.id)}
                    className="px-2 py-1 text-[11px] font-medium bg-[#FAF6EC] hover:bg-[#E3DAC5] text-[#241F18] border border-[#CFC3AA] rounded-[2px] whitespace-nowrap cursor-pointer"
                  >
                    {slots.includes(selectedSkill.id) ? 'Đã gắn' : 'Gắn chiêu'}
                  </button>
                )}
                {isSkillModified && (
                  <button
                    type="button"
                    onClick={() => onResetSkill(selectedSkill.id)}
                    title="Khôi phục thông số chiêu về bản nền"
                    className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-gold hover:bg-gold/15 border border-gold/45 rounded-[2px] whitespace-nowrap cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Khôi phục
                  </button>
                )}
              </div>
            </div>

            <div className="text-xs leading-relaxed text-[#241F18]/90">
              {selectedSkill.effectSummary}{' '}
              <span className="text-[#5B5244]">{selectedSkill.limitation}.</span>
            </div>

            {/* Live Tuners (0.5% / 0.1s precision) */}
            <div className="grid grid-cols-2 gap-x-3 gap-y-2 pt-1.5 border-t border-[#CFC3AA]">
              {visibleFields.map((field) => {
                const meta = PARAM_LABELS[field];
                const curVal = selectedParams[field];
                const rawVal = selectedSkill.raw[field];
                const diffFromRaw = curVal !== rawVal;
                return (
                  <div key={field} className="flex flex-col gap-0.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className={diffFromRaw ? 'text-gold font-medium' : 'text-[#5B5244]'}>
                        {meta.label}
                      </span>
                      <div className="flex items-center gap-1">
                        <span className="text-[10px] text-[#756A59] font-mono-tab">
                          gốc {rawVal}
                        </span>
                        <input
                          type="number"
                          inputMode="decimal"
                          value={curVal}
                          step={meta.step}
                          min={meta.min}
                          max={meta.max}
                          onChange={(e) => {
                            const num = parseFloat(e.target.value);
                            if (!Number.isNaN(num)) {
                              onChangeParam(
                                selectedSkill.id,
                                field,
                                Math.max(meta.min, Math.min(meta.max, num))
                              );
                            }
                          }}
                          className="w-16 sm:w-14 px-1 py-0.5 text-right font-mono-tab text-base sm:text-[11px] bg-[#FAF6EC] border border-[#CFC3AA] rounded-[2px] text-[#241F18] focus:border-gold focus:outline-none"
                        />
                        <span className="text-[10px] text-[#5B5244] w-4">{meta.unit}</span>
                      </div>
                    </div>
                    <input
                      type="range"
                      className="ink-slider w-full"
                      min={meta.min}
                      max={meta.max}
                      step={meta.step}
                      value={curVal}
                      onChange={(e) =>
                        onChangeParam(selectedSkill.id, field, parseFloat(e.target.value))
                      }
                    />
                  </div>
                );
              })}
            </div>

            <p className="text-[11px] text-[#5B5244] font-mono-tab pt-1">
              Ghi chú gốc: {selectedSkill.rawEffectNote}
            </p>
          </div>
        ) : boardMode === 'passives' ? (
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <SkillIcon
                id={selectedPassive.id}
                name={selectedPassive.viName}
                category={selectedPassive.category}
                size={48}
              />
              <div>
                <h3 className="text-base font-semibold text-[#241F18]">
                  {selectedPassive.viName}
                </h3>
                <p className="text-xs text-[#5B5244]">
                  {selectedPassive.name} · {CATEGORY_META[selectedPassive.category].label}
                </p>
              </div>
            </div>
            <p className="text-sm text-[#241F18]/90 leading-relaxed">
              {selectedPassive.effectText}.{' '}
              {rules.applyPassiveMasteryBonus
                ? `Đang bật hệ số thử nghiệm: +${selectedPassive.bonusPct}% sát thương/hiệu quả cho kỹ năng cùng hệ.`
                : 'Đang tắt hệ số cường hóa (chế độ hiển thị đối chiếu gốc Wiki).'}
            </p>
            <p className="text-xs text-[#5B5244]">
              Tinh thông hệ không chiếm 6 ô kỹ năng chủ động. Bạn có thể bật/tắt hệ số cường hóa +5% trong tab Chỉ số.
            </p>
          </div>
        ) : inspectedPet && inspectedPetLoadout ? (
          <div className="flex flex-col gap-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3 min-w-0">
                <PetIcon
                  speciesId={inspectedPetLoadout.species.id}
                  category={inspectedPetLoadout.species.category}
                  form={inspectedPetLoadout.form}
                  name={inspectedPetLoadout.formName}
                  size={48}
                  className="shrink-0"
                />
                <div className="min-w-0">
                  <h3 className="text-base font-semibold text-[#241F18] truncate">
                    {inspectedPetLoadout.formName}{' '}
                    <span className="text-xs font-mono-tab text-gold">
                      +{inspectedPet.enhanceLevel}
                    </span>
                  </h3>
                  <p className="text-xs text-[#5B5244] truncate">
                    {PET_CATEGORY_META[inspectedPetLoadout.species.category].label} ·{' '}
                    {PET_FORM_LABELS[inspectedPetLoadout.form]} · Syn {inspectedPetLoadout.species.synValue}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  onSetActivePetId?.(
                    activePetId === inspectedPet.speciesId ? null : inspectedPet.speciesId
                  )
                }
                className={`px-2.5 py-1 text-[11px] font-semibold rounded-[2px] cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                  activePetId === inspectedPet.speciesId
                    ? 'bg-[#2D6340] text-[#FAF6EC]'
                    : 'border border-gold text-gold hover:bg-gold hover:text-[#FAF6EC]'
                }`}
              >
                {activePetId === inspectedPet.speciesId ? 'Đang xuất chiến' : 'Xuất chiến'}
              </button>
            </div>

            {onUpdatePet && (
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#5B5244]">Thử mức cường hóa / tiến hóa</span>
                  <span className="font-mono-tab text-[#241F18]">
                    +{inspectedPet.enhanceLevel} / +18 ({inspectedPetLoadout.openSlots}/6 ô mở)
                  </span>
                </div>
                <input
                  type="range"
                  className="ink-slider w-full"
                  min={0}
                  max={18}
                  step={1}
                  value={inspectedPet.enhanceLevel}
                  onChange={(e) =>
                    onUpdatePet({ ...inspectedPet, enhanceLevel: Number(e.target.value) })
                  }
                />
              </div>
            )}

            <div className="grid grid-cols-3 gap-2 text-[11px] border-t border-[#CFC3AA] pt-2 font-mono-tab">
              <div>
                <span className="text-[#5B5244] font-sans block text-[10px]">HP / Giáp</span>
                <span className="text-[#241F18]">
                  +{inspectedPetLoadout.flatStatBonuses.maxHp || 0} / +{inspectedPetLoadout.flatStatBonuses.armor || 0}
                </span>
              </div>
              <div>
                <span className="text-[#5B5244] font-sans block text-[10px]">Công</span>
                <span className="text-[#241F18]">
                  +{inspectedPetLoadout.flatStatBonuses.atkMin || 0}–{inspectedPetLoadout.flatStatBonuses.atkMax || 0}
                </span>
              </div>
              <div>
                <span className="text-[#5B5244] font-sans block text-[10px]">Né / Chặn / Tốc</span>
                <span className="text-[#241F18]">
                  +{inspectedPetLoadout.flatStatBonuses.dodgePct || 0}% / +{inspectedPetLoadout.flatStatBonuses.blockPct || 0}%
                </span>
              </div>
            </div>

            <div className="text-[11px] space-y-1 border-t border-[#CFC3AA] pt-2">
              {inspectedPetLoadout.species.specialAidSkillId && (() => {
                const spAid = PET_SKILL_MAP[inspectedPetLoadout.species.specialAidSkillId];
                if (!spAid) return null;
                const equipped = inspectedPetLoadout.activeSkills.some((a) => a.skillId === spAid.id);
                return (
                  <div className="mb-1.5 px-2 py-1 rounded-[2px] border border-paper-line bg-paper-card text-[10px] leading-snug">
                    <span className="font-semibold text-gold">Trợ Chiến độc quyền: {spAid.viName}</span>{' '}
                    <span className="font-mono-tab text-[#5B5244]">({spAid.procChance ?? 100}%)</span>
                    <span className="text-[#5B5244]"> — {spAid.summary}</span>{' '}
                    <span className={equipped ? 'text-[#255436] font-semibold' : 'text-[#8F2424] font-medium'}>
                      [{equipped ? 'Đang kích hoạt' : 'Chưa gắn/kích hoạt'}]
                    </span>
                  </div>
                );
              })()}
              <div className="flex items-center justify-between">
                <span className="text-[#5B5244]">
                  Kỹ năng kích hoạt ({inspectedPetLoadout.activeSkills.length})
                </span>
                {onOpenPetWorkbench && (
                  <button
                    type="button"
                    onClick={() => onOpenPetWorkbench(inspectedPet.speciesId)}
                    className="text-gold font-medium hover:underline cursor-pointer"
                  >
                    Chỉnh 6 ô kỹ năng →
                  </button>
                )}
              </div>
              <div className="space-y-1 text-[#241F18]">
                {inspectedPetLoadout.activeSkills.length === 0 ? (
                  <span className="text-[#5B5244]">Chưa có kỹ năng nào kích hoạt</span>
                ) : (
                  inspectedPetLoadout.activeSkills.map((sk) => {
                    const def = PET_SKILL_MAP[sk.skillId];
                    return (
                      <div key={sk.skillId} className="flex items-start gap-1.5 leading-snug">
                        {def && (
                          <PetSkillIcon
                            skillId={def.id}
                            name={def.viName}
                            category={def.category}
                            group={def.group}
                            size={18}
                            className="mt-0.5"
                          />
                        )}
                        <div className="min-w-0">
                          <span className="font-medium">{def?.viName || sk.skillId}</span>{' '}
                          <span className="text-gold font-mono-tab text-[10px]">
                            ({PET_TIER_LABELS[sk.tier]})
                          </span>
                          {def?.summary && (
                            <span className="text-[#5B5244] text-[10px]"> — {def.summary}</span>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        ) : null}
      </div>

      {/* TIER 3 (BOTTOM): 6 Horizontal Skill Slots (Pinned bottom!) */}
      <div className="px-3 py-2.5 bg-[#EFE9DA] shrink-0">
        <div className="flex items-center justify-between text-[11px] mb-2">
          <span className="text-[#5B5244]">
            {pendingReplaceSkillId ? (
              <span className="text-gold inline-flex items-center gap-1 font-medium">
                <ArrowLeftRight className="w-3 h-3" />
                Chọn ô cần thay bằng{' '}
                <strong className="text-[#241F18]">
                  {SKILL_MAP[pendingReplaceSkillId]?.viName}
                </strong>
              </span>
            ) : activeSlotIdx !== null ? (
              <span className="text-gold font-medium">
                Đang chọn ô {activeSlotIdx + 1} — bấm 1 icon kỹ năng phía trên để gắn
              </span>
            ) : (
              <span>
                6 ô (ưu tiên 1&lt;2&lt;…&lt;6, để trống = đánh thường) ·{' '}
                <span className={targetSide === 'player' ? 'text-[#255436] font-semibold' : 'text-[#8F2424] font-semibold'}>
                  {currentBuild.name}
                </span>
              </span>
            )}
          </span>
          {pendingReplaceSkillId ? (
            <button
              type="button"
              onClick={() => setPendingReplaceSkillId(null)}
              className="text-[#5B5244] hover:text-[#241F18] cursor-pointer whitespace-nowrap shrink-0"
            >
              Hủy
            </button>
          ) : (
            slots.some(Boolean) && (
              <button
                type="button"
                onClick={() => {
                  onUpdateSlots(targetSide, [null, null, null, null, null, null]);
                  setActiveSlotIdx(null);
                }}
                className="text-[#5B5244] hover:text-[#8F2424] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Xóa hết ô
              </button>
            )
          )}
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
          {slots.map((sid, idx) => {
            const skill = sid ? SKILL_MAP[sid] : null;
            const isSlotSelected = activeSlotIdx === idx;
            const isReplaceTarget = Boolean(pendingReplaceSkillId);
            return (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  if (pendingReplaceSkillId) {
                    handleConfirmReplace(idx);
                    return;
                  }
                  if (activeSlotIdx === idx) {
                    setActiveSlotIdx(null);
                  } else {
                    setActiveSlotIdx(idx);
                    if (sid) setSelectedSkillId(sid);
                  }
                }}
                className={`relative flex flex-col items-center justify-center gap-1 h-[64px] sm:h-[62px] rounded-[3px] border transition-colors cursor-pointer ${
                  isReplaceTarget
                    ? 'border-gold bg-gold/15 hover:bg-gold/25'
                    : isSlotSelected
                      ? 'border-gold bg-gold/10'
                      : 'border-[#CFC3AA] bg-[#FAF6EC] hover:border-gold/60'
                }`}
              >
                <span className="absolute top-0.5 left-1.5 text-[9px] font-mono-tab text-[#5B5244]">
                  {idx + 1}
                </span>
                {skill ? (
                  <>
                    <span
                      role="button"
                      tabIndex={0}
                      onClick={(e) => handleRemoveSlot(idx, e)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          handleRemoveSlot(idx, e as unknown as React.MouseEvent);
                        }
                      }}
                      title="Gỡ kỹ năng"
                      className="absolute top-0 right-0 w-6 h-6 flex items-center justify-center text-xs text-[#5B5244] hover:text-[#8F2424] leading-none"
                    >
                      ×
                    </span>
                    <SkillIcon
                      id={skill.id}
                      name={skill.viName}
                      category={skill.category}
                      size={28}
                    />
                    <span className="text-[9px] text-[#241F18] leading-none truncate max-w-[92%]">
                      {skill.viName}
                    </span>
                  </>
                ) : (
                  <span className="text-[10px] text-[#756A59]">Trống</span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
