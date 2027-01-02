import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  Copy,
  Download,
  FlaskConical,
  Lock,
  RotateCcw,
  Search,
  Shield,
  Sparkles,
  Swords,
  Trash2,
  X,
} from 'lucide-react';
import {
  PET_CATEGORY_META,
  PET_CATEGORY_ORDER,
  PET_FORM_LABELS,
  PET_QUALITY_META,
  PET_QUALITY_ORDER,
  PET_SKILL_MAP,
  PET_SKILLS,
  PET_SPECIES_MAP,
  PET_TIER_LABELS,
} from '../../data/pets';
import { BuildConfig, FormulaRules, SkillOverrides } from '../../types/game';
import {
  PetAutoTuneResult,
  PetBalanceScales,
  PetCategory,
  PetFeedPillTier,
  PetInstance,
  PetQuality,
  PetSkillGroup,
  PetSkillOverrides,
  PetSkillTier,
  ResolvedPetLoadout,
} from '../../types/pet';
import {
  feedPetForRandomSkill,
  generatePetsMarkdown,
  getEvolutionForm,
  getFormName,
  isSkillLegalForPet,
  resolvePetLoadout,
} from '../../engine/petResolver';
import { PetABSimResult, runPetABSimulation, runPetAutoTune } from '../../../cores/fine-tunes/petAutotune';
import { PET_CLAN_ART, PetIcon, PetSprite } from '../../data/petIcons';
import { PetSkillIcon } from '../../data/petSkillIcons';
import { PetSkillDef } from '../../types/pet';
import { PetBlockPreviewModal } from './PetBlockPreviewModal';

interface PetsViewProps {
  roster: PetInstance[];
  activePetId: string | null;
  selectedPetId: string;
  onSelectPetId: (id: string) => void;
  onSetActivePetId: (id: string | null) => void;
  onUpdatePet: (pet: PetInstance) => void;
  petOverrides: PetSkillOverrides;
  balanceScales: PetBalanceScales;
  onApplyAutoTuneResult?: (result: PetAutoTuneResult) => void;
  autoTuneResult?: PetAutoTuneResult | null;
  hasRollback?: boolean;
  onRollbackAutoTune?: () => void;
  playerBuild?: BuildConfig;
  bossBuild?: BuildConfig;
  baseMode?: 'raw' | 'balanced';
  skillOverrides?: SkillOverrides;
  rules?: FormulaRules;
  /** When true, adapts the exact Mộng Đạo Giới UI/UX for the main Story Mode run (hides A/B & Auto-Tune dev sub-tabs). */
  storyMode?: boolean;
}

type PetSubTab = 'manage' | 'ab' | 'autotune';

const GROUP_LABELS: Record<PetSkillGroup, string> = {
  aura: 'Hào Quang',
  parasitic: 'Ký Sinh',
  aid: 'Trợ Chiến',
  passive: 'Bị Động',
};

const PET_SKILL_GROUPS: PetSkillGroup[] = ['aura', 'parasitic', 'aid', 'passive'];

function getSkillCategoryLabel(sk: PetSkillDef): string {
  if (sk.allowedSpecies && sk.allowedSpecies.length > 0) {
    return sk.allowedSpecies
      .map((id) => PET_SPECIES_MAP[id]?.name || id)
      .join(' / ');
  }
  if (sk.category === 'all') return 'Tất cả';
  return PET_CATEGORY_META[sk.category].label;
}

function getEffectiveCondition(sk: PetSkillDef): string {
  if (sk.group === 'aura') {
    return 'Học trước để kích hoạt Ký Sinh cùng hệ (nhiều Hào Quang chỉ lấy bậc cao nhất).';
  }
  if (sk.requiresAuraId === 'ANY_AURA') {
    return 'Kích hoạt khi có bất kỳ Hào Quang nào.';
  }
  if (sk.requiresAuraId) {
    const auraName = PET_SKILL_MAP[sk.requiresAuraId]?.viName || sk.requiresAuraId;
    return `Cần có ${auraName} ở ô đang mở.`;
  }
  if (sk.requiresSkillId) {
    const reqName = PET_SKILL_MAP[sk.requiresSkillId]?.viName || sk.requiresSkillId;
    return `Cần có ${reqName} ở ô đang mở.`;
  }
  return 'Kích hoạt ngay khi gắn vào ô mở.';
}

