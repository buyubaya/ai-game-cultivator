import React from 'react';

interface FighterFigureProps {
  side: 'player' | 'enemy';
  bossId?: string;
  pose: 'idle' | 'attack' | 'hit';
  className?: string;
}

/**
 * Monochrome ink-brush full-body wuxia martial-artist line art (transparent background,
 * no rectangular box) inspired by simple classic hand-drawn cultivation duel figures.
 * Rendered in crisp ivory/chalk strokes with subtle dark ink fills so they stand out cleanly
 * on the dark misty cliff arena backdrop.
 */
export const FighterFigure: React.FC<FighterFigureProps> = ({
  side,
  bossId = 'boss_yeu_vuong',
  pose,
  className = '',
}) => {
  const isPlayer = side === 'player';
  const stroke = '#EDEAE2';
  const fillBody = '#14161B';
  const accent = isPlayer ? '#3FA07D' : '#C93B3B';

  if (isPlayer) {
    // Classic topknot wuxia swordsman facing right
    return (
      <svg
        viewBox="0 0 180 180"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`select-none ${className}`}
        aria-hidden="true"
      >
        {/* Ground ink shadow */}
        <ellipse cx="86" cy="162" rx="44" ry="7" fill="#000000" fillOpacity="0.55" />
        <path d="M40 163 Q86 168 134 162" stroke={stroke} strokeOpacity="0.22" strokeWidth="1.2" />

        {/* Group with pose transform */}
        <g
          transform={
            pose === 'attack'
              ? 'translate(12, -2) rotate(4 86 155)'
              : pose === 'hit'
                ? 'translate(-8, 2) rotate(-7 86 155)'
                : undefined
          }
        >
          {/* Flowing back sash ribbon */}
          <path
            d="M72 86 Q48 94 34 86 Q46 102 68 98"
            stroke={stroke}
            strokeWidth="2"
            fill={fillBody}
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Back leg (wide martial arts stance) */}
          <path
            d="M74 108 L54 134 L46 159 L60 159 L67 137 L84 114"
            fill={fillBody}
            stroke={stroke}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Front leg */}
          <path
            d="M90 108 L108 131 L115 159 L126 158 L119 126 L98 106"
            fill={fillBody}
            stroke={stroke}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Boots */}
          <path d="M44 159 L62 159 L58 152 L47 153 Z" fill={stroke} fillOpacity="0.88" />
          <path d="M113 159 L132 159 L126 152 L115 153 Z" fill={stroke} fillOpacity="0.88" />

          {/* Lower robe skirt */}
          <path
            d="M70 96 L60 124 L80 122 L86 108 L96 124 L112 119 L98 94 Z"
            fill={fillBody}
            stroke={stroke}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />

          {/* Torso robe (V-collar hanfu) */}
          <path
            d="M68 62 L98 62 L100 98 L70 98 Z"
            fill={fillBody}
            stroke={stroke}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M74 63 L88 84 L94 63" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
          <path d="M70 91 Q85 95 100 91" stroke={accent} strokeWidth="2.6" strokeLinecap="round" />

          {/* Back arm */}
          <path
            d="M69 66 L50 82 L56 96 L70 86"
            fill={fillBody}
            stroke={stroke}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <circle cx="54" cy="95" r="4.5" fill={fillBody} stroke={stroke} strokeWidth="2" />

          {/* Front arm holding straight sword */}
          {pose === 'attack' ? (
            <>
              <path
                d="M96 66 L124 72 L124 82 L94 79"
                fill={fillBody}
                stroke={stroke}
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              <circle cx="126" cy="77" r="4.5" fill={fillBody} stroke={stroke} strokeWidth="2" />
              {/* Extended straight sword + ink slash */}
              <path d="M120 77 L172 68" stroke={stroke} strokeWidth="3.2" strokeLinecap="round" />
              <path d="M125 71 L127 83" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" />
              <path
                d="M140 50 Q168 68 158 92"
                stroke={accent}
                strokeWidth="2"
                strokeOpacity="0.85"
                strokeLinecap="round"
              />
            </>
          ) : (
            <>
              <path
                d="M96 66 L114 78 L108 88 L93 78"
                fill={fillBody}
                stroke={stroke}
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              <circle cx="111" cy="83" r="4.5" fill={fillBody} stroke={stroke} strokeWidth="2" />
              {/* Sword angled forward-up (classic wuxia guard) */}
              <path d="M104 88 L156 42" stroke={stroke} strokeWidth="2.8" strokeLinecap="round" />
              <path d="M105 78 L117 90" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" />
            </>
          )}

          {/* Head + simple drawn face */}
          <circle cx="84" cy="48" r="13.5" fill={fillBody} stroke={stroke} strokeWidth="2.4" />
          {/* Hair + topknot bun (nod to uploaded reference) */}
          <path
            d="M71 46 Q73 32 85 34 Q96 34 97 46 Q89 41 71 46 Z"
            fill={stroke}
            fillOpacity="0.92"
          />
          <circle cx="78" cy="30" r="6" fill={stroke} fillOpacity="0.92" />
          <path d="M74 34 L62 29" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M74 35 L65 36" stroke={stroke} strokeWidth="1.6" strokeLinecap="round" />
          {/* Eyes & brow facing right */}
          <path d="M84 46 L90 45" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M91 46 L95 45.5" stroke={stroke} strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="88" cy="49" r="1.1" fill={stroke} />
          <circle cx="93.5" cy="49" r="1.1" fill={stroke} />
          <path d="M87 55 Q91 56 93.5 54" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" />
        </g>

        {/* Subtle hit lines */}
        {pose === 'hit' && (
          <g stroke={accent} strokeWidth="2" strokeLinecap="round">
            <path d="M114 48 L128 40" />
            <path d="M118 60 L132 62" />
            <path d="M112 72 L124 80" />
          </g>
        )}
      </svg>
    );
  }

  // ===== ENEMY / BOSS MONOCHROME LINE-ART FIGURE (facing left) =====
  const isDualBlade = bossId === 'boss_glass_cannon';
  const isTanker = bossId === 'boss_tanker';
  const isSpeed = bossId === 'boss_speed_dodge';
  const isReflect = bossId === 'boss_reflect';

  return (
    <svg
      viewBox="0 0 180 180"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`select-none ${className}`}
      aria-hidden="true"
    >
      {/* Ground ink shadow */}
      <ellipse cx="94" cy="162" rx={isTanker ? 52 : 44} ry="7.5" fill="#000000" fillOpacity="0.58" />
      <path d="M44 162 Q94 168 144 163" stroke={stroke} strokeOpacity="0.22" strokeWidth="1.2" />

      <g
        transform={
          pose === 'attack'
            ? 'translate(-12, -2) rotate(-4 94 155)'
            : pose === 'hit'
              ? 'translate(8, 2) rotate(7 94 155)'
              : undefined
        }
      >
        {/* Dynamic wild hair / cape */}
        <path
          d={
            isSpeed
              ? 'M106 60 Q142 66 156 54 Q142 82 110 86'
              : 'M106 62 Q132 76 146 98 Q128 98 108 92'
          }
          fill={fillBody}
          stroke={stroke}
          strokeWidth="2"
          strokeLinejoin="round"
        />

        {/* Legs (mirrored martial stance) */}
        <path
          d="M104 108 L126 133 L134 159 L120 159 L113 137 L96 114"
          fill={fillBody}
          stroke={stroke}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <path
          d="M88 108 L70 131 L63 159 L52 158 L59 126 L80 106"
          fill={fillBody}
          stroke={stroke}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <path d="M136 159 L118 159 L122 152 L133 153 Z" fill={stroke} fillOpacity="0.88" />
        <path d="M65 159 L46 159 L52 152 L63 153 Z" fill={stroke} fillOpacity="0.88" />

        {/* Lower robe */}
        <path
          d="M108 96 L118 124 L98 122 L92 108 L82 124 L66 119 L80 94 Z"
          fill={fillBody}
          stroke={stroke}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />

        {/* Torso */}
        <path
          d={isTanker ? 'M76 58 L116 58 L114 100 L78 100 Z' : 'M80 62 L112 62 L108 98 L78 98 Z'}
          fill={fillBody}
          stroke={stroke}
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <path d="M104 63 L90 84 L84 63" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
        <path d="M78 91 Q94 95 110 91" stroke={accent} strokeWidth="2.8" strokeLinecap="round" />

        {/* Spiked shoulders for Reflect Boss */}
        {isReflect && (
          <g fill={fillBody} stroke={stroke} strokeWidth="2" strokeLinejoin="round">
            <path d="M78 62 L66 50 L79 56 Z" />
            <path d="M110 62 L124 48 L112 58 Z" />
            <path d="M114 70 L128 65 L114 77 Z" />
          </g>
        )}

        {/* Back arm & Archetype weapon */}
        {isDualBlade ? (
          <>
            {/* Raised saber overhead (matches reference dual-blade fighter!) */}
            <path d="M108 66 L118 42 L104 34 L94 58" fill={fillBody} stroke={stroke} strokeWidth="2.2" strokeLinejoin="round" />
            <path d="M104 36 Q72 22 44 36 Q66 38 104 42 Z" fill={stroke} fillOpacity="0.9" />
            {/* Lower curved saber */}
            <path d="M82 70 L62 88 L68 97 L86 80" fill={fillBody} stroke={stroke} strokeWidth="2.2" strokeLinejoin="round" />
            <path d="M62 93 Q38 104 20 88 Q42 92 64 88 Z" fill={stroke} fillOpacity="0.9" />
          </>
        ) : isTanker ? (
          <>
            {/* Heavy octagonal iron shield in front */}
            <path d="M82 68 L62 82 L68 92 L86 80" fill={fillBody} stroke={stroke} strokeWidth="2.4" />
            <polygon
              points="52,58 76,58 84,74 84,108 76,124 52,124 44,108 44,74"
              fill={fillBody}
              stroke={stroke}
              strokeWidth="2.8"
            />
            <polygon
              points="56,66 72,66 77,77 77,105 72,116 56,116 51,105 51,77"
              stroke={accent}
              strokeWidth="1.6"
              fill="none"
            />
            <path d="M64 78 L64 104 M55 91 L73 91" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
          </>
        ) : isReflect ? (
          <>
            {/* Defensive cross-arm thorns stance */}
            <path d="M82 68 L64 80 L72 90 L90 78" fill={fillBody} stroke={stroke} strokeWidth="2.2" strokeLinejoin="round" />
            <path d="M108 68 L84 82 L78 72 L102 58" fill={fillBody} stroke={stroke} strokeWidth="2.2" strokeLinejoin="round" />
            <path d="M56 76 L64 78 L58 86 M60 92 L69 89 L66 99" stroke={accent} strokeWidth="2" strokeLinecap="round" />
            <path d="M68 62 L58 56 M76 58 L72 48" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
          </>
        ) : isSpeed ? (
          <>
            {/* Slender dagger / wind blade */}
            <path d="M82 68 L56 78 L58 88 L86 78" fill={fillBody} stroke={stroke} strokeWidth="2.1" strokeLinejoin="round" />
            <path d="M56 83 L22 72" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" />
            <path d="M108 68 L126 84 L120 92 L104 78" fill={fillBody} stroke={stroke} strokeWidth="2.1" strokeLinejoin="round" />
            <path d="M26 60 Q46 54 68 58" stroke={stroke} strokeOpacity="0.45" strokeWidth="1.5" strokeLinecap="round" />
          </>
        ) : (
          <>
            {/* Classic Yêu Vương curved greatblade */}
            <path d="M82 68 L62 84 L68 92 L86 78" fill={fillBody} stroke={stroke} strokeWidth="2.2" strokeLinejoin="round" />
            <path d="M66 88 Q36 62 24 38 Q48 48 70 84 Z" fill={stroke} fillOpacity="0.88" />
            <path d="M108 68 L124 84 L118 92 L102 78" fill={fillBody} stroke={stroke} strokeWidth="2.2" strokeLinejoin="round" />
          </>
        )}

        {/* Head + fierce brows facing left */}
        <circle cx="96" cy="48" r={isTanker ? 14 : 13.5} fill={fillBody} stroke={stroke} strokeWidth="2.4" />
        {/* Hair / horns */}
        <path
          d="M82 46 Q84 32 96 34 Q108 34 110 47 Q100 40 82 46 Z"
          fill={stroke}
          fillOpacity="0.92"
        />
        {bossId === 'boss_yeu_vuong' && (
          <>
            <path d="M88 35 L81 22 L92 32" fill={fillBody} stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
            <path d="M102 35 L110 22 L106 34" fill={fillBody} stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
          </>
        )}
        {bossId === 'boss_speed_dodge' && (
          <path d="M105 34 L124 28 L108 42" fill={stroke} fillOpacity="0.9" />
        )}
        {/* Eyes glowing subtle crimson */}
        <path d="M96 46 L89 45" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
        <path d="M88 46 L84 45.5" stroke={stroke} strokeWidth="1.6" strokeLinecap="round" />
        <circle cx="91.5" cy="49" r="1.4" fill={accent} />
        <circle cx="86" cy="49" r="1.4" fill={accent} />
        <path d="M92 55 Q88 53.5 85 55.5" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" />

        {/* Attack slash arc */}
        {pose === 'attack' && (
          <path
            d="M42 48 Q16 74 34 102"
            stroke={accent}
            strokeWidth="2.2"
            strokeOpacity="0.85"
            strokeLinecap="round"
          />
        )}
      </g>

      {/* Hit recoil sparks */}
      {pose === 'hit' && (
        <g stroke={accent} strokeWidth="2" strokeLinecap="round">
          <path d="M64 48 L50 40" />
          <path d="M60 60 L46 62" />
          <path d="M66 72 L54 80" />
        </g>
      )}
    </svg>
  );
};
