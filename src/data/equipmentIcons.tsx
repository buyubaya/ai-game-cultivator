import React, { useId } from 'react';
import type { AccessorySlot, ArmorSlot, EquipmentQuality, WeaponCategory } from '../types/equipment';
import { getEquipmentTierInfo } from './equipments';

interface EquipmentIconProps {
  kind: WeaponCategory | ArmorSlot | AccessorySlot;
  level: number;
  name: string;
  itemId?: string;
  quality?: EquipmentQuality;
  size?: number;
  className?: string;
}

const PARCHMENT = '#FAF6EC';
const INK = '#1F1A14';

function parseItemIndex(itemId?: string): number {
  if (!itemId) return 0;
  const m = itemId.match(/(\d+)$/);
  return m ? parseInt(m[1], 10) : 0;
}

function getAccent(
  kind: WeaponCategory | ArmorSlot | AccessorySlot,
  level: number,
  idx: number
): string {
  // Give each item a rich, distinct accent palette instead of identical colors
  const sharpPalette = [
    '#5B6570', '#2D5D75', '#9E322B', '#2F7049', '#3E7A8C', '#6A2E5E', '#C98A1A', '#4B7B99',
    '#B8432E', '#B57B1E', '#2A7C6F', '#4A396B', '#2F5E85', '#9E2424', '#6E7565', '#C99622',
  ];
  const bluntPalette = [
    '#7D5632', '#525861', '#C49022', '#7C4B2C', '#5C646B', '#3E4B5B', '#3A5894', '#9E7422',
    '#C45B22', '#3F6A3C', '#8C3B2B', '#A34824', '#2D609E', '#7A2431', '#4C6B8A', '#C99622',
  ];
  const fistPalette = [
    '#8E7659', '#5A6772', '#6C5949', '#C99622', '#2E6E8A', '#3B344A', '#6D4A31', '#B83434',
    '#5C788C', '#387A6A', '#8A7E66', '#3A536B', '#912232', '#2F7A49', '#A8382B', '#C99622',
  ];
  const helmPalette = ['#A88246', '#4E565E', '#7D5132', '#39414C', '#B83B2B', '#3B7065', '#34587A'];
  const ringPalette = ['#A67335', '#2F7A52', '#2D6E96', '#9E2929', '#C49022', '#475694', '#C99622'];
  const neckPalette = ['#3D7A49', '#6B7C8F', '#2E728A', '#B83B2B', '#356E94', '#8A6340', '#C99622'];

  const i = idx > 0 ? idx - 1 : -1;
  if (kind === 'sharp' && i >= 0) return sharpPalette[i % sharpPalette.length];
  if (kind === 'blunt' && i >= 0) return bluntPalette[i % bluntPalette.length];
  if (kind === 'fist' && i >= 0) return fistPalette[i % fistPalette.length];
  if (kind === 'helm' && i >= 0) return helmPalette[i % helmPalette.length];
  if (kind === 'ring' && i >= 0) return ringPalette[i % ringPalette.length];
  if (kind === 'necklace' && i >= 0) return neckPalette[i % neckPalette.length];

  if (level >= 61) return '#C99622';
  if (level >= 41) return '#B83A3A';
  if (level >= 21) return '#2F7049';
  return '#5B5244';
}

function getBgStops(
  kind: WeaponCategory | ArmorSlot | AccessorySlot,
  level: number,
  idx: number
): [string, string] {
  if (level >= 61 || idx >= 15) return ['#FCF7E6', '#E9D9AA'];
  if (level >= 41 || idx >= 11) return ['#FBF4EF', '#EAD4CE'];
  if (kind === 'ring' || kind === 'necklace') return ['#F8F7EE', '#E3E9DA'];
  if (kind === 'helm') return ['#F7F5F0', '#DFE3E6'];
  if (kind === 'sharp') return ['#F7F8FA', '#E1E7EC'];
  if (kind === 'blunt') return ['#FAF6EE', '#E8DFCC'];
  return ['#FAF4F2', '#EBDAD6'];
}

