import React from 'react';
import fxShunpoSmoke1 from '../assets/images/fx_shunpo_smoke_1.png';
import fxShunpoSmoke2 from '../assets/images/fx_shunpo_smoke_2.png';
import fxShunpoSmoke4 from '../assets/images/fx_shunpo_smoke_4.png';
import fxShunpoSmoke6 from '../assets/images/fx_shunpo_smoke_6.png';

/** Per-animation horizontal sprite strips (2048x256, 8 cols x 1 row, 256x256 per cell, foot baseline y=232). */
const SHEET_COLS = 8;
const FRAME_PX = 84; // Idle visible height ~71.5px, matched to 68-69px human enemies
const FOOT_BOTTOM_OFFSET_PX = -8; // (256 - 232) * (84 / 256) ≈ 7.9px bottom transparent margin

type PlayerAnimKey = 'idle' | 'attack' | 'handSeal' | 'blink_out' | 'blink_in' | 'palm';

const PLAYER_ANIM_SRCS: Record<PlayerAnimKey, string> = {
  idle: '/assets/sprites/rows/idle.png',
  attack: '/assets/sprites/rows/attack.png',
  handSeal: '/assets/sprites/rows/handSeal.png?v=2', // Frames physically ordered 1,8,7,6,5,4,3,2
  blink_out: '/assets/sprites/rows/blink_out.png',
  blink_in: '/assets/sprites/rows/blink_in.png',
  palm: '/assets/sprites/rows/palm.png?v=2',
};

let stripsPreloaded = false;
function preloadPlayerStrips() {
  if (stripsPreloaded || typeof Image === 'undefined') return;
  stripsPreloaded = true;
  for (const src of Object.values(PLAYER_ANIM_SRCS)) {
    const img = new Image();
    img.src = src;
  }
}

export const PLAYER_PORTRAIT_SRC = PLAYER_ANIM_SRCS.idle;

export type PlayerAttackPhase =
  | 'idle'
  | 'basic_leap'
  | 'basic_slash'
  | 'basic_return'
  | 'leap'
  | 'grip'
  | 'slash'
  | 'return'
  | 'palm_push'
  | 'palm_leap'
  | 'palm_dash_push'
  | 'palm_return'
  | 'seal_cast'
  | 'mark_vanish'
  | 'mark_appear'
  | 'mark_palm'
  | 'mark_return'
  | 'strength_leap'
  | 'strength_slam'
  | 'strength_return';

export type PlayerSkillAction =
  | 'basic_slash'
  | 'palm_push'
  | 'dash_slash'
  | 'dash_palm'
  | 'strength'
  | 'seal_cast'
  | 'mark';

export const PLAYER_PALM_PUSH_SKILLS = new Set<string>([
  'balsam',               // Tán Hỏa Liên
  'crystal_blade',        // Băng Tinh Kiếm
  'quickstep',            // Thuấn Bộ
  'chidori',              // Lôi Thiết
  'giant_waterfall',      // Đại Bộc Bố
  'gale_palm',            // Liệt Phong Chưởng
  'rasengan',             // Loa Toàn Hoàn
  'puppet',               // Khôi Lỗi
  'bomb',                 // Bạo Viêm Châu
  'liquor',               // Túy Tửu
  'amaterasu',            // Thiên Chiếu
  'water_colliding_wave', // Thủy Ba Bạo
]);

export const PLAYER_SEAL_CAST_SKILLS = new Set<string>([
  'fireball',             // Viêm Cầu (Kết Ấn -> handSeal)
  'flying_thunder_god',   // Phi Lôi Thần (Kết Ấn -> handSeal)
  'sexy_technique',       // Mị Hoặc Thuật (Kết Ấn -> handSeal)
  'dead_demon_seal',      // Thi Quỷ Phong Tận
  'earth_prison',         // Thổ Lao
  'thunderfall',          // Lôi Giáng
  'snared',               // Cạm Bẫy
  'death_mirage',         // Tử Vong Huyễn Cảnh
  'izanagi',              // Y Tà Na Kỳ
]);

export const PLAYER_DASH_SLASH_SKILLS = new Set<string>([
  'assasinate',           // Ám Sát (Thuấn Di: blink ra sau lưng rồi attack)
]);

export const PLAYER_BASIC_SLASH_SKILLS = new Set<string>([
  'chakra_blade',         // Linh Lực Nhận (chém thường -> attack)
]);

export const PLAYER_DASH_PALM_SKILLS = new Set<string>([
  'lotus_skill',          // Liên Hoa (chưởng áp sát -> palm)
  'eight_trigram_palm',   // Bát Quái Chưởng (chưởng áp sát -> palm)
]);

