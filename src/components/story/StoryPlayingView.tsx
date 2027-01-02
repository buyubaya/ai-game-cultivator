import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  NEGATIVE_TEXT_CLASS,
  POSITIVE_TEXT_CLASS,
  SignedTag,
  classifyDeltaSentiment,
} from '../../utils/signedText';
import {
  ArrowLeft,
  Backpack,
  BookOpen,
  Check,
  Compass,
  Flame,
  Gem,
  Heart,
  Landmark,
  Lock,
  Minus,
  PawPrint,
  Plus,
  ScrollText,
  ShoppingBag,
  Skull,
  Sparkles,
  Swords,
  Tent,
  Trophy,
  User,
  X,
} from 'lucide-react';
import {
  MapEventAppliedSummary,
  MapEventOutcomeInput,
  MapFailedTimedRecord,
  MapNode,
  MapNpcSpawnRecord,
  RoguelikeRunState,
} from '../../types/story';
import { BattleResult, BuildConfig, FormulaRules, SkillOverrides } from '../../types/game';
import type { EquipmentSlot } from '../../types/equipment';
import {
  ARTIFACT_MAP,
  CULTIVATION_REALMS_11,
  REALM_EXP_THRESHOLDS,
  REGIONS,
  SECTS,
} from '../../data/worldData';
import { STARTING_ELEMENTS } from '../../data/storyData';
import { createDefaultPetRoster, DEFAULT_PET_BALANCE_SCALES } from '../../data/pets';
import { resolvePetLoadout } from '../../engine/petResolver';
import type { PetInstance, PetSkillOverrides } from '../../types/pet';
import { DEFAULT_EQUIPMENT_LOADOUT, EQUIPMENT_RARITY_META } from '../../data/equipments';
import { ArtifactIcon, EquipmentIcon } from '../../data/equipmentIcons';
import {
  applyEquipmentToStats,
  formatAffixLabel,
  resolveEquipmentBonuses,
} from '../../engine/equipmentResolver';
import { CORE_ENEMIES, coreEnemyToBuildConfig, pickCoreEnemyForStory } from '../../data/enemies';
import { DEFAULT_STORY_DATA, getStoryEnemyConfig } from '../../engine/storyParser';
import {
  MAX_EFFECTIVE_APTITUDE,
  advanceLayer,
  applyArenaDefeatForMapCombat,
  applyArenaRewardsForMapCombat,
  applyBattleResult,
  applyMapEventOutcome,
  applyRestAction,
  buyMarketItem,
  buySectTreasuryItem,
  type FreeStatAllocation,
  checkRequirement,
  chooseNode,
  attemptSectErrandTask,
  attemptSectTrialByStats,
  commitFreeStatAllocation,
  computeAptitudeExpMult,
  computeBody,
  computeEffectiveAptitude,
  computeFreeStatAllocationDelta,
  computePaidHealOption,
  computeSpirit,
  computeSpiritEventBonus,
  computeSpiritSkillBonusPct,
  ensureMarketAndSectFresh,
  equipBagItem,
  getKarmaLabel,
  getPlayerCultivationLevel,
  resolveEventChoice,
  resolveSectBattleResult,
  sellBagEquipment,
  sellBagPill,
  startSectCombat,
  startSectTrialCombat,
  unequipGearSlot,
  useConsumablePill,
} from '../../engine/roguelike';
import { ArenaView } from '../ArenaView';
import { UserSkillsView } from '../UserSkillsView';
import { PetsView } from '../pets/PetsView';
import { StoragePouchFilter, StoragePouchModal } from './StoragePouchModal';
import { CanvasRegionMap, type MapCombatRequest } from './CanvasRegionMap';
import { SectPanel } from './SectPanel';
import { MarketPanel } from './MarketPanel';
import { getInnateTalentById } from '../../data/innateTalents';

interface StoryPlayingViewProps {
  runState: RoguelikeRunState;
  onUpdateRun: (next: RoguelikeRunState) => void;
  onStartNewRun: () => void;
  onOpenWorkbench: () => void;
  onReturnToStart: () => void;
}

type StoryTab = 'map' | 'char' | 'sect' | 'shop' | 'skills' | 'pets' | 'codex' | 'logs';

const STORY_RULES: FormulaRules = {
  presetName: 'balanced',
  maxDodgePct: 38,
  maxBlockPct: 45,
  blockReductionPct: 35,
  armorConstantK: 400,
  maxArmorDrPct: 65,
  maxCritPct: 55,
  globalCritMult: 1.75,
  minDamageFloorPct: 8,
  minDamageFlat: 15,
  pointsPerPercent: 16,
  usePointMode: false,
  usePirateAntiCrit: false,
  applyPassiveMasteryBonus: true,
  allowLockedSkills: false,
  maxBattleSec: 180,
  tickMs: 100,
  baseTimeToAttackSec: 0.65,
};

const EMPTY_OVERRIDES: SkillOverrides = {};
const EMPTY_PET_OVERRIDES: PetSkillOverrides = {};
const STORY_PET_ROSTER_KEY = 'story_pet_roster';
const STORY_ACTIVE_PET_KEY = 'story_active_pet';