function renderSharp(idx: number, level: number, accent: string): React.ReactNode {
  const highTier = level >= 41;
  const mythTier = level >= 61;
  const bladeMetal = mythTier ? '#ECCB72' : idx === 11 ? '#AEE0DF' : idx === 12 ? '#6E6878' : '#D9D4C8';

  switch (idx) {
    case 1: // Thái Đao Quỷ Ảnh (Kitchen Cleaver)
      return (
        <>
          <path d="M13 24L25 8L32 14L20 30Z" fill="#CFCAC0" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M24 10.5L30.5 16" stroke="#FFFFFF" strokeOpacity="0.6" strokeWidth="1.1" />
          <circle cx="24.5" cy="13.5" r="1.4" fill={PARCHMENT} stroke={INK} strokeWidth="0.9" />
          <path d="M14.5 25.5L9.5 31.5" stroke="#5A3E28" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="9.2" cy="31.8" r="1.3" fill={accent} stroke={INK} strokeWidth="0.8" />
        </>
      );
    case 2: // Lợi Bút Phá Phong (Calligraphy Brush-Spear / Rapier)
      return (
        <>
          <path d="M11 29L24 16" stroke="#4D3726" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M22.5 14.5L26 18L31.5 8.5Z" fill={accent} stroke={INK} strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M25.5 13.5L30.5 9.5" stroke="#FFFFFF" strokeOpacity="0.65" strokeWidth="1" strokeLinecap="round" />
          <circle cx="23.8" cy="16.2" r="2.2" fill="#D5C49E" stroke={INK} strokeWidth="1.1" />
          <path d="M9.5 27.5C11 24 14 23 16 25" fill="none" stroke={accent} strokeOpacity="0.65" strokeWidth="1.2" strokeLinecap="round" />
        </>
      );
    case 3: // Cốt Thích Huyết Đao (Bone Piercer)
      return (
        <>
          <path
            d="M15 24L22 14L20 12.5L29.5 8L27.5 17.5L25 16L18.5 26.5Z"
            fill="#EDE6D6"
            stroke={INK}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path d="M20 21L27 11.5" stroke={accent} strokeWidth="1.5" strokeLinecap="round" />
          <path d="M13 22.5L19.5 29" stroke={accent} strokeWidth="2.6" strokeLinecap="round" />
          <path d="M15.5 25.5L10 31" stroke="#3B2A20" strokeWidth="2.8" strokeLinecap="round" />
        </>
      );
    case 4: // Tam Xoa Ngọc Kích (Trendy Trident)
      return (
        <>
          <path d="M10 30L23 17" stroke="#4D3726" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M21 15L30.5 8.5" stroke={accent} strokeWidth="2" strokeLinecap="round" />
          <path d="M18.5 12.5C20 9.5 23.5 8.5 26.5 7.5" fill="none" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M27.5 21.5C30.5 20 31.5 16.5 32.5 13.5" fill="none" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M19 14L26 21" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
        </>
      );
    case 5: // Phong Trảm Đao (Curved Wind Scimitar)
      return (
        <>
          <path
            d="M14.5 25.5C17 16 22.5 11 30.5 8.5C28 15 24 21.5 18 27Z"
            fill={bladeMetal}
            stroke={INK}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path d="M11 17C12.5 12.5 16.5 9.5 21.5 9" fill="none" stroke={accent} strokeOpacity="0.7" strokeWidth="1.3" strokeLinecap="round" />
          <path d="M13 23.5L19.5 29" stroke={accent} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M15.5 26.5L10.5 31.5" stroke="#3D2E21" strokeWidth="2.8" strokeLinecap="round" />
        </>
      );
    case 6: // Đoạn Tình Ma Kiếm (Dark Demon Twin-Notch Greatsword)
      return (
        <>
          <path
            d="M15 23.5L26 9L31.5 8.5L31 14L17.5 26Z"
            fill="#4B3E54"
            stroke={INK}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path d="M18 22.5L28.5 11.5" stroke={accent} strokeWidth="1.6" strokeLinecap="round" />
          <path d="M11.5 20.5L16.5 25L19.5 28.5L14 23.5Z" fill={accent} stroke={INK} strokeWidth="1.1" />
          <path d="M15 25.5L9.5 31" stroke="#241C28" strokeWidth="3" strokeLinecap="round" />
        </>
      );
    case 7: // Tật Quang Lợi Kiếm (Swift Slicer)
      return (
        <>
          <path d="M12 28L28 12" stroke={accent} strokeOpacity="0.35" strokeWidth="5.5" strokeLinecap="round" />
          <path d="M16 24.5L31 8L27 15.5L18 26.5Z" fill="#EFECE2" stroke={INK} strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M12.5 21.5L18.5 27.5" stroke={accent} strokeWidth="2.5" strokeLinecap="round" />
          <path d="M15.5 25.5L10 31" stroke="#3D2E21" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M23 7L24.5 10.5M30 15.5L33 17" stroke={accent} strokeWidth="1.3" strokeLinecap="round" />
        </>
      );
    case 8: // Lưu Vân Hoa Kiếm (Cloud-Scroll Sword with Tassel)
      return (
        <>
          <path d="M16.5 23.5L29 9L30.5 11L18.5 25.5Z" fill="#DDE6EA" stroke={INK} strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M13 21.5C15 20 17 22 18.5 23.5C20 25 22 27 20.5 29" fill="none" stroke={accent} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M16 24.5L11 29.5" stroke="#3D2E21" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M10.5 30C9 32.5 11.5 34.5 13.5 33" fill="none" stroke="#C43E3E" strokeWidth="1.6" strokeLinecap="round" />
        </>
      );
    case 9: // Lạc Nhật Xuyên Dương (Sunset Lance with Sun Ring)
      return (
        <>
          <circle cx="24.5" cy="15.5" r="5.5" fill="none" stroke={accent} strokeOpacity="0.65" strokeWidth="1.6" />
          <path d="M9.5 30.5L25.5 14.5" stroke="#4D3726" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M23.5 12.5L31.5 8.5L27.5 16.5Z" fill={accent} stroke={INK} strokeWidth="1.3" strokeLinejoin="round" />
        </>
      );
    case 10: // Cúc Văn Linh Kiếm (Chrysanthemum Katana)
      return (
        <>
          <path d="M16 24C21 18.5 25.5 13.5 30 8.5L31 10.5C26.5 16 22 21 18 25.5Z" fill="#E6E1D3" stroke={INK} strokeWidth="1.3" />
          <circle cx="16.5" cy="23.5" r="3" fill={accent} stroke={INK} strokeWidth="1.1" />
          <circle cx="16.5" cy="23.5" r="1.1" fill={PARCHMENT} />
          <path d="M14.5 25.5L9.5 30.5" stroke="#3D2E21" strokeWidth="2.8" strokeLinecap="round" />
        </>
      );
    case 11: // Bích Ảnh Hàn Kiếm (Frost-Jade Sword)
      return (
        <>
          <path d="M16 24L29.5 8.5L31 11.5L18.5 26Z" fill="#9FD8D6" stroke={INK} strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M19 22.5L29 11" stroke="#FFFFFF" strokeOpacity="0.8" strokeWidth="1.1" />
          <polygon points="16.5,24 13,21.5 15,26.5 19.5,28" fill={accent} stroke={INK} strokeWidth="1" />
          <path d="M15 25.5L10 30.5" stroke="#2D5259" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M12 12L14 14M26 25L28 27" stroke="#6BBAB8" strokeWidth="1.3" strokeLinecap="round" />
        </>
      );
    case 12: // U Minh Ma Trảm (Nether Scythe-Blade)
      return (
        <>
          <path
            d="M11 30L26 15"
            stroke="#30263B"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path
            d="M24 16C20 12 22 7.5 31 9.5C27 12.5 26 15.5 29 19Z"
            fill="#56456B"
            stroke={INK}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <circle cx="24.5" cy="15.5" r="2" fill={accent} stroke={INK} strokeWidth="1" />
        </>
      );
    case 13: // Phá Vân Bảo Đao (Ringed Broad Dao)
      return (
        <>
          <path
            d="M15 24C19.5 18 24 12.5 29 8.5C31.5 11.5 30 17.5 24.5 22.5L18 26.5Z"
            fill="#D8D2C5"
            stroke={INK}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <circle cx="24" cy="11.5" r="1.6" fill="none" stroke={accent} strokeWidth="1.4" />
          <path d="M13 22.5L19.5 28.5" stroke={accent} strokeWidth="2.6" strokeLinecap="round" />
          <path d="M15.5 25.5L10 31" stroke="#3D2E21" strokeWidth="2.8" strokeLinecap="round" />
        </>
      );
    case 14: // Huyết Vực Chiến Đao (Serrated Blood Warblade)
      return (
        <>
          <path
            d="M15 24L20 17L19 15L24 12L23.5 10L31 8L28 18L20 26.5Z"
            fill="#C79898"
            stroke={INK}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path d="M19 22.5L28 12" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M13 22.5L19.5 29" stroke={accent} strokeWidth="2.6" strokeLinecap="round" />
          <path d="M15.5 26L10 31.5" stroke="#3D1C1C" strokeWidth="2.8" strokeLinecap="round" />
        </>
      );
    case 15: // Long Ngư Cốt Kiếm (Fishbone Spine Sword)
      return (
        <>
          <path d="M15.5 24.5L30.5 9.5" stroke="#EAE4D3" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M19 17.5L22.5 21M22 14.5L25.5 18M25 11.5L28.5 15" stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
          <path d="M13 22L18 27" stroke={accent} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M15.5 25.5L10 31" stroke="#4D4235" strokeWidth="2.8" strokeLinecap="round" />
        </>
      );
    case 16: // Kim Bối Thần Đao (Golden Imperial Dragon-Back Broadsword)
    default:
      return (
        <>
          {mythTier && (
            <circle cx="20" cy="20" r="14" stroke={accent} strokeOpacity="0.45" strokeWidth="1.1" strokeDasharray="3 2.5" />
          )}
          {highTier && (
            <path d="M12.5 27.5L28.5 11.5" stroke={accent} strokeOpacity="0.3" strokeWidth="6" strokeLinecap="round" />
          )}
          <path
            d="M15.5 24.5L28.5 9.5L31.5 12L18.5 26.5Z"
            fill={bladeMetal}
            stroke={INK}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path d="M18 23L28 11.5" stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth="1" strokeLinecap="round" />
          <path d="M12.5 22.5L19.5 29.5" stroke={accent} strokeWidth="2.8" strokeLinecap="round" />
          <path d="M12.5 22.5L19.5 29.5" stroke={INK} strokeWidth="0.9" strokeLinecap="round" />
          <path d="M15.5 26L10.5 31" stroke="#3D2E21" strokeWidth="3" strokeLinecap="round" />
          <circle cx="9.8" cy="31.7" r="1.6" fill={accent} stroke={INK} strokeWidth="0.9" />
        </>
      );
  }
}

