import React, { useId } from 'react';
import { CATEGORY_META } from './skills';
import { SkillCategory } from '../types/game';

interface SkillIconProps {
  id: string;
  name: string;
  category: SkillCategory;
  iconUrl?: string;
  size?: number;
  className?: string;
}

const BONE = '#EDEAE2';
const INK = '#0C0D10';
const GOLD = '#DFBC70';
const CRIMSON = '#D94343';

/**
 * 53 completely original Xianxia / Manhwa (Northern Blade ink-brush) SVG seals.
 * Rendered on a crisp 40x40 canvas with zero external dependencies or copyrighted assets.
 *
 * Frame tiers:
 * - Passives (p_*): Octagonal daoist stone seal (Bát Quái Ấn)
 * - Scroll / Forbidden (category === 'scroll'): Clipped crimson-gold forbidden talisman (Cấm Phù)
 * - Active Skills (40): Beveled ink-jade martial plaque (Mặc Ngọc Lệnh)
 */
function renderSkillArt(id: string, color: string): React.ReactNode {
  switch (id) {
    // =========================================================================
    // 10 PASSIVES (Distinct Daoist Elemental Crests — Bát Quái Ấn)
    // =========================================================================
    case 'p_fire':
      return (
        <>
          <circle cx="20" cy="20" r="11.5" stroke={color} strokeOpacity="0.45" strokeWidth="1" strokeDasharray="3 2.5" />
          <path d="M20 8c3.6 5.2 7.5 8 7.5 13a7.5 7.5 0 0 1-15 0c0-3.2 1.8-6 3.8-8.2-.1 2.2 1.2 3.3 1.2 3.3C17.8 12.8 18.8 10.2 20 8Z" fill={color} fillOpacity="0.28" stroke={color} strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M20 14.5c2 2.9 3.6 4.7 3.6 7a3.6 3.6 0 0 1-7.2 0c0-2.3 1.6-4.1 3.6-7Z" fill={color} />
          <path d="M20 17.5c.8 1.5 1.4 2.5 1.4 3.6a1.4 1.4 0 0 1-2.8 0c0-1.1.6-2.1 1.4-3.6Z" fill={BONE} fillOpacity="0.85" />
          <path d="M12.5 11.5l1.8 1.4M27.5 11.5l-1.8 1.4M20 5.8v2" stroke={GOLD} strokeWidth="1.1" strokeLinecap="round" strokeOpacity="0.7" />
        </>
      );

    case 'p_water':
      return (
        <>
          <circle cx="20" cy="20" r="11" stroke={color} strokeOpacity="0.5" strokeWidth="1.1" />
          <path d="M20 9.5a10.5 10.5 0 0 1 0 21c-3.3 0-5.4-2.5-5.4-5.2 0-3 2.4-5.3 5.4-5.3s5.4-2.3 5.4-5.3c0-2.7-2.1-5.2-5.4-5.2Z" fill={color} fillOpacity="0.32" stroke={color} strokeWidth="1.2" />
          <circle cx="20" cy="14.7" r="2" fill={BONE} fillOpacity="0.9" />
          <circle cx="20" cy="25.3" r="2" fill={INK} stroke={color} strokeWidth="1.1" />
          <path d="M8.5 22c2-3.5 5-4 7-3M24.5 21c2 1 5 .5 7-3" stroke={BONE} strokeOpacity="0.45" strokeWidth="1.1" strokeLinecap="round" />
        </>
      );

    case 'p_earth':
      return (
        <>
          <polygon points="20,7.5 31,14 31,26 20,32.5 9,26 9,14" stroke={color} strokeOpacity="0.45" strokeWidth="1.1" fill={color} fillOpacity="0.1" />
          <path d="M10.5 25.5L16.5 15l4 5.5 3.5-6.5 5.5 11.5H10.5Z" fill={color} fillOpacity="0.38" stroke={color} strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M16.5 15l1.8 4.2M24 14l-.9 5.5" stroke={BONE} strokeOpacity="0.65" strokeWidth="1.1" strokeLinecap="round" />
          <path d="M12.5 28.5h15" stroke={GOLD} strokeWidth="1.4" strokeLinecap="round" strokeOpacity="0.75" />
        </>
      );

    case 'p_lightning':
      return (
        <>
          <polygon points="20,7.5 32.5,20 20,32.5 7.5,20" stroke={color} strokeOpacity="0.55" strokeWidth="1.1" fill={color} fillOpacity="0.12" />
          <path d="M22.2 9.5L13 21.2h6.2l-1.4 9.5L27 18.8h-6.4l1.6-9.3Z" fill={color} stroke={BONE} strokeWidth="1.05" strokeLinejoin="round" />
          <path d="M9.5 13l2.2 1.2M28.5 25.8l2 1.2M29.8 11.5l-2.3 1.5M10.5 27l2.2-1.5" stroke={color} strokeWidth="1.2" strokeLinecap="round" strokeOpacity="0.85" />
        </>
      );

    case 'p_wind':
      return (
        <>
          <circle cx="20" cy="20" r="10.5" stroke={color} strokeOpacity="0.35" strokeWidth="1" strokeDasharray="5 3" />
          <path d="M10.5 18.5c2.2-6 9.5-9.2 14.8-5.5 3.4 2.4 2.2 6.8-1.5 6.8-2.6 0-3.6-2-2.8-3.8" stroke={color} strokeWidth="1.8" strokeLinecap="round" fill="none" />
          <path d="M29.5 21.5c-2.2 6-9.5 9.2-14.8 5.5-3.4-2.4-2.2-6.8 1.5-6.8 2.6 0 3.6 2 2.8 3.8" stroke={BONE} strokeOpacity="0.82" strokeWidth="1.4" strokeLinecap="round" fill="none" />
          <circle cx="20" cy="20" r="1.9" fill={color} />
        </>
      );

    case 'p_body':
      return (
        <>
          <path d="M20 8l9.5 5.2v9.8c0 5-4 8.2-9.5 9.5-5.5-1.3-9.5-4.5-9.5-9.5v-9.8L20 8Z" fill={color} fillOpacity="0.2" stroke={color} strokeWidth="1.35" strokeLinejoin="round" />
          <path d="M20 12.2l4.8 7.8L20 27.8 15.2 20 20 12.2Z" fill={color} fillOpacity="0.48" stroke={GOLD} strokeWidth="1.1" />
          <path d="M14 20h12M20 14.5v11" stroke={BONE} strokeOpacity="0.72" strokeWidth="1.15" strokeLinecap="round" />
        </>
      );

    case 'p_tool':
      return (
        <>
          <circle cx="20" cy="20" r="8.5" stroke={color} strokeOpacity="0.45" strokeWidth="1" />
          <path d="M20 7.2l2.8 9.2L32.8 20l-9.2 2.8L20 32.8l-2.8-9.2L7.2 20l9.2-2.8L20 7.2Z" fill={color} fillOpacity="0.3" stroke={color} strokeWidth="1.35" strokeLinejoin="round" />
          <circle cx="20" cy="20" r="3" fill={INK} stroke={BONE} strokeWidth="1.2" />
          <circle cx="20" cy="20" r="1" fill={color} />
        </>
      );

    case 'p_seal':
      return (
        <>
          <rect x="17" y="7" width="6" height="26" rx="0.8" fill={color} fillOpacity="0.22" stroke={color} strokeWidth="1.2" />
          <rect x="7" y="17" width="26" height="6" rx="0.8" fill={color} fillOpacity="0.22" stroke={color} strokeWidth="1.2" />
          <path d="M20 11.5l8.5 8.5-8.5 8.5-8.5-8.5 8.5-8.5Z" fill={INK} fillOpacity="0.65" stroke={BONE} strokeWidth="1.15" />
          <circle cx="20" cy="20" r="2.6" fill={color} />
        </>
      );

    case 'p_illusion':
      return (
        <>
          <path d="M7.5 20c3.2-6 7.4-8.5 12.5-8.5s9.3 2.5 12.5 8.5c-3.2 6-7.4 8.5-12.5 8.5S10.7 26 7.5 20Z" fill={color} fillOpacity="0.16" stroke={color} strokeWidth="1.35" />
          <path d="M20 14.5a5.5 5.5 0 0 1 0 11 3.6 3.6 0 0 0 0-11Z" fill={BONE} fillOpacity="0.92" />
          <circle cx="17.8" cy="20" r="1.5" fill={color} />
          <path d="M13 10.5l1.5 2M27 10.5l-1.5 2M13 29.5l1.5-2M27 29.5l-1.5-2" stroke={color} strokeOpacity="0.55" strokeWidth="1.1" strokeLinecap="round" />
        </>
      );

    case 'p_healing':
      return (
        <>
          <circle cx="20" cy="20" r="11" fill={color} fillOpacity="0.14" stroke={color} strokeWidth="1.3" />
          <circle cx="20" cy="20" r="8" stroke={BONE} strokeOpacity="0.35" strokeWidth="0.9" strokeDasharray="2.5 2" />
          <path d="M20 11.5c2.2 3.3 2.2 6.2 0 8.5-2.2-2.3-2.2-5.2 0-8.5Z" fill={color} stroke={BONE} strokeWidth="0.9" />
          <path d="M20 28.5c-2.2-3.3-2.2-6.2 0-8.5 2.2 2.3 2.2 5.2 0 8.5Z" fill={color} stroke={BONE} strokeWidth="0.9" />
          <path d="M11.5 20c3.3-2.2 6.2-2.2 8.5 0-2.3 2.2-5.2 2.2-8.5 0Z" fill={color} fillOpacity="0.8" />
          <path d="M28.5 20c-3.3-2.2-6.2-2.2-8.5 0 2.3 2.2 5.2 2.2 8.5 0Z" fill={color} fillOpacity="0.8" />
          <circle cx="20" cy="20" r="2" fill={GOLD} />
        </>
      );

    // =========================================================================
    // FIRE (4 active skills)
    // =========================================================================
    case 'fireball': // Viêm Cầu — ink-brush flame comet with dry-brush tail & charcoal contour
      return (
        <>
          <path d="M7.5 31C11 24.5 14.5 20.5 19 17.5" stroke={color} strokeOpacity="0.55" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M8.5 26.5c2.2-2.6 4.5-4.8 7-6.5" stroke={INK} strokeWidth="1.6" strokeLinecap="round" />
          <path d="M11 21.5c1.8-2.2 3.8-4 6-5.2" stroke={GOLD} strokeOpacity="0.68" strokeWidth="1.2" strokeLinecap="round" />
          <path d="M24 8.2c4.4 2.3 8.2 7 7.8 11.8a9.2 9.2 0 0 1-18.3.4c-.1-3.3 1.7-6.6 4.7-8.8-.2 2.1.8 3.2.8 3.2 1-2.8 2.8-5 5-6.6Z" fill={color} fillOpacity="0.46" stroke={color} strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M19.5 11.2c3.8-1.4 8.5.4 10.6 4.2 2 3.6 1.2 8.4-2.2 11 2.4-2.8 2.6-7.2.6-10.2-1.8-2.8-5.4-4-9-5Z" fill={INK} fillOpacity="0.82" />
          <circle cx="22.8" cy="20.4" r="5.2" fill={color} />
          <ellipse cx="23.4" cy="19.8" rx="2.6" ry="2.2" fill={BONE} fillOpacity="0.9" />
          <circle cx="10.5" cy="14" r="1.1" fill={GOLD} />
          <circle cx="31.5" cy="9.5" r="1" fill={color} />
        </>
      );

    case 'balsam': // Tán Hỏa Liên — hand-brushed cinnabar fire lotus petals
      return (
        <>
          <path d="M20 7.2c2.8 4.2 2.6 8.4 0 12.8-2.6-4.4-2.8-8.6 0-12.8Z" fill={color} stroke={INK} strokeWidth="1.1" strokeLinejoin="round" />
          <path d="M20 20c4.6-2 8.4-4.7 11.2-9-.8 5.4-3.8 9-11.2 9Z" fill={color} fillOpacity="0.85" stroke={INK} strokeWidth="0.95" />
          <path d="M20 20c-4.6-2-8.4-4.7-11.2-9 .8 5.4 3.8 9 11.2 9Z" fill={color} fillOpacity="0.85" stroke={INK} strokeWidth="0.95" />
          <path d="M20 20c5.2 1 9 2.7 11.6 6.8-4.8.5-8.9-1.4-11.6-6.8Z" fill={color} fillOpacity="0.62" />
          <path d="M20 20c-5.2 1-9 2.7-11.6 6.8 4.8.5 8.9-1.4 11.6-6.8Z" fill={color} fillOpacity="0.62" />
          <path d="M10.5 30.8c3.2-1.8 6.3-2.6 9.5-2.6s6.3.8 9.5 2.6" stroke={GOLD} strokeWidth="1.2" strokeLinecap="round" strokeOpacity="0.78" />
          <circle cx="20" cy="20" r="2.8" fill={GOLD} stroke={INK} strokeWidth="1.1" />
          <circle cx="13.5" cy="9.2" r="1" fill={BONE} fillOpacity="0.78" />
          <circle cx="26.5" cy="9.4" r="1" fill={GOLD} />
        </>
      );

    case 'bloodboil': // Phần Huyết Quyết — archaic ink-outlined blood droplet & brush qi
      return (
        <>
          <path d="M20 7.4c-4.6 7.1-9.2 12-9.2 17.2a9.2 9.2 0 0 0 18.4 0c0-5.2-4.6-10.1-9.2-17.2Z" fill={CRIMSON} fillOpacity="0.46" stroke={CRIMSON} strokeWidth="1.5" />
          <path d="M20 13.4c-2.6 4.2-4.8 7.3-4.8 10.7a4.8 4.8 0 0 0 9.6 0c0-3.4-2.2-6.5-4.8-10.7Z" fill={color} fillOpacity="0.9" stroke={INK} strokeWidth="0.9" />
          <path d="M9 19.8c6.8-2.6 13.8-4.4 22-5.6" stroke={BONE} strokeOpacity="0.82" strokeWidth="1.3" strokeLinecap="round" />
          <path d="M8.5 25.2c7.5-2 15.2-3.2 23-3.8" stroke={INK} strokeOpacity="0.85" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="17.5" cy="24" r="1.2" fill={BONE} fillOpacity="0.88" />
          <circle cx="22.8" cy="27" r="1" fill={GOLD} />
          <path d="M16 9.5l1.4-2.4M24 9.5l-1.4-2.4" stroke={GOLD} strokeWidth="1.2" strokeLinecap="round" />
        </>
      );

    case 'sunset': // Tịch Dương — sumi-e Enso setting sun over ink mountain ridge
      return (
        <>
          <path d="M11 23a9 9 0 0 1 18 0Z" fill={color} fillOpacity="0.86" stroke={GOLD} strokeWidth="1" />
          <path d="M10.2 20.8c1-4.8 5.2-8.2 10.2-8.2 4.8 0 8.8 3.2 9.8 7.8" fill="none" stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
          <path d="M20 7.4v3.4M11.2 11l2.5 2.2M28.8 11l-2.5 2.2" stroke={GOLD} strokeWidth="1.2" strokeLinecap="round" strokeOpacity="0.82" />
          <path d="M15.4 23a4.6 4.6 0 0 1 9.2 0Z" fill={INK} fillOpacity="0.72" />
          <path d="M6.5 26.5L12.5 22l4.5 3.5L22.5 21l4.8 4 6.2-2.5V32H6.5v-5.5Z" fill={INK} stroke={color} strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M6.5 23h27" stroke={BONE} strokeOpacity="0.58" strokeWidth="1.1" strokeLinecap="round" />
        </>
      );

    // =========================================================================
    // WATER (4 active skills)
    // =========================================================================
    case 'mist_hide': // Vụ Ẩn — ink-wash auspicious cloud mist veiling crescent moon
      return (
        <>
          <circle cx="24" cy="14" r="5" fill={BONE} fillOpacity="0.16" />
          <path d="M25.5 9.8a5 5 0 1 0 3.2 7.5 4.2 4.2 0 1 1-3.2-7.5Z" fill={BONE} fillOpacity="0.84" stroke={INK} strokeWidth="0.7" />
          <path d="M6 17.5c3.6-3.4 7.6 2.2 11.6-.9s7.8 2.4 16-.8" stroke={color} strokeWidth="2.3" strokeLinecap="round" fill="none" />
          <path d="M6.5 18.6c3.8-2.8 7.6 1.8 11.6-.8s7.2 1.9 14.5-.6" stroke={INK} strokeOpacity="0.78" strokeWidth="1.2" strokeLinecap="round" fill="none" />
          <path d="M5.5 23.2c4-2.8 8.5 2.6 13 0s8 2.4 16-.2" stroke={BONE} strokeOpacity="0.74" strokeWidth="2.0" strokeLinecap="round" fill="none" />
          <path d="M8.5 28.5c4-2 8.2 2 12.2 0s7.5 1.8 11.8-.3" stroke={color} strokeOpacity="0.68" strokeWidth="1.8" strokeLinecap="round" fill="none" />
        </>
      );

    case 'giant_waterfall': // Đại Bộc Bố — rolling sumi-e great wave cresting forward
      return (
        <>
          <path d="M7 29.5c2.2-6 5.8-12 11.5-15.8 5.2-3.5 11.2-3.5 13.5.5-3.2-1.2-6.2-.2-7.4 2.4 2.6.2 4.8 1.5 5.8 3.6-4.2-.8-7.4 1.2-8.2 4.4 1.8 1.8 4.4 3.4 7 4.9H7Z" fill={color} fillOpacity="0.62" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M18.8 13.4c5.2-3.3 10.8-3 13 .8-1.6-.5-3-.2-4 .6-1.8-2-4.8-2-6.6-.2 1.2.8 2 1.8 2.2 3 2.5-.2 4.8 1 6 2.8-2.8-1.2-5.6-.8-7.4 1.2-1.6-2-2.8-4.8-3.2-8.2Z" fill={BONE} stroke={INK} strokeWidth="1.1" strokeLinejoin="round" />
          <path d="M10.5 27.5c3-4.6 6.2-8.4 10.2-10.8" stroke={BONE} strokeOpacity="0.82" strokeWidth="1.35" strokeLinecap="round" fill="none" />
          <circle cx="32.2" cy="11.2" r="1.2" fill={BONE} stroke={INK} strokeWidth="0.7" />
        </>
      );

    case 'crystal_blade': // Băng Tinh Kiếm — ink-brushed frost jian blade radiating shards
      return (
        <>
          <path d="M29.5 7.5L14 23l-3.5 3.5L13.5 29.5 17 26 32.5 10.5l-3-3Z" fill={color} fillOpacity="0.4" stroke={INK} strokeWidth="1.35" strokeLinejoin="round" />
          <path d="M30.5 9.5L13 27" stroke={BONE} strokeWidth="1.7" strokeLinecap="round" />
          <path d="M12.5 21.5l6 6" stroke={GOLD} strokeWidth="2.1" strokeLinecap="round" />
          <path d="M10.5 11.5l3 2.5-1.5 3.2-3-2.5 1.5-3.2ZM27.5 22.5l3.2 1-1 3.3-3.2-1 1-3.3Z" fill={color} fillOpacity="0.8" stroke={INK} strokeWidth="0.9" />
          <path d="M19 9l1.2 3M28 19l3 .8" stroke={BONE} strokeOpacity="0.72" strokeWidth="1.1" strokeLinecap="round" />
        </>
      );

    case 'prayer': // Kỳ Đảo — broken Enso water-jade barrier & blessing ripple
      return (
        <>
          <path d="M10.5 16.5C12.2 10 20 6.8 25.8 10.2C30.8 13.2 31.8 21.4 27 25.8C22 30.2 13.5 29 10.5 23.2" fill={color} fillOpacity="0.14" stroke={color} strokeWidth="1.4" strokeLinecap="round" />
          <path d="M13 13C17.5 9 24.5 9.5 28 14.5" stroke={INK} strokeOpacity="0.75" strokeWidth="1.2" strokeLinecap="round" fill="none" />
          <path d="M20 9.5l2.8 6 6.2 2.8-6.2 2.8-2.8 6-2.8-6-6.2-2.8 6.2-2.8L20 9.5Z" fill={color} fillOpacity="0.52" stroke={INK} strokeWidth="1.05" strokeLinejoin="round" />
          <circle cx="20" cy="18.3" r="2.5" fill={BONE} stroke={INK} strokeWidth="0.6" />
          <path d="M9.5 29.8c3.6-2.2 6.8 1 10.5-1s6.9 1 10.5-1" stroke={color} strokeWidth="1.6" strokeLinecap="round" fill="none" />
        </>
      );

    // =========================================================================
    // EARTH (4 active skills)
    // =========================================================================
    case 'great_mud_river': // Thổ Lưu Hà — ink-wash canyon mud torrent
      return (
        <>
          <path d="M7 11.5l6.5 4L10 29H7V11.5ZM33 11.5l-6.5 4L30 29h3V11.5Z" fill={color} fillOpacity="0.34" stroke={INK} strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M13 28.5c2-4.5 5-6 7-11 2 5 5 6.5 7 11" fill={color} fillOpacity="0.38" stroke={BONE} strokeOpacity="0.82" strokeWidth="1.3" strokeLinecap="round" />
          <path d="M11 23.5c3-2.2 5.8 2.2 9 0s6 2.2 9 0" stroke={INK} strokeWidth="1.9" strokeLinecap="round" fill="none" />
          <circle cx="16.5" cy="13.5" r="1.5" fill={color} stroke={INK} strokeWidth="0.6" />
          <circle cx="23.5" cy="12" r="1.2" fill={GOLD} />
        </>
      );

    case 'detonating_clay': // Đất Sét Nổ — cracked clay talisman erupting with cinnabar ink
      return (
        <>
          <path d="M20 6.5v5M20 28.5v5M6.5 20h5M28.5 20h5M10.5 10.5l3.5 3.5M26 26l3.5 3.5M29.5 10.5L26 14M14 26l-3.5 3.5" stroke={color} strokeWidth="1.6" strokeLinecap="round" />
          <polygon points="20,11.5 26.8,15.5 28.2,22.8 22.5,28 14.2,27.2 11.8,20 14.8,13.5" fill={BONE} fillOpacity="0.88" stroke={INK} strokeWidth="1.45" strokeLinejoin="round" />
          <path d="M18 15l2.5 4.8 4.2-.6M20.2 20l-2.6 5.6" stroke={CRIMSON} strokeWidth="1.55" strokeLinecap="round" />
          <circle cx="20" cy="20" r="2" fill={CRIMSON} />
        </>
      );

    case 'earth_prison': // Thổ Lao — jagged ink-hatched stone cage pillars
      return (
        <>
          <rect x="9" y="10" width="22" height="20" rx="1" fill={INK} fillOpacity="0.72" stroke={color} strokeWidth="1.6" />
          <path d="M14.5 10v20M20 10v20M25.5 10v20" stroke={color} strokeWidth="2.1" />
          <path d="M13.5 10v20M19 10v20M24.5 10v20" stroke={INK} strokeWidth="0.9" opacity="0.8" />
          <path d="M9 17.5h22M9 24h22" stroke={GOLD} strokeWidth="1.35" strokeOpacity="0.82" />
          <path d="M14.5 10l-1.5-2.5M20 10V7M25.5 10l1.5-2.5" stroke={BONE} strokeOpacity="0.72" strokeWidth="1.2" strokeLinecap="round" />
          <circle cx="20" cy="20.7" r="2.2" fill={CRIMSON} fillOpacity="0.9" />
        </>
      );

    case 'mud_wall': // Thổ Bích — carved sumi-e monolith wall with ink cracks
      return (
        <>
          <path d="M7.5 31V14l5-4.5 7.5 3.5 7.5-3.5 5 4.5v17H7.5Z" fill={color} fillOpacity="0.44" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M7.5 21h25M14 10v21M26 10v21" stroke={INK} strokeOpacity="0.82" strokeWidth="1.35" />
          <path d="M20 14.5l-2 4.5 3.5 2.5-1.5 5.5" stroke={GOLD} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M11 14l1.5-1.5 6.5 3" stroke={BONE} strokeOpacity="0.72" strokeWidth="1.1" strokeLinecap="round" />
        </>
      );

    // =========================================================================
    // LIGHTNING (4 active skills)
    // =========================================================================
    case 'thunderfall': // Lôi Giáng — antique gold-ink thunder dagger & storm arc (swapped with Phi Lôi Thần)
      return (
        <>
          <path d="M7 22.5c3.5-5.5 8-8 14-8s9.5 3 12 8" stroke={INK} strokeWidth="2.1" strokeLinecap="round" fill="none" />
          <path d="M28.5 11.5L19.5 20.5 14 26l-3.5-3.5 5.5-5.5L25 8l3.5 3.5Z" fill={color} fillOpacity="0.48" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M27.5 10l-14 14" stroke={BONE} strokeWidth="1.4" strokeLinecap="round" />
          <path d="M10.5 27.5l-2.5 4M24.5 20l4 2.5-3.5 4 3 4.5" stroke={GOLD} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </>
      );

    case 'chidori': // Lôi Thiết — crackling ink-brush diagonal lightning spear
      return (
        <>
          <path d="M8.5 31.5L30.5 9.5" stroke={INK} strokeWidth="4.4" strokeLinecap="round" />
          <path d="M8.5 31.5L30.5 9.5" stroke={BONE} strokeWidth="2.0" strokeLinecap="round" />
          <path d="M9.5 18.5l5.5-2.8-1-5 5.5 3.5 5.8-3.8" stroke={INK} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M9.5 18.5l5.5-2.8-1-5 5.5 3.5 5.8-3.8" stroke={color} strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M14.5 30l4.2-2.5 2.5 4.2 4.8-5.5 4.5-.8" stroke={color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <circle cx="29.5" cy="10.5" r="3.4" fill={BONE} stroke={INK} strokeWidth="1.4" />
        </>
      );

    case 'static_field': // Lôi Từ Thuẫn — hand-inked hexagonal thunder seal dome
      return (
        <>
          <polygon points="20,7.5 30.5,13.5 30.5,26.5 20,32.5 9.5,26.5 9.5,13.5" fill={color} fillOpacity="0.28" stroke={INK} strokeWidth="1.75" strokeLinejoin="round" />
          <polygon points="20,11 27.5,15.2 27.5,24.8 20,29 12.5,24.8 12.5,15.2" stroke={GOLD} strokeOpacity="0.82" strokeWidth="1.1" strokeDasharray="3 2.5" fill="none" />
          <path d="M21.2 12.5l-5 8h4l-1.5 7 5.5-8.5h-4.2l1.2-6.5Z" fill={BONE} stroke={INK} strokeWidth="1.25" strokeLinejoin="round" />
        </>
      );

    case 'flying_thunder_god': // Phi Lôi Thần — purple ink-bordered cloud & tribulation bolt (swapped with Lôi Giáng)
      return (
        <>
          <path d="M8.5 14a4.4 4.4 0 0 1 4-4.5 5.8 5.8 0 0 1 11.4-1 4.2 4.2 0 0 1 6 5.5H8.5Z" fill={color} fillOpacity="0.82" stroke={INK} strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M21.5 11.5L13 22.8h5.8l-1.5 10L27.5 19.5h-6.2l.2-8Z" fill={BONE} stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M20.6 14l-5 7.4h4.4l-.8 6.4" stroke={color} strokeWidth="1.15" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M9 28.5l4-3.5M31 28l-4-3.5" stroke={GOLD} strokeWidth="1.35" strokeLinecap="round" />
        </>
      );

    // =========================================================================
    // WIND (4 active skills)
    // =========================================================================
    case 'quickstep': // Thuấn Bộ — calligraphic dry-brush velocity slash streaks
      return (
        <>
          <path d="M7 13.5h17.5a3.5 3.5 0 1 0-3-5.2" stroke={INK} strokeWidth="2.4" strokeLinecap="round" fill="none" />
          <path d="M7 13.5h17.5a3.5 3.5 0 1 0-3-5.2" stroke={color} strokeWidth="1.2" strokeLinecap="round" fill="none" />
          <path d="M10.5 20.5h20a3.5 3.5 0 1 1-3 5.2" stroke={INK} strokeWidth="2.4" strokeLinecap="round" fill="none" />
          <path d="M10.5 20.5h20a3.5 3.5 0 1 1-3 5.2" stroke={BONE} strokeWidth="1.2" strokeLinecap="round" fill="none" />
          <path d="M7.5 28h14.5" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M28.5 11l3 3.2-3 3.2" stroke={GOLD} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </>
      );

    case 'windstorm_array': // Phong Bạo Trận — broken Enso ink cyclone blades
      return (
        <>
          <path d="M20 7.5a12.5 12.5 0 0 1 11.2 18" stroke={INK} strokeWidth="2.5" strokeLinecap="round" fill="none" />
          <path d="M20 32.5a12.5 12.5 0 0 1-11.2-18" stroke={color} strokeWidth="2.2" strokeLinecap="round" fill="none" />
          <path d="M20 12.5a7.5 7.5 0 0 1 6.8 10.5M20 27.5a7.5 7.5 0 0 1-6.8-10.5" stroke={BONE} strokeWidth="1.5" strokeLinecap="round" fill="none" />
          <circle cx="20" cy="20" r="3.4" fill={INK} stroke={BONE} strokeWidth="1.3" />
          <circle cx="20" cy="20" r="1.2" fill={color} />
        </>
      );

    case 'gale_palm': // Liệt Phong Chưởng — sweeping brushed crescent palm blast
      return (
        <>
          <path d="M10 29c4.5-3.5 8-9.5 10-20.5 3 8 6.5 12.5 11.5 16.5-6.5 1.5-13.5 3-21.5 4Z" fill={color} fillOpacity="0.46" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M14 27c3.5-2.5 6-7 7.2-14.5 1.5 5 3.8 8.2 6.8 11" stroke={BONE} strokeWidth="1.35" strokeLinecap="round" fill="none" />
          <path d="M7.5 17.5l6.5-1.5M7 22l5-1" stroke={INK} strokeOpacity="0.82" strokeWidth="1.45" strokeLinecap="round" />
        </>
      );

    case 'rasengan': // Loa Toàn Hoàn — swirling sumi-e qi vortex sphere
      return (
        <>
          <circle cx="20" cy="20" r="11" fill={color} fillOpacity="0.34" stroke={INK} strokeWidth="1.75" />
          <path d="M12.5 16.5c3.5-5 11.5-5.5 15 0M13 24c3.5 5 11 4.8 14.5-.8" stroke={BONE} strokeWidth="1.6" strokeLinecap="round" fill="none" />
          <path d="M20 9.5c4.5 3.5 4.8 11 0 15.5M20 30.5c-4.5-3.5-4.8-11 0-15.5" stroke={INK} strokeOpacity="0.82" strokeWidth="1.4" strokeLinecap="round" fill="none" />
          <circle cx="20" cy="20" r="3.6" fill={BONE} stroke={INK} strokeWidth="1.1" />
        </>
      );

    // =========================================================================
    // BODY (4 active skills)
    // =========================================================================
    case 'lotus_skill': // Liên Hoa — sumi-e golden-cinnabar spirit lotus with ink ribbons
      return (
        <>
          <path d="M20 7.5c4 5 4 10.5 0 16.5-4-6-4-11.5 0-16.5Z" fill={BONE} fillOpacity="0.88" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M20 24c-6-1.2-9.5-5.2-10.5-11 5.2.8 8.8 3.8 10.5 11Z" fill={color} fillOpacity="0.56" stroke={INK} strokeWidth="1.55" strokeLinejoin="round" />
          <path d="M20 24c6-1.2 9.5-5.2 10.5-11-5.2.8-8.8 3.8-10.5 11Z" fill={CRIMSON} fillOpacity="0.52" stroke={INK} strokeWidth="1.55" strokeLinejoin="round" />
          <path d="M8.5 29c4.5-2.5 18.5-2.5 23 0" stroke={INK} strokeWidth="2.4" strokeLinecap="round" fill="none" />
          <path d="M8.5 29c4.5-2.5 18.5-2.5 23 0" stroke={GOLD} strokeWidth="1.25" strokeLinecap="round" fill="none" />
          <path d="M12.5 26.5c3-1.5 12-1.5 15 0" stroke={BONE} strokeOpacity="0.72" strokeWidth="1.1" strokeLinecap="round" fill="none" />
        </>
      );

    case 'great_strength': // Quái Lực — heavy ink-outlined bronze fist with impact cracks
      return (
        <>
          <path d="M10.5 23l5-10h9l5.5 7-4 8.5H14.5l-4-5.5Z" fill={color} fillOpacity="0.52" stroke={INK} strokeWidth="1.85" strokeLinejoin="round" />
          <path d="M15.5 18h9M17 22.8h6" stroke={BONE} strokeOpacity="0.88" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M8 29l4.5-2M32 29l-4.5-2M12 8.5l2.2 2.5M28 8.5l-2.2 2.5M20 6.5v3.5" stroke={INK} strokeWidth="2.1" strokeLinecap="round" />
          <path d="M8 29l4.5-2M32 29l-4.5-2M20 6.5v3.5" stroke={GOLD} strokeWidth="1.1" strokeLinecap="round" />
        </>
      );

    case 'eight_trigram_palm': // Bát Quái Chưởng — ink-brushed octagonal bagua seal
      return (
        <>
          <polygon points="20,6.8 29.3,10.7 33.2,20 29.3,29.3 20,33.2 10.7,29.3 6.8,20 10.7,10.7" fill={color} fillOpacity="0.24" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
          <polygon points="20,9.4 27.5,12.5 30.6,20 27.5,27.5 20,30.6 12.5,27.5 9.4,20 12.5,12.5" fill="none" stroke={GOLD} strokeOpacity="0.72" strokeWidth="1.0" />
          <circle cx="20" cy="20" r="6.8" stroke={INK} strokeWidth="1.45" fill={BONE} fillOpacity="0.82" />
          <path d="M20 13.2a6.8 6.8 0 0 1 0 13.6 3.4 3.4 0 0 1 0-6.8 3.4 3.4 0 0 0 0-6.8Z" fill={INK} />
          <circle cx="20" cy="16.6" r="1.2" fill={BONE} />
          <circle cx="20" cy="23.4" r="1.2" fill={INK} />
        </>
      );

    case 'eight_inner_gates': // Bát Môn Độn Giáp — cinnabar-ink heavenly gate & brushed flame
      return (
        <>
          <path d="M7 11.5h26M9.5 16h21" stroke={INK} strokeWidth="3.6" strokeLinecap="round" />
          <path d="M7 11.5h26M9.5 16h21" stroke={CRIMSON} strokeWidth="1.9" strokeLinecap="round" />
          <path d="M12.5 12v19.5M27.5 12v19.5" stroke={INK} strokeWidth="3.4" strokeLinecap="round" />
          <path d="M12.5 12v19.5M27.5 12v19.5" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M20 29.5c-2.8-3.8-3.6-7-1.6-10.8 1.5-2.8 1.6-6.2 1.6-6.2s3.8 4 3.8 8.8c0 3-1.2 5.8-3.8 8.2Z" fill={GOLD} fillOpacity="0.92" stroke={INK} strokeWidth="1.35" strokeLinejoin="round" />
          <path d="M7 31.5h26" stroke={INK} strokeOpacity="0.82" strokeWidth="1.6" strokeLinecap="round" />
        </>
      );

    // =========================================================================
    // TOOL (4 active skills)
    // =========================================================================
    case 'puppet': // Khôi Lỗi — ink-drawn war marionette suspended by taut threads
      return (
        <>
          <path d="M10 7.5l10 5 10-5M11.5 18.5l8.5-3 8.5 3" stroke={INK} strokeOpacity="0.72" strokeWidth="1.15" strokeDasharray="2.5 1.8" />
          <circle cx="20" cy="12.5" r="4.1" fill={color} fillOpacity="0.54" stroke={INK} strokeWidth="1.6" />
          <circle cx="18.6" cy="12.2" r="0.9" fill={BONE} />
          <circle cx="21.4" cy="12.2" r="0.9" fill={BONE} />
          <path d="M20 16.5v9M13 20l7 1.5 7-1.5M14.5 31.5l5.5-6 5.5 6" stroke={INK} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M20 16.5v9M13 20l7 1.5 7-1.5M14.5 31.5l5.5-6 5.5 6" stroke={color} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );

    case 'bomb': // Bạo Viêm Châu — iron-ink incendiary orb with cinnabar spark fuse
      return (
        <>
          <circle cx="18.5" cy="22.8" r="9.2" fill={INK} stroke={INK} strokeWidth="1.6" />
          <circle cx="18.5" cy="22.8" r="7.8" fill={color} fillOpacity="0.28" stroke={BONE} strokeOpacity="0.35" strokeWidth="0.9" />
          <path d="M13 20.5a5.5 5.5 0 0 1 5-4" stroke={BONE} strokeOpacity="0.78" strokeWidth="1.4" strokeLinecap="round" fill="none" />
          <path d="M24 14.5l3.5-4.5" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
          <path d="M24 14.5l3.5-4.5" stroke={GOLD} strokeWidth="1.4" strokeLinecap="round" />
          <path d="M29.5 6.5v3.5M26.5 9.5h6M28 8l3 3M31 8l-3 3" stroke={CRIMSON} strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="18.5" cy="22.8" r="2.6" fill={GOLD} fillOpacity="0.78" />
        </>
      );

    case 'liquor': // Túy Tửu — calligraphy-outlined wine gourd with cinnabar tie
      return (
        <>
          <path d="M17.5 10.5c1.5-2 3.5-1.5 5-3.5" stroke={INK} strokeOpacity="0.72" strokeWidth="1.3" strokeLinecap="round" fill="none" />
          <path d="M16.5 9.5h7l-1.5 4.2c3.5 1.8 6 4.8 6 8.8a8 8 0 0 1-16 0c0-4 2.5-7 6-8.8L16.5 9.5Z" fill={color} fillOpacity="0.48" stroke={INK} strokeWidth="1.75" strokeLinejoin="round" />
          <path d="M14.5 16.5h11" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
          <path d="M14.5 16.5h11" stroke={CRIMSON} strokeWidth="1.5" strokeLinecap="round" />
          <path d="M14 23.5c2.5-1.5 4.5 1.5 6.5 0s3.5 1.2 5.5 0" stroke={BONE} strokeOpacity="0.86" strokeWidth="1.3" strokeLinecap="round" fill="none" />
        </>
      );

    case 'snared': // Cạm Bẫy — iron-ink serrated jaw-trap & cross wires
      return (
        <>
          <circle cx="20" cy="20" r="11" stroke={INK} strokeOpacity="0.58" strokeWidth="1.4" strokeDasharray="3 2.5" fill="none" />
          <path d="M10.5 22c2-7 17-7 19 0" stroke={INK} strokeWidth="2.8" strokeLinecap="round" fill="none" />
          <path d="M10.5 22c2-7 17-7 19 0" stroke={BONE} strokeWidth="1.3" strokeLinecap="round" fill="none" />
          <path d="M10.5 18c2 7 17 7 19 0" stroke={INK} strokeWidth="2.8" strokeLinecap="round" fill="none" />
          <path d="M10.5 18c2 7 17 7 19 0" stroke={color} strokeWidth="1.3" strokeLinecap="round" fill="none" />
          <path d="M14 16l2 4 2-4 2 4 2-4 2 4 2-4" stroke={CRIMSON} strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M8.5 8.5l23 23M31.5 8.5l-23 23" stroke={INK} strokeOpacity="0.38" strokeWidth="1.05" />
        </>
      );

    // =========================================================================
    // SEAL (4 active skills)
    // =========================================================================
    case 'tailed_beast_heart': // Vĩ Thú Chi Tâm — ink-chained cinnabar spirit core
      return (
        <>
          <path d="M9.5 10.5l21 19M30.5 10.5l-21 19" stroke={INK} strokeOpacity="0.68" strokeWidth="1.8" strokeDasharray="3 2" />
          <path d="M20 7.8l10.5 12.2L20 32.2 9.5 20 20 7.8Z" fill={color} fillOpacity="0.46" stroke={INK} strokeWidth="1.75" strokeLinejoin="round" />
          <circle cx="20" cy="20" r="4.8" fill={CRIMSON} stroke={INK} strokeWidth="1.4" />
          <path d="M20 16.8v6.4" stroke={BONE} strokeWidth="1.4" strokeLinecap="round" />
        </>
      );

    case 'cursed_seal': // Thiên Chi Chú Ấn — hand-brushed three-tomoe ink curse mark
      return (
        <>
          <circle cx="20" cy="20" r="11" stroke={INK} strokeWidth="1.8" fill={color} fillOpacity="0.24" />
          <circle cx="20" cy="20" r="6.5" stroke={color} strokeOpacity="0.82" strokeWidth="1.1" strokeDasharray="2 2" fill="none" />
          <path d="M20 9.5c2.2 0 3.2 2 2 3.8s-3.5 1-3.5-1c0-1.5.5-2.8 1.5-2.8Z" fill={INK} stroke={color} strokeWidth="0.8" />
          <path d="M11 25.5c-1.1-1.9.1-3.8 2.3-3.6s2.7 2.5.9 3.6c-1.3.8-2.6.8-3.2 0Z" fill={INK} stroke={color} strokeWidth="0.8" />
          <path d="M29 25.5c1.1-1.9-.1-3.8-2.3-3.6s-2.7 2.5-.9 3.6c1.3.8 2.6.8 3.2 0Z" fill={INK} stroke={color} strokeWidth="0.8" />
          <circle cx="20" cy="20" r="2.5" fill={CRIMSON} stroke={INK} strokeWidth="1.2" />
        </>
      );

    case 'five_element_seal': // Ngũ Hành Phong Ấn — parchment-ink five-pointed talisman seal
      return (
        <>
          <circle cx="20" cy="20" r="11.5" fill={BONE} fillOpacity="0.58" stroke={INK} strokeWidth="1.85" />
          <path d="M20 9l3.2 7.2 7.8.8-5.9 5.2 1.7 7.6L20 25.8l-6.8 4 1.7-7.6L9 17l7.8-.8L20 9Z" fill={color} fillOpacity="0.42" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
          <circle cx="20" cy="20" r="2.6" fill={CRIMSON} stroke={INK} strokeWidth="0.9" />
        </>
      );

    case 'dead_demon_seal': // Thi Quỷ Phong Tận — horned sumi-e oni reaper mask
      return (
        <>
          <path d="M13 11.5l-2.5-5 5.5 3M27 11.5l2.5-5-5.5 3" fill={BONE} fillOpacity="0.9" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M11 13h18v10.5c0 4.5-4 7.5-9 9.5-5-2-9-5-9-9.5V13Z" fill={color} fillOpacity="0.42" stroke={INK} strokeWidth="1.75" strokeLinejoin="round" />
          <path d="M14 19l3.5 1.5M26 19l-3.5 1.5" stroke={CRIMSON} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M15.5 25.5h9M17 24l1.2 2.2M23 24l-1.2 2.2" stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
        </>
      );

    // =========================================================================
    // ILLUSION (4 active skills)
    // =========================================================================
    case 'assasinate': // Ám Sát — dry-brush ink assassin blade & cinnabar slash
      return (
        <>
          <path d="M7.5 31.5L31.5 7.5" stroke={INK} strokeWidth="3.8" strokeLinecap="round" />
          <path d="M7.5 31.5L31.5 7.5" stroke={CRIMSON} strokeWidth="1.9" strokeLinecap="round" />
          <path d="M29.5 10.5c-4.5 1-8.5 3.5-11.5 8l-6.5 6.5 3.5 3.5 6.5-6.5c4.5-3 7-7 8-11.5Z" fill={color} fillOpacity="0.52" stroke={INK} strokeWidth="1.55" strokeLinejoin="round" />
          <path d="M9.5 12l19 19" stroke={INK} strokeOpacity="0.52" strokeWidth="1.2" strokeDasharray="3 3" strokeLinecap="round" />
          <circle cx="31.5" cy="7.5" r="2" fill={CRIMSON} stroke={INK} strokeWidth="0.9" />
        </>
      );

    case 'substitution': // Thế Thân Thuật — ink-outlined phantom double & talisman log
      return (
        <>
          <rect x="7.5" y="12" width="12.5" height="19" rx="1.5" fill={color} fillOpacity="0.46" stroke={INK} strokeWidth="1.65" />
          <path d="M11 16.5h5.5M11 21h5.5" stroke={INK} strokeOpacity="0.65" strokeWidth="1.25" strokeLinecap="round" />
          <rect x="19" y="8" width="13.5" height="20" rx="1.5" fill={BONE} fillOpacity="0.5" stroke={INK} strokeWidth="1.45" strokeDasharray="3 2.2" />
          <path d="M24 14.5l4.5 3.5-4.5 3.5" stroke={INK} strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </>
      );

    case 'sexy_technique': // Mị Hoặc Thuật — ink-ribbed silk fan & mineral peach blush
      return (
        <>
          <path d="M20 29L8.5 15.5a15.5 15.5 0 0 1 23 0L20 29Z" fill={color} fillOpacity="0.48" stroke={INK} strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M20 29L13.5 12M20 29V10.5M20 29L26.5 12" stroke={INK} strokeOpacity="0.72" strokeWidth="1.15" />
          <path d="M11 17a12 12 0 0 1 18 0" stroke={CRIMSON} strokeOpacity="0.9" strokeWidth="1.45" fill="none" />
          <circle cx="20" cy="29" r="2.2" fill={GOLD} stroke={INK} strokeWidth="1.1" />
        </>
      );

    case 'death_mirage': // Tử Vong Huyễn Cảnh — hypnotic ink-rimmed crimson mirage eye
      return (
        <>
          <path d="M6.5 18.5c3.8-6.5 8.5-9.5 13.5-9.5s9.7 3 13.5 9.5c-3.8 6.5-8.5 9.5-13.5 9.5S10.3 25 6.5 18.5Z" fill={BONE} fillOpacity="0.86" stroke={INK} strokeWidth="1.85" />
          <circle cx="20" cy="18.5" r="5.6" fill={CRIMSON} stroke={INK} strokeWidth="1.35" />
          <circle cx="20" cy="18.5" r="2.3" fill={INK} />
          <path d="M16 26.5v5.5M20 28v4M24 26.5v4.5" stroke={CRIMSON} strokeWidth="1.65" strokeLinecap="round" />
        </>
      );

    // =========================================================================
    // HEALING (4 active skills) — sumi-e ink-brush style
    // =========================================================================
    case 'mystical_palm': // Hồi Xuân Chưởng — cupped ink-brush hand cradling jade life flame
      return (
        <>
          <path d="M20 8c3 4.2 5.4 6.8 5.4 10.2a5.4 5.4 0 0 1-10.8 0c0-3.4 2.4-6 5.4-10.2Z" fill="#6EA392" fillOpacity="0.86" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M17.5 18.5h5M20 16v5" stroke="#E6F0EC" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M8.5 23.5c3 4.5 7 6.8 11.5 6.8s8.5-2.3 11.5-6.8" stroke={INK} strokeWidth="2.8" strokeLinecap="round" fill="none" />
          <path d="M9.5 24c2.8 4 6.4 6 10.5 6s7.7-2 10.5-6" stroke="#316859" strokeWidth="1.6" strokeLinecap="round" fill="none" />
          <path d="M12.5 28c2.2 1.6 4.8 2.4 7.5 2.4s5.3-.8 7.5-2.4" stroke="#E6F0EC" strokeOpacity="0.65" strokeWidth="1.0" strokeLinecap="round" fill="none" />
        </>
      );

    case 'pre_healing': // Dự Trị Liệu — broken Enso renewing loop with jade-ink sprout
      return (
        <>
          <path d="M20 7.5a12.5 12.5 0 1 1-10.8 6.2" stroke={INK} strokeWidth="2.8" strokeLinecap="round" fill="none" />
          <path d="M20 7.5a12.5 12.5 0 1 1-10.8 6.2" stroke="#316859" strokeWidth="1.5" strokeLinecap="round" strokeDasharray="18 5" fill="none" />
          <path d="M6.5 12.5l2.8 2.2 2.6-2.5" stroke={INK} strokeWidth="2.0" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M20 26.8V15.5" stroke={INK} strokeWidth="2.1" strokeLinecap="round" />
          <path d="M20 18.5c-4-3.5-6.8-3-7.2 0 2.5 2 5 2 7.2 0ZM20 16.5c4-3.5 6.8-3 7.2 0-2.5 2-5 2-7.2 0Z" fill="#6EA392" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
          <circle cx="20" cy="13.2" r="1.9" fill={GOLD} stroke={INK} strokeWidth="0.9" />
        </>
      );

    case 'chakra_blade': // Linh Lực Nhận — dry-brush indigo-mist ink scalpel
      return (
        <>
          <path d="M30 8.5L13.5 25l-4 6 6-4L32 10.5l-2-2Z" fill="#8EB0BD" fillOpacity="0.88" stroke={INK} strokeWidth="1.9" strokeLinejoin="round" />
          <path d="M29.5 10.5l-16 16" stroke="#E6EFF0" strokeWidth="1.7" strokeLinecap="round" />
          <path d="M10.5 14c3.5-2.5 6.5-3.5 10-3.2M26.5 28.5c2-3.5 3-6.5 2.8-9.5" stroke="#264F6B" strokeWidth="1.7" strokeLinecap="round" fill="none" />
        </>
      );

    case 'creation_rebirth': // Tạo Hóa Hồi Sinh — Byakugo ink-violet diamond seal & lotus rays
      return (
        <>
          <path d="M20 6v4M20 30v4M6 20h4M30 20h4M10.2 10.2l2.8 2.8M27 27l2.8 2.8M29.8 10.2L27 13M13 27l-2.8 2.8" stroke={INK} strokeWidth="2.0" strokeLinecap="round" />
          <path d="M20 6v3M20 31v3M6 20h3M31 20h3" stroke={GOLD} strokeWidth="1.2" strokeLinecap="round" />
          <path d="M20 9l10 11-10 11L10 20 20 9Z" fill="#4F336B" fillOpacity="0.86" stroke={INK} strokeWidth="2.0" strokeLinejoin="round" />
          <path d="M20 13.5L25.5 20 20 26.5 14.5 20 20 13.5Z" fill="#6EA392" stroke={GOLD} strokeWidth="1.25" strokeLinejoin="round" />
          <path d="M20 16.8v6.4M16.8 20h6.4" stroke="#E6F0EC" strokeWidth="1.6" strokeLinecap="round" />
        </>
      );

    // =========================================================================
    // SCROLL / FORBIDDEN SKILLS (3 Quyển trục — Cấm Phù) — sumi-e ink-brush style
    // =========================================================================
    case 'amaterasu': // Thiên Chiếu — void-black sumi-e flame with cinnabar corona
      return (
        <>
          <path d="M20 6c5.5 6.8 11 11 11 18.2a11 11 0 0 1-22 0C9 17 14.5 12.8 20 6Z" fill={CRIMSON} fillOpacity="0.92" stroke={INK} strokeWidth="1.9" strokeLinejoin="round" />
          <path d="M20 10.5c3.8 5 7 8 7 13.2a7 7 0 0 1-14 0c0-5.2 3.2-8.2 7-13.2Z" fill={INK} stroke="#7B63A6" strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M20 17.5c1.6 2.5 2.8 4 2.8 6a2.8 2.8 0 0 1-5.6 0c0-2 1.2-3.5 2.8-6Z" fill={CRIMSON} />
          <path d="M12 11l1.6 2.6M28 11l-1.6 2.6" stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
        </>
      );

    case 'water_colliding_wave': // Thủy Ba Bạo — roaring sumi-e ink-tsunami dragon crest
      return (
        <>
          <path d="M6.5 25c2.5-9 8.5-15 16.5-15 5 0 8.8 3.2 10.5 8.5-4.5-3.2-9-3.2-13.5.5s-8.2 7-13.5 6Z" fill="#264F6B" stroke={INK} strokeWidth="1.9" strokeLinejoin="round" />
          <path d="M7.5 28.5c3.5-2.8 7.2 2.2 11-.5s7 2.2 14-.8" stroke={INK} strokeWidth="2.8" strokeLinecap="round" fill="none" />
          <path d="M7.5 28.5c3.5-2.8 7.2 2.2 11-.5s7 2.2 14-.8" stroke="#8EB0BD" strokeWidth="1.4" strokeLinecap="round" fill="none" />
          <path d="M22.5 13.5c3.5 0 6 1.5 7.5 3.8" stroke="#E6EFF0" strokeWidth="1.5" strokeLinecap="round" fill="none" />
          <circle cx="14.5" cy="11.5" r="1.4" fill="#E6EFF0" stroke={INK} strokeWidth="0.9" />
          <circle cx="29.5" cy="11" r="1.3" fill={GOLD} stroke={INK} strokeWidth="0.8" />
        </>
      );

    case 'izanagi': // Y Tà Na Kỳ — split sumi-e fate eye rewriting reality
      return (
        <>
          <circle cx="20" cy="20" r="11.5" fill={INK} stroke={GOLD} strokeWidth="1.9" />
          <path d="M20 8.5a11.5 11.5 0 0 1 0 23V8.5Z" fill={BONE} fillOpacity="0.22" />
          <circle cx="20" cy="20" r="5.4" fill={CRIMSON} stroke={BONE} strokeWidth="1.3" />
          <circle cx="20" cy="20" r="2.2" fill={INK} />
          <path d="M20 8.5v3.5M29.8 25.8l-3-1.8M10.2 25.8l3-1.8" stroke={GOLD} strokeWidth="1.7" strokeLinecap="round" />
          <path d="M12 12l2.4 2.4M28 12l-2.4 2.4" stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
        </>
      );

    default:
      return (
        <>
          <rect x="11" y="11" width="18" height="18" stroke={color} fill={color} fillOpacity="0.2" strokeWidth="1.5" />
          <path d="M14 26L26 14" stroke={BONE} strokeWidth="1.8" strokeLinecap="round" />
        </>
      );
  }
}

export const SkillIcon: React.FC<SkillIconProps> = ({
  id,
  name,
  category,
  size = 32,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const meta = CATEGORY_META[category];
  const isPassive = id.startsWith('p_');
  const isScroll = category === 'scroll';

  const bgGradId = `bg_${uid}`;
  const coreGlowId = `gl_${uid}`;

  // Frame silhouette geometry on 40x40 viewBox
  const outerShape = isPassive
    ? '11,2 29,2 38,11 38,29 29,38 11,38 2,29 2,11' // Octagonal Daoist Seal (Bát Quái Ấn)
    : isScroll
      ? '6,2 34,2 38,6 38,34 34,38 6,38 2,34 2,6' // Clipped Forbidden Talisman (Cấm Phù)
      : '4.5,2 35.5,2 38,4.5 38,35.5 35.5,38 4.5,38 2,35.5 2,4.5'; // Beveled Ink-Jade Plaque (Mặc Ngọc Lệnh)

  const innerShape = isPassive
    ? '12.4,4.5 27.6,4.5 35.5,12.4 35.5,27.6 27.6,35.5 12.4,35.5 4.5,27.6 4.5,12.4'
    : isScroll
      ? '7.5,4.8 32.5,4.8 35.2,7.5 35.2,32.5 32.5,35.2 7.5,35.2 4.8,32.5 4.8,7.5'
      : '6,4.5 34,4.5 35.5,6 35.5,34 34,35.5 6,35.5 4.5,34 4.5,6';

  return (
    <span
      role="img"
      aria-label={name}
      className={`inline-flex items-center justify-center shrink-0 select-none ${className}`}
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        className="w-full h-full block"
      >
        <defs>
          <radialGradient id={coreGlowId} cx="50%" cy="46%" r="54%">
            <stop offset="0%" stopColor={meta.color} stopOpacity={isScroll ? '0.32' : '0.26'} />
            <stop offset="68%" stopColor={meta.bg} stopOpacity="0.96" />
            <stop offset="100%" stopColor={INK} stopOpacity="1" />
          </radialGradient>
          <linearGradient id={bgGradId} x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={isScroll ? GOLD : BONE} stopOpacity={isScroll ? '0.55' : '0.28'} />
            <stop offset="48%" stopColor={meta.border} stopOpacity="0.9" />
            <stop offset="100%" stopColor={meta.color} stopOpacity={isScroll ? '0.75' : '0.42'} />
          </linearGradient>
        </defs>

        {/* Outer stone/lacquer plaque */}
        <polygon
          points={outerShape}
          fill={`url(#${coreGlowId})`}
          stroke={`url(#${bgGradId})`}
          strokeWidth={isScroll ? '1.6' : '1.3'}
          strokeLinejoin="round"
        />

        {/* Subtle ink-wash diagonal sweep inside plaque */}
        <path
          d="M5 24C12 18 22 10 34 6"
          stroke={meta.color}
          strokeOpacity="0.11"
          strokeWidth="6"
          strokeLinecap="round"
        />

        {/* Inner engraved hairline seal border */}
        <polygon
          points={innerShape}
          stroke={isScroll ? GOLD : meta.color}
          strokeOpacity={isScroll ? '0.42' : '0.22'}
          strokeWidth="0.75"
          fill="none"
        />

        {/* Corner brackets for Scroll / Forbidden skills, cardinal ticks for Passives */}
        {isScroll && (
          <path
            d="M4.5 11V4.5H11M29 4.5H35.5V11M35.5 29V35.5H29M11 35.5H4.5V29"
            stroke={CRIMSON}
            strokeWidth="1.2"
            strokeOpacity="0.9"
          />
        )}
        {isPassive && (
          <path
            d="M20 2.5v3M20 34.5v3M2.5 20h3M34.5 20h3"
            stroke={GOLD}
            strokeWidth="1.1"
            strokeOpacity="0.65"
          />
        )}

        {/* Crisp ink drop-shadow silhouette */}
        <g transform="translate(0, 1)" opacity="0.52" style={{ filter: 'brightness(0)' }}>
          {renderSkillArt(id, INK)}
        </g>

        {/* Primary bespoke Xianxia manhwa emblem */}
        <g>{renderSkillArt(id, meta.color)}</g>
      </svg>
    </span>
  );
};
