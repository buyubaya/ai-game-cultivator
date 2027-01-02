import React, { useEffect, useMemo, useState } from 'react';
import { Backpack, Check, Coins, FlaskConical, Sparkles, X } from 'lucide-react';
import type { CollectedEquipmentItem, ConsumableStack, PlayerCharacter } from '../../types/story';
import type { EquipmentSlot } from '../../types/equipment';
import {
  ACCESSORY_MAP,
  ARMOR_MAP,
  EQUIPMENT_RARITY_META,
  WEAPON_MAP,
} from '../../data/equipments';
import { ArtifactIcon, EquipmentIcon } from '../../data/equipmentIcons';
import { ARTIFACT_MAP } from '../../data/worldData';
import { PILL_MAP } from '../../data/sectAndMarketData';
import { formatAffixLabel, getEquipmentEnhanceMult } from '../../engine/equipmentResolver';

export type StoragePouchFilter = 'all' | EquipmentSlot | 'pill' | 'artifact';

interface StoragePouchModalProps {
  player: PlayerCharacter;
  initialFilter: StoragePouchFilter;
  onClose: () => void;
  onEquipItem: (uid: string) => void;
  onUnequipSlot: (slot: EquipmentSlot) => void;
  onUsePill?: (pillId: string) => void;
  actionFeedback?: { text: string; isError?: boolean } | null;
}

type PouchEntry =
  | { kind: 'gear'; key: string; item: CollectedEquipmentItem }
  | { kind: 'pill'; key: string; stack: ConsumableStack }
  | { kind: 'artifact'; key: string; artifactId: string };

const BASE_GRID_SLOTS = 40; // 8x5 grid (within 30-50 slots)

const SLOT_LABELS: Record<EquipmentSlot, string> = {
  weapon: 'Vũ khí',
  helm: 'Giáp',
  ring: 'Nhẫn',
  necklace: 'Dây chuyền',
};

const ARTIFACT_RARITY_META: Record<
  'linh' | 'huyen' | 'than',
  { label: string; textClass: string; borderClass: string; bgClass: string }
> = {
  linh: {
    label: 'Linh bảo',
    textClass: 'text-[#236B3B]',
    borderClass: 'border-[#3E9158]',
    bgClass: 'bg-[#E5F2E9]',
  },
  huyen: {
    label: 'Huyền bảo',
    textClass: 'text-[#1E5C8A]',
    borderClass: 'border-[#3B7FB8]',
    bgClass: 'bg-[#E4EFF8]',
  },
  than: {
    label: 'Thần bảo',
    textClass: 'text-[#A32222]',
    borderClass: 'border-[#C83737]',
    bgClass: 'bg-[#FBE6E6]',
  },
};

function resolveGearDisplay(item: CollectedEquipmentItem) {
  const rarity = EQUIPMENT_RARITY_META[item.quality] || EQUIPMENT_RARITY_META.pham;
  const mult = getEquipmentEnhanceMult(item.enhance);

  let title = item.itemId;
  let level = 1;
  let desc = '';
  let baseStatText = '';
  let iconKind: 'sharp' | 'blunt' | 'fist' | 'helm' | 'ring' | 'necklace' = 'helm';

  if (item.slot === 'weapon') {
    const def = WEAPON_MAP[item.itemId];
    if (def) {
      title = def.viName;
      level = def.level;
      desc = def.viDescription;
      iconKind = def.category;
      const atkMin = Math.round(def.atkMin * mult);
      const atkMax = Math.round(def.atkMax * mult);
      baseStatText = `+${atkMin}–${atkMax} Công`;
    }
  } else if (item.slot === 'helm') {
    const def = ARMOR_MAP[item.itemId];
    if (def) {
      title = def.viName;
      level = def.level;
      desc = def.viDescription;
      iconKind = 'helm';
      const armor = Math.round(def.defense * mult);
      baseStatText = `+${armor} Giáp`;
    }
  } else {
    const def = ACCESSORY_MAP[item.itemId];
    if (def) {
      title = def.viName;
      level = def.level;
      desc = def.viDescription;
      iconKind = item.slot === 'ring' ? 'ring' : 'necklace';
    }
  }

  return { title, level, desc, baseStatText, iconKind, rarity };
}

