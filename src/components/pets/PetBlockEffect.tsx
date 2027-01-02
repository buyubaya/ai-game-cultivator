import React from 'react';

export interface PetBlockFxPalette {
  inkDeep: string;
  inkMid: string;
  inkWash: string;
  parchment: string;
  gold: string;
  goldGlow: string;
  sealRed: string;
  sealInk: string;
}

export interface PetBlockSplatterSpec {
  dx: number;
  dy: number;
  size: number;
  delayRatio: number;
}

export interface PetBlockFxConfig {
  durationMs: number;
  sealText: string;
  barrierSize: number;
  compactBarrierSize: number;
  offsetX: number;
  compactOffsetX: number;
  bottom: number;
  compactBottom: number;
  palette: PetBlockFxPalette;
  splatters: PetBlockSplatterSpec[];
}

/**
 * Centralized configuration for the unified Spirit Beast Aid Block (`aid_block`) FX.
 * Shared across all 20 Spirit Beasts so every companion renders an identical,
 * easily tunable ink-wash Bagua barrier + radiating ink shockwaves + vermilion "HỘ" seal.
 */
export const PET_BLOCK_FX_CONFIG: PetBlockFxConfig = {
  durationMs: 760,
  sealText: 'HỘ',
  barrierSize: 88,
  compactBarrierSize: 70,
  offsetX: 34,
  compactOffsetX: 25,
  bottom: 16,
  compactBottom: 11,
  palette: {
    inkDeep: '#1F211E',
    inkMid: '#3E3C36',
    inkWash: 'rgba(31, 33, 30, 0.30)',
    parchment: '#FAF5E9',
    gold: '#8A630B',
    goldGlow: '#D4AC53',
    sealRed: '#B84239',
    sealInk: '#FAF5E9',
  },
  splatters: [
    { dx: 30, dy: -28, size: 6, delayRatio: 0.14 },
    { dx: 42, dy: -10, size: 5, delayRatio: 0.16 },
    { dx: 36, dy: 14, size: 6, delayRatio: 0.18 },
    { dx: 24, dy: 28, size: 4.5, delayRatio: 0.2 },
    { dx: 18, dy: -36, size: 4.5, delayRatio: 0.15 },
    { dx: 48, dy: 2, size: 5.5, delayRatio: 0.17 },
  ],
};

/** 8 Bagua trigram patterns (top-to-bottom 3 lines: true = unbroken yang, false = broken yin) */
const BAGUA_TRIGRAMS: [boolean, boolean, boolean][] = [
  [true, true, true],     // Càn (N)
  [false, true, true],    // Đoài (NE)
  [true, false, true],    // Ly (E)
  [false, false, true],   // Chấn (SE)
  [true, true, false],    // Tốn (S)
  [false, true, false],   // Khảm (SW)
  [true, false, false],   // Cấn (W)
  [false, false, false],  // Khôn (NW)
];

export interface PetBlockBarrierEffectProps {
  side?: 'player' | 'enemy';
  compact?: boolean;
  speedScale?: number;
  configOverrides?: Partial<PetBlockFxConfig>;
}

/**
 * Reusable, species-agnostic Spirit Beast Block Barrier FX:
 * 1. Ink-wash Bagua octagonal shield barrier facing incoming enemy attacks.
 * 2. Expanding sumi-e ink shockwave ripples & directional splatter droplets.
 * 3. Vermilion chop seal stamp ("HỘ") snapping onto the barrier core on impact.
 */