export const PetsView: React.FC<PetsViewProps> = ({
  roster,
  activePetId,
  selectedPetId,
  onSelectPetId,
  onSetActivePetId,
  onUpdatePet,
  petOverrides,
  balanceScales,
  onApplyAutoTuneResult,
  autoTuneResult = null,
  hasRollback = false,
  onRollbackAutoTune,
  playerBuild,
  bossBuild,
  baseMode = 'balanced',
  skillOverrides = {},
  rules,
  storyMode = false,
}) => {
  const [subTab, setSubTab] = useState<PetSubTab>('manage');
  const [categoryFilter, setCategoryFilter] = useState<PetCategory | 'all'>('all');
  const [skillGroupFilter, setSkillGroupFilter] = useState<PetSkillGroup | 'all'>('all');
  const [skillSearch, setSkillSearch] = useState('');
  const [editingSlotIndex, setEditingSlotIndex] = useState<number>(0);
  const [pickerTier, setPickerTier] = useState<PetSkillTier>(1);
  const [toastSkillId, setToastSkillId] = useState<string | null>(null);
  const [showSearch, setShowSearch] = useState(false);
  const [displayMode, setDisplayMode] = useState<'columns' | 'grid'>('grid');
  const [showConfig, setShowConfig] = useState(false);
  const [feedLog, setFeedLog] = useState<string[]>([]);
  const [abIterations, setAbIterations] = useState<number>(60);
  const [abResult, setAbResult] = useState<PetABSimResult | null>(null);
  const [copiedMd, setCopiedMd] = useState(false);
  const [showBlockPreview, setShowBlockPreview] = useState(false);

  // Escape key closes skill modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setToastSkillId(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const toastSkill = toastSkillId ? PET_SKILL_MAP[toastSkillId] || null : null;

  const selectedPet = useMemo(
    () => roster.find((p) => p.speciesId === selectedPetId) || roster[0],
    [roster, selectedPetId]
  );

  const activeSubTab: PetSubTab = storyMode ? 'manage' : subTab;

  const resolved: ResolvedPetLoadout = useMemo(
    () => resolvePetLoadout(selectedPet, petOverrides, balanceScales),
    [selectedPet, petOverrides, balanceScales]
  );

  const q = skillSearch.trim().toLowerCase();

  const filteredSkills = useMemo(() => {
    return PET_SKILLS.filter((sk) => {
      if (skillGroupFilter !== 'all' && sk.group !== skillGroupFilter) return false;
      if (categoryFilter !== 'all' && sk.category !== 'all' && sk.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        sk.viName.toLowerCase().includes(q) ||
        sk.rawName.toLowerCase().includes(q) ||
        sk.id.toLowerCase().includes(q) ||
        sk.summary.toLowerCase().includes(q) ||
        GROUP_LABELS[sk.group].toLowerCase().includes(q)
      );
    });
  }, [skillGroupFilter, categoryFilter, q]);

  // Grouped by 4 primary skill groups: Aura, Parasitic, Aid, Passive
  const groupedSkills = useMemo(() => {
    return PET_SKILL_GROUPS.map((group) => ({
      group,
      label: GROUP_LABELS[group],
      items: filteredSkills.filter((sk) => sk.group === group),
    })).filter((g) => g.items.length > 0);
  }, [filteredSkills]);

  const handleEnhanceChange = (val: number) => {
    onUpdatePet({ ...selectedPet, enhanceLevel: Math.max(0, Math.min(18, val)) });
  };

  const handleQualityChange = (q: PetQuality) => {
    onUpdatePet({ ...selectedPet, quality: q });
  };

  const handleBaseOpenSlotsChange = (val: 1 | 2 | 3) => {
    onUpdatePet({ ...selectedPet, baseOpenSlots: val });
  };

  const handleAssignSkill = (slotIdx: number, skillId: string | null, tier: PetSkillTier) => {
    const nextSlots = selectedPet.slots.map((s, idx) =>
      idx === slotIdx ? { skillId, tier } : { ...s }
    );
    onUpdatePet({ ...selectedPet, slots: nextSlots });
  };

  const handleClearAllSlots = () => {
    const nextSlots = selectedPet.slots.map(() => ({ skillId: null, tier: 1 as PetSkillTier }));
    onUpdatePet({ ...selectedPet, slots: nextSlots });
  };

  const handleFeed = (pill: PetFeedPillTier) => {
    const { updatedPet, result } = feedPetForRandomSkill(selectedPet, pill);
    onUpdatePet(updatedPet);
    const pillLabel = pill === 'high' ? 'Thượng Phẩm' : pill === 'mid' ? 'Trung Phẩm' : 'Hạ Phẩm';
    setFeedLog((prev) => [`[${pillLabel}] ${result.message}`, ...prev.slice(0, 5)]);
  };

  const handleRunAB = () => {
    if (!playerBuild || !bossBuild || !rules) return;
    const res = runPetABSimulation(
      playerBuild,
      bossBuild,
      baseMode,
      skillOverrides,
      rules,
      resolved,
      abIterations
    );
    setAbResult(res);
  };

  const handleRunAutoTune = () => {
    if (!bossBuild || !rules || !onApplyAutoTuneResult) return;
    const res = runPetAutoTune(
      bossBuild,
      baseMode,
      skillOverrides,
      rules,
      balanceScales,
      petOverrides,
      6,
      50
    );
    onApplyAutoTuneResult(res);
  };

  const buildMdOutput = () =>
    generatePetsMarkdown(
      petOverrides,
      balanceScales,
      autoTuneResult?.finalRows,
      autoTuneResult?.changes
    );

  const handleCopyMd = async () => {
    try {
      await navigator.clipboard.writeText(buildMdOutput());
      setCopiedMd(true);
      window.setTimeout(() => setCopiedMd(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleDownloadMd = () => {
    const blob = new Blob([buildMdOutput()], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'PETS_balanced.md';
    a.click();
    URL.revokeObjectURL(url);
  };

  const isEquipped = activePetId === selectedPet.speciesId;
  const fStats = resolved.flatStatBonuses;
  const pStats = resolved.pctStatBonuses;

  const renderPetSkillButton = (sk: PetSkillDef) => {
    const legal = isSkillLegalForPet(sk, selectedPet.speciesId);
    const eqIdx = selectedPet.slots.findIndex((sl) => sl.skillId === sk.id);
    const isInspected = toastSkillId === sk.id;

    return (
      <button
        key={sk.id}
        type="button"
        onClick={() => setToastSkillId(sk.id)}
        onDoubleClick={() => {
          setToastSkillId(sk.id);
          handleAssignSkill(editingSlotIndex, sk.id, pickerTier);
        }}
        title={`${sk.viName} (${sk.rawName})\n• Nhóm: ${GROUP_LABELS[sk.group]}\n• Bấm xem chi tiết\n• Bấm đúp để gán vào Ô ${editingSlotIndex + 1}`}
        className={`group relative flex items-center justify-center p-1.5 rounded-[4px] border transition-all cursor-pointer ${
          isInspected
            ? 'border-gold bg-gold/16 ring-2 ring-gold/80 shadow-sm scale-105'
            : eqIdx !== -1
              ? 'border-[#2D6340] bg-[#2D6340]/14 hover:bg-[#2D6340]/20 shadow-2xs'
              : legal.legal
                ? 'border-[#CFC3AA] bg-[#FAF6EC] hover:border-gold/70 hover:bg-[#EFE9DA] hover:scale-105'
                : 'border-[#CFC3AA]/70 bg-[#ECE5D5]/60 opacity-60 hover:opacity-90'
        }`}
      >
        {eqIdx !== -1 && (
          <span className="absolute -top-1.5 -left-1.5 font-mono-tab text-[8.5px] font-bold bg-[#255436] text-[#FAF6EC] px-1 rounded-[2px] leading-tight shadow-xs z-10">
            Ô{eqIdx + 1}
          </span>
        )}

        {!legal.legal && eqIdx === -1 && (
          <span className="absolute -top-1.5 -right-1.5 text-[8px] font-bold bg-[#8F2424] text-[#FAF6EC] px-1 rounded-[2px] leading-tight shadow-xs z-10">
            Khác
          </span>
        )}

        <PetSkillIcon
          skillId={sk.id}
          name={sk.viName}
          category={sk.category}
          group={sk.group}
          size={34}
          className="shrink-0"
        />
      </button>
    );
  };

  return (
    <div className="space-y-4">
      {/* Top Toolbar (Compact companion switcher & sub-tabs) */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#CFC3AA] pb-3">
        <div className="flex flex-wrap items-center gap-2">
          {/* Sub-tab pills (Workbench mode only) */}
          {!storyMode && (
            <div className="flex items-center gap-1 border border-[#CFC3AA] bg-[#EFE9DA] p-0.5 rounded-[3px]">
              {(
                [
                  { id: 'manage', label: 'Quản lý Linh Thú' },
                  { id: 'ab', label: 'Đấu thử A/B' },
                  { id: 'autotune', label: 'Auto-Tune' },
                ] as { id: PetSubTab; label: string }[]
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSubTab(t.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-[2px] whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    activeSubTab === t.id
                      ? 'bg-gold text-[#FAF6EC] font-semibold shadow-xs'
                      : 'text-[#5B5244] hover:text-[#241F18]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          )}

          {/* 20 Pet Selector Dropdown */}
          <div className="relative">
            <select
              aria-label="Chọn Linh Thú"
              value={selectedPet.speciesId}
              onChange={(e) => onSelectPetId(e.target.value)}
              className="text-xs bg-[#FAF6EC] border border-[#CFC3AA] text-[#241F18] py-1.5 pl-2.5 pr-7 rounded-[3px] font-medium cursor-pointer focus:outline-none focus:border-gold appearance-none"
            >
              {roster.map((p) => {
                const sp = PET_SPECIES_MAP[p.speciesId];
                if (!sp) return null;
                const form = getEvolutionForm(p.enhanceLevel);
                const formName = getFormName(sp.id, form);
                const isAct = p.speciesId === activePetId;
                return (
                  <option key={p.speciesId} value={p.speciesId}>
                    {formName} (+{p.enhanceLevel}){isAct ? ' · Đang xuất chiến' : ''}
                  </option>
                );
              })}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-[#5B5244] absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          {/* Xuất chiến button */}
          <button
            type="button"
            onClick={() => onSetActivePetId(isEquipped ? null : selectedPet.speciesId)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-[3px] cursor-pointer whitespace-nowrap transition-colors shadow-xs ${
              isEquipped
                ? 'bg-[#2D6340] text-[#FAF6EC] hover:bg-[#255436]'
                : 'bg-gold text-[#FAF6EC] hover:bg-gold-hover'
            }`}
          >
            {isEquipped ? 'Đang xuất chiến (Gỡ)' : 'Chọn xuất chiến'}
          </button>
        </div>

        <div className="flex items-center gap-2">
          {/* Toggle config / enhance drawer */}
          <button
            type="button"
            onClick={() => setShowConfig((c) => !c)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-[3px] border cursor-pointer transition-colors ${
              showConfig
                ? 'border-gold bg-gold/12 text-gold font-semibold'
                : 'border-[#CFC3AA] bg-[#FAF6EC] text-[#5B5244] hover:text-[#241F18]'
            }`}
          >
            <span>{showConfig ? 'Thu gọn chỉ số' : 'Cường hóa & Chỉ số'}</span>
          </button>

          {/* Search/filter toggle */}
          <button
            type="button"
            onClick={() => setShowSearch((s) => !s)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-[3px] border cursor-pointer transition-colors ${
              showSearch || skillSearch.trim() !== '' || skillGroupFilter !== 'all'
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
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#8F2424] hover:bg-[#8F2424]/10 rounded-[3px] border border-transparent hover:border-[#8F2424]/30 cursor-pointer transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Xóa 6 ô</span>
          </button>
        </div>
      </div>

      {activeSubTab === 'manage' && (
        <div className="space-y-4">
          {/* Compact Pet Header Card (Inline sprite, stats and evolution slider when expanded) */}
          <div className="relative border border-[#CBBFA5] bg-[#FAF6EC] rounded-[4px] shadow-[0_2px_8px_rgba(36,31,24,0.05)] p-3 sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="relative flex items-center justify-center w-12 h-12 rounded-[4px] shrink-0 overflow-hidden"
                  style={{
                    backgroundColor: PET_CLAN_ART[resolved.species.category].frameBg,
                    backgroundImage: `radial-gradient(circle at 50% 42%, #FAF6EC 0%, ${PET_CLAN_ART[resolved.species.category].frameBg} 64%, ${PET_CLAN_ART[resolved.species.category].wash} 100%)`,
                    border: `1px solid ${resolved.form === 3 ? '#8A630B' : resolved.form === 2 ? '#A17C28' : PET_CLAN_ART[resolved.species.category].border}`,
                    boxShadow: 'inset 0 0 0 1px rgba(250, 245, 233, 0.75)',
                  }}
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 48 48"
                    className="pointer-events-none absolute inset-0 w-full h-full"
                  >
                    <circle
                      cx="24"
                      cy="24"
                      r="18"
                      fill="none"
                      stroke={PET_CLAN_ART[resolved.species.category].ink}
                      strokeOpacity="0.18"
                      strokeWidth="0.9"
                      strokeDasharray="4 3"
                    />
                    {resolved.form >= 2 && (
                      <path
                        d="M3 9V3h6M45 9V3h-6M3 39v6h6M45 39v6h-6"
                        fill="none"
                        stroke={resolved.form === 3 ? '#8A630B' : '#A17C28'}
                        strokeOpacity="0.72"
                        strokeWidth="1.4"
                      />
                    )}
                  </svg>
                  <PetSprite
                    speciesId={resolved.species.id}
                    category={resolved.species.category}
                    form={resolved.form}
                    name={resolved.formName}
                    size={44}
                    className="relative z-10"
                  />
                </div>
                <div className="min-w-0">
                  <div className="flex items-baseline gap-2">
                    <span className="font-display text-base sm:text-lg font-bold text-[#241F18] truncate">
                      {resolved.formName}
                    </span>
                    <span className="font-mono-tab text-xs font-bold text-gold">
                      +{selectedPet.enhanceLevel}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#5B5244] mt-0.5 flex items-center gap-1.5 flex-wrap">
                    <span className="inline-flex items-center gap-1 font-medium" style={{ color: PET_CLAN_ART[resolved.species.category].ink }}>
                      <span
                        aria-hidden="true"
                        className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-[1.5px] bg-[#B84239] text-[#FAF5E9] font-display text-[8.5px] font-bold leading-none"
                      >
                        {PET_CLAN_ART[resolved.species.category].monogram}
                      </span>
                      {PET_CATEGORY_META[resolved.species.category].label}
                    </span>
                    <span>·</span>
                    <span>{PET_FORM_LABELS[resolved.form]}</span>
                    <span>·</span>
                    <span className="font-mono-tab">Mở {resolved.openSlots}/6 ô</span>
                  </div>
                </div>
              </div>

              {/* Feed Pills & Preview compact actions */}
              <div className="flex flex-wrap items-center gap-1.5">
                {!storyMode && (
                  <button
                    type="button"
                    onClick={() => setShowBlockPreview(true)}
                    title="Xem thử hiệu ứng Trợ Chiến Đỡ Đòn của linh thú"
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-semibold border border-[#B84239]/45 bg-[#B84239]/10 text-[#9B2F27] hover:bg-[#B84239]/18 hover:border-[#B84239] rounded-[2px] cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                  >
                    <Shield className="w-3 h-3 shrink-0" />
                    Preview Đỡ Đòn
                  </button>
                )}
                <span className="text-[11px] text-[#5B5244]">Nuôi đan:</span>
                {(
                  [
                    { id: 'low', label: 'Hạ' },
                    { id: 'mid', label: 'Trung' },
                    { id: 'high', label: 'Thượng' },
                  ] as { id: PetFeedPillTier; label: string }[]
                ).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleFeed(p.id)}
                    className="px-2 py-0.5 text-xs border border-[#CFC3AA] bg-[#F4EFE2] text-[#241F18] hover:border-gold hover:bg-[#ECE5D5] rounded-[2px] cursor-pointer font-medium whitespace-nowrap transition-colors"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Expandable Evolution & Stats Details */}
            {showConfig && (
              <div className="mt-3 pt-3 border-t border-[#CFC3AA] space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#5B5244]">Cường hóa (+{selectedPet.enhanceLevel}/18)</span>
                      <span className="font-mono-tab text-gold font-semibold">
                        {PET_FORM_LABELS[resolved.form]}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={18}
                      step={1}
                      value={selectedPet.enhanceLevel}
                      onChange={(e) => handleEnhanceChange(Number(e.target.value))}
                      className="ink-slider w-full cursor-pointer"
                    />
                  </div>

                  <div className="space-y-1">
                    <span className="text-xs text-[#5B5244] block">Phẩm chất</span>
                    <div className="flex gap-1">
                      {PET_QUALITY_ORDER.map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => handleQualityChange(q)}
                          className={`flex-1 py-1 text-xs rounded-[2px] border cursor-pointer ${
                            selectedPet.quality === q
                              ? 'border-gold bg-gold/14 text-[#241F18] font-bold'
                              : 'border-[#CFC3AA] text-[#5B5244] hover:text-[#241F18]'
                          }`}
                        >
                          {PET_QUALITY_META[q].label.replace(' Phẩm', '')}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <span className="text-xs text-[#5B5244] block">Ô mở gốc</span>
                    <div className="flex gap-1">
                      {([1, 2, 3] as const).map((cnt) => (
                        <button
                          key={cnt}
                          type="button"
                          onClick={() => handleBaseOpenSlotsChange(cnt)}
                          className={`flex-1 py-1 text-xs rounded-[2px] border font-mono-tab cursor-pointer ${
                            selectedPet.baseOpenSlots === cnt
                              ? 'border-gold bg-gold/14 text-[#241F18] font-bold'
                              : 'border-[#CFC3AA] text-[#5B5244] hover:text-[#241F18]'
                          }`}
                        >
                          {cnt} ô
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Stat summary strip */}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#5B5244] border-t border-[#E3DAC5] pt-2 font-mono-tab">
                  <span>HP: <strong className="text-[#241F18]">+{fStats.maxHp || 0}</strong></span>
                  <span>Công: <strong className="text-[#241F18]">+{fStats.atkMin || 0}–{fStats.atkMax || 0}</strong></span>
                  <span>Giáp: <strong className="text-[#241F18]">+{fStats.armor || 0}</strong></span>
                  <span>Né/Chặn: <strong className="text-[#241F18]">+{fStats.dodgePct || 0}% / +{fStats.blockPct || 0}%</strong></span>
                  <span>Bạo: <strong className="text-[#241F18]">+{fStats.critPct || 0}%</strong></span>
                </div>

                {feedLog.length > 0 && (
                  <div className="text-[11px] text-[#5B5244] space-y-0.5 border-t border-[#E3DAC5] pt-1.5 font-mono-tab">
                    {feedLog.map((line, i) => (
                      <div key={i}>{line}</div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 6 Pet Skill Slots (1 Single horizontal row, icon only) */}
          <div className="border border-[#CBBFA5] bg-[#FAF6EC] rounded-[4px] shadow-[inset_0_0_0_1px_rgba(250,245,233,0.7),0_2px_8px_rgba(36,31,24,0.04)] p-2.5 sm:p-3">
            <div className="grid grid-cols-6 gap-2 sm:gap-3">
              {resolved.slotStatuses.map((st) => {
                const def = st.skillId ? PET_SKILL_MAP[st.skillId] : undefined;
                const isSelected = editingSlotIndex === st.slotIndex;

                return (
                  <button
                    key={st.slotIndex}
                    type="button"
                    disabled={st.isLocked}
                    onClick={() => {
                      if (st.isLocked) return;
                      setEditingSlotIndex(st.slotIndex);
                      if (def) {
                        setPickerTier(st.tier);
                        setToastSkillId(def.id);
                      }
                    }}
                    title={
                      st.isLocked
                        ? `Ô ${st.slotIndex + 1}: ${st.reason || 'Đang khóa'}`
                        : def
                          ? `Ô ${st.slotIndex + 1}: ${def.viName} (${PET_TIER_LABELS[st.tier]})\n• Bấm xem chi tiết`
                          : `Ô ${st.slotIndex + 1}: Trống — Chọn ô này để gán kỹ năng`
                    }
                    className={`relative flex items-center justify-center h-14 sm:h-16 rounded-[4px] border transition-all cursor-pointer ${
                      st.isLocked
                        ? 'border-[#CFC3AA]/70 bg-[#ECE5D5]/60 opacity-60 cursor-not-allowed'
                        : isSelected
                          ? 'border-gold bg-gold/14 ring-2 ring-gold/70 shadow-sm'
                          : 'border-[#CBBFA5] bg-[#F4EFE2] hover:border-gold/60 hover:bg-[#ECE5D5]'
                    }`}
                  >
                    {/* Slot index indicator */}
                    <span
                      className={`absolute top-1 left-1.5 font-mono-tab text-[10px] font-semibold leading-none ${
                        isSelected ? 'text-gold' : 'text-[#756A59]'
                      }`}
                    >
                      {st.slotIndex + 1}
                    </span>

                    {/* Tier vermilion seal badge if filled */}
                    {def && (
                      <span className="absolute -top-1.5 -right-1 font-mono-tab text-[8.5px] font-bold bg-[#B84239] text-[#FAF5E9] border border-[#FAF5E9]/60 px-1 rounded-[2px] leading-tight shadow-xs z-10">
                        {PET_TIER_LABELS[st.tier]}
                      </span>
                    )}

                    {def ? (
                      <PetSkillIcon
                        skillId={def.id}
                        name={def.viName}
                        category={def.category}
                        group={def.group}
                        size={36}
                        className="shrink-0"
                      />
                    ) : st.isLocked ? (
                      <Lock className="w-3.5 h-3.5 text-[#8F2424]" />
                    ) : (
                      <span className="text-xs text-[#9B8F7D] font-mono-tab select-none">
                        +
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Collapsible Search and Filter Bar */}
          {showSearch && (
            <div className="space-y-3 p-3 sm:p-4 border border-[#CFC3AA] bg-[#ECE5D5]/80 rounded-[4px] shadow-xs">
              <div className="relative w-full">
                <Search className="w-4 h-4 text-[#5B5244] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={skillSearch}
                  onChange={(e) => setSkillSearch(e.target.value)}
                  placeholder="Tìm kỹ năng linh thú theo tên Việt, tên Anh hoặc công dụng..."
                  className="w-full pl-9 pr-8 py-2 text-xs sm:text-sm bg-[#FAF6EC] border border-[#CFC3AA] rounded-[3px] text-[#241F18] placeholder:text-[#756A59] focus:outline-none focus:border-gold"
                />
                {skillSearch && (
                  <button
                    type="button"
                    onClick={() => setSkillSearch('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#5B5244] hover:text-[#241F18] p-0.5 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSkillGroupFilter('all')}
                  className={`px-2.5 py-1 text-xs rounded-[3px] cursor-pointer whitespace-nowrap transition-colors ${
                    skillGroupFilter === 'all'
                      ? 'bg-gold text-[#FAF6EC] font-semibold shadow-xs'
                      : 'bg-[#FAF6EC] text-[#5B5244] hover:text-[#241F18] border border-[#CFC3AA]'
                  }`}
                >
                  Tất cả
                </button>

                {PET_SKILL_GROUPS.map((grp) => (
                  <button
                    key={grp}
                    type="button"
                    onClick={() => setSkillGroupFilter(grp)}
                    className={`px-2.5 py-1 text-xs rounded-[3px] cursor-pointer whitespace-nowrap transition-colors ${
                      skillGroupFilter === grp
                        ? 'bg-[#241F18] text-[#FAF6EC] font-semibold shadow-xs'
                        : 'bg-[#FAF6EC] text-[#5B5244] hover:text-[#241F18] border border-[#CFC3AA]'
                    }`}
                  >
                    {GROUP_LABELS[grp]}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 70 Pet Skills Board — Space-Efficient Multi-Column & Dense Grid */}
          <div className="border border-[#CFC3AA] bg-[#FAF6EC] rounded-[4px] shadow-[0_2px_8px_rgba(36,31,24,0.04)] p-2.5 sm:p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#CFC3AA]/60">
              {/* Quick Group Filter Chips */}
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSkillGroupFilter('all')}
                  className={`px-2.5 py-1 text-xs rounded-[3px] cursor-pointer whitespace-nowrap transition-colors ${
                    skillGroupFilter === 'all'
                      ? 'bg-gold text-[#FAF6EC] font-semibold shadow-xs'
                      : 'bg-[#FAF6EC] text-[#5B5244] hover:text-[#241F18] border border-[#CFC3AA]'
                  }`}
                >
                  Tất cả
                </button>
                {PET_SKILL_GROUPS.map((grp) => (
                  <button
                    key={grp}
                    type="button"
                    onClick={() => setSkillGroupFilter(skillGroupFilter === grp ? 'all' : grp)}
                    className={`px-2.5 py-1 text-xs rounded-[3px] cursor-pointer whitespace-nowrap transition-colors ${
                      skillGroupFilter === grp
                        ? 'bg-[#241F18] text-[#FAF6EC] font-semibold shadow-xs'
                        : 'bg-[#FAF6EC] text-[#5B5244] hover:text-[#241F18] border border-[#CFC3AA]'
                    }`}
                  >
                    {GROUP_LABELS[grp]}
                  </button>
                ))}
              </div>

              {/* View Switcher: Lưới Gộp (Default) vs Phân Nhóm */}
              <div className="flex items-center gap-1 border border-[#CFC3AA] bg-[#EFE9DA] p-0.5 rounded-[3px] shrink-0">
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
              </div>
            </div>

            {groupedSkills.length === 0 ? (
              <p className="text-xs text-[#5B5244] text-center py-6 rounded-[4px] border border-[#CFC3AA] bg-[#F4EFE2]">
                Không tìm thấy kỹ năng nào khớp với bộ lọc.
              </p>
            ) : displayMode === 'grid' ? (
              /* Unified dense grid — ideal for 70 skills without column height imbalance */
              <div className="p-3 rounded-[4px] border border-[#D5C9B1] bg-[#F7F3E9]">
                <div className="grid grid-cols-6 sm:grid-cols-8 md:grid-cols-10 lg:grid-cols-12 gap-2 justify-items-center">
                  {filteredSkills.map((sk) => renderPetSkillButton(sk))}
                </div>
              </div>
            ) : (
              /* Horizontal section grid: each group renders its own grid row(s), no empty space */
              <div className="space-y-3">
                {groupedSkills.map((g) => (
                  <div
                    key={g.group}
                    className="flex flex-col rounded-[4px] border border-[#D5C9B1] bg-[#F7F3E9] p-2.5 shadow-2xs hover:border-gold/50 transition-colors"
                  >
                    {/* Header without count */}
                    <div className="flex items-center gap-1.5 border-b border-[#E3DAC5] pb-1.5 mb-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-gold" />
                      <span className="text-xs font-bold text-[#241F18]">
                        {g.label}
                      </span>
                    </div>

                    {/* Fluid grid inside group row */}
                    <div className="grid grid-cols-6 sm:grid-cols-8 md:grid-cols-10 lg:grid-cols-12 gap-2 justify-items-center">
                      {g.items.map((sk) => renderPetSkillButton(sk))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Sub-tab: Đấu thử A/B */}
      {activeSubTab === 'ab' && playerBuild && bossBuild && (
        <div className="border border-[#CFC3AA] bg-[#FAF6EC] rounded-[4px] shadow-[0_2px_8px_rgba(36,31,24,0.04)] p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#CFC3AA] pb-3">
            <div>
              <h2 className="text-sm font-semibold text-[#241F18]">
                Đấu thử A/B: {playerBuild.name} vs {bossBuild.name}
              </h2>
              <p className="text-xs text-[#5B5244] mt-0.5">
                So sánh hiệu quả với {resolved.formName} (+{selectedPet.enhanceLevel},{' '}
                {resolved.activeSkills.length} chiêu kích hoạt)
              </p>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={abIterations}
                onChange={(e) => setAbIterations(Number(e.target.value))}
                className="px-2.5 py-1.5 text-xs bg-[#FAF6EC] border border-[#CFC3AA] rounded-[3px] text-[#241F18] focus:outline-none focus:border-gold"
              >
                <option value={30}>30 trận/bên</option>
                <option value={60}>60 trận/bên</option>
                <option value={120}>120 trận/bên</option>
              </select>
              <button
                type="button"
                onClick={handleRunAB}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-gold text-[#FAF6EC] hover:bg-gold-hover rounded-[3px] cursor-pointer whitespace-nowrap shrink-0 shadow-xs"
              >
                <Swords className="w-3.5 h-3.5" />
                Chạy đấu thử
              </button>
            </div>
          </div>

          {!abResult ? (
            <p className="text-xs text-[#5B5244] py-8 text-center">
              Nhấn Chạy đấu thử để đo chênh lệch tỉ lệ thắng và đóng góp thực tế của {resolved.formName}.
            </p>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="border border-[#CFC3AA] bg-[#ECE5D5] p-3 rounded-[3px]">
                  <span className="text-[11px] text-[#5B5244] block">Không Linh Thú</span>
                  <span className="font-mono-tab text-xl font-bold text-[#241F18]">{abResult.baseWinRatePct}%</span>
                  <span className="text-[11px] text-[#5B5244] block">TB {abResult.baseAvgDurationSec}s</span>
                </div>
                <div className="border border-[#CFC3AA] bg-[#ECE5D5] p-3 rounded-[3px]">
                  <span className="text-[11px] text-[#5B5244] block">Có {resolved.formName}</span>
                  <span className="font-mono-tab text-xl font-bold text-[#241F18]">{abResult.petWinRatePct}%</span>
                  <span className="text-[11px] text-[#5B5244] block">TB {abResult.petAvgDurationSec}s</span>
                </div>
                <div className="border border-[#CFC3AA] bg-[#ECE5D5] p-3 rounded-[3px]">
                  <span className="text-[11px] text-[#5B5244] block">Chênh lệch tỉ lệ thắng</span>
                  <span
                    className={`font-mono-tab text-xl font-bold ${
                      abResult.deltaWinRatePct > 18
                        ? 'text-[#8F2424]'
                        : abResult.deltaWinRatePct >= 8
                          ? 'text-[#255436]'
                          : 'text-gold'
                    }`}
                  >
                    {abResult.deltaWinRatePct >= 0 ? '+' : ''}
                    {abResult.deltaWinRatePct}%
                  </span>
                  <span className="text-[11px] text-[#5B5244] block">Mục tiêu +8% → +18%</span>
                </div>
                <div className="border border-[#CFC3AA] bg-[#ECE5D5] p-3 rounded-[3px]">
                  <span className="text-[11px] text-[#5B5244] block">Sát thương / Hồi / Chặn</span>
                  <span className="font-mono-tab text-sm font-semibold text-[#241F18] block mt-1">
                    {abResult.avgPetDamage} / {abResult.avgPetHeal} / {abResult.avgPetPrevented}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Sub-tab: Auto-Tune */}
      {activeSubTab === 'autotune' && (
        <div className="border border-[#CFC3AA] bg-[#FAF6EC] rounded-[4px] shadow-[0_2px_8px_rgba(36,31,24,0.04)] p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#CFC3AA] pb-3">
            <div>
              <h2 className="text-sm font-semibold text-[#241F18]">Auto-Tune Cân Bằng Linh Thú</h2>
              <p className="text-xs text-[#5B5244] mt-0.5">
                Mục tiêu cân bằng delta tỉ lệ thắng: +8% đến +18%
              </p>
            </div>
            <div className="flex items-center gap-2">
              {hasRollback && (
                <button
                  type="button"
                  onClick={onRollbackAutoTune}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border border-[#8F2424] text-[#8F2424] hover:bg-[#8F2424]/10 rounded-[3px] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Khôi phục trước Auto-Tune
                </button>
              )}
              <button
                type="button"
                onClick={handleRunAutoTune}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-gold text-[#FAF6EC] hover:bg-gold-hover rounded-[3px] cursor-pointer shadow-xs"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Chạy Auto-Tune (6 vòng)
              </button>
              <button
                type="button"
                onClick={handleCopyMd}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs border border-[#CFC3AA] bg-[#FAF6EC] text-[#241F18] hover:bg-[#EFE9DA] rounded-[3px] cursor-pointer"
              >
                {copiedMd ? <Check className="w-3.5 h-3.5 text-[#255436]" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedMd ? 'Đã sao chép' : 'Copy MD'}
              </button>
              <button
                type="button"
                onClick={handleDownloadMd}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs border border-[#CFC3AA] bg-[#FAF6EC] text-[#241F18] hover:bg-[#EFE9DA] rounded-[3px] cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Tải tệp
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Pet Skill Details Modal: Click outside or press Esc to dismiss */}
      {activeSubTab === 'manage' && toastSkill && (() => {
        const legal = isSkillLegalForPet(toastSkill, selectedPet.speciesId);
        const eqIdx = selectedPet.slots.findIndex((sl) => sl.skillId === toastSkill.id);

        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Chi tiết kỹ năng ${toastSkill.viName}`}
            onClick={() => setToastSkillId(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#241F18]/50 backdrop-blur-[2px] p-3 sm:p-4 overflow-y-auto"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-[450px] my-auto bg-[#FAF6EC] border border-gold/70 rounded-[4px] shadow-[0_20px_50px_rgba(36,31,24,0.35)] p-4 sm:p-5 space-y-3.5 max-h-[90vh] overflow-y-auto"
            >
              {/* Modal Header */}
              <div className="flex items-start justify-between gap-3 border-b border-[#CFC3AA] pb-3">
                <div className="flex items-center gap-3 min-w-0">
                  <PetSkillIcon
                    skillId={toastSkill.id}
                    name={toastSkill.viName}
                    category={toastSkill.category}
                    group={toastSkill.group}
                    size={46}
                    className="shrink-0"
                  />
                  <div className="min-w-0">
                    <h3 className="font-display text-base sm:text-lg font-bold text-[#241F18] leading-tight truncate">
                      {toastSkill.viName}
                    </h3>
                    <p className="text-xs text-[#5B5244] mt-0.5">
                      {toastSkill.rawName} ·{' '}
                      <span className="font-semibold text-gold">
                        {GROUP_LABELS[toastSkill.group]}
                      </span>
                      <span> · {getSkillCategoryLabel(toastSkill)}</span>
                      {eqIdx !== -1 && (
                        <span className="text-[#255436] font-semibold">
                          {' '}· Đang ở Ô {eqIdx + 1}
                        </span>
                      )}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setToastSkillId(null)}
                  aria-label="Đóng chi tiết kỹ năng"
                  className="text-[#5B5244] hover:text-[#241F18] p-1 rounded-[2px] hover:bg-[#EFE9DA] cursor-pointer shrink-0 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {!legal.legal && (
                <div className="text-xs text-[#8F2424] bg-[#8F2424]/10 p-2 rounded-[3px] border border-[#8F2424]/20">
                  {legal.reason || 'Kỹ năng này không tương thích với Linh Thú đang chọn.'}
                </div>
              )}

              {/* Summary and description */}
              <div className="space-y-2 text-xs">
                <p className="text-[#241F18] leading-relaxed bg-[#F4EFE2] p-2.5 rounded-[3px] border border-[#E3DAC5]">
                  {toastSkill.summary}
                </p>

                <div className="space-y-1 text-[#5B5244]">
                  <div>
                    <strong className="text-[#241F18]">Điều kiện:</strong>{' '}
                    {getEffectiveCondition(toastSkill)}
                  </div>
                  {toastSkill.tradeoffNote && (
                    <div className="text-gold">
                      <strong className="font-semibold">Đánh đổi:</strong> {toastSkill.tradeoffNote}
                    </div>
                  )}
                  {toastSkill.group !== 'passive' && (
                    <div className="font-mono-tab">
                      <strong className="font-sans text-[#241F18]">Giá trị bậc:</strong>{' '}
                      Sơ {toastSkill.effectValue.tier1} · Trung {toastSkill.effectValue.tier2} · Thượng {toastSkill.effectValue.tier3}
                      {toastSkill.procChance ? ` (Tỉ lệ: ${toastSkill.procChance}%)` : ''}
                    </div>
                  )}
                </div>
              </div>

              {/* Tier selector & Slot assignment */}
              <div className="space-y-2.5 border-t border-[#CFC3AA] pt-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#241F18]">Chọn bậc gắn:</span>
                  <div className="flex items-center gap-1">
                    {([1, 2, 3] as PetSkillTier[]).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setPickerTier(t)}
                        className={`px-2 py-0.5 text-xs rounded-[2px] border font-medium cursor-pointer transition-colors ${
                          pickerTier === t
                            ? 'border-gold bg-gold text-[#FAF6EC] font-semibold'
                            : 'border-[#CFC3AA] bg-[#F4EFE2] text-[#5B5244] hover:text-[#241F18]'
                        }`}
                      >
                        {PET_TIER_LABELS[t]}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs font-semibold text-[#241F18]">
                  <span>
                    {eqIdx !== -1
                      ? `Đang gắn ở Ô ${eqIdx + 1}. Chọn ô để đổi:`
                      : 'Gắn kỹ năng này vào ô:'}
                  </span>
                  {eqIdx !== -1 && (
                    <button
                      type="button"
                      onClick={() => handleAssignSkill(eqIdx, null, 1)}
                      className="text-xs text-[#8F2424] font-medium hover:underline cursor-pointer"
                    >
                      Gỡ khỏi Ô {eqIdx + 1}
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-6 gap-1.5">
                  {resolved.slotStatuses.map((st) => {
                    const isSameSkill = st.skillId === toastSkill.id;
                    const isCurrentEditing = editingSlotIndex === st.slotIndex;

                    return (
                      <button
                        key={st.slotIndex}
                        type="button"
                        disabled={st.isLocked}
                        onClick={() => {
                          setEditingSlotIndex(st.slotIndex);
                          handleAssignSkill(st.slotIndex, toastSkill.id, pickerTier);
                        }}
                        className={`py-1.5 px-1 rounded-[3px] border text-center transition-colors cursor-pointer text-xs ${
                          isSameSkill
                            ? 'border-[#2D6340] bg-[#2D6340]/15 text-[#255436] font-bold'
                            : isCurrentEditing
                              ? 'border-gold bg-gold/14 text-gold font-semibold'
                              : 'border-[#CFC3AA] bg-[#F4EFE2] text-[#5B5244] hover:border-gold hover:text-[#241F18]'
                        } disabled:opacity-40 disabled:cursor-not-allowed`}
                      >
                        {st.isLocked ? (
                          <Lock className="w-3 h-3 mx-auto text-[#756A59]" />
                        ) : (
                          `Ô ${st.slotIndex + 1}`
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {!storyMode && showBlockPreview && (
        <PetBlockPreviewModal
          loadout={resolved}
          onClose={() => setShowBlockPreview(false)}
        />
      )}
    </div>
  );
};
