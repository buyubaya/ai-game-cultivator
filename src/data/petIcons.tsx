import React from 'react';
import { PetCategory, PetEvolutionForm } from '../types/pet';

// Artificial (4)
import petRiceballCutout from '../assets/images/pet_artificial_cutout.png';
import petSushiCutout from '../assets/images/pet_sushi_cutout.png';
import petBunCutout from '../assets/images/pet_bun_cutout.png';
import petSnowmanCutout from '../assets/images/pet_snowman_cutout.png';

// Plant (5)
import petCornCutout from '../assets/images/pet_corn_cutout.png';
import petSunflowerCutout from '../assets/images/pet_plant_cutout.png';
import petSweetpotatoCutout from '../assets/images/pet_sweetpotato_cutout.png';
import petTreantCutout from '../assets/images/pet_treant_cutout.png';
import petManeaterCutout from '../assets/images/pet_maneater_cutout.png';

// Beast (5) — chibi ink-wash upgraded for Vulture, Bee, Reindeer
import petVultureCutout from '../assets/images/pet_beast_chibi_cutout.png';
import petBeeCutout from '../assets/images/pet_bee_chibi_cutout.png';
import petBatCutout from '../assets/images/pet_bat_cutout.png';
import petRabbitCutout from '../assets/images/pet_rabbit_cutout.png';
import petReindeerCutout from '../assets/images/pet_reindeer_chibi_cutout.png';

// Channeling (4) — chibi ink-wash upgraded for Akamaru
import petAkamaruCutout from '../assets/images/pet_channeling_chibi_cutout.png';
import petSoulCutout from '../assets/images/pet_soul_cutout.png';
import petLilyCutout from '../assets/images/pet_lily_cutout.png';
import petToadlingCutout from '../assets/images/pet_toadling_cutout.png';

// Dragon (2) — chibi ink-wash upgraded for Frostbore Dragon & DarkWing
import petFrostdragonCutout from '../assets/images/pet_dragon_chibi_cutout.png';
import petDarkwingCutout from '../assets/images/pet_darkwing_chibi_cutout.png';

export const PET_SPECIES_ART: Record<string, string> = {
  pet_riceball: petRiceballCutout,
  pet_sushi: petSushiCutout,
  pet_bun: petBunCutout,
  pet_snowman: petSnowmanCutout,
  pet_corn: petCornCutout,
  pet_sunflower: petSunflowerCutout,
  pet_sweetpotato: petSweetpotatoCutout,
  pet_treant: petTreantCutout,
  pet_maneater: petManeaterCutout,
  pet_vulture: petVultureCutout,
  pet_bee: petBeeCutout,
  pet_bat: petBatCutout,
  pet_rabbit: petRabbitCutout,
  pet_reindeer: petReindeerCutout,
  pet_akamaru: petAkamaruCutout,
  pet_soul: petSoulCutout,
  pet_lily: petLilyCutout,
  pet_toadling: petToadlingCutout,
  pet_frostdragon: petFrostdragonCutout,
  pet_darkwing: petDarkwingCutout,
};

export const PET_CLAN_ART: Record<
  PetCategory,
  {
    src: string;
    frameBg: string;
    border: string;
    ink: string;
    wash: string;
    halo: string;
    monogram: string;
    sealChar: string;
  }
> = {
  artificial: {
    src: petRiceballCutout,
    frameBg: '#F4EDE0',
    border: '#B8AB93',
    ink: '#575247',
    wash: 'rgba(138, 130, 112, 0.16)',
    halo: 'rgba(138, 99, 11, 0.25)',
    monogram: 'K',
    sealChar: 'Khôi',
  },
  plant: {
    src: petSunflowerCutout,
    frameBg: '#EFF2E7',
    border: '#8EA288',
    ink: '#335B49',
    wash: 'rgba(51, 91, 73, 0.16)',
    halo: 'rgba(51, 91, 73, 0.30)',
    monogram: 'T',
    sealChar: 'Thực',
  },
  channeling: {
    src: petAkamaruCutout,
    frameBg: '#ECF1F2',
    border: '#8FA5B0',
    ink: '#2D5D75',
    wash: 'rgba(45, 93, 117, 0.16)',
    halo: 'rgba(45, 93, 117, 0.30)',
    monogram: 'D',
    sealChar: 'Dẫn',
  },
  beast: {
    src: petVultureCutout,
    frameBg: '#F4EAE5',
    border: '#BA948D',
    ink: '#9E322B',
    wash: 'rgba(184, 66, 57, 0.15)',
    halo: 'rgba(184, 66, 57, 0.32)',
    monogram: 'H',
    sealChar: 'Thú',
  },
  dragon: {
    src: petFrostdragonCutout,
    frameBg: '#F5EFE0',
    border: '#C4A55B',
    ink: '#8A630B',
    wash: 'rgba(138, 99, 11, 0.18)',
    halo: 'rgba(194, 154, 78, 0.42)',
    monogram: 'L',
    sealChar: 'Long',
  },
};

function getEvolutionFilter(form: PetEvolutionForm): string {
  if (form === 3) return 'contrast(1.06) saturate(1.09)';
  if (form === 2) return 'contrast(1.03) saturate(1.04)';
  return 'none';
}

interface PetIconProps {
  speciesId: string;
  category: PetCategory;
  form?: PetEvolutionForm;
  name: string;
  size?: number;
  className?: string;
}

