import React, { useMemo, useState } from 'react';
import {
  Backpack,
  Check,
  Coins,
  FlaskConical,
  Lock,
  ShoppingBag,
  Sparkles,
  Tag,
} from 'lucide-react';
import type { CollectedEquipmentItem, RoguelikeRunState, ShopItem } from '../../types/story';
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
import {
  getEffectiveShopPrice,
  getEquipmentDisplayMeta,
  getEquipmentSellPrice,
  getPillSellPrice,
} from '../../engine/roguelike';

interface MarketPanelProps {
  runState: RoguelikeRunState;
  onBuyItem: (itemId: string) => void;
  onSellEquipment: (uid: string) => void;
  onSellPill: (pillId: string, amount?: number) => void;
  onOpenPouch: () => void;
  notice: string | null;
  error: string | null;
  onClearFeedback: () => void;
}

type BuyFilter = 'all' | 'equipment' | 'pill' | 'special';

const PILL_RARITY_STYLE: Record<'linh' | 'huyen' | 'than', { label: string; textClass: string; borderClass: string; bgClass: string }> = {
  linh: { label: 'Linh đan', textClass: 'text-[#236B3B]', borderClass: 'border-[#3E9158]', bgClass: 'bg-[#E5F2E9]' },
  huyen: { label: 'Huyền đan', textClass: 'text-[#1E5C8A]', borderClass: 'border-[#3B7FB8]', bgClass: 'bg-[#E4EFF8]' },
  than: { label: 'Thần đan', textClass: 'text-[#A32222]', borderClass: 'border-[#C83737]', bgClass: 'bg-[#FBE6E6]' },
};

function renderEquipmentSpecLines(item: CollectedEquipmentItem): {
  iconKind: 'sharp' | 'blunt' | 'fist' | 'helm' | 'ring' | 'necklace';
  level: number;
  baseStat: string;
} {
  const mult = getEquipmentEnhanceMult(item.enhance);
  if (item.slot === 'weapon') {
    const def = WEAPON_MAP[item.itemId];
    return {
      iconKind: def?.category || 'sharp',
      level: def?.level || 1,
      baseStat: def
        ? `+${Math.round(def.atkMin * mult)}–${Math.round(def.atkMax * mult)} Công`
        : '',
    };
  }
  if (item.slot === 'helm') {
    const def = ARMOR_MAP[item.itemId];
    return {
      iconKind: 'helm',
      level: def?.level || 1,
      baseStat: def ? `+${Math.round(def.defense * mult)} Giáp` : '',
    };
  }
  const def = ACCESSORY_MAP[item.itemId];
  return {
    iconKind: item.slot === 'ring' ? 'ring' : 'necklace',
    level: def?.level || 1,
    baseStat: '',
  };
}