export const PLAYER_STRENGTH_SKILLS = new Set<string>([
  'great_strength',       // Quái Lực (palm + bàn tay trên trời đập xéo xuống)
]);

export const PLAYER_MARK_SKILLS = new Set<string>([
  'five_element_seal',    // Ngũ Hành Phong Ấn (blink ra sau lưng rồi palm)
  'detonating_clay',      // Đất Sét Nổ (blink ra sau lưng rồi palm)
]);

export function resolvePlayerSkillAction(skillId?: string | null): PlayerSkillAction | null {
  if (!skillId) return null;
  if (PLAYER_MARK_SKILLS.has(skillId)) return 'mark';
  if (PLAYER_SEAL_CAST_SKILLS.has(skillId)) return 'seal_cast';
  if (PLAYER_DASH_SLASH_SKILLS.has(skillId)) return 'dash_slash';
  if (PLAYER_BASIC_SLASH_SKILLS.has(skillId)) return 'basic_slash';
  if (PLAYER_STRENGTH_SKILLS.has(skillId)) return 'strength';
  if (PLAYER_DASH_PALM_SKILLS.has(skillId)) return 'dash_palm';
  if (PLAYER_PALM_PUSH_SKILLS.has(skillId)) return 'palm_push';
  return null;
}

interface PlayerSwordFighterProps {
  alt: string;
  attackPhase: PlayerAttackPhase;
  slashSeq: number;
  speedScale?: number;
  isHiddenBySub?: boolean;
  subKey?: string;
  subDurationMs?: number;
}

/**
 * Dark-purple & sumi-ink ritual seal glyph pulsing over the cultivator's
 * clasped hands during the handSeal animation.
 */
function SealCastGlyphSvg() {
  return (
    <svg
      viewBox="0 0 44 44"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-[22px] h-[22px] overflow-visible"
    >
      <circle
        cx="22"
        cy="22"
        r="16"
        stroke="#1C1714"
        strokeWidth="2.4"
        strokeDasharray="18 6 14 5"
        strokeLinecap="round"
      />
      <circle
        cx="22"
        cy="22"
        r="12"
        stroke="#4A2B54"
        strokeWidth="2.0"
        strokeDasharray="12 5"
        strokeLinecap="round"
      />
      <path
        d="M22 10 L25 19 L34 22 L25 25 L22 34 L19 25 L10 22 L19 19 Z"
        fill="#4A2B54"
        fillOpacity="0.28"
        stroke="#AD3324"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <circle cx="22" cy="22" r="2.6" fill="#F2DDA8" stroke="#1C1714" strokeWidth="1.0" />
    </svg>
  );
}

/**
 * Crisp ink-cream concentric shockwave arc pulsing in front of the extended palm
 * during close-range dash palm strikes (Liên Hoa, Bát Quái Chưởng).
 */
function PalmStrikeArcSvg() {
  return (
    <svg
      viewBox="0 0 42 74"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-[22px] h-[38px] overflow-visible"
    >
      <path
        d="M 8 10 Q 32 37 8 64"
        stroke="#242622"
        strokeOpacity="0.6"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M 10 12 Q 30 37 10 62"
        stroke="#FAF5E9"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M 19 18 Q 37 37 19 56"
        stroke="#E6C574"
        strokeOpacity="0.88"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <circle cx="31" cy="24" r="1.6" fill="#FAF5E9" opacity="0.9" />
      <circle cx="34" cy="37" r="1.9" fill="#E6C574" opacity="0.92" />
      <circle cx="30" cy="50" r="1.5" fill="#242622" opacity="0.6" />
    </svg>
  );
}

/**
 * Leave-behind ink smoke burst rendered stationary at the starting anchor
 * whenever a fighter vanishes forward with Thuấn Di or Điểm huyệt.
 */
