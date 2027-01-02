import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Check,
  Lock,
  Minus,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  ACCESSORIES,
  ACCESSORY_MAP,
  ARMORS,
  ARMOR_MAP,
  EQUIPMENT_RARITY_META,
  EQUIPMENT_RARITY_ORDER,
  getEquipmentTierInfo,
  MAX_EQUIPMENT_ENHANCE,
  WEAPON_CATEGORY_META,
  WEAPON_MAP,
  WEAPONS,
} from '../data/equipments';
import { ArtifactIcon, EquipmentIcon } from '../data/equipmentIcons';
import { ARTIFACT_MAP, ARTIFACTS } from '../data/worldData';
import {
  formatAffixLabel,
  getEquipmentEnhanceMult,
  resolveEquipmentBonuses,
  rollEquipmentAffixes,
} from '../engine/equipmentResolver';
import type {
  AccessoryDef,
  ArmorDef,
  EquipmentAffix,
  EquipmentLoadout,
  EquipmentQuality,
  EquipmentSlot,
  WeaponCategory,
  WeaponDef,
} from '../types/equipment';
import type { BuildConfig } from '../types/game';
import type { ArtifactDefinition } from '../types/story';

export type EquipmentCategoryFilter =
  | 'all'
  | WeaponCategory
  | 'helm'
  | 'ring'
  | 'necklace'
  | 'artifact';

type CategoryFilter = EquipmentCategoryFilter;
type ActiveSlotKey = 'weapon' | 'helm' | 'ring' | 'necklace' | 'artifact1' | 'artifact2';

interface EquipmentsViewProps {
  playerBuild: BuildConfig;
  bossBuild?: BuildConfig;
  playerEquip: EquipmentLoadout;
  bossEquip?: EquipmentLoadout;
  onUpdatePlayerEquip: (next: EquipmentLoadout) => void;
  onUpdateBossEquip?: (next: EquipmentLoadout) => void;
  storyMode?: boolean;
  initialFilter?: CategoryFilter;
}

type InspectedTarget =
  | { kind: 'weapon'; item: WeaponDef }
  | { kind: 'helm'; item: ArmorDef }
  | { kind: 'ring' | 'necklace'; item: AccessoryDef }
  | { kind: 'artifact'; item: ArtifactDefinition };

const FILTER_TABS: { id: CategoryFilter; label: string }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'sharp', label: 'Kiếm / Đao' },
  { id: 'blunt', label: 'Chùy / Búa' },
  { id: 'fist', label: 'Quyền / Trảo' },
  { id: 'helm', label: 'Giáp' },
  { id: 'ring', label: 'Nhẫn' },
  { id: 'necklace', label: 'Dây chuyền' },
  { id: 'artifact', label: 'Pháp bảo' },
];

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

const ELEMENT_VI_LABEL: Record<string, string> = {
  fire: 'Hỏa hệ',
  water: 'Thủy hệ',
  earth: 'Thổ hệ',
  lightning: 'Lôi hệ',
  wind: 'Phong hệ',
  body: 'Thể tu',
  neutral: 'Trung lập',
};

function levelToQuality(level: number): EquipmentQuality {
  if (level >= 71) return 'than';
  if (level >= 61) return 'thien';
  if (level >= 41) return 'dia';
  if (level >= 21) return 'huyen';
  if (level >= 11) return 'linh';
  return 'pham';
}

function getTierTextClass(level: number): string {
  return EQUIPMENT_RARITY_META[levelToQuality(level)].textClass;
}

function formatArtifactModLines(art: ArtifactDefinition): string[] {
  const m = art.mods;
  const lines: string[] = [];
  if (m.hp) lines.push(`+${m.hp} Sinh lực tối đa`);
  if (m.atk) lines.push(`+${Math.round(m.atk * 1.4)}–${Math.round(m.atk * 1.7)} Công kích`);
  if (m.def) lines.push(`+${Math.round(m.def * 2.5)} Giáp`);
  if (m.nl) lines.push(`+${m.nl * 2} Nội lực tối đa`);
  if (m.dmgPct) lines.push(`+${m.dmgPct}% Sát thương`);
  if (m.elemDmgPct) lines.push(`+${m.elemDmgPct}% Sát thương ngũ hành`);
  if (m.ignoreDefPct) lines.push(`+${m.ignoreDefPct * 3} Phá giáp`);
  if (m.lifestealPct) lines.push(`+${m.lifestealPct}% Hút máu`);
  if (m.shieldPct) lines.push(`+${m.shieldPct}% Hộ thuẫn`);
  if (m.expPct) lines.push(`+${m.expPct}% EXP`);
  if (m.stonesPct) lines.push(`+${m.stonesPct}% Linh thạch`);
  if (m.revive) lines.push('Hồi sinh 1 lần khi tử vong');
  return lines;
}

