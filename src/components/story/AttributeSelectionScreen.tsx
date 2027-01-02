import React, { useState } from 'react';
import { Flame, Shield, Sparkles, Wind, Zap, Droplets, ArrowRight, Lock, Dices, Minus, Plus } from 'lucide-react';
import { StartingElement } from '../../types/story';
import { STARTING_ELEMENTS, LOCKED_CATEGORIES_INFO } from '../../data/storyData';
import { ALL_SKILLS_MAP, BASE_LV1_STATS } from '../../data/skills';
import { SkillIcon } from '../../data/skillIcons';
import { BASE_LIFESPAN, MAX_EFFECTIVE_APTITUDE, STARTING_STONES, computeLifespan } from '../../engine/roguelike';
import {
  DEFAULT_INNATE_TALENT_ID,
  INNATE_TALENTS,
  getInnateTalentById,
} from '../../data/innateTalents';
import {
  NEGATIVE_TEXT_CLASS,
  POSITIVE_TEXT_CLASS,
  SignedTag,
  SignedText,
} from '../../utils/signedText';

export interface CharacterCreatePayload {
  name: string;
  affinity: StartingElement;
  startingSkillId: string;
  innateTalentId: string;
  seed?: number;
  freeAlloc: {
    spirit: number;
    aptitude: number;
    atk: number;
    hp: number;
    armor: number;
  };
}

interface AttributeSelectionScreenProps {
  onConfirmCharacter: (payload: CharacterCreatePayload) => void;
  onBack: () => void;
}

const RANDOM_NAMES = [
  'Vô Danh Tiểu Tốt',
  'Lâm Động',
  'Tiêu Viêm',
  'Mục Trần',
  'Bạch Tiểu Thuần',
  'Hàn Lập',
  'Sở Phong',
  'Tần Phàm',
  'Diệp Phàm',
];