export const PetBlockBarrierEffect: React.FC<PetBlockBarrierEffectProps> = ({
  side = 'player',
  compact = false,
  speedScale = 1,
  configOverrides,
}) => {
  const uid = React.useId().replace(/:/g, '');
  const cfg: PetBlockFxConfig = configOverrides
    ? {
        ...PET_BLOCK_FX_CONFIG,
        ...configOverrides,
        palette: { ...PET_BLOCK_FX_CONFIG.palette, ...configOverrides.palette },
      }
    : PET_BLOCK_FX_CONFIG;

  const totalDurMs = Math.round(cfg.durationMs * speedScale);
  const dur = `${totalDurMs}ms`;
  const dir = side === 'player' ? 1 : -1;
  const anchorLeft = side === 'player' ? '25%' : '75%';
  const barrierSize = compact ? cfg.compactBarrierSize : cfg.barrierSize;
  const offsetX = (compact ? cfg.compactOffsetX : cfg.offsetX) * dir;
  const bottom = compact ? cfg.compactBottom : cfg.bottom;
  const inkFilterId = `petBlkInk-${uid}`;
  const sealSize = Math.round(barrierSize * 0.34);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-visible z-[26]"
    >
      <svg width="0" height="0" className="absolute pointer-events-none">
        <defs>
          <filter id={inkFilterId} x="-22%" y="-22%" width="144%" height="144%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.065"
              numOctaves="2"
              seed="11"
              result="noise"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="noise"
              scale="2.1"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
      </svg>

      {/* Anchor positioned cleanly in front of the protected combatant */}
      <div
        className="absolute"
        style={{
          left: `calc(${anchorLeft} + ${offsetX}px)`,
          bottom,
          width: barrierSize,
          height: barrierSize,
          marginLeft: -barrierSize / 2,
        }}
      >
        {/* Layer 1: Radiating ink-wash shockwave ripples on impact */}
        {[0, 1].map((idx) => (
          <div
            key={idx}
            className="anim-pet-blk-piece absolute inset-0"
            style={{
              animationName: 'pet-blk-ripple',
              animationDuration: dur,
              animationDelay: `${Math.round(totalDurMs * (idx === 0 ? 0.08 : 0.18))}ms`,
              animationTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
              animationFillMode: 'both',
            }}
          >
            <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible">
              <circle
                cx="60"
                cy="60"
                r="48"
                fill="none"
                stroke={idx === 0 ? cfg.palette.inkDeep : cfg.palette.gold}
                strokeOpacity={idx === 0 ? 0.65 : 0.55}
                strokeWidth={idx === 0 ? 3.5 : 2.2}
                strokeDasharray={idx === 0 ? '18 6 9 5' : '12 7'}
                filter={`url(#${inkFilterId})`}
              />
            </svg>
          </div>
        ))}

        {/* Layer 2: Upright Ink-Wash Bagua Octagonal Barrier */}
        <div
          className="anim-pet-blk-piece absolute inset-0"
          style={{
            animationName: 'pet-blk-barrier',
            animationDuration: dur,
            animationTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
            animationFillMode: 'both',
          }}
        >
          <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible">
            <defs>
              <radialGradient id={`petBlkGrad-${uid}`} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor={cfg.palette.parchment} stopOpacity="0.62" />
                <stop offset="68%" stopColor={cfg.palette.goldGlow} stopOpacity="0.22" />
                <stop offset="100%" stopColor={cfg.palette.inkWash} stopOpacity="0.34" />
              </radialGradient>
            </defs>

            <g filter={`url(#${inkFilterId})`}>
              {/* Soft translucent shield field */}
              <polygon
                points="60,6 98,22 114,60 98,98 60,114 22,98 6,60 22,22"
                fill={`url(#petBlkGrad-${uid})`}
                stroke={cfg.palette.inkDeep}
                strokeWidth="4.2"
                strokeLinejoin="round"
              />
              {/* Inner antique bronze hairline */}
              <polygon
                points="60,12 94,26 108,60 94,94 60,108 26,94 12,60 26,26"
                fill="none"
                stroke={cfg.palette.gold}
                strokeWidth="1.9"
                strokeLinejoin="round"
              />
              {/* Concentric brush rings */}
              <circle
                cx="60"
                cy="60"
                r="31"
                fill="none"
                stroke={cfg.palette.inkDeep}
                strokeOpacity="0.72"
                strokeWidth="2.1"
                strokeDasharray="11 4"
              />
              <circle
                cx="60"
                cy="60"
                r="22"
                fill="none"
                stroke={cfg.palette.gold}
                strokeOpacity="0.75"
                strokeWidth="1.5"
              />
              {/* Subtle Taiji ink arc behind the seal */}
              <path
                d="M60 39 A10.5 10.5 0 0 1 60 60 A10.5 10.5 0 0 0 60 81"
                fill="none"
                stroke={cfg.palette.inkMid}
                strokeOpacity="0.45"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </g>

            {/* 8 Crisp Bagua Trigrams around the octagonal ring */}
            <g>
              {BAGUA_TRIGRAMS.map((lines, i) => (
                <g key={i} transform={`rotate(${i * 45} 60 60)`}>
                  {lines.map((yang, lineIdx) => {
                    const y = 17 + lineIdx * 3.8;
                    return yang ? (
                      <line
                        key={lineIdx}
                        x1="53"
                        y1={y}
                        x2="67"
                        y2={y}
                        stroke={cfg.palette.inkDeep}
                        strokeWidth="1.9"
                        strokeLinecap="round"
                      />
                    ) : (
                      <React.Fragment key={lineIdx}>
                        <line
                          x1="53"
                          y1={y}
                          x2="58.2"
                          y2={y}
                          stroke={cfg.palette.inkDeep}
                          strokeWidth="1.9"
                          strokeLinecap="round"
                        />
                        <line
                          x1="61.8"
                          y1={y}
                          x2="67"
                          y2={y}
                          stroke={cfg.palette.inkDeep}
                          strokeWidth="1.9"
                          strokeLinecap="round"
                        />
                      </React.Fragment>
                    );
                  })}
                </g>
              ))}
            </g>
          </svg>
        </div>

        {/* Layer 3: Directional ink-wash splatter flecks bursting toward incoming strike */}
        {cfg.splatters.map((sp, i) => (
          <span
            key={i}
            className="anim-pet-blk-piece absolute left-1/2 top-1/2 rounded-full"
            style={
              {
                width: sp.size,
                height: sp.size,
                marginLeft: -sp.size / 2,
                marginTop: -sp.size / 2,
                backgroundColor: i % 3 === 0 ? cfg.palette.gold : cfg.palette.inkDeep,
                opacity: 0,
                '--sx': `${sp.dx * dir}px`,
                '--sy': `${sp.dy}px`,
                animationName: 'pet-blk-splatter',
                animationDuration: dur,
                animationDelay: `${Math.round(totalDurMs * sp.delayRatio)}ms`,
                animationTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
                animationFillMode: 'both',
              } as React.CSSProperties
            }
          />
        ))}

        {/* Layer 4: Vermilion Chop Seal Stamp ("HỘ") slamming onto barrier center */}
        <div
          className="anim-pet-blk-piece absolute left-1/2 top-1/2 flex items-center justify-center"
          style={{
            width: sealSize,
            height: sealSize,
            marginLeft: -sealSize / 2,
            marginTop: -sealSize / 2,
            animationName: 'pet-blk-seal',
            animationDuration: dur,
            animationTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
            animationFillMode: 'both',
          }}
        >
          <div
            className="w-full h-full flex items-center justify-center rounded-[3px] border-[1.5px] shadow-[0_2px_8px_rgba(31,33,30,0.45)]"
            style={{
              backgroundColor: cfg.palette.sealRed,
              borderColor: cfg.palette.parchment,
              boxShadow: `inset 0 0 0 1px rgba(250, 245, 233, 0.45), 0 2px 8px rgba(31, 33, 30, 0.42)`,
            }}
          >
            <span
              className="font-display font-bold leading-none select-none tracking-tight"
              style={{
                color: cfg.palette.sealInk,
                fontSize: compact ? 11 : 13,
              }}
            >
              {cfg.sealText}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
