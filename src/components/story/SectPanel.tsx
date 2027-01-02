import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Backpack,
  Check,
  Compass,
  Crown,
  FlaskConical,
  Lock,
  RefreshCw,
  ScrollText,
  Shield,
  ShieldAlert,
  Sparkles,
  Swords,
  Zap,
} from 'lucide-react';
import type { RoguelikeRunState, SectDefinition } from '../../types/story';
import { CULTIVATION_REALMS_11, SECTS } from '../../data/worldData';
import {
  SECT_TASK_DIFFICULTY_META,
  SECT_TREASURY_ITEMS,
  getSectProfile,
} from '../../data/sectAndMarketData';
import { CATEGORY_META, SKILL_MAP } from '../../data/skills';
import {
  getPlayerCultivationLevel,
  getSectErrandChallengeInfo,
  inspectSectTrial,
} from '../../engine/roguelike';

interface SectPanelProps {
  runState: RoguelikeRunState;
  onAttemptTrialByStats: (sectId: string) => void;
  onStartTrialCombat: (sectId: string) => void;
  onAttemptErrandTask: (taskId: string, mode: 'skill' | 'combat') => void;
  onStartSectCombat: (params: { kind: 'task' | 'boss'; refId: string }) => void;
  onBuyTreasuryItem: (pillId: string) => void;
  onOpenPouch: () => void;
  notice: string | null;
  error: string | null;
  onClearFeedback: () => void;
}

function formatSectBonusSummary(bonusStats: Record<string, number | undefined>): string {
  const parts: string[] = [];
  if (bonusStats.maxHp) parts.push(`+${bonusStats.maxHp} Sinh lực`);
  if (bonusStats.maxChakra) parts.push(`+${bonusStats.maxChakra} Nguyên lực`);
  if (bonusStats.atkMin || bonusStats.atkMax) {
    parts.push(`+${bonusStats.atkMin || 0}–${bonusStats.atkMax || 0} Công`);
  }
  if (bonusStats.armor) parts.push(`+${bonusStats.armor} Giáp`);
  if (bonusStats.critPct) parts.push(`+${bonusStats.critPct}% Bạo kích`);
  if (bonusStats.critDmgMult) parts.push(`+${Math.round(bonusStats.critDmgMult * 100)}% ST Bạo kích`);
  if (bonusStats.armorBreak) parts.push(`+${bonusStats.armorBreak} Phá giáp`);
  if (bonusStats.piercePct) parts.push(`+${bonusStats.piercePct}% Xuyên thấu`);
  if (bonusStats.hitPct) parts.push(`+${bonusStats.hitPct}% Chính xác`);
  if (bonusStats.blockPct) parts.push(`+${bonusStats.blockPct}% Đỡ đòn`);
  if (bonusStats.regenPerAction) parts.push(`+${bonusStats.regenPerAction} Hồi HP/lượt`);
  if (bonusStats.speedSec && bonusStats.speedSec < 0) {
    parts.push(`${bonusStats.speedSec}s nhịp đánh`);
  }
  return parts.join(' · ');
}

