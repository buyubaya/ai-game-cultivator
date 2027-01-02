import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, Swords, Shield, Bug, Copy, Check, ChevronDown } from 'lucide-react';
import { BOSS_PRESETS, BUILD_PRESET_GROUPS, BUILD_PRESETS, getCultivationRealm, resolveSkillParams, SKILL_MAP } from '../data/skills';
import {
  CORE_ENEMY_BUILD_PRESETS,
  CORE_ENEMY_GROUPS,
  CORE_ENEMY_PASSIVES,
  CORE_ENEMY_SKILLS,
  ENEMY_ELEMENT_META,
  formatCoreEnemyEffect,
} from '../data/enemies';
import { SkillIcon } from '../data/skillIcons';
import { resolveEnemySprite } from '../data/enemySprites';
import arenaSkyBg from '../assets/images/arena_sky_bg.jpg';
import arenaGroundBg from '../assets/images/arena_ground_floor.jpg';
import {
  PlayerAttackPhase,
  PlayerSkillAction,
  PlayerSwordFighter,
  resolvePlayerSkillAction,
  ShunpoLeaveSmokeEffect,
} from './PlayerSwordFighter';
import {
  EnemyAttackPhase,
  EnemyFighter,
  EnemyMageBoltSvg,
  EnemySkillAction,
  getEnemyMeleeTiming,
  isRangedBasicEnemy,
  resolveEnemySkillAction,
} from './EnemyFighter';
import {
  BattleResult,
  BuildConfig,
  CombatCallout,
  CombatLogEntry,
  FighterSnapshot,
  FormulaRules,
  SkillOverrides,
} from '../types/game';
import { createLiveCombatSession, LiveCombatSession } from '../engine/combat';
import { applyPetStatsToOwner } from '../engine/petResolver';
import type { ResolvedPetLoadout } from '../types/pet';
import { applyEquipmentToBuild, resolveEquipmentBonuses } from '../engine/equipmentResolver';
import type { EquipmentLoadout } from '../types/equipment';
import { PetSprite } from '../data/petIcons';
import {
  ActiveSkillEffect,
  FrozenIceMark,
  hasSkillEffect,
  IceShatterEffect,
  SKILL_EFFECT_META,
  SkillEffectLayer,
  StickyClayMark,
  StunStarsMark,
  ThunderCloudMark,
} from './SkillEffects';

interface ArenaViewProps {
  playerBuild: BuildConfig;
  bossBuild: BuildConfig;
  baseMode: 'raw' | 'balanced';
  onChangeBaseMode: (mode: 'raw' | 'balanced') => void;
  overrides: SkillOverrides;
  rules: FormulaRules;
  onSelectPreset: (preset: BuildConfig) => void;
  onSelectBossPreset: (preset: BuildConfig) => void;
  onUpdatePlayerStats: (patch: Partial<BuildConfig['stats']>) => void;
  onUpdateBossStats: (patch: Partial<BuildConfig['stats']>) => void;
  onBattleComplete?: (result: BattleResult) => void;
  restartSignal?: number;
  isStoryMode?: boolean;
  onStoryProceed?: (result: BattleResult) => void;
  playerPetLoadout?: ResolvedPetLoadout | null;
  playerEquipLoadout?: EquipmentLoadout | null;
  bossEquipLoadout?: EquipmentLoadout | null;
}

const INITIAL_SNAP = (b: BuildConfig): FighterSnapshot => ({
  hp:
    typeof b.initialHp === 'number'
      ? Math.max(1, Math.min(b.stats.maxHp, Math.round(b.initialHp)))
      : b.stats.maxHp,
  maxHp: b.stats.maxHp,
  chakra: b.stats.maxChakra,
  maxChakra: b.stats.maxChakra,
  nextActionIn: b.stats.speedSec,
  actionInterval: b.stats.speedSec,
  statuses: [],
  shieldPoints: 0,
  gatesOpen: 0,
  revivesUsed: 0,
});

function renderLogTextWithBoldNumbers(text: string, damage?: number, isCrit = false) {
  if (!damage || damage <= 0) return text;
  const parts = text.split(String(damage));
  if (parts.length < 2) return text;
  return (
    <>
      {parts[0]}
      <strong
        className={`font-mono-tab ${
          isCrit
            ? 'text-[13px] font-extrabold text-[#A83232]'
            : 'font-bold text-[#241F18]'
        }`}
      >
        {damage}
      </strong>
      {parts.slice(1).join(String(damage))}
    </>
  );
}

function CritSlashEffect({
  mirror = false,
  variant = 'crit',
}: {
  mirror?: boolean;
  variant?: 'crit' | 'normal';
}) {
  const uid = React.useId();
  const outerId = `critSlashOuter-${uid}`;
  const coreId = `critSlashCore-${uid}`;
  const isNormal = variant === 'normal';
  return (
    <svg
      viewBox="0 0 160 130"
      aria-hidden="true"
      className={`w-[115px] h-[94px] overflow-visible ${
        isNormal
          ? 'drop-shadow-[0_0_9px_rgba(248,250,252,0.78)]'
          : 'drop-shadow-[0_0_10px_rgba(230,59,59,0.9)]'
      } ${mirror ? '-scale-x-100' : ''}`}
    >
      <defs>
        <linearGradient id={outerId} x1="0%" y1="100%" x2="100%" y2="0%">
          {isNormal ? (
            <>
              <stop offset="0%" stopColor="#94A3B8" stopOpacity="0" />
              <stop offset="20%" stopColor="#CBD5E1" stopOpacity="0.88" />
              <stop offset="55%" stopColor="#F8FAFC" stopOpacity="0.98" />
              <stop offset="85%" stopColor="#CBD5E1" stopOpacity="0.84" />
              <stop offset="100%" stopColor="#94A3B8" stopOpacity="0" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#9E1B1B" stopOpacity="0" />
              <stop offset="20%" stopColor="#C93B3B" stopOpacity="0.95" />
              <stop offset="55%" stopColor="#FF3B3B" stopOpacity="1" />
              <stop offset="85%" stopColor="#C93B3B" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#9E1B1B" stopOpacity="0" />
            </>
          )}
        </linearGradient>
        <linearGradient id={coreId} x1="5%" y1="95%" x2="95%" y2="5%">
          {isNormal ? (
            <>
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
              <stop offset="30%" stopColor="#F1F5F9" stopOpacity="0.95" />
              <stop offset="55%" stopColor="#FFFFFF" stopOpacity="1" />
              <stop offset="85%" stopColor="#E2E8F0" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#FFE5E5" stopOpacity="0" />
              <stop offset="30%" stopColor="#FFCACA" stopOpacity="0.95" />
              <stop offset="55%" stopColor="#FFFFFF" stopOpacity="1" />
              <stop offset="85%" stopColor="#FF8080" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#FFE5E5" stopOpacity="0" />
            </>
          )}
        </linearGradient>
      </defs>
      {/* Main diagonal ink-brush slash */}
      <path
        d="M10 112 Q68 62 150 14 Q92 66 20 118 Z"
        fill={`url(#${outerId})`}
      />
      {/* Bright razor core */}
      <path
        d="M18 109 Q74 61 144 19 Q86 64 25 113 Z"
        fill={`url(#${coreId})`}
      />
      {/* Secondary thin cross-wisps & droplets */}
      <path
        d="M36 100 Q82 64 132 28"
        fill="none"
        stroke={isNormal ? '#F8FAFC' : '#FF4D4D'}
        strokeWidth="2.2"
        strokeLinecap="round"
        opacity="0.7"
      />
      <circle cx="122" cy="24" r="2.6" fill={isNormal ? '#FFFFFF' : '#E63B3B'} opacity="0.9" />
      <circle cx="136" cy="34" r="1.7" fill={isNormal ? '#E2E8F0' : '#FF6B6B'} opacity="0.85" />
      <circle cx="42" cy="108" r="2" fill={isNormal ? '#CBD5E1' : '#C93B3B'} opacity="0.8" />
    </svg>
  );
}

type TimedCallout = CombatCallout & { expiresAt: number };

interface SideCastReadout {
  mainText: string;
  isBasic: boolean;
  addText?: string;
}

function isOutgoingDamageCallout(c: CombatCallout): boolean {
  if (
    (c.role === 'main' || c.role === 'additional') &&
    (c.kind === 'damage' || c.kind === 'crit' || c.kind === 'block')
  ) {
    return true;
  }
  if (c.skillId === 'detonating_clay' && c.role === 'reactive' && c.kind === 'crit') {
    return true;
  }
  if (c.skillId === 'mist_hide' && c.role === 'reactive' && c.kind === 'damage') {
    return true;
  }
  return false;
}

function calloutDisplaySide(c: CombatCallout): 'player' | 'enemy' {
  if (c.targetSide) return c.targetSide;
  if (isOutgoingDamageCallout(c)) {
    return c.side === 'player' ? 'enemy' : 'player';
  }
  return c.side;
}

function isSlashCallout(c: CombatCallout): boolean {
  if (c.kind === 'crit') return true;
  return c.role === 'main' && !c.skillId && (c.kind === 'damage' || c.kind === 'block');
}

function selectSideVisuals(list: TimedCallout[], side: 'player' | 'enemy') {
  const sideItems = list.filter((c) => calloutDisplaySide(c) === side);
  if (sideItems.length === 0) {
    return { floatingCallouts: [] as TimedCallout[] };
  }

  let latestMain: TimedCallout | null = null;
  let latestAdditional: TimedCallout | null = null;
  let latestOther: TimedCallout | null = null;

  for (const c of sideItems) {
    if (c.role === 'main') latestMain = c;
    else if (c.role === 'additional') latestAdditional = c;
    else latestOther = c;
  }

  const floatingCallouts: TimedCallout[] = [];
  if (latestMain) floatingCallouts.push(latestMain);
  if (latestAdditional) floatingCallouts.push(latestAdditional);
  if (latestOther && floatingCallouts.length < 3) floatingCallouts.push(latestOther);

  return { floatingCallouts };
}

function trimWaveBatch(batch: CombatCallout[]): CombatCallout[] {
  const lastMainIdx: Partial<Record<'player' | 'enemy', number>> = {};
  batch.forEach((c, idx) => {
    if (c.role === 'main') lastMainIdx[c.side] = idx;
  });
  return batch.filter((c, idx) => {
    const cut = lastMainIdx[c.side];
    return cut === undefined || idx >= cut;
  });
}