/**
 * Ancient Xuan-parchment ink-wash chibi companion medallion for Pet rosters, cards, and SkillWorkbench.
 * All 20 species render cohesive chibi ink-wash cutouts inside a subtle sumi-e scroll frame that upgrades
 * cleanly across evolution forms (1 = stone hairline, 2 = antique bronze, 3 = celestial gold corner brackets).
 */
export const PetIcon: React.FC<PetIconProps> = ({
  speciesId,
  category,
  form = 1,
  name,
  size = 40,
  className = '',
}) => {
  const art = PET_CLAN_ART[category];
  const src = PET_SPECIES_ART[speciesId] || art.src;
  const borderColor = form === 3 ? '#8A630B' : form === 2 ? '#A17C28' : art.border;
  const showBrackets = form >= 2 && size >= 32;
  const pad = Math.max(2, Math.round(size * 0.07));

  return (
    <span
      role="img"
      aria-label={name}
      className={`relative inline-flex items-center justify-center shrink-0 overflow-hidden select-none rounded-[4px] ${className}`}
      style={{
        width: size,
        height: size,
        padding: pad,
        backgroundColor: art.frameBg,
        backgroundImage: `radial-gradient(circle at 50% 42%, #FAF6EC 0%, ${art.frameBg} 64%, ${art.wash} 100%)`,
        border: `1px solid ${borderColor}`,
        boxShadow:
          form === 3
            ? 'inset 0 0 0 1px rgba(138, 99, 11, 0.36), 0 1px 5px rgba(36, 38, 34, 0.12)'
            : 'inset 0 0 0 1px rgba(250, 245, 233, 0.72), 0 1px 2px rgba(36, 38, 34, 0.06)',
      }}
    >
      {/* Delicate ink-wash cloud & seal halo behind the chibi companion */}
      <svg
        aria-hidden="true"
        viewBox="0 0 40 40"
        className="pointer-events-none absolute inset-0 w-full h-full opacity-55"
      >
        <circle
          cx="20"
          cy="20"
          r="15.5"
          fill="none"
          stroke={art.ink}
          strokeOpacity={form === 3 ? '0.24' : '0.14'}
          strokeWidth="0.75"
          strokeDasharray="4 2.5"
        />
        <path
          d="M6 31 Q14 27 20 30 T34 29"
          fill="none"
          stroke={art.ink}
          strokeOpacity="0.16"
          strokeWidth="1.1"
          strokeLinecap="round"
        />
      </svg>

      {/* Ancient scroll corner brackets for Thành Trưởng / Hoàn Toàn Thể */}
      {showBrackets && (
        <svg
          aria-hidden="true"
          viewBox="0 0 40 40"
          className="pointer-events-none absolute inset-0 w-full h-full"
        >
          <path
            d="M3 8V3h5M37 8V3h-5M3 32v5h5M37 32v5h-5"
            fill="none"
            stroke={form === 3 ? '#8A630B' : '#A17C28'}
            strokeOpacity={form === 3 ? '0.85' : '0.55'}
            strokeWidth="1.35"
            strokeLinecap="square"
          />
        </svg>
      )}

      <img
        src={src}
        alt={name}
        draggable={false}
        referrerPolicy="no-referrer"
        className="relative z-[1] w-full h-full object-contain select-none"
        style={{
          filter: getEvolutionFilter(form),
        }}
      />

      {/* Tiny vermilion clan seal stamp in bottom-right on larger medallions */}
      {size >= 40 && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-[2px] right-[2px] z-[2] w-[11px] h-[11px] rounded-[1.5px] bg-[#B84239]/90 border border-[#FAF5E9]/70 flex items-center justify-center font-display text-[7px] font-bold leading-none text-[#FAF5E9]"
        >
          {art.monogram}
        </span>
      )}
    </span>
  );
};

interface PetSpriteProps {
  speciesId: string;
  category: PetCategory;
  form?: PetEvolutionForm;
  name: string;
  size?: number;
  className?: string;
}

/**
 * Transparent floating xianxia ink-wash chibi spirit companion sprite for the live Arena duel stage
 * and portrait showcase in PetsView.
 */
export const PetSprite: React.FC<PetSpriteProps> = ({
  speciesId,
  category,
  form = 1,
  name,
  size = 64,
  className = '',
}) => {
  const art = PET_CLAN_ART[category];
  const src = PET_SPECIES_ART[speciesId] || art.src;
  const grade = getEvolutionFilter(form);
  const shadow =
    form === 3
      ? `drop-shadow(0 0 8px ${art.halo}) drop-shadow(0 3px 6px rgba(36, 38, 34, 0.28))`
      : form === 2
        ? `drop-shadow(0 0 5px ${art.halo}) drop-shadow(0 3px 5px rgba(36, 38, 34, 0.24))`
        : 'drop-shadow(0 3px 5px rgba(36, 38, 34, 0.22))';

  return (
    <img
      src={src}
      alt={name}
      draggable={false}
      referrerPolicy="no-referrer"
      width={size}
      height={size}
      className={`object-contain select-none ${className}`}
      style={{
        width: size,
        height: size,
        filter: `${grade === 'none' ? '' : `${grade} `}${shadow}`.trim(),
      }}
    />
  );
};