export const ShunpoLeaveSmokeEffect: React.FC<{ speedScale?: number; mirror?: boolean }> = ({
  speedScale = 1,
  mirror = false,
}) => {
  const durMs = Math.round(620 * speedScale);
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute left-1/2 bottom-0 -translate-x-1/2 scale-[0.7] origin-bottom w-[133px] h-[91px] z-[8] overflow-visible"
    >
      <div className={`relative w-full h-full ${mirror ? '-scale-x-100' : ''}`}>
        <img
          src={fxShunpoSmoke1}
          alt=""
          draggable={false}
          className="anim-shunpo-smoke-burst absolute left-1/2 bottom-[-1.4px] w-[127.4px] h-[47.6px] max-w-none object-contain select-none"
          style={{ animationDuration: `${durMs}ms` }}
        />
        <img
          src={fxShunpoSmoke4}
          alt=""
          draggable={false}
          className="anim-shunpo-smoke-swirl absolute left-[46%] bottom-[4.2px] w-[121.8px] h-[49px] max-w-none object-contain select-none"
          style={{ animationDuration: `${durMs}ms` }}
        />
        <img
          src={fxShunpoSmoke2}
          alt=""
          draggable={false}
          className="anim-shunpo-smoke-wisp absolute left-[54%] bottom-[11.2px] w-[88.2px] h-[36.4px] max-w-none object-contain select-none"
          style={{ animationDuration: `${durMs}ms` }}
        />
        <img
          src={fxShunpoSmoke6}
          alt=""
          draggable={false}
          className="anim-shunpo-smoke-wisp absolute left-[50%] bottom-[23.8px] w-[51.8px] h-[40.6px] max-w-none object-contain select-none"
          style={{ animationDuration: `${durMs}ms` }}
        />
      </div>
    </div>
  );
};

interface SpriteStripProps {
  alt: string;
  src: string;
  durationMs: number;
  loop?: boolean;
  staticFrame?: number;
  mirror?: boolean;
  style?: React.CSSProperties;
}

const SpriteStripFrame: React.FC<SpriteStripProps> = ({
  alt,
  src,
  durationMs,
  loop = false,
  staticFrame,
  mirror = false,
  style,
}) => {
  const stripW = FRAME_PX * SHEET_COLS;

  const animStyle: React.CSSProperties =
    staticFrame !== undefined
      ? { transform: `translate3d(-${staticFrame * 12.5}%, 0, 0)` }
      : {
          animationName: 'sprite-play-8',
          animationDuration: `${durationMs}ms`,
          animationTimingFunction: 'step-end',
          animationIterationCount: loop ? 'infinite' : 1,
          animationFillMode: loop ? 'none' : 'both',
        };

  return (
    <div
      className={`relative overflow-hidden pointer-events-none select-none ${mirror ? '-scale-x-100' : ''}`}
      style={{
        width: FRAME_PX,
        height: FRAME_PX,
        ...style,
      }}
    >
      <img
        src={src}
        alt={alt}
        draggable={false}
        className="absolute left-0 top-0 max-w-none select-none"
        style={{
          width: stripW,
          height: FRAME_PX,
          willChange: 'transform',
          ...animStyle,
        }}
      />
    </div>
  );
};

