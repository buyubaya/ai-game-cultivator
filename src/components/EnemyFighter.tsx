import React from 'react';
import type { EnemySpriteId, EnemySpriteMeta } from '../data/enemySprites';

export type EnemyAttackPhase =
  | 'idle'
  | 'melee_windup'
  | 'melee_strike'
  | 'melee_return'
  | 'shunpo_coil'
  | 'shunpo_dash'
  | 'shunpo_strike'
  | 'shunpo_return'
  | 'cast_stance';

export type EnemySkillAction = 'melee_lunge' | 'shunpo_slash' | 'ranged_cast';

export const ENEMY_SHUNPO_SKILLS = new Set<string>(['assasinate']);

export const ENEMY_MELEE_SKILLS = new Set<string>([
  'great_strength',
  'lotus_skill',
  'eight_trigram_palm',
  'chakra_blade',
  'chidori',
  'quickstep',
]);

export const ENEMY_PALM_SKILLS = new Set<string>([
  'great_strength',
  'lotus_skill',
  'eight_trigram_palm',
  'chidori',
  'quickstep',
  'balsam',
  'gale_palm',
  'rasengan',
  'giant_waterfall',
  'bomb',
  'water_colliding_wave',
]);

export const ENEMY_CAST_SKILLS = new Set<string>([
  'fireball',
  'balsam',
  'bloodboil',
  'sunset',
  'mist_hide',
  'giant_waterfall',
  'crystal_blade',
  'prayer',
  'great_mud_river',
  'detonating_clay',
  'earth_prison',
  'mud_wall',
  'thunderfall',
  'static_field',
  'flying_thunder_god',
  'windstorm_array',
  'gale_palm',
  'rasengan',
  'eight_inner_gates',
  'puppet',
  'bomb',
  'liquor',
  'snared',
  'tailed_beast_heart',
  'cursed_seal',
  'five_element_seal',
  'dead_demon_seal',
  'sexy_technique',
  'death_mirage',
  'mystical_palm',
  'pre_healing',
  'creation_rebirth',
  'amaterasu',
  'water_colliding_wave',
  'izanagi',
]);

/** Per-animation 8-frame horizontal strips for Hắc Tu (2048x256, foot baseline y=232, facing LEFT). */
const HAC_TU_SHEET_COLS = 8;
const HAC_TU_FRAME_PX = 96; // Standing height ~78px, matched to static enemy_chibi_rival_cutout.png (h-[80px])
const HAC_TU_FOOT_BOTTOM_PX = -9; // (256 - 232) * (96 / 256) = 9px transparent margin below boots

type HacTuAnimKey = 'attack' | 'cast' | 'palm' | 'blink_out' | 'blink_in';

const HAC_TU_ANIM_SRCS: Record<HacTuAnimKey, string> = {
  attack: '/assets/sprites/enemies/hac_tu/attack.png',
  cast: '/assets/sprites/enemies/hac_tu/cast.png',
  palm: '/assets/sprites/enemies/hac_tu/palm.png',
  blink_out: '/assets/sprites/enemies/hac_tu/blink_out.png',
  blink_in: '/assets/sprites/enemies/hac_tu/blink_in.png',
};

let hacTuStripsPreloaded = false;
function preloadHacTuStrips() {
  if (hacTuStripsPreloaded || typeof Image === 'undefined') return;
  hacTuStripsPreloaded = true;
  for (const src of Object.values(HAC_TU_ANIM_SRCS)) {
    const img = new Image();
    img.src = src;
  }
}

interface HacTuStripProps {
  alt: string;
  src: string;
  durationMs: number;
  staticFrame?: number;
  style?: React.CSSProperties;
}

const HacTuStripFrame: React.FC<HacTuStripProps> = ({
  alt,
  src,
  durationMs,
  staticFrame,
  style,
}) => {
  const animStyle: React.CSSProperties =
    staticFrame !== undefined
      ? { transform: `translate3d(-${staticFrame * 12.5}%, 0, 0)` }
      : {
          animationName: 'sprite-play-8',
          animationDuration: `${durationMs}ms`,
          animationTimingFunction: 'step-end',
          animationIterationCount: 1,
          animationFillMode: 'both',
        };

  return (
    <div
      className="relative overflow-hidden pointer-events-none select-none"
      style={{
        width: HAC_TU_FRAME_PX,
        height: HAC_TU_FRAME_PX,
        ...style,
      }}
    >
      <img
        src={src}
        alt={alt}
        draggable={false}
        className="absolute left-0 top-0 max-w-none select-none"
        style={{
          width: HAC_TU_FRAME_PX * HAC_TU_SHEET_COLS,
          height: HAC_TU_FRAME_PX,
          willChange: 'transform',
          ...animStyle,
        }}
      />
    </div>
  );
};