export const ArenaView: React.FC<ArenaViewProps> = ({
  playerBuild,
  bossBuild,
  baseMode,
  onChangeBaseMode,
  overrides,
  rules,
  onSelectPreset,
  onSelectBossPreset,
  onUpdatePlayerStats,
  onUpdateBossStats,
  onBattleComplete,
  restartSignal = 0,
  isStoryMode = false,
  onStoryProceed,
  playerPetLoadout = null,
  playerEquipLoadout = null,
  bossEquipLoadout = null,
}) => {
  const playerEquipBonuses = React.useMemo(
    () => resolveEquipmentBonuses(playerEquipLoadout),
    [playerEquipLoadout]
  );
  const bossEquipBonuses = React.useMemo(
    () => (isStoryMode ? null : resolveEquipmentBonuses(bossEquipLoadout)),
    [isStoryMode, bossEquipLoadout]
  );
  const playerWithEquip = React.useMemo(
    () =>
      playerEquipLoadout
        ? applyEquipmentToBuild(playerBuild, playerEquipLoadout)
        : playerBuild,
    [playerBuild, playerEquipLoadout]
  );
  const effectivePlayerBuild = React.useMemo(
    () =>
      playerPetLoadout
        ? { ...playerWithEquip, stats: applyPetStatsToOwner(playerWithEquip.stats, playerPetLoadout) }
        : playerWithEquip,
    [playerWithEquip, playerPetLoadout]
  );
  const effectiveBossBuild = React.useMemo(
    () =>
      !isStoryMode && bossEquipLoadout
        ? applyEquipmentToBuild(bossBuild, bossEquipLoadout)
        : bossBuild,
    [isStoryMode, bossBuild, bossEquipLoadout]
  );
  const sessionRef = useRef<LiveCombatSession | null>(null);
  const logContainerRef = useRef<HTMLDivElement | null>(null);
  const stickLogToBottomRef = useRef(true);
  const [running, setRunning] = useState(false);
  const [timeSec, setTimeSec] = useState(0);
  const [playerSnap, setPlayerSnap] = useState<FighterSnapshot>(() => INITIAL_SNAP(effectivePlayerBuild));
  const [enemySnap, setEnemySnap] = useState<FighterSnapshot>(() => INITIAL_SNAP(effectiveBossBuild));
  const [logs, setLogs] = useState<CombatLogEntry[]>([]);
  const [debugLogs, setDebugLogs] = useState<string[]>([]);
  const [logTab, setLogTab] = useState<'combat' | 'debug'>('combat');
  const [copiedDebug, setCopiedDebug] = useState(false);
  const [sessionConfigSig, setSessionConfigSig] = useState<string | null>(null);
  const [callouts, setCallouts] = useState<TimedCallout[]>([]);
  const [litSkills, setLitSkills] = useState<Record<string, { expiresAt: number; seq: number }>>({});
  const litSeqRef = useRef(0);
  const [litEnemySkills, setLitEnemySkills] = useState<Record<string, { expiresAt: number; seq: number }>>({});
  const litEnemySeqRef = useRef(0);
  const [playerLastCast, setPlayerLastCast] = useState<SideCastReadout | null>(null);
  const [enemyLastCast, setEnemyLastCast] = useState<SideCastReadout | null>(null);
  const [result, setResult] = useState<BattleResult | null>(null);
  const [statsEditSide, setStatsEditSide] = useState<'player' | 'enemy'>('player');
  const [playerDodgeSeq, setPlayerDodgeSeq] = useState(0);
  const [enemyDodgeSeq, setEnemyDodgeSeq] = useState(0);
  const [playerRecoilSeq, setPlayerRecoilSeq] = useState(0);
  const [enemyRecoilSeq, setEnemyRecoilSeq] = useState(0);
  const [playerRecoiling, setPlayerRecoiling] = useState(false);
  const [enemyRecoiling, setEnemyRecoiling] = useState(false);
  const playerRecoilTimerRef = useRef<number | null>(null);
  const enemyRecoilTimerRef = useRef<number | null>(null);
  const [stageShakeSeq, setStageShakeSeq] = useState(0);
  const [mageBolt, setMageBolt] = useState<{ seq: number; expiresAt: number } | null>(null);
  const mageBoltSeqRef = useRef(0);
  const [selectedEnemySlot, setSelectedEnemySlot] = useState<number | null>(null);
  const [playerActionSeq, setPlayerActionSeq] = useState(0);
  const [playerAttackPhase, setPlayerAttackPhase] = useState<PlayerAttackPhase>('idle');
  const playerAttackPhaseRef = useRef<PlayerAttackPhase>('idle');
  const [shunpoSmoke, setShunpoSmoke] = useState<{ seq: number; expiresAt: number } | null>(null);
  const shunpoSmokeSeqRef = useRef(0);
  const playerActionTimersRef = useRef<number[]>([]);
  const [enemyActionSeq, setEnemyActionSeq] = useState(0);
  const [enemyAttackPhase, setEnemyAttackPhase] = useState<EnemyAttackPhase>('idle');
  const enemyAttackPhaseRef = useRef<EnemyAttackPhase>('idle');
  const [enemyActiveSkillId, setEnemyActiveSkillId] = useState<string | null>(null);
  const [enemyShunpoSmoke, setEnemyShunpoSmoke] = useState<{ seq: number; expiresAt: number } | null>(null);
  const enemyShunpoSmokeSeqRef = useRef(0);
  const enemyActionTimersRef = useRef<number[]>([]);
  const fireDelayTimersRef = useRef<number[]>([]);
  const turnBusyUntilRef = useRef(0);
  const lastNextActionRef = useRef<{ player: number; enemy: number }>({
    player: effectivePlayerBuild.stats.speedSec,
    enemy: effectiveBossBuild.stats.speedSec,
  });
  const [petLungeSeq, setPetLungeSeq] = useState(0);
  const [cloudStrikeSeq, setCloudStrikeSeq] = useState(0);
  const [cloudTargetSide, setCloudTargetSide] = useState<'player' | 'enemy'>('player');
  const [activeEffects, setActiveEffects] = useState<ActiveSkillEffect[]>([]);
  const effectSeqRef = useRef(0);
  const prevFrozenRef = useRef<{ player: boolean; enemy: boolean }>({ player: false, enemy: false });
  const [iceShatterSeq, setIceShatterSeq] = useState<{ player: number; enemy: number }>({
    player: 0,
    enemy: 0,
  });
  const [enemyStunDelayPending, setEnemyStunDelayPending] = useState(false);
  const enemySprite = React.useMemo(() => resolveEnemySprite(bossBuild), [bossBuild]);

  useEffect(() => {
    playerAttackPhaseRef.current = playerAttackPhase;
  }, [playerAttackPhase]);

  useEffect(() => {
    enemyAttackPhaseRef.current = enemyAttackPhase;
  }, [enemyAttackPhase]);

  useEffect(() => {
    setSelectedEnemySlot(null);
  }, [bossBuild.id]);

  const playerIsFrozen = playerSnap.statuses.includes('Đóng Băng');
  const enemyIsFrozen = enemySnap.statuses.includes('Đóng Băng');
  const playerIsStunned = playerSnap.statuses.includes('Choáng');
  const enemyIsStunned = enemySnap.statuses.includes('Choáng');
  useEffect(() => {
    if (!enemyIsStunned) setEnemyStunDelayPending(false);
  }, [enemyIsStunned]);
  useEffect(() => {
    const prev = prevFrozenRef.current;
    const playerBroke = prev.player && !playerIsFrozen;
    const enemyBroke = prev.enemy && !enemyIsFrozen;
    if (playerBroke || enemyBroke) {
      setIceShatterSeq((s) => ({
        player: s.player + (playerBroke ? 1 : 0),
        enemy: s.enemy + (enemyBroke ? 1 : 0),
      }));
    }
    prevFrozenRef.current = { player: playerIsFrozen, enemy: enemyIsFrozen };
  }, [playerIsFrozen, enemyIsFrozen]);

  const currentConfigSig = React.useMemo(
    () =>
      JSON.stringify({
        playerBuild,
        bossBuild,
        baseMode,
        overrides,
        rules,
        petId: playerPetLoadout?.species.id || null,
        petEnhance: playerPetLoadout?.pet.enhanceLevel || 0,
        petSlots: playerPetLoadout?.pet.slots || [],
        playerEquipLoadout: playerEquipLoadout || null,
        bossEquipLoadout: isStoryMode ? null : bossEquipLoadout,
      }),
    [playerBuild, bossBuild, baseMode, overrides, rules, playerPetLoadout, isStoryMode, playerEquipLoadout, bossEquipLoadout]
  );

  const resetArena = (autoStart = false) => {
    sessionRef.current = null;
    setRunning(autoStart);
    setTimeSec(0);
    setPlayerSnap(INITIAL_SNAP(effectivePlayerBuild));
    setEnemySnap(INITIAL_SNAP(effectiveBossBuild));
    setLogs([]);
    setDebugLogs([]);
    setSessionConfigSig(null);
    setCallouts([]);
    setLitSkills({});
    setLitEnemySkills({});
    setPlayerLastCast(null);
    setEnemyLastCast(null);
    setPlayerDodgeSeq(0);
    setEnemyDodgeSeq(0);
    setPlayerRecoilSeq(0);
    setEnemyRecoilSeq(0);
    setStageShakeSeq(0);
    setMageBolt(null);
    setPlayerActionSeq(0);
    setEnemyActionSeq(0);
    for (const id of playerActionTimersRef.current) window.clearTimeout(id);
    playerActionTimersRef.current = [];
    for (const id of enemyActionTimersRef.current) window.clearTimeout(id);
    enemyActionTimersRef.current = [];
    for (const id of fireDelayTimersRef.current) window.clearTimeout(id);
    fireDelayTimersRef.current = [];
    if (playerRecoilTimerRef.current !== null) {
      window.clearTimeout(playerRecoilTimerRef.current);
      playerRecoilTimerRef.current = null;
    }
    if (enemyRecoilTimerRef.current !== null) {
      window.clearTimeout(enemyRecoilTimerRef.current);
      enemyRecoilTimerRef.current = null;
    }
    setPlayerRecoiling(false);
    setEnemyRecoiling(false);
    setPlayerAttackPhase('idle');
    setEnemyAttackPhase('idle');
    setEnemyActiveSkillId(null);
    playerAttackPhaseRef.current = 'idle';
    enemyAttackPhaseRef.current = 'idle';
    setShunpoSmoke(null);
    setEnemyShunpoSmoke(null);
    setPetLungeSeq(0);
    setCloudStrikeSeq(0);
    setCloudTargetSide('player');
    setActiveEffects([]);
    turnBusyUntilRef.current = 0;
    lastNextActionRef.current = {
      player: effectivePlayerBuild.stats.speedSec,
      enemy: effectiveBossBuild.stats.speedSec,
    };
    setResult(null);
    stickLogToBottomRef.current = true;
  };

  const runInstantDebugCheck = () => {
    const ses = createLiveCombatSession(
      playerWithEquip,
      effectiveBossBuild,
      baseMode,
      overrides,
      rules,
      playerPetLoadout,
      true
    );
    const collectedLogs: CombatLogEntry[] = [];
    const collectedDebug: string[] = [];
    let lastFrame: ReturnType<typeof ses.step> | null = null;
    let guard = 0;
    while (!ses.isFinished() && guard < 5000) {
      const f = ses.step();
      lastFrame = f;
      if (f.newLogs.length > 0) collectedLogs.push(...f.newLogs);
      if (f.debugLogs && f.debugLogs.length > 0) collectedDebug.push(...f.debugLogs);
      guard += 1;
    }
    const finalRes = ses.getResult() || null;
    sessionRef.current = ses;
    setSessionConfigSig(currentConfigSig);
    setRunning(false);
    setTimeSec(finalRes?.durationSec || lastFrame?.timeSec || 0);
    if (lastFrame) {
      setPlayerSnap(lastFrame.player);
      setEnemySnap(lastFrame.enemy);
    }
    setCallouts([]);
    setLitSkills({});
    setLitEnemySkills({});
    setActiveEffects([]);
    setPlayerLastCast(null);
    setEnemyLastCast(null);
    setLogs(collectedLogs.slice(-220));
    setDebugLogs(collectedDebug.slice(0, 800));
    setResult(null);
    setLogTab('debug');
  };

  useEffect(() => {
    if (restartSignal > 0) {
      resetArena(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [restartSignal]);

  // Keep idle snaps synced and invalidate stale paused session when build/skills change
  useEffect(() => {
    if (!running && !result && sessionRef.current && sessionConfigSig && sessionConfigSig !== currentConfigSig) {
      sessionRef.current = null;
      setSessionConfigSig(null);
      setTimeSec(0);
      setPlayerSnap(INITIAL_SNAP(effectivePlayerBuild));
      setEnemySnap(INITIAL_SNAP(effectiveBossBuild));
    } else if (!running && timeSec === 0 && !result) {
      setPlayerSnap(INITIAL_SNAP(effectivePlayerBuild));
      setEnemySnap(INITIAL_SNAP(effectiveBossBuild));
    }
  }, [effectivePlayerBuild, effectiveBossBuild, running, timeSec, result, sessionConfigSig, currentConfigSig]);

  useEffect(() => {
    if (!running) return;
    if (!sessionRef.current) {
      sessionRef.current = createLiveCombatSession(
        playerWithEquip,
        effectiveBossBuild,
        baseMode,
        overrides,
        rules,
        playerPetLoadout,
        !isStoryMode
      );
      turnBusyUntilRef.current = 0;
      lastNextActionRef.current = {
        player: effectivePlayerBuild.stats.speedSec,
        enemy: effectiveBossBuild.stats.speedSec,
      };
      setSessionConfigSig(currentConfigSig);
    }

    const minSpeed = Math.max(0.5, Math.min(effectivePlayerBuild.stats.speedSec, effectiveBossBuild.stats.speedSec));
    const realTimeScale = Math.max(0.01, rules.baseTimeToAttackSec / minSpeed);
    const rawTickDelay = rules.tickMs * realTimeScale;
    const stepsPerInterval = rawTickDelay < 20 ? Math.max(1, Math.round(20 / rawTickDelay)) : 1;
    const tickDelay = Math.max(20, Math.round(rawTickDelay * stepsPerInterval));
    const tickSecThreshold = rules.tickMs / 1000 + 0.001;

    const id = window.setInterval(() => {
      const ses = sessionRef.current;
      if (!ses) return;

      // Hold next action trigger until the current attacker finishes its visual turn
      if (
        Math.min(lastNextActionRef.current.player, lastNextActionRef.current.enemy) <= tickSecThreshold &&
        Date.now() < turnBusyUntilRef.current
      ) {
        return;
      }

      let lastFrame: ReturnType<typeof ses.step> | null = null;
      const batchLogs: CombatLogEntry[] = [];
      const batchDebug: string[] = [];
      const batchCallouts: CombatCallout[] = [];
      let anyPlayerAttacked = false;
      let anyEnemyAttacked = false;
      let anyPetActed = false;
      let anyPetBlocked = false;
      let turnAttacker: 'player' | 'enemy' | null = null;

      for (let i = 0; i < stepsPerInterval; i++) {
        if (
          i > 0 &&
          Math.min(lastNextActionRef.current.player, lastNextActionRef.current.enemy) <= tickSecThreshold &&
          Date.now() < turnBusyUntilRef.current
        ) {
          break;
        }
        const frame = ses.step();
        lastFrame = frame;
        lastNextActionRef.current = {
          player: frame.player.nextActionIn,
          enemy: frame.enemy.nextActionIn,
        };
        if (frame.newLogs.length > 0) batchLogs.push(...frame.newLogs);
        if (frame.debugLogs && frame.debugLogs.length > 0) batchDebug.push(...frame.debugLogs);
        if (frame.callouts.length > 0) batchCallouts.push(...frame.callouts);
        if (frame.attackerSide === 'player' && frame.callouts.some((c) => c.side === 'player' && !c.skillId && c.role === 'main')) {
          anyPlayerAttacked = true;
        }
        if (frame.attackerSide === 'enemy' && frame.callouts.some((c) => c.side === 'enemy' && !c.skillId && c.role === 'main')) {
          anyEnemyAttacked = true;
        }
        if (frame.attackerSide) turnAttacker = frame.attackerSide;
        if (frame.petActed) anyPetActed = true;
        if (frame.petBlocked) anyPetBlocked = true;
        if (frame.finished || frame.attackerSide !== null) break;
      }

      if (!lastFrame) return;

      setTimeSec(lastFrame.timeSec);
      setPlayerSnap(lastFrame.player);
      setEnemySnap(lastFrame.enemy);

      if (batchLogs.length > 0) {
        setLogs((prev) => [...prev.slice(-180), ...batchLogs]);
      }
      if (batchDebug.length > 0) {
        setDebugLogs((prev) => {
          const merged = [...prev, ...batchDebug];
          return merged.length > 800 ? merged.slice(0, 800) : merged;
        });
      }
      const triggeredPlayerSkillIds = new Set<string>();
      const triggeredEnemySkillIds = new Set<string>();
      for (const l of batchLogs) {
        if (l.side === 'player') {
          if (l.skillId) triggeredPlayerSkillIds.add(l.skillId);
          if (l.tags.includes('TỊCH DƯƠNG ×2')) triggeredPlayerSkillIds.add('sunset');
        } else if (l.side === 'enemy') {
          if (l.skillId) triggeredEnemySkillIds.add(l.skillId);
          if (l.tags.includes('TỊCH DƯƠNG ×2')) triggeredEnemySkillIds.add('sunset');
        }
      }
      for (const c of batchCallouts) {
        if (c.side === 'player' && c.skillId) triggeredPlayerSkillIds.add(c.skillId);
        if (c.side === 'enemy' && c.skillId) triggeredEnemySkillIds.add(c.skillId);
      }
      if (triggeredPlayerSkillIds.size > 0) {
        const nowMs = Date.now();
        setLitSkills((prev) => {
          const next: Record<string, { expiresAt: number; seq: number }> = {};
          for (const [k, v] of Object.entries(prev)) {
            if (v.expiresAt > nowMs) next[k] = v;
          }
          for (const sid of triggeredPlayerSkillIds) {
            litSeqRef.current += 1;
            next[sid] = { expiresAt: nowMs + 850, seq: litSeqRef.current };
          }
          return next;
        });
      }
      if (triggeredEnemySkillIds.size > 0) {
        const nowMs = Date.now();
        setLitEnemySkills((prev) => {
          const next: Record<string, { expiresAt: number; seq: number }> = {};
          for (const [k, v] of Object.entries(prev)) {
            if (v.expiresAt > nowMs) next[k] = v;
          }
          for (const sid of triggeredEnemySkillIds) {
            litEnemySeqRef.current += 1;
            next[sid] = { expiresAt: nowMs + 850, seq: litEnemySeqRef.current };
          }
          return next;
        });
      }

      if (batchCallouts.length > 0) {
        const trimmed = trimWaveBatch(batchCallouts);
        const nowMs = Date.now();
        const timedIncoming: TimedCallout[] = trimmed.map((c) => ({
          ...c,
          expiresAt: nowMs + 1050,
        }));
        const hasMainPlayer = trimmed.some((c) => c.side === 'player' && c.role === 'main');
        const hasMainEnemy = trimmed.some((c) => c.side === 'enemy' && c.role === 'main');

        setCallouts((prev) => {
          const filtered = prev.filter((c) => {
            if (c.expiresAt <= nowMs) return false;
            if (hasMainPlayer && c.side === 'player') return false;
            if (hasMainEnemy && c.side === 'enemy') return false;
            return true;
          });
          return [...filtered.slice(-6), ...timedIncoming];
        });

        const updateSideCast = (
          side: 'player' | 'enemy',
          setter: React.Dispatch<React.SetStateAction<SideCastReadout | null>>
        ) => {
          const mainC = [...trimmed].reverse().find((c) => c.side === side && c.role === 'main');
          const addC = [...trimmed].reverse().find((c) => c.side === side && c.role === 'additional');
          if (!mainC && !addC) return;
          const addLabel = addC
            ? `${addC.slotNumber ? `Ô${addC.slotNumber} ` : ''}${addC.skillName}`
            : undefined;
          if (mainC) {
            setter({
              mainText: `${mainC.slotNumber ? `Ô${mainC.slotNumber} ` : ''}${mainC.skillName}`,
              isBasic: !mainC.skillId,
              addText: addLabel,
            });
          } else if (addLabel) {
            setter((prev) => (prev ? { ...prev, addText: addLabel } : { mainText: addLabel, isBasic: false }));
          }
        };
        updateSideCast('player', setPlayerLastCast);
        updateSideCast('enemy', setEnemyLastCast);

        if (batchCallouts.some((c) => c.side === 'player' && c.kind === 'dodge')) {
          setPlayerDodgeSeq((s) => s + 1);
        }
        if (batchCallouts.some((c) => c.side === 'enemy' && c.kind === 'dodge')) {
          setEnemyDodgeSeq((s) => s + 1);
        }
      }

      // Trigger per-skill FX from BOTH callouts and logs (reactive/buff skills like substitution,
      // mud_wall, windstorm_array, balsam, pre_healing, eight_inner_gates, izanagi only emit logs).
      if (batchCallouts.length > 0 || batchLogs.length > 0) {
        const nowMs = Date.now();
        const fxKeys = new Set<string>();
        const newFx: ActiveSkillEffect[] = [];
        const fxScale = 1;
        const pushFx = (side: 'player' | 'enemy', skillId: string) => {
          if (!hasSkillEffect(skillId)) return;
          const key = `${side}:${skillId}`;
          if (fxKeys.has(key)) return;
          fxKeys.add(key);
          effectSeqRef.current += 1;
          const durMs = (SKILL_EFFECT_META[skillId]?.durationMs ?? 840) * fxScale;
          newFx.push({
            id: effectSeqRef.current,
            skillId,
            casterSide: side,
            expiresAt: nowMs + durMs + 60,
          });
        };

        for (const c of batchCallouts) {
          if (!c.skillId) continue;
          // Detonating clay stays persistently via StickyClayMark while wrapped; only play blast on detonation
          if (c.skillId === 'detonating_clay' && c.role !== 'reactive' && c.kind !== 'crit') continue;
          // Persistent Hắc Vân lightning strikes animate via ThunderCloudMark, not the opening teleport seal
          if (c.skillId === 'flying_thunder_god' && c.role === 'additional') continue;
          pushFx(c.side, c.skillId);
        }
        for (const l of batchLogs) {
          if (l.side !== 'player' && l.side !== 'enemy') continue;
          if (l.skillId) {
            if (l.skillId === 'detonating_clay' && l.tags.includes('HẸN NỔ')) continue;
            if (l.skillId === 'flying_thunder_god' && l.tags.includes('HẮC VÂN')) {
              const hitSide = l.targetSide ?? (l.side === 'player' ? 'enemy' : 'player');
              setCloudTargetSide(hitSide);
              setCloudStrikeSeq((s) => s + 1);
              continue;
            }
            pushFx(l.side, l.skillId);
          }
          if (l.tags.includes('TỊCH DƯƠNG ×2')) {
            pushFx(l.side, 'sunset');
          }
        }
        if (newFx.length > 0) {
          const playerBalsamFx = newFx.filter((fx) => fx.skillId === 'balsam' && fx.casterSide === 'player');
          const playerShunpoFx = newFx.filter(
            (fx) => fx.casterSide === 'player' && resolvePlayerSkillAction(fx.skillId) === 'dash_slash',
          );
          const playerBasicSlashFx = newFx.filter(
            (fx) => fx.casterSide === 'player' && resolvePlayerSkillAction(fx.skillId) === 'basic_slash',
          );
          const playerMarkFx = newFx.filter(
            (fx) =>
              fx.casterSide === 'player' &&
              resolvePlayerSkillAction(fx.skillId) === 'mark' &&
              fx.skillId !== 'detonating_clay',
          );
          const playerStrengthFx = newFx.filter(
            (fx) => fx.casterSide === 'player' && resolvePlayerSkillAction(fx.skillId) === 'strength',
          );
          const enemyBalsamFx = newFx.filter((fx) => fx.skillId === 'balsam' && fx.casterSide === 'enemy');
          const enemyShunpoFx = newFx.filter(
            (fx) => fx.casterSide === 'enemy' && resolveEnemySkillAction(fx.skillId) === 'shunpo_slash',
          );
          const enemyMeleeFx = newFx.filter(
            (fx) => fx.casterSide === 'enemy' && resolveEnemySkillAction(fx.skillId) === 'melee_lunge',
          );
          const immediateFx = newFx.filter(
            (fx) =>
              fx.skillId !== 'aid_block' &&
              !(fx.skillId === 'balsam' && fx.casterSide === 'player') &&
              !(fx.casterSide === 'player' && resolvePlayerSkillAction(fx.skillId) === 'dash_slash') &&
              !(fx.casterSide === 'player' && resolvePlayerSkillAction(fx.skillId) === 'basic_slash') &&
              !(
                fx.casterSide === 'player' &&
                resolvePlayerSkillAction(fx.skillId) === 'mark' &&
                fx.skillId !== 'detonating_clay'
              ) &&
              !(fx.casterSide === 'player' && resolvePlayerSkillAction(fx.skillId) === 'strength') &&
              !(fx.skillId === 'balsam' && fx.casterSide === 'enemy') &&
              !(fx.casterSide === 'enemy' && resolveEnemySkillAction(fx.skillId) === 'shunpo_slash') &&
              !(fx.casterSide === 'enemy' && resolveEnemySkillAction(fx.skillId) === 'melee_lunge'),
          );
          if (immediateFx.length > 0) {
            setActiveEffects((prev) => [
              ...prev.filter((fx) => fx.expiresAt > nowMs).slice(-6),
              ...immediateFx,
            ]);
          }
          if (playerBalsamFx.length > 0) {
            const thrustWaitMs = Math.round(140 * fxScale);
            const t = window.setTimeout(() => {
              const launchAt = Date.now();
              const durMs = (SKILL_EFFECT_META.balsam?.durationMs ?? 800) * fxScale;
              setActiveEffects((prev) => [
                ...prev.filter((fx) => fx.expiresAt > launchAt).slice(-6),
                ...playerBalsamFx.map((fx) => ({ ...fx, expiresAt: launchAt + durMs + 60 })),
              ]);
            }, thrustWaitMs);
            fireDelayTimersRef.current.push(t);
          }
          if (playerShunpoFx.length > 0) {
            const strikeWaitMs = 260 + 200 + 120;
            const t = window.setTimeout(() => {
              const launchAt = Date.now();
              setActiveEffects((prev) => [
                ...prev.filter((fx) => fx.expiresAt > launchAt).slice(-6),
                ...playerShunpoFx.map((fx) => {
                  const durMs = (SKILL_EFFECT_META[fx.skillId]?.durationMs ?? 840) * fxScale;
                  return { ...fx, expiresAt: launchAt + durMs + 60 };
                }),
              ]);
            }, strikeWaitMs);
            fireDelayTimersRef.current.push(t);
          }
          if (playerBasicSlashFx.length > 0) {
            const slashWaitMs = 140 + 160;
            const t = window.setTimeout(() => {
              const launchAt = Date.now();
              setActiveEffects((prev) => [
                ...prev.filter((fx) => fx.expiresAt > launchAt).slice(-6),
                ...playerBasicSlashFx.map((fx) => {
                  const durMs = (SKILL_EFFECT_META[fx.skillId]?.durationMs ?? 780) * fxScale;
                  return { ...fx, expiresAt: launchAt + durMs + 60 };
                }),
              ]);
            }, slashWaitMs);
            fireDelayTimersRef.current.push(t);
          }
          if (playerMarkFx.length > 0) {
            const markWaitMs = 260 + 200 + Math.round(440 * 0.58);
            const t = window.setTimeout(() => {
              const launchAt = Date.now();
              setActiveEffects((prev) => [
                ...prev.filter((fx) => fx.expiresAt > launchAt).slice(-6),
                ...playerMarkFx.map((fx) => {
                  const durMs = (SKILL_EFFECT_META[fx.skillId]?.durationMs ?? 1100) * fxScale;
                  return { ...fx, expiresAt: launchAt + durMs + 60 };
                }),
              ]);
            }, markWaitMs);
            fireDelayTimersRef.current.push(t);
          }
          if (playerStrengthFx.length > 0) {
            const slamWaitMs = 120;
            const t = window.setTimeout(() => {
              const launchAt = Date.now();
              setActiveEffects((prev) => [
                ...prev.filter((fx) => fx.expiresAt > launchAt).slice(-6),
                ...playerStrengthFx.map((fx) => {
                  const durMs = (SKILL_EFFECT_META[fx.skillId]?.durationMs ?? 920) * fxScale;
                  return { ...fx, expiresAt: launchAt + durMs + 60 };
                }),
              ]);
            }, slamWaitMs);
            fireDelayTimersRef.current.push(t);
          }
          if (enemyBalsamFx.length > 0) {
            const castWaitMs = 140;
            const t = window.setTimeout(() => {
              const launchAt = Date.now();
              const durMs = (SKILL_EFFECT_META.balsam?.durationMs ?? 800) * fxScale;
              setActiveEffects((prev) => [
                ...prev.filter((fx) => fx.expiresAt > launchAt).slice(-6),
                ...enemyBalsamFx.map((fx) => ({ ...fx, expiresAt: launchAt + durMs + 60 })),
              ]);
            }, castWaitMs);
            fireDelayTimersRef.current.push(t);
          }
          if (enemyShunpoFx.length > 0) {
            const strikeWaitMs = enemySprite.id === 'chibi_rival' ? 220 + 180 : 120 + 150;
            const t = window.setTimeout(() => {
              const launchAt = Date.now();
              setActiveEffects((prev) => [
                ...prev.filter((fx) => fx.expiresAt > launchAt).slice(-6),
                ...enemyShunpoFx.map((fx) => {
                  const durMs = (SKILL_EFFECT_META[fx.skillId]?.durationMs ?? 840) * fxScale;
                  return { ...fx, expiresAt: launchAt + durMs + 60 };
                }),
              ]);
            }, strikeWaitMs);
            fireDelayTimersRef.current.push(t);
          }
          if (enemyMeleeFx.length > 0) {
            const strikeWaitMs = getEnemyMeleeTiming(enemySprite.id).windupMs;
            const t = window.setTimeout(() => {
              const launchAt = Date.now();
              setActiveEffects((prev) => [
                ...prev.filter((fx) => fx.expiresAt > launchAt).slice(-6),
                ...enemyMeleeFx.map((fx) => {
                  const durMs = (SKILL_EFFECT_META[fx.skillId]?.durationMs ?? 780) * fxScale;
                  return { ...fx, expiresAt: launchAt + durMs + 60 };
                }),
              ]);
            }, strikeWaitMs);
            fireDelayTimersRef.current.push(t);
          }
        }
      }

      // Resolve player combat pose action for this tick (priority: fireball > dash_slash > dash_palm > palm_push > normal slash)
      const triggeredActions = new Set<PlayerSkillAction>();
      const pushAction = (skillId?: string | null) => {
        const act = resolvePlayerSkillAction(skillId);
        if (act) triggeredActions.add(act);
      };
      for (const c of batchCallouts) {
        if (c.side === 'player') {
          if (c.skillId === 'flying_thunder_god' && c.role === 'additional') continue;
          if (c.skillId === 'detonating_clay' && c.role === 'reactive') continue;
          pushAction(c.skillId);
        }
      }
      for (const l of batchLogs) {
        if (l.side === 'player') {
          if (l.skillId === 'flying_thunder_god' && l.tags.includes('HẮC VÂN')) continue;
          if (l.skillId === 'detonating_clay' && l.tags.includes('NỔ')) continue;
          pushAction(l.skillId);
        }
      }

      const triggeredEnemyActions = new Set<EnemySkillAction>();
      let primaryEnemySkillId: string | null = null;
      const pushEnemyAction = (skillId?: string | null) => {
        const act = resolveEnemySkillAction(skillId);
        if (act) {
          triggeredEnemyActions.add(act);
          if (!primaryEnemySkillId && skillId) primaryEnemySkillId = skillId;
        }
      };
      for (const c of batchCallouts) {
        if (c.side === 'enemy') pushEnemyAction(c.skillId);
      }
      for (const l of batchLogs) {
        if (l.side === 'enemy') pushEnemyAction(l.skillId);
      }

      const isHacTuEnemy = enemySprite.id === 'chibi_rival';
      const enemyShunpoTiming = isHacTuEnemy
        ? { coilMs: 220, dashMs: 180, strikeMs: 420, returnMs: 220 }
        : { coilMs: 120, dashMs: 150, strikeMs: 360, returnMs: 200 };
      const enemyCastMs = isHacTuEnemy ? 640 : 520;

      const enemyRangedBasic =
        anyEnemyAttacked &&
        !triggeredEnemyActions.has('shunpo_slash') &&
        !triggeredEnemyActions.has('melee_lunge') &&
        isRangedBasicEnemy(enemySprite.id);
      const enemyMeleeTiming = getEnemyMeleeTiming(enemySprite.id);

      // Sync target hit-recoil kick & stage micro-shake with strike impact (only bump recoil when idle so attacks never remount!)
      const playerWasHit = batchCallouts.some(
        (c) => calloutDisplaySide(c) === 'player' && (c.kind === 'damage' || c.kind === 'crit' || c.kind === 'block'),
      );
      const enemyWasHit = batchCallouts.some(
        (c) => calloutDisplaySide(c) === 'enemy' && (c.kind === 'damage' || c.kind === 'crit' || c.kind === 'block'),
      );
      const playerCritHit = batchCallouts.some(
        (c) => calloutDisplaySide(c) === 'player' && c.kind === 'crit',
      );
      const enemyCritHit = batchCallouts.some(
        (c) => calloutDisplaySide(c) === 'enemy' && c.kind === 'crit',
      );
      const enemyHeavyImpact =
        playerWasHit &&
        enemySprite.isLarge &&
        (triggeredEnemyActions.has('melee_lunge') || anyEnemyAttacked);

      if (playerWasHit || anyPetBlocked) {
        const recoilDelay = triggeredEnemyActions.has('shunpo_slash')
          ? enemyShunpoTiming.coilMs + enemyShunpoTiming.dashMs
          : enemyRangedBasic
            ? 320
            : triggeredEnemyActions.has('melee_lunge') || anyEnemyAttacked
              ? enemyMeleeTiming.windupMs
              : 40;
        if (anyPetBlocked) {
          const barrierDelay = Math.max(0, recoilDelay - 60);
          const tBlock = window.setTimeout(() => {
            const launchAt = Date.now();
            const durMs = (SKILL_EFFECT_META.aid_block?.durationMs ?? 760) * 1;
            effectSeqRef.current += 1;
            const blockFx: ActiveSkillEffect = {
              id: effectSeqRef.current,
              skillId: 'aid_block',
              casterSide: 'player',
              expiresAt: launchAt + durMs + 60,
            };
            setActiveEffects((prev) => [
              ...prev.filter((fx) => fx.expiresAt > launchAt).slice(-6),
              blockFx,
            ]);
          }, barrierDelay);
          fireDelayTimersRef.current.push(tBlock);
        }
        if (playerWasHit) {
          const tHit = window.setTimeout(() => {
            if (playerAttackPhaseRef.current === 'idle') {
              setPlayerRecoilSeq((s) => s + 1);
              setPlayerRecoiling(true);
              if (playerRecoilTimerRef.current !== null) window.clearTimeout(playerRecoilTimerRef.current);
              playerRecoilTimerRef.current = window.setTimeout(() => {
                setPlayerRecoiling(false);
                playerRecoilTimerRef.current = null;
              }, 210);
            }
            if (playerCritHit || enemyHeavyImpact) {
              setStageShakeSeq((s) => s + 1);
            }
          }, recoilDelay);
          fireDelayTimersRef.current.push(tHit);
        }
      }
      if (enemyWasHit) {
        const recoilDelay = triggeredActions.has('mark')
          ? 260 + 200 + Math.round(440 * 0.58)
          : triggeredActions.has('strength')
            ? 120 + Math.round((SKILL_EFFECT_META.great_strength?.durationMs ?? 920) * 0.42)
            : triggeredActions.has('dash_slash')
              ? 260 + 200 + 200
              : triggeredActions.has('basic_slash') || triggeredActions.has('dash_palm') || anyPlayerAttacked
                ? 280
                : 40;
        const tHit = window.setTimeout(() => {
          if (enemyAttackPhaseRef.current === 'idle') {
            setEnemyRecoilSeq((s) => s + 1);
            setEnemyRecoiling(true);
            if (enemyRecoilTimerRef.current !== null) window.clearTimeout(enemyRecoilTimerRef.current);
            enemyRecoilTimerRef.current = window.setTimeout(() => {
              setEnemyRecoiling(false);
              enemyRecoilTimerRef.current = null;
            }, 210);
          }
          if (enemyCritHit || triggeredActions.has('strength')) {
            setStageShakeSeq((s) => s + 1);
          }
        }, recoilDelay);
        fireDelayTimersRef.current.push(tHit);
      }

      const playDashSlash = () => {
        for (const tid of playerActionTimersRef.current) window.clearTimeout(tid);
        playerActionTimersRef.current = [];
        const vanishMs = 260;
        const appearMs = 200;
        const slashMs = 420;
        const returnMs = 200;
        const smokeDurMs = 620;
        setPlayerActionSeq((s) => s + 1);
        setPlayerAttackPhase('leap');
        const tSmoke = window.setTimeout(() => {
          shunpoSmokeSeqRef.current += 1;
          setShunpoSmoke({
            seq: shunpoSmokeSeqRef.current,
            expiresAt: Date.now() + smokeDurMs + 40,
          });
        }, 120);
        const tAppear = window.setTimeout(() => setPlayerAttackPhase('grip'), vanishMs);
        const tSlash = window.setTimeout(() => setPlayerAttackPhase('slash'), vanishMs + appearMs);
        const tReturn = window.setTimeout(() => setPlayerAttackPhase('return'), vanishMs + appearMs + slashMs);
        const tIdle = window.setTimeout(() => setPlayerAttackPhase('idle'), vanishMs + appearMs + slashMs + returnMs);
        playerActionTimersRef.current.push(tSmoke, tAppear, tSlash, tReturn, tIdle);
      };

      const playBasicSlash = () => {
        for (const tid of playerActionTimersRef.current) window.clearTimeout(tid);
        playerActionTimersRef.current = [];
        const leapMs = 140;
        const slashMs = 460;
        const returnMs = 200;
        setPlayerActionSeq((s) => s + 1);
        setPlayerAttackPhase('basic_leap');
        const tSlash = window.setTimeout(() => setPlayerAttackPhase('basic_slash'), leapMs);
        const tReturn = window.setTimeout(() => setPlayerAttackPhase('basic_return'), leapMs + slashMs);
        const tIdle = window.setTimeout(() => setPlayerAttackPhase('idle'), leapMs + slashMs + returnMs);
        playerActionTimersRef.current.push(tSlash, tReturn, tIdle);
      };

      const playDashPalm = () => {
        for (const tid of playerActionTimersRef.current) window.clearTimeout(tid);
        playerActionTimersRef.current = [];
        const leapMs = 140;
        const pushMs = 480;
        const returnMs = 200;
        setPlayerActionSeq((s) => s + 1);
        setPlayerAttackPhase('palm_leap');
        const tPush = window.setTimeout(() => setPlayerAttackPhase('palm_dash_push'), leapMs);
        const tReturn = window.setTimeout(() => setPlayerAttackPhase('palm_return'), leapMs + pushMs);
        const tIdle = window.setTimeout(() => setPlayerAttackPhase('idle'), leapMs + pushMs + returnMs);
        playerActionTimersRef.current.push(tPush, tReturn, tIdle);
      };

      const playPalmPush = () => {
        for (const tid of playerActionTimersRef.current) window.clearTimeout(tid);
        playerActionTimersRef.current = [];
        const palmMs = 540;
        setPlayerActionSeq((s) => s + 1);
        setPlayerAttackPhase('palm_push');
        const tIdle = window.setTimeout(() => setPlayerAttackPhase('idle'), palmMs);
        playerActionTimersRef.current.push(tIdle);
      };

      const playSealCast = () => {
        for (const tid of playerActionTimersRef.current) window.clearTimeout(tid);
        playerActionTimersRef.current = [];
        const holdMs = 860;
        setPlayerActionSeq((s) => s + 1);
        setPlayerAttackPhase('seal_cast');
        const tIdle = window.setTimeout(() => setPlayerAttackPhase('idle'), holdMs);
        playerActionTimersRef.current.push(tIdle);
      };

      const playMark = () => {
        for (const tid of playerActionTimersRef.current) window.clearTimeout(tid);
        playerActionTimersRef.current = [];
        const vanishMs = 260;
        const appearMs = 200;
        const palmMs = 440;
        const returnMs = 200;
        const smokeDurMs = 620;
        setPlayerActionSeq((s) => s + 1);
        setPlayerAttackPhase('mark_vanish');
        const tSmoke = window.setTimeout(() => {
          shunpoSmokeSeqRef.current += 1;
          setShunpoSmoke({
            seq: shunpoSmokeSeqRef.current,
            expiresAt: Date.now() + smokeDurMs + 40,
          });
        }, 120);
        const tAppear = window.setTimeout(() => setPlayerAttackPhase('mark_appear'), vanishMs);
        const tPalm = window.setTimeout(() => setPlayerAttackPhase('mark_palm'), vanishMs + appearMs);
        const tReturn = window.setTimeout(() => setPlayerAttackPhase('mark_return'), vanishMs + appearMs + palmMs);
        const tIdle = window.setTimeout(() => setPlayerAttackPhase('idle'), vanishMs + appearMs + palmMs + returnMs);
        playerActionTimersRef.current.push(tSmoke, tAppear, tPalm, tReturn, tIdle);
      };

      const playStrength = () => {
        for (const tid of playerActionTimersRef.current) window.clearTimeout(tid);
        playerActionTimersRef.current = [];
        const palmMs = 620;
        const impactMs = 120 + Math.round((SKILL_EFFECT_META.great_strength?.durationMs ?? 920) * 0.42);
        setPlayerActionSeq((s) => s + 1);
        setPlayerAttackPhase('strength_slam');
        setEnemyStunDelayPending(true);
        const tImpact = window.setTimeout(() => {
          setEnemyStunDelayPending(false);
        }, impactMs);
        const tIdle = window.setTimeout(() => setPlayerAttackPhase('idle'), palmMs);
        playerActionTimersRef.current.push(tImpact, tIdle);
      };

      const playEnemyShunpo = () => {
        for (const tid of enemyActionTimersRef.current) window.clearTimeout(tid);
        enemyActionTimersRef.current = [];
        const { coilMs, dashMs, strikeMs, returnMs } = enemyShunpoTiming;
        const smokeDurMs = 620;
        setEnemyActiveSkillId(primaryEnemySkillId);
        setEnemyActionSeq((s) => s + 1);
        setEnemyAttackPhase('shunpo_coil');
        const tDash = window.setTimeout(() => {
          setEnemyAttackPhase('shunpo_dash');
          enemyShunpoSmokeSeqRef.current += 1;
          setEnemyShunpoSmoke({
            seq: enemyShunpoSmokeSeqRef.current,
            expiresAt: Date.now() + smokeDurMs + 40,
          });
        }, coilMs);
        const tStrike = window.setTimeout(() => setEnemyAttackPhase('shunpo_strike'), coilMs + dashMs);
        const tReturn = window.setTimeout(() => setEnemyAttackPhase('shunpo_return'), coilMs + dashMs + strikeMs);
        const tIdle = window.setTimeout(() => {
          setEnemyAttackPhase('idle');
          setEnemyActiveSkillId(null);
        }, coilMs + dashMs + strikeMs + returnMs);
        enemyActionTimersRef.current.push(tDash, tStrike, tReturn, tIdle);
      };

      const playEnemyMelee = () => {
        for (const tid of enemyActionTimersRef.current) window.clearTimeout(tid);
        enemyActionTimersRef.current = [];
        const { windupMs, strikeMs, returnMs } = enemyMeleeTiming;
        setEnemyActiveSkillId(primaryEnemySkillId);
        setEnemyActionSeq((s) => s + 1);
        setEnemyAttackPhase('melee_windup');
        const tStrike = window.setTimeout(() => setEnemyAttackPhase('melee_strike'), windupMs);
        const tReturn = window.setTimeout(() => setEnemyAttackPhase('melee_return'), windupMs + strikeMs);
        const tIdle = window.setTimeout(() => {
          setEnemyAttackPhase('idle');
          setEnemyActiveSkillId(null);
        }, windupMs + strikeMs + returnMs);
        enemyActionTimersRef.current.push(tStrike, tReturn, tIdle);
      };

      const playEnemyCast = (fireBasicBolt = false) => {
        for (const tid of enemyActionTimersRef.current) window.clearTimeout(tid);
        enemyActionTimersRef.current = [];
        setEnemyActiveSkillId(primaryEnemySkillId);
        setEnemyActionSeq((s) => s + 1);
        setEnemyAttackPhase('cast_stance');
        if (fireBasicBolt) {
          const tBolt = window.setTimeout(() => {
            mageBoltSeqRef.current += 1;
            setMageBolt({ seq: mageBoltSeqRef.current, expiresAt: Date.now() + 470 });
          }, 90);
          enemyActionTimersRef.current.push(tBolt);
        }
        const tIdle = window.setTimeout(() => {
          setEnemyAttackPhase('idle');
          setEnemyActiveSkillId(null);
        }, enemyCastMs);
        enemyActionTimersRef.current.push(tIdle);
      };

      if (triggeredActions.has('mark')) {
        playMark();
      } else if (triggeredActions.has('seal_cast')) {
        playSealCast();
      } else if (triggeredActions.has('dash_slash')) {
        playDashSlash();
      } else if (triggeredActions.has('basic_slash')) {
        playBasicSlash();
      } else if (triggeredActions.has('strength')) {
        playStrength();
      } else if (triggeredActions.has('dash_palm')) {
        playDashPalm();
      } else if (triggeredActions.has('palm_push')) {
        playPalmPush();
      } else if (anyPlayerAttacked) {
        playBasicSlash();
      }

      if (triggeredEnemyActions.has('shunpo_slash')) {
        playEnemyShunpo();
      } else if (triggeredEnemyActions.has('melee_lunge')) {
        playEnemyMelee();
      } else if (enemyRangedBasic) {
        playEnemyCast(true);
      } else if (anyEnemyAttacked) {
        playEnemyMelee();
      } else if (triggeredEnemyActions.has('ranged_cast')) {
        playEnemyCast(false);
      }

      if (turnAttacker !== null || triggeredActions.has('mark')) {
        const maxFxDurMs = batchLogs.reduce((mx, l) => {
          const d = l.skillId ? (SKILL_EFFECT_META[l.skillId]?.durationMs ?? 0) : 0;
          return Math.max(mx, d);
        }, 0);
        let turnDurMs = 520;
        if (turnAttacker === 'player' || (turnAttacker === null && triggeredActions.has('mark'))) {
          if (triggeredActions.has('mark')) {
            turnDurMs = 1100;
          } else if (triggeredActions.has('seal_cast')) {
            turnDurMs = Math.max(880, maxFxDurMs);
          } else if (triggeredActions.has('dash_slash')) {
            turnDurMs = Math.max(1080, maxFxDurMs > 0 ? 460 + maxFxDurMs * 0.7 : 1080);
          } else if (triggeredActions.has('strength')) {
            turnDurMs = Math.max(1040, maxFxDurMs);
          } else if (triggeredActions.has('basic_slash') || anyPlayerAttacked) {
            turnDurMs = Math.max(800, maxFxDurMs > 0 ? 220 + maxFxDurMs * 0.75 : 800);
          } else if (triggeredActions.has('dash_palm')) {
            turnDurMs = Math.max(820, maxFxDurMs);
          } else if (triggeredActions.has('palm_push')) {
            turnDurMs = Math.max(600, maxFxDurMs > 0 ? 140 + maxFxDurMs * 0.75 : 600);
          } else {
            turnDurMs = Math.max(520, maxFxDurMs);
          }
        } else {
          if (triggeredEnemyActions.has('shunpo_slash')) {
            const shunpoTotal =
              enemyShunpoTiming.coilMs +
              enemyShunpoTiming.dashMs +
              enemyShunpoTiming.strikeMs +
              enemyShunpoTiming.returnMs;
            const strikeStart = enemyShunpoTiming.coilMs + enemyShunpoTiming.dashMs;
            turnDurMs = Math.max(shunpoTotal, maxFxDurMs > 0 ? strikeStart + maxFxDurMs * 0.85 : shunpoTotal);
          } else if (triggeredEnemyActions.has('melee_lunge') || (anyEnemyAttacked && !enemyRangedBasic)) {
            const meleeTotal = enemyMeleeTiming.windupMs + enemyMeleeTiming.strikeMs + enemyMeleeTiming.returnMs;
            turnDurMs = Math.max(meleeTotal, maxFxDurMs > 0 ? enemyMeleeTiming.windupMs + maxFxDurMs * 0.85 : meleeTotal);
          } else if (enemyRangedBasic) {
            turnDurMs = Math.max(640, maxFxDurMs);
          } else if (triggeredEnemyActions.has('ranged_cast')) {
            turnDurMs = Math.max(enemyCastMs + 60, maxFxDurMs);
          } else {
            turnDurMs = Math.max(520, maxFxDurMs);
          }
        }
        turnBusyUntilRef.current = Date.now() + Math.min(1150, Math.round(turnDurMs));
      }

      if (anyPetActed) {
        setPetLungeSeq((s) => s + 1);
      }

      if (lastFrame.finished && lastFrame.result) {
        setRunning(false);
        setResult(lastFrame.result);
        onBattleComplete?.(lastFrame.result);
        window.clearInterval(id);
      }
    }, tickDelay);

    return () => window.clearInterval(id);
  }, [running, playerWithEquip, effectivePlayerBuild.stats.speedSec, effectiveBossBuild, baseMode, overrides, rules, onBattleComplete, isStoryMode, playerPetLoadout, enemySprite.id, enemySprite.isLarge]);

  useEffect(() => {
    return () => {
      for (const id of playerActionTimersRef.current) window.clearTimeout(id);
      playerActionTimersRef.current = [];
      for (const id of enemyActionTimersRef.current) window.clearTimeout(id);
      enemyActionTimersRef.current = [];
      for (const id of fireDelayTimersRef.current) window.clearTimeout(id);
      fireDelayTimersRef.current = [];
    };
  }, []);

  // Prune expired floating callouts cleanly by timestamp
  useEffect(() => {
    if (callouts.length === 0) return;
    const minExp = Math.min(...callouts.map((c) => c.expiresAt));
    const waitMs = Math.max(40, minExp - Date.now());
    const t = window.setTimeout(() => {
      const nowMs = Date.now();
      setCallouts((prev) => prev.filter((c) => c.expiresAt > nowMs));
    }, waitMs);
    return () => window.clearTimeout(t);
  }, [callouts]);

  // Prune expired illuminated skill slots
  useEffect(() => {
    const entries = Object.entries(litSkills);
    if (entries.length === 0) return;
    const minExp = Math.min(...entries.map(([, v]) => v.expiresAt));
    const waitMs = Math.max(40, minExp - Date.now());
    const t = window.setTimeout(() => {
      const nowMs = Date.now();
      setLitSkills((prev) => {
        const next: Record<string, { expiresAt: number; seq: number }> = {};
        for (const [k, v] of Object.entries(prev)) {
          if (v.expiresAt > nowMs) next[k] = v;
        }
        return next;
      });
    }, waitMs);
    return () => window.clearTimeout(t);
  }, [litSkills]);

  // Prune expired illuminated enemy skill slots
  useEffect(() => {
    const entries = Object.entries(litEnemySkills);
    if (entries.length === 0) return;
    const minExp = Math.min(...entries.map(([, v]) => v.expiresAt));
    const waitMs = Math.max(40, minExp - Date.now());
    const t = window.setTimeout(() => {
      const nowMs = Date.now();
      setLitEnemySkills((prev) => {
        const next: Record<string, { expiresAt: number; seq: number }> = {};
        for (const [k, v] of Object.entries(prev)) {
          if (v.expiresAt > nowMs) next[k] = v;
        }
        return next;
      });
    }, waitMs);
    return () => window.clearTimeout(t);
  }, [litEnemySkills]);

  // Prune expired skill visual effects cleanly by timestamp
  useEffect(() => {
    if (activeEffects.length === 0) return;
    const minExp = Math.min(...activeEffects.map((fx) => fx.expiresAt));
    const waitMs = Math.max(40, minExp - Date.now());
    const t = window.setTimeout(() => {
      const nowMs = Date.now();
      setActiveEffects((prev) => prev.filter((fx) => fx.expiresAt > nowMs));
    }, waitMs);
    return () => window.clearTimeout(t);
  }, [activeEffects]);

  // Prune expired Thuấn Di leave-behind smoke cleanly
  useEffect(() => {
    if (!shunpoSmoke) return;
    const waitMs = Math.max(40, shunpoSmoke.expiresAt - Date.now());
    const t = window.setTimeout(() => setShunpoSmoke(null), waitMs);
    return () => window.clearTimeout(t);
  }, [shunpoSmoke]);

  // Prune expired enemy Thuấn Di leave-behind smoke cleanly
  useEffect(() => {
    if (!enemyShunpoSmoke) return;
    const waitMs = Math.max(40, enemyShunpoSmoke.expiresAt - Date.now());
    const t = window.setTimeout(() => setEnemyShunpoSmoke(null), waitMs);
    return () => window.clearTimeout(t);
  }, [enemyShunpoSmoke]);

  // Prune expired elder_mage basic bolt projectile cleanly
  useEffect(() => {
    if (!mageBolt) return;
    const waitMs = Math.max(40, mageBolt.expiresAt - Date.now());
    const t = window.setTimeout(() => setMageBolt(null), waitMs);
    return () => window.clearTimeout(t);
  }, [mageBolt]);

  // Auto-scroll strictly inside the log box (never scrolls the outer page!)
  useEffect(() => {
    const el = logContainerRef.current;
    if (!el || !stickLogToBottomRef.current) return;
    el.scrollTop = el.scrollHeight;
  }, [logs.length]);

  const isLocked = running || (timeSec > 0 && !result);
  const editedStats = statsEditSide === 'player' ? playerBuild.stats : bossBuild.stats;
  const updateEdited = statsEditSide === 'player' ? onUpdatePlayerStats : onUpdateBossStats;

  const pHpPct = Math.max(0, Math.min(100, (playerSnap.hp / Math.max(1, playerSnap.maxHp)) * 100));
  const pMpPct = Math.max(0, Math.min(100, (playerSnap.chakra / Math.max(1, playerSnap.maxChakra)) * 100));
  const pActPct = Math.max(
    0,
    Math.min(100, (1 - playerSnap.nextActionIn / Math.max(0.1, playerSnap.actionInterval)) * 100)
  );

  const eHpPct = Math.max(0, Math.min(100, (enemySnap.hp / Math.max(1, enemySnap.maxHp)) * 100));
  const eMpPct = Math.max(0, Math.min(100, (enemySnap.chakra / Math.max(1, enemySnap.maxChakra)) * 100));
  const eActPct = Math.max(
    0,
    Math.min(100, (1 - enemySnap.nextActionIn / Math.max(0.1, enemySnap.actionInterval)) * 100)
  );

  const playerRealm = getCultivationRealm(playerBuild.stats, false);
  const bossRealm = getCultivationRealm(bossBuild.stats, !isStoryMode);

  return (
    <div className="flex flex-col gap-4">
      {/* Full-Width Top-Bar: Preset Dropdowns (Player + Boss) & Mode Toggle - Hidden in Story Mode */}
      {!isStoryMode && (
        <div className="w-full flex flex-wrap items-center justify-between gap-3 border-b border-[#CFC3AA] pb-3">
          <div className="flex flex-wrap items-center gap-2.5 min-w-0">
            {/* Player Preset Dropdown */}
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-semibold text-[#2D6340] shrink-0">Ta:</span>
              <div className="relative">
                <select
                  aria-label="Chọn mẫu build phe ta"
                  disabled={isLocked}
                  value={BUILD_PRESETS.some((p) => p.id === playerBuild.id) ? playerBuild.id : BUILD_PRESETS[0].id}
                  onChange={(e) => {
                    const found = BUILD_PRESETS.find((p) => p.id === e.target.value);
                    if (found) {
                      onSelectPreset(found);
                      resetArena(false);
                    }
                  }}
                  className="text-xs bg-[#FAF6EC] border border-[#CFC3AA] text-[#241F18] py-1.5 pl-2.5 pr-7 rounded-[3px] font-medium cursor-pointer focus:outline-none focus:border-gold appearance-none disabled:opacity-45 disabled:cursor-not-allowed max-w-[260px]"
                >
                  {BUILD_PRESET_GROUPS.map((group) => (
                    <optgroup key={group.archetype} label={`${group.archetype} (${group.presets.length})`}>
                      {group.presets.map((preset) => (
                        <option key={preset.id} value={preset.id}>
                          {preset.name}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-[#5B5244] absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* Boss Preset Dropdown */}
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-semibold text-[#A83232] shrink-0">Boss:</span>
              <div className="relative">
                <select
                  aria-label="Chọn mẫu Boss"
                  disabled={isLocked}
                  value={bossBuild.id}
                  onChange={(e) => {
                    const found =
                      BOSS_PRESETS.find((p) => p.id === e.target.value) ||
                      CORE_ENEMY_BUILD_PRESETS.find((p) => p.id === e.target.value);
                    if (found) {
                      onSelectBossPreset(found);
                      resetArena(false);
                    }
                  }}
                  className="text-xs bg-[#FAF6EC] border border-[#CFC3AA] text-[#241F18] py-1.5 pl-2.5 pr-7 rounded-[3px] font-medium cursor-pointer focus:outline-none focus:border-[#A83232] appearance-none disabled:opacity-45 disabled:cursor-not-allowed max-w-[260px]"
                >
                  <optgroup label={`Boss mẫu cũ (${BOSS_PRESETS.length})`}>
                    {BOSS_PRESETS.map((preset) => (
                      <option key={preset.id} value={preset.id}>
                        {preset.name} · {preset.roleLabel}
                      </option>
                    ))}
                  </optgroup>
                  {CORE_ENEMY_GROUPS.map((grp) => (
                    <optgroup key={`tier-${grp.tier}`} label={`T${grp.tier} · ${grp.realm}`}>
                      {grp.enemies.map((en) => (
                        <option key={en.id} value={en.id}>
                          {en.name} · {en.roleLabel}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-[#5B5244] absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
          </div>

          {/* Mode Toggle: Gốc Wiki / Cân bằng v2 */}
          <div className="flex items-center gap-1 border border-[#CFC3AA] bg-[#EFE9DA] p-0.5 rounded-[3px] shrink-0">
            <button
              type="button"
              disabled={isLocked}
              onClick={() => onChangeBaseMode('raw')}
              className={`px-3 py-1.5 text-xs font-medium rounded-[2px] cursor-pointer whitespace-nowrap transition-colors disabled:opacity-40 ${
                baseMode === 'raw'
                  ? 'bg-[#A83232] text-[#FAF6EC] font-semibold shadow-xs'
                  : 'text-[#5B5244] hover:text-[#241F18]'
              }`}
            >
              Gốc Wiki
            </button>
            <button
              type="button"
              disabled={isLocked}
              onClick={() => onChangeBaseMode('balanced')}
              className={`px-3 py-1.5 text-xs font-medium rounded-[2px] cursor-pointer whitespace-nowrap transition-colors disabled:opacity-40 ${
                baseMode === 'balanced'
                  ? 'bg-[#2D6340] text-[#FAF6EC] font-semibold shadow-xs'
                  : 'text-[#5B5244] hover:text-[#241F18]'
              }`}
            >
              Cân bằng v2
            </button>
          </div>
        </div>
      )}

      {/* Main Content: Left = Combat Stage + Skill Bar + Log, Right = Stats Editor (full width in Story Mode) */}
      <div className={isStoryMode ? 'flex flex-col gap-3' : 'grid grid-cols-1 lg:grid-cols-12 gap-4 items-start'}>
        <div className={isStoryMode ? 'flex flex-col gap-3' : 'lg:col-span-7 xl:col-span-8 min-w-0 flex flex-col gap-3'}>
      {/* MOUNTED INK-SCROLL LIVE COMBAT STAGE (warm sunset parchment theme, landscape full-bleed on mobile) */}
      <div
        className={`relative border-[#B3A180] overflow-hidden bg-paper-canvas shadow-[0_6px_22px_rgba(36,38,34,0.12)] ${
          !isStoryMode
            ? '-mx-3 sm:mx-0 w-[calc(100%+1.5rem)] sm:w-full rounded-none sm:rounded-[4px] border-y-2 border-x-0 sm:border-2'
            : 'w-full rounded-[4px] border-2'
        }`}
      >
        <div
          key={`stage-shk-${stageShakeSeq}`}
          className={`relative w-full h-full ${stageShakeSeq > 0 ? 'anim-stage-impact-shake' : ''}`}
        >
        {/* Layer 1: Scaling sky & mountain background (pinned flush to ground curb) */}
        <div className="absolute inset-x-0 top-0 bottom-[65px] overflow-hidden pointer-events-none">
          <img
            src={arenaSkyBg}
            alt="Bối cảnh núi thủy mặc đấu trường"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-bottom opacity-100"
          />
        </div>
        {/* Layer 2: Dedicated fixed-height stone courtyard ground (never shifts vertically on resize) */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-[66px] overflow-hidden pointer-events-none z-[1]"
        >
          <img
            src={arenaGroundBg}
            alt=""
            draggable={false}
            referrerPolicy="no-referrer"
            className="w-full h-full object-fill opacity-100"
          />
        </div>
        <div className="absolute inset-0 z-[2] pointer-events-none bg-gradient-to-b from-paper-card/72 via-transparent to-ink-950/16" />

        <div className="relative z-10 h-full p-2.5 pb-3 flex flex-col justify-between gap-2">
          {/* Top Combat Bars with Cultivation Realm & Active Cast */}
          <div className="grid grid-cols-[1fr_auto_1fr] items-start gap-2">
            {/* Player Bars */}
            <div className="flex items-start gap-2 min-w-0">
              <div className="flex flex-col gap-0.5 min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-1.5">
                  <span className="font-display text-xs sm:text-sm font-bold text-ink-950 truncate drop-shadow-[0_1px_1px_rgba(250,245,233,0.92)]">
                    {playerBuild.name}
                  </span>
                  <span className="text-[11px] font-mono-tab font-semibold text-[#254738] shrink-0">
                    {playerSnap.hp}/{playerSnap.maxHp}
                  </span>
                </div>
                <div
                  className="h-2.5 bg-paper-card/94 border border-[#9E8D70] rounded-[1px] overflow-hidden"
                  aria-label={`Sinh lực phe ta ${playerSnap.hp}/${playerSnap.maxHp}`}
                >
                  <div
                    className="h-full bg-jade transition-transform duration-150 origin-left"
                    style={{ transform: `scaleX(${pHpPct / 100})` }}
                  />
                </div>
                <div
                  className="h-1 bg-paper-card/92 border border-[#9E8D70] rounded-[1px] overflow-hidden"
                  aria-label={`Nguyên lực phe ta ${playerSnap.chakra}/${playerSnap.maxChakra}`}
                >
                  <div
                    className="h-full bg-steel transition-transform duration-150 origin-left"
                    style={{ transform: `scaleX(${pMpPct / 100})` }}
                  />
                </div>
                <div className="h-0.5 bg-paper-muted rounded-[1px] overflow-hidden" title="Nhịp ra đòn">
                  <div
                    className="h-full bg-gold transition-transform duration-100 origin-left"
                    style={{ transform: `scaleX(${pActPct / 100})` }}
                  />
                </div>
                <div className="flex items-center justify-between gap-1 text-[9.5px] text-ink-800 min-h-[13px]">
                  <div className="flex items-center gap-1 min-w-0 truncate">
                    <span className="text-gold font-semibold shrink-0">
                      {playerBuild.roleLabel || playerRealm.realm}
                    </span>
                    {playerSnap.statuses.length > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-ink-950 font-medium truncate">{playerSnap.statuses.join(' · ')}</span>
                      </>
                    )}
                  </div>
                  {playerLastCast && (
                    <span className="font-medium text-[#2D6340] truncate max-w-[78px] sm:max-w-[125px] shrink-0">
                      {playerLastCast.mainText}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Center VS Emblem */}
            <div className="flex items-center justify-center px-2 py-1 mt-1 bg-paper-card/92 border border-[#B3A180] rounded-[2px] min-w-[34px] shadow-[0_1px_4px_rgba(36,38,34,0.1)]">
              <span className="font-display text-xs font-bold tracking-wider text-gold leading-none">
                VS
              </span>
            </div>

            {/* Enemy Bars */}
            <div className="flex items-start gap-2 min-w-0">
              <div className="flex flex-col gap-0.5 min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-1.5">
                  <span className="text-[11px] font-mono-tab font-semibold text-[#9E322B] shrink-0">
                    {enemySnap.hp}/{enemySnap.maxHp}
                  </span>
                  <span className="font-display text-xs sm:text-sm font-bold text-ink-950 truncate text-right drop-shadow-[0_1px_1px_rgba(250,245,233,0.92)]">
                    {bossBuild.name}
                  </span>
                </div>
                <div
                  className="h-2.5 bg-paper-card/94 border border-[#9E8D70] rounded-[1px] overflow-hidden"
                  aria-label={`Sinh lực đối thủ ${enemySnap.hp}/${enemySnap.maxHp}`}
                >
                  <div
                    className="h-full bg-crimson transition-transform duration-150 origin-right"
                    style={{ transform: `scaleX(${eHpPct / 100})` }}
                  />
                </div>
                <div
                  className="h-1 bg-paper-card/92 border border-[#9E8D70] rounded-[1px] overflow-hidden"
                  aria-label={`Nguyên lực đối thủ ${enemySnap.chakra}/${enemySnap.maxChakra}`}
                >
                  <div
                    className="h-full bg-steel transition-transform duration-150 origin-right"
                    style={{ transform: `scaleX(${eMpPct / 100})` }}
                  />
                </div>
                <div className="h-0.5 bg-paper-muted rounded-[1px] overflow-hidden" title="Nhịp ra đòn">
                  <div
                    className="h-full bg-gold transition-transform duration-100 origin-right"
                    style={{ transform: `scaleX(${eActPct / 100})` }}
                  />
                </div>
                <div className="flex items-center justify-between gap-1 text-[9.5px] text-ink-800 min-h-[13px]">
                  {enemyLastCast ? (
                    <span className="font-medium text-[#A83232] truncate max-w-[78px] sm:max-w-[125px] shrink-0">
                      {enemyLastCast.mainText}
                    </span>
                  ) : (
                    <span />
                  )}
                  <div className="flex items-center justify-end gap-1 min-w-0 truncate">
                    {enemySnap.statuses.length > 0 && (
                      <>
                        <span className="text-ink-950 font-medium truncate">{enemySnap.statuses.join(' · ')}</span>
                        <span aria-hidden="true">·</span>
                      </>
                    )}
                    <span className="text-gold font-semibold shrink-0">
                      {bossBuild.roleLabel || bossRealm.realm}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Duel Stage: Scaled Ronin (x0.7) vs Enemy (Beast x1.5 taller / Human x1.0) */}
          {(() => {
            const latestPetBlockCallout = playerPetLoadout
              ? [...callouts].reverse().find((c) => c.skillId === 'aid_block' && calloutDisplaySide(c) === 'player')
              : undefined;
            const { floatingCallouts: playerCallouts } = selectSideVisuals(
              playerPetLoadout ? callouts.filter((c) => c.skillId !== 'aid_block') : callouts,
              'player',
            );
            const { floatingCallouts: enemyCallouts } = selectSideVisuals(callouts, 'enemy');
            const calloutTopClass = (idx: number) =>
              idx === 0 ? 'top-0' : idx === 1 ? 'top-7' : 'top-[54px]';
            const enemyCalloutTopClass = (idx: number) =>
              idx === 0 ? 'top-4' : idx === 1 ? 'top-11' : 'top-[72px]';
            const isHumanEnemy = bossBuild.enemyKind === 'human';

            return (
              <div
                className={`relative grid grid-cols-2 items-end gap-3 px-1 ${
                  isHumanEnemy ? 'h-[132px]' : 'h-[168px]'
                }`}
              >
                {/* Player Ronin Ink Cutout (inner height locked so slash/callouts track Ronin cleanly) */}
                <div className="relative flex flex-col justify-end items-center h-full z-20">
                  <div className="relative flex flex-col justify-end items-center w-full h-[110px]">
                    {/* Companion Pet Sprite floating behind/beside Ronin when equipped */}
                    {playerPetLoadout && (() => {
                      const isDeer = playerPetLoadout.species.id === 'pet_reindeer';
                      const baseSize =
                        playerPetLoadout.form === 3
                          ? 57
                          : playerPetLoadout.form === 2
                            ? 49
                            : 41;
                      const spriteSize = isDeer ? Math.round(baseSize * 1.12) : baseSize;
                      return (
                        <div
                          className="pointer-events-none absolute left-1/2 -translate-x-1/2 z-[9] bottom-[24px]"
                          style={{ marginLeft: -44 }}
                        >
                          <div
                            title={`${playerPetLoadout.formName} (+${playerPetLoadout.pet.enhanceLevel})`}
                            className="anim-pet-float flex flex-col items-center"
                          >
                            <div
                              key={`pet-l-${petLungeSeq}`}
                              className={petLungeSeq > 0 ? 'anim-pet-lunge' : ''}
                            >
                              <PetSprite
                                speciesId={playerPetLoadout.species.id}
                                category={playerPetLoadout.species.category}
                                form={playerPetLoadout.form}
                                name={playerPetLoadout.formName}
                                size={spriteSize}
                              />
                            </div>
                            <div
                              aria-hidden="true"
                              className="w-7 h-[4px] mt-0.5 rounded-full bg-ink-950/32 blur-[3px]"
                            />
                          </div>
                        </div>
                      );
                    })()}

                    {/* Spirit Beast block callout ("ĐỠ -...") floating directly above the Spirit Beast */}
                    {playerPetLoadout &&
                      latestPetBlockCallout &&
                      (() => {
                        const isDeer = playerPetLoadout.species.id === 'pet_reindeer';
                        const baseSize =
                          playerPetLoadout.form === 3
                            ? 57
                            : playerPetLoadout.form === 2
                              ? 49
                              : 41;
                        const spriteSize = isDeer ? Math.round(baseSize * 1.12) : baseSize;
                        return (
                          <div
                            key={latestPetBlockCallout.id}
                            className="anim-float-callout absolute pointer-events-none flex flex-col items-center z-30"
                            style={{
                              left: 'calc(50% - 44px)',
                              bottom: 24 + spriteSize + 2,
                            }}
                          >
                            <div className="font-mono-tab text-base font-bold leading-tight text-ink-950 whitespace-nowrap drop-shadow-[0_1px_3px_rgba(250,245,233,0.95)]">
                              {latestPetBlockCallout.valueText}
                            </div>
                          </div>
                        );
                      })()}

                    {/* Leave-behind ink smoke at starting spot when Thuấn Di flashes forward */}
                    {shunpoSmoke && (
                      <ShunpoLeaveSmokeEffect
                        key={`shunpo-sm-${shunpoSmoke.seq}`}
                        speedScale={1}
                      />
                    )}

                    {/* Player dash wrapper: flashes close in front of enemy during Thuấn Di / dash palm */}
                    {(() => {
                      const behindEnemyX = enemySprite.isLarge
                        ? 'translateX(calc(100% + 12px + 62px))'
                        : 'translateX(calc(100% + 12px + 48px))';
                      const dashTranslateX =
                        playerAttackPhase === 'grip' ||
                        playerAttackPhase === 'slash' ||
                        playerAttackPhase === 'mark_appear' ||
                        playerAttackPhase === 'mark_palm'
                          ? behindEnemyX
                          : playerAttackPhase === 'basic_leap' || playerAttackPhase === 'basic_slash'
                            ? 'translateX(94%)'
                            : playerAttackPhase === 'palm_leap' || playerAttackPhase === 'palm_dash_push'
                              ? 'translateX(94%)'
                              : 'translateX(0%)';
                      const isInstantTeleport =
                        playerAttackPhase === 'grip' ||
                        playerAttackPhase === 'slash' ||
                        playerAttackPhase === 'return' ||
                        playerAttackPhase === 'mark_appear' ||
                        playerAttackPhase === 'mark_palm' ||
                        playerAttackPhase === 'mark_return';
                      const dashMs =
                        playerAttackPhase === 'palm_return' || playerAttackPhase === 'basic_return'
                          ? 200
                          : 140;
                      const isAirborne =
                        playerAttackPhase === 'basic_leap' ||
                        playerAttackPhase === 'basic_return' ||
                        playerAttackPhase === 'palm_leap' ||
                        playerAttackPhase === 'palm_return';
                      const isVanishedInSmoke = false;
                      return (
                        <div
                          className="anim-player-dash-layer relative w-full flex flex-col items-center justify-end z-10"
                          style={{
                            transform: dashTranslateX,
                            transition: isInstantTeleport
                              ? 'none'
                              : `transform ${dashMs}ms cubic-bezier(0.22, 1, 0.36, 1)`,
                          }}
                        >
                          {/* Subtle ground shadow directly under sandals (moves with player across floor) */}
                          <div
                            key={`p-sh-${playerAttackPhase}-${playerActionSeq}`}
                            aria-hidden="true"
                            className={`pointer-events-none absolute left-1/2 bottom-0.5 -translate-x-1/2 w-[31px] h-[4px] rounded-full bg-ink-950/45 blur-[3px] transition-opacity duration-150 ${
                              isAirborne ? 'anim-player-leap-shadow' : ''
                            } ${isVanishedInSmoke ? 'opacity-0' : ''}`}
                            style={isAirborne ? { animationDuration: `${dashMs}ms` } : undefined}
                          />
                          <div
                            key={`p-d-${playerDodgeSeq}`}
                            className={`relative flex items-end justify-center z-10 ${
                              playerDodgeSeq > 0 ? 'anim-dodge-left' : ''
                            }`}
                          >
                            <div
                              key={`p-h-${playerRecoilSeq}`}
                              className={
                                playerRecoiling && playerAttackPhase === 'idle'
                                  ? 'anim-hit-recoil-left'
                                  : ''
                              }
                            >
                              {(() => {
                                const pSub = activeEffects.find((fx) => fx.skillId === 'substitution' && fx.casterSide === 'player');
                                const subDurMs = SKILL_EFFECT_META.substitution?.durationMs ?? 920;
                                return (
                                  <PlayerSwordFighter
                                    alt={playerBuild.name}
                                    attackPhase={playerAttackPhase}
                                    slashSeq={playerActionSeq}
                                    speedScale={1}
                                    isHiddenBySub={Boolean(pSub)}
                                    subKey={pSub ? `p-sub-${pSub.id}` : 'p-idle'}
                                    subDurationMs={subDurMs}
                                  />
                                );
                              })()}
                            </div>
                          </div>
                        </div>
                      );
                    })()}

                    {/* Red slash for crits, white slash for normal basic attacks across player (synced to impact) */}
                    {callouts
                      .filter((c) => c.side === 'enemy' && isSlashCallout(c))
                      .slice(-1)
                      .map((c) => {
                        const isEnemyShunpo = c.skillId === 'assasinate';
                        const slashDelayMs = isEnemyShunpo
                          ? 270
                          : isRangedBasicEnemy(enemySprite.id)
                            ? 320
                            : getEnemyMeleeTiming(enemySprite.id).windupMs;
                        return (
                          <div
                            key={`${c.kind === 'crit' ? 'crit' : 'norm'}-on-p-${c.id}`}
                            aria-hidden="true"
                            className="anim-crit-slash pointer-events-none absolute left-1/2 top-[64%] z-20"
                            style={{ animationDelay: `${slashDelayMs}ms`, opacity: 0 }}
                          >
                            <CritSlashEffect mirror variant={c.kind === 'crit' ? 'crit' : 'normal'} />
                          </div>
                        );
                      })}

                    {/* Floating target callouts (outgoing damage routes to target so nothing shows under caster skill name) */}
                    {playerCallouts.map((c, idx) => {
                      const movedFromCaster = calloutDisplaySide(c) !== c.side;
                      const hideSkillLabel = movedFromCaster || Boolean(c.skillId && hasSkillEffect(c.skillId));
                      const displayValue =
                        movedFromCaster && /^\d/.test(c.valueText)
                          ? `-${c.valueText}`
                          : c.valueText;
                      return (
                        <div
                          key={c.id}
                          className={`anim-float-callout absolute left-1/2 ${calloutTopClass(idx)} pointer-events-none flex flex-col items-center z-20`}
                        >
                          {!hideSkillLabel && (
                            <span
                              className={`text-[10px] font-semibold leading-none whitespace-nowrap drop-shadow-[0_1px_2px_rgba(250,245,233,0.95)] ${
                                c.role === 'additional'
                                  ? 'text-[#254738]'
                                  : c.role === 'main'
                                    ? c.skillId
                                      ? 'text-gold'
                                      : 'text-ink-800'
                                    : c.kind === 'heal'
                                      ? 'text-[#254738]'
                                      : 'text-ink-800'
                              }`}
                            >
                              {c.role === 'additional' ? '+ ' : ''}
                              {c.slotNumber ? `Ô${c.slotNumber} ` : ''}
                              {c.skillName}
                            </span>
                          )}
                          <div
                            className={`font-mono-tab leading-tight drop-shadow-[0_1px_3px_rgba(250,245,233,0.95)] ${
                              c.kind === 'crit'
                                ? 'text-2xl font-extrabold text-crimson'
                                : c.kind === 'heal'
                                  ? 'text-base font-bold text-[#254738]'
                                  : c.kind === 'dodge'
                                    ? 'text-base font-bold text-steel'
                                    : c.kind === 'miss'
                                      ? 'text-xs font-semibold text-ink-800'
                                      : c.kind === 'status'
                                        ? 'text-base font-bold text-[#9E322B]'
                                        : 'text-base font-bold text-ink-950'
                            }`}
                          >
                            {displayValue}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Enemy Sprite (Beast: 1.5x user height; Human: 1.0x user height, animated lunges, Thuấn Di, casts & recoil) */}
                <div className="relative flex flex-col justify-end items-center h-full z-10">
                  {/* Leave-behind ink smoke at enemy's starting spot when Thuấn Di flashes leftward */}
                  {enemyShunpoSmoke && (
                    <ShunpoLeaveSmokeEffect
                      key={`e-shunpo-sm-${enemyShunpoSmoke.seq}`}
                      speedScale={1}
                      mirror
                    />
                  )}

                  {(() => {
                    const isHacTuSprite = enemySprite.id === 'chibi_rival';
                    const eDashTranslateX =
                      enemyAttackPhase === 'shunpo_strike' ||
                      (isHacTuSprite && enemyAttackPhase === 'shunpo_dash')
                        ? 'translateX(-114%)'
                        : enemyAttackPhase === 'melee_strike'
                          ? enemySprite.isLarge
                            ? 'translateX(-74%)'
                            : 'translateX(-86%)'
                          : enemyAttackPhase === 'melee_windup'
                            ? 'translateX(6%)'
                            : enemyAttackPhase === 'cast_stance'
                              ? 'translateX(-10%)'
                              : 'translateX(0%)';
                    const isEnemyInstantTeleport =
                      enemyAttackPhase === 'shunpo_strike' ||
                      enemyAttackPhase === 'shunpo_return' ||
                      (isHacTuSprite && enemyAttackPhase === 'shunpo_dash');
                    const enemyDashMs =
                      enemyAttackPhase === 'melee_return'
                        ? getEnemyMeleeTiming(enemySprite.id).returnMs
                        : enemyAttackPhase === 'cast_stance'
                          ? 160
                          : getEnemyMeleeTiming(enemySprite.id).windupMs;
                    const isEnemyAirborne =
                      enemyAttackPhase === 'melee_strike' || enemyAttackPhase === 'melee_return';
                    const isEnemyVanishedInSmoke =
                      enemyAttackPhase === 'shunpo_dash' && !isHacTuSprite;
                    const eSub = activeEffects.find((fx) => fx.skillId === 'substitution' && fx.casterSide === 'enemy');
                    const subDurMs = SKILL_EFFECT_META.substitution?.durationMs ?? 920;

                    return (
                      <div
                        className="anim-enemy-dash-layer relative w-full flex flex-col items-center justify-end z-10"
                        style={{
                          transform: eDashTranslateX,
                          transition: isEnemyInstantTeleport
                            ? 'none'
                            : `transform ${enemyDashMs}ms cubic-bezier(0.22, 1, 0.36, 1)`,
                        }}
                      >
                        {/* Ground shadow moving beneath enemy feet/paws */}
                        <div
                          aria-hidden="true"
                          className={`pointer-events-none absolute left-1/2 bottom-0.5 -translate-x-1/2 rounded-full bg-ink-950/45 blur-[3px] transition-opacity duration-150 ${enemySprite.shadowClass} ${
                            isEnemyAirborne ? 'anim-player-leap-shadow' : ''
                          } ${isEnemyVanishedInSmoke ? 'opacity-0' : ''}`}
                          style={isEnemyAirborne ? { animationDuration: `${enemyDashMs}ms` } : undefined}
                        />

                        <div
                          key={`e-d-${enemyDodgeSeq}`}
                          className={`relative z-10 flex items-end justify-center ${
                            enemyDodgeSeq > 0 ? 'anim-dodge-right' : ''
                          }`}
                        >
                          <EnemyFighter
                            sprite={enemySprite}
                            alt={bossBuild.name}
                            attackPhase={enemyAttackPhase}
                            actionSeq={enemyActionSeq}
                            activeSkillId={enemyActiveSkillId}
                            recoilSeq={enemyRecoilSeq}
                            isRecoiling={enemyRecoiling}
                            isHiddenBySub={Boolean(eSub)}
                            subKey={eSub ? `e-sub-${eSub.id}` : `e-idle-${enemySprite.id}`}
                            subDurationMs={subDurMs}
                          />
                        </div>
                      </div>
                    );
                  })()}

                  {/* Spirit-ink bolt launched by elder_mage across the arena on basic attack */}
                  {mageBolt && (
                    <div
                      key={`mage-bolt-${mageBolt.seq}`}
                      aria-hidden="true"
                      className="anim-enemy-mage-bolt pointer-events-none absolute right-[58%] bottom-[42px] w-[180%] flex justify-end z-[24]"
                    >
                      <EnemyMageBoltSvg />
                    </div>
                  )}

                  {/* Red slash for crits, white slash for normal basic attacks across enemy (synced to impact) */}
                  {callouts
                    .filter((c) => c.side === 'player' && isSlashCallout(c))
                    .slice(-1)
                    .map((c) => {
                      const slashDelayMs = c.skillId === 'assasinate' ? 660 : 280;
                      return (
                        <div
                          key={`${c.kind === 'crit' ? 'crit' : 'norm'}-on-e-${c.id}`}
                          aria-hidden="true"
                          className={`anim-crit-slash pointer-events-none absolute left-1/2 z-20 ${
                            isHumanEnemy ? 'top-[64%]' : 'top-[52%]'
                          }`}
                          style={{ animationDelay: `${slashDelayMs}ms`, opacity: 0 }}
                        >
                          <CritSlashEffect
                            mirror={c.skillId === 'assasinate'}
                            variant={c.kind === 'crit' ? 'crit' : 'normal'}
                          />
                        </div>
                      );
                    })}

                  {enemyCallouts.map((c, idx) => {
                    const movedFromCaster = calloutDisplaySide(c) !== c.side;
                    const hideSkillLabel = movedFromCaster || Boolean(c.skillId && hasSkillEffect(c.skillId));
                    const displayValue =
                      movedFromCaster && /^\d/.test(c.valueText)
                        ? `-${c.valueText}`
                        : c.valueText;
                    return (
                      <div
                        key={c.id}
                        className={`anim-float-callout absolute left-1/2 ${enemyCalloutTopClass(idx)} pointer-events-none flex flex-col items-center z-20`}
                      >
                        {!hideSkillLabel && (
                          <span
                            className={`text-[10px] font-semibold leading-none whitespace-nowrap drop-shadow-[0_1px_2px_rgba(250,245,233,0.95)] ${
                              c.role === 'additional'
                                ? 'text-[#254738]'
                                : c.role === 'main'
                                  ? c.skillId
                                    ? 'text-gold'
                                    : 'text-ink-800'
                                  : c.kind === 'heal'
                                    ? 'text-[#254738]'
                                    : 'text-ink-800'
                            }`}
                          >
                            {c.role === 'additional' ? '+ ' : ''}
                            {c.slotNumber ? `Ô${c.slotNumber} ` : ''}
                            {c.skillName}
                          </span>
                        )}
                        <div
                          className={`font-mono-tab leading-tight drop-shadow-[0_1px_3px_rgba(250,245,233,0.95)] ${
                            c.kind === 'crit'
                              ? 'text-2xl font-extrabold text-crimson'
                              : c.kind === 'heal'
                                ? 'text-base font-bold text-[#254738]'
                                : c.kind === 'dodge'
                                  ? 'text-base font-bold text-steel'
                                  : c.kind === 'miss'
                                    ? 'text-xs font-semibold text-ink-800'
                                    : 'text-base font-bold text-[#9E322B]'
                          }`}
                        >
                          {displayValue}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Unified 0.7x-scaled FX & Status Marks layer matching 0.7x sprites on mobile and web */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 bottom-0 overflow-visible z-[22]"
                  style={{
                    width: '142.8571%',
                    height: isHumanEnemy ? '186px' : '238px',
                    transform: 'translateX(-50%) scale(0.7)',
                    transformOrigin: 'bottom center',
                  }}
                >
                  {/* Persistent analog clay clock stays centered on torso until detonation */}
                  {playerSnap.statuses.includes('Đất Sét') && (
                    <StickyClayMark
                      side="player"
                      enemyKind={isHumanEnemy ? 'human' : 'beast'}
                      progress={playerSnap.clayProgress}
                    />
                  )}
                  {enemySnap.statuses.includes('Đất Sét') && (
                    <StickyClayMark
                      side="enemy"
                      enemyKind={isHumanEnemy ? 'human' : 'beast'}
                      progress={enemySnap.clayProgress}
                    />
                  )}

                  {/* Persistent frozen ice prism stays until 'Đóng Băng' breaks, then shatters */}
                  {playerIsFrozen && (
                    <FrozenIceMark side="player" enemyKind={isHumanEnemy ? 'human' : 'beast'} />
                  )}
                  {enemyIsFrozen && (
                    <FrozenIceMark side="enemy" enemyKind={isHumanEnemy ? 'human' : 'beast'} />
                  )}

                  {/* Persistent 2 circling dizzy stars above head while target is stunned ('Choáng') */}
                  {playerIsStunned && (
                    <StunStarsMark side="player" enemyKind={isHumanEnemy ? 'human' : 'beast'} />
                  )}
                  {enemyIsStunned && !enemyStunDelayPending && (
                    <StunStarsMark side="enemy" enemyKind={isHumanEnemy ? 'human' : 'beast'} />
                  )}
                  {iceShatterSeq.player > 0 && !playerIsFrozen && (
                    <IceShatterEffect
                      key={`ice-sh-p-${iceShatterSeq.player}`}
                      side="player"
                      enemyKind={isHumanEnemy ? 'human' : 'beast'}
                      speedScale={1}
                    />
                  )}
                  {iceShatterSeq.enemy > 0 && !enemyIsFrozen && (
                    <IceShatterEffect
                      key={`ice-sh-e-${iceShatterSeq.enemy}`}
                      side="enemy"
                      enemyKind={isHumanEnemy ? 'human' : 'beast'}
                      speedScale={1}
                    />
                  )}

                  {/* Single shared persistent Phi Lôi Thần storm cloud gliding horizontally across the sky rail */}
                  {(() => {
                    const playerHasCloud = playerSnap.statuses.some((s) => s.startsWith('Hắc Vân'));
                    const enemyHasCloud = enemySnap.statuses.some((s) => s.startsWith('Hắc Vân'));
                    if (!playerHasCloud && !enemyHasCloud) return null;
                    const initOwner: 'player' | 'enemy' = playerHasCloud ? 'player' : 'enemy';
                    return (
                      <ThunderCloudMark
                        ownerSide={initOwner}
                        initialSide={initOwner}
                        targetSide={cloudStrikeSeq > 0 ? cloudTargetSide : initOwner}
                        strikeSeq={cloudStrikeSeq}
                        enemyKind={isHumanEnemy ? 'human' : 'beast'}
                        speedScale={1}
                      />
                    );
                  })()}

                  {/* Focused per-skill visual effects layer (above sprites, below damage callouts) */}
                  <SkillEffectLayer
                    effects={activeEffects}
                    enemyKind={isHumanEnemy ? 'human' : 'beast'}
                    speedScale={1}
                  />
                </div>
              </div>
            );
          })()}
        </div>
        </div>

        {/* Result Overlay Layer (unified warm Xuan-parchment theme, never pushes layout) */}
        {result && (
          <div className="absolute inset-0 z-30 flex items-center justify-center p-3 sm:p-4 bg-[#241F18]/45 backdrop-blur-[2px]">
            <div className="w-full max-w-md bg-paper-card/98 border-2 border-gold rounded-[4px] px-4 py-3.5 shadow-[0_14px_38px_rgba(36,31,24,0.28)] flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[11px] uppercase tracking-wider text-[#6E6352] font-semibold">
                    Kết quả giao chiến
                  </div>
                  <div className="font-display text-lg sm:text-xl font-bold leading-tight mt-0.5 line-clamp-2">
                    {result.winner === 'player' ? (
                      <span className="text-[#2D6340]">{playerBuild.name} chiến thắng</span>
                    ) : result.winner === 'enemy' ? (
                      <span className="text-[#A83232]">{bossBuild.name} chiến thắng</span>
                    ) : (
                      <span className="text-gold">Bất phân thắng bại ({rules.maxBattleSec}s)</span>
                    )}
                  </div>
                </div>
                <span className="text-xs font-mono-tab font-semibold text-gold px-2 py-0.5 bg-[#EFE9DA] border border-[#CFC3AA] rounded-[3px] shrink-0">
                  {result.durationSec}s
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 py-2 bg-[#F4EFE2] border border-[#CFC3AA] rounded-[3px] text-center font-mono-tab">
                <div>
                  <div className="text-[10px] text-[#5B5244]">Ta gây</div>
                  <div className="text-xs sm:text-sm font-bold text-[#2D6340]">
                    {result.playerDamageDealt}
                  </div>
                </div>
                <div className="border-x border-[#CFC3AA]/80">
                  <div className="text-[10px] text-[#5B5244]">Địch gây</div>
                  <div className="text-xs sm:text-sm font-bold text-[#A83232]">
                    {result.enemyDamageDealt}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-[#5B5244]">Hụt liên tiếp</div>
                  <div className="text-xs sm:text-sm font-bold text-[#241F18]">
                    {result.longestMissOrZeroStreak}
                  </div>
                </div>
              </div>

              {result.petSummary && (() => {
                const ps = result.petSummary;
                const totalProcs = Object.values(ps.procsBySkill).reduce((acc, s) => acc + s.procs, 0);
                return (
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-2.5 py-1.5 bg-[#EFE9DA] border border-[#CFC3AA] rounded-[3px] text-[11px]">
                    <span className="text-gold font-semibold truncate">
                      {ps.petName} · <span className="font-mono-tab text-[#241F18] font-medium">{totalProcs} lần kích hoạt</span>
                    </span>
                    <span className="font-mono-tab text-[#5B5244] whitespace-nowrap">
                      ST <strong className="text-[#241F18]">{ps.totalDamage}</strong>
                      {' · '}Hồi <strong className="text-[#2D6340]">{ps.totalHeal}</strong>
                      {ps.totalReflect > 0 && (
                        <>
                          {' · '}Phản <strong className="text-gold">{ps.totalReflect}</strong>
                        </>
                      )}
                      {ps.totalPrevented > 0 && (
                        <>
                          {' · '}Chặn <strong className="text-steel">{ps.totalPrevented}</strong>
                        </>
                      )}
                    </span>
                  </div>
                );
              })()}

              <div className="flex items-center justify-end gap-2">
                {isStoryMode ? (
                  <button
                    type="button"
                    onClick={() => {
                      if (onStoryProceed) {
                        onStoryProceed(result);
                      }
                    }}
                    className="inline-flex items-center justify-center gap-1.5 px-5 min-h-[40px] text-xs font-semibold bg-gold text-[#FAF6EC] hover:bg-gold-hover rounded-[3px] cursor-pointer whitespace-nowrap shadow-xs"
                  >
                    {result.winner === 'player'
                      ? 'Tiếp nhận chiến quả'
                      : result.winner === 'enemy'
                        ? 'Chấp nhận bại trận'
                        : 'Rút lui'}
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => resetArena(false)}
                      className="inline-flex items-center justify-center gap-1.5 px-3 min-h-[38px] text-xs font-medium bg-[#F4EFE2] hover:bg-[#ECE5D5] text-[#241F18] border border-[#CFC3AA] rounded-[3px] cursor-pointer whitespace-nowrap"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Đặt lại
                    </button>
                    <button
                      type="button"
                      onClick={() => resetArena(true)}
                      className="inline-flex items-center justify-center gap-1.5 px-4 min-h-[38px] text-xs font-semibold bg-gold text-[#FAF6EC] hover:bg-gold-hover rounded-[3px] cursor-pointer whitespace-nowrap shadow-xs"
                    >
                      Đấu lại ngay
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* External Battle Controls (Outside the combat stage; no playback speed switcher) */}
      <div className="flex items-center justify-between gap-2 px-2.5 py-2 bg-[#FAF6EC] border border-[#CFC3AA] rounded-[4px] shadow-[0_2px_8px_rgba(36,31,24,0.04)]">
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={isStoryMode && Boolean(result)}
            onClick={() => {
              if (result) {
                if (!isStoryMode) resetArena(true);
              } else {
                setRunning((r) => !r);
              }
            }}
            className={`inline-flex items-center justify-center gap-1.5 px-4 min-h-[40px] sm:min-h-[34px] text-xs font-semibold rounded-[3px] whitespace-nowrap transition-colors shadow-xs ${
              isStoryMode && result
                ? 'bg-[#ECE5D5] text-[#756A59] cursor-not-allowed border border-[#CFC3AA]'
                : 'bg-gold text-[#FAF6EC] hover:bg-gold-hover cursor-pointer'
            }`}
          >
            {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {result
              ? isStoryMode
                ? 'Giao chiến kết thúc'
                : 'Đấu lại'
              : running
                ? 'Tạm dừng'
                : timeSec > 0
                  ? 'Tiếp tục'
                  : 'Bắt đầu đấu'}
          </button>

          {!isStoryMode && (
            <button
              type="button"
              onClick={() => resetArena(false)}
              className="inline-flex items-center justify-center gap-1.5 px-3 min-h-[40px] sm:min-h-[34px] text-xs font-medium bg-[#F4EFE2] hover:bg-[#ECE5D5] text-[#241F18] border border-[#CFC3AA] rounded-[3px] cursor-pointer whitespace-nowrap transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Đặt lại
            </button>
          )}
        </div>

        <span className="font-mono-tab text-[11px] text-[#5B5244] whitespace-nowrap">
          {running ? 'Đang giao chiến…' : result ? 'Kết thúc' : timeSec > 0 ? 'Đang tạm dừng' : 'Sẵn sàng'}
        </span>
      </div>

      {/* Sticky Player 6-Slot Active Skill Bar below combat stage */}
      <div
        aria-label="6 ô kỹ năng phe ta"
        className={`${
          isStoryMode ? 'sticky bottom-2' : 'sticky bottom-[60px] lg:bottom-2'
        } z-20 bg-[#FAF6EC]/95 backdrop-blur-md border border-[#CFC3AA] rounded-[4px] px-2 py-1.5 shadow-[0_6px_18px_rgba(36,31,24,0.12)]`}
      >
        <div className="grid grid-cols-6 gap-1 sm:gap-1.5">
          {playerBuild.slots.map((sid, idx) => {
            const sk = sid ? SKILL_MAP[sid] : undefined;
            const lit = sid ? litSkills[sid] : undefined;
            const isLit = Boolean(lit);
            return (
              <div
                key={`arena-slot-${idx}-${lit?.seq || 0}`}
                title={sk ? `Ô ${idx + 1}: ${sk.viName}` : `Ô ${idx + 1}: Trống (Đánh thường)`}
                className={`relative flex flex-col items-center justify-center gap-0.5 px-1 py-1.5 rounded-[3px] border transition-colors ${
                  isLit
                    ? 'anim-skill-slot-flash border-gold bg-[#C89B32]/20 ring-1 ring-gold/70 shadow-[0_0_10px_rgba(138,99,11,0.3)]'
                    : sk
                      ? 'border-[#CFC3AA] bg-[#F4EFE2]'
                      : 'border-[#CFC3AA]/60 bg-[#ECE5D5]/55'
                }`}
              >
                <span
                  className={`absolute top-0.5 left-1 text-[9px] font-mono-tab leading-none ${
                    isLit ? 'text-gold font-bold' : 'text-[#5B5244]'
                  }`}
                >
                  {idx + 1}
                </span>
                {sk ? (
                  <>
                    <SkillIcon
                      id={sk.id}
                      name={sk.viName}
                      category={sk.category}
                      size={28}
                      className={isLit ? 'brightness-115' : ''}
                    />
                    <span
                      className={`text-[9px] sm:text-[10px] leading-tight truncate max-w-full ${
                        isLit ? 'text-[#241F18] font-bold' : 'text-[#3A3227]'
                      }`}
                    >
                      {sk.viName}
                    </span>
                  </>
                ) : (
                  <span className="text-[9px] sm:text-[10px] text-[#756A59] py-2">Trống</span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Compact Interactive Enemy 6-Slot Skill Strip so players can inspect Boss/Opponent skills & see active triggers */}
      <div
        aria-label="6 ô kỹ năng đối thủ"
        className="bg-[#FAF6EC]/92 border border-[#CFC3AA] rounded-[4px] px-2 py-1.5 shadow-[0_2px_8px_rgba(36,31,24,0.04)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-1 px-0.5">
          <span className="text-[11px] font-semibold text-[#A83232] truncate">
            Chiêu thức đối thủ · {bossBuild.name}
            {bossBuild.enemyPassiveIds && bossBuild.enemyPassiveIds.length > 0 && (
              <span className="ml-1.5 font-normal text-[#5B5244]">
                · Nội tại: {bossBuild.enemyPassiveIds.map((pid) => CORE_ENEMY_PASSIVES[pid]?.name || pid).join(', ')}
              </span>
            )}
            {(bossBuild.resistPct || 0) > 0 && (
              <span className="ml-1.5 font-mono-tab font-normal text-gold">
                · Kháng {bossBuild.resistPct}%
              </span>
            )}
          </span>
          <span className="text-[10px] text-[#5B5244] shrink-0">Chạm để xem chi tiết</span>
        </div>
        <div className="grid grid-cols-6 gap-1 sm:gap-1.5">
          {bossBuild.slots.map((sid, idx) => {
            const sk = sid ? SKILL_MAP[sid] : undefined;
            const cSk = sid && !sk ? CORE_ENEMY_SKILLS[sid] : undefined;
            const displayName = sk?.viName || cSk?.name;
            const displayCategory = sk?.category || (cSk ? ENEMY_ELEMENT_META[cSk.element]?.category || 'body' : 'body');
            const lit = sid ? litEnemySkills[sid] : undefined;
            const isLit = Boolean(lit);
            const isSelected = selectedEnemySlot === idx;
            return (
              <button
                type="button"
                key={`enemy-slot-${idx}-${lit?.seq || 0}`}
                onClick={() => setSelectedEnemySlot((prev) => (prev === idx ? null : idx))}
                title={displayName ? `Địch Ô ${idx + 1}: ${displayName}` : `Địch Ô ${idx + 1}: Trống (Đánh thường)`}
                className={`relative flex flex-col items-center justify-center gap-0.5 px-1 py-1 rounded-[3px] border transition-colors cursor-pointer ${
                  isLit
                    ? 'anim-skill-slot-flash border-[#A83232] bg-crimson/18 ring-1 ring-[#A83232]/75 shadow-[0_0_10px_rgba(168,50,50,0.28)]'
                    : isSelected
                      ? 'border-[#A83232] bg-[#EFE9DA] ring-1 ring-[#A83232]/50'
                      : displayName
                        ? 'border-[#CFC3AA] bg-[#F4EFE2]/80 hover:border-[#A83232]/60'
                        : 'border-[#CFC3AA]/55 bg-[#ECE5D5]/45 hover:border-[#CFC3AA]'
                }`}
              >
                <span
                  className={`absolute top-0.5 left-1 text-[8.5px] font-mono-tab leading-none ${
                    isLit || isSelected ? 'text-[#A83232] font-bold' : 'text-[#6E6352]'
                  }`}
                >
                  {idx + 1}
                </span>
                {displayName && sid ? (
                  <>
                    <SkillIcon
                      id={sid}
                      name={displayName}
                      category={displayCategory}
                      size={22}
                      className={isLit ? 'brightness-115' : 'opacity-90'}
                    />
                    <span
                      className={`text-[8.5px] sm:text-[9.5px] leading-tight truncate max-w-full ${
                        isLit || isSelected ? 'text-[#A83232] font-bold' : 'text-[#5B5244]'
                      }`}
                    >
                      {displayName}
                    </span>
                  </>
                ) : (
                  <span className="text-[8.5px] sm:text-[9.5px] text-[#756A59] py-1.5">Trống</span>
                )}
              </button>
            );
          })}
        </div>
        {selectedEnemySlot !== null && (() => {
          const sid = bossBuild.slots[selectedEnemySlot];
          const sk = sid ? SKILL_MAP[sid] : undefined;
          const cSk = sid && !sk ? CORE_ENEMY_SKILLS[sid] : undefined;
          if (!sk && !cSk) {
            return (
              <div className="mt-1.5 pt-1.5 border-t border-[#CFC3AA]/80 text-[11px] text-[#5B5244] flex items-center justify-between gap-2 px-0.5">
                <span>
                  <strong className="text-[#241F18]">Ô {selectedEnemySlot + 1}</strong> · Trống (Đánh thường)
                </span>
              </div>
            );
          }
          if (cSk) {
            return (
              <div className="mt-1.5 pt-1.5 border-t border-[#CFC3AA]/80 text-[11px] text-[#3A3227] flex flex-col gap-0.5 px-0.5">
                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
                  <span className="font-semibold text-[#A83232]">
                    Ô {selectedEnemySlot + 1} · {cSk.name} · {cSk.trigger === 'reactive' ? 'Phản đòn' : 'Chủ động'}
                  </span>
                  <span className="font-mono-tab text-[10px] text-[#5B5244]">
                    Tỉ lệ {cSk.procChance}% · ST {cSk.dmgPct}% · CD {cSk.cooldown}s · MP {cSk.manaCost}
                  </span>
                </div>
                <span className="text-[10.5px] text-[#5B5244] leading-snug">
                  {formatCoreEnemyEffect(cSk)} · {cSk.description}
                </span>
              </div>
            );
          }
          const params = resolveSkillParams(sk!, baseMode, overrides);
          const fxNote = SKILL_EFFECT_META[sk!.id]?.note;
          return (
            <div className="mt-1.5 pt-1.5 border-t border-[#CFC3AA]/80 text-[11px] text-[#3A3227] flex flex-col gap-0.5 px-0.5">
              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
                <span className="font-semibold text-[#A83232]">
                  Ô {selectedEnemySlot + 1} · {sk!.viName}
                </span>
                <span className="font-mono-tab text-[10px] text-[#5B5244]">
                  Tỉ lệ {params.procChance}% · CD {params.cooldownSec}s · MP {params.chakraCostPct}%
                </span>
              </div>
              {fxNote && <span className="text-[10.5px] text-[#5B5244] leading-snug">{fxNote}</span>}
            </div>
          );
        })()}
      </div>

      {/* Dual-Color Combat Log + Live Debug Trace */}
      <div className="bg-[#FAF6EC] border border-[#CFC3AA] rounded-[4px] flex flex-col shadow-[0_2px_8px_rgba(36,31,24,0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b border-[#CFC3AA] bg-[#EFE9DA]/60">
          <div className="flex items-center gap-2">
            <h3 className="text-xs font-semibold text-[#241F18]">
              Nhật ký giao chiến
            </h3>
            {!isStoryMode && (
              <div className="flex items-center gap-0.5 bg-[#ECE5D5] p-0.5 border border-[#CFC3AA] rounded-[3px]">
                <button
                  type="button"
                  onClick={() => setLogTab('combat')}
                  className={`px-2 py-0.5 text-[11px] rounded-[2px] cursor-pointer whitespace-nowrap ${
                    logTab === 'combat'
                      ? 'bg-[#FAF6EC] text-[#241F18] font-semibold shadow-sm'
                      : 'text-[#5B5244] hover:text-[#241F18]'
                  }`}
                >
                  Chiến đấu ({logs.length})
                </button>
                <button
                  type="button"
                  onClick={() => setLogTab('debug')}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] rounded-[2px] cursor-pointer whitespace-nowrap ${
                    logTab === 'debug'
                      ? 'bg-gold text-[#FAF6EC] font-medium'
                      : 'text-[#5B5244] hover:text-[#241F18]'
                  }`}
                >
                  <Bug className="w-3 h-3" />
                  Debug ({debugLogs.length})
                </button>
              </div>
            )}
          </div>

          {!isStoryMode && logTab === 'debug' ? (
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={runInstantDebugCheck}
                className="px-2 py-0.5 text-[11px] font-semibold bg-gold text-[#FAF6EC] hover:bg-gold-hover rounded-[2px] cursor-pointer whitespace-nowrap"
              >
                Chạy test ngay
              </button>
              <button
                type="button"
                onClick={() => {
                  console.log('[COMBAT DEBUG SNAPSHOT]', {
                    baseMode,
                    playerBuild: { name: playerBuild.name, slots: playerBuild.slots },
                    bossBuild: { name: bossBuild.name, slots: bossBuild.slots },
                    overrides,
                  });
                  console.log(debugLogs.join('\n'));
                }}
                className="text-[11px] text-[#5B5244] hover:text-[#241F18] cursor-pointer whitespace-nowrap"
              >
                In Console
              </button>
              <button
                type="button"
                onClick={async () => {
                  const header = [
                    `baseMode=${baseMode} overrides=${JSON.stringify(overrides)}`,
                    `TA (${playerBuild.name}): ${playerBuild.slots.map((s, i) => `Ô${i + 1}:${s || '-'}`).join(' ')}`,
                    `ĐỊCH (${bossBuild.name}): ${bossBuild.slots.map((s, i) => `Ô${i + 1}:${s || '-'}`).join(' ')}`,
                  ].join('\n');
                  const body =
                    debugLogs.length > 0
                      ? debugLogs.join('\n')
                      : '(Chưa chạy trận nào — bấm "Bắt đầu đấu" hoặc "Chạy test ngay")';
                  try {
                    await navigator.clipboard.writeText(`${header}\n---\n${body}`);
                    setCopiedDebug(true);
                    window.setTimeout(() => setCopiedDebug(false), 1600);
                  } catch {
                    // ignore clipboard errors
                  }
                }}
                className="inline-flex items-center gap-1 text-[11px] text-gold font-medium hover:underline cursor-pointer whitespace-nowrap"
              >
                {copiedDebug ? <Check className="w-3 h-3 text-[#2D6340]" /> : <Copy className="w-3 h-3" />}
                {copiedDebug ? 'Đã chép' : 'Sao chép'}
              </button>
            </div>
          ) : (
            <span className="text-[11px] font-mono-tab text-[#5B5244]">
              Ta (ngọc) · Địch (chu sa)
            </span>
          )}
        </div>

        {!isStoryMode && logTab === 'debug' ? (
          <div className="h-[220px] sm:h-[240px] overflow-y-auto overscroll-contain px-3 py-2 flex flex-col gap-1.5 text-[11px] leading-snug font-mono-tab bg-[#F4EFE2]">
            {sessionConfigSig !== null && sessionConfigSig !== currentConfigSig && (
              <div className="text-[#A83232] font-sans font-medium pb-1 border-b border-[#A83232]/35">
                Ô kỹ năng hoặc thông số vừa thay đổi — bấm <strong>Đặt lại</strong> / <strong>Đấu lại</strong> hoặc <strong>Chạy test ngay</strong> để xem trace mới!
              </div>
            )}
            <div className="text-[#5B5244] space-y-0.5 pb-1.5 border-b border-[#CFC3AA]">
              <div>
                <span className="text-gold font-semibold">mode:</span> {baseMode} ·{' '}
                <span className="text-gold font-semibold">allowLocked:</span> {String(rules.allowLockedSkills)} ·{' '}
                <span className="text-gold font-semibold">overrides:</span>{' '}
                <span className="text-[#241F18]">{Object.keys(overrides).length ? JSON.stringify(overrides) : '{}'}</span>
              </div>
              <div className="text-[#2D6340]">
                TA ({playerBuild.name}):{' '}
                {playerBuild.slots
                  .map((sid, i) => {
                    if (!sid) return `Ô${i + 1}:trống`;
                    const sk = SKILL_MAP[sid];
                    if (!sk) return `Ô${i + 1}:${sid}`;
                    const p = resolveSkillParams(sk, baseMode, overrides);
                    return `Ô${i + 1}:${sk.viName}(p=${p.procChance}%,max=${p.maxUses},cd=${p.cooldownSec}s,mp=${p.chakraCostPct}%)`;
                  })
                  .join(' · ')}
              </div>
              <div className="text-[#A83232]">
                ĐỊCH ({bossBuild.name}):{' '}
                {bossBuild.slots
                  .map((sid, i) => {
                    if (!sid) return `Ô${i + 1}:trống`;
                    const sk = SKILL_MAP[sid];
                    if (sk) {
                      const p = resolveSkillParams(sk, baseMode, overrides);
                      return `Ô${i + 1}:${sk.viName}(p=${p.procChance}%,max=${p.maxUses},cd=${p.cooldownSec}s,mp=${p.chakraCostPct}%)`;
                    }
                    const cSk = CORE_ENEMY_SKILLS[sid];
                    if (cSk) {
                      return `Ô${i + 1}:${cSk.name}(p=${cSk.procChance}%,cd=${cSk.cooldown}s,mp=${cSk.manaCost})`;
                    }
                    return `Ô${i + 1}:${sid}`;
                  })
                  .join(' · ')}
              </div>
            </div>

            {debugLogs.length === 0 ? (
              <div className="text-[#5B5244] font-sans py-4 text-center">
                Bấm <strong>Bắt đầu đấu</strong> để ghi trace chi tiết từng lượt roll xác suất, lý do bỏ qua (khóa/hết lượt/CD/thiếu MP) và thứ tự ưu tiên Ô 1–6.
              </div>
            ) : (
              debugLogs.map((line, i) => (
                <div
                  key={i}
                  className={
                    line.includes('=> CHỌN RA CHIÊU')
                      ? 'text-[#2D6340] font-semibold'
                      : line.includes('KHÔNG THỂ DÙNG') || line.includes('THẤT BẠI') || line.includes('BỎ LƯỢT') || line.includes('BỊ NGẮT')
                        ? 'text-[#A83232]'
                        : line.startsWith('[INIT]') || line.startsWith('[SLOTS')
                          ? 'text-gold font-medium'
                          : line.includes('TRÚNG')
                            ? 'text-[#241F18]'
                            : 'text-[#5B5244]'
                  }
                >
                  {line}
                </div>
              ))
            )}
          </div>
        ) : (
          <div
            ref={logContainerRef}
            onScroll={() => {
              const el = logContainerRef.current;
              if (!el) return;
              stickLogToBottomRef.current = el.scrollHeight - el.scrollTop - el.clientHeight <= 36;
            }}
            className="h-[146px] sm:h-[164px] overflow-y-auto overscroll-contain px-3 py-2 flex flex-col gap-1 text-xs leading-snug font-sans"
          >
            {logs.length === 0 ? (
              <div className="text-[#5B5244] py-6 text-center">
                Bấm <strong className="text-[#241F18]">Bắt đầu đấu</strong> để xem chi tiết từng nhịp tốc độ đánh, xác suất độc lập (ưu tiên 1&lt;2&lt;…&lt;6), né/chặn/chí mạng và phản đòn.
              </div>
            ) : (
              logs.map((entry) => {
                const colorClass =
                  entry.side === 'player'
                    ? 'text-[#2D6340]'
                    : entry.side === 'enemy'
                      ? 'text-[#A83232]'
                      : 'text-[#5B5244]';
                return (
                  <div key={entry.id} className="flex items-baseline gap-2">
                    <span
                      aria-hidden="true"
                      className={`text-[10px] leading-none shrink-0 ${
                        entry.side === 'player'
                          ? 'text-[#2D6340]'
                          : entry.side === 'enemy'
                            ? 'text-[#A83232]'
                            : 'text-gold'
                      }`}
                    >
                      •
                    </span>
                    <span className={colorClass}>
                      <span className="font-semibold">{entry.actorName}</span>{' '}
                      {renderLogTextWithBoldNumbers(
                        entry.text,
                        entry.damage,
                        entry.tags.includes('CHÍ MẠNG')
                      )}
                      {entry.tags.length > 0 && (
                        <span className="text-[10px] text-gold ml-1.5 font-mono-tab font-medium">
                          [{entry.tags.join(' · ')}]
                        </span>
                      )}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>

        {/* Right Column: Separated 6+6 Combat Stats Editor - Hidden in Story Mode */}
        {!isStoryMode && (
          <div className="lg:col-span-5 xl:col-span-4 min-w-0 bg-[#FAF6EC] border border-[#CFC3AA] rounded-[4px] p-3 shadow-[0_2px_8px_rgba(36,31,24,0.04)]">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 mb-3 border-b border-[#CFC3AA]">
              <div className="flex items-center gap-2 min-w-0">
                <Swords className="w-3.5 h-3.5 text-gold shrink-0" />
                <h3 className="text-xs font-semibold text-[#241F18] truncate">
                  Chỉ số chiến đấu{' '}
                  <span className="font-normal text-[#5B5244]">· Lv.1 + 360đ</span>
                </h3>
                {isLocked && (
                  <span className="text-[11px] font-medium text-[#A83232] shrink-0">· Khóa</span>
                )}
              </div>
              <div className="flex items-center gap-1 bg-[#ECE5D5] p-0.5 border border-[#CFC3AA] rounded-[3px] shrink-0">
                <button
                  type="button"
                  onClick={() => setStatsEditSide('player')}
                  className={`px-2.5 py-0.5 text-[11px] font-medium rounded-[2px] cursor-pointer whitespace-nowrap ${
                    statsEditSide === 'player'
                      ? 'bg-[#2D6340] text-[#FAF6EC]'
                      : 'text-[#5B5244] hover:text-[#241F18]'
                  }`}
                >
                  Phe ta
                </button>
                <button
                  type="button"
                  onClick={() => setStatsEditSide('enemy')}
                  className={`px-2.5 py-0.5 text-[11px] font-medium rounded-[2px] cursor-pointer whitespace-nowrap ${
                    statsEditSide === 'enemy'
                      ? 'bg-[#A83232] text-[#FAF6EC]'
                      : 'text-[#5B5244] hover:text-[#241F18]'
                  }`}
                >
                  Đối thủ
                </button>
              </div>
            </div>

            {(() => {
              const eq = statsEditSide === 'player' ? playerEquipBonuses : bossEquipBonuses;
              if (!eq || (!eq.weapon && !eq.helm && !eq.ring && !eq.necklace)) return null;
              return (
                <div className="mb-2.5 px-2 py-1.5 bg-[#F4EFE2] border border-[#CFC3AA] rounded-[3px] flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11px] text-[#5B5244]">
                  {eq.weapon && (
                    <span className="truncate">
                      Vũ khí:{' '}
                      <strong className="text-[#241F18]">
                        {eq.weapon.viName}
                        {eq.weaponEnhance > 0 ? ` +${eq.weaponEnhance}` : ''}
                      </strong>{' '}
                      <span className="font-mono-tab text-[#2D6340]">
                        (+{eq.atkMin}–{eq.atkMax})
                      </span>
                    </span>
                  )}
                  {eq.helm && (
                    <span className="truncate">
                      Mũ:{' '}
                      <strong className="text-[#241F18]">
                        {eq.helm.viName}
                        {eq.helmEnhance > 0 ? ` +${eq.helmEnhance}` : ''}
                      </strong>{' '}
                      <span className="font-mono-tab text-steel">(+{eq.armor} giáp)</span>
                    </span>
                  )}
                  {eq.ring && (
                    <span className="truncate">
                      Nhẫn:{' '}
                      <strong className="text-[#241F18]">
                        {eq.ring.viName}
                        {eq.ringEnhance > 0 ? ` +${eq.ringEnhance}` : ''}
                      </strong>{' '}
                      <span className="font-mono-tab text-gold">({eq.ringAffixes.length} dòng)</span>
                    </span>
                  )}
                  {eq.necklace && (
                    <span className="truncate">
                      Dây chuyền:{' '}
                      <strong className="text-[#241F18]">
                        {eq.necklace.viName}
                        {eq.necklaceEnhance > 0 ? ` +${eq.necklaceEnhance}` : ''}
                      </strong>{' '}
                      <span className="font-mono-tab text-gold">({eq.necklaceAffixes.length} dòng)</span>
                    </span>
                  )}
                </div>
              );
            })()}

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-2.5">
            {[
              { key: 'atkMin', label: 'Atk Min', step: 5, min: 10, max: 3000 },
              { key: 'atkMax', label: 'Atk Max', step: 5, min: 10, max: 3000 },
              { key: 'speedSec', label: 'Tốc đánh (s)', step: 0.1, min: 1.5, max: 10 },
              { key: 'maxHp', label: 'Sinh lực (HP)', step: 100, min: 500, max: 50000 },
              { key: 'maxChakra', label: 'Nguyên lực', step: 50, min: 100, max: 10000 },
              { key: 'armor', label: 'Giáp (Armor)', step: 10, min: 0, max: 2000 },
              { key: 'armorBreak', label: 'Phá giáp', step: 5, min: 0, max: 1500 },
              { key: 'dodgePct', label: rules.usePointMode ? 'Né (điểm)' : 'Né (%)', step: 1, min: 0, max: rules.usePointMode ? 1200 : 80 },
              { key: 'hitPct', label: rules.usePointMode ? 'Chính xác (đ)' : 'Chính xác (%)', step: 1, min: 0, max: rules.usePointMode ? 1200 : 80 },
              { key: 'blockPct', label: rules.usePointMode ? 'Chặn (điểm)' : 'Chặn (%)', step: 1, min: 0, max: rules.usePointMode ? 1200 : 80 },
              { key: 'piercePct', label: rules.usePointMode ? 'Xuyên chặn (đ)' : 'Xuyên chặn (%)', step: 1, min: 0, max: rules.usePointMode ? 1200 : 80 },
              { key: 'critPct', label: rules.usePointMode ? 'Bạo kích (đ)' : 'Bạo kích (%)', step: 1, min: 0, max: rules.usePointMode ? 1200 : 90 },
              { key: 'antiCritPct', label: rules.usePointMode ? 'Kháng chí (đ)' : 'Kháng chí (%)', step: 1, min: 0, max: rules.usePointMode ? 1200 : 80 },
              { key: 'critDmgMult', label: 'ST Chí mạng (×)', step: 0.05, min: 1.2, max: 3.5 },
              { key: 'lifestealPct', label: 'Hút máu (%)', step: 1, min: 0, max: 40 },
              { key: 'regenPerAction', label: 'Hồi HP/lượt', step: 5, min: 0, max: 300 },
            ].map(({ key, label, step, min, max }) => (
              <label key={key} className="flex flex-col gap-1 text-[11px]">
                <span className="text-[#5B5244]">{label}</span>
                <input
                  type="number"
                  inputMode="decimal"
                  disabled={isLocked}
                  step={step}
                  min={min}
                  max={max}
                  value={editedStats[key as keyof BuildConfig['stats']]}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    if (!Number.isNaN(val)) {
                      updateEdited({ [key]: Math.max(min, Math.min(max, val)) });
                    }
                  }}
                  className="w-full px-2 py-1 font-mono-tab text-base sm:text-xs bg-[#F4EFE2] border border-[#CFC3AA] rounded-[3px] text-[#241F18] focus:border-gold focus:outline-none disabled:opacity-45"
                />
              </label>
            ))}
          </div>

          {/* Live effective Armor / ArmorBreak readout so users instantly see cap & impact */}
          {(() => {
            const targetArmor =
              statsEditSide === 'player'
                ? effectiveBossBuild.stats.armor
                : playerWithEquip.stats.armor;
            const myBreak = editedStats.armorBreak;
            const effArmor = Math.max(0, targetArmor - myBreak);
            const drPct = Math.min(
              rules.maxArmorDrPct,
              (effArmor / (effArmor + Math.max(1, rules.armorConstantK))) * 100
            );
            const baseDrPct = Math.min(
              rules.maxArmorDrPct,
              (targetArmor / (targetArmor + Math.max(1, rules.armorConstantK))) * 100
            );
            const wasted = Math.max(0, myBreak - targetArmor);
            const atkLabel = statsEditSide === 'player' ? 'Ta → Boss' : 'Boss → Ta';
            return (
              <div className="mt-2.5 pt-2 border-t border-[#CFC3AA]/80 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-tab text-[#5B5244]">
                <span className="inline-flex items-center gap-1.5">
                  <Shield className="w-3 h-3 text-steel" />
                  <span>
                    {atkLabel}: Giáp {targetArmor} − Phá giáp {myBreak} ={' '}
                    <strong className="text-[#241F18]">{effArmor}</strong> giáp thực (giảm{' '}
                    <strong className={drPct < baseDrPct ? 'text-[#2D6340]' : 'text-[#241F18]'}>
                      {drPct.toFixed(1)}%
                    </strong>{' '}
                    dmg, gốc {baseDrPct.toFixed(1)}%)
                  </span>
                  {wasted > 0 && (
                    <span className="text-gold font-semibold">· dư {wasted} phá giáp</span>
                  )}
                </span>
                <span>
                  Trần: Né {rules.maxDodgePct}% · Chặn {rules.maxBlockPct}% · Giáp {rules.maxArmorDrPct}%
                </span>
              </div>
            );
          })()}
          </div>
        )}
      </div>
    </div>
  );
};