export const MarketPanel: React.FC<MarketPanelProps> = ({
  runState,
  onBuyItem,
  onSellEquipment,
  onSellPill,
  onOpenPouch,
  notice,
  error,
  onClearFeedback,
}) => {
  const [mode, setMode] = useState<'buy' | 'sell'>('buy');
  const [buyFilter, setBuyFilter] = useState<BuyFilter>('all');

  const player = runState.player;
  const discountPct = runState.marketDiscountPct || 0;
  const marketItems = runState.marketItems || [];
  const equippedUids = player.equippedBagUids || {};
  const bagGear = player.equipmentBag || [];
  const bagPills = player.consumableBag || [];

  const filteredBuyItems = useMemo(() => {
    if (buyFilter === 'all') return marketItems;
    if (buyFilter === 'equipment') return marketItems.filter((i) => i.kind === 'equipment');
    if (buyFilter === 'pill') return marketItems.filter((i) => i.kind === 'pill');
    return marketItems.filter((i) => i.kind === 'artifact' || i.kind === 'skill');
  }, [buyFilter, marketItems]);

  const pillCountMap = useMemo(() => {
    const map: Record<string, number> = {};
    for (const s of bagPills) {
      map[s.pillId] = s.quantity;
    }
    return map;
  }, [bagPills]);

  const renderBuyRow = (item: ShopItem) => {
    const maxStock = typeof item.stock === 'number' ? item.stock : 1;
    const sold = item.soldCount || (item.purchased ? 1 : 0);
    const remaining = Math.max(0, maxStock - sold);
    const soldOut = remaining <= 0;
    const finalPrice = getEffectiveShopPrice(item.price, discountPct);
    const canAfford = player.yangYuanStones >= finalPrice && !soldOut;

    if (item.kind === 'equipment' && item.equipmentData) {
      const eq = item.equipmentData;
      const rarity = EQUIPMENT_RARITY_META[eq.quality] || EQUIPMENT_RARITY_META.pham;
      const meta = getEquipmentDisplayMeta(eq);
      const spec = renderEquipmentSpecLines(eq);

      return (
        <div
          key={item.id}
          className={`p-3.5 rounded-[3px] border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            soldOut ? 'bg-[#EFE9DA]/60 border-[#CFC3AA] opacity-70' : 'bg-[#FAF6EC] border-[#CFC3AA]'
          }`}
        >
          <div className="flex items-start gap-3 min-w-0">
            <div className={`p-1.5 rounded-[3px] border shrink-0 ${rarity.borderClass} ${rarity.bgClass}`}>
              <EquipmentIcon
                kind={spec.iconKind}
                level={spec.level}
                name={meta.name}
                itemId={eq.itemId}
                quality={eq.quality}
                size={36}
              />
            </div>
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className="text-sm font-bold text-[#241F18]">{meta.name}</span>
                <span className={`text-xs font-semibold ${rarity.textClass}`}>{rarity.label}</span>
                <span className="text-xs text-[#5B5244] font-mono-tab">
                  · {meta.slotLabel} · Cấp {spec.level}
                </span>
              </div>
              <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs font-mono-tab">
                {spec.baseStat && (
                  <span className="font-semibold text-[#2D6340]">{spec.baseStat}</span>
                )}
                {eq.affixes.map((af, idx) => (
                  <span key={`${item.id}-af-${idx}`} className="text-[#3A3227]">
                    {formatAffixLabel(af, eq.enhance)}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
            <div className="text-right font-mono-tab">
              <div className="text-sm font-bold text-gold">
                {finalPrice} đá
              </div>
              {discountPct > 0 && finalPrice < item.price && (
                <div className="text-[10px] line-through text-[#756A59]">{item.price} đá</div>
              )}
            </div>
            {soldOut ? (
              <span className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold text-[#236B3B]">
                <Check className="w-3.5 h-3.5" />
                Đã mua
              </span>
            ) : (
              <button
                type="button"
                disabled={!canAfford}
                onClick={() => onBuyItem(item.id)}
                className={`px-4 py-2 text-xs font-semibold rounded-[3px] transition-colors whitespace-nowrap ${
                  canAfford
                    ? 'bg-[#241F18] hover:bg-[#3A3227] text-[#FAF6EC] cursor-pointer'
                    : 'bg-[#E3DAC5] text-[#756A59] cursor-not-allowed'
                }`}
              >
                Mua
              </button>
            )}
          </div>
        </div>
      );
    }

    if (item.kind === 'pill') {
      const pill = PILL_MAP[item.refId];
      const rStyle = pill ? PILL_RARITY_STYLE[pill.rarity] : PILL_RARITY_STYLE.linh;
      const inBagQty = pillCountMap[item.refId] || 0;

      return (
        <div
          key={item.id}
          className={`p-3.5 rounded-[3px] border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            soldOut ? 'bg-[#EFE9DA]/60 border-[#CFC3AA] opacity-70' : 'bg-[#FAF6EC] border-[#CFC3AA]'
          }`}
        >
          <div className="flex items-start gap-3 min-w-0">
            <div className={`w-11 h-11 rounded-[3px] border flex items-center justify-center shrink-0 ${rStyle.borderClass} ${rStyle.bgClass}`}>
              <FlaskConical className={`w-5 h-5 ${rStyle.textClass}`} />
            </div>
            <div className="min-w-0 space-y-0.5">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className="text-sm font-bold text-[#241F18]">{item.name}</span>
                <span className={`text-xs font-semibold ${rStyle.textClass}`}>{rStyle.label}</span>
                <span className="text-xs font-mono-tab text-[#5B5244]">
                  · Còn {remaining}/{maxStock}
                  {inBagQty > 0 ? ` · Trong túi: ${inBagQty}` : ''}
                </span>
              </div>
              <p className="text-xs text-[#5B5244] leading-relaxed">{item.description}</p>
            </div>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
            <div className="text-right font-mono-tab">
              <div className="text-sm font-bold text-gold">{finalPrice} đá</div>
              {discountPct > 0 && finalPrice < item.price && (
                <div className="text-[10px] line-through text-[#756A59]">{item.price} đá</div>
              )}
            </div>
            {soldOut ? (
              <span className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold text-[#5B5244]">
                Hết hàng
              </span>
            ) : (
              <button
                type="button"
                disabled={!canAfford}
                onClick={() => onBuyItem(item.id)}
                className={`px-4 py-2 text-xs font-semibold rounded-[3px] transition-colors whitespace-nowrap ${
                  canAfford
                    ? 'bg-[#241F18] hover:bg-[#3A3227] text-[#FAF6EC] cursor-pointer'
                    : 'bg-[#E3DAC5] text-[#756A59] cursor-not-allowed'
                }`}
              >
                Mua vào túi
              </button>
            )}
          </div>
        </div>
      );
    }

    const art = item.kind === 'artifact' ? ARTIFACT_MAP[item.refId] : null;
    return (
      <div
        key={item.id}
        className={`p-3.5 rounded-[3px] border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
          soldOut ? 'bg-[#EFE9DA]/60 border-[#CFC3AA] opacity-70' : 'bg-[#FAF6EC] border-[#CFC3AA]'
        }`}
      >
        <div className="flex items-start gap-3 min-w-0">
          {art ? (
            <ArtifactIcon
              id={art.id}
              name={art.name}
              element={art.element}
              rarity={art.rarity}
              size={42}
            />
          ) : (
            <div className="w-11 h-11 rounded-[3px] border border-gold/50 bg-[#FAF1DA] flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5 text-gold" />
            </div>
          )}
          <div className="min-w-0 space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-bold text-[#241F18]">{item.name}</span>
              <span className="text-xs text-[#5B5244]">
                · {item.kind === 'artifact' ? 'Bảo vật' : 'Bí kíp kỹ năng'}
              </span>
            </div>
            <p className="text-xs text-[#5B5244] leading-relaxed">{item.description}</p>
          </div>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
          <div className="text-right font-mono-tab">
            <div className="text-sm font-bold text-gold">{finalPrice} đá</div>
          </div>
          {soldOut ? (
            <span className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold text-[#236B3B]">
              <Check className="w-3.5 h-3.5" />
              Đã mua
            </span>
          ) : (
            <button
              type="button"
              disabled={!canAfford}
              onClick={() => onBuyItem(item.id)}
              className={`px-4 py-2 text-xs font-semibold rounded-[3px] transition-colors whitespace-nowrap ${
                canAfford
                  ? 'bg-[#241F18] hover:bg-[#3A3227] text-[#FAF6EC] cursor-pointer'
                  : 'bg-[#E3DAC5] text-[#756A59] cursor-not-allowed'
              }`}
            >
              Mua
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Market Header */}
      <div className="bg-paper-card border border-gold/55 rounded-[4px] p-5 space-y-4 shadow-[0_4px_16px_rgba(36,38,34,0.06)]">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="text-xs uppercase tracking-wider font-semibold text-gold">
              Thương Hội Giao Dịch
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-ink-950">
              Vạn Kim Thương Hội
            </h2>
            <p className="text-xs sm:text-sm text-[#5B5244] leading-relaxed">
              Mua trang bị, đan dược dự trữ vào Túi trữ vật hoặc bán vật phẩm dư lấy Linh Thạch. Hàng hóa tự làm mới sau mỗi 1 năm.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono-tab shrink-0">
            <div className="px-3 py-1.5 rounded-[3px] bg-[#EFE9DA] border border-[#CFC3AA] text-ink-950 inline-flex items-center gap-1.5">
              <Coins className="w-3.5 h-3.5 text-gold" />
              <strong>{player.yangYuanStones}</strong>
              <span className="text-[#5B5244]">linh thạch</span>
            </div>
            <button
              type="button"
              onClick={onOpenPouch}
              className="px-3 py-1.5 rounded-[3px] bg-[#ECE5D5] hover:bg-[#E3DAC5] border border-[#CFC3AA] text-[#241F18] font-semibold cursor-pointer inline-flex items-center gap-1.5"
            >
              <Backpack className="w-3.5 h-3.5 text-gold" />
              <span>Túi trữ vật</span>
            </button>
          </div>
        </div>

        <div className="pt-3 border-t border-[#CFC3AA]/80 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-mono-tab text-[#5B5244]">
            Phiên chợ năm tuổi {runState.marketGeneratedAge ?? player.age} · Làm mới ở tuổi {(runState.marketGeneratedAge ?? player.age) + 1}
          </span>
          {discountPct > 0 && (
            <span className="font-semibold text-[#236B3B]">
              Đang áp dụng ưu đãi Thương Hội -{discountPct}% giá mua
            </span>
          )}
        </div>

        {/* Buy / Sell Mode Switch */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                onClearFeedback();
                setMode('buy');
              }}
              className={`px-4 py-2 text-xs rounded-[3px] border transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap ${
                mode === 'buy'
                  ? 'bg-[#241F18] text-[#FAF6EC] border-[#241F18] font-semibold'
                  : 'bg-[#F4EFE2] text-[#5B5244] border-[#CFC3AA] hover:text-[#241F18]'
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Mua hàng</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClearFeedback();
                setMode('sell');
              }}
              className={`px-4 py-2 text-xs rounded-[3px] border transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap ${
                mode === 'sell'
                  ? 'bg-[#241F18] text-[#FAF6EC] border-[#241F18] font-semibold'
                  : 'bg-[#F4EFE2] text-[#5B5244] border-[#CFC3AA] hover:text-[#241F18]'
              }`}
            >
              <Tag className="w-3.5 h-3.5" />
              <span>Bán đồ ({bagGear.length + bagPills.reduce((s, p) => s + p.quantity, 0)})</span>
            </button>
          </div>

          {mode === 'buy' && (
            <div className="flex flex-wrap items-center gap-1">
              {([
                { id: 'all', label: 'Tất cả' },
                { id: 'equipment', label: 'Trang bị' },
                { id: 'pill', label: 'Đan dược' },
                { id: 'special', label: 'Bảo vật & Bí kíp' },
              ] as { id: BuyFilter; label: string }[]).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setBuyFilter(f.id)}
                  className={`px-2.5 py-1.5 text-xs rounded-[3px] border transition-colors cursor-pointer whitespace-nowrap ${
                    buyFilter === f.id
                      ? 'bg-[#EFE9DA] border-gold text-[#241F18] font-semibold'
                      : 'bg-transparent border-transparent text-[#5B5244] hover:text-[#241F18]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Feedback Banner */}
      {(notice || error) && (
        <div
          className={`px-4 py-3 rounded-[4px] border text-xs sm:text-sm flex items-center justify-between gap-3 ${
            error
              ? 'bg-[#FBE6E6] border-[#C83737]/50 text-[#8F2424]'
              : 'bg-[#E5F2E9] border-[#3E9158]/50 text-[#236B3B]'
          }`}
        >
          <span>{error || notice}</span>
          <button
            type="button"
            onClick={onClearFeedback}
            className="text-xs font-semibold underline shrink-0 cursor-pointer"
          >
            Đóng
          </button>
        </div>
      )}

      {/* Buy List */}
      {mode === 'buy' && (
        <div className="bg-paper-card border border-[#CFC3AA] rounded-[4px] p-5 space-y-2.5">
          {filteredBuyItems.length === 0 ? (
            <p className="text-xs text-[#5B5244] text-center py-4">
              Không có mặt hàng nào thuộc nhóm này trong phiên chợ năm nay.
            </p>
          ) : (
            filteredBuyItems.map(renderBuyRow)
          )}
        </div>
      )}

      {/* Sell List */}
      {mode === 'sell' && (
        <div className="bg-paper-card border border-[#CFC3AA] rounded-[4px] p-5 space-y-4">
          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-gold">
              Trang bị trong túi ({bagGear.length})
            </h3>
            {bagGear.length === 0 ? (
              <p className="text-xs text-[#5B5244]">
                Chưa có trang bị nào trong Túi trữ vật.
              </p>
            ) : (
              <div className="space-y-2">
                {bagGear.map((eq) => {
                  const isEquipped = equippedUids[eq.slot] === eq.uid;
                  const meta = getEquipmentDisplayMeta(eq);
                  const rarity = EQUIPMENT_RARITY_META[eq.quality] || EQUIPMENT_RARITY_META.pham;
                  const spec = renderEquipmentSpecLines(eq);
                  const sellPrice = getEquipmentSellPrice(eq);

                  return (
                    <div
                      key={eq.uid}
                      className="p-3 rounded-[3px] border border-[#CFC3AA] bg-[#FAF6EC] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div className={`p-1.5 rounded-[3px] border shrink-0 ${rarity.borderClass} ${rarity.bgClass}`}>
                          <EquipmentIcon
                            kind={spec.iconKind}
                            level={spec.level}
                            name={meta.name}
                            itemId={eq.itemId}
                            quality={eq.quality}
                            size={34}
                          />
                        </div>
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <span className="text-sm font-bold text-[#241F18]">
                              {meta.name}
                              {eq.enhance > 0 ? ` +${eq.enhance}` : ''}
                            </span>
                            <span className={`text-xs font-semibold ${rarity.textClass}`}>
                              {rarity.label}
                            </span>
                            <span className="text-xs text-[#5B5244] font-mono-tab">
                              · {meta.slotLabel} · Cấp {spec.level}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs font-mono-tab text-[#3A3227]">
                            {spec.baseStat && (
                              <span className="font-semibold text-[#2D6340]">{spec.baseStat}</span>
                            )}
                            {eq.affixes.map((af, idx) => (
                              <span key={`${eq.uid}-sell-af-${idx}`}>
                                {formatAffixLabel(af, eq.enhance)}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                        <span className="text-sm font-mono-tab font-bold text-[#2D6340]">
                          +{sellPrice} đá
                        </span>
                        {isEquipped ? (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-[#8F2424] bg-[#FBE6E6] border border-[#C83737]/35 px-2.5 py-1.5 rounded-[3px]">
                            <Lock className="w-3 h-3" />
                            Đang mặc
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onSellEquipment(eq.uid)}
                            className="px-3.5 py-2 text-xs font-semibold rounded-[3px] bg-gold hover:bg-gold-hover text-[#FAF6EC] cursor-pointer whitespace-nowrap"
                          >
                            Bán
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-[#CFC3AA]/80 space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-gold">
              Đan dược &amp; Bùa trong túi ({bagPills.reduce((s, p) => s + p.quantity, 0)})
            </h3>
            {bagPills.length === 0 ? (
              <p className="text-xs text-[#5B5244]">
                Chưa có đan dược hay bùa chú nào trong Túi trữ vật.
              </p>
            ) : (
              <div className="space-y-2">
                {bagPills.map((stack) => {
                  const pill = PILL_MAP[stack.pillId];
                  if (!pill) return null;
                  const isTalisman = pill.itemKind === 'talisman';
                  const rStyle = PILL_RARITY_STYLE[pill.rarity];
                  const unitSell = getPillSellPrice(stack.pillId);
                  return (
                    <div
                      key={stack.pillId}
                      className="p-3 rounded-[3px] border border-[#CFC3AA] bg-[#FAF6EC] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div className={`w-10 h-10 rounded-[3px] border flex items-center justify-center shrink-0 ${rStyle.borderClass} ${rStyle.bgClass}`}>
                          {isTalisman ? (
                            <Sparkles className={`w-4 h-4 ${rStyle.textClass}`} />
                          ) : (
                            <FlaskConical className={`w-4 h-4 ${rStyle.textClass}`} />
                          )}
                        </div>
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-bold text-[#241F18]">{pill.name}</span>
                            <span className="text-xs font-mono-tab font-semibold text-gold">
                              ×{stack.quantity}
                            </span>
                          </div>
                          <p className="text-xs text-[#5B5244]">{pill.description}</p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                        <span className="text-xs font-mono-tab font-bold text-[#2D6340] mr-1">
                          +{unitSell} đá/{isTalisman ? 'lá' : 'viên'}
                        </span>
                        <button
                          type="button"
                          onClick={() => onSellPill(stack.pillId, 1)}
                          className="px-3 py-1.5 text-xs font-semibold rounded-[3px] bg-gold hover:bg-gold-hover text-[#FAF6EC] cursor-pointer whitespace-nowrap"
                        >
                          Bán 1
                        </button>
                        {stack.quantity > 1 && (
                          <button
                            type="button"
                            onClick={() => onSellPill(stack.pillId, stack.quantity)}
                            className="px-3 py-1.5 text-xs font-semibold rounded-[3px] border border-[#CFC3AA] bg-[#ECE5D5] hover:bg-[#E3DAC5] text-[#241F18] cursor-pointer whitespace-nowrap"
                          >
                            Bán hết (+{unitSell * stack.quantity})
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