export function resolveEnemySkillAction(skillId?: string | null): EnemySkillAction | null {
  if (!skillId) return null;
  if (ENEMY_SHUNPO_SKILLS.has(skillId)) return 'shunpo_slash';
  if (ENEMY_MELEE_SKILLS.has(skillId)) return 'melee_lunge';
  if (ENEMY_CAST_SKILLS.has(skillId)) return 'ranged_cast';
  return null;
}

/**
 * Custom directional strike arc tailored to each enemy sprite silhouette:
 * - spirit_tiger / dragon_demon: crimson triple claw rend sweeping leftward
 * - stone_golem: heavy earthen-gold fist shockwave
 * - spear_guard: sharp piercing lance thrust + shock ring
 * - dao_swordsman / elder_mage: sweeping crimson-ink blade/palm crescent
 */
function EnemyStrikeArcSvg({ spriteId }: { spriteId: EnemySpriteId }) {
  if (spriteId === 'spirit_tiger' || spriteId === 'dragon_demon') {
    return (
      <svg
        viewBox="0 0 88 84"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-[56px] h-[54px] overflow-visible drop-shadow-[0_0_8px_rgba(184,66,57,0.75)]"
      >
        <path
          d="M 74 14 Q 34 28 8 56"
          stroke="#241F18"
          strokeWidth="5"
          strokeLinecap="round"
          strokeOpacity="0.45"
        />
        <path
          d="M 74 14 Q 34 28 8 56"
          stroke="#B84239"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M 80 30 Q 38 42 12 68"
          stroke="#FAF5E9"
          strokeWidth="3.8"
          strokeLinecap="round"
        />
        <path
          d="M 80 30 Q 38 42 12 68"
          stroke="#DF6B61"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M 76 46 Q 42 54 18 76"
          stroke="#B84239"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <circle cx="14" cy="54" r="2.2" fill="#FAF5E9" />
        <circle cx="22" cy="70" r="1.8" fill="#E6C574" />
      </svg>
    );
  }

  if (spriteId === 'stone_golem') {
    return (
      <svg
        viewBox="0 0 84 84"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-[54px] h-[54px] overflow-visible drop-shadow-[0_0_8px_rgba(138,99,11,0.65)]"
      >
        <path
          d="M 58 10 Q 16 42 54 74"
          stroke="#241F18"
          strokeWidth="6"
          strokeLinecap="round"
          strokeOpacity="0.5"
        />
        <path
          d="M 56 12 Q 18 42 52 72"
          stroke="#C29A4E"
          strokeWidth="3.4"
          strokeLinecap="round"
        />
        <path
          d="M 42 20 Q 12 42 38 64"
          stroke="#FAF5E9"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <circle cx="16" cy="42" r="3" fill="#FAF5E9" />
        <circle cx="26" cy="24" r="2" fill="#C29A4E" />
        <circle cx="26" cy="60" r="2" fill="#C29A4E" />
      </svg>
    );
  }

  if (spriteId === 'spear_guard') {
    return (
      <svg
        viewBox="0 0 96 60"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-[62px] h-[38px] overflow-visible drop-shadow-[0_0_7px_rgba(184,66,57,0.7)]"
      >
        <path d="M 88 30 L 8 30" stroke="#FAF5E9" strokeWidth="4.2" strokeLinecap="round" />
        <path d="M 88 30 L 10 30" stroke="#B84239" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M 24 14 L 4 30 L 24 46" stroke="#FAF5E9" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        <ellipse cx="44" cy="30" rx="7" ry="18" stroke="#E6C574" strokeWidth="2" strokeOpacity="0.9" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 74 88"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-[46px] h-[56px] overflow-visible drop-shadow-[0_0_8px_rgba(184,66,57,0.7)]"
    >
      <path
        d="M 56 10 Q 10 44 58 78"
        stroke="#241F18"
        strokeWidth="4.8"
        strokeLinecap="round"
        strokeOpacity="0.52"
      />
      <path
        d="M 56 11 Q 12 44 57 77"
        stroke="#FAF5E9"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M 46 18 Q 16 44 48 70"
        stroke="#B84239"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx="18" cy="30" r="1.8" fill="#FAF5E9" />
      <circle cx="15" cy="44" r="2.2" fill="#DF6B61" />
      <circle cx="20" cy="59" r="1.6" fill="#E6C574" />
    </svg>
  );
}

/**
 * Crimson-gold ink ritual glyph pulsing in front of enemy during ranged/seal/spell casts.
 */
function EnemyCastSigilSvg() {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-[30px] h-[30px] overflow-visible"
    >
      <circle
        cx="24"
        cy="24"
        r="17"
        stroke="#241F18"
        strokeWidth="2.4"
        strokeDasharray="16 6 12 5"
        strokeLinecap="round"
      />
      <circle
        cx="24"
        cy="24"
        r="12.5"
        stroke="#B84239"
        strokeWidth="2.2"
        strokeDasharray="11 4.5"
        strokeLinecap="round"
      />
      <path
        d="M24 9 L27.5 20.5 L39 24 L27.5 27.5 L24 39 L20.5 27.5 L9 24 L20.5 20.5 Z"
        fill="#B84239"
        fillOpacity="0.28"
        stroke="#8A630B"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <circle cx="24" cy="24" r="2.8" fill="#FAF5E9" stroke="#B84239" strokeWidth="1.2" />
    </svg>
  );
}