function renderBlunt(idx: number, level: number, accent: string): React.ReactNode {
  const highTier = level >= 41;
  const mythTier = level >= 61;

  switch (idx) {
    case 1: // Mộc Bổng Khu Khuyển (Knotted Wooden Club)
      return (
        <>
          <path
            d="M10 30L27 11C28.5 9.5 30.5 11 29.5 13L12.5 31.5Z"
            fill="#8D643B"
            stroke={INK}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <circle cx="22" cy="17" r="1.5" fill="#634222" />
          <circle cx="26" cy="13" r="1.2" fill="#634222" />
        </>
      );
    case 2: // Lang Nha Thiết Bổng (Spiked Iron Kanabo)
      return (
        <>
          <path d="M9.5 30.5L17 23" stroke="#4D3726" strokeWidth="2.6" strokeLinecap="round" />
          <path
            d="M16 21.5L27 9.5L30.5 13L19.5 25Z"
            fill="#6E747D"
            stroke={INK}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path d="M18 16L20 18M22 12L24 14M25 19L27 21" stroke={INK} strokeWidth="1.6" strokeLinecap="round" />
        </>
      );
    case 3: // Tịch Tà Pháp Chùy (Golden Flanged Mace)
      return (
        <>
          <path d="M10 30L22 18" stroke="#5A4028" strokeWidth="2.6" strokeLinecap="round" />
          <polygon points="25.5,7.5 31.5,14.5 24.5,21.5 18.5,14.5" fill={accent} stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M25.5 7.5V21.5M18.5 14.5H31.5" stroke={PARCHMENT} strokeOpacity="0.65" strokeWidth="1.1" />
        </>
      );
    case 4: // Thần Thú Cự Bổng (Beast-Head Staff)
      return (
        <>
          <path d="M10 31L25 16" stroke="#6E472B" strokeWidth="3" strokeLinecap="round" />
          <circle cx="26.5" cy="13.5" r="5" fill={accent} stroke={INK} strokeWidth="1.4" />
          <path d="M24 9L23 6.5M29 9.5L31.5 8" stroke={INK} strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="25" cy="13" r="1" fill={PARCHMENT} />
          <circle cx="28" cy="13" r="1" fill={PARCHMENT} />
        </>
      );
    case 5: // Chấn Sơn Thạch Chùy (Square Stone Mountain Hammer)
      return (
        <>
          <path d="M10 30L22 18" stroke="#5A4028" strokeWidth="3" strokeLinecap="round" />
          <rect x="17" y="7.5" width="14" height="11" rx="1.5" transform="rotate(45 24 13)" fill="#8B8D8F" stroke={INK} strokeWidth="1.5" />
          <path d="M21 10L24 14L27 12" fill="none" stroke={INK} strokeWidth="1.1" strokeLinecap="round" />
        </>
      );
    case 6: // Trọng Quyền Thiết Bổng (Fist-Head Mace)
      return (
        <>
          <path d="M10 30.5L23 17.5" stroke="#4D3726" strokeWidth="2.8" strokeLinecap="round" />
          <rect x="20" y="9" width="10" height="9" rx="2.5" transform="rotate(45 25 13.5)" fill="#58616E" stroke={INK} strokeWidth="1.4" />
          <path d="M23 11L27 15M21 13L25 17" stroke={PARCHMENT} strokeOpacity="0.55" strokeWidth="1.1" strokeLinecap="round" />
        </>
      );
    case 7: // Tinh Quang Pháp Trượng (Starlight Mage Staff)
      return (
        <>
          <path d="M10 31L23 18" stroke="#5A4434" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M21 10.5C24 7 29.5 8 30.5 12C31.5 16 28 19.5 23.5 19" fill="none" stroke="#D5C080" strokeWidth="2" strokeLinecap="round" />
          <circle cx="25.5" cy="13.5" r="2.8" fill={accent} stroke={INK} strokeWidth="1.1" />
          <circle cx="31" cy="7.5" r="1.2" fill={accent} />
          <circle cx="17" cy="9" r="1" fill={accent} />
        </>
      );
    case 8: // Bát Giác Võ Chùy (Octagon Bronze Hammer)
      return (
        <>
          <path d="M10.5 30.5L23 18" stroke="#5A4028" strokeWidth="2.8" strokeLinecap="round" />
          <polygon points="24,7.5 29.5,9.5 31.5,14.5 29.5,19.5 24,21 19.5,19 17.5,14.5 19.5,9.5" fill={accent} stroke={INK} strokeWidth="1.4" />
          <circle cx="24.5" cy="14.2" r="2" fill={PARCHMENT} fillOpacity="0.5" />
        </>
      );
    case 9: // U Hồn Qua Chùy (Pumpkin Ghost Hammer)
      return (
        <>
          <path d="M10 30.5L22 18.5" stroke="#4B3B2B" strokeWidth="2.6" strokeLinecap="round" />
          <ellipse cx="25.5" cy="14" rx="7" ry="5.8" transform="rotate(35 25.5 14)" fill={accent} stroke={INK} strokeWidth="1.4" />
          <path d="M23 11.5L24.5 13.5M27 12L28.5 14M23.5 16L27 16.5" stroke="#241F18" strokeWidth="1.2" strokeLinecap="round" />
        </>
      );
    case 10: // Kinh Cức Phá Giáp (Thorny Bramble Club)
      return (
        <>
          <path d="M10.5 30.5C15 24 22 18 28.5 10.5" fill="none" stroke="#4B6E3C" strokeWidth="4.2" strokeLinecap="round" />
          <path d="M10.5 30.5C15 24 22 18 28.5 10.5" fill="none" stroke={INK} strokeWidth="1.2" strokeLinecap="round" />
          <path d="M17 20L14 17.5M21 17L24.5 19.5M24 12.5L22 9.5M27 13L30.5 13.5" stroke={INK} strokeWidth="1.4" strokeLinecap="round" />
        </>
      );
    case 11: // Bách Tấn Cuồng Chùy (Giant Twin-Anvil Maul)
    case 12: // Long Nha Cự Chùy (Dragonfang Hammer)
      return (
        <>
          <path d="M10 30.5L23.5 17" stroke="#4D3726" strokeWidth="3.2" strokeLinecap="round" />
          <path
            d="M16 14L23 7L32 16L25 23L22.5 19.5L19.5 16.5Z"
            fill={accent}
            stroke={INK}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path d="M20.5 9.5L29.5 18.5" stroke={PARCHMENT} strokeOpacity="0.6" strokeWidth="1.4" />
          {idx === 12 && <path d="M25 8L27 6M30 14L32.5 13" stroke={INK} strokeWidth="1.4" strokeLinecap="round" />}
        </>
      );
    case 13: // Kinh Thiên Lôi Chùy (Thunder Hammer)
      return (
        <>
          <path d="M10 30.5L23 17.5" stroke="#3E3548" strokeWidth="3" strokeLinecap="round" />
          <rect x="17.5" y="8.5" width="13.5" height="9.5" rx="2" transform="rotate(45 24.25 13.25)" fill={accent} stroke={INK} strokeWidth="1.4" />
          <path d="M24 10L22 13.5H25L23.5 16.5" fill="none" stroke="#F7E388" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );
    case 14: // Cuồng Ma Chiến Chùy (Demon Battle Hammer)
      return (
        <>
          <path d="M10 30.5L23 17.5" stroke="#3B2328" strokeWidth="3" strokeLinecap="round" />
          <path d="M16.5 14C17.5 10 21 8.5 25 9.5L30.5 15C31.5 19 29 22 25 22.5Z" fill={accent} stroke={INK} strokeWidth="1.4" />
          <path d="M18.5 10.5L16.5 7M29 19.5L32.5 21.5" stroke={INK} strokeWidth="1.6" strokeLinecap="round" />
        </>
      );
    case 15: // Lv.71
    case 16: // Lv.76
    default:
      return (
        <>
          {mythTier && (
            <circle cx="20" cy="20" r="14" stroke={accent} strokeOpacity="0.45" strokeWidth="1.1" strokeDasharray="3 2.5" />
          )}
          <path d="M10.5 30.5L24 17" stroke="#5A4028" strokeWidth="3" strokeLinecap="round" />
          <rect
            x="17.5"
            y="8.5"
            width="13.5"
            height="9.5"
            rx="2"
            transform="rotate(45 24.25 13.25)"
            fill={accent}
            fillOpacity="0.9"
            stroke={INK}
            strokeWidth="1.4"
          />
          <path d="M21 10.5L27.5 17" stroke={PARCHMENT} strokeOpacity="0.65" strokeWidth="1.3" strokeLinecap="round" />
          {highTier && (
            <>
              <circle cx="29.5" cy="10" r="1.4" fill={accent} />
              <circle cx="15" cy="14" r="1.1" fill={accent} fillOpacity="0.8" />
            </>
          )}
          <circle cx="9.8" cy="31.2" r="1.6" fill={accent} stroke={INK} strokeWidth="0.9" />
        </>
      );
  }
}