export const EquipmentsView: React.FC<EquipmentsViewProps> = ({
  playerBuild,
  bossBuild,
  playerEquip,
  bossEquip,
  onUpdatePlayerEquip,
  onUpdateBossEquip,
  storyMode = false,
  initialFilter = 'all',
}) => {
  const [side, setSide] = useState<'player' | 'enemy'>('player');
  const [filter, setFilter] = useState<CategoryFilter>(initialFilter);
  const [search, setSearch] = useState('');
  const [sortAsc, setSortAsc] = useState(true);
  const [showSearch, setShowSearch] = useState(false);
  const [displayMode, setDisplayMode] = useState<'columns' | 'grid'>('columns');
  const [focusedSlot, setFocusedSlot] = useState<ActiveSlotKey | null>(null);
  const [inspectedTarget, setInspectedTarget] = useState<InspectedTarget | null>(null);

  const effectiveSide = storyMode ? 'player' : side;
  const activeBuild = effectiveSide === 'player' ? playerBuild : bossBuild || playerBuild;
  const activeLoadout = effectiveSide === 'player' ? playerEquip : bossEquip || playerEquip;
  const updateLoadout =
    effectiveSide === 'player' ? onUpdatePlayerEquip : onUpdateBossEquip || onUpdatePlayerEquip;

  const bonuses = useMemo(() => resolveEquipmentBonuses(activeLoadout), [activeLoadout]);

  useEffect(() => {
    setFilter(initialFilter);
  }, [initialFilter]);

  useEffect(() => {
    if (!inspectedTarget) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setInspectedTarget(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [inspectedTarget]);

  const query = search.trim().toLowerCase();

  const filteredWeapons = useMemo(() => {
    if (filter === 'helm' || filter === 'ring' || filter === 'necklace' || filter === 'artifact') {
      return [];
    }
    const list = WEAPONS.filter((w) => {
      if (filter !== 'all' && w.category !== filter) return false;
      if (!query) return true;
      return (
        w.viName.toLowerCase().includes(query) ||
        w.name.toLowerCase().includes(query) ||
        w.viDescription.toLowerCase().includes(query)
      );
    });
    return [...list].sort(
      (a, b) => (sortAsc ? a.level - b.level : b.level - a.level) || a.index - b.index
    );
  }, [filter, query, sortAsc]);

  const filteredArmors = useMemo(() => {
    if (filter !== 'all' && filter !== 'helm') return [];
    const list = ARMORS.filter((a) => {
      if (!query) return true;
      return (
        a.viName.toLowerCase().includes(query) ||
        a.name.toLowerCase().includes(query) ||
        a.viDescription.toLowerCase().includes(query)
      );
    });
    return [...list].sort(
      (a, b) => (sortAsc ? a.level - b.level : b.level - a.level) || a.index - b.index
    );
  }, [filter, query, sortAsc]);

  const filteredAccessories = useMemo(() => {
    if (filter !== 'all' && filter !== 'ring' && filter !== 'necklace') return [];
    const list = ACCESSORIES.filter((ac) => {
      if (filter !== 'all' && ac.slot !== filter) return false;
      if (!query) return true;
      return (
        ac.viName.toLowerCase().includes(query) ||
        ac.name.toLowerCase().includes(query) ||
        ac.viDescription.toLowerCase().includes(query)
      );
    });
    return [...list].sort(
      (a, b) => (sortAsc ? a.level - b.level : b.level - a.level) || a.index - b.index
    );
  }, [filter, query, sortAsc]);

  const filteredArtifacts = useMemo(() => {
    if (filter !== 'all' && filter !== 'artifact') return [];
    const rarityOrder: Record<'linh' | 'huyen' | 'than', number> = {
      linh: 1,
      huyen: 2,
      than: 3,
    };
    const list = ARTIFACTS.filter((art) => {
      if (!query) return true;
      return (
        art.name.toLowerCase().includes(query) ||
        art.description.toLowerCase().includes(query) ||
        (ELEMENT_VI_LABEL[art.element] || '').toLowerCase().includes(query)
      );
    });
    return [...list].sort((a, b) => {
      const diff = rarityOrder[a.rarity] - rarityOrder[b.rarity];
      return sortAsc ? diff : -diff;
    });
  }, [filter, query, sortAsc]);

  const groupedBoard = useMemo(() => {
    const groups: {
      id: string;
      label: string;
      accentClass: string;
      tiles: React.ReactNode[];
    }[] = [];

    const weaponCats: WeaponCategory[] = ['sharp', 'blunt', 'fist'];
    for (const cat of weaponCats) {
      const items = filteredWeapons.filter((w) => w.category === cat);
      if (items.length === 0) continue;
      const meta = WEAPON_CATEGORY_META[cat];
      groups.push({
        id: cat,
        label: meta.label,
        accentClass:
          cat === 'sharp' ? 'text-steel' : cat === 'blunt' ? 'text-gold' : 'text-[#A83232]',
        tiles: items.map((w) => renderWeaponTile(w)),
      });
    }

    if (filteredArmors.length > 0) {
      groups.push({
        id: 'helm',
        label: 'Giáp',
        accentClass: 'text-steel',
        tiles: filteredArmors.map((a) => renderArmorTile(a)),
      });
    }

    const rings = filteredAccessories.filter((x) => x.slot === 'ring');
    if (rings.length > 0) {
      groups.push({
        id: 'ring',
        label: 'Nhẫn',
        accentClass: 'text-gold',
        tiles: rings.map((r) => renderAccessoryTile(r)),
      });
    }

    const necklaces = filteredAccessories.filter((x) => x.slot === 'necklace');
    if (necklaces.length > 0) {
      groups.push({
        id: 'necklace',
        label: 'Dây chuyền',
        accentClass: 'text-[#2D6340]',
        tiles: necklaces.map((n) => renderAccessoryTile(n)),
      });
    }

    if (filteredArtifacts.length > 0) {
      groups.push({
        id: 'artifact',
        label: 'Pháp bảo',
        accentClass: 'text-gold',
        tiles: filteredArtifacts.map((art) => renderArtifactTile(art)),
      });
    }

    return groups;
  }, [filteredWeapons, filteredArmors, filteredAccessories, filteredArtifacts, activeLoadout]);

  const updateSlot = (slot: EquipmentSlot, itemId: string | null) => {
    if (storyMode) return;
    if (slot === 'weapon') {
      const isRemoving = !itemId;
      const quality: EquipmentQuality = activeLoadout.weaponQuality || 'pham';
      const item = itemId ? WEAPON_MAP[itemId] : null;
      const nextAffixes =
        !isRemoving && item
          ? activeLoadout.weaponId === itemId && (activeLoadout.weaponAffixes?.length || 0) > 0
            ? activeLoadout.weaponAffixes
            : rollEquipmentAffixes('weapon', item.level, quality)
          : [];
      updateLoadout({
        ...activeLoadout,
        weaponId: itemId,
        weaponQuality: isRemoving ? 'pham' : quality,
        weaponAffixes: nextAffixes,
      });
    } else if (slot === 'helm') {
      const isRemoving = !itemId;
      const quality: EquipmentQuality = activeLoadout.helmQuality || 'pham';
      const item = itemId ? ARMOR_MAP[itemId] : null;
      const nextAffixes =
        !isRemoving && item
          ? activeLoadout.helmId === itemId && (activeLoadout.helmAffixes?.length || 0) > 0
            ? activeLoadout.helmAffixes
            : rollEquipmentAffixes('helm', item.level, quality)
          : [];
      updateLoadout({
        ...activeLoadout,
        helmId: itemId,
        helmQuality: isRemoving ? 'pham' : quality,
        helmAffixes: nextAffixes,
      });
    } else if (slot === 'ring') {
      const isRemoving = !itemId;
      const quality: EquipmentQuality = activeLoadout.ringQuality || 'pham';
      const item = itemId ? ACCESSORY_MAP[itemId] : null;
      const nextAffixes =
        !isRemoving && item
          ? activeLoadout.ringId === itemId && (activeLoadout.ringAffixes?.length || 0) > 0
            ? activeLoadout.ringAffixes
            : rollEquipmentAffixes('ring', item.level, quality)
          : [];
      updateLoadout({
        ...activeLoadout,
        ringId: itemId,
        ringQuality: isRemoving ? 'pham' : quality,
        ringAffixes: nextAffixes,
      });
    } else {
      const isRemoving = !itemId;
      const quality: EquipmentQuality = activeLoadout.necklaceQuality || 'pham';
      const item = itemId ? ACCESSORY_MAP[itemId] : null;
      const nextAffixes =
        !isRemoving && item
          ? activeLoadout.necklaceId === itemId && (activeLoadout.necklaceAffixes?.length || 0) > 0
            ? activeLoadout.necklaceAffixes
            : rollEquipmentAffixes('necklace', item.level, quality)
          : [];
      updateLoadout({
        ...activeLoadout,
        necklaceId: itemId,
        necklaceQuality: isRemoving ? 'pham' : quality,
        necklaceAffixes: nextAffixes,
      });
    }
  };

  const assignArtifactSlot = (slotIdx: 1 | 2, artifactId: string | null) => {
    if (storyMode) return;
    let next1 = activeLoadout.artifact1Id ?? null;
    let next2 = activeLoadout.artifact2Id ?? null;

    if (slotIdx === 1) {
      if (artifactId && next2 === artifactId) {
        next2 = next1;
      }
      next1 = artifactId;
    } else {
      if (artifactId && next1 === artifactId) {
        next1 = next2;
      }
      next2 = artifactId;
    }

    updateLoadout({
      ...activeLoadout,
      artifact1Id: next1,
      artifact2Id: next2,
    });
  };

  const updateEnhance = (slot: EquipmentSlot, delta: number) => {
    if (storyMode) return;
    if (slot === 'weapon') {
      const next = Math.max(0, Math.min(MAX_EQUIPMENT_ENHANCE, (activeLoadout.weaponEnhance || 0) + delta));
      updateLoadout({ ...activeLoadout, weaponEnhance: next });
    } else if (slot === 'helm') {
      const next = Math.max(0, Math.min(MAX_EQUIPMENT_ENHANCE, (activeLoadout.helmEnhance || 0) + delta));
      updateLoadout({ ...activeLoadout, helmEnhance: next });
    } else if (slot === 'ring') {
      const next = Math.max(0, Math.min(MAX_EQUIPMENT_ENHANCE, (activeLoadout.ringEnhance || 0) + delta));
      updateLoadout({ ...activeLoadout, ringEnhance: next });
    } else {
      const next = Math.max(0, Math.min(MAX_EQUIPMENT_ENHANCE, (activeLoadout.necklaceEnhance || 0) + delta));
      updateLoadout({ ...activeLoadout, necklaceEnhance: next });
    }
  };

  const updateQuality = (slot: EquipmentSlot, quality: EquipmentQuality) => {
    if (storyMode) return;
    if (slot === 'weapon') {
      const item = activeLoadout.weaponId ? WEAPON_MAP[activeLoadout.weaponId] : null;
      const nextAffixes = item ? rollEquipmentAffixes('weapon', item.level, quality) : [];
      updateLoadout({ ...activeLoadout, weaponQuality: quality, weaponAffixes: nextAffixes });
    } else if (slot === 'helm') {
      const item = activeLoadout.helmId ? ARMOR_MAP[activeLoadout.helmId] : null;
      const nextAffixes = item ? rollEquipmentAffixes('helm', item.level, quality) : [];
      updateLoadout({ ...activeLoadout, helmQuality: quality, helmAffixes: nextAffixes });
    } else if (slot === 'ring') {
      const item = activeLoadout.ringId ? ACCESSORY_MAP[activeLoadout.ringId] : null;
      const nextAffixes = item ? rollEquipmentAffixes('ring', item.level, quality) : [];
      updateLoadout({ ...activeLoadout, ringQuality: quality, ringAffixes: nextAffixes });
    } else {
      const item = activeLoadout.necklaceId ? ACCESSORY_MAP[activeLoadout.necklaceId] : null;
      const nextAffixes = item ? rollEquipmentAffixes('necklace', item.level, quality) : [];
      updateLoadout({ ...activeLoadout, necklaceQuality: quality, necklaceAffixes: nextAffixes });
    }
  };

  const rerollSlot = (slot: EquipmentSlot) => {
    if (storyMode) return;
    if (slot === 'weapon') {
      const item = activeLoadout.weaponId ? WEAPON_MAP[activeLoadout.weaponId] : null;
      if (!item) return;
      updateLoadout({
        ...activeLoadout,
        weaponAffixes: rollEquipmentAffixes('weapon', item.level, activeLoadout.weaponQuality || 'pham'),
      });
    } else if (slot === 'helm') {
      const item = activeLoadout.helmId ? ARMOR_MAP[activeLoadout.helmId] : null;
      if (!item) return;
      updateLoadout({
        ...activeLoadout,
        helmAffixes: rollEquipmentAffixes('helm', item.level, activeLoadout.helmQuality || 'pham'),
      });
    } else if (slot === 'ring') {
      const item = activeLoadout.ringId ? ACCESSORY_MAP[activeLoadout.ringId] : null;
      if (!item) return;
      updateLoadout({
        ...activeLoadout,
        ringAffixes: rollEquipmentAffixes('ring', item.level, activeLoadout.ringQuality || 'pham'),
      });
    } else {
      const item = activeLoadout.necklaceId ? ACCESSORY_MAP[activeLoadout.necklaceId] : null;
      if (!item) return;
      updateLoadout({
        ...activeLoadout,
        necklaceAffixes: rollEquipmentAffixes('necklace', item.level, activeLoadout.necklaceQuality || 'pham'),
      });
    }
  };

  const handleClearAllSlots = () => {
    if (storyMode) return;
    updateLoadout({
      weaponId: null,
      weaponEnhance: 0,
      weaponQuality: 'pham',
      weaponAffixes: [],
      helmId: null,
      helmEnhance: 0,
      helmQuality: 'pham',
      helmAffixes: [],
      ringId: null,
      ringEnhance: 0,
      ringQuality: 'pham',
      ringAffixes: [],
      necklaceId: null,
      necklaceEnhance: 0,
      necklaceQuality: 'pham',
      necklaceAffixes: [],
      artifact1Id: null,
      artifact2Id: null,
    });
  };

  function renderWeaponTile(w: WeaponDef) {
    const equipped = activeLoadout.weaponId === w.id;
    const isInspected = inspectedTarget?.kind === 'weapon' && inspectedTarget.item.id === w.id;
    const qMeta = EQUIPMENT_RARITY_META[equipped ? bonuses.weaponQuality : levelToQuality(w.level)];
    return (
      <button
        key={w.id}
        type="button"
        onClick={() => setInspectedTarget({ kind: 'weapon', item: w })}
        title={`${w.viName} (${w.name}) · Lv ${w.level} · +${w.atkMin}–${w.atkMax} Công`}
        className={`relative p-1.5 rounded-[4px] border transition-all cursor-pointer shrink-0 ${
          isInspected
            ? `${qMeta.borderClass} ${qMeta.bgClass} ring-2 ring-[#241F18] shadow-sm`
            : equipped
              ? `${qMeta.borderClass} ${qMeta.bgClass} ring-1 ring-[#241F18]/50`
              : `${qMeta.borderClass} ${qMeta.bgClass} hover:brightness-95`
        }`}
      >
        <EquipmentIcon
          kind={w.category}
          level={w.level}
          name={w.viName}
          itemId={w.id}
          quality={equipped ? bonuses.weaponQuality : undefined}
          size={34}
        />
        {equipped && (
          <span className="absolute -top-1 -right-1 px-1 py-0 text-[9px] font-mono-tab font-bold rounded-[2px] bg-[#241F18] text-[#FAF6EC] leading-tight shadow-xs">
            ✓
          </span>
        )}
      </button>
    );
  }

  function renderArmorTile(a: ArmorDef) {
    const equipped = activeLoadout.helmId === a.id;
    const isInspected = inspectedTarget?.kind === 'helm' && inspectedTarget.item.id === a.id;
    const qMeta = EQUIPMENT_RARITY_META[equipped ? bonuses.helmQuality : levelToQuality(a.level)];
    return (
      <button
        key={a.id}
        type="button"
        onClick={() => setInspectedTarget({ kind: 'helm', item: a })}
        title={`${a.viName} (${a.name}) · Lv ${a.level} · +${a.defense} Giáp`}
        className={`relative p-1.5 rounded-[4px] border transition-all cursor-pointer shrink-0 ${
          isInspected
            ? `${qMeta.borderClass} ${qMeta.bgClass} ring-2 ring-[#241F18] shadow-sm`
            : equipped
              ? `${qMeta.borderClass} ${qMeta.bgClass} ring-1 ring-[#241F18]/50`
              : `${qMeta.borderClass} ${qMeta.bgClass} hover:brightness-95`
        }`}
      >
        <EquipmentIcon
          kind="helm"
          level={a.level}
          name={a.viName}
          itemId={a.id}
          quality={equipped ? bonuses.helmQuality : undefined}
          size={34}
        />
        {equipped && (
          <span className="absolute -top-1 -right-1 px-1 py-0 text-[9px] font-mono-tab font-bold rounded-[2px] bg-[#241F18] text-[#FAF6EC] leading-tight shadow-xs">
            ✓
          </span>
        )}
      </button>
    );
  }

  function renderAccessoryTile(ac: AccessoryDef) {
    const equipped =
      ac.slot === 'ring' ? activeLoadout.ringId === ac.id : activeLoadout.necklaceId === ac.id;
    const isInspected =
      (inspectedTarget?.kind === 'ring' || inspectedTarget?.kind === 'necklace') &&
      inspectedTarget.item.id === ac.id;
    const eqQuality = ac.slot === 'ring' ? bonuses.ringQuality : bonuses.necklaceQuality;
    const qMeta = EQUIPMENT_RARITY_META[equipped ? eqQuality : levelToQuality(ac.level)];
    return (
      <button
        key={ac.id}
        type="button"
        onClick={() => setInspectedTarget({ kind: ac.slot, item: ac })}
        title={`${ac.viName} (${ac.name}) · Lv ${ac.level}`}
        className={`relative p-1.5 rounded-[4px] border transition-all cursor-pointer shrink-0 ${
          isInspected
            ? `${qMeta.borderClass} ${qMeta.bgClass} ring-2 ring-[#241F18] shadow-sm`
            : equipped
              ? `${qMeta.borderClass} ${qMeta.bgClass} ring-1 ring-[#241F18]/50`
              : `${qMeta.borderClass} ${qMeta.bgClass} hover:brightness-95`
        }`}
      >
        <EquipmentIcon
          kind={ac.slot}
          level={ac.level}
          name={ac.viName}
          itemId={ac.id}
          quality={equipped ? eqQuality : undefined}
          size={34}
        />
        {equipped && (
          <span className="absolute -top-1 -right-1 px-1 py-0 text-[9px] font-mono-tab font-bold rounded-[2px] bg-[#241F18] text-[#FAF6EC] leading-tight shadow-xs">
            ✓
          </span>
        )}
      </button>
    );
  }

  function renderArtifactTile(art: ArtifactDefinition) {
    const slotNum =
      activeLoadout.artifact1Id === art.id ? 1 : activeLoadout.artifact2Id === art.id ? 2 : 0;
    const isInspected =
      inspectedTarget?.kind === 'artifact' && inspectedTarget.item.id === art.id;
    const rMeta = ARTIFACT_RARITY_META[art.rarity];
    return (
      <button
        key={art.id}
        type="button"
        onClick={() => setInspectedTarget({ kind: 'artifact', item: art })}
        title={`${art.name} · ${rMeta.label} · ${ELEMENT_VI_LABEL[art.element] || art.element}`}
        className={`relative p-1.5 rounded-[4px] border transition-all cursor-pointer shrink-0 ${
          isInspected
            ? `${rMeta.borderClass} ${rMeta.bgClass} ring-2 ring-[#241F18] shadow-sm`
            : slotNum > 0
              ? `${rMeta.borderClass} ${rMeta.bgClass} ring-1 ring-[#241F18]/50`
              : `${rMeta.borderClass} ${rMeta.bgClass} hover:brightness-95`
        }`}
      >
        <ArtifactIcon
          id={art.id}
          name={art.name}
          element={art.element}
          rarity={art.rarity}
          size={34}
        />
        {slotNum > 0 && (
          <span className="absolute -top-1 -right-1 px-1 py-0 text-[9px] font-mono-tab font-bold rounded-[2px] bg-[#241F18] text-[#FAF6EC] leading-tight shadow-xs">
            {slotNum}
          </span>
        )}
      </button>
    );
  }

  const allFilteredTiles = useMemo(
    () => [
      ...filteredWeapons.map((w) => renderWeaponTile(w)),
      ...filteredArmors.map((a) => renderArmorTile(a)),
      ...filteredAccessories.map((ac) => renderAccessoryTile(ac)),
      ...filteredArtifacts.map((art) => renderArtifactTile(art)),
    ],
    [filteredWeapons, filteredArmors, filteredAccessories, filteredArtifacts, activeLoadout, inspectedTarget]
  );

  // Build 1-line summary of total equipped stats
  const summaryParts: string[] = [];
  if (bonuses.atkMax > 0) summaryParts.push(`+${bonuses.atkMin}–${bonuses.atkMax} Công`);
  if (bonuses.armor > 0) summaryParts.push(`+${bonuses.armor} Giáp`);
  if (bonuses.maxHp > 0) summaryParts.push(`+${bonuses.maxHp} HP`);
  if (bonuses.maxChakra > 0) summaryParts.push(`+${bonuses.maxChakra} NL`);
  if (bonuses.dmgPct > 0) summaryParts.push(`+${bonuses.dmgPct}% ST`);
  if (bonuses.elemDmgPct > 0) summaryParts.push(`+${bonuses.elemDmgPct}% Ngũ hành`);
  if (bonuses.critPct > 0) summaryParts.push(`+${bonuses.critPct}% Bạo`);
  if (bonuses.armorBreak > 0) summaryParts.push(`+${bonuses.armorBreak} Phá giáp`);
  if (bonuses.lifestealPct > 0) summaryParts.push(`+${bonuses.lifestealPct}% Hút máu`);
  if (bonuses.dodgePct > 0) summaryParts.push(`+${bonuses.dodgePct}% Né`);
  if (bonuses.blockPct > 0) summaryParts.push(`+${bonuses.blockPct}% Đỡ`);
  if (bonuses.aptitude > 0) summaryParts.push(`+${bonuses.aptitude} Tư chất`);
  if (bonuses.hasRevive) summaryParts.push('Hồi sinh');

  const slotConfigs: {
    key: ActiveSlotKey;
    shortLabel: string;
    title: string;
    occupied: boolean;
    enhance?: number;
    rarityClasses?: string;
    icon: React.ReactNode;
    onClick: () => void;
  }[] = [
    {
      key: 'weapon',
      shortLabel: 'Vũ khí',
      title: bonuses.weapon
        ? `Vũ khí: ${bonuses.weapon.viName} — Bấm để xem chi tiết`
        : 'Ô Vũ khí: Trống — Bấm để chọn vũ khí',
      occupied: Boolean(bonuses.weapon),
      enhance: bonuses.weapon ? bonuses.weaponEnhance : 0,
      rarityClasses: bonuses.weapon
        ? `${EQUIPMENT_RARITY_META[bonuses.weaponQuality].borderClass} ${EQUIPMENT_RARITY_META[bonuses.weaponQuality].bgClass}`
        : undefined,
      icon: bonuses.weapon ? (
        <EquipmentIcon
          kind={bonuses.weapon.category}
          level={bonuses.weapon.level}
          name={bonuses.weapon.viName}
          itemId={bonuses.weapon.id}
          quality={bonuses.weaponQuality}
          size={36}
        />
      ) : null,
      onClick: () => {
        setFocusedSlot('weapon');
        if (bonuses.weapon) {
          setInspectedTarget({ kind: 'weapon', item: bonuses.weapon });
        } else {
          setFilter('sharp');
        }
      },
    },
    {
      key: 'helm',
      shortLabel: 'Giáp',
      title: bonuses.helm
        ? `Giáp: ${bonuses.helm.viName} — Bấm để xem chi tiết`
        : 'Ô Giáp: Trống — Bấm để chọn giáp',
      occupied: Boolean(bonuses.helm),
      enhance: bonuses.helm ? bonuses.helmEnhance : 0,
      rarityClasses: bonuses.helm
        ? `${EQUIPMENT_RARITY_META[bonuses.helmQuality].borderClass} ${EQUIPMENT_RARITY_META[bonuses.helmQuality].bgClass}`
        : undefined,
      icon: bonuses.helm ? (
        <EquipmentIcon
          kind="helm"
          level={bonuses.helm.level}
          name={bonuses.helm.viName}
          itemId={bonuses.helm.id}
          quality={bonuses.helmQuality}
          size={36}
        />
      ) : null,
      onClick: () => {
        setFocusedSlot('helm');
        if (bonuses.helm) {
          setInspectedTarget({ kind: 'helm', item: bonuses.helm });
        } else {
          setFilter('helm');
        }
      },
    },
    {
      key: 'ring',
      shortLabel: 'Nhẫn',
      title: bonuses.ring
        ? `Nhẫn: ${bonuses.ring.viName} — Bấm để xem chi tiết`
        : 'Ô Nhẫn: Trống — Bấm để chọn nhẫn',
      occupied: Boolean(bonuses.ring),
      enhance: bonuses.ring ? bonuses.ringEnhance : 0,
      rarityClasses: bonuses.ring
        ? `${EQUIPMENT_RARITY_META[bonuses.ringQuality].borderClass} ${EQUIPMENT_RARITY_META[bonuses.ringQuality].bgClass}`
        : undefined,
      icon: bonuses.ring ? (
        <EquipmentIcon
          kind="ring"
          level={bonuses.ring.level}
          name={bonuses.ring.viName}
          itemId={bonuses.ring.id}
          quality={bonuses.ringQuality}
          size={36}
        />
      ) : null,
      onClick: () => {
        setFocusedSlot('ring');
        if (bonuses.ring) {
          setInspectedTarget({ kind: 'ring', item: bonuses.ring });
        } else {
          setFilter('ring');
        }
      },
    },
    {
      key: 'necklace',
      shortLabel: 'Dây',
      title: bonuses.necklace
        ? `Dây chuyền: ${bonuses.necklace.viName} — Bấm để xem chi tiết`
        : 'Ô Dây chuyền: Trống — Bấm để chọn dây chuyền',
      occupied: Boolean(bonuses.necklace),
      enhance: bonuses.necklace ? bonuses.necklaceEnhance : 0,
      rarityClasses: bonuses.necklace
        ? `${EQUIPMENT_RARITY_META[bonuses.necklaceQuality].borderClass} ${EQUIPMENT_RARITY_META[bonuses.necklaceQuality].bgClass}`
        : undefined,
      icon: bonuses.necklace ? (
        <EquipmentIcon
          kind="necklace"
          level={bonuses.necklace.level}
          name={bonuses.necklace.viName}
          itemId={bonuses.necklace.id}
          quality={bonuses.necklaceQuality}
          size={36}
        />
      ) : null,
      onClick: () => {
        setFocusedSlot('necklace');
        if (bonuses.necklace) {
          setInspectedTarget({ kind: 'necklace', item: bonuses.necklace });
        } else {
          setFilter('necklace');
        }
      },
    },
    {
      key: 'artifact1',
      shortLabel: 'PB 1',
      title: bonuses.artifact1
        ? `Pháp bảo 1: ${bonuses.artifact1.name} — Bấm để xem chi tiết`
        : 'Pháp bảo 1: Trống — Bấm để chọn pháp bảo',
      occupied: Boolean(bonuses.artifact1),
      rarityClasses: bonuses.artifact1
        ? `${ARTIFACT_RARITY_META[bonuses.artifact1.rarity].borderClass} ${ARTIFACT_RARITY_META[bonuses.artifact1.rarity].bgClass}`
        : undefined,
      icon: bonuses.artifact1 ? (
        <ArtifactIcon
          id={bonuses.artifact1.id}
          name={bonuses.artifact1.name}
          element={bonuses.artifact1.element}
          rarity={bonuses.artifact1.rarity}
          size={36}
        />
      ) : null,
      onClick: () => {
        setFocusedSlot('artifact1');
        if (bonuses.artifact1) {
          setInspectedTarget({ kind: 'artifact', item: bonuses.artifact1 });
        } else {
          setFilter('artifact');
        }
      },
    },
    {
      key: 'artifact2',
      shortLabel: 'PB 2',
      title: bonuses.artifact2
        ? `Pháp bảo 2: ${bonuses.artifact2.name} — Bấm để xem chi tiết`
        : 'Pháp bảo 2: Trống — Bấm để chọn pháp bảo',
      occupied: Boolean(bonuses.artifact2),
      rarityClasses: bonuses.artifact2
        ? `${ARTIFACT_RARITY_META[bonuses.artifact2.rarity].borderClass} ${ARTIFACT_RARITY_META[bonuses.artifact2.rarity].bgClass}`
        : undefined,
      icon: bonuses.artifact2 ? (
        <ArtifactIcon
          id={bonuses.artifact2.id}
          name={bonuses.artifact2.name}
          element={bonuses.artifact2.element}
          rarity={bonuses.artifact2.rarity}
          size={36}
        />
      ) : null,
      onClick: () => {
        setFocusedSlot('artifact2');
        if (bonuses.artifact2) {
          setInspectedTarget({ kind: 'artifact', item: bonuses.artifact2 });
        } else {
          setFilter('artifact');
        }
      },
    },
  ];

  const renderDetailModal = () => {
    if (!inspectedTarget) return null;

    if (inspectedTarget.kind === 'artifact') {
      const art = inspectedTarget.item;
      const rarityMeta = ARTIFACT_RARITY_META[art.rarity];
      const modLines = formatArtifactModLines(art);
      const inSlot1 = activeLoadout.artifact1Id === art.id;
      const inSlot2 = activeLoadout.artifact2Id === art.id;

      return (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Chi tiết pháp bảo ${art.name}`}
          onClick={() => setInspectedTarget(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#241F18]/50 backdrop-blur-[2px] p-3 sm:p-4 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[440px] my-auto bg-[#FAF6EC] border border-gold/70 rounded-[4px] shadow-[0_20px_50px_rgba(36,31,24,0.35)] p-4 sm:p-5 space-y-3.5 max-h-[90vh] overflow-y-auto"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3 border-b border-[#CFC3AA] pb-3">
              <div className="flex items-center gap-3 min-w-0">
                <ArtifactIcon
                  id={art.id}
                  name={art.name}
                  element={art.element}
                  rarity={art.rarity}
                  size={46}
                />
                <div className="min-w-0">
                  <h3 className="font-display text-base sm:text-lg font-bold text-[#241F18] leading-tight truncate">
                    {art.name}
                  </h3>
                  <p className="text-xs text-[#5B5244] mt-0.5">
                    <span>Pháp bảo</span>
                    <span aria-hidden="true"> · </span>
                    <span className={`font-semibold ${rarityMeta.textClass}`}>
                      {rarityMeta.label}
                    </span>
                    <span aria-hidden="true"> · </span>
                    <span>{ELEMENT_VI_LABEL[art.element] || art.element}</span>
                    {(inSlot1 || inSlot2) && (
                      <span className="text-[#255436] font-semibold">
                        {' '}
                        · Đang ở PB {inSlot1 ? 1 : 2}
                      </span>
                    )}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setInspectedTarget(null)}
                aria-label="Đóng chi tiết pháp bảo"
                className="text-[#5B5244] hover:text-[#241F18] p-1 rounded-[2px] hover:bg-[#EFE9DA] cursor-pointer shrink-0 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Mods & Description */}
            <div className="space-y-2.5 text-xs">
              {modLines.length > 0 && (
                <div className="bg-[#F4EFE2] p-2.5 rounded-[3px] border border-[#E3DAC5] space-y-1">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-gold">
                    Hiệu ứng pháp bảo
                  </div>
                  <ul className="space-y-0.5 font-mono-tab text-[#255436]">
                    {modLines.map((line, i) => (
                      <li key={i}>{line}</li>
                    ))}
                  </ul>
                </div>
              )}

              <p className="text-[#241F18] leading-relaxed bg-[#F4EFE2] p-2.5 rounded-[3px] border border-[#E3DAC5]">
                {art.description}
              </p>
            </div>

            {/* Assign / Unequip PB 1 or PB 2 */}
            <div className="space-y-2 border-t border-[#CFC3AA] pt-3">
              <div className="flex items-center justify-between text-xs font-semibold text-[#241F18]">
                <span>
                  {inSlot1 || inSlot2
                    ? `Đang gắn ở Pháp bảo ${inSlot1 ? 1 : 2}. Đổi ô:`
                    : 'Gắn pháp bảo này vào ô:'}
                </span>
                {(inSlot1 || inSlot2) && !storyMode && (
                  <button
                    type="button"
                    onClick={() => assignArtifactSlot(inSlot1 ? 1 : 2, null)}
                    className="text-xs text-[#8F2424] font-medium hover:underline cursor-pointer"
                  >
                    Gỡ khỏi PB {inSlot1 ? 1 : 2}
                  </button>
                )}
              </div>

              {storyMode ? (
                <p className="text-[11px] text-[#5B5244] italic">
                  Trong trò chơi không thể tự chỉnh sửa từ danh mục tổng. Hãy dùng Túi trữ vật.
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {([1, 2] as const).map((slotNum) => {
                    const isSame =
                      (slotNum === 1 && inSlot1) || (slotNum === 2 && inSlot2);
                    const occupiedBy =
                      slotNum === 1 ? bonuses.artifact1?.name : bonuses.artifact2?.name;
                    return (
                      <button
                        key={slotNum}
                        type="button"
                        onClick={() => assignArtifactSlot(slotNum, art.id)}
                        className={`py-2 px-2.5 rounded-[3px] border text-xs transition-colors cursor-pointer text-center ${
                          isSame
                            ? 'border-[#2D6340] bg-[#2D6340]/15 text-[#255436] font-bold'
                            : 'border-[#CFC3AA] bg-[#F4EFE2] text-[#241F18] hover:border-gold'
                        }`}
                      >
                        <div>Pháp bảo {slotNum}</div>
                        {occupiedBy && !isSame && (
                          <div className="text-[10px] text-[#756A59] truncate mt-0.5">
                            Đang dùng: {occupiedBy}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      );
    }

    // Gear detail modal (weapon / helm / ring / necklace)
    const slot: EquipmentSlot = inspectedTarget.kind;
    const item = inspectedTarget.item;
    const tier = getEquipmentTierInfo(item.level);

    const isEquipped =
      slot === 'weapon'
        ? activeLoadout.weaponId === item.id
        : slot === 'helm'
          ? activeLoadout.helmId === item.id
          : slot === 'ring'
            ? activeLoadout.ringId === item.id
            : activeLoadout.necklaceId === item.id;

    const quality: EquipmentQuality = isEquipped
      ? slot === 'weapon'
        ? bonuses.weaponQuality
        : slot === 'helm'
          ? bonuses.helmQuality
          : slot === 'ring'
            ? bonuses.ringQuality
            : bonuses.necklaceQuality
      : 'pham';

    const enhance = isEquipped
      ? slot === 'weapon'
        ? bonuses.weaponEnhance
        : slot === 'helm'
          ? bonuses.helmEnhance
          : slot === 'ring'
            ? bonuses.ringEnhance
            : bonuses.necklaceEnhance
      : 0;

    const affixes: EquipmentAffix[] = isEquipped
      ? slot === 'weapon'
        ? bonuses.weaponAffixes
        : slot === 'helm'
          ? bonuses.helmAffixes
          : slot === 'ring'
            ? bonuses.ringAffixes
            : bonuses.necklaceAffixes
      : [];

    const rarityMeta = EQUIPMENT_RARITY_META[quality];
    const mult = getEquipmentEnhanceMult(enhance);
    const slotLabel =
      slot === 'weapon'
        ? WEAPON_CATEGORY_META[(item as WeaponDef).category].label
        : slot === 'helm'
          ? 'Giáp'
          : slot === 'ring'
            ? 'Nhẫn'
            : 'Dây chuyền';

    let baseStatLabel = '';
    if (slot === 'weapon') {
      const w = item as WeaponDef;
      baseStatLabel = `+${Math.round(w.atkMin * mult)}–${Math.round(w.atkMax * mult)} Công`;
    } else if (slot === 'helm') {
      const h = item as ArmorDef;
      baseStatLabel = `+${Math.round(h.defense * mult)} Giáp`;
    }

    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Chi tiết trang bị ${item.viName}`}
        onClick={() => setInspectedTarget(null)}
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#241F18]/50 backdrop-blur-[2px] p-3 sm:p-4 overflow-y-auto"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="relative w-full max-w-[460px] my-auto bg-[#FAF6EC] border border-gold/70 rounded-[4px] shadow-[0_20px_50px_rgba(36,31,24,0.35)] p-4 sm:p-5 space-y-3.5 max-h-[90vh] overflow-y-auto"
        >
          {/* Modal Header */}
          <div className="flex items-start justify-between gap-3 border-b border-[#CFC3AA] pb-3">
            <div className="flex items-center gap-3 min-w-0">
              <EquipmentIcon
                kind={slot === 'weapon' ? (item as WeaponDef).category : slot}
                level={item.level}
                name={item.viName}
                itemId={item.id}
                quality={isEquipped ? quality : undefined}
                size={46}
              />
              <div className="min-w-0">
                <h3 className="font-display text-base sm:text-lg font-bold text-[#241F18] leading-tight truncate">
                  {item.viName}
                  {isEquipped && enhance > 0 && (
                    <span className="ml-1.5 font-mono-tab text-gold">+{enhance}</span>
                  )}
                </h3>
                <p className="text-xs text-[#5B5244] mt-0.5">
                  {item.name} ·{' '}
                  <span className={`font-semibold ${getTierTextClass(item.level)}`}>
                    Lv {item.level} · {tier.label}
                  </span>{' '}
                  · <span>{slotLabel}</span>
                  {isEquipped && (
                    <span className={`font-semibold ${rarityMeta.textClass}`}>
                      {' '}
                      · {rarityMeta.label}
                    </span>
                  )}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setInspectedTarget(null)}
              aria-label="Đóng chi tiết trang bị"
              className="text-[#5B5244] hover:text-[#241F18] p-1 rounded-[2px] hover:bg-[#EFE9DA] cursor-pointer shrink-0 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Stats & Description */}
          <div className="space-y-2.5 text-xs">
            {(baseStatLabel || (isEquipped && affixes.length > 0)) && (
              <div className="bg-[#F4EFE2] p-2.5 rounded-[3px] border border-[#E3DAC5] space-y-1">
                {baseStatLabel && (
                  <div className="font-mono-tab font-semibold text-[#255436]">
                    {baseStatLabel}
                  </div>
                )}
                {isEquipped && affixes.length > 0 && (
                  <ul className="space-y-0.5 font-mono-tab text-[#241F18]">
                    {affixes.map((af, idx) => (
                      <li key={`${af.key}-${idx}`}>{formatAffixLabel(af, enhance)}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            <p className="text-[#241F18] leading-relaxed bg-[#F4EFE2] p-2.5 rounded-[3px] border border-[#E3DAC5]">
              {item.viDescription}
            </p>
          </div>

          {/* Equip / Unequip */}
          <div className="border-t border-[#CFC3AA] pt-3 flex items-center justify-between gap-2">
            {storyMode ? (
              <div className="inline-flex items-center gap-1.5 text-[11px] text-[#5B5244]">
                <Lock className="w-3.5 h-3.5 text-[#8F2424]" />
                <span>Chế độ trò chơi: đổi trang bị qua Túi trữ vật.</span>
              </div>
            ) : isEquipped ? (
              <>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#255436]">
                  <Check className="w-3.5 h-3.5" />
                  Đang trang bị
                </span>
                <button
                  type="button"
                  onClick={() => updateSlot(slot, null)}
                  className="px-3.5 py-1.5 text-xs font-semibold rounded-[3px] border border-[#A83232]/45 bg-[#A83232]/10 hover:bg-[#A83232]/18 text-[#8F2424] cursor-pointer transition-colors"
                >
                  Tháo ra
                </button>
              </>
            ) : (
              <>
                <span className="text-xs text-[#5B5244]">
                  {slot === 'ring' || slot === 'necklace'
                    ? 'Trang bị sẽ tự ngẫu nhiên 1–2 dòng phụ.'
                    : 'Trang bị vào ô tương ứng.'}
                </span>
                <button
                  type="button"
                  onClick={() => updateSlot(slot, item.id)}
                  className="px-4 py-1.5 text-xs font-semibold rounded-[3px] bg-gold hover:bg-gold-hover text-[#FAF6EC] cursor-pointer transition-colors shadow-xs shrink-0"
                >
                  Trang bị
                </button>
              </>
            )}
          </div>

          {/* Workbench Tuning (Enhance, Quality, Reroll) when equipped and !storyMode */}
          {!storyMode && isEquipped && (
            <div className="border-t border-[#CFC3AA] pt-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#241F18]">
                  Cường hóa & Phẩm chất
                </span>
                <button
                  type="button"
                  onClick={() => rerollSlot(slot)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium bg-[#EFE9DA] hover:bg-[#E3DAC5] border border-[#CFC3AA] text-[#241F18] rounded-[3px] cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3 text-gold" />
                  <span>Tẩy dòng</span>
                </button>
              </div>

              {/* Enhance Row */}
              <div className="flex items-center justify-between gap-2 bg-[#F4EFE2] px-2.5 py-1.5 rounded-[3px] border border-[#E3DAC5]">
                <span className="text-xs text-[#5B5244]">Cường hóa (+0..+12)</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={enhance <= 0}
                    onClick={() => updateEnhance(slot, -1)}
                    className="p-1 rounded-[2px] border border-[#CFC3AA] bg-[#FAF6EC] hover:border-gold disabled:opacity-40 cursor-pointer"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="w-8 text-center font-mono-tab text-xs font-bold text-gold">
                    +{enhance}
                  </span>
                  <button
                    type="button"
                    disabled={enhance >= MAX_EQUIPMENT_ENHANCE}
                    onClick={() => updateEnhance(slot, 1)}
                    className="p-1 rounded-[2px] border border-[#CFC3AA] bg-[#FAF6EC] hover:border-gold disabled:opacity-40 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {/* Quality Selector */}
              <div className="grid grid-cols-6 gap-1">
                {EQUIPMENT_RARITY_ORDER.map((qId) => {
                  const qMeta = EQUIPMENT_RARITY_META[qId];
                  const active = quality === qId;
                  return (
                    <button
                      key={qId}
                      type="button"
                      onClick={() => updateQuality(slot, qId)}
                      className={`py-1 px-1 text-[11px] rounded-[3px] border transition-colors cursor-pointer text-center ${
                        qMeta.borderClass
                      } ${qMeta.bgClass} ${qMeta.textClass} ${
                        active
                          ? 'ring-2 ring-[#241F18] font-bold shadow-xs'
                          : 'opacity-80 hover:opacity-100 font-medium'
                      }`}
                    >
                      {qMeta.shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Top Toolbar: Side Toggle (if !storyMode) + Search Toggle + Clear 6 Slots */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        {!storyMode ? (
          <div className="inline-flex border border-[#CFC3AA] bg-[#ECE5D5] rounded-[3px] p-0.5">
            <button
              type="button"
              onClick={() => setSide('player')}
              className={`px-3 py-1 text-xs font-semibold rounded-[2px] cursor-pointer transition-colors ${
                effectiveSide === 'player'
                  ? 'bg-[#241F18] text-[#FAF6EC] shadow-xs'
                  : 'text-[#5B5244] hover:text-[#241F18]'
              }`}
            >
              Phe ta ({playerBuild.name})
            </button>
            <button
              type="button"
              onClick={() => setSide('enemy')}
              className={`px-3 py-1 text-xs font-semibold rounded-[2px] cursor-pointer transition-colors ${
                effectiveSide === 'enemy'
                  ? 'bg-[#8F2424] text-[#FAF6EC] shadow-xs'
                  : 'text-[#5B5244] hover:text-[#241F18]'
              }`}
            >
              Đối thủ ({bossBuild?.name || 'Mục tiêu'})
            </button>
          </div>
        ) : (
          <div className="inline-flex items-center gap-1.5 text-xs text-[#5B5244]">
            <Lock className="w-3.5 h-3.5 text-[#8F2424]" />
            <span>Trang bị {activeBuild.name} · Chỉ xem chi tiết</span>
          </div>
        )}

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowSearch((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-[3px] border cursor-pointer transition-colors ${
              showSearch
                ? 'bg-gold/15 border-gold text-gold font-semibold'
                : 'bg-[#FAF6EC] border-[#CFC3AA] text-[#5B5244] hover:text-[#241F18]'
            }`}
          >
            <Search className="w-3.5 h-3.5" />
            <span>Tìm kiếm / Lọc</span>
          </button>

          {!storyMode && (
            <button
              type="button"
              onClick={handleClearAllSlots}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#8F2424] hover:bg-[#8F2424]/10 rounded-[3px] border border-transparent hover:border-[#8F2424]/30 cursor-pointer transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Xóa 6 ô</span>
            </button>
          )}
        </div>
      </div>

      {/* 6 Active Slots (4 Trang bị + 2 Pháp bảo on 1 single horizontal row) */}
      <div className="border border-[#CFC3AA] bg-[#FAF6EC] rounded-[4px] shadow-[0_2px_8px_rgba(36,31,24,0.04)] p-2.5 sm:p-3">
        <div className="grid grid-cols-6 gap-2 sm:gap-3">
          {slotConfigs.map((slot) => {
            const isSelected = focusedSlot === slot.key;
            return (
              <button
                key={slot.key}
                type="button"
                onClick={slot.onClick}
                title={slot.title}
                className={`relative flex items-center justify-center h-14 sm:h-16 rounded-[4px] border transition-all cursor-pointer ${
                  slot.rarityClasses
                    ? isSelected
                      ? `${slot.rarityClasses} ring-2 ring-[#241F18] shadow-sm`
                      : `${slot.rarityClasses} hover:brightness-95`
                    : isSelected
                      ? 'border-gold bg-gold/14 ring-2 ring-gold/70 shadow-sm'
                      : 'border-[#CFC3AA] bg-[#F4EFE2] hover:border-gold/60 hover:bg-[#ECE5D5]'
                }`}
              >
                <span
                  className={`absolute top-1 left-1.5 text-[9px] sm:text-[10px] font-semibold leading-none ${
                    isSelected ? 'text-gold' : 'text-[#756A59]'
                  }`}
                >
                  {slot.shortLabel}
                </span>

                {slot.icon ? (
                  slot.icon
                ) : (
                  <span className="text-xs text-[#9B8F7D] font-mono-tab select-none">
                    +
                  </span>
                )}

                {slot.enhance && slot.enhance > 0 ? (
                  <span className="absolute bottom-1 right-1.5 font-mono-tab text-[10px] font-bold text-gold leading-none">
                    +{slot.enhance}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        {/* Crisp 1-line summary of active equipment + artifact bonuses */}
        <div className="mt-2.5 pt-2 border-t border-[#CFC3AA]/60 flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <span className="text-[#5B5244] font-mono-tab truncate">
            {summaryParts.length > 0 ? (
              <span className="text-[#255436] font-medium">
                Tổng cộng thêm: {summaryParts.join(' · ')}
              </span>
            ) : (
              'Chưa trang bị món nào · Bấm vào ô hoặc vật phẩm bên dưới để xem chi tiết'
            )}
          </span>
          <span className="text-[#756A59] shrink-0">4 trang bị · 2 pháp bảo</span>
        </div>
      </div>

      {/* Collapsible Search & Filter Bar */}
      {showSearch && (
        <div className="space-y-3 p-3 sm:p-4 border border-[#CFC3AA] bg-[#ECE5D5]/80 rounded-[4px] shadow-xs">
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#5B5244] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm theo tên trang bị, pháp bảo hoặc mô tả..."
                className="w-full pl-9 pr-8 py-2 text-xs sm:text-sm bg-[#FAF6EC] border border-[#CFC3AA] rounded-[3px] text-[#241F18] placeholder:text-[#756A59] focus:outline-none focus:border-gold"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#5B5244] hover:text-[#241F18] p-0.5 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setSortAsc((v) => !v)}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium bg-[#FAF6EC] border border-[#CFC3AA] hover:border-gold rounded-[3px] text-[#241F18] cursor-pointer shrink-0"
            >
              <ArrowUpDown className="w-3.5 h-3.5 text-gold" />
              <span>{sortAsc ? 'Cấp tăng dần' : 'Cấp giảm dần'}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {FILTER_TABS.map((t) => {
              const isActive = filter === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setFilter(isActive && t.id !== 'all' ? 'all' : t.id)}
                  className={`px-2.5 py-1 text-xs rounded-[3px] cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                    isActive
                      ? t.id === 'all'
                        ? 'bg-gold text-[#FAF6EC] font-semibold shadow-xs'
                        : 'bg-[#241F18] text-[#FAF6EC] font-semibold shadow-xs'
                      : 'bg-[#FAF6EC] text-[#5B5244] hover:text-[#241F18] border border-[#CFC3AA]'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Equipment & Artifact Square Tile Board (Nhóm vs Lưới Gộp) */}
      <div className="border border-[#CFC3AA] bg-[#FAF6EC] rounded-[4px] shadow-[0_2px_8px_rgba(36,31,24,0.04)] p-2.5 sm:p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2 pb-1 border-b border-[#CFC3AA]/60">
          <div className="flex flex-wrap items-center gap-1.5">
            {FILTER_TABS.map((t) => {
              const isActive = filter === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setFilter(t.id)}
                  className={`px-2 py-0.5 text-[11px] rounded-[3px] cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                    isActive
                      ? 'bg-[#241F18] text-[#FAF6EC] font-semibold'
                      : 'text-[#5B5244] hover:text-[#241F18] hover:bg-[#EFE9DA]'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1 border border-[#CFC3AA] bg-[#EFE9DA] p-0.5 rounded-[3px] shrink-0">
            <button
              type="button"
              onClick={() => setDisplayMode('columns')}
              className={`px-2.5 py-1 text-xs font-medium rounded-[2px] cursor-pointer transition-colors whitespace-nowrap ${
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
              className={`px-2.5 py-1 text-xs font-medium rounded-[2px] cursor-pointer transition-colors whitespace-nowrap ${
                displayMode === 'grid'
                  ? 'bg-gold text-[#FAF6EC] font-semibold shadow-xs'
                  : 'text-[#5B5244] hover:text-[#241F18]'
              }`}
            >
              Lưới Gộp
            </button>
          </div>
        </div>

        {allFilteredTiles.length === 0 ? (
          <p className="text-xs text-[#5B5244] text-center py-6 rounded-[4px] border border-[#CFC3AA] bg-[#F4EFE2]">
            Không tìm thấy trang bị hoặc pháp bảo nào khớp với bộ lọc.
          </p>
        ) : displayMode === 'columns' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 items-stretch">
            {groupedBoard.map((group) => (
              <div
                key={group.id}
                className={`flex flex-col rounded-[4px] border border-[#D5C9B1] bg-[#F7F3E9] p-2.5 shadow-2xs hover:border-gold/50 transition-colors ${
                  group.id === 'artifact' ? 'sm:col-span-2 lg:col-span-2' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-1.5 border-b border-[#E3DAC5] pb-1.5 mb-2">
                  <span className={`text-xs font-bold truncate ${group.accentClass}`}>
                    {group.label}
                  </span>
                  <span className="font-mono-tab text-[10px] text-[#756A59]">
                    {group.tiles.length}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5 content-start">{group.tiles}</div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-3 rounded-[4px] border border-[#D5C9B1] bg-[#F7F3E9]">
            <div className="grid grid-cols-6 sm:grid-cols-8 md:grid-cols-10 lg:grid-cols-12 gap-2 justify-items-center">
              {allFilteredTiles}
            </div>
          </div>
        )}
      </div>

      {renderDetailModal()}
    </div>
  );
};