export const StoragePouchModal: React.FC<StoragePouchModalProps> = ({
  player,
  initialFilter,
  onClose,
  onEquipItem,
  onUnequipSlot,
  onUsePill,
  actionFeedback,
}) => {
  const [filter, setFilter] = useState<StoragePouchFilter>(initialFilter);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  useEffect(() => {
    setFilter(initialFilter);
    setSelectedKey(null);
  }, [initialFilter]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (selectedKey !== null) {
        setSelectedKey(null);
      } else {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, selectedKey]);

  const bag = player.equipmentBag || [];
  const pills = (player.consumableBag || []).filter((s) => s.quantity > 0 && PILL_MAP[s.pillId]);
  const equippedUids = player.equippedBagUids || {};

  const counts = useMemo(() => {
    const c: Record<StoragePouchFilter, number> = {
      all: bag.length + pills.length + player.artifacts.length,
      weapon: 0,
      helm: 0,
      ring: 0,
      necklace: 0,
      pill: pills.reduce((sum, s) => sum + s.quantity, 0),
      artifact: player.artifacts.length,
    };
    for (const item of bag) {
      c[item.slot] += 1;
    }
    return c;
  }, [bag, pills, player.artifacts.length]);

  const entries = useMemo<PouchEntry[]>(() => {
    const list: PouchEntry[] = [];
    if (filter !== 'artifact' && filter !== 'pill') {
      const items = filter === 'all' ? bag : bag.filter((it) => it.slot === filter);
      const sorted = [...items].sort((a, b) => {
        const aEq = equippedUids[a.slot] === a.uid ? 1 : 0;
        const bEq = equippedUids[b.slot] === b.uid ? 1 : 0;
        return bEq - aEq;
      });
      for (const item of sorted) {
        list.push({ kind: 'gear', key: item.uid, item });
      }
    }
    if (filter === 'all' || filter === 'pill') {
      for (const stack of pills) {
        list.push({ kind: 'pill', key: `pill-${stack.pillId}`, stack });
      }
    }
    if (filter === 'all' || filter === 'artifact') {
      for (const aid of player.artifacts) {
        if (ARTIFACT_MAP[aid]) {
          list.push({ kind: 'artifact', key: `art-${aid}`, artifactId: aid });
        }
      }
    }
    return list;
  }, [bag, pills, equippedUids, filter, player.artifacts]);

  const totalSlots =
    entries.length <= BASE_GRID_SLOTS
      ? BASE_GRID_SLOTS
      : Math.ceil(entries.length / 8) * 8;

  const selectedEntry = useMemo(
    () => entries.find((e) => e.key === selectedKey) || null,
    [entries, selectedKey]
  );

  const filterTabs: { id: StoragePouchFilter; label: string }[] = [
    { id: 'all', label: 'Tất cả' },
    { id: 'weapon', label: 'Vũ khí' },
    { id: 'helm', label: 'Giáp' },
    { id: 'ring', label: 'Nhẫn' },
    { id: 'necklace', label: 'Dây chuyền' },
    { id: 'pill', label: 'Đan & Bùa' },
    { id: 'artifact', label: 'Bảo vật' },
  ];

  const renderItemDetailModal = () => {
    if (!selectedEntry) return null;

    let modalTitle = 'Chi tiết vật phẩm';
    let bodyContent: React.ReactNode = null;

    if (selectedEntry.kind === 'pill') {
      const pill = PILL_MAP[selectedEntry.stack.pillId];
      if (!pill) return null;
      const isTalisman = pill.itemKind === 'talisman';
      const rarityInfo = ARTIFACT_RARITY_META[pill.rarity];
      const usedCount = player.pillUsageCounts?.[pill.id] || 0;
      const limitReached = Boolean(pill.maxUsesPerRun && usedCount >= pill.maxUsesPerRun);
      const buffActive =
        pill.effectType === 'buff_next_battle_dmg_pct' &&
        (player.nextBattleDmgBuffPct || 0) >= pill.value;
      const cannotUse = limitReached || buffActive;
      modalTitle = pill.name;
      bodyContent = (
        <div className="space-y-4">
          <div className="flex items-start gap-3">
            <div className={`w-11 h-11 rounded-[3px] border flex items-center justify-center shrink-0 ${rarityInfo.borderClass} ${rarityInfo.bgClass}`}>
              {isTalisman ? (
                <Sparkles className={`w-5 h-5 ${rarityInfo.textClass}`} />
              ) : (
                <FlaskConical className={`w-5 h-5 ${rarityInfo.textClass}`} />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <h4 className="text-sm sm:text-base font-bold text-[#241F18] leading-snug">
                {pill.name}
                <span className="ml-1.5 font-mono-tab text-xs text-gold">
                  ×{selectedEntry.stack.quantity}
                </span>
              </h4>
              <div className="text-xs text-[#5B5244] mt-0.5">
                <span>{isTalisman ? 'Bùa chú' : 'Đan dược'}</span>
                <span aria-hidden="true"> · </span>
                <span className={`font-semibold ${rarityInfo.textClass}`}>
                  {pill.rarity === 'than'
                    ? isTalisman
                      ? 'Thần phù'
                      : 'Thần đan'
                    : pill.rarity === 'huyen'
                      ? isTalisman
                        ? 'Huyền phù'
                        : 'Huyền đan'
                      : isTalisman
                        ? 'Linh phù'
                        : 'Linh đan'}
                </span>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-[#CFC3AA]/80 space-y-1.5">
            <p className="text-xs sm:text-sm text-[#3A3227] leading-relaxed">
              {pill.description}
            </p>
            {pill.maxUsesPerRun && (
              <p className="text-xs font-mono-tab text-[#5B5244]">
                Đã dùng trong lượt: {usedCount}/{pill.maxUsesPerRun}
              </p>
            )}
            {buffActive && (
              <p className="text-xs font-medium text-[#236B3B]">
                Đang có hiệu lực +{player.nextBattleDmgBuffPct}% sát thương cho trận đánh kế tiếp.
              </p>
            )}
          </div>

          <div className="pt-3 border-t border-[#CFC3AA]/80 flex items-center justify-between gap-2">
            <span className="text-xs text-[#5B5244]">
              {limitReached
                ? 'Đã đạt giới hạn'
                : buffActive
                  ? 'Đã kích hoạt sẵn'
                  : isTalisman
                    ? 'Sẵn sàng kích hoạt'
                    : 'Sẵn sàng dùng ngay'}
            </span>
            {onUsePill && (
              <button
                type="button"
                disabled={cannotUse}
                onClick={() => onUsePill(pill.id)}
                className={`px-4 py-2 text-xs font-semibold rounded-[3px] transition-colors whitespace-nowrap ${
                  cannotUse
                    ? 'bg-[#E3DAC5] text-[#756A59] cursor-not-allowed'
                    : 'bg-gold hover:bg-gold-hover text-[#FAF6EC] cursor-pointer'
                }`}
              >
                {isTalisman ? 'Kích hoạt' : 'Sử dụng'}
              </button>
            )}
          </div>
        </div>
      );
    } else if (selectedEntry.kind === 'artifact') {
      const art = ARTIFACT_MAP[selectedEntry.artifactId];
      if (!art) return null;
      const rarityInfo = ARTIFACT_RARITY_META[art.rarity];
      modalTitle = art.name;
      bodyContent = (
        <div className="space-y-4">
          <div className="flex items-start gap-3">
            <ArtifactIcon
              id={art.id}
              name={art.name}
              element={art.element}
              rarity={art.rarity}
              size={46}
            />
            <div className="min-w-0 flex-1">
              <h4 className="text-sm sm:text-base font-bold text-[#241F18] leading-snug">
                {art.name}
              </h4>
              <div className="text-xs text-[#5B5244] mt-0.5">
                <span>Bảo vật</span>
                <span aria-hidden="true"> · </span>
                <span className={`font-semibold ${rarityInfo.textClass}`}>
                  {rarityInfo.label}
                </span>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-[#CFC3AA]/80">
            <p className="text-xs sm:text-sm text-[#3A3227] leading-relaxed">
              {art.description}
            </p>
          </div>

          <div className="pt-3 border-t border-[#CFC3AA]/80 flex items-center gap-1.5 text-xs font-medium text-[#2D6340]">
            <Check className="w-3.5 h-3.5 shrink-0" />
            <span>Tự động kích hoạt hiệu lực trong chiến đấu</span>
          </div>
        </div>
      );
    } else {
      const item = selectedEntry.item;
      const isEquipped = equippedUids[item.slot] === item.uid;
      const { title, level, desc, baseStatText, iconKind, rarity } = resolveGearDisplay(item);
      modalTitle = title;
      bodyContent = (
        <div className="space-y-4">
          <div className="flex items-start gap-3">
            <EquipmentIcon kind={iconKind} level={level} name={title} itemId={item.itemId} quality={item.quality} size={46} />
            <div className="min-w-0 flex-1">
              <h4 className="text-sm sm:text-base font-bold text-[#241F18] leading-snug">
                {title}
                {item.enhance > 0 && (
                  <span className="ml-1 font-mono-tab text-gold">+{item.enhance}</span>
                )}
              </h4>
              <div className="text-xs text-[#5B5244] mt-0.5">
                <span>{SLOT_LABELS[item.slot]}</span>
                <span aria-hidden="true"> · </span>
                <span className="font-mono-tab">Cấp {level}</span>
                <span aria-hidden="true"> · </span>
                <span className={`font-semibold ${rarity.textClass}`}>{rarity.label}</span>
              </div>
            </div>
          </div>

          {(baseStatText || item.affixes.length > 0) && (
            <div className="pt-3 border-t border-[#CFC3AA]/80 space-y-1.5">
              {baseStatText && (
                <div className="text-xs sm:text-sm font-mono-tab font-semibold text-[#2D6340]">
                  {baseStatText}
                </div>
              )}
              {item.affixes.length > 0 && (
                <ul className="space-y-1">
                  {item.affixes.map((af, idx) => (
                    <li
                      key={`${item.uid}-af-${idx}`}
                      className="text-xs font-mono-tab text-[#241F18]"
                    >
                      {formatAffixLabel(af, item.enhance)}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {desc && (
            <div className="pt-3 border-t border-[#CFC3AA]/80">
              <p className="text-xs text-[#5B5244] leading-relaxed">{desc}</p>
            </div>
          )}

          <div className="pt-3 border-t border-[#CFC3AA]/80 flex items-center justify-between gap-2">
            {isEquipped ? (
              <>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-gold">
                  <Check className="w-3.5 h-3.5" />
                  Đang trang bị
                </span>
                <button
                  type="button"
                  onClick={() => onUnequipSlot(item.slot)}
                  className="px-4 py-2 text-xs font-semibold rounded-[3px] border border-[#A83232]/45 bg-[#A83232]/10 hover:bg-[#A83232]/15 text-[#8F2424] cursor-pointer transition-colors"
                >
                  Tháo ra
                </button>
              </>
            ) : (
              <>
                <span className="text-xs text-[#5B5244]">Sẵn sàng sử dụng</span>
                <button
                  type="button"
                  onClick={() => onEquipItem(item.uid)}
                  className="px-4 py-2 text-xs font-semibold rounded-[3px] border border-gold/70 bg-[#241F18] hover:bg-[#3A3227] text-[#FAF6EC] cursor-pointer transition-colors"
                >
                  Trang bị
                </button>
              </>
            )}
          </div>
        </div>
      );
    }

    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label={modalTitle}
        onClick={() => setSelectedKey(null)}
        className="fixed inset-0 z-[60] bg-[#241F18]/50 backdrop-blur-[1px] flex items-center justify-center p-4"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-sm bg-[#FAF6EC] border border-gold/70 rounded-[4px] shadow-[0_20px_50px_rgba(36,31,24,0.35)] overflow-hidden"
        >
          <div className="px-4 py-2.5 border-b border-[#CFC3AA] bg-[#EFE9DA] flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-gold">
              Thông tin vật phẩm
            </span>
            <button
              type="button"
              onClick={() => setSelectedKey(null)}
              aria-label="Đóng thông tin vật phẩm"
              className="p-1 text-[#5B5244] hover:text-[#241F18] rounded-[2px] hover:bg-[#E3DAC5] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="p-4">{bodyContent}</div>
        </div>
      </div>
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Túi trữ vật"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#241F18]/55 backdrop-blur-sm flex flex-col p-3 sm:p-6 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl mx-auto bg-[#F4EFE2] border border-gold/60 rounded-[4px] shadow-[0_20px_50px_rgba(36,31,24,0.3)] overflow-hidden my-auto max-h-[90vh] flex flex-col"
      >
        {/* Header */}
        <div className="px-4 sm:px-5 py-3 border-b border-[#CFC3AA] flex items-center justify-between gap-3 bg-[#EFE9DA] shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Backpack className="w-4 h-4 text-gold shrink-0" />
            <h3 className="font-display text-base sm:text-lg font-bold text-[#241F18] truncate">
              Túi trữ vật · {player.name}
            </h3>
            <span className="text-xs font-mono-tab text-[#5B5244] shrink-0">
              {counts.all}/{totalSlots} ô
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="inline-flex items-center gap-1.5 text-xs font-mono-tab text-[#241F18]">
              <Coins className="w-3.5 h-3.5 text-gold" />
              <strong>{player.yangYuanStones}</strong>
              <span className="text-[#5B5244] hidden sm:inline">linh thạch</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng Túi trữ vật"
              className="p-1.5 text-[#5B5244] hover:text-[#241F18] rounded-[2px] hover:bg-[#E3DAC5] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="px-4 sm:px-5 py-2 border-b border-[#CFC3AA]/80 bg-[#FAF6EC] flex flex-wrap gap-1.5 shrink-0">
          {filterTabs.map((t) => {
            const active = filter === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setFilter(t.id);
                  setSelectedKey(null);
                }}
                className={`px-2.5 py-1 text-xs rounded-[3px] border transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#241F18] text-[#FAF6EC] border-[#241F18] font-semibold'
                    : 'bg-[#F4EFE2] text-[#5B5244] border-[#CFC3AA] hover:text-[#241F18] hover:bg-[#ECE5D5]'
                }`}
              >
                <span>{t.label}</span>
                <span
                  className={`font-mono-tab text-[10px] ${
                    active ? 'text-gold' : 'text-[#756A59]'
                  }`}
                >
                  {counts[t.id]}
                </span>
              </button>
            );
          })}
        </div>

        {/* Action feedback inside pouch */}
        {actionFeedback && (
          <div
            className={`px-4 sm:px-5 py-2 text-xs border-b shrink-0 ${
              actionFeedback.isError
                ? 'bg-[#FBE6E6] border-[#C83737]/40 text-[#8F2424]'
                : 'bg-[#E5F2E9] border-[#3E9158]/40 text-[#236B3B]'
            }`}
          >
            {actionFeedback.text}
          </div>
        )}

        {/* 40-slot Square Inventory Grid */}
        <div className="p-4 sm:p-5 overflow-y-auto">
          <div className="bg-[#FAF6EC] border border-[#CFC3AA] rounded-[4px] p-3">
            <div className="grid grid-cols-5 sm:grid-cols-8 gap-1.5">
              {Array.from({ length: totalSlots }, (_, idx) => {
                const entry = entries[idx];
                if (!entry) {
                  return (
                    <div
                      key={`empty-${idx}`}
                      aria-label={`Ô trống ${idx + 1}`}
                      className="aspect-square rounded-[3px] border border-[#CFC3AA]/60 bg-[#EFE9DA]/65"
                    />
                  );
                }

                const isSelected = selectedKey === entry.key;

                if (entry.kind === 'pill') {
                  const pill = PILL_MAP[entry.stack.pillId];
                  if (!pill) return null;
                  const isTalisman = pill.itemKind === 'talisman';
                  const rarityInfo = ARTIFACT_RARITY_META[pill.rarity];
                  return (
                    <button
                      key={entry.key}
                      type="button"
                      onClick={() => setSelectedKey(entry.key)}
                      aria-label={`${pill.name} x${entry.stack.quantity}`}
                      aria-pressed={isSelected}
                      title={`${pill.name} (×${entry.stack.quantity})`}
                      className={`relative aspect-square rounded-[3px] border flex items-center justify-center transition-transform duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold ${
                        isSelected
                          ? `ring-2 ring-[#241F18] ${rarityInfo.borderClass} ${rarityInfo.bgClass} scale-[1.03]`
                          : `${rarityInfo.borderClass} ${rarityInfo.bgClass} hover:brightness-95`
                      }`}
                    >
                      {isTalisman ? (
                        <Sparkles className={`w-6 h-6 ${rarityInfo.textClass}`} />
                      ) : (
                        <FlaskConical className={`w-6 h-6 ${rarityInfo.textClass}`} />
                      )}
                      <span
                        aria-hidden="true"
                        className="absolute bottom-0.5 right-1 text-[9px] leading-none font-mono-tab font-bold text-[#241F18]"
                      >
                        ×{entry.stack.quantity}
                      </span>
                    </button>
                  );
                }

                if (entry.kind === 'artifact') {
                  const art = ARTIFACT_MAP[entry.artifactId];
                  if (!art) return null;
                  const rarityInfo = ARTIFACT_RARITY_META[art.rarity];
                  return (
                    <button
                      key={entry.key}
                      type="button"
                      onClick={() => setSelectedKey(entry.key)}
                      aria-label={art.name}
                      aria-pressed={isSelected}
                      title={art.name}
                      className={`relative aspect-square rounded-[3px] border flex items-center justify-center transition-transform duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold ${
                        isSelected
                          ? `ring-2 ring-[#241F18] ${rarityInfo.borderClass} ${rarityInfo.bgClass} scale-[1.03]`
                          : `${rarityInfo.borderClass} ${rarityInfo.bgClass} hover:brightness-95`
                      }`}
                    >
                      <ArtifactIcon
                        id={art.id}
                        name={art.name}
                        element={art.element}
                        rarity={art.rarity}
                        size={32}
                      />
                    </button>
                  );
                }

                const item = entry.item;
                const isEquipped = equippedUids[item.slot] === item.uid;
                const { title, level, iconKind, rarity } = resolveGearDisplay(item);

                return (
                  <button
                    key={entry.key}
                    type="button"
                    onClick={() => setSelectedKey(entry.key)}
                    aria-label={title}
                    aria-pressed={isSelected}
                    title={title}
                    className={`relative aspect-square rounded-[3px] border flex items-center justify-center transition-transform duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold ${
                      isSelected
                        ? `ring-2 ring-[#241F18] ${rarity.borderClass} ${rarity.bgClass} scale-[1.03]`
                        : isEquipped
                          ? `${rarity.borderClass} ${rarity.bgClass} ring-1 ring-gold hover:brightness-95`
                          : `${rarity.borderClass} ${rarity.bgClass} hover:brightness-95`
                    }`}
                  >
                    <EquipmentIcon kind={iconKind} level={level} name={title} itemId={item.itemId} quality={item.quality} size={32} />
                    {isEquipped && (
                      <span
                        aria-hidden="true"
                        className="absolute top-0.5 right-0.5 w-3.5 h-3.5 rounded-[2px] bg-gold text-[#FAF6EC] flex items-center justify-center"
                      >
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      </span>
                    )}
                    {item.enhance > 0 && (
                      <span
                        aria-hidden="true"
                        className="absolute bottom-0.5 left-1 text-[9px] leading-none font-mono-tab font-bold text-[#241F18]"
                      >
                        +{item.enhance}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Modal thông tin chi tiết khi click vào item */}
      {renderItemDetailModal()}
    </div>
  );
};