function renderFist(idx: number, level: number, accent: string): React.ReactNode {
  const mythTier = level >= 61;

  switch (idx) {
    case 1: // Khinh Phong Quyền Sáo (Cloth Wraps)
      return (
        <>
          <rect x="12" y="13" width="16" height="14" rx="4" fill="#E8DFCD" stroke={INK} strokeWidth="1.4" />
          <path d="M12.5 17.5L27.5 19.5M12.5 22L27.5 20.5" stroke={accent} strokeWidth="1.8" />
          <path d="M27.5 22.5L32.5 27.5M26 24.5L30 30" stroke={accent} strokeWidth="1.6" strokeLinecap="round" />
        </>
      );
    case 2: // Nhận Trảo Đoản Đao (Dual Katar Blades)
      return (
        <>
          <path d="M14 19L12.5 8L18 17.5Z" fill="#DCE0E4" stroke={INK} strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M26 19L27.5 8L22 17.5Z" fill="#DCE0E4" stroke={INK} strokeWidth="1.3" strokeLinejoin="round" />
          <rect x="11.5" y="19" width="17" height="7" rx="2" fill={accent} stroke={INK} strokeWidth="1.4" />
          <rect x="14" y="26" width="12" height="3.5" rx="1" fill="#3D2E21" stroke={INK} strokeWidth="1.1" />
        </>
      );
    case 4: // Hoàng Tiêu Quyền (Curved Golden Crescent Fists)
      return (
        <>
          <path d="M10 21C10 12 15 9 20 9C25 9 30 12 30 21" fill="none" stroke={accent} strokeWidth="3.8" strokeLinecap="round" />
          <path d="M10 21C10 12 15 9 20 9C25 9 30 12 30 21" fill="none" stroke={INK} strokeWidth="1.1" strokeLinecap="round" />
          <rect x="12.5" y="20" width="15" height="7.5" rx="2" fill="#4A3A28" stroke={INK} strokeWidth="1.3" />
        </>
      );
    case 5: // Thương Hải Quyền Nhận (Azure Wave Fistblade)
      return (
        <>
          <path d="M10 18C13 11 17 9 20 12C23 9 27 11 30 18L26 24H14Z" fill={accent} stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M14 15.5C16.5 13.5 18 14.5 20 16C22 14.5 23.5 13.5 26 15.5" fill="none" stroke={PARCHMENT} strokeWidth="1.3" strokeLinecap="round" />
          <rect x="14" y="24" width="12" height="4.5" rx="1.2" fill="#2A3E4C" stroke={INK} strokeWidth="1.2" />
        </>
      );
    case 7: // Cự Hùng Phá Lực (Heavy Bear-Paw Gauntlet)
      return (
        <>
          <path d="M13 14L11 9M18 12.5L17.5 7.5M23 12.5L23.5 7.5M27 14L29 9.5" stroke="#DED8C8" strokeWidth="2.1" strokeLinecap="round" />
          <ellipse cx="20" cy="21" rx="9" ry="7.5" fill={accent} stroke={INK} strokeWidth="1.4" />
          <rect x="13" y="26.5" width="14" height="4.5" rx="1.5" fill="#9E8A72" stroke={INK} strokeWidth="1.2" />
        </>
      );
    case 8: // Hồng Liên Hỏa Trảo (Red Lotus Flame Fist)
      return (
        <>
          <path d="M14 17C12 12 14.5 8 17.5 11.5C18.5 7.5 21.5 7.5 22.5 11.5C25.5 8 28 12 26 17Z" fill={accent} stroke={INK} strokeWidth="1.3" strokeLinejoin="round" />
          <rect x="12" y="17.5" width="16" height="9" rx="3" fill="#8C2626" stroke={INK} strokeWidth="1.4" />
          <rect x="14" y="26.5" width="12" height="3.5" rx="1" fill="#3D2020" stroke={INK} strokeWidth="1.1" />
        </>
      );
    case 12: // Hải Miêu Trọng Quyền (Heavy Anchor Fists)
      return (
        <>
          <circle cx="20" cy="11" r="2.6" fill="none" stroke={accent} strokeWidth="2" />
          <path d="M20 13.5V27M13 21.5C13 26.5 16 29 20 29C24 29 27 26.5 27 21.5" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
          <rect x="13" y="16" width="14" height="6" rx="2" fill={accent} stroke={INK} strokeWidth="1.3" />
        </>
      );
    case 15: // Cự Giải Thiết Kìm (Crab Pincer Claws)
      return (
        <>
          <path d="M14 23C10 17 11 10 17 8.5C15 12 16 15.5 19 17.5Z" fill={accent} stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M26 23C30 17 29 10 23 8.5C25 12 24 15.5 21 17.5Z" fill={accent} stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
          <rect x="13.5" y="22.5" width="13" height="6.5" rx="2" fill="#5A332B" stroke={INK} strokeWidth="1.3" />
        </>
      );
    default: {
      // Distinct 3-claw vs 4-claw & crystal/rune variations for remaining fist weapons
      const fourClaws = idx % 2 === 0;
      const bladeColor = mythTier ? '#E8C66A' : idx === 14 ? '#78C78D' : idx === 6 ? '#5C5470' : '#DCD7CA';
      return (
        <>
          {mythTier && (
            <circle cx="20" cy="20" r="13.5" stroke={accent} strokeOpacity="0.4" strokeWidth="1" strokeDasharray="3 2.5" />
          )}
          {fourClaws ? (
            <>
              <path d="M13 16L9.5 10M17.5 15L16 8M22.5 15L24 8M27 16L30.5 10" stroke={bladeColor} strokeWidth="2.2" strokeLinecap="round" />
              <path d="M13 16L9.5 10M17.5 15L16 8M22.5 15L24 8M27 16L30.5 10" stroke={INK} strokeWidth="0.9" strokeLinecap="round" />
            </>
          ) : (
            <>
              <path d="M14.5 16L10.5 9.5M20 14.5L18.5 7.5M25.5 16L27.5 9" stroke={bladeColor} strokeWidth="2.4" strokeLinecap="round" />
              <path d="M14.5 16L10.5 9.5M20 14.5L18.5 7.5M25.5 16L27.5 9" stroke={INK} strokeWidth="0.9" strokeLinecap="round" />
            </>
          )}
          <path
            d="M11.5 18.5C11.5 16 14 14.5 20 14.5C26 14.5 28.5 16 28.5 18.5V24.5C28.5 26.8 26.5 28.5 23.5 28.5H16.5C13.5 28.5 11.5 26.8 11.5 24.5V18.5Z"
            fill={accent}
            fillOpacity="0.88"
            stroke={INK}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path d="M15.5 18.5v5M20 18v5.5M24.5 18.5v5" stroke={PARCHMENT} strokeOpacity="0.65" strokeWidth="1.2" strokeLinecap="round" />
          <rect x="13" y="27.5" width="14" height="4" rx="1.2" fill="#3D2E21" stroke={INK} strokeWidth="1.2" />
        </>
      );
    }
  }
}