export const StoryPlayingView: React.FC<StoryPlayingViewProps> = ({
  runState,
  onUpdateRun,
  onStartNewRun,
  onOpenWorkbench,
  onReturnToStart,
}) => {
  const [activeTab, setActiveTab] = useState<StoryTab>('map');
  const [choiceError, setChoiceError] = useState<string | null>(null);
  const [mapCombatSession, setMapCombatSession] = useState<{
    enemyBuild: BuildConfig;
    req: MapCombatRequest;
  } | null>(null);

  // Story Mode Linh Thú state (isolated from Mộng Đạo Giới Test Mode workbench)
  const [storyPetRoster, setStoryPetRoster] = useState<PetInstance[]>(() => {
    try {
      const saved = localStorage.getItem(STORY_PET_ROSTER_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return createDefaultPetRoster();
  });
  const [storyActivePetId, setStoryActivePetId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(STORY_ACTIVE_PET_KEY) || null;
    } catch {
      return null;
    }
  });
  const [storySelectedPetId, setStorySelectedPetId] = useState<string>('pet_riceball');

  useEffect(() => {
    try {
      localStorage.setItem(STORY_PET_ROSTER_KEY, JSON.stringify(storyPetRoster));
    } catch {
      // ignore
    }
  }, [storyPetRoster]);

  useEffect(() => {
    try {
      if (storyActivePetId) localStorage.setItem(STORY_ACTIVE_PET_KEY, storyActivePetId);
      else localStorage.removeItem(STORY_ACTIVE_PET_KEY);
    } catch {
      // ignore
    }
  }, [storyActivePetId]);

  const handleUpdateStoryPet = useCallback((updated: PetInstance) => {
    setStoryPetRoster((prev) =>
      prev.map((p) => (p.speciesId === updated.speciesId ? updated : p))
    );
  }, []);

  const storyActivePetLoadout = useMemo(() => {
    if (!storyActivePetId) return null;
    const found = storyPetRoster.find((p) => p.speciesId === storyActivePetId);
    return found
      ? resolvePetLoadout(found, EMPTY_PET_OVERRIDES, DEFAULT_PET_BALANCE_SCALES)
      : null;
  }, [storyActivePetId, storyPetRoster]);

  const [pouchModalFilter, setPouchModalFilter] = useState<StoragePouchFilter | null>(null);
  const [sectFeedback, setSectFeedback] = useState<{ notice?: string; error?: string }>({});
  const [marketFeedback, setMarketFeedback] = useState<{ notice?: string; error?: string }>({});
  const [pouchFeedback, setPouchFeedback] = useState<{ text: string; isError?: boolean } | null>(null);
  const [inspectedCharSlot, setInspectedCharSlot] = useState<
    | { kind: 'gear'; slot: EquipmentSlot }
    | { kind: 'artifact'; artifactId: string }
    | null
  >(null);

  useEffect(() => {
    const synced = ensureMarketAndSectFresh(runState);
    if (synced !== runState) {
      onUpdateRun(synced);
    }
  }, [runState, onUpdateRun]);

  useEffect(() => {
    if (!inspectedCharSlot) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setInspectedCharSlot(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [inspectedCharSlot]);

  const player = runState.player;
  const equippedGear = player.equippedGear ?? DEFAULT_EQUIPMENT_LOADOUT;
  const storyEquipBonuses = useMemo(() => resolveEquipmentBonuses(equippedGear), [equippedGear]);
  const pouchItemCount =
    (player.equipmentBag?.length || 0) +
    (player.consumableBag?.filter((s) => s.quantity > 0).length || 0) +
    player.artifacts.length;
  const slotArtifact1 = player.artifacts[0] ? ARTIFACT_MAP[player.artifacts[0]] || null : null;
  const slotArtifact2 = player.artifacts[1] ? ARTIFACT_MAP[player.artifacts[1]] || null : null;

  const region = REGIONS[runState.regionIndex] || REGIONS[0];
  const realm = CULTIVATION_REALMS_11[player.realmIndex] || CULTIVATION_REALMS_11[0];
  const playerLevel = getPlayerCultivationLevel(player);
  const prevExp = REALM_EXP_THRESHOLDS[player.realmIndex] ?? 0;
  const nextExp = REALM_EXP_THRESHOLDS[player.realmIndex + 1];
  const hpPct = Math.max(0, Math.min(100, (player.currentHp / Math.max(1, player.stats.maxHp)) * 100));
  const nlPct = Math.max(0, Math.min(100, (player.currentChakra / Math.max(1, player.stats.maxChakra)) * 100));
  const expPct = nextExp
    ? Math.max(0, Math.min(100, ((player.exp - prevExp) / Math.max(1, nextExp - prevExp)) * 100))
    : 100;
  const bodyScore = computeBody(player);
  const spiritScore = computeSpirit(player);
  const spiritSkillPct = computeSpiritSkillBonusPct(player);
  const spiritEventPct = Math.round(computeSpiritEventBonus(player) * 1000) / 10;
  const effAptitude = computeEffectiveAptitude(player);
  const rawAptitude = Math.round(player.aptitude || 0);
  const aptExpMult = computeAptitudeExpMult(player);
  const karmaLabel = getKarmaLabel(player.karma);
  const elemMeta = STARTING_ELEMENTS[player.affinity];
  const effectiveCharStats = useMemo(
    () => applyEquipmentToStats(player.stats, equippedGear),
    [player.stats, equippedGear]
  );

  const activeTalent = getInnateTalentById(player.innateTalentId);

  const [draftAlloc, setDraftAlloc] = useState<FreeStatAllocation>({
    atk: 0,
    hp: 0,
    armor: 0,
    spirit: 0,
  });
  const [statCommitNotice, setStatCommitNotice] = useState<string | null>(null);

  useEffect(() => {
    setDraftAlloc({ atk: 0, hp: 0, armor: 0, spirit: 0 });
    setStatCommitNotice(null);
  }, [runState.seed]);

  const committedFreePoints = Number.isFinite(Number(player.freeStatPoints))
    ? Math.max(0, Math.floor(Number(player.freeStatPoints)))
    : 0;
  const committedAlloc = useMemo<FreeStatAllocation>(
    () => ({
      atk: Math.max(0, Math.floor(Number(player.allocatedStats?.atk) || 0)),
      hp: Math.max(0, Math.floor(Number(player.allocatedStats?.hp) || 0)),
      armor: Math.max(0, Math.floor(Number(player.allocatedStats?.armor) || 0)),
      spirit: Math.max(
        0,
        Math.floor(
          Number(
            player.allocatedStats?.spirit !== undefined
              ? player.allocatedStats.spirit
              : player.spiritLevel
          ) || 0
        )
      ),
    }),
    [player.allocatedStats, player.spiritLevel]
  );
  const draftDelta = useMemo(
    () => computeFreeStatAllocationDelta(player, draftAlloc),
    [player, draftAlloc]
  );
  const draftSpent = draftDelta.spent;
  const remainingDraftPoints = Math.max(0, committedFreePoints - draftSpent);

  const handleAdjustDraftStat = (key: keyof FreeStatAllocation, delta: number) => {
    setStatCommitNotice(null);
    setDraftAlloc((prev) => {
      const nextVal = prev[key] + delta;
      if (nextVal < 0) return prev;
      const prevSpent = prev.atk + prev.hp + prev.armor + prev.spirit;
      if (delta > 0 && prevSpent >= committedFreePoints) return prev;
      return { ...prev, [key]: nextVal };
    });
  };

  const handleSetDraftStat = (key: keyof FreeStatAllocation, rawValue: string) => {
    setStatCommitNotice(null);
    const cleaned = rawValue.replace(/[^\d]/g, '');
    const parsed = cleaned === '' ? 0 : Math.floor(Number(cleaned));
    setDraftAlloc((prev) => {
      const prevSpent = prev.atk + prev.hp + prev.armor + prev.spirit;
      const otherSpent = prevSpent - prev[key];
      const maxAllowed = Math.max(0, committedFreePoints - otherSpent);
      const clamped = Number.isFinite(parsed) ? Math.max(0, Math.min(maxAllowed, parsed)) : 0;
      if (clamped === prev[key]) return prev;
      return { ...prev, [key]: clamped };
    });
  };

  const handleConfirmDraftStats = () => {
    if (draftSpent <= 0 || draftSpent > committedFreePoints) return;
    const next = commitFreeStatAllocation(runState, draftAlloc);
    if (next === runState) return;
    const nextRemaining = Math.max(0, Math.floor(next.player.freeStatPoints || 0));
    onUpdateRun(next);
    setDraftAlloc({ atk: 0, hp: 0, armor: 0, spirit: 0 });
    setStatCommitNotice(`Đã xác nhận cộng +${draftSpent} điểm. Còn ${nextRemaining} điểm.`);
  };

  const talentDmgMult = 1 + (activeTalent?.modifiers.dmgPct || 0) / 100;
  const talentHpMult = 1 + (activeTalent?.modifiers.maxHpPct || 0) / 100;
  const talentArmorMult = 1 + (activeTalent?.modifiers.armorPct || 0) / 100;
  const atkMinHint = (1.9 * talentDmgMult).toFixed(1).replace(/\.0$/, '');
  const atkMaxHint = (2.3 * talentDmgMult).toFixed(1).replace(/\.0$/, '');
  const hpHint = (12 * talentHpMult).toFixed(1).replace(/\.0$/, '');
  const armorHint = (3.5 * talentArmorMult).toFixed(1).replace(/\.0$/, '');

  const playerBuildConfig: BuildConfig = useMemo(
    () => ({
      id: 'story_player',
      name: player.name,
      roleLabel: `Cấp ${playerLevel} · ${realm.name}`,
      description: player.title,
      stats: {
        ...player.stats,
        maxHp: player.stats.maxHp,
      },
      slots: player.equippedSkills,
      passiveId: player.passiveId,
      initialHp: player.currentHp,
      skillProcBonusPct: spiritSkillPct,
      skillDmgMultPct: activeTalent?.modifiers.skillDmgMultPct,
      allDmgMultPct: player.nextBattleDmgBuffPct || 0,
    }),
    [player, playerLevel, realm.name, spiritSkillPct, activeTalent]
  );

  const battleEnemyBuild = useMemo(() => {
    if (!runState.activeBattle) return null;
    return getStoryEnemyConfig(runState.activeBattle.enemyId, player.realmIndex);
  }, [runState.activeBattle, player.realmIndex]);

  const sectBattleEnemyBuild = useMemo(() => {
    const battle = runState.activeSectBattle;
    if (!battle) return null;
    const coreEnemy =
      pickCoreEnemyForStory(battle.refId, battle.tier, battle.isBoss, !battle.isBoss) ||
      CORE_ENEMIES[0];
    if (!coreEnemy) return null;
    return coreEnemyToBuildConfig(coreEnemy, {
      id: battle.refId,
      name: battle.enemyName,
      roleLabel: battle.enemyRoleLabel,
    });
  }, [runState.activeSectBattle]);

  const handleChooseNode = (nodeId: string) => {
    setChoiceError(null);
    const next = chooseNode(runState, nodeId, DEFAULT_STORY_DATA);
    onUpdateRun(next);
  };

  const handleSelectChoice = (idx: number) => {
    setChoiceError(null);
    const res = resolveEventChoice(runState, idx, DEFAULT_STORY_DATA);
    if (res.error) {
      setChoiceError(res.error);
      return;
    }
    onUpdateRun(res.state);
  };

  const handleContinueAfterEvent = () => {
    setChoiceError(null);
    const next = advanceLayer(runState, DEFAULT_STORY_DATA);
    onUpdateRun(next);
    if (activeTab === 'shop') {
      setActiveTab('map');
    }
  };

  const handleAttemptSectTrialByStats = (sectId: string) => {
    const res = attemptSectTrialByStats(runState, sectId);
    onUpdateRun(res.state);
    setSectFeedback({ notice: res.notice, error: res.error });
  };

  const handleStartSectTrialCombat = (sectId: string) => {
    const res = startSectTrialCombat(runState, sectId);
    if (res.error) {
      setSectFeedback({ error: res.error });
      return;
    }
    setSectFeedback({});
    onUpdateRun(res.state);
  };

  const handleAttemptSectErrandTask = (taskId: string, mode: 'skill' | 'combat') => {
    const res = attemptSectErrandTask(runState, taskId, mode);
    onUpdateRun(res.state);
    setSectFeedback({ notice: res.notice, error: res.error });
  };

  const handleStartSectCombat = (params: { kind: 'task' | 'boss'; refId: string }) => {
    const res = startSectCombat(runState, params);
    if (res.error) {
      setSectFeedback({ error: res.error });
      return;
    }
    setSectFeedback({});
    onUpdateRun(res.state);
  };

  const handleSectBattleComplete = (result: BattleResult) => {
    const won = result.winner === 'player';
    const ratio = won
      ? typeof result.playerFinalHp === 'number'
        ? Math.max(
            1 / Math.max(1, player.stats.maxHp),
            Math.min(1, result.playerFinalHp / Math.max(1, player.stats.maxHp))
          )
        : Math.max(
            0.05,
            (player.currentHp - result.enemyDamageDealt) / Math.max(1, player.stats.maxHp)
          )
      : 0;
    const res = resolveSectBattleResult(runState, won ? 'win' : 'loss', ratio);
    onUpdateRun(res.state);
    setSectFeedback(won ? { notice: res.notice } : { error: res.notice });
  };

  const handleBuyTreasuryItem = (pillId: string) => {
    const res = buySectTreasuryItem(runState, pillId);
    onUpdateRun(res.state);
    setSectFeedback({ notice: res.notice, error: res.error });
  };

  const handleBuyMarketItem = (itemId: string) => {
    const res = buyMarketItem(runState, itemId);
    onUpdateRun(res.state);
    setMarketFeedback({ notice: res.notice, error: res.error });
  };

  const handleSellEquipment = (uid: string) => {
    const res = sellBagEquipment(runState, uid);
    onUpdateRun(res.state);
    setMarketFeedback({ notice: res.notice, error: res.error });
  };

  const handleSellPill = (pillId: string, amount?: number) => {
    const res = sellBagPill(runState, pillId, amount);
    onUpdateRun(res.state);
    setMarketFeedback({ notice: res.notice, error: res.error });
  };

  const handleUsePill = (pillId: string) => {
    const res = useConsumablePill(runState, pillId);
    onUpdateRun(res.state);
    if (res.error) {
      setPouchFeedback({ text: res.error, isError: true });
    } else if (res.notice) {
      setPouchFeedback({ text: res.notice, isError: false });
    }
  };

  const renderShopCard = () => {
    if (!runState.activeShop) return null;
    return (
      <div className="space-y-4">
        <div className="bg-paper-card border border-gold/55 rounded-[4px] p-4 flex flex-wrap items-center justify-between gap-3 shadow-[0_4px_16px_rgba(36,38,34,0.06)]">
          <div className="space-y-0.5">
            <div className="text-xs uppercase tracking-wider font-semibold text-gold">
              Gặp Vạn Kim Thương Hội dọc hành trình
            </div>
            <p className="text-xs text-ink-800">
              Được ưu đãi giảm {runState.marketDiscountPct || 15}% giá niêm yết tại chợ trong lần ghé thăm này.
            </p>
          </div>
          <button
            type="button"
            onClick={handleContinueAfterEvent}
            className="px-4 py-2 rounded-[3px] border border-paper-line bg-[#ECE5D5] hover:border-gold hover:bg-[#E3DAC5] text-xs font-semibold text-ink-950 cursor-pointer shrink-0"
          >
            Rời thương hội, tiếp tục hành trình
          </button>
        </div>

        <MarketPanel
          runState={runState}
          onBuyItem={handleBuyMarketItem}
          onSellEquipment={handleSellEquipment}
          onSellPill={handleSellPill}
          onOpenPouch={() => {
            setPouchFeedback(null);
            setPouchModalFilter('all');
          }}
          notice={marketFeedback.notice || null}
          error={marketFeedback.error || null}
          onClearFeedback={() => setMarketFeedback({})}
        />
      </div>
    );
  };

  const handleUpdateStorySlots = (
    _side: 'player' | 'enemy',
    nextSlots: (string | null)[]
  ) => {
    onUpdateRun({
      ...runState,
      player: { ...player, equippedSkills: nextSlots },
    });
  };

  const handleSelectPassive = (passiveId: string) => {
    onUpdateRun({
      ...runState,
      player: { ...player, passiveId },
    });
  };

  const handleBattleComplete = (result: BattleResult) => {
    const won = result.winner === 'player';
    const ratio = won
      ? typeof result.playerFinalHp === 'number'
        ? Math.max(1 / Math.max(1, player.stats.maxHp), Math.min(1, result.playerFinalHp / Math.max(1, player.stats.maxHp)))
        : Math.max(0.05, (player.currentHp - result.enemyDamageDealt) / Math.max(1, player.stats.maxHp))
      : 0;
    const next = applyBattleResult(runState, won ? 'win' : 'loss', DEFAULT_STORY_DATA, ratio);
    onUpdateRun(next);
  };

  const handleStartMapCombat = useCallback(
    (req: MapCombatRequest) => {
      const regionIdx = Math.max(0, Math.min(REGIONS.length - 1, req.group - 1));
      const reg = REGIONS[regionIdx] || REGIONS[0];
      const enemyId =
        req.enemyType === 'boss'
          ? reg.bossId
          : req.enemyType === 'inheritance' || req.enemyType === 'npc_elite'
            ? reg.elites[0] || reg.enemies[0]
            : reg.enemies[Math.floor(Math.random() * reg.enemies.length)] || reg.enemies[0];
      const baseCfg = getStoryEnemyConfig(enemyId, player.realmIndex);
      const enemyBuild: BuildConfig = {
        ...baseCfg,
        name: req.enemyName || baseCfg.name,
      };
      setMapCombatSession({ enemyBuild, req });
    },
    [player.realmIndex]
  );

  const handleApplyMapEvent = useCallback(
    (input: MapEventOutcomeInput): MapEventAppliedSummary => {
      const res = applyMapEventOutcome(runState, input);
      onUpdateRun(res.state);
      return res.summary;
    },
    [runState, onUpdateRun]
  );

  const handleRecordMapTimedFail = useCallback(
    (key: string, record: MapFailedTimedRecord) => {
      onUpdateRun({
        ...runState,
        mapFailedTimedByKey: {
          ...(runState.mapFailedTimedByKey || {}),
          [key]: record,
        },
      });
    },
    [runState, onUpdateRun]
  );

  const handleMapCombatProceed = useCallback(
    (result: BattleResult) => {
      const session = mapCombatSession;
      if (!session) return;
      setMapCombatSession(null);

      const won = result.winner === 'player';
      const maxHp = Math.max(1, player.stats.maxHp);
      const remainingHp =
        typeof result.playerFinalHp === 'number'
          ? Math.max(1, Math.min(maxHp, Math.round(result.playerFinalHp)))
          : Math.max(1, Math.round(player.currentHp - result.enemyDamageDealt));

      if (!won) {
        const failedTimed = session.req.getFailedTimedUpdate?.();
        onUpdateRun(applyArenaDefeatForMapCombat(runState, session.req.enemyName, failedTimed));
        session.req.onDefeat();
        return;
      }

      const res = applyArenaRewardsForMapCombat(runState, {
        remainingHp,
        expGain: Math.max(0, Math.round(session.req.rewardExp)),
        stoneGain: Math.max(0, Math.round(session.req.rewardStones)),
        enemyName: session.req.enemyName,
        eventOutcome: session.req.eventOutcome,
        npcVictory: session.req.npcVictory,
      });
      onUpdateRun(res.state);
      session.req.onVictory(res.summary);
    },
    [mapCombatSession, runState, player, onUpdateRun]
  );

  const handleAdvanceMapYear = useCallback(
    (
      nextYear: number,
      summary?: string,
      npcUpdate?: { key: string; npcs: MapNpcSpawnRecord[] }
    ) => {
      const nextAge = player.age + 1;
      const agedOut = nextAge >= player.maxLifespan;
      const nextState: RoguelikeRunState = {
        ...runState,
        step: runState.step + 1,
        mapYear: nextYear,
        ...(npcUpdate
          ? {
              mapNpcsByGroup: {
                ...(runState.mapNpcsByGroup || {}),
                [npcUpdate.key]: npcUpdate.npcs,
              },
            }
          : {}),
        ...(agedOut
          ? {
              status: 'dead' as const,
              cause: 'old_age' as const,
              endingSummary: `Thọ nguyên ${player.maxLifespan} năm đã cạn khi bước sang năm ${nextYear}.`,
            }
          : {}),
        player: {
          ...player,
          age: nextAge,
        },
        logs: [
          {
            id: `log_year_${Date.now()}`,
            step: runState.step + 1,
            age: nextAge,
            title: `Sang năm ${nextYear}`,
            text:
              summary ||
              'Thời gian trôi thêm 1 năm, làm mới quái NPC, chợ giao dịch và nhiệm vụ tông môn.',
            kind: 'system',
          },
          ...runState.logs,
        ],
      };
      onUpdateRun(ensureMarketAndSectFresh(nextState));
    },
    [runState, player, onUpdateRun]
  );

  const renderNodeMeta = (node: MapNode) => {
    switch (node.type) {
      case 'battle':
        return { tag: 'Trận đánh', color: 'text-[#241F18]', border: 'border-[#CFC3AA] hover:border-gold', icon: <Swords className="w-5 h-5 text-[#A83232]" /> };
      case 'elite':
        return { tag: 'Tinh anh', color: 'text-[#8F2424]', border: 'border-[#A83232]/45 hover:border-[#A83232]', icon: <Flame className="w-5 h-5 text-[#A83232]" /> };
      case 'boss':
        return { tag: runState.regionIndex === REGIONS.length - 1 ? 'Trận cuối' : 'Thủ lĩnh', color: 'text-gold', border: 'border-gold hover:bg-[#ECE5D5]', icon: <Skull className="w-5 h-5 text-gold" /> };
      case 'event':
        return { tag: 'Kỳ ngộ', color: 'text-steel', border: 'border-steel/45 hover:border-steel', icon: <Compass className="w-5 h-5 text-steel" /> };
      case 'bicanh':
        return { tag: 'Bí cảnh', color: 'text-[#6E3F8C]', border: 'border-[#6E3F8C]/45 hover:border-gold', icon: <Sparkles className="w-5 h-5 text-[#6E3F8C]" /> };
      case 'shop':
        return { tag: 'Thương hội', color: 'text-gold', border: 'border-gold/45 hover:border-gold', icon: <ShoppingBag className="w-5 h-5 text-gold" /> };
      case 'rest':
        return { tag: 'Tĩnh tu', color: 'text-[#2D6340]', border: 'border-[#2D6340]/45 hover:border-[#2D6340]', icon: <Tent className="w-5 h-5 text-[#2D6340]" /> };
    }
  };

  // Ending Screen
  if (runState.status !== 'playing') {
    const isWin = runState.status === 'victory';
    const isPeaceful = runState.status === 'peaceful';
    return (
      <div className="min-h-dvh bg-transparent text-ink-950 flex items-center justify-center p-4">
        <div className="w-full max-w-lg bg-[#FAF6EC] border border-gold/60 rounded-[4px] p-6 sm:p-8 text-center space-y-5 shadow-[0_12px_32px_rgba(36,31,24,0.12)]">
          <div className="flex justify-center">
            {isWin ? (
              <Trophy className="w-12 h-12 text-gold" />
            ) : isPeaceful ? (
              <Heart className="w-12 h-12 text-[#2D6340]" />
            ) : (
              <Skull className="w-12 h-12 text-[#A83232]" />
            )}
          </div>
          <div className="space-y-1">
            <div className="text-xs uppercase tracking-widest text-gold font-semibold">
              {isWin ? 'Hoàn thành hành trình' : isPeaceful ? 'Kết thúc bình yên' : runState.cause === 'old_age' ? 'Thọ nguyên đã cạn' : 'Bại trận tử vong'}
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#241F18]">
              {isWin ? 'Trảm Tà Thần · Lưu Danh' : isPeaceful ? 'Một Đời An Nhiên' : 'Thân Tử Đạo Tiêu'}
            </h2>
          </div>
          <p className="text-sm text-[#5B5244] leading-relaxed">{runState.endingSummary}</p>

          <div className="grid grid-cols-2 gap-2.5 text-xs bg-[#F4EFE2] border border-[#CFC3AA] rounded-[3px] p-4 font-mono-tab">
            <div><span className="text-[#5B5244]">Nhân vật:</span> <strong className="text-[#241F18]">{player.name}</strong></div>
            <div><span className="text-[#5B5244]">Đẳng cấp:</span> <strong className="text-gold">Cấp {playerLevel}/100</strong></div>
            <div><span className="text-[#5B5244]">Cảnh giới:</span> <strong className="text-gold">{realm.name}</strong></div>
            <div><span className="text-[#5B5244]">Tuổi:</span> <strong>{player.age}/{player.maxLifespan}</strong></div>
            <div><span className="text-[#5B5244]">Vực đạt tới:</span> <strong>{region.name}</strong></div>
            <div><span className="text-[#5B5244]">Hạ gục:</span> <strong>{runState.kills}</strong></div>
            <div><span className="text-[#5B5244]">Nhân quả:</span> <strong>{player.karma}</strong></div>
            <div><span className="text-[#5B5244]">Seed:</span> <strong>{runState.seed}</strong></div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
            <button
              type="button"
              onClick={onStartNewRun}
              className="flex-1 py-3 bg-gold hover:bg-gold-hover text-[#FAF6EC] font-bold rounded-[3px] cursor-pointer text-sm"
            >
              Chơi lượt mới
            </button>
            <button
              type="button"
              onClick={onReturnToStart}
              className="flex-1 py-3 bg-[#ECE5D5] hover:bg-[#E3DAC5] border border-[#CFC3AA] text-[#241F18] rounded-[3px] cursor-pointer text-sm font-medium"
            >
              Về màn hình chính
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-transparent text-ink-950 flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 h-12 bg-paper-card/92 backdrop-blur-md border-b border-paper-line px-3 sm:px-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onReturnToStart}
            className="text-[#5B5244] hover:text-[#241F18] p-1 cursor-pointer shrink-0"
            title="Về màn hình chính"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <span className="font-display text-base font-bold text-[#241F18] truncate">
            {region.name}
          </span>
          <span className="text-[11px] font-mono-tab text-gold font-medium shrink-0">
            Vực {runState.regionIndex + 1}/9 · Tầng {runState.layer + 1}/{region.layers}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden sm:inline text-[10px] font-mono-tab text-[#5B5244]">
            Seed #{runState.seed}
          </span>
          <button
            type="button"
            onClick={onOpenWorkbench}
            className="px-2.5 py-1 text-[11px] font-semibold bg-[#ECE5D5] hover:bg-[#E3DAC5] border border-[#CFC3AA] text-gold rounded-[3px] cursor-pointer flex items-center gap-1"
          >
            <Swords className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Mộng Đạo</span>
          </button>
        </div>
      </header>

      {/* Compact Character Strip */}
      <div className="border-b border-[#CFC3AA] bg-[#EFE9DA]/85 px-3 sm:px-5 py-2">
        <div className="max-w-5xl mx-auto flex flex-col gap-1.5">
          {/* Top row: Name, Level, Realm, Title */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-display text-sm font-bold text-[#241F18] truncate">
                {player.name}
              </span>
              <span className="inline-flex items-center px-1.5 py-0.5 bg-gold/15 text-gold border border-gold/40 rounded-[2px] text-[10px] font-mono-tab font-bold shrink-0">
                Cấp {playerLevel} / 100
              </span>
              <span className="text-xs font-semibold text-gold leading-tight shrink-0">
                {realm.name}
              </span>
            </div>
            {player.title && (
              <span className="text-[11px] text-[#5B5244] italic hidden sm:inline truncate">
                «{player.title}»
              </span>
            )}
          </div>

          {/* Bottom row: Left = HP/NL/EXP combat-style bars, Right = Age & Spirit Stones */}
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 max-w-[260px] sm:max-w-[300px] flex flex-col gap-1 min-w-0">
              {/* HP Bar */}
              <div className="flex items-center gap-2">
                <span className="w-6 text-[10px] font-mono-tab font-semibold text-[#254738] shrink-0">
                  HP
                </span>
                <div
                  className="flex-1 h-2.5 bg-paper-card/94 border border-[#9E8D70] rounded-[1px] overflow-hidden"
                  aria-label={`Sinh lực ${player.currentHp}/${player.stats.maxHp}`}
                >
                  <div
                    className="h-full bg-jade transition-transform duration-150 origin-left"
                    style={{ transform: `scaleX(${hpPct / 100})` }}
                  />
                </div>
                <span className="min-w-[58px] text-right text-[10px] font-mono-tab font-semibold text-[#254738] shrink-0">
                  {player.currentHp}/{player.stats.maxHp}
                </span>
              </div>

              {/* NL Bar */}
              <div className="flex items-center gap-2">
                <span className="w-6 text-[10px] font-mono-tab font-semibold text-steel shrink-0">
                  NL
                </span>
                <div
                  className="flex-1 h-1.5 bg-paper-card/92 border border-[#9E8D70] rounded-[1px] overflow-hidden"
                  aria-label={`Nguyên lực ${player.currentChakra}/${player.stats.maxChakra}`}
                >
                  <div
                    className="h-full bg-steel transition-transform duration-150 origin-left"
                    style={{ transform: `scaleX(${nlPct / 100})` }}
                  />
                </div>
                <span className="min-w-[58px] text-right text-[10px] font-mono-tab font-medium text-steel shrink-0">
                  {player.currentChakra}/{player.stats.maxChakra}
                </span>
              </div>

              {/* EXP Bar */}
              <div className="flex items-center gap-2">
                <span className="w-6 text-[10px] font-mono-tab font-semibold text-gold shrink-0">
                  EXP
                </span>
                <div
                  className="flex-1 h-1.5 bg-paper-card/92 border border-[#9E8D70] rounded-[1px] overflow-hidden"
                  aria-label={`Tu vi ${player.exp}${nextExp ? `/${nextExp}` : ''}`}
                >
                  <div
                    className="h-full bg-gold transition-transform duration-150 origin-left"
                    style={{ transform: `scaleX(${expPct / 100})` }}
                  />
                </div>
                <span className="min-w-[58px] text-right text-[10px] font-mono-tab font-medium text-[#5B5244] shrink-0">
                  {player.exp}{nextExp ? `/${nextExp}` : ''}
                </span>
              </div>
            </div>

            <div className="flex flex-col items-end justify-start gap-0.5 text-[11px] font-mono-tab text-[#241F18] shrink-0">
              <span className="text-[#5B5244]">
                Tuổi <strong className="text-[#241F18] font-semibold">{player.age}/{player.maxLifespan}</strong>
              </span>
              <span className="inline-flex items-center gap-1 font-semibold text-[#241F18]">
                <Gem className="w-3 h-3 text-gold" />
                {player.yangYuanStones}
              </span>
              <div className="flex items-center gap-2">
                {(player.nextBattleDmgBuffPct || 0) > 0 && (
                  <span className="text-[10px] font-semibold text-[#8F2424]">
                    Bùa +{player.nextBattleDmgBuffPct}% ST
                  </span>
                )}
                <span className={`text-[10px] font-semibold ${player.karma >= 0 ? 'text-[#2D6340]' : 'text-[#A83232]'}`}>
                  NQ {player.karma >= 0 ? `+${player.karma}` : player.karma}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-5xl mx-auto p-3 sm:p-5 pb-24">
        {activeTab === 'map' && (
          <div className="space-y-4">
            {/* Unified Single-Card + Compact List-Row UI for Event / Shop / Rest / Map Selection */}
            {runState.activeEvent || runState.activeEventResult ? (
              <div className="bg-paper-card border border-gold/55 rounded-[4px] p-5 space-y-4 shadow-[0_4px_16px_rgba(36,38,34,0.06)]">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span
                    className={`uppercase tracking-wider font-semibold ${
                      runState.activeEvent?.chain
                        ? 'text-gold'
                        : runState.activeEvent?.type === 'bicanh' || runState.activeEventResult?.fromBicanh
                          ? 'text-[#6E3F8C]'
                          : 'text-steel'
                    }`}
                  >
                    {runState.activeEvent?.chain
                      ? 'Ngoại truyện'
                      : runState.activeEvent?.type === 'bicanh' || runState.activeEventResult?.fromBicanh
                        ? 'Bí cảnh'
                        : 'Kỳ ngộ'}
                  </span>
                  <span className="text-ink-800 font-mono-tab">Bước {runState.step}</span>
                </div>

                {runState.activeEventResult ? (
                  <div className="space-y-4">
                    <h2 className="font-display text-xl font-bold text-ink-950">
                      {runState.activeEventResult.title}
                    </h2>
                    <p className="text-sm text-ink-900 leading-relaxed">
                      {runState.activeEventResult.text}
                    </p>
                    {runState.activeEventResult.deltas.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {runState.activeEventResult.deltas.map((d, i) => {
                          const sentiment = classifyDeltaSentiment(
                            d,
                            Boolean(runState.activeEventResult?.succeeded)
                          );
                          return (
                            <span
                              key={i}
                              className={`text-xs px-2.5 py-1 rounded-[3px] border font-medium ${
                                sentiment === 'positive'
                                  ? `bg-[#2D6340]/10 border-[#2D6340]/35 ${POSITIVE_TEXT_CLASS}`
                                  : `bg-[#9E322B]/10 border-[#9E322B]/35 ${NEGATIVE_TEXT_CLASS}`
                              }`}
                            >
                              {d}
                            </span>
                          );
                        })}
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={handleContinueAfterEvent}
                      className="px-5 py-2.5 bg-gold hover:bg-gold-hover text-paper-card font-bold text-sm rounded-[3px] cursor-pointer"
                    >
                      {runState.pendingEnding === 'peaceful'
                        ? 'Khép lại hành trình'
                        : runState.pendingStoryId
                          ? 'Bước tiếp ngoại truyện'
                          : 'Tiếp tục hành trình'}
                    </button>
                  </div>
                ) : runState.activeEvent ? (
                  <>
                    <h2 className="font-display text-xl font-bold text-ink-950">
                      {runState.activeEvent.title}
                    </h2>
                    <p className="text-sm text-ink-800 leading-relaxed">
                      {runState.activeEvent.text}
                    </p>
                    {choiceError && (
                      <div className="text-xs text-[#8F2424] bg-crimson/10 border border-crimson/35 px-3 py-2 rounded-[3px]">
                        {choiceError}
                      </div>
                    )}
                    <div className="space-y-2 pt-1">
                      {runState.activeEvent.choices.map((ch, idx) => {
                        const req = checkRequirement(ch, runState);
                        return (
                          <button
                            key={idx}
                            type="button"
                            disabled={!req.ok}
                            onClick={() => handleSelectChoice(idx)}
                            className={`w-full py-2.5 px-3.5 rounded-[3px] border text-left transition-all flex items-center justify-between gap-3 ${
                              req.ok
                                ? 'bg-paper-canvas border-paper-line hover:border-gold hover:bg-paper-muted cursor-pointer'
                                : 'bg-paper-muted/55 border-paper-line/70 opacity-65 cursor-not-allowed'
                            }`}
                          >
                            <span className="text-xs sm:text-sm font-medium text-ink-950">
                              {ch.text}
                            </span>
                            {!req.ok && (
                              <span className="inline-flex items-center gap-1 text-[10px] text-[#8F2424] bg-crimson/12 px-2 py-0.5 rounded-[2px] shrink-0 font-medium">
                                <Lock className="w-3 h-3" />
                                {req.reason}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </>
                ) : null}
              </div>
            ) : runState.activeShop ? (
              renderShopCard()
            ) : runState.activeRest ? (
              /* Rest View V2 — same unified card + compact list rows */
              <div className="bg-paper-card border border-gold/55 rounded-[4px] p-5 space-y-4 shadow-[0_4px_16px_rgba(36,38,34,0.06)]">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="uppercase tracking-wider font-semibold text-jade">
                    Tĩnh tu
                  </span>
                  <span className="text-ink-800 font-mono-tab">
                    HP {player.currentHp}/{player.stats.maxHp} · {player.yangYuanStones} đá
                  </span>
                </div>
                <h2 className="font-display text-xl font-bold text-ink-950">Hang Đá Tĩnh Tu</h2>
                <p className="text-sm text-ink-800 leading-relaxed">
                  Chọn một việc để dưỡng sức hoặc tu luyện trước khi sang tầng tiếp theo.
                </p>
                <div className="space-y-2 pt-1">
                  {([
                    { pct: 0.25 as const, action: 'heal_25' as const, label: 'Dưỡng thương (hồi 25% HP & đầy nguyên lực)' },
                    { pct: 0.5 as const, action: 'heal_50' as const, label: 'Dưỡng thương (hồi 50% HP & đầy nguyên lực)' },
                    { pct: 1.0 as const, action: 'heal_100' as const, label: 'Dưỡng thương (hồi 100% HP & đầy nguyên lực)' },
                  ]).map((tier) => {
                    const opt = computePaidHealOption(player, tier.pct);
                    const disabled = opt.healAmount <= 0 || player.yangYuanStones < opt.stoneCost;
                    return (
                      <button
                        key={tier.action}
                        type="button"
                        disabled={disabled}
                        onClick={() => onUpdateRun(applyRestAction(runState, tier.action, DEFAULT_STORY_DATA))}
                        className={`w-full py-2.5 px-3.5 rounded-[3px] border text-left transition-all flex items-center justify-between gap-3 ${
                          disabled
                            ? 'bg-paper-muted/55 border-paper-line/70 opacity-65 cursor-not-allowed'
                            : 'bg-paper-canvas border-paper-line hover:border-gold hover:bg-paper-muted cursor-pointer'
                        }`}
                      >
                        <span className="text-xs sm:text-sm font-medium text-ink-950">{tier.label}</span>
                        <span className="text-[11px] font-mono-tab text-jade font-medium shrink-0">
                          {opt.healAmount <= 0
                            ? 'Máu đã đầy'
                            : `+${opt.healAmount} HP · ${opt.stoneCost} đá · +${opt.ageCost}t`}
                        </span>
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => onUpdateRun(applyRestAction(runState, 'slow_heal', DEFAULT_STORY_DATA))}
                    className="w-full py-2.5 px-3.5 rounded-[3px] border border-paper-line bg-paper-canvas hover:border-gold hover:bg-paper-muted text-left transition-all flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <span className="text-xs sm:text-sm font-medium text-ink-950">Tự tĩnh dưỡng chậm (không tốn linh thạch)</span>
                    <span className="text-[11px] font-mono-tab text-jade font-medium shrink-0">
                      +20% HP · +2t
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateRun(applyRestAction(runState, 'train', DEFAULT_STORY_DATA))}
                    className="w-full py-2.5 px-3.5 rounded-[3px] border border-paper-line bg-paper-canvas hover:border-gold hover:bg-paper-muted text-left transition-all flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <span className="text-xs sm:text-sm font-medium text-ink-950">Bế quan khổ luyện</span>
                    <span className="text-[11px] font-mono-tab text-gold font-medium shrink-0">
                      +{Math.round(35 * aptExpMult)} tu vi · +2t
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateRun(applyRestAction(runState, 'craft', DEFAULT_STORY_DATA))}
                    className="w-full py-2.5 px-3.5 rounded-[3px] border border-paper-line bg-paper-canvas hover:border-gold hover:bg-paper-muted text-left transition-all flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <span className="text-xs sm:text-sm font-medium text-ink-950">Luyện phù kiếm linh thạch</span>
                    <span className="text-[11px] font-mono-tab text-steel font-medium shrink-0">
                      12–25 đá · +1t
                    </span>
                  </button>
                </div>
              </div>
            ) : (
              /* Region / Layer Map View driven by cores/storyBuilder/story.evaluated.json */
              <div className="bg-paper-card border border-gold/55 rounded-[4px] p-4 sm:p-5 space-y-4 shadow-[0_4px_16px_rgba(36,38,34,0.06)]">
                <CanvasRegionMap
                  seed={runState.seed}
                  regionIndex={runState.regionIndex}
                  layer={runState.layer}
                  step={runState.step}
                  nodes={runState.currentMap}
                  playerAge={player.age}
                  playerMaxLifespan={player.maxLifespan}
                  playerLevel={playerLevel}
                  playerExp={player.exp}
                  playerNextRealmExp={nextExp}
                  playerStones={player.yangYuanStones}
                  playerEquipmentCount={player.equipmentBag?.length || 0}
                  mapYear={runState.mapYear ?? 1}
                  mapHiddenKarma={runState.mapHiddenKarma ?? 50}
                  mapCompletedEvents={runState.mapCompletedEvents ?? {}}
                  mapNpcsByGroup={runState.mapNpcsByGroup ?? {}}
                  mapFailedTimedByKey={runState.mapFailedTimedByKey ?? {}}
                  onSelectNode={handleChooseNode}
                  onApplyMapEvent={handleApplyMapEvent}
                  onRecordMapTimedFail={handleRecordMapTimedFail}
                  onStartMapCombat={handleStartMapCombat}
                  onAdvanceYear={handleAdvanceMapYear}
                />
              </div>
            )}
          </div>
        )}

        {activeTab === 'codex' && (
          <div className="space-y-4">
            <div className="bg-[#FAF6EC] border border-[#CFC3AA] rounded-[4px] p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div>
                <span className="text-[#5B5244]">Nhân quả:</span>{' '}
                <strong className={player.karma >= 0 ? 'text-[#2D6340]' : 'text-[#A83232]'}>
                  {player.karma} ({karmaLabel})
                </strong>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {Object.keys(player.flags).length === 0 ? (
                  <span className="text-[#5B5244]">Chưa có cờ duyên cớ nào</span>
                ) : (
                  Object.keys(player.flags).map((f) => (
                    <span key={f} className="px-2 py-0.5 rounded-[2px] bg-[#ECE5D5] border border-[#CFC3AA] text-gold font-mono-tab text-[10px]">
                      {f}
                    </span>
                  ))
                )}
              </div>
            </div>

            {/* Active / Completed Story Arcs */}
            <div className="bg-[#FAF6EC] border border-[#CFC3AA] rounded-[4px] p-4 space-y-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-gold">
                Tiến độ Ngoại truyện ({player.completedStories.length}/7 hoàn thành)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {Object.values(DEFAULT_STORY_DATA.stories).map((arc) => {
                  const done = player.completedStories.includes(arc.id);
                  const active = player.activeStories.find((s) => s.storyId === arc.id);
                  return (
                    <div key={arc.id} className="p-3 rounded-[3px] bg-[#F4EFE2] border border-[#CFC3AA] text-xs space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#241F18]">{arc.title}</span>
                        <span className={`text-[10px] font-medium ${done ? 'text-[#2D6340]' : active ? 'text-gold' : 'text-[#5B5244]'}`}>
                          {done ? 'Hoàn thành' : active ? `Bước ${active.stepIndex + 1}/${arc.steps.length}` : 'Chưa mở'}
                        </span>
                      </div>
                      {arc.tagline && <p className="text-[11px] text-[#5B5244]">{arc.tagline}</p>}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Unlocked Lore */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {runState.unlockedLore.map((lid) => {
                const entry = DEFAULT_STORY_DATA.lores[lid];
                if (!entry) return null;
                return (
                  <div key={lid} className="p-4 rounded-[4px] bg-[#FAF6EC] border border-[#CFC3AA] space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-gold">{entry.title}</span>
                      <span className="text-[10px] uppercase text-[#5B5244]">{entry.category}</span>
                    </div>
                    <p className="text-xs text-[#3A3227] leading-relaxed">{entry.text}</p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'logs' && (
          <div className="space-y-2">
            {runState.logs.map((l) => (
              <div key={l.id} className="p-3.5 rounded-[4px] bg-[#FAF6EC] border border-[#CFC3AA] text-xs space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[#241F18]">{l.title}</span>
                  <span className="font-mono-tab text-[10px] text-[#5B5244]">
                    Bước {l.step} · {l.age}t
                  </span>
                </div>
                <p className="text-[#5B5244] leading-relaxed">{l.text}</p>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'char' && (
          <div className="space-y-4">
            {/* Character Identity & Cultivation Profile Header Card */}
            <div className="bg-[#FAF6EC] border border-[#CFC3AA] rounded-[4px] p-4 sm:p-5 shadow-[0_2px_8px_rgba(36,31,24,0.04)]">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start sm:items-center gap-3 min-w-0">
                  <div className="w-12 h-12 rounded-[4px] bg-[#EFE9DA] border border-gold/60 flex items-center justify-center shrink-0 shadow-inner">
                    <User className="w-6 h-6 text-gold" />
                  </div>
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-display text-lg sm:text-xl font-bold text-[#241F18] truncate">
                        {player.name}
                      </h3>
                      <span className="inline-flex items-center px-2 py-0.5 bg-gold/15 text-gold border border-gold/50 rounded-[3px] text-xs font-mono-tab font-bold">
                        Cấp {playerLevel} / 100
                      </span>
                      <span className="px-2 py-0.5 bg-[#EFE9DA] text-[#5B5244] border border-[#CFC3AA] rounded-[3px] text-xs font-semibold">
                        {realm.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-[#5B5244] flex-wrap">
                      {player.title && <span className="italic text-[#6E4C2E]">«{player.title}»</span>}
                      <span>·</span>
                      <span>Hệ: <strong className="text-steel">{elemMeta.viName}</strong></span>
                      <span>·</span>
                      <span>Môn phái: <strong className="text-[#241F18]">{player.sect ? (SECTS.find((s) => s.id === player.sect)?.name || player.sect) : 'Tán tu'}</strong></span>
                      <span>·</span>
                      <span>Tuổi thọ: <strong className="text-[#241F18] font-mono-tab">{player.age}/{player.maxLifespan}</strong></span>
                    </div>
                  </div>
                </div>

                <div className="sm:text-right shrink-0 font-mono-tab text-xs space-y-1 bg-[#F4EFE2] sm:bg-transparent p-2.5 sm:p-0 rounded-[3px] border border-[#CFC3AA]/60 sm:border-0">
                  <div className="flex sm:justify-end items-center gap-2">
                    <span className="text-[#5B5244]">Tu vi tích lũy:</span>
                    <strong className="text-gold font-bold">{player.exp}{nextExp ? ` / ${nextExp}` : ' (Đỉnh Phong)'}</strong>
                  </div>
                  <div className="w-full sm:w-48 h-2 bg-paper-card border border-[#9E8D70] rounded-[2px] overflow-hidden">
                    <div
                      className="h-full bg-gold transition-transform duration-150 origin-left"
                      style={{ transform: `scaleX(${expPct / 100})` }}
                    />
                  </div>
                  <div className="flex sm:justify-end items-center gap-3 text-[11px] text-[#5B5244]">
                    <span>Nhân quả: <strong className="text-[#241F18]">{player.karma}</strong> ({karmaLabel})</span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-[#241F18]">
                      <Gem className="w-3 h-3 text-gold" />
                      {player.yangYuanStones}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-[#FAF6EC] border border-[#CFC3AA] rounded-[4px] p-5 space-y-4">
                {/* Section Trang bị: 4 ô trang bị + 2 ô pháp bảo cùng hàng */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-gold">
                    Trang bị
                  </span>
                  <button
                    type="button"
                    onClick={() => setPouchModalFilter('all')}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold bg-[#ECE5D5] hover:bg-[#E3DAC5] border border-[#CFC3AA] text-[#241F18] rounded-[3px] cursor-pointer transition-colors"
                  >
                    <Backpack className="w-3 h-3 text-gold" />
                    <span>Túi trữ vật</span>
                    <span className="font-mono-tab text-[10px] px-1 py-0.2 rounded-[2px] bg-[#FAF6EC] border border-[#CFC3AA]/80 text-[#5B5244]">
                      {pouchItemCount}
                    </span>
                  </button>
                </div>

                <div className="grid grid-cols-6 gap-1.5 sm:gap-2">
                  {/* Vũ khí */}
                  <button
                    type="button"
                    onClick={() =>
                      storyEquipBonuses.weapon
                        ? setInspectedCharSlot({ kind: 'gear', slot: 'weapon' })
                        : setPouchModalFilter('weapon')
                    }
                    title={
                      storyEquipBonuses.weapon
                        ? `Vũ khí: ${storyEquipBonuses.weapon.viName} — Bấm để xem chi tiết`
                        : 'Ô Vũ khí trống — Bấm để mở Túi trữ vật'
                    }
                    className={`relative flex items-center justify-center h-14 rounded-[4px] border transition-all cursor-pointer ${
                      storyEquipBonuses.weapon
                        ? `${EQUIPMENT_RARITY_META[storyEquipBonuses.weaponQuality].borderClass} ${EQUIPMENT_RARITY_META[storyEquipBonuses.weaponQuality].bgClass} hover:brightness-95`
                        : 'border-[#CFC3AA] bg-[#F4EFE2] hover:border-gold hover:bg-[#ECE5D5]'
                    }`}
                  >
                    <span className="absolute top-0.5 left-1 text-[9px] font-semibold text-[#5B5244] leading-none">
                      Vũ khí
                    </span>
                    {storyEquipBonuses.weapon ? (
                      <EquipmentIcon
                        kind={storyEquipBonuses.weapon.category}
                        level={storyEquipBonuses.weapon.level}
                        name={storyEquipBonuses.weapon.viName}
                        itemId={storyEquipBonuses.weapon.id}
                        quality={storyEquipBonuses.weaponQuality}
                        size={32}
                      />
                    ) : (
                      <span className="text-xs text-[#9B8F7D] font-mono-tab">+</span>
                    )}
                    {storyEquipBonuses.weapon && storyEquipBonuses.weaponEnhance > 0 && (
                      <span className="absolute bottom-0.5 right-1 font-mono-tab text-[9px] font-bold text-gold leading-none">
                        +{storyEquipBonuses.weaponEnhance}
                      </span>
                    )}
                  </button>

                  {/* Giáp */}
                  <button
                    type="button"
                    onClick={() =>
                      storyEquipBonuses.helm
                        ? setInspectedCharSlot({ kind: 'gear', slot: 'helm' })
                        : setPouchModalFilter('helm')
                    }
                    title={
                      storyEquipBonuses.helm
                        ? `Giáp: ${storyEquipBonuses.helm.viName} — Bấm để xem chi tiết`
                        : 'Ô Giáp trống — Bấm để mở Túi trữ vật'
                    }
                    className={`relative flex items-center justify-center h-14 rounded-[4px] border transition-all cursor-pointer ${
                      storyEquipBonuses.helm
                        ? `${EQUIPMENT_RARITY_META[storyEquipBonuses.helmQuality].borderClass} ${EQUIPMENT_RARITY_META[storyEquipBonuses.helmQuality].bgClass} hover:brightness-95`
                        : 'border-[#CFC3AA] bg-[#F4EFE2] hover:border-steel hover:bg-[#ECE5D5]'
                    }`}
                  >
                    <span className="absolute top-0.5 left-1 text-[9px] font-semibold text-[#5B5244] leading-none">
                      Giáp
                    </span>
                    {storyEquipBonuses.helm ? (
                      <EquipmentIcon
                        kind="helm"
                        level={storyEquipBonuses.helm.level}
                        name={storyEquipBonuses.helm.viName}
                        itemId={storyEquipBonuses.helm.id}
                        quality={storyEquipBonuses.helmQuality}
                        size={32}
                      />
                    ) : (
                      <span className="text-xs text-[#9B8F7D] font-mono-tab">+</span>
                    )}
                    {storyEquipBonuses.helm && storyEquipBonuses.helmEnhance > 0 && (
                      <span className="absolute bottom-0.5 right-1 font-mono-tab text-[9px] font-bold text-gold leading-none">
                        +{storyEquipBonuses.helmEnhance}
                      </span>
                    )}
                  </button>

                  {/* Nhẫn */}
                  <button
                    type="button"
                    onClick={() =>
                      storyEquipBonuses.ring
                        ? setInspectedCharSlot({ kind: 'gear', slot: 'ring' })
                        : setPouchModalFilter('ring')
                    }
                    title={
                      storyEquipBonuses.ring
                        ? `Nhẫn: ${storyEquipBonuses.ring.viName} — Bấm để xem chi tiết`
                        : 'Ô Nhẫn trống — Bấm để mở Túi trữ vật'
                    }
                    className={`relative flex items-center justify-center h-14 rounded-[4px] border transition-all cursor-pointer ${
                      storyEquipBonuses.ring
                        ? `${EQUIPMENT_RARITY_META[storyEquipBonuses.ringQuality].borderClass} ${EQUIPMENT_RARITY_META[storyEquipBonuses.ringQuality].bgClass} hover:brightness-95`
                        : 'border-[#CFC3AA] bg-[#F4EFE2] hover:border-gold hover:bg-[#ECE5D5]'
                    }`}
                  >
                    <span className="absolute top-0.5 left-1 text-[9px] font-semibold text-[#5B5244] leading-none">
                      Nhẫn
                    </span>
                    {storyEquipBonuses.ring ? (
                      <EquipmentIcon
                        kind="ring"
                        level={storyEquipBonuses.ring.level}
                        name={storyEquipBonuses.ring.viName}
                        itemId={storyEquipBonuses.ring.id}
                        quality={storyEquipBonuses.ringQuality}
                        size={32}
                      />
                    ) : (
                      <span className="text-xs text-[#9B8F7D] font-mono-tab">+</span>
                    )}
                    {storyEquipBonuses.ring && storyEquipBonuses.ringEnhance > 0 && (
                      <span className="absolute bottom-0.5 right-1 font-mono-tab text-[9px] font-bold text-gold leading-none">
                        +{storyEquipBonuses.ringEnhance}
                      </span>
                    )}
                  </button>

                  {/* Dây chuyền */}
                  <button
                    type="button"
                    onClick={() =>
                      storyEquipBonuses.necklace
                        ? setInspectedCharSlot({ kind: 'gear', slot: 'necklace' })
                        : setPouchModalFilter('necklace')
                    }
                    title={
                      storyEquipBonuses.necklace
                        ? `Dây chuyền: ${storyEquipBonuses.necklace.viName} — Bấm để xem chi tiết`
                        : 'Ô Dây chuyền trống — Bấm để mở Túi trữ vật'
                    }
                    className={`relative flex items-center justify-center h-14 rounded-[4px] border transition-all cursor-pointer ${
                      storyEquipBonuses.necklace
                        ? `${EQUIPMENT_RARITY_META[storyEquipBonuses.necklaceQuality].borderClass} ${EQUIPMENT_RARITY_META[storyEquipBonuses.necklaceQuality].bgClass} hover:brightness-95`
                        : 'border-[#CFC3AA] bg-[#F4EFE2] hover:border-[#2D6340] hover:bg-[#ECE5D5]'
                    }`}
                  >
                    <span className="absolute top-0.5 left-1 text-[9px] font-semibold text-[#5B5244] leading-none">
                      Dây
                    </span>
                    {storyEquipBonuses.necklace ? (
                      <EquipmentIcon
                        kind="necklace"
                        level={storyEquipBonuses.necklace.level}
                        name={storyEquipBonuses.necklace.viName}
                        itemId={storyEquipBonuses.necklace.id}
                        quality={storyEquipBonuses.necklaceQuality}
                        size={32}
                      />
                    ) : (
                      <span className="text-xs text-[#9B8F7D] font-mono-tab">+</span>
                    )}
                    {storyEquipBonuses.necklace && storyEquipBonuses.necklaceEnhance > 0 && (
                      <span className="absolute bottom-0.5 right-1 font-mono-tab text-[9px] font-bold text-gold leading-none">
                        +{storyEquipBonuses.necklaceEnhance}
                      </span>
                    )}
                  </button>

                  {/* Pháp bảo 1 */}
                  <button
                    type="button"
                    onClick={() =>
                      slotArtifact1
                        ? setInspectedCharSlot({ kind: 'artifact', artifactId: slotArtifact1.id })
                        : setPouchModalFilter('artifact')
                    }
                    title={
                      slotArtifact1
                        ? `Pháp bảo 1: ${slotArtifact1.name} — Bấm để xem chi tiết`
                        : 'Pháp bảo 1 trống — Bấm để mở Túi trữ vật'
                    }
                    className={`relative flex items-center justify-center h-14 rounded-[4px] border transition-all cursor-pointer ${
                      slotArtifact1
                        ? slotArtifact1.rarity === 'than'
                          ? 'border-[#C83737] bg-[#FBE6E6] hover:brightness-95'
                          : slotArtifact1.rarity === 'huyen'
                            ? 'border-[#3B7FB8] bg-[#E4EFF8] hover:brightness-95'
                            : 'border-[#3E9158] bg-[#E5F2E9] hover:brightness-95'
                        : 'border-[#CFC3AA] bg-[#F4EFE2] hover:border-gold hover:bg-[#ECE5D5]'
                    }`}
                  >
                    <span className="absolute top-0.5 left-1 text-[9px] font-semibold text-[#5B5244] leading-none">
                      PB 1
                    </span>
                    {slotArtifact1 ? (
                      <ArtifactIcon
                        id={slotArtifact1.id}
                        name={slotArtifact1.name}
                        element={slotArtifact1.element}
                        rarity={slotArtifact1.rarity}
                        size={32}
                      />
                    ) : (
                      <span className="text-xs text-[#9B8F7D] font-mono-tab">+</span>
                    )}
                  </button>

                  {/* Pháp bảo 2 */}
                  <button
                    type="button"
                    onClick={() =>
                      slotArtifact2
                        ? setInspectedCharSlot({ kind: 'artifact', artifactId: slotArtifact2.id })
                        : setPouchModalFilter('artifact')
                    }
                    title={
                      slotArtifact2
                        ? `Pháp bảo 2: ${slotArtifact2.name} — Bấm để xem chi tiết`
                        : 'Pháp bảo 2 trống — Bấm để mở Túi trữ vật'
                    }
                    className={`relative flex items-center justify-center h-14 rounded-[4px] border transition-all cursor-pointer ${
                      slotArtifact2
                        ? slotArtifact2.rarity === 'than'
                          ? 'border-[#C83737] bg-[#FBE6E6] hover:brightness-95'
                          : slotArtifact2.rarity === 'huyen'
                            ? 'border-[#3B7FB8] bg-[#E4EFF8] hover:brightness-95'
                            : 'border-[#3E9158] bg-[#E5F2E9] hover:brightness-95'
                        : 'border-[#CFC3AA] bg-[#F4EFE2] hover:border-gold hover:bg-[#ECE5D5]'
                    }`}
                  >
                    <span className="absolute top-0.5 left-1 text-[9px] font-semibold text-[#5B5244] leading-none">
                      PB 2
                    </span>
                    {slotArtifact2 ? (
                      <ArtifactIcon
                        id={slotArtifact2.id}
                        name={slotArtifact2.name}
                        element={slotArtifact2.element}
                        rarity={slotArtifact2.rarity}
                        size={32}
                      />
                    ) : (
                      <span className="text-xs text-[#9B8F7D] font-mono-tab">+</span>
                    )}
                  </button>
                </div>
              </div>

              {/* Section Stats (nằm dưới section Trang bị) */}
              <div className="pt-3 border-t border-[#CFC3AA]/80 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-semibold uppercase tracking-wider text-gold">
                    Chỉ số nhân vật
                  </div>
                  <div className="text-[11px] font-mono-tab">
                    <span className="text-ink-800">Điểm tiềm năng: </span>
                    <strong className={committedFreePoints > 0 ? 'text-gold' : 'text-ink-800'}>
                      {committedFreePoints}
                    </strong>
                    {draftSpent > 0 && (
                      <span className="text-ink-800">
                        {' '}
                        → <strong className="text-jade">{remainingDraftPoints}</strong>
                      </span>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs font-mono-tab">
                  <div className="p-2 bg-paper-canvas rounded-[3px] border border-paper-line/80">
                    Cấp tu vi: <strong className="text-gold">Cấp {playerLevel}</strong>
                  </div>
                  <div className="p-2 bg-paper-canvas rounded-[3px] border border-paper-line/80">
                    Cảnh giới: <strong className="text-gold">{realm.name}</strong>
                  </div>
                  <div className="p-2 bg-paper-canvas rounded-[3px] border border-paper-line/80">Hệ: <strong className="text-steel">{elemMeta.viName}</strong></div>
                  <div className="p-2 bg-paper-canvas rounded-[3px] border border-paper-line/80">
                    HP: <strong>{player.currentHp}/{effectiveCharStats.maxHp}</strong>
                    {draftDelta.hpGain > 0 && (
                      <span className={`ml-1 text-[10px] font-semibold ${POSITIVE_TEXT_CLASS}`}>
                        (+{draftDelta.hpGain})
                      </span>
                    )}
                  </div>
                  <div className="p-2 bg-paper-canvas rounded-[3px] border border-paper-line/80">
                    NL: <strong>{player.currentChakra}/{effectiveCharStats.maxChakra}</strong>
                    {draftDelta.chakraGain > 0 && (
                      <span className={`ml-1 text-[10px] font-semibold ${POSITIVE_TEXT_CLASS}`}>
                        (+{draftDelta.chakraGain})
                      </span>
                    )}
                  </div>
                  <div className="p-2 bg-paper-canvas rounded-[3px] border border-paper-line/80">
                    Công: <strong>{effectiveCharStats.atkMin}-{effectiveCharStats.atkMax}</strong>
                    {(draftDelta.atkMinGain > 0 || draftDelta.atkMaxGain > 0) && (
                      <span className={`ml-1 text-[10px] font-semibold ${POSITIVE_TEXT_CLASS}`}>
                        (+{draftDelta.atkMinGain}/{draftDelta.atkMaxGain})
                      </span>
                    )}
                  </div>
                  <div className="p-2 bg-paper-canvas rounded-[3px] border border-paper-line/80">
                    Giáp: <strong>{effectiveCharStats.armor}</strong>
                    {draftDelta.armorGain > 0 && (
                      <span className={`ml-1 text-[10px] font-semibold ${POSITIVE_TEXT_CLASS}`}>
                        (+{draftDelta.armorGain})
                      </span>
                    )}
                  </div>
                  <div className="p-2 bg-paper-canvas rounded-[3px] border border-paper-line/80">Thể chất: <strong className="text-jade">{bodyScore}</strong></div>
                  <div className="col-span-2 p-2 bg-paper-canvas rounded-[3px] border border-paper-line/80">
                    Thần thức: <strong className="text-steel">{spiritScore}</strong>
                    {draftDelta.spiritGain > 0 && (
                      <span className={`ml-1 text-[10px] font-semibold ${POSITIVE_TEXT_CLASS}`}>
                        (+{draftDelta.spiritGain})
                      </span>
                    )}{' '}
                    <span className="text-[10px] text-ink-800">
                      (
                      <span className={spiritSkillPct < 0 ? NEGATIVE_TEXT_CLASS : POSITIVE_TEXT_CLASS}>
                        {spiritSkillPct >= 0 ? '+' : ''}
                        {spiritSkillPct}% chiêu
                      </span>
                      {' · '}
                      <span className={spiritEventPct < 0 ? NEGATIVE_TEXT_CLASS : POSITIVE_TEXT_CLASS}>
                        {spiritEventPct >= 0 ? '+' : ''}
                        {spiritEventPct}% sự kiện
                      </span>
                      )
                    </span>
                  </div>
                  <div className="col-span-2 p-2 bg-paper-canvas rounded-[3px] border border-paper-line/80">
                    Tư chất: <strong className="text-[#9E322B]">{effAptitude + storyEquipBonuses.aptitude}/{MAX_EFFECTIVE_APTITUDE + storyEquipBonuses.aptitude}</strong>{' '}
                    {rawAptitude > MAX_EFFECTIVE_APTITUDE && (
                      <span className="text-[10px] text-[#9E322B]">(gốc {rawAptitude}, đạt trần)</span>
                    )}{' '}
                    <span className="text-[10px] text-ink-800">
                      (EXP{' '}
                      <span className={aptExpMult >= 1 ? POSITIVE_TEXT_CLASS : NEGATIVE_TEXT_CLASS}>
                        ×{aptExpMult.toFixed(2)}
                      </span>
                      )
                    </span>
                  </div>
                  {activeTalent && (
                    <div className="col-span-2 p-2 bg-paper-canvas rounded-[3px] border border-gold/45">
                      Thiên phú: <strong className="text-gold">{activeTalent.name}</strong>{' '}
                      <span className="text-[10px] font-semibold">
                        (<SignedTag text={activeTalent.shortTag} />)
                      </span>
                    </div>
                  )}
                </div>

                {/* Full combat stats sub-grid */}
                <div className="pt-2 border-t border-[#CFC3AA]/60 space-y-1.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-800">
                    Chỉ số chiến đấu
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-[11px] font-mono-tab">
                    <div className="px-2 py-1.5 bg-paper-canvas/90 rounded-[3px] border border-paper-line/70 flex justify-between gap-1">
                      <span className="text-ink-800">Tốc đánh</span>
                      <strong>{Number(effectiveCharStats.speedSec || 0).toFixed(2)}s</strong>
                    </div>
                    <div className="px-2 py-1.5 bg-paper-canvas/90 rounded-[3px] border border-paper-line/70 flex justify-between gap-1">
                      <span className="text-ink-800">Chí mạng</span>
                      <strong>{Number(effectiveCharStats.critPct || 0)}%</strong>
                    </div>
                    <div className="px-2 py-1.5 bg-paper-canvas/90 rounded-[3px] border border-paper-line/70 flex justify-between gap-1">
                      <span className="text-ink-800">ST CM</span>
                      <strong>×{Number(effectiveCharStats.critDmgMult || 1.75).toFixed(2)}</strong>
                    </div>
                    <div className="px-2 py-1.5 bg-paper-canvas/90 rounded-[3px] border border-paper-line/70 flex justify-between gap-1">
                      <span className="text-ink-800">Né tránh</span>
                      <strong>{Number(effectiveCharStats.dodgePct || 0)}%</strong>
                    </div>
                    <div className="px-2 py-1.5 bg-paper-canvas/90 rounded-[3px] border border-paper-line/70 flex justify-between gap-1">
                      <span className="text-ink-800">Chính xác</span>
                      <strong>{Number(effectiveCharStats.hitPct || 0)}%</strong>
                    </div>
                    <div className="px-2 py-1.5 bg-paper-canvas/90 rounded-[3px] border border-paper-line/70 flex justify-between gap-1">
                      <span className="text-ink-800">Đỡ đòn</span>
                      <strong>{Number(effectiveCharStats.blockPct || 0)}%</strong>
                    </div>
                    <div className="px-2 py-1.5 bg-paper-canvas/90 rounded-[3px] border border-paper-line/70 flex justify-between gap-1">
                      <span className="text-ink-800">Phá giáp</span>
                      <strong>{Number(effectiveCharStats.armorBreak || 0)}</strong>
                    </div>
                    <div className="px-2 py-1.5 bg-paper-canvas/90 rounded-[3px] border border-paper-line/70 flex justify-between gap-1">
                      <span className="text-ink-800">Xuyên giáp</span>
                      <strong>{Number(effectiveCharStats.piercePct || 0)}%</strong>
                    </div>
                    <div className="px-2 py-1.5 bg-paper-canvas/90 rounded-[3px] border border-paper-line/70 flex justify-between gap-1">
                      <span className="text-ink-800">Kháng CM</span>
                      <strong>{Number(effectiveCharStats.antiCritPct || 0)}%</strong>
                    </div>
                    <div className="px-2 py-1.5 bg-paper-canvas/90 rounded-[3px] border border-paper-line/70 flex justify-between gap-1">
                      <span className="text-ink-800">Hút máu</span>
                      <strong>{Number(effectiveCharStats.lifestealPct || 0)}%</strong>
                    </div>
                    <div className="px-2 py-1.5 bg-paper-canvas/90 rounded-[3px] border border-paper-line/70 flex justify-between gap-1">
                      <span className="text-ink-800">Hồi HP</span>
                      <strong>{Number(effectiveCharStats.regenPerAction || 0)}</strong>
                    </div>
                    <div className="px-2 py-1.5 bg-paper-canvas/90 rounded-[3px] border border-paper-line/70 flex justify-between gap-1">
                      <span className="text-ink-800">Thọ nguyên</span>
                      <strong>{player.age}/{player.maxLifespan}</strong>
                    </div>
                  </div>
                </div>

                {/* Persistent stat point allocation (never resets committed points to 0) */}
                <div className="pt-2.5 border-t border-[#CFC3AA]/70 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-gold">
                      Cộng điểm tiềm năng
                    </span>
                    <span className="text-[10px] font-mono-tab text-[#5B5244]">
                      Còn <strong className={remainingDraftPoints > 0 ? 'text-gold' : 'text-ink-800'}>{remainingDraftPoints}</strong>/{committedFreePoints}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    {([
                      { key: 'atk', label: 'Công kích', hint: `+${atkMinHint}/+${atkMaxHint} Công` },
                      { key: 'hp', label: 'Sinh lực', hint: `+${hpHint} HP tối đa` },
                      { key: 'armor', label: 'Hộ giáp', hint: `+${armorHint} Giáp` },
                      { key: 'spirit', label: 'Thần thức', hint: '+6 NL, +0.35% chiêu, +0.5% sự kiện' },
                    ] as const).map((item) => {
                      const baseAllocated = committedAlloc[item.key];
                      const staged = draftAlloc[item.key];
                      const maxForItem = staged + remainingDraftPoints;
                      return (
                        <div
                          key={item.key}
                          className="flex items-center justify-between gap-2 text-xs bg-paper-canvas border border-paper-line rounded-[3px] px-2.5 py-1.5"
                        >
                          <div className="min-w-0">
                            <div className="font-medium text-ink-950 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                              <span>{item.label}</span>
                              <span className="text-[10px] font-mono-tab text-ink-800/80">
                                ({baseAllocated})
                              </span>
                              {staged > 0 && (
                                <span className={`text-[10px] font-mono-tab font-semibold ${POSITIVE_TEXT_CLASS}`}>
                                  → {baseAllocated + staged}
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-ink-800">{item.hint}</div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleAdjustDraftStat(item.key, -1)}
                              disabled={staged <= 0}
                              aria-label={`Giảm điểm dự kiến ${item.label}`}
                              className="w-6 h-6 rounded-[2px] bg-paper-card border border-paper-line flex items-center justify-center text-ink-950 disabled:opacity-35 cursor-pointer hover:bg-paper-hover disabled:cursor-not-allowed"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <input
                              type="number"
                              inputMode="numeric"
                              min={0}
                              max={maxForItem}
                              value={staged}
                              disabled={committedFreePoints <= 0 && staged <= 0}
                              onFocus={(e) => e.currentTarget.select()}
                              onChange={(e) => handleSetDraftStat(item.key, e.target.value)}
                              aria-label={`Nhập số điểm cộng thêm cho ${item.label}`}
                              title={`Đã cộng cố định: ${baseAllocated}. Nhập số điểm cộng thêm (tối đa ${maxForItem}).`}
                              className="w-14 h-6 px-1 text-center font-mono-tab font-bold text-xs text-ink-950 bg-paper-card border border-paper-line rounded-[2px] focus:outline-none focus:border-gold focus:ring-1 focus:ring-gold/40 disabled:opacity-45 disabled:cursor-not-allowed [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                            />
                            <button
                              type="button"
                              onClick={() => handleAdjustDraftStat(item.key, 1)}
                              disabled={remainingDraftPoints <= 0}
                              aria-label={`Tăng điểm dự kiến ${item.label}`}
                              className="w-6 h-6 rounded-[2px] bg-paper-card border border-paper-line flex items-center justify-center text-ink-950 disabled:opacity-35 cursor-pointer hover:bg-paper-hover disabled:cursor-not-allowed"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <p className="text-[10px] text-[#5B5244] leading-snug">
                    Điểm chỉ được cộng khi nhấn Xác nhận và không thể hoàn lại. Tư chất chỉ phân bổ 1 lần khi tạo nhân vật.
                  </p>

                  <button
                    type="button"
                    onClick={handleConfirmDraftStats}
                    disabled={draftSpent <= 0}
                    className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-[3px] text-xs font-semibold border border-gold bg-gold text-[#FAF6EC] hover:brightness-95 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <Check className="w-3.5 h-3.5" />
                    {draftSpent > 0 ? `Xác nhận cộng +${draftSpent} điểm` : 'Xác nhận'}
                  </button>
                </div>

                {statCommitNotice && (
                  <p className={`text-[11px] font-medium ${POSITIVE_TEXT_CLASS}`}>
                    {statCommitNotice}
                  </p>
                )}
              </div>
            </div>

            <div className="bg-[#FAF6EC] border border-[#CFC3AA] rounded-[4px] p-5 space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-gold">
                Bảo vật sở hữu ({player.artifacts.length})
              </h3>
              {player.artifacts.length === 0 ? (
                <p className="text-xs text-[#5B5244]">Chưa có bảo vật nào.</p>
              ) : (
                <div className="space-y-2">
                  {player.artifacts.map((aid) => {
                    const art = ARTIFACT_MAP[aid];
                    if (!art) return null;
                    const rStyle =
                      art.rarity === 'than'
                        ? 'border-[#C83737] bg-[#FBE6E6] text-[#A32222]'
                        : art.rarity === 'huyen'
                          ? 'border-[#3B7FB8] bg-[#E4EFF8] text-[#1E5C8A]'
                          : 'border-[#3E9158] bg-[#E5F2E9] text-[#236B3B]';
                    const rLabel =
                      art.rarity === 'than' ? 'Thần' : art.rarity === 'huyen' ? 'Huyền' : 'Linh';
                    return (
                      <div key={aid} className={`p-2.5 rounded-[3px] border text-xs flex items-start gap-2.5 ${rStyle.split(' ').slice(0, 2).join(' ')}`}>
                        <ArtifactIcon id={art.id} name={art.name} element={art.element} rarity={art.rarity} size={32} />
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex justify-between gap-2">
                            <span className="font-semibold text-[#241F18] truncate">{art.name}</span>
                            <span className={`uppercase text-[10px] font-semibold shrink-0 ${rStyle.split(' ')[2]}`}>{rLabel}</span>
                          </div>
                          <p className="text-[11px] text-[#5B5244]">{art.description}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
              <div className="pt-2 border-t border-[#CFC3AA]/80 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-steel">Tông môn đang theo</span>
                  {player.sect && (
                    <span className="font-mono-tab text-[11px] font-semibold text-gold">
                      Cống hiến: {player.sectContribution || 0}
                    </span>
                  )}
                </div>
                {player.sect ? (
                  <div className="p-2.5 rounded-[3px] bg-[#F4EFE2] border border-[#CFC3AA] text-xs flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#241F18]">
                      {SECTS.find((s) => s.id === player.sect)?.name || player.sect}
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveTab('sect')}
                      className="text-[11px] font-semibold text-gold hover:underline cursor-pointer shrink-0"
                    >
                      Mở Tông Môn
                    </button>
                  </div>
                ) : (
                  <div className="p-2.5 rounded-[3px] bg-[#F4EFE2] border border-[#CFC3AA] text-xs flex items-center justify-between gap-2">
                    <span className="text-[#5B5244]">
                      {getPlayerCultivationLevel(player) < 10
                        ? `Đạt Cấp 10 để khảo hạch Tông Môn (hiện Cấp ${getPlayerCultivationLevel(player)}).`
                        : 'Chưa gia nhập tông môn — đã mở Khảo Hạch.'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveTab('sect')}
                      className="text-[11px] font-semibold text-gold hover:underline cursor-pointer shrink-0"
                    >
                      Khảo Hạch
                    </button>
                  </div>
                )}
              </div>
              <div className="pt-2 border-t border-[#CFC3AA]/80 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('codex')}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium bg-[#ECE5D5] hover:bg-[#E3DAC5] border border-[#CFC3AA] text-[#241F18] rounded-[3px] cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5 text-gold" />
                  Sổ tay ({runState.unlockedLore.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('logs')}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium bg-[#ECE5D5] hover:bg-[#E3DAC5] border border-[#CFC3AA] text-[#241F18] rounded-[3px] cursor-pointer"
                >
                  <ScrollText className="w-3.5 h-3.5 text-steel" />
                  Nhật ký ({runState.logs.length})
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

        {activeTab === 'sect' && (
          <SectPanel
            runState={runState}
            onAttemptTrialByStats={handleAttemptSectTrialByStats}
            onStartTrialCombat={handleStartSectTrialCombat}
            onAttemptErrandTask={handleAttemptSectErrandTask}
            onStartSectCombat={handleStartSectCombat}
            onBuyTreasuryItem={handleBuyTreasuryItem}
            onOpenPouch={() => {
              setPouchFeedback(null);
              setPouchModalFilter('pill');
            }}
            notice={sectFeedback.notice || null}
            error={sectFeedback.error || null}
            onClearFeedback={() => setSectFeedback({})}
          />
        )}

        {activeTab === 'shop' && (
          <div className="space-y-4">
            {runState.activeShop && (
              <div className="bg-paper-card border border-gold/55 rounded-[4px] p-3.5 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-ink-900 font-medium">
                  Đang ghé Vạn Kim Thương Hội trên đường (giảm {runState.marketDiscountPct || 15}%).
                </span>
                <button
                  type="button"
                  onClick={handleContinueAfterEvent}
                  className="px-3 py-1.5 rounded-[3px] border border-paper-line bg-[#ECE5D5] hover:border-gold text-xs font-semibold text-ink-950 cursor-pointer"
                >
                  Tiếp tục hành trình
                </button>
              </div>
            )}
            <MarketPanel
              runState={runState}
              onBuyItem={handleBuyMarketItem}
              onSellEquipment={handleSellEquipment}
              onSellPill={handleSellPill}
              onOpenPouch={() => {
                setPouchFeedback(null);
                setPouchModalFilter('all');
              }}
              notice={marketFeedback.notice || null}
              error={marketFeedback.error || null}
              onClearFeedback={() => setMarketFeedback({})}
            />
          </div>
        )}

        {activeTab === 'skills' && (
          <UserSkillsView
            targetSide="player"
            playerBuild={playerBuildConfig}
            onUpdateSlots={handleUpdateStorySlots}
            baseMode="balanced"
            overrides={EMPTY_OVERRIDES}
            rules={STORY_RULES}
            storyMode={true}
            unlockedSkillIds={player.unlockedSkills}
            passiveId={player.passiveId}
            unlockedPassives={player.unlockedPassives}
            onSelectPassive={handleSelectPassive}
          />
        )}

        {activeTab === 'pets' && (
          <PetsView
            roster={storyPetRoster}
            activePetId={storyActivePetId}
            selectedPetId={storySelectedPetId}
            onSelectPetId={setStorySelectedPetId}
            onSetActivePetId={setStoryActivePetId}
            onUpdatePet={handleUpdateStoryPet}
            petOverrides={EMPTY_PET_OVERRIDES}
            balanceScales={DEFAULT_PET_BALANCE_SCALES}
            storyMode={true}
          />
        )}
      </main>

      {/* Sticky Bottom Navigation Bar (6 slots) */}
      <nav
        aria-label="Điều hướng chính"
        className="sticky bottom-0 z-40 border-t border-[#CFC3AA] bg-paper-card/95 backdrop-blur-md pb-safe shadow-[0_-4px_16px_rgba(36,31,24,0.08)]"
      >
        <div className="max-w-5xl mx-auto grid grid-cols-6">
          {([
            { id: 'map', label: 'Hành trình', icon: <Compass className="w-4 h-4" /> },
            { id: 'char', label: 'Nhân vật', icon: <User className="w-4 h-4" /> },
            {
              id: 'sect',
              label: 'Tông Môn',
              icon: <Landmark className="w-4 h-4" />,
              count: player.sect ? (runState.sectTasks || []).filter((t) => !t.completed).length : undefined,
            },
            { id: 'shop', label: 'Chợ', icon: <ShoppingBag className="w-4 h-4" />, dot: Boolean(runState.activeShop) },
            { id: 'skills', label: 'Kỹ năng', icon: <Sparkles className="w-4 h-4" />, count: player.unlockedSkills.length },
            { id: 'pets', label: 'Linh thú', icon: <PawPrint className="w-4 h-4" /> },
          ] as { id: StoryTab; label: string; icon: React.ReactNode; dot?: boolean; count?: number }[]).map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`relative flex flex-col items-center justify-center gap-0.5 py-2 px-1 border-t-2 transition-colors cursor-pointer min-w-0 ${
                  active
                    ? 'border-gold text-gold bg-[#EFE9DA]/65 font-semibold'
                    : 'border-transparent text-[#5B5244] hover:text-[#241F18] hover:bg-[#EFE9DA]/35 font-medium'
                }`}
              >
                <span className="relative flex items-center justify-center">
                  {t.icon}
                  {t.dot && (
                    <span
                      aria-hidden="true"
                      className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-crimson ring-1 ring-paper-card"
                    />
                  )}
                  {typeof t.count === 'number' && t.count > 0 && (
                    <span className="absolute -top-1.5 -right-3 text-[9px] leading-none font-mono-tab font-semibold text-[#5B5244] bg-[#ECE5D5] border border-[#CFC3AA] px-1 py-0.5 rounded-[2px]">
                      {t.count}
                    </span>
                  )}
                </span>
                <span className="text-[10px] sm:text-xs leading-tight whitespace-nowrap truncate max-w-full">
                  {t.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Story Combat Modal reusing ArenaView (100ms real-time engine + 43/43 FX) */}
      {runState.activeBattle && battleEnemyBuild && (
        <div className="fixed inset-0 z-50 bg-[#241F18]/55 backdrop-blur-sm flex flex-col p-3 sm:p-6 overflow-y-auto">
          <div className="w-full max-w-4xl mx-auto bg-[#FAF6EC] border border-gold/60 rounded-[4px] shadow-[0_20px_50px_rgba(36,31,24,0.3)] overflow-hidden my-auto">
            <div className="px-5 py-3.5 border-b border-[#CFC3AA] flex items-center justify-between bg-[#EFE9DA]">
              <div className="flex items-center gap-2">
                <Swords className="w-4 h-4 text-gold" />
                <h3 className="font-display text-base sm:text-lg font-bold text-[#241F18]">
                  {runState.activeBattle.enemyName}
                </h3>
                {(player.nextBattleDmgBuffPct || 0) > 0 && (
                  <span className="text-[10px] font-semibold text-[#8F2424] bg-[#FBE6E6] border border-[#C83737]/35 px-2 py-0.5 rounded-[2px]">
                    Bùa +{player.nextBattleDmgBuffPct}% ST
                  </span>
                )}
                {runState.activeBattle.fromEvent && (
                  <span className="text-[10px] font-medium text-[#8F2424] bg-[#A83232]/10 border border-[#A83232]/35 px-2 py-0.5 rounded-[2px]">
                    Không thể rút lui
                  </span>
                )}
              </div>
              {!runState.activeBattle.fromEvent && !runState.activeBattle.isBoss && (
                <button
                  type="button"
                  onClick={() => onUpdateRun({ ...runState, activeBattle: null })}
                  className="p-1.5 text-[#5B5244] hover:text-[#241F18] cursor-pointer"
                  title="Rút lui"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="p-3 sm:p-5 bg-[#F4EFE2]">
              <ArenaView
                playerBuild={playerBuildConfig}
                bossBuild={battleEnemyBuild}
                baseMode="balanced"
                onChangeBaseMode={() => {}}
                overrides={EMPTY_OVERRIDES}
                rules={STORY_RULES}
                onSelectPreset={() => {}}
                onSelectBossPreset={() => {}}
                onUpdatePlayerStats={() => {}}
                onUpdateBossStats={() => {}}
                onBattleComplete={() => {}}
                isStoryMode={true}
                onStoryProceed={handleBattleComplete}
                playerPetLoadout={storyActivePetLoadout}
                playerEquipLoadout={player.equippedGear ?? null}
              />
            </div>
          </div>
        </div>
      )}

      {/* Sect Combat Modal (Nhiệm vụ chiến đấu & Boss Tông Môn) */}
      {runState.activeSectBattle && sectBattleEnemyBuild && (
        <div className="fixed inset-0 z-[55] bg-[#241F18]/60 backdrop-blur-sm flex flex-col p-3 sm:p-6 overflow-y-auto">
          <div className="w-full max-w-4xl mx-auto bg-[#FAF6EC] border border-gold/60 rounded-[4px] shadow-[0_20px_50px_rgba(36,31,24,0.35)] overflow-hidden my-auto">
            <div className="px-5 py-3.5 border-b border-[#CFC3AA] flex items-center justify-between bg-[#EFE9DA]">
              <div className="flex items-center gap-2 min-w-0">
                <Swords className="w-4 h-4 text-gold shrink-0" />
                <h3 className="font-display text-base sm:text-lg font-bold text-[#241F18] truncate">
                  {runState.activeSectBattle.enemyName}
                </h3>
                {(player.nextBattleDmgBuffPct || 0) > 0 && (
                  <span className="text-[10px] font-semibold text-[#8F2424] bg-[#FBE6E6] border border-[#C83737]/35 px-2 py-0.5 rounded-[2px] shrink-0">
                    Bùa +{player.nextBattleDmgBuffPct}% ST
                  </span>
                )}
                <span className="text-[11px] font-medium text-[#5B5244] shrink-0">
                  {runState.activeSectBattle.kind === 'trial'
                    ? 'Khảo Hạch Nhập Môn'
                    : runState.activeSectBattle.isBoss
                      ? 'Boss Tông Môn'
                      : 'Nhiệm vụ Tông Môn'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (runState.activeSectBattle?.kind === 'trial') {
                    const res = resolveSectBattleResult(runState, 'loss');
                    onUpdateRun(res.state);
                    setSectFeedback({ error: res.notice });
                  } else {
                    onUpdateRun({ ...runState, activeSectBattle: null });
                  }
                }}
                className="p-1.5 text-[#5B5244] hover:text-[#241F18] cursor-pointer"
                title={
                  runState.activeSectBattle.kind === 'trial'
                    ? 'Bỏ cuộc khảo hạch (còn 1 HP, thử lại năm sau)'
                    : 'Rút lui'
                }
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 sm:p-5 bg-[#F4EFE2]">
              <ArenaView
                playerBuild={playerBuildConfig}
                bossBuild={sectBattleEnemyBuild}
                baseMode="balanced"
                onChangeBaseMode={() => {}}
                overrides={EMPTY_OVERRIDES}
                rules={STORY_RULES}
                onSelectPreset={() => {}}
                onSelectBossPreset={() => {}}
                onUpdatePlayerStats={() => {}}
                onUpdateBossStats={() => {}}
                onBattleComplete={() => {}}
                isStoryMode={true}
                onStoryProceed={handleSectBattleComplete}
                playerPetLoadout={storyActivePetLoadout}
                playerEquipLoadout={player.equippedGear ?? null}
              />
            </div>
          </div>
        </div>
      )}

      {/* Map Combat Modal (Boss / Inheritance Guardian / Annual 1-3 NPC Farm) */}
      {mapCombatSession && (
        <div className="fixed inset-0 z-[60] bg-[#241F18]/60 backdrop-blur-sm flex flex-col p-3 sm:p-6 overflow-y-auto">
          <div className="w-full max-w-4xl mx-auto bg-[#FAF6EC] border border-gold/60 rounded-[4px] shadow-[0_20px_50px_rgba(36,31,24,0.35)] overflow-hidden my-auto">
            <div className="px-5 py-3.5 border-b border-[#CFC3AA] flex items-center justify-between bg-[#EFE9DA]">
              <div className="flex items-center gap-2 min-w-0">
                <Swords className="w-4 h-4 text-gold shrink-0" />
                <h3 className="font-display text-base sm:text-lg font-bold text-[#241F18] truncate">
                  {mapCombatSession.req.enemyName}
                </h3>
                {(player.nextBattleDmgBuffPct || 0) > 0 && (
                  <span className="text-[10px] font-semibold text-[#8F2424] bg-[#FBE6E6] border border-[#C83737]/35 px-2 py-0.5 rounded-[2px] shrink-0">
                    Bùa +{player.nextBattleDmgBuffPct}% ST
                  </span>
                )}
                {mapCombatSession.req.noFlee && (
                  <span className="text-[10px] font-medium text-[#8F2424] bg-[#A83232]/10 border border-[#A83232]/35 px-2 py-0.5 rounded-[2px] shrink-0">
                    Bắt buộc thắng mới có thưởng
                  </span>
                )}
              </div>
              {!mapCombatSession.req.noFlee && (
                <button
                  type="button"
                  onClick={() => {
                    const s = mapCombatSession;
                    setMapCombatSession(null);
                    s.req.onDefeat();
                  }}
                  className="p-1.5 text-[#5B5244] hover:text-[#241F18] cursor-pointer"
                  title="Rút lui"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="p-3 sm:p-5 bg-[#F4EFE2]">
              <ArenaView
                playerBuild={playerBuildConfig}
                bossBuild={mapCombatSession.enemyBuild}
                baseMode="balanced"
                onChangeBaseMode={() => {}}
                overrides={EMPTY_OVERRIDES}
                rules={STORY_RULES}
                onSelectPreset={() => {}}
                onSelectBossPreset={() => {}}
                onUpdatePlayerStats={() => {}}
                onUpdateBossStats={() => {}}
                onBattleComplete={() => {}}
                isStoryMode={true}
                onStoryProceed={handleMapCombatProceed}
                playerPetLoadout={storyActivePetLoadout}
                playerEquipLoadout={player.equippedGear ?? null}
              />
            </div>
          </div>
        </div>
      )}

      {/* Túi trữ vật Modal (chỉ chứa vật phẩm người chơi đã thu thập) */}
      {pouchModalFilter !== null && (
        <StoragePouchModal
          player={player}
          initialFilter={pouchModalFilter}
          onClose={() => {
            setPouchModalFilter(null);
            setPouchFeedback(null);
          }}
          onEquipItem={(uid) => onUpdateRun(equipBagItem(runState, uid))}
          onUnequipSlot={(slot) => onUpdateRun(unequipGearSlot(runState, slot))}
          onUsePill={handleUsePill}
          actionFeedback={pouchFeedback}
        />
      )}

      {/* Modal xem chi tiết ô Trang bị / Pháp bảo trong tab Nhân vật */}
      {inspectedCharSlot && (() => {
        if (inspectedCharSlot.kind === 'artifact') {
          const art = ARTIFACT_MAP[inspectedCharSlot.artifactId];
          if (!art) return null;
          const rLabel =
            art.rarity === 'than' ? 'Thần bảo' : art.rarity === 'huyen' ? 'Huyền bảo' : 'Linh bảo';
          const rText =
            art.rarity === 'than'
              ? 'text-[#A32222]'
              : art.rarity === 'huyen'
                ? 'text-[#1E5C8A]'
                : 'text-[#236B3B]';
          return (
            <div
              role="dialog"
              aria-modal="true"
              aria-label={`Chi tiết ${art.name}`}
              onClick={() => setInspectedCharSlot(null)}
              className="fixed inset-0 z-50 bg-[#241F18]/50 backdrop-blur-[1px] flex items-center justify-center p-4"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-sm bg-[#FAF6EC] border border-gold/70 rounded-[4px] shadow-[0_20px_50px_rgba(36,31,24,0.35)] overflow-hidden"
              >
                <div className="px-4 py-2.5 border-b border-[#CFC3AA] bg-[#EFE9DA] flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-gold">
                    Chi tiết pháp bảo
                  </span>
                  <button
                    type="button"
                    onClick={() => setInspectedCharSlot(null)}
                    className="p-1 text-[#5B5244] hover:text-[#241F18] rounded-[2px] hover:bg-[#E3DAC5] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="p-4 space-y-3">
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
                        <span>Pháp bảo</span>
                        <span aria-hidden="true"> · </span>
                        <span className={`font-semibold ${rText}`}>{rLabel}</span>
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-[#241F18] leading-relaxed bg-[#F4EFE2] p-2.5 rounded-[3px] border border-[#E3DAC5]">
                    {art.description}
                  </p>
                  <div className="pt-2 border-t border-[#CFC3AA]/80 flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setInspectedCharSlot(null);
                        setPouchModalFilter('artifact');
                      }}
                      className="px-3.5 py-1.5 text-xs font-semibold rounded-[3px] bg-[#ECE5D5] hover:bg-[#E3DAC5] border border-[#CFC3AA] text-[#241F18] cursor-pointer"
                    >
                      Mở Túi trữ vật
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        }

        const slot = inspectedCharSlot.slot;
        const item =
          slot === 'weapon'
            ? storyEquipBonuses.weapon
            : slot === 'helm'
              ? storyEquipBonuses.helm
              : slot === 'ring'
                ? storyEquipBonuses.ring
                : storyEquipBonuses.necklace;
        if (!item) return null;

        const enhance =
          slot === 'weapon'
            ? storyEquipBonuses.weaponEnhance
            : slot === 'helm'
              ? storyEquipBonuses.helmEnhance
              : slot === 'ring'
                ? storyEquipBonuses.ringEnhance
                : storyEquipBonuses.necklaceEnhance;
        const quality =
          slot === 'weapon'
            ? storyEquipBonuses.weaponQuality
            : slot === 'helm'
              ? storyEquipBonuses.helmQuality
              : slot === 'ring'
                ? storyEquipBonuses.ringQuality
                : storyEquipBonuses.necklaceQuality;
        const affixes =
          slot === 'weapon'
            ? storyEquipBonuses.weaponAffixes
            : slot === 'helm'
              ? storyEquipBonuses.helmAffixes
              : slot === 'ring'
                ? storyEquipBonuses.ringAffixes
                : storyEquipBonuses.necklaceAffixes;
        const rarityMeta = EQUIPMENT_RARITY_META[quality];
        const slotName =
          slot === 'weapon'
            ? 'Vũ khí'
            : slot === 'helm'
              ? 'Giáp'
              : slot === 'ring'
                ? 'Nhẫn'
                : 'Dây chuyền';
        const baseText =
          slot === 'weapon' && storyEquipBonuses.weapon
            ? `+${storyEquipBonuses.atkMin}–${storyEquipBonuses.atkMax} Công`
            : slot === 'helm' && storyEquipBonuses.helm
              ? `+${storyEquipBonuses.armor} Giáp`
              : '';

        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Chi tiết ${item.viName}`}
            onClick={() => setInspectedCharSlot(null)}
            className="fixed inset-0 z-50 bg-[#241F18]/50 backdrop-blur-[1px] flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm bg-[#FAF6EC] border border-gold/70 rounded-[4px] shadow-[0_20px_50px_rgba(36,31,24,0.35)] overflow-hidden"
            >
              <div className="px-4 py-2.5 border-b border-[#CFC3AA] bg-[#EFE9DA] flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-gold">
                  Chi tiết trang bị
                </span>
                <button
                  type="button"
                  onClick={() => setInspectedCharSlot(null)}
                  className="p-1 text-[#5B5244] hover:text-[#241F18] rounded-[2px] hover:bg-[#E3DAC5] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-4 space-y-3">
                <div className="flex items-start gap-3">
                  <EquipmentIcon
                    kind={
                      slot === 'weapon'
                        ? storyEquipBonuses.weapon?.category || 'sharp'
                        : slot
                    }
                    level={item.level}
                    name={item.viName}
                    itemId={item.id}
                    quality={quality}
                    size={46}
                  />
                  <div className="min-w-0 flex-1">
                    <h4 className="text-sm sm:text-base font-bold text-[#241F18] leading-snug">
                      {item.viName}
                      {enhance > 0 && (
                        <span className="ml-1 font-mono-tab text-gold">+{enhance}</span>
                      )}
                    </h4>
                    <div className="text-xs text-[#5B5244] mt-0.5">
                      <span>{slotName}</span>
                      <span aria-hidden="true"> · </span>
                      <span className="font-mono-tab">Cấp {item.level}</span>
                      <span aria-hidden="true"> · </span>
                      <span className={`font-semibold ${rarityMeta.textClass}`}>
                        {rarityMeta.label}
                      </span>
                    </div>
                  </div>
                </div>

                {(baseText || affixes.length > 0) && (
                  <div className="bg-[#F4EFE2] p-2.5 rounded-[3px] border border-[#E3DAC5] space-y-1">
                    {baseText && (
                      <div className="text-xs font-mono-tab font-semibold text-[#236B3B]">
                        {baseText}
                      </div>
                    )}
                    {affixes.map((af, idx) => (
                      <div key={`${af.key}-${idx}`} className="text-xs font-mono-tab text-[#241F18]">
                        {formatAffixLabel(af, enhance)}
                      </div>
                    ))}
                  </div>
                )}

                <p className="text-xs text-[#5B5244] leading-relaxed">{item.viDescription}</p>

                <div className="pt-2 border-t border-[#CFC3AA]/80 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateRun(unequipGearSlot(runState, slot));
                      setInspectedCharSlot(null);
                    }}
                    className="px-3.5 py-1.5 text-xs font-semibold rounded-[3px] border border-[#A83232]/45 bg-[#A83232]/10 hover:bg-[#A83232]/15 text-[#8F2424] cursor-pointer"
                  >
                    Tháo ra
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setInspectedCharSlot(null);
                      setPouchModalFilter(slot);
                    }}
                    className="px-3.5 py-1.5 text-xs font-semibold rounded-[3px] bg-[#241F18] hover:bg-[#3A3227] text-[#FAF6EC] cursor-pointer"
                  >
                    Đổi trong Túi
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
