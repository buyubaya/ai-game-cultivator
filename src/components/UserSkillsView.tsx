import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronDown,
  Filter,
  Lock,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  BOSS_PRESETS,
  BUILD_PRESET_GROUPS,
  BUILD_PRESETS,
  CATEGORY_META,
  CATEGORY_ORDER,
  PARAM_LABELS,
  PASSIVE_MAP,
  resolveSkillParams,
  SKILL_MAP,
  SKILLS,
} from '../data/skills';
import { SkillIcon } from '../data/skillIcons';
import { hasSkillEffect } from './SkillEffects';
import { SkillEffectPreviewModal } from './SkillEffectPreviewModal';
import {
  BuildConfig,
  FormulaRules,
  SkillCategory,
  SkillOverrides,
  TunableSkillParams,
} from '../types/game';

interface UserSkillsViewProps {
  targetSide: 'player' | 'enemy';
  onChangeTargetSide?: (side: 'player' | 'enemy') => void;
  playerBuild: BuildConfig;
  bossBuild?: BuildConfig;
  onSelectPlayerPreset?: (preset: BuildConfig) => void;
  onSelectBossPreset?: (preset: BuildConfig) => void;
  onUpdateSlots: (side: 'player' | 'enemy', slots: (string | null)[]) => void;
  onUpdatePassive?: (side: 'player' | 'enemy', passiveId: string | null) => void;
  baseMode: 'raw' | 'balanced';
  onChangeBaseMode?: (mode: 'raw' | 'balanced') => void;
  overrides: SkillOverrides;
  onChangeParam?: (skillId: string, field: keyof TunableSkillParams, value: number) => void;
  onResetSkill?: (skillId: string) => void;
  rules: FormulaRules;
  /** When true, adapts the exact Mộng Đạo Giới UI/UX for the main Story Mode run (no dev tuning/preset controls). */
  storyMode?: boolean;
  unlockedSkillIds?: string[];
  passiveId?: string | null;
  unlockedPassives?: string[];
  onSelectPassive?: (passiveId: string) => void;
}

const KEY_TUNABLE_FIELDS: (keyof TunableSkillParams)[] = [
  'procChance',
  'dmgPct',
  'hpPctDmg',
  'chakraPctDmg',
  'healPct',
  'durationSec',
  'cooldownSec',
  'effectValue',
  'maxUses',
  'chakraCostPct',
  'maxStacks',
];

// Active categories only — completely excludes passives ('passive' / Căn Cơ)
const ACTIVE_CATEGORIES: SkillCategory[] = CATEGORY_ORDER.filter(
  (c): c is SkillCategory => c !== ('passive' as unknown as SkillCategory)
);