function renderHelm(idx: number, level: number, accent: string): React.ReactNode {
  const mythTier = level >= 61;

  switch (idx) {
    case 1: // Đồng Tử Thảo Mão (Straw Cap)
      return (
        <>
          <path d="M8 23.5C8 15 13 11 20 11C27 11 32 15 32 23.5Z" fill="#DFC37E" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M11 21H29" stroke={accent} strokeWidth="2.4" />
          <circle cx="20" cy="10.5" r="2" fill="#C44E4E" stroke={INK} strokeWidth="1" />
          <path d="M13 24.5C13 27.5 16 29.5 20 29.5C24 29.5 27 27.5 27 24.5" fill="none" stroke={INK} strokeWidth="1.2" />
        </>
      );
    case 2: // Thiết Oa Đấu Lạp (Iron Wok Hat)
      return (
        <>
          <path d="M6.5 24L20 12L33.5 24Z" fill="#636B73" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M15.5 13.5C17 11 23 11 24.5 13.5" fill="none" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M12 22.5H28" stroke="#9AA3AC" strokeWidth="1.1" />
        </>
      );
    case 3: // Khinh Bì Liệp Mão (Leather Ranger Hat with Feather)
      return (
        <>
          <path d="M11 23C11 15.5 15 12 20 12C25 12 29 15.5 29 23Z" fill="#8C5B38" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M8 23.5H32" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M25.5 14.5C27.5 10.5 30 8.5 32 7.5" fill="none" stroke="#2F7049" strokeWidth="2.4" strokeLinecap="round" />
        </>
      );
    case 4: // Ẩn Ảnh Diện Giáp (Shinobi Hood & Veiled Faceguard)
      return (
        <>
          <path d="M10.5 19C10.5 12.5 14.5 9.5 20 9.5C25.5 9.5 29.5 12.5 29.5 19V29.5H10.5Z" fill="#3B424D" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
          <rect x="13.5" y="16" width="13" height="4.5" rx="1" fill="#F0DFC2" stroke={INK} strokeWidth="1.1" />
          <path d="M13 21.5H27V29H13Z" fill="#2A3038" stroke={INK} strokeWidth="1.1" />
          <rect x="15" y="12.5" width="10" height="2" fill="#9AA3AE" />
        </>
      );
    case 5: // Hỏa Vân Chiến Khôi (Flamecloud Battle Helm)
      return (
        <>
          <path d="M16 12C17 7.5 20 6 20 6C20 6 23 7.5 24 12" fill={accent} stroke={INK} strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M9.5 22.5C9.5 15 14 11.5 20 11.5C26 11.5 30.5 15 30.5 22.5V26H9.5Z" fill="#A83232" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M8 25H32L29.5 29.5H10.5Z" fill="#D49B38" stroke={INK} strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M18 25H22V31L20 32.5L18 31Z" fill="#D49B38" stroke={INK} strokeWidth="1.1" />
        </>
      );
    case 6: // Linh Báo Dực Khôi (Catspring Winged Helm)
      return (
        <>
          <path d="M11 16L8 9L15 13Z" fill={accent} stroke={INK} strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M29 16L32 9L25 13Z" fill={accent} stroke={INK} strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M10.5 22C10.5 15 14.5 11.5 20 11.5C25.5 11.5 29.5 15 29.5 22V26H10.5Z" fill="#C7D2D0" stroke={INK} strokeWidth="1.4" />
          <path d="M12.5 25.5H27.5L25.5 29.5H14.5Z" fill={accent} stroke={INK} strokeWidth="1.2" />
        </>
      );
    case 7: // U Hàn Chiến Khôi (Netherchill Horned Helm)
    default:
      return (
        <>
          {mythTier && (
            <circle cx="20" cy="20" r="14" stroke={accent} strokeOpacity="0.4" strokeWidth="1" strokeDasharray="3 2.5" />
          )}
          <path d="M12 16C8.5 13 7.5 9.5 9 7C11 9.5 12.5 11 14.5 12.5" fill="#A6D4E8" stroke={INK} strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M28 16C31.5 13 32.5 9.5 31 7C29 9.5 27.5 11 25.5 12.5" fill="#A6D4E8" stroke={INK} strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M10 22.5C10 15 14.5 11.5 20 11.5C25.5 11.5 30 15 30 22.5V26H10Z" fill="#466885" stroke={INK} strokeWidth="1.4" />
          <path d="M18 24H22V31.5L20 33L18 31.5Z" fill="#A6D4E8" stroke={INK} strokeWidth="1.1" />
        </>
      );
  }
}