export const SectPanel: React.FC<SectPanelProps> = ({
  runState,
  onAttemptTrialByStats,
  onStartTrialCombat,
  onAttemptErrandTask,
  onStartSectCombat,
  onBuyTreasuryItem,
  onOpenPouch,
  notice,
  error,
  onClearFeedback,
}) => {
  const player = runState.player;
  const playerLevel = getPlayerCultivationLevel(player);
  const currentSect = useMemo(
    () => (player.sect ? SECTS.find((s) => s.id === player.sect) || null : null),
    [player.sect]
  );
  const currentProfile = useMemo(
    () => (currentSect ? getSectProfile(currentSect.id) : null),
    [currentSect]
  );
  const lowTierSects = useMemo(() => SECTS.filter((s) => s.tier === 'low'), []);
  const highTierSects = useMemo(() => SECTS.filter((s) => s.tier === 'high'), []);

  const [subView, setSubView] = useState<'tasks' | 'bosses' | 'treasury' | 'directory'>(() =>
    player.sect ? 'tasks' : 'directory'
  );
  const prevSectRef = useRef<string | null>(player.sect);
  useEffect(() => {
    if (player.sect && player.sect !== prevSectRef.current) {
      setSubView('tasks');
    }
    prevSectRef.current = player.sect;
  }, [player.sect]);
  const [activeTrialSectId, setActiveTrialSectId] = useState<string | null>(null);
  const [activeErrandTaskId, setActiveErrandTaskId] = useState<string | null>(null);

  const effectiveView = !currentSect ? 'directory' : subView;
  const tasks = runState.sectTasks || [];
  const activeErrandTask = useMemo(
    () =>
      activeErrandTaskId
        ? tasks.find((t) => t.id === activeErrandTaskId && !t.completed && t.kind === 'errand') ||
          null
        : null,
    [activeErrandTaskId, tasks]
  );
  const activeErrandInfo = useMemo(
    () => (activeErrandTask ? getSectErrandChallengeInfo(runState, activeErrandTask) : null),
    [activeErrandTask, runState]
  );
  const activeTrialSect = useMemo(
    () => (activeTrialSectId ? SECTS.find((s) => s.id === activeTrialSectId) || null : null),
    [activeTrialSectId]
  );
  const activeTrialInfo = useMemo(
    () => (activeTrialSectId ? inspectSectTrial(runState, activeTrialSectId) : null),
    [activeTrialSectId, runState]
  );
  const defeatedBossIds = player.sectDefeatedBosses || [];
  const bagPillCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const s of player.consumableBag || []) {
      map[s.pillId] = s.quantity;
    }
    return map;
  }, [player.consumableBag]);

  const handleOpenTrialModal = (targetSectId: string) => {
    onClearFeedback();
    setActiveTrialSectId(targetSectId);
  };

  return (
    <div className="space-y-4">
      {/* Header Banner */}
      <div className="bg-paper-card border border-gold/55 rounded-[4px] p-5 space-y-4 shadow-[0_4px_16px_rgba(36,38,34,0.06)]">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="text-xs uppercase tracking-wider font-semibold text-gold">
              Tông Môn
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-ink-950">
              {currentSect ? currentSect.name : 'Chưa Gia Nhập Tông Môn'}
            </h2>
            <p className="text-xs sm:text-sm text-[#5B5244] leading-relaxed">
              {currentSect && currentProfile
                ? `${currentProfile.motto} (${currentProfile.schoolLabel} · ${currentSect.tier === 'high' ? 'Tông Môn Cấp Cao' : 'Tông Môn Cấp Thấp'})`
                : 'Đạt tối thiểu Cấp 10 để tham gia Khảo Hạch vào 5 Tông Môn Cấp Thấp, hoặc Cấp 50 để vào 5 Tông Môn Cấp Cao.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs font-mono-tab shrink-0">
            {currentSect && (
              <div className="px-3 py-1.5 rounded-[3px] bg-[#EFE9DA] border border-[#CFC3AA] text-ink-950">
                <span className="text-[#5B5244]">Cống hiến: </span>
                <strong className="text-gold">{player.sectContribution || 0}</strong>
              </div>
            )}
            <div className="px-3 py-1.5 rounded-[3px] bg-[#EFE9DA] border border-[#CFC3AA] text-ink-950">
              <span className="text-[#5B5244]">Cấp: </span>
              <strong className="text-[#241F18]">{playerLevel}/100</strong>
            </div>
            <div className="px-3 py-1.5 rounded-[3px] bg-[#EFE9DA] border border-[#CFC3AA] text-ink-950">
              <span className="text-[#5B5244]">Cảnh giới: </span>
              <strong className="text-[#2D6340]">
                {CULTIVATION_REALMS_11[player.realmIndex]?.name || 'Luyện Khí'}
              </strong>
            </div>
          </div>
        </div>

        {currentSect && (
          <div className="pt-3 border-t border-[#CFC3AA]/80 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-[#2D6340] font-medium">
              Phúc lợi môn phái: {formatSectBonusSummary(currentSect.bonusStats as Record<string, number | undefined>)}
            </span>
            <span className="font-mono-tab text-[#5B5244]">
              Nhiệm vụ làm mới mỗi năm (Tuổi {player.age})
            </span>
          </div>
        )}

        {/* Sub-navigation tabs */}
        <div className="flex flex-wrap gap-1.5 pt-1">
          {currentSect && (
            <>
              <button
                type="button"
                onClick={() => {
                  onClearFeedback();
                  setSubView('tasks');
                }}
                className={`px-3.5 py-2 text-xs rounded-[3px] border transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                  effectiveView === 'tasks'
                    ? 'bg-[#241F18] text-[#FAF6EC] border-[#241F18] font-semibold'
                    : 'bg-[#F4EFE2] text-[#5B5244] border-[#CFC3AA] hover:text-[#241F18] hover:bg-[#ECE5D5]'
                }`}
              >
                <ScrollText className="w-3.5 h-3.5" />
                <span>Nhiệm vụ thường</span>
                <span className="font-mono-tab text-[10px] opacity-80">
                  {tasks.filter((t) => !t.completed).length}/{tasks.length}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClearFeedback();
                  setSubView('treasury');
                }}
                className={`px-3.5 py-2 text-xs rounded-[3px] border transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                  effectiveView === 'treasury'
                    ? 'bg-[#241F18] text-[#FAF6EC] border-[#241F18] font-semibold'
                    : 'bg-[#F4EFE2] text-[#5B5244] border-[#CFC3AA] hover:text-[#241F18] hover:bg-[#ECE5D5]'
                }`}
              >
                <FlaskConical className="w-3.5 h-3.5" />
                <span>Đan & Bùa</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClearFeedback();
                  setSubView('bosses');
                }}
                className={`px-3.5 py-2 text-xs rounded-[3px] border transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                  effectiveView === 'bosses'
                    ? 'bg-[#241F18] text-[#FAF6EC] border-[#241F18] font-semibold'
                    : 'bg-[#F4EFE2] text-[#5B5244] border-[#CFC3AA] hover:text-[#241F18] hover:bg-[#ECE5D5]'
                }`}
              >
                <Crown className="w-3.5 h-3.5" />
                <span>Boss Tông Môn</span>
                <span className="font-mono-tab text-[10px] opacity-80">
                  {(currentProfile?.bosses || []).filter((b) => defeatedBossIds.includes(b.id)).length}/
                  {currentProfile?.bosses.length || 0}
                </span>
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => {
              onClearFeedback();
              setSubView('directory');
            }}
            className={`px-3.5 py-2 text-xs rounded-[3px] border transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              effectiveView === 'directory'
                ? 'bg-[#241F18] text-[#FAF6EC] border-[#241F18] font-semibold'
                : 'bg-[#F4EFE2] text-[#5B5244] border-[#CFC3AA] hover:text-[#241F18] hover:bg-[#ECE5D5]'
            }`}
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{currentSect ? 'Đổi Tông Môn' : 'Danh sách Tông Môn'}</span>
          </button>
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

      {/* Normal Missions View (5 randomized annual missions with varied difficulties) */}
      {effectiveView === 'tasks' && currentSect && (
        <div className="bg-paper-card border border-[#CFC3AA] rounded-[4px] p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-lg font-bold text-ink-950">
                5 Nhiệm Vụ Thường Niên (Năm {player.age})
              </h3>
              <p className="text-xs text-[#5B5244]">
                Mỗi năm sinh ngẫu nhiên 5 nhiệm vụ với độ khó khác nhau — độ khó càng cao thưởng càng lớn và tỉ lệ rơi trang bị phẩm chất cao càng nhiều.
              </p>
            </div>
            {(player.nextBattleDmgBuffPct || 0) > 0 && (
              <span className="text-xs font-semibold text-[#8F2424] bg-[#FBE6E6] border border-[#C83737]/45 px-2.5 py-1 rounded-[3px] shrink-0">
                Bùa +{player.nextBattleDmgBuffPct}% ST sẵn sàng
              </span>
            )}
          </div>

          <div className="space-y-2.5 pt-1">
            {tasks.map((task) => {
              const isCombat = task.kind === 'combat';
              const diffMeta = SECT_TASK_DIFFICULTY_META[task.difficulty || 'normal'];
              const gearChance = task.gearDropChancePct ?? diffMeta.gearDropChancePct;
              const pillChance = task.pillDropChancePct ?? diffMeta.pillDropChancePct;
              return (
                <div
                  key={task.id}
                  className={`p-3.5 rounded-[3px] border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    task.completed
                      ? 'bg-[#E5F2E9]/55 border-[#3E9158]/40 opacity-80'
                      : 'bg-[#FAF6EC] border-[#CFC3AA]'
                  }`}
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="text-sm font-semibold text-[#241F18]">{task.title}</span>
                      <span className={`text-xs font-semibold ${diffMeta.textClass}`}>
                        · Độ khó {diffMeta.label}
                      </span>
                      <span className="text-xs text-[#5B5244]">
                        · {isCombat ? 'Chiến đấu' : 'Sự vụ'}
                      </span>
                    </div>
                    <p className="text-xs text-[#5B5244] leading-relaxed">{task.description}</p>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono-tab pt-0.5">
                      <span className="text-gold font-semibold">+{task.expReward} Tu Vi</span>
                      <span className="text-[#2D6340] font-semibold">+{task.stoneReward} Linh thạch</span>
                      <span className="text-steel font-semibold">+{task.contributionReward} Cống hiến</span>
                      <span className="text-[#5B5244]">
                        · Rơi trang bị {gearChance}% ({diffMeta.qualityHint})
                        {pillChance > 0 ? ` · Đan/Bùa ${pillChance}%` : ''}
                      </span>
                    </div>
                    {!task.completed && !isCombat && (
                      <div className="text-[11px] text-[#5B5244]">
                        Yêu cầu vận công (tốn NL · kiểm tra Thể chất/Thần thức) hoặc xuất chiến phá vây.
                      </div>
                    )}
                  </div>

                  <div className="shrink-0">
                    {task.completed ? (
                      <span className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold text-[#236B3B]">
                        <Check className="w-3.5 h-3.5" />
                        Đã hoàn thành
                      </span>
                    ) : isCombat ? (
                      <button
                        type="button"
                        onClick={() => onStartSectCombat({ kind: 'task', refId: task.id })}
                        className="px-4 py-2 text-xs font-semibold rounded-[3px] bg-[#241F18] hover:bg-[#3A3227] text-[#FAF6EC] cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <Swords className="w-3.5 h-3.5 text-gold" />
                        <span>Xuất chiến</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          onClearFeedback();
                          setActiveErrandTaskId(task.id);
                        }}
                        className="px-4 py-2 text-xs font-semibold rounded-[3px] bg-gold hover:bg-gold-hover text-[#FAF6EC] cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <Compass className="w-3.5 h-3.5" />
                        <span>Thực hiện</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tàng Bảo Các (Contribution Shop for Pills & Battle Talismans) */}
      {effectiveView === 'treasury' && currentSect && (
        <div className="bg-paper-card border border-[#CFC3AA] rounded-[4px] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-lg font-bold text-ink-950">
                Tàng Bảo Các · Đan Dược & Bùa Chú
              </h3>
              <p className="text-xs text-[#5B5244]">
                Dùng điểm cống hiến tông môn đổi đan hồi phục, đan tăng Tu Vi hoặc bùa tăng sát thương trận tiếp theo. Vật phẩm sẽ cất vào Túi trữ vật.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenPouch}
              className="px-3.5 py-2 text-xs font-semibold rounded-[3px] border border-[#CFC3AA] bg-[#ECE5D5] hover:bg-[#E3DAC5] text-[#241F18] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Backpack className="w-3.5 h-3.5 text-gold" />
              <span>Mở Túi trữ vật</span>
            </button>
          </div>

          <div className="space-y-2.5">
            {SECT_TREASURY_ITEMS.map((item) => {
              const cost = item.sectContributionPrice || 0;
              const currentContrib = player.sectContribution || 0;
              const canBuy = currentContrib >= cost;
              const inBagQty = bagPillCounts[item.id] || 0;
              const isTalisman = item.itemKind === 'talisman';
              const rarityStyle =
                item.rarity === 'than'
                  ? { label: isTalisman ? 'Thần phù' : 'Thần đan', text: 'text-[#A32222]', border: 'border-[#C83737]', bg: 'bg-[#FBE6E6]' }
                  : item.rarity === 'huyen'
                    ? { label: isTalisman ? 'Huyền phù' : 'Huyền đan', text: 'text-[#1E5C8A]', border: 'border-[#3B7FB8]', bg: 'bg-[#E4EFF8]' }
                    : { label: isTalisman ? 'Linh phù' : 'Linh đan', text: 'text-[#236B3B]', border: 'border-[#3E9158]', bg: 'bg-[#E5F2E9]' };

              return (
                <div
                  key={item.id}
                  className="p-3.5 rounded-[3px] border border-[#CFC3AA] bg-[#FAF6EC] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className={`w-11 h-11 rounded-[3px] border flex items-center justify-center shrink-0 ${rarityStyle.border} ${rarityStyle.bg}`}>
                      {isTalisman ? (
                        <Sparkles className={`w-5 h-5 ${rarityStyle.text}`} />
                      ) : (
                        <FlaskConical className={`w-5 h-5 ${rarityStyle.text}`} />
                      )}
                    </div>
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="text-sm font-bold text-[#241F18]">{item.name}</span>
                        <span className={`text-xs font-semibold ${rarityStyle.text}`}>
                          {rarityStyle.label}
                        </span>
                        {inBagQty > 0 && (
                          <span className="text-xs font-mono-tab text-[#5B5244]">
                            · Trong túi: {inBagQty}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#5B5244] leading-relaxed">{item.description}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                    <span className="text-xs sm:text-sm font-mono-tab font-bold text-steel whitespace-nowrap">
                      {cost} cống hiến
                    </span>
                    <button
                      type="button"
                      disabled={!canBuy}
                      onClick={() => onBuyTreasuryItem(item.id)}
                      className={`px-4 py-2 text-xs font-semibold rounded-[3px] transition-colors whitespace-nowrap ${
                        canBuy
                          ? 'bg-[#241F18] hover:bg-[#3A3227] text-[#FAF6EC] cursor-pointer'
                          : 'bg-[#E3DAC5] text-[#756A59] cursor-not-allowed'
                      }`}
                    >
                      Đổi vật phẩm
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Boss Tông Môn View */}
      {effectiveView === 'bosses' && currentSect && currentProfile && (
        <div className="bg-paper-card border border-[#CFC3AA] rounded-[4px] p-5 space-y-3">
          <div>
            <h3 className="font-display text-lg font-bold text-ink-950">
              Khảo Nghiệm Boss Tông Môn
            </h3>
            <p className="text-xs text-[#5B5244]">
              Đánh bại trưởng lão và chưởng môn để mở khóa tuyệt kỹ trấn phái vào bảng Kỹ năng. Thất bại sẽ không mất mạng.
            </p>
          </div>

          <div className="space-y-3 pt-1">
            {currentProfile.bosses.map((boss) => {
              const defeated = defeatedBossIds.includes(boss.id);
              const realmOk = player.realmIndex >= boss.realmReq;
              const reqRealmName =
                CULTIVATION_REALMS_11[boss.realmReq]?.name || `Cảnh giới ${boss.realmReq}`;
              const skillDef = SKILL_MAP[boss.unlockSkillId];
              const catMeta = skillDef ? CATEGORY_META[skillDef.category] : null;
              const alreadyUnlocked = player.unlockedSkills.includes(boss.unlockSkillId);

              return (
                <div
                  key={boss.id}
                  className={`p-4 rounded-[3px] border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                    defeated
                      ? 'bg-[#E5F2E9]/45 border-[#3E9158]/45'
                      : 'bg-[#FAF6EC] border-[#CFC3AA]'
                  }`}
                >
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-base font-bold text-[#241F18]">
                        {boss.name}
                      </span>
                      <span className="text-xs text-[#5B5244]">
                        · {boss.title} · Yêu cầu {reqRealmName}
                      </span>
                    </div>
                    <p className="text-xs text-[#5B5244] leading-relaxed">{boss.description}</p>

                    <div className="pt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                      <span className="inline-flex items-center gap-1 font-semibold text-[#8F2424]">
                        <Sparkles className="w-3.5 h-3.5" />
                        Mở khóa kỹ năng: {boss.unlockSkillName}
                        {catMeta ? ` (${catMeta.label})` : ''}
                        {alreadyUnlocked ? ' · Đã sở hữu' : ''}
                      </span>
                      <span className="font-mono-tab text-[#5B5244]">
                        +{boss.rewardExp} EXP · +{boss.rewardStones} đá · +{boss.rewardContribution} cống hiến
                      </span>
                    </div>
                  </div>

                  <div className="shrink-0 flex items-center gap-2">
                    {!realmOk ? (
                      <span className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-[#8F2424] bg-[#FBE6E6] border border-[#C83737]/35 rounded-[3px]">
                        <Lock className="w-3.5 h-3.5" />
                        Cần {reqRealmName}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onStartSectCombat({ kind: 'boss', refId: boss.id })}
                        className={`px-4 py-2 text-xs font-semibold rounded-[3px] cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap ${
                          defeated
                            ? 'bg-[#ECE5D5] hover:bg-[#E3DAC5] border border-[#CFC3AA] text-[#241F18]'
                            : 'bg-[#B84239] hover:bg-[#9D342C] text-[#FAF6EC]'
                        }`}
                      >
                        <Swords className="w-3.5 h-3.5" />
                        <span>{defeated ? 'Tái đấu' : 'Khiêu chiến'}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Two-Tier Sect Directory (5 Low-Tier Lv 10 + 5 High-Tier Lv 50) */}
      {effectiveView === 'directory' && (
        <div className="space-y-4">
          {[
            {
              key: 'low',
              title: '5 Tông Môn Cấp Thấp',
              subtitle: 'Yêu cầu tối thiểu Cấp 10 (Trúc Cơ) · Vượt Khảo Hạch bằng đấu thắng hoặc đạt chỉ số để nhập môn.',
              items: lowTierSects,
            },
            {
              key: 'high',
              title: '5 Tông Môn Cấp Cao',
              subtitle: 'Yêu cầu tối thiểu Cấp 50 (Luyện Hư) · Rời tông môn cấp thấp sẽ mất toàn bộ điểm cống hiến và buff chỉ số cũ.',
              items: highTierSects,
            },
          ].map((group) => (
            <div
              key={group.key}
              className="bg-paper-card border border-[#CFC3AA] rounded-[4px] p-5 space-y-3"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h3 className="font-display text-lg font-bold text-ink-950">{group.title}</h3>
                  <p className="text-xs text-[#5B5244]">{group.subtitle}</p>
                </div>
                <span className="font-mono-tab text-xs text-[#5B5244]">
                  Cấp hiện tại: <strong className="text-[#241F18]">{playerLevel}</strong> /{' '}
                  {group.key === 'high' ? 50 : 10}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                {group.items.map((sect: SectDefinition) => {
                  const ins = inspectSectTrial(runState, sect.id);
                  const isCurrent = Boolean(ins?.isCurrentSect);
                  const levelMet = Boolean(ins?.levelMet);
                  const onCooldown = Boolean(ins?.onYearlyCooldown);
                  const profile = getSectProfile(sect.id);
                  const bonusLine = formatSectBonusSummary(
                    sect.bonusStats as Record<string, number | undefined>
                  );

                  return (
                    <div
                      key={sect.id}
                      className={`p-4 rounded-[3px] border flex flex-col justify-between gap-3 ${
                        isCurrent
                          ? 'bg-[#FAF1DA]/75 border-gold'
                          : 'bg-[#FAF6EC] border-[#CFC3AA]'
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h4 className="font-display text-base font-bold text-[#241F18]">
                              {sect.name}
                            </h4>
                            <div className="text-[11px] text-[#5B5244] font-mono-tab">
                              {profile.schoolLabel} · Yêu cầu Cấp {sect.minLevel}
                            </div>
                          </div>
                          {isCurrent && (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-gold shrink-0">
                              <Shield className="w-3.5 h-3.5" />
                              Đang theo
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-[#3A3227] leading-relaxed">{sect.description}</p>

                        <div className="text-xs font-medium text-[#2D6340]">
                          Gia trì: {bonusLine}
                        </div>

                        <div className="text-[11px] text-[#5B5244] font-mono-tab">
                          Khảo hạch miễn chiến: Thể chất ≥ {sect.trialReq.minBody} · Thần thức ≥{' '}
                          {sect.trialReq.minSpirit}
                        </div>

                        <div className="text-[11px] text-[#5B5244]">
                          Kỹ năng Boss:{' '}
                          <span className="font-medium text-[#241F18]">
                            {profile.bosses.map((b) => b.unlockSkillName).join(', ')}
                          </span>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-[#CFC3AA]/70 flex items-center justify-end">
                        {isCurrent ? (
                          <span className="text-xs font-semibold text-gold">Môn phái hiện tại</span>
                        ) : !levelMet ? (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-[#8F2424] font-mono-tab">
                            <Lock className="w-3.5 h-3.5" />
                            Cần Cấp {sect.minLevel} (hiện {playerLevel})
                          </span>
                        ) : onCooldown ? (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-[#8F2424] font-mono-tab">
                            <Lock className="w-3.5 h-3.5" />
                            Trượt năm nay · Thử lại ở Tuổi {ins?.retryAvailableAtAge}
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleOpenTrialModal(sect.id)}
                            className="px-4 py-2 text-xs font-semibold rounded-[3px] bg-[#241F18] hover:bg-[#3A3227] text-[#FAF6EC] cursor-pointer transition-colors whitespace-nowrap"
                          >
                            {player.sect ? 'Khảo hạch chuyển tông' : 'Tham gia Khảo Hạch'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Entrance Trial Modal (Khảo Hạch Nhập Môn: Stat Check OR Combat) */}
      {activeTrialSect && activeTrialInfo && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Khảo hạch nhập môn"
          onClick={() => setActiveTrialSectId(null)}
          className="fixed inset-0 z-50 bg-[#241F18]/55 backdrop-blur-[1px] flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-[#FAF6EC] border border-gold/70 rounded-[4px] shadow-[0_20px_50px_rgba(36,31,24,0.35)] overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-[#CFC3AA] bg-[#EFE9DA] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Compass className="w-4 h-4 text-gold shrink-0" />
                <h4 className="font-display text-base font-bold text-[#241F18] truncate">
                  Khảo Hạch Nhập Môn · {activeTrialSect.name}
                </h4>
              </div>
              <span className="text-xs font-mono-tab font-semibold text-[#5B5244] shrink-0">
                {activeTrialSect.tier === 'high' ? 'Cấp Cao · Lv 50+' : 'Cấp Thấp · Lv 10+'}
              </span>
            </div>

            <div className="p-4 space-y-3.5 text-xs sm:text-sm text-[#3A3227]">
              <p className="leading-relaxed">
                Để bước chân vào <strong>{activeTrialSect.name}</strong>, bạn phải vượt qua khảo hạch bằng một trong hai lối: chứng minh chỉ số căn cơ đạt chuẩn hoặc đánh bại{' '}
                <strong>{activeTrialSect.trialExaminer.name}</strong>.
              </p>

              {activeTrialInfo.willSwitchSect && (
                <div className="p-3 rounded-[3px] bg-[#FBE6E6] border border-[#C83737]/45 text-xs text-[#8F2424] flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div className="space-y-1 leading-relaxed">
                    <div className="font-semibold">
                      Cảnh báo rời {activeTrialInfo.oldSectName}
                    </div>
                    <p>
                      Khi vượt khảo hạch gia nhập {activeTrialSect.name}, toàn bộ{' '}
                      <strong className="font-mono-tab">
                        {activeTrialInfo.lostContribution} điểm cống hiến
                      </strong>{' '}
                      và buff chỉ số từ tông môn cũ sẽ bị xóa hoàn toàn (kỹ năng Boss đã mở khóa vẫn giữ nguyên). Nếu thua đấu khảo hạch, bạn giữ nguyên tông môn cũ.
                    </p>
                  </div>
                </div>
              )}

              <div className="p-3 rounded-[3px] bg-[#EFE9DA]/80 border border-[#CFC3AA] flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono-tab text-[#5B5244]">
                <span>
                  Cấp: <strong className="text-[#241F18]">{activeTrialInfo.playerLevel}</strong>
                </span>
                <span>
                  Thể chất:{' '}
                  <strong
                    className={
                      activeTrialInfo.body >= activeTrialInfo.minBody
                        ? 'text-[#236B3B]'
                        : 'text-[#B84239]'
                    }
                  >
                    {activeTrialInfo.body}/{activeTrialInfo.minBody}
                  </strong>
                </span>
                <span>
                  Thần thức:{' '}
                  <strong
                    className={
                      activeTrialInfo.spirit >= activeTrialInfo.minSpirit
                        ? 'text-[#236B3B]'
                        : 'text-[#B84239]'
                    }
                  >
                    {activeTrialInfo.spirit}/{activeTrialInfo.minSpirit}
                  </strong>
                </span>
                <span>
                  HP hiện tại:{' '}
                  <strong className="text-[#241F18]">
                    {Math.round(player.currentHp)}/{player.stats.maxHp}
                  </strong>
                </span>
              </div>

              <div className="space-y-2">
                <button
                  type="button"
                  disabled={!activeTrialInfo.statsMet}
                  onClick={() => {
                    const id = activeTrialSect.id;
                    setActiveTrialSectId(null);
                    onAttemptTrialByStats(id);
                    setSubView('tasks');
                  }}
                  className={`w-full text-left p-3 rounded-[3px] border transition-colors ${
                    activeTrialInfo.statsMet
                      ? 'bg-[#FAF6EC] hover:bg-[#EFE9DA] border-[#3E9158]/70 cursor-pointer'
                      : 'bg-[#ECE5D5]/70 border-[#CFC3AA] opacity-75 cursor-not-allowed'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#241F18]">
                      <Check className="w-4 h-4 text-[#236B3B] shrink-0" />
                      Kiểm tra chỉ số đạt (Miễn chiến)
                    </span>
                    <span
                      className={`font-mono-tab text-xs font-semibold ${
                        activeTrialInfo.statsMet ? 'text-[#236B3B]' : 'text-[#8F2424]'
                      }`}
                    >
                      {activeTrialInfo.statsMet ? 'Đạt điều kiện' : 'Chưa đủ chỉ số'}
                    </span>
                  </div>
                  <p className="text-xs text-[#5B5244] mt-1 leading-relaxed">
                    Yêu cầu Thể chất ≥ {activeTrialInfo.minBody} và Thần thức ≥{' '}
                    {activeTrialInfo.minSpirit}. Đạt chuẩn sẽ được thu nhận ngay mà không cần giao chiến.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const id = activeTrialSect.id;
                    setActiveTrialSectId(null);
                    onStartTrialCombat(id);
                  }}
                  className="w-full text-left p-3 rounded-[3px] border border-[#241F18]/50 bg-[#241F18] hover:bg-[#3A3227] text-[#FAF6EC] cursor-pointer transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold">
                      <Swords className="w-4 h-4 text-gold shrink-0" />
                      Đấu khảo hạch · {activeTrialSect.trialExaminer.name}
                    </span>
                    <span className="font-mono-tab text-xs text-gold">
                      {activeTrialSect.trialExaminer.title}
                    </span>
                  </div>
                  <p className="text-xs text-[#D7CEBC] mt-1 leading-relaxed">
                    Thắng: chính thức gia nhập {activeTrialSect.name}. Thua: rời khảo hạch với 1 HP và phải chờ sang năm sau (Tuổi {player.age + 1}) mới được thử lại.
                  </p>
                </button>
              </div>

              <div className="pt-1 flex justify-end">
                <button
                  type="button"
                  onClick={() => setActiveTrialSectId(null)}
                  className="px-4 py-2 text-xs font-medium rounded-[3px] border border-[#CFC3AA] bg-[#ECE5D5] hover:bg-[#E3DAC5] text-[#241F18] cursor-pointer"
                >
                  Quay lại
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Interactive Encounter Modal for Sect Errand Tasks */}
      {activeErrandTask && activeErrandInfo && (() => {
        const diffMeta = SECT_TASK_DIFFICULTY_META[activeErrandTask.difficulty || 'normal'];
        const gearChance = activeErrandTask.gearDropChancePct ?? diffMeta.gearDropChancePct;
        const pillChance = activeErrandTask.pillDropChancePct ?? diffMeta.pillDropChancePct;

        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Khảo nghiệm sự vụ tông môn"
            onClick={() => setActiveErrandTaskId(null)}
            className="fixed inset-0 z-50 bg-[#241F18]/55 backdrop-blur-[1px] flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg bg-[#FAF6EC] border border-gold/70 rounded-[4px] shadow-[0_20px_50px_rgba(36,31,24,0.35)] overflow-hidden"
            >
              <div className="px-4 py-3 border-b border-[#CFC3AA] bg-[#EFE9DA] flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Compass className="w-4 h-4 text-gold shrink-0" />
                  <h4 className="font-display text-base font-bold text-[#241F18] truncate">
                    Khảo Nghiệm Sự Vụ · {activeErrandTask.title}
                  </h4>
                </div>
                <span className={`text-xs font-semibold shrink-0 ${diffMeta.textClass}`}>
                  Độ khó {diffMeta.label}
                </span>
              </div>

              <div className="p-4 space-y-3.5 text-xs sm:text-sm text-[#3A3227]">
                <p className="leading-relaxed">{activeErrandTask.description}</p>

                <div className="p-3 rounded-[3px] bg-[#EFE9DA]/80 border border-[#CFC3AA] space-y-1.5 text-xs">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono-tab">
                    <span className="text-gold font-semibold">+{activeErrandTask.expReward} Tu Vi</span>
                    <span className="text-[#2D6340] font-semibold">
                      +{activeErrandTask.stoneReward} Linh thạch
                    </span>
                    <span className="text-steel font-semibold">
                      +{activeErrandTask.contributionReward} Cống hiến
                    </span>
                    <span className="text-[#5B5244]">
                      · Trang bị {gearChance}%
                      {pillChance > 0 ? ` · Đan/Bùa ${pillChance}%` : ''}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono-tab text-[#5B5244]">
                    <span>
                      HP: <strong className="text-[#241F18]">{Math.round(player.currentHp)}/{player.stats.maxHp}</strong>
                    </span>
                    <span>
                      Nguyên lực: <strong className="text-[#1E5C8A]">{Math.round(player.currentChakra)}/{player.stats.maxChakra}</strong>
                    </span>
                    <span>
                      {activeErrandInfo.statLabel}:{' '}
                      <strong
                        className={
                          activeErrandInfo.currentStat >= activeErrandInfo.reqStat
                            ? 'text-[#236B3B]'
                            : 'text-[#B84239]'
                        }
                      >
                        {activeErrandInfo.currentStat}/{activeErrandInfo.reqStat}
                      </strong>
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  <button
                    type="button"
                    disabled={!activeErrandInfo.canPayMp}
                    onClick={() => {
                      const id = activeErrandTask.id;
                      setActiveErrandTaskId(null);
                      onAttemptErrandTask(id, 'skill');
                    }}
                    className={`w-full text-left p-3 rounded-[3px] border transition-colors ${
                      activeErrandInfo.canPayMp
                        ? 'bg-[#FAF6EC] hover:bg-[#EFE9DA] border-gold/70 cursor-pointer'
                        : 'bg-[#ECE5D5]/70 border-[#CFC3AA] opacity-70 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#241F18]">
                        <Zap className="w-4 h-4 text-gold shrink-0" />
                        Vận công chấp hành
                      </span>
                      <span className="font-mono-tab text-xs font-semibold text-[#1E5C8A]">
                        -{activeErrandInfo.mpCost} Nguyên lực · Thành công {activeErrandInfo.successChancePct}%
                      </span>
                    </div>
                    <p className="text-xs text-[#5B5244] mt-1 leading-relaxed">
                      Kiểm tra {activeErrandInfo.statLabel} ({activeErrandInfo.currentStat}/{activeErrandInfo.reqStat}). Nếu thành công sẽ hoàn thành ngay; nếu thất bại sẽ mất {activeErrandInfo.backlashHp} HP phản phệ và bị phục kích phải giao chiến!
                    </p>
                    {!activeErrandInfo.canPayMp && (
                      <p className="text-xs font-medium text-[#8F2424] mt-1 inline-flex items-center gap-1">
                        <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                        Không đủ Nguyên lực (cần {activeErrandInfo.mpCost} NL).
                      </p>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const id = activeErrandTask.id;
                      setActiveErrandTaskId(null);
                      onAttemptErrandTask(id, 'combat');
                    }}
                    className="w-full text-left p-3 rounded-[3px] border border-[#241F18]/50 bg-[#241F18] hover:bg-[#3A3227] text-[#FAF6EC] cursor-pointer transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold">
                        <Swords className="w-4 h-4 text-gold shrink-0" />
                        Chủ động xuất chiến
                      </span>
                      <span className="font-mono-tab text-xs text-gold">
                        Không tốn NL trước trận
                      </span>
                    </div>
                    <p className="text-xs text-[#D7CEBC] mt-1 leading-relaxed">
                      Trực tiếp giao chiến trấn áp biến cố sự vụ. Chiến thắng sẽ hoàn thành nhiệm vụ và nhận đủ phần thưởng.
                    </p>
                  </button>
                </div>

                <div className="pt-1 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setActiveErrandTaskId(null)}
                    className="px-4 py-2 text-xs font-medium rounded-[3px] border border-[#CFC3AA] bg-[#ECE5D5] hover:bg-[#E3DAC5] text-[#241F18] cursor-pointer"
                  >
                    Quay lại chuẩn bị
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