export const AttributeSelectionScreen: React.FC<AttributeSelectionScreenProps> = ({
  onConfirmCharacter,
  onBack,
}) => {
  const [characterName, setCharacterName] = useState('Vô Danh Tiểu Tốt');
  const [selectedAffinity, setSelectedAffinity] = useState<StartingElement>('fire');
  const [selectedSkillId, setSelectedSkillId] = useState<string>(STARTING_ELEMENTS.fire.startingSkillId);
  const [selectedTalentId, setSelectedTalentId] = useState<string>(DEFAULT_INNATE_TALENT_ID);
  const [seedInput, setSeedInput] = useState('');
  const [alloc, setAlloc] = useState({ atk: 0, hp: 0, armor: 0, spirit: 0, aptitude: 0 });

  const totalBudget = 25;
  const spent = alloc.atk + alloc.hp + alloc.armor + alloc.spirit + alloc.aptitude;
  const remaining = totalBudget - spent;

  const selectedMeta = STARTING_ELEMENTS[selectedAffinity];
  const starterSkills = selectedMeta.starterSkillIds
    .map((id) => ALL_SKILLS_MAP[id])
    .filter(Boolean);
  const activeSkillId = selectedMeta.starterSkillIds.includes(selectedSkillId)
    ? selectedSkillId
    : selectedMeta.startingSkillId;

  const selectedTalent = getInnateTalentById(selectedTalentId) || INNATE_TALENTS[0];
  const tMods = selectedTalent.modifiers;

  // Live V2 derived stat previews (matching createNewRun)
  const baseAtkMin = BASE_LV1_STATS.atkMin + alloc.atk * 1.9;
  const baseAtkMax = BASE_LV1_STATS.atkMax + alloc.atk * 2.3;
  const dmgMult = 1 + (tMods.dmgPct || 0) / 100;
  const baseHp = BASE_LV1_STATS.maxHp + alloc.hp * 12;
  const baseArmor = BASE_LV1_STATS.armor + alloc.armor * 3.5;

  const previewAtkMin = Math.round(baseAtkMin * dmgMult);
  const previewAtkMax = Math.round(baseAtkMax * dmgMult);
  const previewMaxHp = Math.round(baseHp * (1 + (tMods.maxHpPct || 0) / 100));
  const previewArmor = Math.round(baseArmor * (1 + (tMods.armorPct || 0) / 100) + (tMods.armorFlat || 0));
  const previewMaxChakra = Math.round(BASE_LV1_STATS.maxChakra + alloc.spirit * 6);
  const previewLifespan = computeLifespan(BASE_LIFESPAN + (tMods.lifespanBonus || 0), 0);
  const previewCritPct = Math.min(55, 5 + (tMods.critPct || 0));
  const previewCritDmg = Number((1.75 + (tMods.critDmgMultDelta || 0)).toFixed(2));
  const previewRegen = Math.round(tMods.regenPerActionFlat || 0);
  const previewBody = Math.round(
    ((previewAtkMin + previewAtkMax) / 2) * 0.1 + previewMaxHp / 210 + previewArmor / 16
  );
  const previewSpirit = 10 + alloc.spirit + (tMods.spiritBonusFlat || 0);
  const previewSpiritSkillPct = Number(
    (
      Math.min(12, Math.floor(Math.max(0, previewSpirit - 10) * 0.35)) +
      (tMods.skillProcBonusPct || 0)
    ).toFixed(1)
  );
  const previewSpiritEventPct = Math.min(15, Math.max(0, previewSpirit - 10) * 0.5);
  const previewAptExpPct = Math.min(MAX_EFFECTIVE_APTITUDE, alloc.aptitude) * 6;
  const previewExpMult = (1 + previewAptExpPct / 100) * (1 + (tMods.expPct || 0) / 100);
  const previewStonePct = tMods.spiritStonePct || 0;

  const handleSelectAffinity = (key: StartingElement) => {
    setSelectedAffinity(key);
    setSelectedSkillId(STARTING_ELEMENTS[key].startingSkillId);
  };

  const handleAdjust = (key: keyof typeof alloc, delta: number) => {
    setAlloc((prev) => {
      const nextVal = prev[key] + delta;
      if (nextVal < 0) return prev;
      if (key === 'aptitude' && nextVal > MAX_EFFECTIVE_APTITUDE) return prev;
      if (delta > 0 && remaining <= 0) return prev;
      return { ...prev, [key]: nextVal };
    });
  };

  const handleSetAlloc = (key: keyof typeof alloc, rawValue: string) => {
    const cleaned = rawValue.replace(/[^\d]/g, '');
    const parsed = cleaned === '' ? 0 : Math.floor(Number(cleaned));
    setAlloc((prev) => {
      const prevSpent = prev.atk + prev.hp + prev.armor + prev.spirit + prev.aptitude;
      const otherSpent = prevSpent - prev[key];
      const maxByBudget = Math.max(0, totalBudget - otherSpent);
      const maxAllowed =
        key === 'aptitude' ? Math.min(MAX_EFFECTIVE_APTITUDE, maxByBudget) : maxByBudget;
      const clamped = Number.isFinite(parsed) ? Math.max(0, Math.min(maxAllowed, parsed)) : 0;
      if (clamped === prev[key]) return prev;
      return { ...prev, [key]: clamped };
    });
  };

  const handleRandomizeName = () => {
    const available = RANDOM_NAMES.filter((n) => n !== characterName);
    const chosen = available[Math.floor(Math.random() * available.length)] || 'Lâm Động';
    setCharacterName(chosen);
  };

  const renderElementIcon = (id: StartingElement) => {
    switch (id) {
      case 'fire': return <Flame className="w-5 h-5 text-[#A83232]" />;
      case 'water': return <Droplets className="w-5 h-5 text-steel" />;
      case 'earth': return <Shield className="w-5 h-5 text-gold" />;
      case 'lightning': return <Zap className="w-5 h-5 text-[#A16207]" />;
      case 'wind': return <Wind className="w-5 h-5 text-[#2D6340]" />;
      case 'body': return <Sparkles className="w-5 h-5 text-[#B45309]" />;
    }
  };

  const parsedSeed = seedInput.trim() ? parseInt(seedInput.trim(), 10) : NaN;
  const validSeed = Number.isFinite(parsedSeed) && parsedSeed > 0 ? parsedSeed : undefined;

  return (
    <div className="min-h-dvh bg-transparent text-ink-950 flex flex-col p-4 sm:p-6">
      <div className="w-full max-w-4xl mx-auto space-y-6 py-4">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-paper-line pb-4">
          <div>
            <span className="text-xs uppercase tracking-widest text-gold font-semibold">Khởi Sinh Hành Trình</span>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink-950">
              Chọn Linh Căn, Chiêu Khởi Đầu, Thiên Phú & Phân Bổ Điểm
            </h1>
            <p className="text-xs text-ink-800 mt-1 font-mono-tab">
              Thọ gốc: {previewLifespan} tuổi · Linh thạch: {STARTING_STONES} · Nền chuẩn: Công {BASE_LV1_STATS.atkMin}–{BASE_LV1_STATS.atkMax} · HP {BASE_LV1_STATS.maxHp} · NL {BASE_LV1_STATS.maxChakra} · Giáp {BASE_LV1_STATS.armor}
            </p>
          </div>
          <button
            type="button"
            onClick={onBack}
            className="text-xs text-ink-800 hover:text-ink-950 underline cursor-pointer min-h-[44px] flex items-center shrink-0"
          >
            Quay lại
          </button>
        </div>

        {/* Name & optional seed */}
        <div className="bg-paper-card border border-paper-line rounded-[4px] p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 gap-4 shadow-[0_2px_10px_rgba(36,38,34,0.05)]">
          <div className="space-y-2">
            <label htmlFor="char-name" className="block text-xs font-semibold uppercase tracking-wider text-ink-800">
              Danh Xưng Đạo Hữu
            </label>
            <div className="flex items-center gap-2">
              <input
                id="char-name"
                type="text"
                value={characterName}
                onChange={(e) => setCharacterName(e.target.value)}
                maxLength={24}
                className="flex-1 h-11 bg-paper-canvas border border-paper-line rounded-[3px] px-3.5 text-ink-950 text-sm placeholder:text-[#756A59] focus:border-gold focus:outline-none"
                placeholder="Nhập tên nhân vật..."
              />
              <button
                type="button"
                onClick={handleRandomizeName}
                className="h-11 px-3 bg-paper-muted hover:bg-paper-hover border border-paper-line text-gold rounded-[3px] flex items-center gap-1.5 cursor-pointer shrink-0"
                title="Ngẫu nhiên danh xưng"
              >
                <Dices className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="run-seed" className="block text-xs font-semibold uppercase tracking-wider text-ink-800">
              Seed Thế Giới (tùy chọn)
            </label>
            <input
              id="run-seed"
              type="number"
              min={1}
              value={seedInput}
              onChange={(e) => setSeedInput(e.target.value)}
              className="w-full h-11 bg-paper-canvas border border-paper-line rounded-[3px] px-3.5 text-ink-950 text-sm font-mono-tab placeholder:text-[#756A59] focus:border-gold focus:outline-none"
              placeholder="Để trống để sinh ngẫu nhiên..."
            />
          </div>
        </div>

        {/* Affinity Grid */}
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-ink-950">Hệ Tu Luyện Khởi Đầu (6 hệ cơ bản)</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {(Object.keys(STARTING_ELEMENTS) as StartingElement[]).map((key) => {
              const meta = STARTING_ELEMENTS[key];
              const active = selectedAffinity === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleSelectAffinity(key)}
                  className={`p-3.5 rounded-[4px] text-left border transition-all cursor-pointer space-y-2 ${
                    active
                      ? 'bg-paper-muted border-gold shadow-[0_2px_8px_rgba(138,99,11,0.12)]'
                      : 'bg-paper-card border-paper-line hover:border-gold/60'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {renderElementIcon(key)}
                      <span className="font-semibold text-sm text-ink-950">{meta.viName}</span>
                    </div>
                    {active && (
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-gold">
                        Đã chọn
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-ink-800 line-clamp-2">{meta.description}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selectable Starting Skill */}
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-ink-950">
            Tự Chọn 1 Chiêu Khởi Đầu ({selectedMeta.viName})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {starterSkills.map((sk) => {
              const active = sk.id === activeSkillId;
              return (
                <button
                  key={sk.id}
                  type="button"
                  onClick={() => setSelectedSkillId(sk.id)}
                  className={`p-3.5 rounded-[4px] border text-left transition-all cursor-pointer flex items-start gap-3 ${
                    active
                      ? 'bg-paper-muted border-crimson shadow-[0_2px_8px_rgba(184,66,57,0.12)]'
                      : 'bg-paper-card border-paper-line hover:border-gold/60'
                  }`}
                >
                  <SkillIcon id={sk.id} name={sk.viName} category={sk.category} size={40} />
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-ink-950 truncate">{sk.viName}</span>
                      {active && (
                        <span className="text-[10px] font-semibold uppercase text-[#9E322B] shrink-0">
                          Đã chọn
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-ink-800 line-clamp-2">
                      <SignedText text={sk.effectSummary} />
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Innate Talent (flat pool, no quality tiers) */}
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-ink-950">
            Thiên Phú Nội Tại (chọn 1, khóa vĩnh viễn)
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {INNATE_TALENTS.map((talent) => {
              const active = talent.id === selectedTalent.id;
              return (
                <button
                  key={talent.id}
                  type="button"
                  onClick={() => setSelectedTalentId(talent.id)}
                  className={`p-3 rounded-[4px] border text-left transition-all cursor-pointer flex flex-col gap-1.5 ${
                    active
                      ? 'bg-paper-muted border-gold shadow-[0_2px_8px_rgba(138,99,11,0.12)]'
                      : 'bg-paper-card border-paper-line hover:border-gold/60'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-semibold text-ink-950 leading-snug">
                      {talent.name}
                    </span>
                    {active && (
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-gold shrink-0">
                        Đã chọn
                      </span>
                    )}
                  </div>
                  <SignedTag
                    text={talent.shortTag}
                    className="text-[11px] font-mono-tab font-semibold"
                  />
                  <p className="text-[11px] text-ink-800 leading-relaxed">
                    <SignedText text={talent.summary} />
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Free Points Allocation (25 points) & Live Preview */}
        <div className="bg-paper-card border border-paper-line rounded-[4px] p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 gap-5 shadow-[0_2px_10px_rgba(36,38,34,0.05)]">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-gold">
                Quỹ Điểm Tiềm Năng (Phân bổ 1 lần)
              </span>
              <span className="font-mono-tab text-xs font-bold text-ink-950">
                Còn {remaining} / {totalBudget}
              </span>
            </div>
            <div className="space-y-2">
              {([
                { key: 'atk', label: 'Công kích', hint: '+1.9/+2.3 Công' },
                { key: 'hp', label: 'Sinh lực', hint: '+12 HP tối đa' },
                { key: 'armor', label: 'Hộ giáp', hint: '+3.5 Giáp' },
                { key: 'spirit', label: 'Thần thức', hint: '+6 NL, +0.35% chiêu, +0.5% bí cảnh' },
                { key: 'aptitude', label: 'Tư chất', hint: `+6% EXP dương (trần ${MAX_EFFECTIVE_APTITUDE})` },
              ] as const).map((item) => {
                const isAptMax = item.key === 'aptitude' && alloc.aptitude >= MAX_EFFECTIVE_APTITUDE;
                const maxByBudget = alloc[item.key] + remaining;
                const maxForItem =
                  item.key === 'aptitude'
                    ? Math.min(MAX_EFFECTIVE_APTITUDE, maxByBudget)
                    : maxByBudget;
                return (
                  <div
                    key={item.key}
                    className="flex items-center justify-between gap-2 text-xs bg-paper-canvas border border-paper-line rounded-[3px] px-3 py-2"
                  >
                    <div className="min-w-0">
                      <div className="font-medium text-ink-950 flex items-center gap-1.5">
                        <span>{item.label}</span>
                        {isAptMax && (
                          <span className="text-[10px] font-semibold text-[#9E322B]">(đạt trần)</span>
                        )}
                      </div>
                      <div className="text-[10px] text-ink-800">
                        <SignedText text={item.hint} />
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleAdjust(item.key, -1)}
                        disabled={alloc[item.key] <= 0}
                        aria-label={`Giảm ${item.label}`}
                        className="w-6 h-6 rounded-[2px] bg-paper-card border border-paper-line flex items-center justify-center text-ink-950 disabled:opacity-35 cursor-pointer hover:bg-paper-hover disabled:cursor-not-allowed"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <input
                        type="number"
                        inputMode="numeric"
                        min={0}
                        max={maxForItem}
                        value={alloc[item.key]}
                        onFocus={(e) => e.currentTarget.select()}
                        onChange={(e) => handleSetAlloc(item.key, e.target.value)}
                        aria-label={`Nhập điểm ${item.label}`}
                        title={`Nhập số điểm cho ${item.label} (tối đa ${maxForItem}).`}
                        className="w-12 h-6 px-1 text-center font-mono-tab font-bold text-xs text-gold bg-paper-card border border-paper-line rounded-[2px] focus:outline-none focus:border-gold focus:ring-1 focus:ring-gold/40 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      />
                      <button
                        type="button"
                        onClick={() => handleAdjust(item.key, 1)}
                        disabled={remaining <= 0 || isAptMax}
                        aria-label={`Tăng ${item.label}`}
                        className="w-6 h-6 rounded-[2px] bg-paper-card border border-paper-line flex items-center justify-center text-ink-950 disabled:opacity-35 cursor-pointer hover:bg-paper-hover disabled:cursor-not-allowed"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col justify-between gap-4">
            <div className="bg-paper-canvas border border-paper-line rounded-[3px] p-4 space-y-2.5">
              <span className="text-[11px] uppercase tracking-wider text-ink-800 font-semibold">
                Chỉ Số Khởi Đầu Dự Kiến
              </span>
              <div className="grid grid-cols-2 gap-2 text-xs font-mono-tab">
                <div>Công: <strong>{previewAtkMin}–{previewAtkMax}</strong></div>
                <div>HP: <strong>{previewMaxHp}</strong></div>
                <div>Giáp: <strong>{previewArmor}</strong></div>
                <div>NL: <strong>{previewMaxChakra}</strong></div>
                <div>Thọ nguyên: <strong>{previewLifespan}</strong></div>
                <div>
                  Chí mạng: <strong>{previewCritPct}%</strong>{' '}
                  <span className="text-[10px] text-ink-800">(×{previewCritDmg.toFixed(2)})</span>
                </div>
                {previewRegen > 0 && (
                  <div className={`col-span-2 ${POSITIVE_TEXT_CLASS}`}>
                    Hồi phục mỗi lượt: <strong>+{previewRegen} HP</strong>
                  </div>
                )}
                <div className="col-span-2 pt-1 border-t border-paper-line/70">
                  Thể chất (tự tính từ Công/HP/Giáp): <strong className={POSITIVE_TEXT_CLASS}>{previewBody}</strong>
                </div>
                <div className="col-span-2">
                  Thần thức: <strong className="text-steel">{previewSpirit}</strong>{' '}
                  <span className="text-[10px] text-ink-800">
                    (
                    <span className={previewSpiritSkillPct < 0 ? NEGATIVE_TEXT_CLASS : POSITIVE_TEXT_CLASS}>
                      {previewSpiritSkillPct >= 0 ? '+' : ''}
                      {previewSpiritSkillPct}% chiêu
                    </span>
                    {' · '}
                    <span className={previewSpiritEventPct < 0 ? NEGATIVE_TEXT_CLASS : POSITIVE_TEXT_CLASS}>
                      {previewSpiritEventPct >= 0 ? '+' : ''}
                      {previewSpiritEventPct}% sự kiện
                    </span>
                    )
                  </span>
                </div>
                <div className="col-span-2">
                  Tư chất: <strong className="text-[#9E322B]">{alloc.aptitude}/{MAX_EFFECTIVE_APTITUDE}</strong>{' '}
                  <span className="text-[10px] text-ink-800">
                    (EXP{' '}
                    <span className={previewExpMult >= 1 ? POSITIVE_TEXT_CLASS : NEGATIVE_TEXT_CLASS}>
                      ×{previewExpMult.toFixed(2)}
                    </span>
                    {previewStonePct !== 0 && (
                      <>
                        {' · '}Linh thạch{' '}
                        <span className={previewStonePct > 0 ? POSITIVE_TEXT_CLASS : NEGATIVE_TEXT_CLASS}>
                          {previewStonePct > 0 ? '+' : ''}
                          {previewStonePct}%
                        </span>
                      </>
                    )}
                    )
                  </span>
                </div>
                <div className="col-span-2 pt-1 border-t border-paper-line/70 font-sans">
                  <div className="text-xs text-ink-950">
                    Thiên phú: <strong>{selectedTalent.name}</strong>{' '}
                    <span className="text-[11px] font-mono-tab font-semibold">
                      (<SignedTag text={selectedTalent.shortTag} />)
                    </span>
                  </div>
                  {tMods.skillDmgMultPct ? (
                    <div
                      className={`text-[10px] font-mono-tab font-semibold mt-0.5 ${
                        tMods.skillDmgMultPct > 0 ? POSITIVE_TEXT_CLASS : NEGATIVE_TEXT_CLASS
                      }`}
                    >
                      Điều chỉnh sát thương kỹ năng: {tMods.skillDmgMultPct > 0 ? '+' : ''}
                      {tMods.skillDmgMultPct}% (không ảnh hưởng đánh thường)
                    </div>
                  ) : null}
                </div>
              </div>
              <p className="text-[11px] text-ink-800 leading-relaxed">
                Tư chất chỉ cộng được một lần lúc tạo nhân vật (về sau chỉ tăng qua kỳ ngộ hiếm, bí cảnh hoặc truyền thừa). Thiên phú nội tại khóa vĩnh viễn cho cả chuyến đi. Thể chất tự động tăng theo sức mạnh chiến đấu.
              </p>
            </div>

            <div className="bg-paper-canvas/80 border border-paper-line/80 rounded-[3px] p-3 space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-gold">
                <Lock className="w-3.5 h-3.5" />
                <span>5 hệ nâng cao mở khóa trong cốt truyện</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {LOCKED_CATEGORIES_INFO.map((c) => (
                  <span key={c.id} className="text-[10px] text-ink-800 bg-paper-card border border-paper-line px-2 py-0.5 rounded-[2px]">
                    {c.viName}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Confirm CTA */}
        <div className="pt-2 flex justify-end">
          <button
            type="button"
            onClick={() =>
              onConfirmCharacter({
                name: characterName.trim() || 'Vô Danh Tiểu Tốt',
                affinity: selectedAffinity,
                startingSkillId: activeSkillId,
                innateTalentId: selectedTalent.id,
                seed: validSeed,
                freeAlloc: alloc,
              })
            }
            className="w-full sm:w-auto px-8 py-4 bg-crimson hover:bg-crimson-hover text-paper-card font-bold rounded-[4px] transition-all flex items-center justify-center gap-2 cursor-pointer shadow-[0_6px_18px_rgba(36,38,34,0.22)] text-base active:scale-[0.99]"
          >
            <span>Bắt Đầu Hành Trình</span>
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};