function renderRing(idx: number, level: number, accent: string): React.ReactNode {
  const mythTier = level >= 61;

  switch (idx) {
    case 1: // Đồng Giới Sơ Tâm (Plain Brass Band)
      return (
        <>
          <ellipse cx="20" cy="20.5" rx="9.5" ry="8" fill="none" stroke={INK} strokeWidth="5.4" />
          <ellipse cx="20" cy="20.5" rx="9.5" ry="8" fill="none" stroke="#C48D4A" strokeWidth="3.2" />
          <path d="M14 15.5C16 14 18 13.5 20 13.5" fill="none" stroke="#F8E7C8" strokeWidth="1.1" strokeLinecap="round" />
        </>
      );
    case 2: // Thanh Ngọc Giới (Jade Signet)
      return (
        <>
          <ellipse cx="20" cy="21" rx="9.5" ry="7.8" fill="none" stroke={INK} strokeWidth="5.4" />
          <ellipse cx="20" cy="21" rx="9.5" ry="7.8" fill="none" stroke="#53B07A" strokeWidth="3.2" />
          <rect x="16" y="10.5" width="8" height="5.5" rx="1.5" fill="#2F7A52" stroke={INK} strokeWidth="1.2" />
        </>
      );
    case 3: // Linh Thạch Chỉ Hoàn (Spiritstone Ring)
      return (
        <>
          <ellipse cx="20" cy="23" rx="8.8" ry="6.8" fill="none" stroke={INK} strokeWidth="4.8" />
          <ellipse cx="20" cy="23" rx="8.8" ry="6.8" fill="none" stroke="#C9C4B6" strokeWidth="2.6" />
          <polygon points="20,7.5 25,13 20,18.5 15,13" fill="#4BA3D4" stroke={INK} strokeWidth="1.3" />
          <polygon points="20,9.5 22.8,13 20,16 17.2,13" fill={PARCHMENT} fillOpacity="0.55" />
        </>
      );
    case 4: // Huyết Thiết Chiến Giới (Spiked Bloodiron Ring)
      return (
        <>
          <ellipse cx="20" cy="22.5" rx="9" ry="7.2" fill="none" stroke={INK} strokeWidth="5.2" />
          <ellipse cx="20" cy="22.5" rx="9" ry="7.2" fill="none" stroke="#6B6466" strokeWidth="2.8" />
          <path d="M11 20L8.5 17.5M29 20L31.5 17.5" stroke={INK} strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="20" cy="14" r="4.2" fill="#B82A2A" stroke={INK} strokeWidth="1.3" />
          <circle cx="19" cy="12.8" r="1.2" fill={PARCHMENT} fillOpacity="0.6" />
        </>
      );
    case 5: // Vân Ấn Linh Giới (Cloudseal Ring)
      return (
        <>
          <ellipse cx="20" cy="22.5" rx="9" ry="7" fill="none" stroke={INK} strokeWidth="5" />
          <ellipse cx="20" cy="22.5" rx="9" ry="7" fill="none" stroke="#D9AF52" strokeWidth="2.8" />
          <rect x="14.5" y="9.5" width="11" height="8" rx="1.5" fill={accent} stroke={INK} strokeWidth="1.3" />
          <path d="M17 13.5H23M20 11.5V15.5" stroke={PARCHMENT} strokeWidth="1.2" strokeLinecap="round" />
        </>
      );
    case 6: // Tinh Thần Đạo Giới (Astral Band)
      return (
        <>
          <ellipse cx="20" cy="21" rx="9.5" ry="7.8" fill="none" stroke={INK} strokeWidth="5.2" />
          <ellipse cx="20" cy="21" rx="9.5" ry="7.8" fill="none" stroke="#5368A8" strokeWidth="3" />
          <circle cx="20" cy="13" r="3" fill="#B5D4F8" stroke={INK} strokeWidth="1.1" />
          <circle cx="11" cy="21" r="1.3" fill="#F7E388" />
          <circle cx="29" cy="21" r="1.3" fill="#F7E388" />
        </>
      );
    case 7: // Hỗn Nguyên Thần Giới (Primordial Ring)
    default:
      return (
        <>
          {mythTier && (
            <circle cx="20" cy="20" r="14" stroke={accent} strokeOpacity="0.45" strokeWidth="1.1" strokeDasharray="3 2.5" />
          )}
          <ellipse cx="20" cy="22.5" rx="9" ry="7.2" fill="none" stroke={INK} strokeWidth="5.2" />
          <ellipse cx="20" cy="22.5" rx="9" ry="7.2" fill="none" stroke="#E8C66A" strokeWidth="2.8" />
          <polygon points="20,8 25,13 20,18 15,13" fill={accent} stroke={INK} strokeWidth="1.3" strokeLinejoin="round" />
          <polygon points="20,10 22.8,13 20,16 17.2,13" fill={PARCHMENT} fillOpacity="0.5" />
          <path d="M20 5.5v2M12 10.5l1.4 1.2M28 10.5l-1.4 1.2" stroke={accent} strokeWidth="1.1" strokeLinecap="round" />
        </>
      );
  }
}

function renderNecklace(idx: number, level: number, accent: string): React.ReactNode {
  const mythTier = level >= 61;

  switch (idx) {
    case 1: // Thảo Mộc Hộ Thân Phù (Hemp Leaf Charm)
      return (
        <>
          <path d="M11 10.5C11 18.5 15 22.5 20 22.5C25 22.5 29 18.5 29 10.5" fill="none" stroke="#8C6A42" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M20 23C16.5 25.5 16 30 20 33.5C24 30 23.5 25.5 20 23Z" fill={accent} stroke={INK} strokeWidth="1.3" />
          <path d="M20 25V31.5" stroke={PARCHMENT} strokeOpacity="0.6" strokeWidth="1" />
        </>
      );
    case 2: // Ngân Nguyệt Bội (Silver Crescent Moon)
      return (
        <>
          <path d="M11 10.5C11 18 15 22 20 22C25 22 29 18 29 10.5" fill="none" stroke="#7D8D9E" strokeWidth="1.8" strokeLinecap="round" />
          <path
            d="M22.5 22.5C18.5 23 16 26.5 17 30C18 33 21.5 34.5 24.5 32.5C21.5 32 19.8 29.5 20.2 26.8C20.5 24.8 21.4 23.4 22.5 22.5Z"
            fill="#DCE5EE"
            stroke={INK}
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
        </>
      );
    case 3: // Bích Châu Linh Liên (Azure Bead Mala)
      return (
        <>
          {[
            [11.5, 13], [12.5, 17.5], [15, 21.5], [20, 23.5], [25, 21.5], [27.5, 17.5], [28.5, 13],
          ].map(([cx, cy], i) => (
            <circle key={i} cx={cx} cy={cy} r="2.2" fill={accent} stroke={INK} strokeWidth="1.1" />
          ))}
          <circle cx="20" cy="29.5" r="3.4" fill="#63B8D4" stroke={INK} strokeWidth="1.3" />
        </>
      );
    case 4: // Hỏa Tâm Hộ Uyển Bội (Flameheart Ruby Amulet)
      return (
        <>
          <path d="M10.5 11C10.5 19 14.5 23 20 23C25.5 23 29.5 19 29.5 11" fill="none" stroke="#C49A45" strokeWidth="2.1" strokeLinecap="round" />
          <path d="M20 24.5C17 22.5 14 25 15.5 29C16.8 31.5 20 33.5 20 33.5C20 33.5 23.2 31.5 24.5 29C26 25 23 22.5 20 24.5Z" fill={accent} stroke={INK} strokeWidth="1.3" />
        </>
      );
    case 5: // Lôi Ngọc Hạng Liên (Thunderjade Plaque)
      return (
        <>
          <path d="M10.5 11C10.5 19 14.5 23 20 23C25.5 23 29.5 19 29.5 11" fill="none" stroke="#5A7288" strokeWidth="2" strokeLinecap="round" />
          <rect x="15.5" y="23.5" width="9" height="10" rx="1.5" fill={accent} stroke={INK} strokeWidth="1.3" />
          <path d="M20.5 25.5L18.5 28.5H21L19.5 31.5" fill="none" stroke="#F7E388" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );
    case 6: // Long Cốt Cổ Liên (Dragonbone Fang Necklace)
      return (
        <>
          <path d="M10.5 12C10.5 19.5 14.5 23 20 23C25.5 23 29.5 19.5 29.5 12" fill="none" stroke="#6B5138" strokeWidth="2.2" strokeLinecap="round" />
          <polygon points="15,22.5 16.5,29 18,23" fill="#EAE2D0" stroke={INK} strokeWidth="1" />
          <polygon points="18.8,23 20,32.5 21.2,23" fill="#F2EBD9" stroke={INK} strokeWidth="1.1" />
          <polygon points="22,23 23.5,29 25,22.5" fill="#EAE2D0" stroke={INK} strokeWidth="1" />
        </>
      );
    case 7: // Thiên Đạo Linh Liên (Heavenpath Halo Necklace)
    default:
      return (
        <>
          {mythTier && (
            <circle cx="20" cy="20" r="14" stroke={accent} strokeOpacity="0.45" strokeWidth="1.1" strokeDasharray="3 2.5" />
          )}
          <path d="M10.5 11C10.5 19 14.5 23 20 23C25.5 23 29.5 19 29.5 11" fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
          <path d="M10.5 11C10.5 19 14.5 23 20 23C25.5 23 29.5 19 29.5 11" fill="none" stroke="#E8C66A" strokeWidth="1.3" strokeDasharray="2.2 1.6" strokeLinecap="round" />
          <circle cx="20" cy="23.5" r="2" fill="#E8C66A" stroke={INK} strokeWidth="1" />
          <path d="M20 24.5L25 29.5L20 34L15 29.5Z" fill={accent} stroke={INK} strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M20 26.5L22.6 29.5L20 32L17.4 29.5Z" fill={PARCHMENT} fillOpacity="0.45" />
        </>
      );
  }
}