export const UserSkillsView: React.FC<UserSkillsViewProps> = ({
  targetSide,
  onChangeTargetSide,
  playerBuild,
  bossBuild,
  onSelectPlayerPreset,
  onSelectBossPreset,
  onUpdateSlots,
  baseMode,
  onChangeBaseMode,
  overrides,
  onChangeParam,
  onResetSkill,
  rules,
  storyMode = false,
  unlockedSkillIds,
  passiveId,
  unlockedPassives,
  onSelectPassive,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<SkillCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingSlotIndex, setEditingSlotIndex] = useState<number | null>(null);
  const [inspectedSkillId, setInspectedSkillId] = useState<string | null>(null);
  const [previewSkillId, setPreviewSkillId] = useState<string | null>(null);
  const [showSearch, setShowSearch] = useState(false);
  const [displayMode, setDisplayMode] = useState<'columns' | 'grid'>('columns');

  const currentBuild = targetSide === 'player' ? playerBuild : bossBuild || playerBuild;
  const presets = targetSide === 'player' ? BUILD_PRESETS : BOSS_PRESETS;

  const unlockedSkillSet = useMemo(() => {
    if (!storyMode) return null;
    return new Set<string>(unlockedSkillIds || []);
  }, [storyMode, unlockedSkillIds]);

  const isSkillLocked = (sk: { id: string; lockedByDefault?: boolean }): boolean => {
    if (storyMode && unlockedSkillSet) {
      return !unlockedSkillSet.has(sk.id);
    }
    return Boolean(sk.lockedByDefault && !rules.allowLockedSkills);
  };

  const unlockedCount = useMemo(() => {
    if (!unlockedSkillSet) return SKILLS.length;
    return SKILLS.filter((sk) => unlockedSkillSet.has(sk.id)).length;
  }, [unlockedSkillSet]);

  // Listen for Escape key to close skill details modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setInspectedSkillId(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const q = searchQuery.trim().toLowerCase();

  // Filter 43 active skills only
  const filteredSkills = useMemo(() => {
    return SKILLS.filter((sk) => {
      if (categoryFilter !== 'all' && sk.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        sk.viName.toLowerCase().includes(q) ||
        sk.name.toLowerCase().includes(q) ||
        sk.id.toLowerCase().includes(q) ||
        sk.effectSummary.toLowerCase().includes(q) ||
        sk.triggerLabel.toLowerCase().includes(q) ||
        CATEGORY_META[sk.category].label.toLowerCase().includes(q)
      );
    });
  }, [categoryFilter, q]);

  // Group the 43 active skills by category
  const groupedSkills = useMemo(() => {
    return ACTIVE_CATEGORIES.map((cat) => ({
      cat,
      meta: CATEGORY_META[cat],
      items: filteredSkills.filter((sk) => sk.category === cat),
    })).filter((g) => g.items.length > 0);
  }, [filteredSkills]);

  const handleAssignSlot = (slotIdx: number, skillId: string | null) => {
    const next = [...currentBuild.slots];
    if (skillId === null) {
      next[slotIdx] = null;
      onUpdateSlots(targetSide, next);
      return;
    }

    const def = SKILL_MAP[skillId];
    if (!def) return;
    if (isSkillLocked(def)) return;

    const existingIdx = next.indexOf(skillId);
    if (existingIdx !== -1 && existingIdx !== slotIdx) {
      const displaced = next[slotIdx];
      next[slotIdx] = skillId;
      next[existingIdx] = displaced;
    } else {
      next[slotIdx] = skillId;
    }
    onUpdateSlots(targetSide, next);
  };

  const handleClearAllSlots = () => {
    onUpdateSlots(targetSide, [null, null, null, null, null, null]);
    setEditingSlotIndex(null);
  };

  const handleSwitchSide = (side: 'player' | 'enemy') => {
    onChangeTargetSide?.(side);
    setEditingSlotIndex(null);
  };

  const isQuickEquipEmptySlot =
    editingSlotIndex !== null && currentBuild.slots[editingSlotIndex] === null;

  const inspectedSkill = inspectedSkillId ? SKILL_MAP[inspectedSkillId] || null : null;
  const inspectedParams = inspectedSkill
    ? resolveSkillParams(inspectedSkill, baseMode, overrides)
    : null;
  const inspectedBase = inspectedSkill
    ? baseMode === 'raw'
      ? inspectedSkill.raw
      : inspectedSkill.balanced
    : null;
  const inspectedLocked = inspectedSkill ? isSkillLocked(inspectedSkill) : false;
  const inspectedModified = Boolean(
    !storyMode &&
      inspectedSkill &&
      inspectedBase &&
      overrides[inspectedSkill.id] &&
      Object.entries(overrides[inspectedSkill.id]).some(
        ([k, v]) => v !== inspectedBase[k as keyof TunableSkillParams]
      )
  );

  const inspectedVisibleFields = useMemo(() => {
    if (!inspectedSkill || !inspectedParams || !inspectedBase) return [];
    return KEY_TUNABLE_FIELDS.filter((f) => {
      if (f === 'procChance' || f === 'cooldownSec' || f === 'chakraCostPct') return true;
      return inspectedParams[f] > 0 || inspectedBase[f] > 0 || inspectedSkill.raw[f] > 0;
    });
  }, [inspectedSkill, inspectedParams, inspectedBase]);

  const inspectedEquippedIdx = inspectedSkill
    ? currentBuild.slots.indexOf(inspectedSkill.id)
    : -1;

  const renderSkillButton = (sk: (typeof SKILLS)[0]) => {
    const eqIdx = currentBuild.slots.indexOf(sk.id);
    const isInspected = inspectedSkillId === sk.id;
    const isLocked = isSkillLocked(sk);
    const base = baseMode === 'raw' ? sk.raw : sk.balanced;
    const isMod = Boolean(
      !storyMode &&
        overrides[sk.id] &&
        Object.entries(overrides[sk.id]).some(
          ([k, v]) => v !== base[k as keyof TunableSkillParams]
        )
    );
    const hasFx = hasSkillEffect(sk.id);

    return (
      <button
        key={sk.id}
        type="button"
        onClick={() => {
          if (isQuickEquipEmptySlot && editingSlotIndex !== null && !isLocked) {
            handleAssignSlot(editingSlotIndex, sk.id);
            setEditingSlotIndex(null);
            return;
          }
          setInspectedSkillId(sk.id);
        }}
        onDoubleClick={() => {
          setInspectedSkillId(sk.id);
          if (!isLocked) {
            const targetIdx =
              editingSlotIndex !== null
                ? editingSlotIndex
                : currentBuild.slots.indexOf(null);
            if (targetIdx !== -1) {
              handleAssignSlot(targetIdx, sk.id);
              setEditingSlotIndex(null);
            }
          }
        }}
        title={
          isLocked && storyMode
            ? `${sk.viName} (${sk.name})\n• Chưa lĩnh ngộ — Bấm để xem chi tiết`
            : isQuickEquipEmptySlot && editingSlotIndex !== null && !isLocked
              ? `${sk.viName} (${sk.name})\n• Bấm để gắn ngay vào Ô ${editingSlotIndex + 1}`
              : editingSlotIndex !== null
                ? `${sk.viName} (${sk.name})\n• Bấm xem chi tiết\n• Bấm đúp để gán vào Ô ${editingSlotIndex + 1}`
                : `${sk.viName} (${sk.name})\n• Bấm xem chi tiết`
        }
        className={`group relative flex items-center justify-center p-1.5 rounded-[4px] border transition-all cursor-pointer ${
          isInspected
            ? 'border-gold bg-gold/16 ring-2 ring-gold/80 shadow-sm scale-105'
            : eqIdx !== -1
              ? 'border-[#2D6340] bg-[#2D6340]/14 hover:bg-[#2D6340]/20 shadow-2xs'
              : isLocked
                ? 'border-[#CFC3AA]/70 bg-[#ECE5D5]/60 opacity-60 hover:opacity-90'
                : 'border-[#CFC3AA] bg-[#FAF6EC] hover:border-gold/70 hover:bg-[#EFE9DA] hover:scale-105'
        }`}
      >
        {eqIdx !== -1 && (
          <span className="absolute -top-1.5 -left-1.5 font-mono-tab text-[8.5px] font-bold bg-[#255436] text-[#FAF6EC] px-1 rounded-[2px] leading-tight shadow-xs z-10">
            Ô{eqIdx + 1}
          </span>
        )}

        {isMod && (
          <span className="absolute -top-1.5 -right-1.5 text-[8px] font-bold bg-gold text-[#FAF6EC] px-1 rounded-[2px] leading-tight shadow-xs z-10">
            Sửa
          </span>
        )}
        {!isMod && hasFx && (
          <span className="absolute -top-1.5 -right-1.5 text-[8px] font-bold bg-[#4A3E3D] text-[#FAF6EC] px-1 rounded-[2px] leading-tight shadow-xs z-10">
            FX
          </span>
        )}
        {isLocked && eqIdx === -1 && (
          <span className="absolute -bottom-1 -right-1 bg-[#8F2424] text-[#FAF6EC] p-0.5 rounded-[2px] z-10">
            <Lock className="w-2.5 h-2.5" />
          </span>
        )}

        <SkillIcon
          id={sk.id}
          name={sk.viName}
          category={sk.category}
          size={34}
          className="shrink-0"
        />
      </button>
    );
  };

  return (
    <div className="space-y-4">
      {/* Top Toolbar (Compact, no character stats/realm info) */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#CFC3AA] pb-3">
        {storyMode ? (
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#5B5244]">
            <span className="font-display text-sm sm:text-base font-bold text-[#241F18]">
              Võ kỹ
            </span>
            <span>·</span>
            <span className="font-mono-tab">
              Đã lĩnh ngộ <strong className="text-gold">{unlockedCount}/{SKILLS.length}</strong>
            </span>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            {/* Target side: Phe ta / Yêu Vương */}
            <div className="flex items-center gap-1 border border-[#CFC3AA] bg-[#EFE9DA] p-0.5 rounded-[3px]">
              <button
                type="button"
                onClick={() => handleSwitchSide('player')}
                className={`px-3 py-1.5 text-xs font-medium rounded-[2px] whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  targetSide === 'player'
                    ? 'bg-[#2D6340] text-[#FAF6EC] font-semibold shadow-xs'
                    : 'text-[#5B5244] hover:text-[#241F18]'
                }`}
              >
                Phe ta
              </button>
              <button
                type="button"
                onClick={() => handleSwitchSide('enemy')}
                className={`px-3 py-1.5 text-xs font-medium rounded-[2px] whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  targetSide === 'enemy'
                    ? 'bg-[#A83232] text-[#FAF6EC] font-semibold shadow-xs'
                    : 'text-[#5B5244] hover:text-[#241F18]'
                }`}
              >
                Yêu Vương
              </button>
            </div>

            {/* Mode: Gốc Wiki / Cân bằng v2 */}
            <div className="flex items-center gap-1 border border-[#CFC3AA] bg-[#EFE9DA] p-0.5 rounded-[3px]">
              <button
                type="button"
                onClick={() => onChangeBaseMode?.('raw')}
                className={`px-3 py-1.5 text-xs font-medium rounded-[2px] whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  baseMode === 'raw'
                    ? 'bg-[#241F18] text-[#FAF6EC] font-semibold shadow-xs'
                    : 'text-[#5B5244] hover:text-[#241F18]'
                }`}
              >
                Gốc Wiki
              </button>
              <button
                type="button"
                onClick={() => onChangeBaseMode?.('balanced')}
                className={`px-3 py-1.5 text-xs font-medium rounded-[2px] whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  baseMode === 'balanced'
                    ? 'bg-gold text-[#FAF6EC] font-semibold shadow-xs'
                    : 'text-[#5B5244] hover:text-[#241F18]'
                }`}
              >
                Cân bằng v2
              </button>
            </div>

            {/* Preset Selector Dropdown */}
            <div className="relative">
              <select
                aria-label="Chọn mẫu build"
                value={presets.some((p) => p.id === currentBuild.id) ? currentBuild.id : presets[0].id}
                onChange={(e) => {
                  const found = presets.find((p) => p.id === e.target.value);
                  if (found) {
                    if (targetSide === 'player') onSelectPlayerPreset?.(found);
                    else onSelectBossPreset?.(found);
                  }
                }}
                className="text-xs bg-[#FAF6EC] border border-[#CFC3AA] text-[#241F18] py-1.5 pl-2.5 pr-7 rounded-[3px] font-medium cursor-pointer focus:outline-none focus:border-gold appearance-none max-w-[260px]"
              >
                {targetSide === 'player'
                  ? BUILD_PRESET_GROUPS.map((group) => (
                      <optgroup key={group.archetype} label={`${group.archetype} (${group.presets.length})`}>
                        {group.presets.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </optgroup>
                    ))
                  : presets.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-[#5B5244] absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>
        )}

        <div
          className={`flex items-center justify-between gap-2 w-full ${
            storyMode ? 'sm:w-auto sm:ml-auto' : 'lg:w-auto lg:ml-auto'
          }`}
        >
          {/* Search/filter toggle button (Hidden by default) */}
          <button
            type="button"
            onClick={() => setShowSearch((s) => !s)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-[3px] border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              showSearch || searchQuery.trim() !== '' || categoryFilter !== 'all'
                ? 'border-gold bg-gold/12 text-gold font-semibold'
                : 'border-[#CFC3AA] bg-[#FAF6EC] text-[#5B5244] hover:text-[#241F18]'
            }`}
          >
            <Search className="w-3.5 h-3.5" />
            <span>{showSearch ? 'Ẩn bộ lọc' : 'Tìm kiếm / Lọc'}</span>
          </button>

          <button
            type="button"
            onClick={handleClearAllSlots}
            className="ml-auto inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#8F2424] hover:bg-[#8F2424]/10 rounded-[3px] border border-transparent hover:border-[#8F2424]/30 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Xóa 6 ô</span>
          </button>
        </div>
      </div>

      {/* 6 Active Skill Slots (Single horizontal row, icon only) */}
      <div className="border border-[#CFC3AA] bg-[#FAF6EC] rounded-[4px] shadow-[0_2px_8px_rgba(36,31,24,0.04)] p-2.5 sm:p-3 space-y-2">
        {isQuickEquipEmptySlot && editingSlotIndex !== null && (
          <div className="flex items-center justify-between gap-2 text-xs px-1">
            <span className="text-gold font-medium">
              Đang chọn Ô {editingSlotIndex + 1} (trống) — bấm vào icon kỹ năng bên dưới để gắn ngay
            </span>
            <button
              type="button"
              onClick={() => setEditingSlotIndex(null)}
              className="text-[#5B5244] hover:text-[#241F18] cursor-pointer whitespace-nowrap shrink-0"
            >
              Hủy
            </button>
          </div>
        )}
        {/* 6 slots in 1 single horizontal row across all screen sizes */}
        <div className="grid grid-cols-6 gap-2 sm:gap-3">
          {currentBuild.slots.map((skillId, idx) => {
            const def = skillId ? SKILL_MAP[skillId] : undefined;
            const isSelected = editingSlotIndex === idx;
            const isLocked = def ? isSkillLocked(def) : false;

            return (
              <div key={idx} className="relative">
                <button
                  type="button"
                  onClick={() => {
                    if (def) {
                      setEditingSlotIndex(idx);
                      setInspectedSkillId(def.id);
                    } else {
                      setEditingSlotIndex((prev) => (prev === idx ? null : idx));
                    }
                  }}
                  title={
                    def
                      ? `Ô ${idx + 1}: ${def.viName} (${def.name}) — Bấm để xem chi tiết`
                      : isSelected
                        ? `Ô ${idx + 1}: Đang chờ chọn kỹ năng — bấm lại để hủy`
                        : `Ô ${idx + 1}: Trống — bấm rồi chọn icon kỹ năng để gắn`
                  }
                  className={`relative w-full flex items-center justify-center h-14 sm:h-16 rounded-[4px] border transition-all cursor-pointer ${
                    isSelected
                      ? 'border-gold bg-gold/14 ring-2 ring-gold/70 shadow-sm'
                      : 'border-[#CFC3AA] bg-[#F4EFE2] hover:border-gold/60 hover:bg-[#ECE5D5]'
                  }`}
                >
                  {/* Slot index indicator */}
                  <span
                    className={`absolute top-1 left-1.5 font-mono-tab text-[10px] font-semibold leading-none ${
                      isSelected ? 'text-gold' : 'text-[#756A59]'
                    }`}
                  >
                    {idx + 1}
                  </span>

                  {def ? (
                    <SkillIcon
                      id={def.id}
                      name={def.viName}
                      category={def.category}
                      size={36}
                      className="shrink-0"
                    />
                  ) : (
                    <span className="text-xs text-[#9B8F7D] font-mono-tab select-none">
                      +
                    </span>
                  )}

                  {isLocked && (
                    <Lock className="w-3 h-3 text-[#8F2424] absolute bottom-1 right-1" />
                  )}
                </button>

                {def && (
                  <button
                    type="button"
                    onClick={() => {
                      handleAssignSlot(idx, null);
                      if (editingSlotIndex === idx) setEditingSlotIndex(null);
                    }}
                    aria-label={`Bỏ ${def.viName} khỏi Ô ${idx + 1}`}
                    title={`Bỏ ${def.viName} khỏi Ô ${idx + 1}`}
                    className="absolute -top-1.5 -right-1.5 z-10 w-4.5 h-4.5 flex items-center justify-center rounded-full bg-[#8F2424] text-[#FAF6EC] hover:bg-[#6E1A1A] border border-[#FAF6EC] shadow-xs cursor-pointer transition-colors"
                  >
                    <X className="w-2.5 h-2.5" strokeWidth={2.75} />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Collapsible Search and Filter Bar (Hidden by default, shown via toggle button) */}
      {showSearch && (
        <div className="space-y-3 p-3 sm:p-4 border border-[#CFC3AA] bg-[#ECE5D5]/80 rounded-[4px] shadow-xs">
          <div className="relative w-full">
            <Search className="w-4 h-4 text-[#5B5244] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm theo tên Việt, tên tiếng Anh, chữ Hán, hoặc hiệu ứng..."
              className="w-full pl-9 pr-8 py-2 text-xs sm:text-sm bg-[#FAF6EC] border border-[#CFC3AA] rounded-[3px] text-[#241F18] placeholder:text-[#756A59] focus:outline-none focus:border-gold"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#5B5244] hover:text-[#241F18] p-0.5 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCategoryFilter('all')}
              className={`px-2.5 py-1 text-xs rounded-[3px] cursor-pointer whitespace-nowrap transition-colors ${
                categoryFilter === 'all'
                  ? 'bg-gold text-[#FAF6EC] font-semibold shadow-xs'
                  : 'bg-[#FAF6EC] text-[#5B5244] hover:text-[#241F18] border border-[#CFC3AA]'
              }`}
            >
              Tất cả
            </button>

            {ACTIVE_CATEGORIES.map((cat) => {
              const meta = CATEGORY_META[cat];
              const isActive = categoryFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(isActive ? 'all' : cat)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded-[3px] cursor-pointer whitespace-nowrap transition-colors ${
                    isActive
                      ? 'bg-[#241F18] text-[#FAF6EC] font-semibold shadow-xs'
                      : 'bg-[#FAF6EC] text-[#5B5244] hover:text-[#241F18] border border-[#CFC3AA]'
                  }`}
                >
                  <span className="font-serif font-bold" style={{ color: isActive ? '#FAF6EC' : meta.inkColor }}>
                    {meta.hanzi}
                  </span>
                  <span>{meta.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 43 Active Skills Board — Space-Efficient Multi-Column (10 Hệ) & Dense Grid */}
      <div className="border border-[#CFC3AA] bg-[#FAF6EC] rounded-[4px] shadow-[0_2px_8px_rgba(36,31,24,0.04)] p-2.5 sm:p-3 space-y-2.5">
        <div className="flex items-center justify-end pb-1 border-b border-[#CFC3AA]/60">
          {/* View toggle: 10 Cột (5 cột x 2 hàng siêu gọn) vs Lưới Gộp */}
          <div className="flex items-center gap-1 border border-[#CFC3AA] bg-[#EFE9DA] p-0.5 rounded-[3px]">
            <button
              type="button"
              onClick={() => setDisplayMode('columns')}
              className={`px-2.5 py-1 text-xs font-medium rounded-[2px] cursor-pointer transition-colors ${
                displayMode === 'columns'
                  ? 'bg-gold text-[#FAF6EC] font-semibold shadow-xs'
                  : 'text-[#5B5244] hover:text-[#241F18]'
              }`}
            >
              Nhóm
            </button>
            <button
              type="button"
              onClick={() => setDisplayMode('grid')}
              className={`px-2.5 py-1 text-xs font-medium rounded-[2px] cursor-pointer transition-colors ${
                displayMode === 'grid'
                  ? 'bg-gold text-[#FAF6EC] font-semibold shadow-xs'
                  : 'text-[#5B5244] hover:text-[#241F18]'
              }`}
            >
              Lưới Gộp
            </button>
          </div>
        </div>

        {groupedSkills.length === 0 ? (
          <p className="text-xs text-[#5B5244] text-center py-6 rounded-[4px] border border-[#CFC3AA] bg-[#F4EFE2]">
            Không tìm thấy kỹ năng nào khớp với từ khóa tìm kiếm.
          </p>
        ) : displayMode === 'columns' ? (
          /* Multi-column layout: 5 columns on desktop (2 rows of 5), 2-3 columns on mobile/tablet */
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 sm:gap-2.5 items-stretch">
            {groupedSkills.map((group) => (
              <div
                key={group.cat}
                className="flex flex-col rounded-[4px] border border-[#D5C9B1] bg-[#F7F3E9] p-2 shadow-2xs hover:border-gold/50 transition-colors"
              >
                {/* Column group header without skill count */}
                <div className="flex items-center gap-1.5 border-b border-[#E3DAC5] pb-1 mb-2">
                  <span
                    className="font-serif text-sm font-bold leading-none shrink-0"
                    style={{ color: group.meta.inkColor }}
                  >
                    {group.meta.hanzi}
                  </span>
                  <span className="text-xs font-bold text-[#241F18] truncate">
                    {group.meta.label}
                  </span>
                </div>

                {/* Mini grid inside each column: 2 columns of icons */}
                <div className="grid grid-cols-2 gap-1.5 justify-items-center flex-1 items-start">
                  {group.items.map((sk) => renderSkillButton(sk))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          /* Unified Dense Grid: all 43 skill icons placed in 1 tight grid */
          <div className="p-3 rounded-[4px] border border-[#D5C9B1] bg-[#F7F3E9]">
            <div className="grid grid-cols-6 sm:grid-cols-8 md:grid-cols-10 lg:grid-cols-11 gap-2 justify-items-center">
              {filteredSkills.map((sk) => renderSkillButton(sk))}
            </div>
          </div>
        )}
      </div>

      {/* Compact Passive (Tâm pháp bị động) strip for Story Mode */}
      {storyMode && (passiveId || (unlockedPassives && unlockedPassives.length > 0)) && (
        <div className="border border-[#CFC3AA] bg-[#FAF6EC] rounded-[4px] shadow-[0_2px_8px_rgba(36,31,24,0.04)] p-3 space-y-2">
          <div className="flex items-center justify-between gap-2 border-b border-[#CFC3AA]/60 pb-1.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-steel">
              Tâm pháp bị động
            </h4>
            {unlockedPassives && unlockedPassives.length > 0 && (
              <span className="font-mono-tab text-[11px] text-[#5B5244]">
                {unlockedPassives.length} đã lĩnh ngộ
              </span>
            )}
          </div>
          {passiveId && PASSIVE_MAP[passiveId] ? (
            <div className="p-2.5 rounded-[3px] bg-[#F4EFE2] border border-[#E3DAC5] text-xs space-y-0.5">
              <div className="font-semibold text-[#241F18]">
                {PASSIVE_MAP[passiveId].viName}
              </div>
              <p className="text-[11px] text-[#5B5244] leading-relaxed">
                {PASSIVE_MAP[passiveId].effectText}
              </p>
            </div>
          ) : (
            <p className="text-xs text-[#5B5244]">Chưa trang bị tâm pháp nào.</p>
          )}
          {unlockedPassives && unlockedPassives.length > 1 && onSelectPassive && (
            <div className="flex flex-wrap gap-1.5">
              {unlockedPassives.map((pid) => {
                const p = PASSIVE_MAP[pid];
                if (!p) return null;
                const active = passiveId === pid;
                return (
                  <button
                    key={pid}
                    type="button"
                    onClick={() => onSelectPassive(pid)}
                    className={`px-2.5 py-1 rounded-[3px] border text-xs cursor-pointer transition-colors ${
                      active
                        ? 'bg-steel/14 border-steel text-[#241F18] font-semibold'
                        : 'bg-[#F4EFE2] border-[#CFC3AA] hover:border-steel/60 text-[#5B5244] hover:text-[#241F18]'
                    }`}
                  >
                    {p.viName}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Details Modal with Full Backdrop: Click outside anywhere or press Esc to close */}
      {inspectedSkill && inspectedParams && inspectedBase && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Chi tiết kỹ năng ${inspectedSkill.viName}`}
          onClick={() => setInspectedSkillId(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#241F18]/50 backdrop-blur-[2px] p-3 sm:p-4 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[460px] my-auto bg-[#FAF6EC] border border-gold/70 rounded-[4px] shadow-[0_20px_50px_rgba(36,31,24,0.35)] p-4 sm:p-5 space-y-3.5 max-h-[90vh] overflow-y-auto"
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-3 border-b border-[#CFC3AA] pb-3">
              <div className="flex items-center gap-3 min-w-0">
                <SkillIcon
                  id={inspectedSkill.id}
                  name={inspectedSkill.viName}
                  category={inspectedSkill.category}
                  size={46}
                  className="shrink-0"
                />
                <div className="min-w-0">
                  <h3 className="font-display text-base sm:text-lg font-bold text-[#241F18] leading-tight truncate">
                    {inspectedSkill.viName}
                  </h3>
                  <p className="text-xs text-[#5B5244] mt-0.5">
                    {inspectedSkill.name} ·{' '}
                    <span
                      style={{ color: CATEGORY_META[inspectedSkill.category].inkColor }}
                      className="font-semibold"
                    >
                      {CATEGORY_META[inspectedSkill.category].label}
                    </span>
                    {inspectedEquippedIdx !== -1 && (
                      <span className="text-[#255436] font-semibold">
                        {' '}· Đang ở Ô {inspectedEquippedIdx + 1}
                      </span>
                    )}
                    {inspectedLocked && (
                      <span className="text-[#8F2424] font-semibold">
                        {' '}· {storyMode ? 'Chưa lĩnh ngộ' : 'Đang khóa'}
                      </span>
                    )}
                    {inspectedModified && (
                      <span className="text-gold font-semibold"> · Đã tùy chỉnh</span>
                    )}
                  </p>
                </div>
              </div>

              {/* Close button (click outside also works) */}
              <button
                type="button"
                onClick={() => setInspectedSkillId(null)}
                aria-label="Đóng chi tiết kỹ năng"
                className="text-[#5B5244] hover:text-[#241F18] p-1 rounded-[2px] hover:bg-[#EFE9DA] cursor-pointer shrink-0 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Trigger & Description */}
            <div className="space-y-2 text-xs">
              <div className="flex items-baseline gap-1.5 flex-wrap">
                <span className="text-[#5B5244]">Kích hoạt:</span>
                <span className="text-gold font-semibold font-mono-tab">
                  {inspectedSkill.triggerLabel.replace(
                    /^\d+(\.\d+)?%/,
                    `${inspectedParams.procChance}%`
                  )}
                </span>
                {inspectedParams.maxUses > 0 ? (
                  <span className="text-[#5B5244]">
                    · tối đa {inspectedParams.maxUses} lần/trận
                  </span>
                ) : (
                  <span className="text-[#255436] font-medium">
                    · không giới hạn số lần
                  </span>
                )}
                {inspectedParams.cooldownSec > 0 && (
                  <span className="text-[#5B5244]">
                    · hồi {inspectedParams.cooldownSec}s
                  </span>
                )}
              </div>

              {storyMode && inspectedLocked && (
                <div className="text-xs text-[#8F2424] bg-[#8F2424]/10 p-2 rounded-[3px] border border-[#8F2424]/20 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 shrink-0" />
                  <span>Chưa lĩnh ngộ — tìm qua kỳ ngộ, bí cảnh hoặc thương hội để học.</span>
                </div>
              )}

              <p className="text-[#241F18] leading-relaxed bg-[#F4EFE2] p-2.5 rounded-[3px] border border-[#E3DAC5]">
                {inspectedSkill.effectSummary}
              </p>

              {inspectedSkill.limitation && (
                <div className="text-[11.5px] text-[#5B5244]">
                  <strong className="text-gold">Giới hạn: </strong>
                  {inspectedSkill.limitation}
                </div>
              )}

              {inspectedSkill.rawEffectNote && (
                <div className="text-[11.5px] text-[#5B5244]">
                  <strong className="text-[#241F18]">Ghi chú: </strong>
                  {inspectedSkill.rawEffectNote}
                </div>
              )}

              {/* Effect Preview Button */}
              {hasSkillEffect(inspectedSkill.id) && (
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => setPreviewSkillId(inspectedSkill.id)}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-[3px] bg-gold text-[#FAF6EC] hover:bg-gold-hover cursor-pointer transition-colors shadow-xs"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Xem diễn họa hiệu ứng (Preview)</span>
                  </button>
                </div>
              )}
            </div>

            {/* Quick Assign / Unequip to any of the 6 slots */}
            <div className="space-y-2 border-t border-[#CFC3AA] pt-3">
              <div className="flex items-center justify-between text-xs font-semibold text-[#241F18]">
                <span>
                  {inspectedEquippedIdx !== -1
                    ? `Đang gắn ở Ô ${inspectedEquippedIdx + 1}. Chọn ô để đổi:`
                    : 'Gắn kỹ năng này vào ô:'}
                </span>
                {inspectedEquippedIdx !== -1 && (
                  <button
                    type="button"
                    onClick={() => handleAssignSlot(inspectedEquippedIdx, null)}
                    className="text-xs text-[#8F2424] font-medium hover:underline cursor-pointer"
                  >
                    Gỡ khỏi Ô {inspectedEquippedIdx + 1}
                  </button>
                )}
              </div>

              <div className="grid grid-cols-6 gap-1.5">
                {currentBuild.slots.map((slotSkillId, idx) => {
                  const isSameSkill = slotSkillId === inspectedSkill.id;
                  const isCurrentEditing = editingSlotIndex === idx;

                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={inspectedLocked}
                      onClick={() => {
                        setEditingSlotIndex(idx);
                        handleAssignSlot(idx, inspectedSkill.id);
                      }}
                      className={`py-1.5 px-1 rounded-[3px] border text-center transition-colors cursor-pointer text-xs ${
                        isSameSkill
                          ? 'border-[#2D6340] bg-[#2D6340]/15 text-[#255436] font-bold'
                          : isCurrentEditing
                            ? 'border-gold bg-gold/14 text-gold font-semibold'
                            : 'border-[#CFC3AA] bg-[#F4EFE2] text-[#5B5244] hover:border-gold hover:text-[#241F18]'
                      } disabled:opacity-40 disabled:cursor-not-allowed`}
                    >
                      Ô {idx + 1}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Live Parameter Tuner (Workbench mode only) */}
            {!storyMode && (
              <div className="space-y-2 border-t border-[#CFC3AA] pt-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#241F18]">
                    Tùy chỉnh thông số ({baseMode === 'raw' ? 'Gốc Wiki' : 'Cân bằng v2'})
                  </span>
                  {inspectedModified && (
                    <button
                      type="button"
                      onClick={() => onResetSkill?.(inspectedSkill.id)}
                      className="inline-flex items-center gap-1 text-[11px] text-gold font-medium hover:underline cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Khôi phục gốc</span>
                    </button>
                  )}
                </div>

                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {inspectedVisibleFields.map((field) => {
                    const meta = PARAM_LABELS[field];
                    const val = inspectedParams[field];
                    const baseVal = inspectedBase[field];
                    const changed = val !== baseVal;

                    return (
                      <div key={field} className="space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className={changed ? 'text-gold font-medium' : 'text-[#5B5244]'}>
                            {meta.label}
                          </span>
                          <div className="flex items-center gap-1.5 font-mono-tab">
                            {changed && (
                              <span className="text-[10px] text-[#756A59] line-through">
                                {baseVal}
                              </span>
                            )}
                            <input
                              type="number"
                              min={meta.min}
                              max={meta.max}
                              step={meta.step}
                              value={val}
                              disabled={inspectedLocked}
                              onChange={(e) => {
                                const n = Number(e.target.value);
                                if (Number.isFinite(n)) {
                                  onChangeParam?.(
                                    inspectedSkill.id,
                                    field,
                                    Math.max(meta.min, Math.min(meta.max, n))
                                  );
                                }
                              }}
                              className="w-16 px-1.5 py-0.5 text-right text-[11px] bg-[#F4EFE2] border border-[#CFC3AA] rounded-[2px] text-[#241F18] focus:outline-none focus:border-gold disabled:opacity-50"
                            />
                            <span className="text-[10px] text-[#5B5244] w-6">{meta.unit}</span>
                          </div>
                        </div>
                        <input
                          type="range"
                          min={meta.min}
                          max={meta.max}
                          step={meta.step}
                          value={val}
                          disabled={inspectedLocked}
                          onChange={(e) =>
                            onChangeParam?.(inspectedSkill.id, field, Number(e.target.value))
                          }
                          className="ink-slider w-full cursor-pointer disabled:opacity-40"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Animation Preview Modal */}
      {previewSkillId && SKILL_MAP[previewSkillId] && (
        <SkillEffectPreviewModal
          skill={SKILL_MAP[previewSkillId]}
          onClose={() => setPreviewSkillId(null)}
        />
      )}
    </div>
  );
};