export const PlayerSwordFighter: React.FC<PlayerSwordFighterProps> = ({
  alt,
  attackPhase,
  slashSeq,
  speedScale = 1,
  isHiddenBySub = false,
  subKey = 'p-idle',
  subDurationMs = 920,
}) => {
  React.useEffect(() => {
    preloadPlayerStrips();
  }, []);

  const hideStyle: React.CSSProperties | undefined = isHiddenBySub
    ? {
        animationName: 'sub-sprite-hide',
        animationDuration: `${subDurationMs}ms`,
        animationTimingFunction: 'linear',
        animationFillMode: 'both',
      }
    : undefined;

  const effectivePhase: PlayerAttackPhase = isHiddenBySub ? 'idle' : attackPhase;

  let anim: PlayerAnimKey = 'idle';
  let durationMs = Math.round(900 * speedScale);
  let loop = true;
  let staticFrame: number | undefined;
  let mirror = false;
  let motionClass = '';
  let showSealGlyph = false;
  let showPalmArc = false;
  let animKey = isHiddenBySub ? subKey : `${effectivePhase}-${slashSeq}`;

  switch (effectivePhase) {
    case 'basic_leap':
      anim = 'idle';
      staticFrame = 0;
      loop = false;
      durationMs = Math.round(140 * speedScale);
      motionClass = 'anim-player-leap-hop';
      break;
    case 'basic_slash':
      anim = 'attack';
      loop = false;
      durationMs = Math.round(460 * speedScale);
      motionClass = 'anim-player-upward-lunge';
      break;
    case 'basic_return':
      anim = 'idle';
      staticFrame = 0;
      loop = false;
      durationMs = Math.round(200 * speedScale);
      motionClass = 'anim-player-return-hop';
      break;
    case 'leap': // Thuấn Di 1: blink_out tại chỗ
      anim = 'blink_out';
      loop = false;
      durationMs = Math.round(260 * speedScale);
      break;
    case 'grip': // Thuấn Di 2: blink_in sau lưng địch (lật ngược)
      anim = 'blink_in';
      loop = false;
      durationMs = Math.round(200 * speedScale);
      mirror = true;
      break;
    case 'slash': // Thuấn Di 3: attack sau lưng địch (lật ngược)
      anim = 'attack';
      loop = false;
      durationMs = Math.round(420 * speedScale);
      mirror = true;
      break;
    case 'return': // Thuấn Di 4: blink_in trở về vị trí cũ
      anim = 'blink_in';
      loop = false;
      durationMs = Math.round(200 * speedScale);
      break;
    case 'palm_leap':
      anim = 'palm';
      staticFrame = 0;
      loop = false;
      durationMs = Math.round(140 * speedScale);
      motionClass = 'anim-player-leap-hop';
      break;
    case 'palm_push':
      anim = 'palm';
      loop = false;
      durationMs = Math.round(540 * speedScale);
      motionClass = 'anim-player-palm-push';
      break;
    case 'palm_dash_push':
      anim = 'palm';
      loop = false;
      durationMs = Math.round(480 * speedScale);
      motionClass = 'anim-player-palm-dash-push';
      showPalmArc = true;
      break;
    case 'palm_return':
      anim = 'idle';
      staticFrame = 0;
      loop = false;
      durationMs = Math.round(200 * speedScale);
      motionClass = 'anim-player-return-hop';
      break;
    case 'seal_cast': // Kết ấn -> handSeal.png (frames ordered 1,8,7,6,5,4,3,2 inside image)
      anim = 'handSeal';
      loop = false;
      durationMs = Math.round(860 * speedScale);
      motionClass = 'anim-player-seal-cast';
      showSealGlyph = true;
      break;
    case 'mark_vanish': // Điểm huyệt / Mark 1: blink_out tại chỗ
      anim = 'blink_out';
      loop = false;
      durationMs = Math.round(260 * speedScale);
      break;
    case 'mark_appear': // Điểm huyệt / Mark 2: blink_in sau lưng địch (lật ngược)
      anim = 'blink_in';
      loop = false;
      durationMs = Math.round(200 * speedScale);
      mirror = true;
      break;
    case 'mark_palm': // Điểm huyệt / Mark 3: palm sau lưng địch (lật ngược)
      anim = 'palm';
      loop = false;
      durationMs = Math.round(440 * speedScale);
      mirror = true;
      showPalmArc = true;
      break;
    case 'mark_return': // Điểm huyệt / Mark 4: blink_in trở về vị trí cũ
      anim = 'blink_in';
      loop = false;
      durationMs = Math.round(200 * speedScale);
      break;
    case 'strength_leap': // Quái Lực -> sử dụng palm (không nhảy vọt nữa)
      anim = 'palm';
      staticFrame = 0;
      loop = false;
      durationMs = Math.round(140 * speedScale);
      break;
    case 'strength_slam': // Quái Lực -> xuất palm triệu hồi cự chưởng từ trời
      anim = 'palm';
      loop = false;
      durationMs = Math.round(620 * speedScale);
      motionClass = 'anim-player-palm-push';
      showPalmArc = true;
      break;
    case 'strength_return':
      anim = 'idle';
      staticFrame = 0;
      loop = false;
      durationMs = Math.round(180 * speedScale);
      break;
    case 'idle':
    default:
      anim = 'idle';
      staticFrame = 0;
      loop = false;
      durationMs = Math.round(900 * speedScale);
      animKey = isHiddenBySub ? subKey : 'idle';
      break;
  }

  return (
    <div className="relative w-[56px] h-[72px] select-none overflow-visible">
      <div
        key={animKey}
        className={`absolute left-1/2 -translate-x-1/2 ${motionClass}`}
        style={{
          bottom: FOOT_BOTTOM_OFFSET_PX,
          width: FRAME_PX,
          height: FRAME_PX,
          transformOrigin: '50% 90%',
          ...(!isHiddenBySub && motionClass ? { animationDuration: `${durationMs}ms` } : {}),
        }}
      >
        <SpriteStripFrame
          alt={alt}
          src={PLAYER_ANIM_SRCS[anim]}
          durationMs={durationMs}
          loop={loop}
          staticFrame={staticFrame}
          mirror={mirror}
          style={hideStyle}
        />

        {showSealGlyph && (
          <div
            aria-hidden="true"
            className="anim-seal-cast-glyph pointer-events-none absolute left-[54%] top-[44%] z-20"
            style={{ animationDuration: `${durationMs}ms` }}
          >
            <SealCastGlyphSvg />
          </div>
        )}

        {showPalmArc && (
          <div
            aria-hidden="true"
            className={`anim-palm-strike-arc pointer-events-none absolute top-[52%] z-20 ${
              mirror ? 'left-[10%] -scale-x-100' : 'left-[74%]'
            }`}
            style={{ animationDuration: `${durationMs}ms` }}
          >
            <PalmStrikeArcSvg />
          </div>
        )}
      </div>
    </div>
  );
};