function renderArtwork(
  kind: WeaponCategory | ArmorSlot | AccessorySlot,
  level: number,
  accent: string,
  idx: number
): React.ReactNode {
  switch (kind) {
    case 'sharp':
      return renderSharp(idx, level, accent);
    case 'blunt':
      return renderBlunt(idx, level, accent);
    case 'fist':
      return renderFist(idx, level, accent);
    case 'helm':
      return renderHelm(idx, level, accent);
    case 'ring':
      return renderRing(idx, level, accent);
    case 'necklace':
      return renderNecklace(idx, level, accent);
  }
}

const QUALITY_STYLE: Record<EquipmentQuality, { border: string; top: string; bot: string }> = {
  pham: { border: '#808088', top: '#F5F5F6', bot: '#DFDFE2' }, // Xám
  linh: { border: '#3E9158', top: '#F2FAF4', bot: '#CFE7D6' }, // Xanh lá
  huyen: { border: '#3B7FB8', top: '#F0F7FC', bot: '#CBE0F2' }, // Xanh dương
  dia: { border: '#8B4CB2', top: '#F7F1FC', bot: '#DECDEF' }, // Tím
  thien: { border: '#D19B26', top: '#FCF7E6', bot: '#F0DDA8' }, // Vàng
  than: { border: '#C83737', top: '#FDF0F0', bot: '#F2CACA' }, // Đỏ
};

function levelToFallbackQuality(level: number): EquipmentQuality {
  if (level >= 71) return 'than';
  if (level >= 61) return 'thien';
  if (level >= 41) return 'dia';
  if (level >= 21) return 'huyen';
  if (level >= 11) return 'linh';
  return 'pham';
}

export const EquipmentIcon: React.FC<EquipmentIconProps> = ({
  kind,
  level,
  name,
  itemId,
  quality,
  size = 40,
  className = '',
}) => {
  const uid = useId();
  const bgId = `eqBg-${uid}`;
  const effectiveQuality = quality ?? levelToFallbackQuality(level);
  const qStyle = QUALITY_STYLE[effectiveQuality];
  const frameBorder = qStyle.border;
  const idx = parseItemIndex(itemId);
  const accent = getAccent(kind, level, idx);
  const [stopTop, stopBot] = [qStyle.top, qStyle.bot];

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      role="img"
      aria-label={name}
      className={`shrink-0 ${className}`}
    >
      <defs>
        <linearGradient id={bgId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={stopTop} />
          <stop offset="100%" stopColor={stopBot} />
        </linearGradient>
      </defs>
      <rect
        x="1.5"
        y="1.5"
        width="37"
        height="37"
        rx="4"
        fill={`url(#${bgId})`}
        stroke={frameBorder}
        strokeWidth="1.6"
      />
      <rect
        x="4"
        y="4"
        width="32"
        height="32"
        rx="2.5"
        fill="none"
        stroke={frameBorder}
        strokeOpacity="0.32"
        strokeWidth="0.9"
      />
      {renderArtwork(kind, level, accent, idx)}
    </svg>
  );
};

export interface ArtifactIconProps {
  id: string;
  name: string;
  element: string;
  rarity: 'linh' | 'huyen' | 'than';
  size?: number;
  className?: string;
}

const ARTIFACT_STYLE: Record<
  'linh' | 'huyen' | 'than',
  { border: string; top: string; bot: string }
> = {
  linh: { border: '#3E9158', top: '#F2FAF4', bot: '#CFE7D6' }, // Xanh lá
  huyen: { border: '#3B7FB8', top: '#F0F7FC', bot: '#CBE0F2' }, // Xanh dương
  than: { border: '#C83737', top: '#FDF0F0', bot: '#F2CACA' }, // Đỏ
};

const ARTIFACT_ACCENT: Record<string, string> = {
  fire: '#A83232',
  water: '#1E5C8A',
  earth: '#7D5C2B',
  lightning: '#6B328A',
  wind: '#236B3B',
  body: '#966508',
  neutral: '#6B5232',
};

function hashArtifactId(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) {
    h = (h * 31 + id.charCodeAt(i)) >>> 0;
  }
  return h;
}