export function isRangedBasicEnemy(spriteId: EnemySpriteId): boolean {
  return spriteId === 'elder_mage';
}

export function getEnemyMeleeTiming(spriteId: EnemySpriteId): {
  windupMs: number;
  strikeMs: number;
  returnMs: number;
} {
  switch (spriteId) {
    case 'chibi_rival':
      return { windupMs: 110, strikeMs: 420, returnMs: 200 };
    case 'spear_guard':
      return { windupMs: 120, strikeMs: 340, returnMs: 200 };
    case 'spirit_tiger':
      return { windupMs: 130, strikeMs: 370, returnMs: 210 };
    case 'stone_golem':
      return { windupMs: 155, strikeMs: 400, returnMs: 230 };
    case 'dragon_demon':
      return { windupMs: 140, strikeMs: 390, returnMs: 220 };
    default:
      return { windupMs: 125, strikeMs: 360, returnMs: 210 };
  }
}

/**
 * Earthen-gold / crimson ground impact shockwave rendered under heavy melee strikes
 * (stone_golem slam, spirit_tiger landing pounce, dragon_demon rush).
 */
function EnemyGroundSlamSvg({ spriteId }: { spriteId: EnemySpriteId }) {
  const isGold = spriteId === 'stone_golem';
  const stroke = isGold ? '#C29A4E' : '#B84239';
  return (
    <svg
      viewBox="0 0 110 34"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-[82px] h-[26px] overflow-visible"
    >
      <ellipse
        cx="55"
        cy="18"
        rx="42"
        ry="10"
        stroke="#241F18"
        strokeOpacity="0.45"
        strokeWidth="3.2"
      />
      <ellipse
        cx="55"
        cy="18"
        rx="38"
        ry="8.5"
        stroke={stroke}
        strokeWidth="2.4"
        strokeDasharray="18 7 14 6"
        strokeLinecap="round"
      />
      <ellipse
        cx="55"
        cy="18"
        rx="20"
        ry="4.5"
        stroke="#FAF5E9"
        strokeOpacity="0.9"
        strokeWidth="1.8"
      />
      <path d="M 16 14 L 4 8" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
      <path d="M 28 9 L 22 2" stroke="#FAF5E9" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M 94 14 L 106 8" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
      <path d="M 82 9 L 88 2" stroke="#FAF5E9" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Spirit-ink bolt emitted by elder_mage on ranged basic attacks.
 */
export function EnemyMageBoltSvg() {
  return (
    <svg
      viewBox="0 0 64 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-[46px] h-[22px] overflow-visible drop-shadow-[0_0_8px_rgba(184,66,57,0.8)]"
    >
      <path
        d="M 58 14 Q 36 8 18 14 Q 36 20 58 14 Z"
        fill="#B84239"
        fillOpacity="0.5"
      />
      <path
        d="M 54 14 Q 34 10.5 22 14 Q 34 17.5 54 14 Z"
        fill="#FAF5E9"
      />
      <circle cx="14" cy="14" r="7.5" fill="#B84239" fillOpacity="0.45" />
      <circle cx="14" cy="14" r="5" fill="#B84239" stroke="#E6C574" strokeWidth="1.5" />
      <circle cx="12.5" cy="14" r="2.1" fill="#FAF5E9" />
    </svg>
  );
}

interface EnemyFighterProps {
  sprite: EnemySpriteMeta;
  alt: string;
  attackPhase: EnemyAttackPhase;
  actionSeq: number;
  activeSkillId?: string | null;
  recoilSeq?: number;
  isRecoiling?: boolean;
  isHiddenBySub?: boolean;
  subKey?: string;
  subDurationMs?: number;
}

export const EnemyFighter: React.FC<EnemyFighterProps> = ({
  sprite,
  alt,
  attackPhase,
  actionSeq,
  activeSkillId = null,
  recoilSeq = 0,
  isRecoiling = false,
  isHiddenBySub = false,
  subKey = 'e-idle',
  subDurationMs = 920,
}) => {
  const isHacTu = sprite.id === 'chibi_rival';

  React.useEffect(() => {
    if (isHacTu) preloadHacTuStrips();
  }, [isHacTu]);

  const isWindup = attackPhase === 'melee_windup' && !isHiddenBySub;
  const isStrike = attackPhase === 'melee_strike' && !isHiddenBySub;
  const isReturn = attackPhase === 'melee_return' && !isHiddenBySub;
  const isShunpoCoil = attackPhase === 'shunpo_coil' && !isHiddenBySub;
  const isShunpoDash = attackPhase === 'shunpo_dash' && !isHiddenBySub;
  const isShunpoStrike = attackPhase === 'shunpo_strike' && !isHiddenBySub;
  const isShunpoReturn = attackPhase === 'shunpo_return' && !isHiddenBySub;
  const isCast = attackPhase === 'cast_stance' && !isHiddenBySub;
  const isIdle = attackPhase === 'idle' && !isHiddenBySub;

  const isPalmSkill = Boolean(activeSkillId && ENEMY_PALM_SKILLS.has(activeSkillId));

  // Always render Hắc Tu from his centered 256x256 strips (attack f0 for idle/windup/return)
  // so his head and feet stay locked to the exact same anchor with zero jump between phases.
  let hacTuStrip: { key: HacTuAnimKey; durationMs: number; staticFrame?: number } | null = null;
  if (isHacTu) {
    if (isHiddenBySub || isIdle || isReturn) {
      hacTuStrip = { key: 'attack', durationMs: 200, staticFrame: 0 };
    } else if (isWindup) {
      hacTuStrip = {
        key: isPalmSkill ? 'palm' : 'attack',
        durationMs: 110,
        staticFrame: 0,
      };
    } else if (isStrike) {
      hacTuStrip = {
        key: isPalmSkill ? 'palm' : 'attack',
        durationMs: 420,
      };
    } else if (isShunpoCoil) {
      hacTuStrip = { key: 'blink_out', durationMs: 220 };
    } else if (isShunpoDash) {
      hacTuStrip = { key: 'blink_in', durationMs: 180 };
    } else if (isShunpoStrike) {
      hacTuStrip = { key: 'attack', durationMs: 420 };
    } else if (isShunpoReturn) {
      hacTuStrip = { key: 'blink_in', durationMs: 220 };
    } else if (isCast) {
      hacTuStrip = {
        key: isPalmSkill ? 'palm' : 'cast',
        durationMs: 640,
      };
    } else {
      hacTuStrip = { key: 'attack', durationMs: 200, staticFrame: 0 };
    }
  }

  const windupClass =
    sprite.id === 'spear_guard'
      ? 'anim-enemy-spear-windup'
      : sprite.id === 'spirit_tiger'
        ? 'anim-enemy-tiger-windup'
        : sprite.id === 'stone_golem'
          ? 'anim-enemy-golem-windup'
          : sprite.id === 'dragon_demon'
            ? 'anim-enemy-demon-windup'
            : sprite.isLarge
              ? 'anim-enemy-beast-windup'
              : 'anim-enemy-human-windup';

  const strikeClass =
    sprite.id === 'spear_guard'
      ? 'anim-enemy-spear-strike'
      : sprite.id === 'spirit_tiger'
        ? 'anim-enemy-tiger-strike'
        : sprite.id === 'stone_golem'
          ? 'anim-enemy-golem-strike'
          : sprite.id === 'dragon_demon'
            ? 'anim-enemy-demon-strike'
            : sprite.isLarge
              ? 'anim-enemy-beast-strike'
              : 'anim-enemy-human-strike';

  // Skip legacy stretch/tilt/fade keyframes when Hắc Tu plays crisp hand-drawn sprite strips;
  // keep the return hop synced cleanly to melee_return duration (200ms).
  const animClass = hacTuStrip
    ? isReturn
      ? 'anim-enemy-return-hop'
      : ''
    : isWindup
      ? windupClass
      : isStrike
        ? strikeClass
        : isReturn
          ? 'anim-enemy-return-hop'
          : isShunpoCoil
            ? 'anim-enemy-shunpo-coil'
            : isShunpoDash
              ? 'anim-enemy-shunpo-dash'
              : isShunpoStrike
                ? 'anim-enemy-shunpo-strike'
                : isShunpoReturn
                  ? 'anim-enemy-shunpo-land'
                  : isCast
                    ? 'anim-enemy-cast-stance'
                    : isIdle
                      ? 'anim-enemy-idle'
                      : '';

  const hideStyle: React.CSSProperties | undefined = isHiddenBySub
    ? {
        animationName: 'sub-sprite-hide',
        animationDuration: `${subDurationMs}ms`,
        animationTimingFunction: 'linear',
        animationFillMode: 'both',
      }
    : undefined;

  const showStrikeArc = (isStrike || isShunpoStrike) && !isHiddenBySub && !isHacTu;
  const showCastSigil = isCast && !isHacTu;
  const showAfterimage = (isStrike || isShunpoStrike) && !isHiddenBySub;
  const showGroundSlam = isStrike && sprite.isLarge && !isHiddenBySub;

  return (
    <div
      key={`e-recoil-${recoilSeq}`}
      className={`relative flex items-end justify-center ${
        isRecoiling && isIdle ? 'anim-hit-recoil-right' : ''
      }`}
    >
      {/* Trailing crimson-ink afterimage during fast lunges & Thuấn Di */}
      {showAfterimage &&
        (isHacTu ? (
          <div
            key={`e-ghost-${actionSeq}-${attackPhase}`}
            aria-hidden="true"
            className="anim-enemy-afterimage pointer-events-none absolute left-1/2 -translate-x-1/2 z-[1]"
            style={{
              bottom: HAC_TU_FOOT_BOTTOM_PX,
              width: HAC_TU_FRAME_PX,
              height: HAC_TU_FRAME_PX,
              filter: 'brightness(0.55) sepia(0.8) hue-rotate(-36deg) saturate(2.1)',
            }}
          >
            <HacTuStripFrame
              alt=""
              src={HAC_TU_ANIM_SRCS.attack}
              durationMs={200}
              staticFrame={0}
            />
          </div>
        ) : (
          <img
            key={`e-ghost-${actionSeq}-${attackPhase}`}
            src={sprite.src}
            alt=""
            aria-hidden="true"
            draggable={false}
            className={`anim-enemy-afterimage pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 z-[1] ${sprite.stageClass}`}
            style={{ filter: 'brightness(0.55) sepia(0.8) hue-rotate(-36deg) saturate(2.1)' }}
          />
        ))}

      {/* Ground slam shockwave ring for heavy beast/golem/demon strikes */}
      {showGroundSlam && (
        <div
          key={`e-slam-${actionSeq}`}
          aria-hidden="true"
          className="anim-enemy-ground-slam pointer-events-none absolute left-[18%] bottom-[-2px] z-[5]"
        >
          <EnemyGroundSlamSvg spriteId={sprite.id} />
        </div>
      )}

      <div
        key={isHiddenBySub ? subKey : `${attackPhase}-${actionSeq}`}
        className={`relative flex items-end justify-center z-10 ${animClass}`}
        style={{
          transformOrigin: '50% 100%',
          ...(isHacTu && isReturn ? { animationDuration: '200ms' } : {}),
        }}
      >
        {hacTuStrip ? (
          <div className="relative w-[56px] h-[80px] select-none overflow-visible">
            <div
              className="absolute left-1/2 -translate-x-1/2"
              style={{
                bottom: HAC_TU_FOOT_BOTTOM_PX,
                width: HAC_TU_FRAME_PX,
                height: HAC_TU_FRAME_PX,
              }}
            >
              <HacTuStripFrame
                alt={alt}
                src={HAC_TU_ANIM_SRCS[hacTuStrip.key]}
                durationMs={hacTuStrip.durationMs}
                staticFrame={hacTuStrip.staticFrame}
                style={hideStyle}
              />
            </div>
          </div>
        ) : (
          <img
            src={sprite.src}
            alt={alt}
            draggable={false}
            className={sprite.stageClass}
            style={hideStyle}
          />
        )}

        {/* Directional ink/weapon slash arc during non-sprite enemy lunge & Thuấn Di strike */}
        {showStrikeArc && (
          <div
            aria-hidden="true"
            className="anim-enemy-strike-arc pointer-events-none absolute -left-[22px] top-[46%] z-20"
          >
            <EnemyStrikeArcSvg spriteId={sprite.id} />
          </div>
        )}

        {/* Crimson-gold ritual seal flaring in front of enemy during cast skills */}
        {showCastSigil && (
          <div
            aria-hidden="true"
            className="anim-enemy-cast-sigil pointer-events-none absolute -left-[12px] top-[42%] z-20"
          >
            <EnemyCastSigilSvg />
          </div>
        )}
      </div>
    </div>
  );
};
