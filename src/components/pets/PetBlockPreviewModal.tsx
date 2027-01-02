import React, { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw, Shield, X } from 'lucide-react';
import { ENEMY_SPRITE_LIST, ENEMY_SPRITE_MAP, type EnemySpriteId } from '../../data/enemySprites';
import { PET_FORM_LABELS } from '../../data/pets';
import { PET_CLAN_ART, PetSprite } from '../../data/petIcons';
import type { ResolvedPetLoadout } from '../../types/pet';
import {
  EnemyFighter,
  EnemyMageBoltSvg,
  getEnemyMeleeTiming,
  isRangedBasicEnemy,
  type EnemyAttackPhase,
} from '../EnemyFighter';
import { PlayerSwordFighter } from '../PlayerSwordFighter';
import { PET_BLOCK_FX_CONFIG, PetBlockBarrierEffect } from './PetBlockEffect';

import arenaSkyBg from '../../assets/images/arena_sky_bg.jpg';
import arenaGroundBg from '../../assets/images/arena_ground_floor.jpg';

interface PetBlockPreviewModalProps {
  loadout: ResolvedPetLoadout;
  onClose: () => void;
}

export const PetBlockPreviewModal: React.FC<PetBlockPreviewModalProps> = ({
  loadout,
  onClose,
}) => {
  const [selectedEnemyId, setSelectedEnemyId] = useState<EnemySpriteId>('chibi_rival');
  const [slowMo, setSlowMo] = useState(false);
  const [blockSeq, setBlockSeq] = useState(0);
  const [showBarrier, setShowBarrier] = useState(false);
  const [showCallout, setShowCallout] = useState(false);
  const [enemyAttackPhase, setEnemyAttackPhase] = useState<EnemyAttackPhase>('idle');
  const [enemyActionSeq, setEnemyActionSeq] = useState(0);
  const [showMageBolt, setShowMageBolt] = useState(false);
  const [playerRecoilSeq, setPlayerRecoilSeq] = useState(0);
  const [playerRecoiling, setPlayerRecoiling] = useState(false);

  const timersRef = useRef<number[]>([]);

  const activeEnemySprite = ENEMY_SPRITE_MAP[selectedEnemyId];
  const enemyKind: 'human' | 'beast' = activeEnemySprite.isLarge ? 'beast' : 'human';
  const speedScale = slowMo ? 2 : 1;

  const isDeer = loadout.species.id === 'pet_reindeer';
  const basePetSize = loadout.form === 3 ? 57 : loadout.form === 2 ? 49 : 41;
  const petSpriteSize = isDeer ? Math.round(basePetSize * 1.12) : basePetSize;
  const clanArt = PET_CLAN_ART[loadout.species.category];

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const triggerPreview = useCallback(
    (overrideEnemyId?: EnemySpriteId, overrideSlowMo?: boolean) => {
      clearTimers();

      const enemyId = overrideEnemyId ?? selectedEnemyId;
      const sprite = ENEMY_SPRITE_MAP[enemyId];
      const scale = (overrideSlowMo ?? slowMo) ? 2 : 1;
      const ranged = isRangedBasicEnemy(enemyId);
      const meleeTiming = getEnemyMeleeTiming(enemyId);

      setShowBarrier(false);
      setShowCallout(false);
      setShowMageBolt(false);
      setPlayerRecoiling(false);
      setEnemyAttackPhase('idle');

      const windupMs = Math.round(meleeTiming.windupMs * scale);
      const strikeMs = Math.round(meleeTiming.strikeMs * scale);
      const returnMs = Math.round(meleeTiming.returnMs * scale);
      const impactDelayMs = ranged ? Math.round(320 * scale) : windupMs;
      const barrierDelayMs = Math.max(0, impactDelayMs - Math.round(60 * scale));
      const barrierDurationMs = Math.round(PET_BLOCK_FX_CONFIG.durationMs * scale);

      if (ranged) {
        setEnemyActionSeq((s) => s + 1);
        setEnemyAttackPhase('cast_stance');
        setShowMageBolt(true);
        const tBoltDone = window.setTimeout(() => setShowMageBolt(false), Math.round(420 * scale));
        const tEnemyIdle = window.setTimeout(() => setEnemyAttackPhase('idle'), Math.round(520 * scale));
        timersRef.current.push(tBoltDone, tEnemyIdle);
      } else {
        setEnemyActionSeq((s) => s + 1);
        setEnemyAttackPhase('melee_windup');

        const tStrike = window.setTimeout(() => {
          setEnemyActionSeq((s) => s + 1);
          setEnemyAttackPhase('melee_strike');
        }, windupMs);

        const tReturn = window.setTimeout(() => {
          setEnemyAttackPhase('melee_return');
        }, windupMs + strikeMs);

        const tIdle = window.setTimeout(() => {
          setEnemyAttackPhase('idle');
        }, windupMs + strikeMs + returnMs);

        timersRef.current.push(tStrike, tReturn, tIdle);
      }

      const tBarrier = window.setTimeout(() => {
        setBlockSeq((s) => s + 1);
        setShowBarrier(true);
      }, barrierDelayMs);

      const tImpact = window.setTimeout(() => {
        setShowCallout(true);
        setPlayerRecoilSeq((s) => s + 1);
        setPlayerRecoiling(true);
        const tRecoilOff = window.setTimeout(() => setPlayerRecoiling(false), 210);
        timersRef.current.push(tRecoilOff);
      }, impactDelayMs);

      const tBarrierEnd = window.setTimeout(() => {
        setShowBarrier(false);
      }, barrierDelayMs + barrierDurationMs + 80);

      const tCalloutEnd = window.setTimeout(() => {
        setShowCallout(false);
      }, impactDelayMs + 1050);

      timersRef.current.push(tBarrier, tImpact, tBarrierEnd, tCalloutEnd);
      void sprite;
    },
    [clearTimers, selectedEnemyId, slowMo],
  );

  useEffect(() => {
    const t = window.setTimeout(() => {
      triggerPreview();
    }, 60);
    return () => {
      window.clearTimeout(t);
      clearTimers();
    };
  }, [clearTimers, triggerPreview]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const eDashTranslateX =
    enemyAttackPhase === 'melee_strike'
      ? activeEnemySprite.isLarge
        ? 'translateX(-74%)'
        : 'translateX(-86%)'
      : enemyAttackPhase === 'melee_windup'
        ? 'translateX(6%)'
        : enemyAttackPhase === 'cast_stance'
          ? 'translateX(-10%)'
          : 'translateX(0%)';
  const enemyDashMs =
    enemyAttackPhase === 'melee_return'
      ? getEnemyMeleeTiming(activeEnemySprite.id).returnMs * speedScale
      : enemyAttackPhase === 'cast_stance'
        ? 160 * speedScale
        : getEnemyMeleeTiming(activeEnemySprite.id).windupMs * speedScale;
  const isEnemyAirborne =
    enemyAttackPhase === 'melee_strike' || enemyAttackPhase === 'melee_return';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Preview đỡ đòn linh thú ${loadout.formName}`}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#191510]/65 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[540px] border border-[#CBBFA5] bg-[#FAF6EC] rounded-[4px] shadow-[0_14px_38px_rgba(25,21,16,0.35)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 border-b border-[#CFC3AA] bg-[#F2ECE0]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="flex items-center justify-center w-9 h-9 rounded-[4px] shrink-0 overflow-hidden"
              style={{
                backgroundColor: clanArt.frameBg,
                border: `1px solid ${clanArt.border}`,
              }}
            >
              <PetSprite
                speciesId={loadout.species.id}
                category={loadout.species.category}
                form={loadout.form}
                name={loadout.formName}
                size={34}
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h3 className="font-display text-sm sm:text-base font-bold text-[#241F18] truncate">
                  {loadout.formName}
                </h3>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-1.5 py-0.5 rounded-[2px] border border-[#B84239]/35 bg-[#B84239]/10 text-[#B84239] whitespace-nowrap">
                  <Shield className="w-3 h-3" />
                  Đỡ Đòn
                </span>
              </div>
              <p className="text-[11px] text-[#5B5244] truncate">
                {PET_FORM_LABELS[loadout.form]} · Trợ Chiến Đỡ Đòn ({PET_BLOCK_FX_CONFIG.sealText})
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="p-1.5 text-[#5B5244] hover:text-[#241F18] hover:bg-[#E7DEC8] rounded-[2px] cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="relative overflow-hidden border-b border-[#CFC3AA] bg-[#E7E0CF]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              backgroundImage: `url(${arenaSkyBg})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center top',
              opacity: 0.72,
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[36%]"
            style={{
              backgroundImage: `url(${arenaGroundBg})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center bottom',
              opacity: 0.78,
            }}
          />

          <div className="relative px-4 sm:px-6 pt-5 pb-3">
            <div
              className={`relative grid grid-cols-2 items-end gap-3 px-1 ${
                enemyKind === 'human' ? 'h-[132px]' : 'h-[168px]'
              }`}
            >
              <div className="relative flex flex-col justify-end items-center h-full z-20">
                <div className="relative flex flex-col justify-end items-center w-full h-[110px]">
                  <div
                    className="pointer-events-none absolute left-1/2 -translate-x-1/2 z-[9] bottom-[24px]"
                    style={{ marginLeft: -44 }}
                  >
                    <div className="anim-pet-float flex flex-col items-center">
                      <PetSprite
                        speciesId={loadout.species.id}
                        category={loadout.species.category}
                        form={loadout.form}
                        name={loadout.formName}
                        size={petSpriteSize}
                      />
                      <div
                        aria-hidden="true"
                        className="w-7 h-[4px] mt-0.5 rounded-full bg-ink-950/32 blur-[3px]"
                      />
                    </div>
                  </div>

                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute left-1/2 bottom-0.5 -translate-x-1/2 w-[31px] h-[4px] rounded-full bg-ink-950/45 blur-[3px]"
                  />

                  <div
                    key={`prev-p-h-${playerRecoilSeq}`}
                    className={`relative z-10 flex items-end justify-center ${
                      playerRecoiling ? 'anim-hit-recoil-left' : ''
                    }`}
                  >
                    <PlayerSwordFighter
                      alt="Nhân vật phe ta"
                      attackPhase="idle"
                      slashSeq={0}
                      speedScale={speedScale}
                    />
                  </div>

                  {showCallout && (
                    <div
                      className="anim-float-callout absolute pointer-events-none flex flex-col items-center z-30"
                      style={{
                        left: 'calc(50% - 44px)',
                        bottom: 24 + petSpriteSize + 2,
                      }}
                    >
                      <span className="font-mono-tab text-base font-bold text-ink-950 drop-shadow-[0_1px_3px_rgba(250,245,233,0.95)] whitespace-nowrap">
                        ĐỠ -180
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="relative flex flex-col justify-end items-center h-full z-10">
                <div
                  className="anim-enemy-dash-layer relative w-full flex flex-col items-center justify-end z-10"
                  style={{
                    transform: eDashTranslateX,
                    transition: `transform ${enemyDashMs}ms cubic-bezier(0.22, 1, 0.36, 1)`,
                  }}
                >
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute left-1/2 bottom-0.5 -translate-x-1/2 rounded-full bg-ink-950/45 blur-[3px] transition-opacity duration-150 ${activeEnemySprite.shadowClass} ${
                      isEnemyAirborne ? 'anim-player-leap-shadow' : ''
                    }`}
                    style={isEnemyAirborne ? { animationDuration: `${enemyDashMs}ms` } : undefined}
                  />

                  <EnemyFighter
                    sprite={activeEnemySprite}
                    alt={activeEnemySprite.label}
                    attackPhase={enemyAttackPhase}
                    actionSeq={enemyActionSeq}
                    isHiddenBySub={false}
                  />
                </div>

                {showMageBolt && (
                  <div
                    aria-hidden="true"
                    className="anim-enemy-mage-bolt pointer-events-none absolute right-[58%] bottom-[42px] w-[180%] flex justify-end z-[24]"
                    style={{ animationDuration: `${Math.round(400 * speedScale)}ms` }}
                  >
                    <EnemyMageBoltSvg />
                  </div>
                )}
              </div>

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
                {showBarrier && (
                  <PetBlockBarrierEffect
                    key={`pet-blk-prev-${blockSeq}`}
                    side="player"
                    speedScale={speedScale}
                  />
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="p-3.5 space-y-3 bg-[#FAF6EC]">
          <p className="text-xs text-[#3A3227] leading-relaxed">
            Linh thú đứng nguyên vị trí và dựng kết giới Bát Quái thủy mặc cùng ấn triện đỏ &ldquo;
            {PET_BLOCK_FX_CONFIG.sealText}&rdquo; để đỡ đòn giúp chủ nhân.
          </p>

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

            <div className="flex flex-wrap items-center gap-1 border border-[#CFC3AA] bg-[#ECE5D5] p-0.5 rounded-[3px]">
              {ENEMY_SPRITE_LIST.map((sp) => (
                <button
                  key={sp.id}
                  type="button"
                  onClick={() => {
                    setSelectedEnemyId(sp.id);
                    triggerPreview(sp.id);
                  }}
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
  );
};
