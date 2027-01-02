import React, { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw, X } from 'lucide-react';
import type { SkillDefinition } from '../types/game';
import { CATEGORY_META } from '../data/skills';
import { SkillIcon } from '../data/skillIcons';
import { ENEMY_SPRITE_LIST, ENEMY_SPRITE_MAP, type EnemySpriteId } from '../data/enemySprites';
import {
  PlayerAttackPhase,
  PlayerSwordFighter,
  resolvePlayerSkillAction,
  ShunpoLeaveSmokeEffect,
} from './PlayerSwordFighter';
import {
  ActiveSkillEffect,
  FrozenIceMark,
  IceShatterEffect,
  SKILL_EFFECT_META,
  SkillEffectLayer,
  StickyClayMark,
  StunStarsMark,
  ThunderCloudMark,
} from './SkillEffects';

import arenaSkyBg from '../assets/images/arena_sky_bg.jpg';
import arenaGroundBg from '../assets/images/arena_ground_floor.jpg';

interface SkillEffectPreviewModalProps {
  skill: SkillDefinition;
  onClose: () => void;
}

export const SkillEffectPreviewModal: React.FC<SkillEffectPreviewModalProps> = ({
  skill,
  onClose,
}) => {
  const meta = SKILL_EFFECT_META[skill.id];
  const [selectedEnemyId, setSelectedEnemyId] = useState<EnemySpriteId>('chibi_rival');
  const activeEnemySprite = ENEMY_SPRITE_MAP[selectedEnemyId];
  const enemyKind: 'human' | 'beast' = activeEnemySprite.isLarge ? 'beast' : 'human';
  const [casterSide, setCasterSide] = useState<'player' | 'enemy'>('player');
  const [slowMo, setSlowMo] = useState(false);
  const [effects, setEffects] = useState<ActiveSkillEffect[]>([]);
  const [showSampleCallout, setShowSampleCallout] = useState(false);
  const [cloudStrikeSeq, setCloudStrikeSeq] = useState(0);
  const [previewFrozen, setPreviewFrozen] = useState(false);
  const [previewIceShatter, setPreviewIceShatter] = useState(0);
  const [previewClayHeld, setPreviewClayHeld] = useState(false);
  const [previewStunned, setPreviewStunned] = useState(false);
  const [playerActionPhase, setPlayerActionPhase] = useState<PlayerAttackPhase>('idle');
  const [playerActionSeq, setPlayerActionSeq] = useState(0);
  const [shunpoSmokeSeq, setShunpoSmokeSeq] = useState(0);
  const [showShunpoSmoke, setShowShunpoSmoke] = useState(false);
  const seqRef = useRef(0);
  const timersRef = useRef<number[]>([]);

  const speedScale = slowMo ? 2 : 1;
  const durationMs = (meta?.durationMs ?? 840) * speedScale;

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const triggerPreview = useCallback(
    (overrideCaster?: 'player' | 'enemy', overrideSlowMo?: boolean) => {
      clearTimers();
      seqRef.current += 1;
      const nextId = seqRef.current;
      const useCaster = overrideCaster ?? casterSide;
      const useScale = (overrideSlowMo ?? slowMo) ? 2 : 1;
      const dur = (meta?.durationMs ?? 840) * useScale;

      setShowSampleCallout(false);
      setPreviewFrozen(false);
      setPreviewClayHeld(false);
      setPreviewStunned(false);
      setShowShunpoSmoke(false);
      setPlayerActionPhase('idle');
      if (skill.id === 'flying_thunder_god') {
        setCloudStrikeSeq((s) => s + 1);
      }

      const action = useCaster === 'player' ? resolvePlayerSkillAction(skill.id) : null;

      if (skill.id === 'balsam' && useCaster === 'player') {
        const palmMs = Math.round(520 * useScale);
        const launchAt = Math.round(140 * useScale);
        setPlayerActionSeq((s) => s + 1);
        setPlayerActionPhase('palm_push');
        const tLaunch = window.setTimeout(() => {
          setEffects([
            {
              id: nextId,
              skillId: skill.id,
              casterSide: useCaster,
              expiresAt: Date.now() + dur + 80,
            },
          ]);
        }, launchAt);
        const tIdle = window.setTimeout(() => setPlayerActionPhase('idle'), palmMs);
        const hitTimer = window.setTimeout(() => setShowSampleCallout(true), launchAt + Math.round(dur * 0.56));
        const clearCalloutTimer = window.setTimeout(() => setShowSampleCallout(false), launchAt + Math.round(dur * 0.56) + 1050);
        const endTimer = window.setTimeout(() => setEffects((prev) => prev.filter((fx) => fx.id !== nextId)), launchAt + dur + 120);
        timersRef.current.push(tLaunch, tIdle, hitTimer, clearCalloutTimer, endTimer);
        return;
      }

      if (skill.id === 'detonating_clay') {
        // Play Mark animation (blink_out -> behind-enemy blink_in -> palm -> blink_in home), then detonate
        const vanishMs = Math.round(260 * useScale);
        const appearMs = Math.round(200 * useScale);
        const palmMs = Math.round(440 * useScale);
        const returnMs = Math.round(200 * useScale);
        const smokeDurMs = Math.round(620 * useScale);
        const markAtMs = vanishMs + appearMs + Math.round(palmMs * 0.58);
        const holdMs =
          useCaster === 'player'
            ? vanishMs + appearMs + palmMs + returnMs + Math.round(1050 * useScale)
            : Math.round(1350 * useScale);

        if (useCaster === 'player') {
          setPlayerActionSeq((s) => s + 1);
          setPlayerActionPhase('mark_vanish');
          const tSmoke = window.setTimeout(() => {
            setShunpoSmokeSeq((s) => s + 1);
            setShowShunpoSmoke(true);
          }, Math.round(120 * useScale));
          const tSmokeEnd = window.setTimeout(() => setShowShunpoSmoke(false), Math.round(120 * useScale) + smokeDurMs + 40);
          const tAppear = window.setTimeout(() => setPlayerActionPhase('mark_appear'), vanishMs);
          const tPalm = window.setTimeout(() => setPlayerActionPhase('mark_palm'), vanishMs + appearMs);
          const tPlaceClay = window.setTimeout(() => setPreviewClayHeld(true), markAtMs);
          const tReturn = window.setTimeout(() => setPlayerActionPhase('mark_return'), vanishMs + appearMs + palmMs);
          const tIdle = window.setTimeout(() => setPlayerActionPhase('idle'), vanishMs + appearMs + palmMs + returnMs);
          timersRef.current.push(tSmoke, tSmokeEnd, tAppear, tPalm, tPlaceClay, tReturn, tIdle);
        } else {
          setPreviewClayHeld(true);
        }

        const blastTimer = window.setTimeout(() => {
          setPreviewClayHeld(false);
          setEffects([
            {
              id: nextId,
              skillId: skill.id,
              casterSide: useCaster,
              expiresAt: Date.now() + dur + 80,
            },
          ]);
        }, holdMs);
        const hitTimer = window.setTimeout(() => {
          setShowSampleCallout(true);
        }, holdMs + Math.round(dur * 0.56));
        const clearCalloutTimer = window.setTimeout(() => {
          setShowSampleCallout(false);
        }, holdMs + Math.round(dur * 0.56) + 1050);
        const endTimer = window.setTimeout(() => {
          setEffects((prev) => prev.filter((fx) => fx.id !== nextId));
        }, holdMs + dur + 120);
        timersRef.current.push(blastTimer, hitTimer, clearCalloutTimer, endTimer);
        return;
      }

      let fxDelayMs = 0;
      if (action === 'seal_cast') {
        const holdMs = Math.round(860 * useScale);
        setPlayerActionSeq((s) => s + 1);
        setPlayerActionPhase('seal_cast');
        const tIdle = window.setTimeout(() => setPlayerActionPhase('idle'), holdMs);
        timersRef.current.push(tIdle);
      } else if (action === 'palm_push') {
        const palmMs = Math.round(540 * useScale);
        fxDelayMs = Math.round(140 * useScale);
        setPlayerActionSeq((s) => s + 1);
        setPlayerActionPhase('palm_push');
        const tIdle = window.setTimeout(() => setPlayerActionPhase('idle'), palmMs);
        timersRef.current.push(tIdle);
      } else if (action === 'dash_slash') {
        const vanishMs = Math.round(260 * useScale);
        const appearMs = Math.round(200 * useScale);
        const slashMs = Math.round(420 * useScale);
        const returnMs = Math.round(200 * useScale);
        const smokeDurMs = Math.round(620 * useScale);
        fxDelayMs = vanishMs + appearMs + Math.round(120 * useScale);
        setPlayerActionSeq((s) => s + 1);
        setPlayerActionPhase('leap');
        const tSmoke = window.setTimeout(() => {
          setShunpoSmokeSeq((s) => s + 1);
          setShowShunpoSmoke(true);
        }, Math.round(120 * useScale));
        const tSmokeEnd = window.setTimeout(() => setShowShunpoSmoke(false), Math.round(120 * useScale) + smokeDurMs + 40);
        const tAppear = window.setTimeout(() => setPlayerActionPhase('grip'), vanishMs);
        const tSlash = window.setTimeout(() => setPlayerActionPhase('slash'), vanishMs + appearMs);
        const tReturn = window.setTimeout(() => setPlayerActionPhase('return'), vanishMs + appearMs + slashMs);
        const tIdle = window.setTimeout(() => setPlayerActionPhase('idle'), vanishMs + appearMs + slashMs + returnMs);
        timersRef.current.push(tSmoke, tSmokeEnd, tAppear, tSlash, tReturn, tIdle);
      } else if (action === 'basic_slash') {
        const leapMs = Math.round(140 * useScale);
        const slashMs = Math.round(460 * useScale);
        const returnMs = Math.round(200 * useScale);
        fxDelayMs = leapMs + Math.round(160 * useScale);
        setPlayerActionSeq((s) => s + 1);
        setPlayerActionPhase('basic_leap');
        const tSlash = window.setTimeout(() => setPlayerActionPhase('basic_slash'), leapMs);
        const tReturn = window.setTimeout(() => setPlayerActionPhase('basic_return'), leapMs + slashMs);
        const tIdle = window.setTimeout(() => setPlayerActionPhase('idle'), leapMs + slashMs + returnMs);
        timersRef.current.push(tSlash, tReturn, tIdle);
      } else if (action === 'mark') {
        const vanishMs = Math.round(260 * useScale);
        const appearMs = Math.round(200 * useScale);
        const palmMs = Math.round(440 * useScale);
        const returnMs = Math.round(200 * useScale);
        const smokeDurMs = Math.round(620 * useScale);
        fxDelayMs = vanishMs + appearMs + Math.round(palmMs * 0.58);
        setPlayerActionSeq((s) => s + 1);
        setPlayerActionPhase('mark_vanish');
        const tSmoke = window.setTimeout(() => {
          setShunpoSmokeSeq((s) => s + 1);
          setShowShunpoSmoke(true);
        }, Math.round(120 * useScale));
        const tSmokeEnd = window.setTimeout(() => setShowShunpoSmoke(false), Math.round(120 * useScale) + smokeDurMs + 40);
        const tAppear = window.setTimeout(() => setPlayerActionPhase('mark_appear'), vanishMs);
        const tPalm = window.setTimeout(() => setPlayerActionPhase('mark_palm'), vanishMs + appearMs);
        const tReturn = window.setTimeout(() => setPlayerActionPhase('mark_return'), vanishMs + appearMs + palmMs);
        const tIdle = window.setTimeout(() => setPlayerActionPhase('idle'), vanishMs + appearMs + palmMs + returnMs);
        timersRef.current.push(tSmoke, tSmokeEnd, tAppear, tPalm, tReturn, tIdle);
      } else if (action === 'strength') {
        const palmMs = Math.round(620 * useScale);
        fxDelayMs = Math.round(120 * useScale);
        setPlayerActionSeq((s) => s + 1);
        setPlayerActionPhase('strength_slam');
        const tIdle = window.setTimeout(() => setPlayerActionPhase('idle'), palmMs);
        timersRef.current.push(tIdle);
      } else if (action === 'dash_palm') {
        const leapMs = Math.round(140 * useScale);
        const pushMs = Math.round(480 * useScale);
        const returnMs = Math.round(200 * useScale);
        fxDelayMs = leapMs + Math.round(140 * useScale);
        setPlayerActionSeq((s) => s + 1);
        setPlayerActionPhase('palm_leap');
        const tPush = window.setTimeout(() => setPlayerActionPhase('palm_dash_push'), leapMs);
        const tReturn = window.setTimeout(() => setPlayerActionPhase('palm_return'), leapMs + pushMs);
        const tIdle = window.setTimeout(() => setPlayerActionPhase('idle'), leapMs + pushMs + returnMs);
        timersRef.current.push(tPush, tReturn, tIdle);
      }

      if (fxDelayMs > 0) {
        const tLaunch = window.setTimeout(() => {
          setEffects([
            {
              id: nextId,
              skillId: skill.id,
              casterSide: useCaster,
              expiresAt: Date.now() + dur + 80,
            },
          ]);
        }, fxDelayMs);
        timersRef.current.push(tLaunch);
      } else {
        setEffects([
          {
            id: nextId,
            skillId: skill.id,
            casterSide: useCaster,
            expiresAt: Date.now() + dur + 80,
          },
        ]);
      }

      // Sample floating hit callout timed right after impact to verify readability
      const hitTimer = window.setTimeout(() => {
        setShowSampleCallout(true);
      }, fxDelayMs + Math.round(dur * 0.56));

      const clearCalloutTimer = window.setTimeout(() => {
        setShowSampleCallout(false);
      }, fxDelayMs + Math.round(dur * 0.56) + 1050);

      const endTimer = window.setTimeout(() => {
        setEffects((prev) => prev.filter((fx) => fx.id !== nextId));
      }, fxDelayMs + dur + 120);

      if (skill.id === 'crystal_blade') {
        const freezeStart = window.setTimeout(() => {
          setPreviewFrozen(true);
        }, Math.round(dur * 0.52));
        const freezeBreak = window.setTimeout(() => {
          setPreviewFrozen(false);
          setPreviewIceShatter((s) => s + 1);
        }, Math.round(dur * 0.52) + Math.round(1650 * useScale));
        timersRef.current.push(freezeStart, freezeBreak);
      }

      if (skill.id === 'great_strength') {
        const impactAt = fxDelayMs + Math.round(dur * 0.42);
        const stunStart = window.setTimeout(() => {
          setPreviewStunned(true);
        }, impactAt);
        const stunClear = window.setTimeout(() => {
          setPreviewStunned(false);
        }, impactAt + Math.round(1900 * useScale));
        timersRef.current.push(stunStart, stunClear);
      }

      timersRef.current.push(hitTimer, clearCalloutTimer, endTimer);
    },
    [casterSide, clearTimers, meta?.durationMs, meta?.targetMode, skill.id, slowMo]
  );

  // Auto-play on mount
  useEffect(() => {
    triggerPreview();
    return () => clearTimers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [skill.id]);

  // Esc to close
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const catMeta = CATEGORY_META[skill.category];
  const isSelfSkill = meta?.targetMode === 'self';
  const targetIsPlayer = isSelfSkill ? casterSide === 'player' : casterSide === 'enemy';
  const hasDirectDmg = !isSelfSkill && (skill.raw.dmgPct > 0 || skill.raw.hpPctDmg > 0);
  const sampleDmg = hasDirectDmg ? Math.max(40, skill.raw.dmgPct || 100) : 0;
  const sampleCalloutLabel = isSelfSkill
    ? skill.raw.healPct > 0
      ? `+${skill.raw.healPct}% HP`
      : meta?.sampleTag || 'Kích hoạt'
    : hasDirectDmg
      ? `-${sampleDmg}${meta?.sampleTag ? ` · ${meta.sampleTag}` : ''}`
      : meta?.sampleTag || 'Trúng đòn';

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-[#241F18]/55 backdrop-blur-[2px] p-3 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Preview hiệu ứng ${skill.viName}`}
    >
      <div
        className="w-full max-w-[640px] bg-[#FAF6EC] border border-gold/65 rounded-[4px] shadow-[0_24px_60px_rgba(36,31,24,0.35)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-4 py-3 border-b border-[#CFC3AA] bg-[#EFE9DA]">
          <div className="flex items-center gap-2.5 min-w-0">
            <SkillIcon
              id={skill.id}
              name={skill.viName}
              category={skill.category}
              size={36}
              className="shrink-0"
            />
            <div className="min-w-0">
              <h3 className="font-display text-lg font-bold text-[#241F18] leading-tight truncate">
                Preview: {skill.viName}
              </h3>
              <p className="text-[11px] text-[#5B5244] mt-0.5">
                {skill.name} ·{' '}
                <span style={{ color: catMeta.inkColor }} className="font-semibold">{catMeta.label}</span>
                <span className="font-mono-tab"> · {durationMs}ms</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng preview hiệu ứng"
            className="p-1 text-[#5B5244] hover:text-[#241F18] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Live Duel Stage matching ArenaView warm sunset parchment theme */}
        <div className="relative bg-paper-canvas border-b border-[#B3A180] overflow-hidden">
          <div className="absolute inset-x-0 top-0 bottom-[65px] overflow-hidden pointer-events-none">
            <img
              src={arenaSkyBg}
              alt="Bối cảnh núi thủy mặc preview"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-bottom opacity-100"
            />
          </div>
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

          <div className="relative z-10 p-3 pb-3 flex flex-col gap-2">
            {/* Compact Mock HP Bars (verifies FX never overlaps top bars) */}
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
              <div className="space-y-1">
                <div className="flex items-baseline justify-between text-[11px]">
                  <span className="font-display font-bold text-ink-950">Phe ta</span>
                  <span className="font-mono-tab font-semibold text-[#254738]">
                    {targetIsPlayer && showSampleCallout && !isSelfSkill
                      ? `${1000 - sampleDmg}/1000`
                      : '1000/1000'}
                  </span>
                </div>
                <div className="h-2 bg-paper-card/90 border border-[#9E8D70] rounded-[1px] overflow-hidden">
                  <div
                    className="h-full bg-jade transition-transform duration-150 origin-left"
                    style={{
                      transform: `scaleX(${
                        targetIsPlayer && showSampleCallout && !isSelfSkill
                          ? (1000 - sampleDmg) / 1000
                          : 1
                      })`,
                    }}
                  />
                </div>
              </div>
              <span className="text-[10px] font-mono-tab font-medium text-ink-800 px-2 py-0.5 bg-paper-card/90 border border-[#B3A180] rounded-[2px]">
                {slowMo ? '0.5×' : '1×'}
              </span>
              <div className="space-y-1">
                <div className="flex items-baseline justify-between text-[11px]">
                  <span className="font-mono-tab font-semibold text-[#9E322B]">
                    {!targetIsPlayer && showSampleCallout && !isSelfSkill
                      ? `${1000 - sampleDmg}/1000`
                      : '1000/1000'}
                  </span>
                  <span className="font-display font-bold text-ink-950">
                    {activeEnemySprite.label}
                  </span>
                </div>
                <div className="h-2 bg-paper-card/90 border border-[#9E8D70] rounded-[1px] overflow-hidden">
                  <div
                    className="h-full bg-crimson transition-transform duration-150 origin-right"
                    style={{
                      transform: `scaleX(${
                        !targetIsPlayer && showSampleCallout && !isSelfSkill
                          ? (1000 - sampleDmg) / 1000
                          : 1
                      })`,
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Duel Stage */}
            <div
              className={`relative grid grid-cols-2 items-end gap-3 px-1 ${
                enemyKind === 'human' ? 'h-[132px]' : 'h-[168px]'
              }`}
            >
              {/* Player sprite */}
              <div className="relative flex flex-col justify-end items-center h-full z-20">
                <div className="relative flex flex-col justify-end items-center w-full h-[110px]">
                  {showShunpoSmoke && (
                    <ShunpoLeaveSmokeEffect
                      key={`prev-shunpo-sm-${shunpoSmokeSeq}`}
                      speedScale={speedScale}
                    />
                  )}
                  {(() => {
                    const behindEnemyX = enemyKind === 'beast'
                      ? 'translateX(calc(100% + 12px + 62px))'
                      : 'translateX(calc(100% + 12px + 48px))';
                    const dashTranslateX =
                      playerActionPhase === 'grip' ||
                      playerActionPhase === 'slash' ||
                      playerActionPhase === 'mark_appear' ||
                      playerActionPhase === 'mark_palm'
                        ? behindEnemyX
                        : playerActionPhase === 'basic_leap' || playerActionPhase === 'basic_slash'
                          ? 'translateX(94%)'
                          : playerActionPhase === 'palm_leap' || playerActionPhase === 'palm_dash_push'
                            ? 'translateX(94%)'
                            : 'translateX(0%)';
                    const isInstantTeleport =
                      playerActionPhase === 'grip' ||
                      playerActionPhase === 'slash' ||
                      playerActionPhase === 'return' ||
                      playerActionPhase === 'mark_appear' ||
                      playerActionPhase === 'mark_palm' ||
                      playerActionPhase === 'mark_return';
                    const dashMs =
                      playerActionPhase === 'palm_return' || playerActionPhase === 'basic_return'
                        ? Math.round(200 * speedScale)
                        : Math.round(140 * speedScale);
                    const isAirborne =
                      playerActionPhase === 'basic_leap' ||
                      playerActionPhase === 'basic_return' ||
                      playerActionPhase === 'palm_leap' ||
                      playerActionPhase === 'palm_return';
                    const isVanishedInSmoke = false;
                    const pSub = effects.find((fx) => fx.skillId === 'substitution' && fx.casterSide === 'player');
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
                        <div
                          key={`pm-sh-${playerActionPhase}-${playerActionSeq}`}
                          aria-hidden="true"
                          className={`pointer-events-none absolute left-1/2 bottom-0.5 -translate-x-1/2 w-[31px] h-[4px] rounded-full bg-ink-950/45 blur-[3px] transition-opacity duration-150 ${
                            isAirborne ? 'anim-player-leap-shadow' : ''
                          } ${isVanishedInSmoke ? 'opacity-0' : ''}`}
                          style={isAirborne ? { animationDuration: `${dashMs}ms` } : undefined}
                        />
                        <div className="relative z-10 flex items-end justify-center">
                          <PlayerSwordFighter
                            alt="Nhân vật phe ta"
                            attackPhase={playerActionPhase}
                            slashSeq={playerActionSeq}
                            speedScale={speedScale}
                            isHiddenBySub={Boolean(pSub)}
                            subKey={pSub ? `p-sub-${pSub.id}` : 'p-idle'}
                            subDurationMs={(SKILL_EFFECT_META.substitution?.durationMs ?? 920) * speedScale}
                          />
                        </div>
                      </div>
                    );
                  })()}
                </div>
                {targetIsPlayer && showSampleCallout && (
                  <div className="anim-float-callout absolute left-1/2 top-4 pointer-events-none flex flex-col items-center z-20">
                    <span
                      className={`font-mono-tab text-base font-bold drop-shadow-[0_1px_3px_rgba(250,245,233,0.95)] ${
                        isSelfSkill ? 'text-gold' : 'text-ink-950'
                      }`}
                    >
                      {sampleCalloutLabel}
                    </span>
                  </div>
                )}
              </div>

              {/* Enemy sprite */}
              <div className="relative flex flex-col justify-end items-center h-full z-10">
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute left-1/2 bottom-0.5 -translate-x-1/2 rounded-full bg-ink-950/45 blur-[3px] ${activeEnemySprite.shadowClass}`}
                />
                {(() => {
                  const eSub = effects.find((fx) => fx.skillId === 'substitution' && fx.casterSide === 'enemy');
                  return (
                    <img
                      key={eSub ? `e-sub-${eSub.id}` : `e-idle-${activeEnemySprite.id}`}
                      src={activeEnemySprite.src}
                      alt={activeEnemySprite.label}
                      draggable={false}
                      className={`relative z-10 ${activeEnemySprite.stageClass}`}
                      style={
                        eSub
                          ? {
                              animationName: 'sub-sprite-hide',
                              animationDuration: `${(SKILL_EFFECT_META.substitution?.durationMs ?? 920) * speedScale}ms`,
                              animationTimingFunction: 'linear',
                              animationFillMode: 'both',
                            }
                          : undefined
                      }
                    />
                  );
                })()}
                {!targetIsPlayer && showSampleCallout && (
                  <div className="anim-float-callout absolute left-1/2 top-4 pointer-events-none flex flex-col items-center z-20">
                    <span
                      className={`font-mono-tab text-base font-bold drop-shadow-[0_1px_3px_rgba(250,245,233,0.95)] ${
                        isSelfSkill ? 'text-gold' : 'text-crimson'
                      }`}
                    >
                      {sampleCalloutLabel}
                    </span>
                  </div>
                )}
              </div>

              {/* Unified 0.7x-scaled FX & Status Marks layer matching 0.7x sprites on mobile and web */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 bottom-0 overflow-visible z-[22]"
                style={{
                  width: '142.8571%',
                  height: enemyKind === 'human' ? '186px' : '238px',
                  transform: 'translateX(-50%) scale(0.7)',
                  transformOrigin: 'bottom center',
                }}
              >
                {/* Persistent gliding storm cloud for Phi Lôi Thần preview */}
                {skill.id === 'flying_thunder_god' && (
                  <ThunderCloudMark
                    ownerSide={casterSide}
                    initialSide={casterSide === 'player' ? 'enemy' : 'player'}
                    targetSide={casterSide === 'player' ? 'enemy' : 'player'}
                    strikeSeq={cloudStrikeSeq}
                    enemyKind={enemyKind}
                    speedScale={speedScale}
                    delayStrikeMs={Math.round((casterSide === 'player' ? 880 : 240) * speedScale)}
                  />
                )}

                {/* Persistent torso-centered analog clock timer for Đất Sét Nổ preview */}
                {skill.id === 'detonating_clay' && previewClayHeld && (
                  <StickyClayMark
                    side={casterSide === 'player' ? 'enemy' : 'player'}
                    enemyKind={enemyKind}
                    drainDurationMs={Math.round(
                      (casterSide === 'player' ? 520 * 0.36 + 220 + 1050 : 1350) * speedScale,
                    )}
                    loopHand={false}
                  />
                )}

                {/* Persistent frozen ice prism & shatter for Băng Tinh Kiếm preview */}
                {skill.id === 'crystal_blade' && previewFrozen && (
                  <FrozenIceMark
                    side={casterSide === 'player' ? 'enemy' : 'player'}
                    enemyKind={enemyKind}
                  />
                )}
                {skill.id === 'crystal_blade' && previewIceShatter > 0 && !previewFrozen && (
                  <IceShatterEffect
                    key={`prev-ice-sh-${previewIceShatter}`}
                    side={casterSide === 'player' ? 'enemy' : 'player'}
                    enemyKind={enemyKind}
                    speedScale={speedScale}
                  />
                )}

                {/* 2 circling dizzy stars above target head for Quái Lực preview */}
                {skill.id === 'great_strength' && previewStunned && (
                  <StunStarsMark
                    side={casterSide === 'player' ? 'enemy' : 'player'}
                    enemyKind={enemyKind}
                  />
                )}

                {/* Active skill visual effect layer (above sprites, below damage callouts) */}
                <SkillEffectLayer
                  effects={effects}
                  enemyKind={enemyKind}
                  speedScale={speedScale}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Description & Preview Controls */}
        <div className="p-3.5 space-y-3 bg-[#FAF6EC]">
          {meta?.note && (
            <p className="text-xs text-[#3A3227] leading-relaxed">{meta.note}</p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => triggerPreview()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-gold text-[#FAF6EC] hover:bg-gold-hover rounded-[3px] cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Chạy lại
              </button>

              <button
                type="button"
                onClick={() => {
                  const next = !slowMo;
                  setSlowMo(next);
                  triggerPreview(undefined, next);
                }}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-[3px] border cursor-pointer whitespace-nowrap transition-colors ${
                  slowMo
                    ? 'border-gold bg-gold/12 text-gold font-semibold'
                    : 'border-[#CFC3AA] bg-[#F4EFE2] text-[#5B5244] hover:text-[#241F18]'
                }`}
              >
                {slowMo ? 'Chậm 0.5×' : 'Thường 1×'}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <div className="flex items-center border border-[#CFC3AA] bg-[#ECE5D5] p-0.5 rounded-[3px]">
                <button
                  type="button"
                  onClick={() => {
                    setCasterSide('player');
                    triggerPreview('player');
                  }}
                  className={`px-2 py-1 text-[11px] font-medium rounded-[2px] cursor-pointer whitespace-nowrap transition-colors ${
                    casterSide === 'player'
                      ? 'bg-[#2D6340] text-[#FAF6EC]'
                      : 'text-[#5B5244] hover:text-[#241F18]'
                  }`}
                >
                  Phe ta
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCasterSide('enemy');
                    triggerPreview('enemy');
                  }}
                  className={`px-2 py-1 text-[11px] font-medium rounded-[2px] cursor-pointer whitespace-nowrap transition-colors ${
                    casterSide === 'enemy'
                      ? 'bg-[#A83232] text-[#FAF6EC]'
                      : 'text-[#5B5244] hover:text-[#241F18]'
                  }`}
                >
                  Đối thủ
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1 border border-[#CFC3AA] bg-[#ECE5D5] p-0.5 rounded-[3px]">
                {ENEMY_SPRITE_LIST.map((sp) => (
                  <button
                    key={sp.id}
                    type="button"
                    onClick={() => setSelectedEnemyId(sp.id)}
                    className={`px-2 py-1 text-[11px] font-medium rounded-[2px] cursor-pointer whitespace-nowrap transition-colors ${
                      selectedEnemyId === sp.id
                        ? 'bg-[#FAF6EC] text-[#241F18] font-semibold shadow-sm'
                        : 'text-[#5B5244] hover:text-[#241F18]'
                    }`}
                  >
                    {sp.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