function renderArtifactMotif(element: string, variant: number, accent: string, isThan: boolean): React.ReactNode {
  const halo = isThan ? (
    <circle cx="20" cy="20" r="14" stroke="#C83737" strokeOpacity="0.42" strokeWidth="1" strokeDasharray="3 2.5" />
  ) : null;

  switch (element) {
    case 'fire':
      return variant % 2 === 0 ? (
        <>
          {halo}
          <path d="M20 7.5C22.5 11.5 27.5 15 27.5 22C27.5 27 24.2 30.5 20 30.5C15.8 30.5 12.5 27 12.5 22C12.5 16.5 16 13.5 17 11.5C17.8 14 19 14.5 20 7.5Z" fill={accent} stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M20 17C21.8 19.5 23 21.5 23 24.2C23 26.5 21.6 28 20 28C18.4 28 17 26.5 17 24.2C17 21.8 18.5 19.8 20 17Z" fill="#E8B24A" stroke={INK} strokeWidth="1" />
        </>
      ) : (
        <>
          {halo}
          <circle cx="20" cy="22.5" r="8" fill={accent} stroke={INK} strokeWidth="1.4" />
          <circle cx="20" cy="12" r="4.2" fill="#D47448" stroke={INK} strokeWidth="1.3" />
          <path d="M18.5 8L20 6L21.5 8" fill="none" stroke={INK} strokeWidth="1.3" strokeLinecap="round" />
          <circle cx="20" cy="22.5" r="3" fill="#F2D07A" stroke={INK} strokeWidth="1" />
        </>
      );
    case 'water':
      return variant % 2 === 0 ? (
        <>
          {halo}
          <path d="M20 8.5C20 8.5 28 18 28 23.5C28 27.9 24.4 31 20 31C15.6 31 12 27.9 12 23.5C12 18 20 8.5 20 8.5Z" fill={accent} stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M16.5 24C16.5 26.2 18 27.8 20 27.8" fill="none" stroke={PARCHMENT} strokeWidth="1.4" strokeLinecap="round" />
        </>
      ) : (
        <>
          {halo}
          <path d="M20 10C22.5 14 23.5 18 20 21C16.5 18 17.5 14 20 10Z" fill="#70A7C2" stroke={INK} strokeWidth="1.3" />
          <path d="M11 19C14.5 17 17.5 19.5 18.5 23.5C14.5 24.5 12 22.5 11 19Z" fill={accent} stroke={INK} strokeWidth="1.3" />
          <path d="M29 19C25.5 17 22.5 19.5 21.5 23.5C25.5 24.5 28 22.5 29 19Z" fill={accent} stroke={INK} strokeWidth="1.3" />
          <path d="M12.5 27.5C15.5 25.5 24.5 25.5 27.5 27.5" fill="none" stroke={INK} strokeWidth="1.6" strokeLinecap="round" />
        </>
      );
    case 'earth':
      return variant % 2 === 0 ? (
        <>
          {halo}
          <rect x="11" y="16" width="18" height="13" rx="1.8" fill={accent} stroke={INK} strokeWidth="1.4" />
          <path d="M16 16V12.5C16 10.5 17.8 9.5 20 9.5C22.2 9.5 24 10.5 24 12.5V16" fill="#C49A4A" stroke={INK} strokeWidth="1.3" />
          <path d="M14.5 22.5H25.5M20 19V26" stroke={PARCHMENT} strokeWidth="1.3" strokeLinecap="round" />
        </>
      ) : (
        <>
          {halo}
          <polygon points="20,9 30.5,28 9.5,28" fill={accent} stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
          <polygon points="20,16 25.5,28 14.5,28" fill="#C7B28B" stroke={INK} strokeWidth="1.1" strokeLinejoin="round" />
        </>
      );
    case 'lightning':
      return (
        <>
          {halo}
          <circle cx="20" cy="20" r="10.5" fill="none" stroke={accent} strokeWidth="1.8" />
          <polygon points="22,8.5 13.5,21 19.5,21 17.5,31.5 26.5,18.5 20.5,18.5" fill="#DFBE5E" stroke={INK} strokeWidth="1.3" strokeLinejoin="round" />
        </>
      );
    case 'wind':
      return variant % 2 === 0 ? (
        <>
          {halo}
          <path d="M9.5 25L20 10L30.5 25C27 27.5 13 27.5 9.5 25Z" fill={accent} stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M20 10V29M15 17.5L20 27M25 17.5L20 27" stroke={PARCHMENT} strokeWidth="1.2" strokeLinecap="round" />
        </>
      ) : (
        <>
          {halo}
          <path d="M10 15.5H23.5C26 15.5 27.5 14 27.5 12.2C27.5 10.5 26 9.5 24 9.5" fill="none" stroke={accent} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M9 21H27C29.2 21 30.8 22.4 30.8 24.4C30.8 26.2 29.2 27.5 27.2 27.5" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" />
          <path d="M12 26H21" stroke={accent} strokeWidth="2.2" strokeLinecap="round" />
        </>
      );
    case 'body':
      return (
        <>
          {halo}
          <path d="M20 8.5L29.5 12.5V20.5C29.5 26.2 25.2 29.8 20 31.5C14.8 29.8 10.5 26.2 10.5 20.5V12.5Z" fill={accent} stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
          <circle cx="20" cy="19.5" r="4.2" fill="#E6C56A" stroke={INK} strokeWidth="1.2" />
        </>
      );
    default: {
      const m = variant % 4;
      if (m === 0) {
        return (
          <>
            {halo}
            <path d="M13 13H27L28.5 21.5C28.5 25.5 25 28 20 28C15 28 11.5 25.5 11.5 21.5Z" fill={accent} stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
            <path d="M11 13H29M15 28L13.5 31.5M25 28L26.5 31.5" stroke={INK} strokeWidth="1.6" strokeLinecap="round" />
            <circle cx="20" cy="20" r="2.5" fill="#E5BF64" stroke={INK} strokeWidth="1" />
          </>
        );
      }
      if (m === 1) {
        return (
          <>
            {halo}
            <path d="M13 24.5C13 16 15.5 11 20 11C24.5 11 27 16 27 24.5H13Z" fill="#D4AC4B" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
            <path d="M11 24.5H29" stroke={INK} strokeWidth="2" strokeLinecap="round" />
            <circle cx="20" cy="27.8" r="2.2" fill={accent} stroke={INK} strokeWidth="1.2" />
            <circle cx="20" cy="9.5" r="1.8" fill={accent} stroke={INK} strokeWidth="1" />
          </>
        );
      }
      if (m === 2) {
        return (
          <>
            {halo}
            <circle cx="20" cy="18" r="8.5" fill="#DDE6EA" stroke={accent} strokeWidth="2.2" />
            <circle cx="20" cy="18" r="8.5" fill="none" stroke={INK} strokeWidth="1" />
            <circle cx="20" cy="18" r="3.5" fill="#F2D17A" stroke={INK} strokeWidth="1" />
            <rect x="18" y="26.5" width="4" height="5.5" rx="1" fill={accent} stroke={INK} strokeWidth="1.2" />
          </>
        );
      }
      return (
        <>
          {halo}
          <rect x="13" y="9.5" width="14" height="21" rx="2" fill={accent} stroke={INK} strokeWidth="1.4" />
          <rect x="15.8" y="13" width="8.4" height="14" rx="1" fill={PARCHMENT} fillOpacity="0.82" stroke={INK} strokeWidth="1" />
          <circle cx="20" cy="20" r="2.4" fill="#D4AC4B" stroke={INK} strokeWidth="1" />
        </>
      );
    }
  }
}

export const ArtifactIcon: React.FC<ArtifactIconProps> = ({
  id,
  name,
  element,
  rarity,
  size = 40,
  className = '',
}) => {
  const uid = useId();
  const bgId = `artBg-${uid}`;
  const style = ARTIFACT_STYLE[rarity] || ARTIFACT_STYLE.linh;
  const accent = ARTIFACT_ACCENT[element] || ARTIFACT_ACCENT.neutral;
  const variant = hashArtifactId(id);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      role="img"
      aria-label={name}
      className={`shrink-0 ${className}`}
    >
      <defs>
        <linearGradient id={bgId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={style.top} />
          <stop offset="100%" stopColor={style.bot} />
        </linearGradient>
      </defs>
      <rect
        x="1.5"
        y="1.5"
        width="37"
        height="37"
        rx="4"
        fill={`url(#${bgId})`}
        stroke={style.border}
        strokeWidth="1.6"
      />
      <rect
        x="4"
        y="4"
        width="32"
        height="32"
        rx="2.5"
        fill="none"
        stroke={style.border}
        strokeOpacity="0.32"
        strokeWidth="0.9"
      />
      {renderArtifactMotif(element, variant, accent, rarity === 'than')}
    </svg>
  );
};
