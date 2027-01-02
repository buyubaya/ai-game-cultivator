import React, { useId } from 'react';
import { PetCategory, PetSkillGroup } from '../types/pet';

const BONE = '#F6F0E2';
const INK = '#1F1C18';
const GOLD = '#DFBC70';

const SKILL_PALETTE: Record<
  PetCategory | 'all',
  { color: string; bg: string; border: string }
> = {
  artificial: { color: '#E4DEC9', bg: '#2B2823', border: '#7B7261' },
  plant: { color: '#64C79B', bg: '#1B2A22', border: '#427A5E' },
  channeling: { color: '#7BB8D4', bg: '#1A2730', border: '#436E85' },
  beast: { color: '#DF6D63', bg: '#2F1D1B', border: '#8F423B' },
  dragon: { color: '#E6C273', bg: '#2B2317', border: '#9A7835' },
  all: { color: '#D4B06A', bg: '#27231E', border: '#736345' },
};

function renderPetSkillGlyph(id: string, color: string): React.ReactNode {
  const isElite = id.endsWith('_e');
  const baseId = isElite ? id.slice(0, -2) : id;
  const accent = isElite ? GOLD : BONE;

  switch (baseId) {
    // ===== 5 AURA =====
    case 'aura_rebirth':
      return (
        <>
          <circle cx="20" cy="20" r="10" stroke={color} strokeWidth="1.2" strokeDasharray="3 2" fill="none" />
          <path d="M20 11a9 9 0 0 1 8.2 5.3M20 29a9 9 0 0 1-8.2-5.3" stroke={GOLD} strokeWidth="1.6" strokeLinecap="round" fill="none" />
          <path d="M20 13.5l5.5 11H14.5l5.5-11Z" fill={color} fillOpacity="0.28" stroke={BONE} strokeWidth="1.2" strokeLinejoin="round" />
          <circle cx="20" cy="21" r="2.1" fill={GOLD} />
        </>
      );
    case 'aura_bramble':
      return (
        <>
          <circle cx="20" cy="20" r="9.5" stroke={color} strokeWidth="1.4" fill={color} fillOpacity="0.12" />
          <path d="M20 8l2 5-2 1-2-1 2-5ZM20 32l2-5-2-1-2 1 2 5ZM8 20l5-2 1 2-1 2-5-2ZM32 20l-5-2-1 2 1 2 5-2Z" fill={color} />
          <path d="M12.5 12.5l3.5 2-1.5 1.5-2-3.5ZM27.5 12.5l-3.5 2 1.5 1.5 2-3.5ZM12.5 27.5l3.5-2-1.5-1.5-2 3.5ZM27.5 27.5l-3.5-2 1.5-1.5 2 3.5Z" fill={BONE} fillOpacity="0.85" />
          <circle cx="20" cy="20" r="3.2" fill={INK} stroke={GOLD} strokeWidth="1.2" />
        </>
      );
    case 'aura_intelligence':
      return (
        <>
          <circle cx="20" cy="20" r="10.5" stroke={color} strokeOpacity="0.55" strokeWidth="1" fill={color} fillOpacity="0.12" />
          <path d="M10 20c2.8-5 6.3-7.5 10-7.5s7.2 2.5 10 7.5c-2.8 5-6.3 7.5-10 7.5S12.8 25 10 20Z" fill={color} fillOpacity="0.28" stroke={BONE} strokeWidth="1.2" />
          <circle cx="20" cy="20" r="3.4" fill={color} stroke={GOLD} strokeWidth="1.1" />
          <circle cx="20" cy="20" r="1.2" fill={BONE} />
        </>
      );
    case 'aura_slaughter':
      return (
        <>
          <circle cx="20" cy="20" r="10.5" stroke={color} strokeOpacity="0.5" strokeWidth="1.1" fill={color} fillOpacity="0.16" />
          <path d="M12 27L26 11l2 2-14 16-2-2Z" fill={BONE} />
          <path d="M14 11l14 16-2 2-14-16 2-2Z" fill={color} />
          <circle cx="20" cy="20" r="2.2" fill={GOLD} />
        </>
      );
    case 'aura_holy':
      return (
        <>
          <circle cx="20" cy="20" r="11" stroke={GOLD} strokeWidth="1.2" strokeDasharray="3 2" fill={color} fillOpacity="0.12" />
          <path d="M20 8.5L23 17l8.5 3-8.5 3L20 31.5 17 23l-8.5-3 8.5-3L20 8.5Z" fill={color} fillOpacity="0.35" stroke={GOLD} strokeWidth="1.25" strokeLinejoin="round" />
          <circle cx="20" cy="20" r="3" fill={BONE} />
        </>
      );

    // ===== 19 PARASITIC =====
    case 'para_sacrifice':
      return (
        <>
          <path d="M20 29s-8.5-5.2-8.5-11.2a4.6 4.6 0 0 1 8.5-2.6 4.6 4.6 0 0 1 8.5 2.6C28.5 23.8 20 29 20 29Z" fill={color} fillOpacity="0.32" stroke={BONE} strokeWidth="1.3" />
          <path d="M20 14.5v8M16 18.5h8" stroke={GOLD} strokeWidth="1.5" strokeLinecap="round" />
        </>
      );
    case 'para_exorcism':
      return (
        <>
          <path d="M20 9l8.5 4.2v7.2c0 5-3.4 8.6-8.5 10.6-5.1-2-8.5-5.6-8.5-10.6v-7.2L20 9Z" fill={color} fillOpacity="0.22" stroke={color} strokeWidth="1.35" />
          <path d="M20 13l1.6 4.4L26 19l-4.4 1.6L20 25l-1.6-4.4L14 19l4.4-1.6L20 13Z" fill={GOLD} />
        </>
      );
    case 'para_puppeteer':
      return (
        <>
          <path d="M12 11h16M15 11v6M25 11v6M20 11v10" stroke={BONE} strokeWidth="1.15" strokeLinecap="round" />
          <circle cx="20" cy="23.5" r="5" fill={color} fillOpacity="0.3" stroke={color} strokeWidth="1.3" />
          <path d="M14.5 28.5l5.5-2.5 5.5 2.5" stroke={GOLD} strokeWidth="1.3" fill="none" strokeLinecap="round" />
        </>
      );
    case 'para_chill_ripple':
      return (
        <>
          <path d="M20 10c4 5.5 7 9.2 7 13a7 7 0 0 1-14 0c0-3.8 3-7.5 7-13Z" fill={color} fillOpacity="0.3" stroke={BONE} strokeWidth="1.2" />
          <path d="M11 26.5c3-2 6-2 9 0s6 2 9 0" stroke={GOLD} strokeWidth="1.2" fill="none" strokeLinecap="round" />
        </>
      );
    case 'para_spine_prot':
      return (
        <>
          <path d="M20 9l8.5 4.8v8.4L20 30l-8.5-7.8v-8.4L20 9Z" fill={color} fillOpacity="0.22" stroke={color} strokeWidth="1.3" />
          <path d="M20 11v-3M12 16l-3-1.5M28 16l3-1.5M12 24l-3 1.5M28 24l3 1.5" stroke={GOLD} strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="20" cy="19.5" r="3" fill={BONE} fillOpacity="0.85" />
        </>
      );
    case 'para_photosynthesis':
      return (
        <>
          <path d="M11 26c1.5-8.5 7-13.5 17-14.5-1 10-6 15.5-14.5 17" fill={color} fillOpacity="0.38" stroke={BONE} strokeWidth="1.25" strokeLinejoin="round" />
          <path d="M12.5 25.5L25 14" stroke={GOLD} strokeWidth="1.2" strokeLinecap="round" />
          <circle cx="12.5" cy="13" r="2.2" fill={GOLD} />
        </>
      );
    case 'para_perception':
      return (
        <>
          <circle cx="20" cy="20" r="9.5" stroke={color} strokeWidth="1.2" fill={color} fillOpacity="0.14" />
          <path d="M20 12.5l2.5 5 5 2.5-5 2.5-2.5 5-2.5-5-5-2.5 5-2.5 2.5-5Z" fill={BONE} fillOpacity="0.9" />
          <circle cx="20" cy="20" r="2" fill={GOLD} />
        </>
      );
    case 'para_mysterious_tech':
      return (
        <>
          <path d="M12 24c2-9 10-13 17-9-5 1-8.5 4.5-9.5 9.5 3.5-1.5 6.5-1 8.5 1.5-5.5 3.5-12 3-16-2Z" fill={color} fillOpacity="0.35" stroke={BONE} strokeWidth="1.2" strokeLinejoin="round" />
          <circle cx="16.5" cy="15" r="1.7" fill={GOLD} />
        </>
      );
    case 'para_momentary_rec':
      return (
        <>
          <circle cx="20" cy="20" r="9" stroke={BONE} strokeOpacity="0.65" strokeWidth="1.2" fill={color} fillOpacity="0.2" />
          <path d="M14 21l4-4 3 3 5-6" stroke={GOLD} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M22 14h4v4" stroke={GOLD} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </>
      );
    case 'para_melee':
      return (
        <>
          <path d="M11 22l6-7 4 3 8-7v11l-7 7-11-7Z" fill={color} fillOpacity="0.32" stroke={BONE} strokeWidth="1.25" strokeLinejoin="round" />
          <path d="M17 15l5 5" stroke={GOLD} strokeWidth="1.5" strokeLinecap="round" />
        </>
      );
    case 'para_blood_curse':
      return (
        <>
          <path d="M20 9.5c4.6 6.2 7.5 9.8 7.5 13.8a7.5 7.5 0 0 1-15 0c0-4 2.9-7.6 7.5-13.8Z" fill={color} fillOpacity="0.45" stroke={BONE} strokeWidth="1.25" />
          <path d="M17 22.5a3.2 3.2 0 0 0 3.2 3.2" stroke={GOLD} strokeWidth="1.4" strokeLinecap="round" fill="none" />
        </>
      );
    case 'para_excited':
      return (
        <>
          <path d="M21 8.5L13.5 21h6l-1 10.5L27 18.5h-6l0-10Z" fill={color} fillOpacity="0.4" stroke={GOLD} strokeWidth="1.25" strokeLinejoin="round" />
        </>
      );
    case 'para_inviolable':
      return (
        <>
          <path d="M20 9l8.5 4.2v7.6c0 4.8-3.4 8.2-8.5 10.2-5.1-2-8.5-5.4-8.5-10.2v-7.6L20 9Z" fill={color} fillOpacity="0.24" stroke={GOLD} strokeWidth="1.35" />
          <path d="M15 24l10-10M21 14h4v4" stroke={BONE} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </>
      );
    case 'para_dragon_blood':
      return (
        <>
          <path d="M20 9l6 10c2 3.2 1.2 7.8-2 9.8a7.5 7.5 0 0 1-8 0c-3.2-2-4-6.6-2-9.8L20 9Z" fill={color} fillOpacity="0.38" stroke={GOLD} strokeWidth="1.25" />
          <path d="M17.5 21l2.5-3 2.5 3-2.5 5-2.5-5Z" fill={BONE} />
        </>
      );
    case 'para_divine_mark':
      return (
        <>
          <rect x="12" y="12" width="16" height="16" rx="1.5" stroke={GOLD} strokeWidth="1.25" fill={color} fillOpacity="0.2" transform="rotate(45 20 20)" />
          <circle cx="20" cy="20" r="3.4" fill={BONE} />
          <path d="M20 8v4M20 28v4M8 20h4M28 20h4" stroke={color} strokeWidth="1.4" strokeLinecap="round" />
        </>
      );
    case 'para_antibody':
      return (
        <>
          <circle cx="20" cy="20" r="9.5" stroke={color} strokeWidth="1.2" fill={color} fillOpacity="0.18" />
          <path d="M20 13.5v13M13.5 20h13" stroke={BONE} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M20 15.5v9M15.5 20h9" stroke={GOLD} strokeWidth="0.9" strokeLinecap="round" />
        </>
      );
    case 'para_sober':
      return (
        <>
          <path d="M20 10c3.8 5 6.5 8.5 6.5 12a6.5 6.5 0 0 1-13 0c0-3.5 2.7-7 6.5-12Z" fill={color} fillOpacity="0.22" stroke={BONE} strokeWidth="1.25" />
          <path d="M14 14l12 12" stroke={GOLD} strokeWidth="1.4" strokeLinecap="round" />
        </>
      );
    case 'para_bless':
      return (
        <>
          <path d="M20 9.5l2.6 6.2 6.7.6-5.1 4.4 1.6 6.6-5.8-3.5-5.8 3.5 1.6-6.6-5.1-4.4 6.7-.6L20 9.5Z" fill={color} fillOpacity="0.32" stroke={GOLD} strokeWidth="1.25" strokeLinejoin="round" />
        </>
      );
    case 'para_remove_seal':
      return (
        <>
          <rect x="13" y="13" width="14" height="14" rx="1" stroke={color} strokeWidth="1.3" fill={color} fillOpacity="0.15" />
          <path d="M11 29L29 11" stroke={GOLD} strokeWidth="2" strokeLinecap="round" />
          <circle cx="20" cy="20" r="2.2" fill={BONE} />
        </>
      );

    // ===== 17 AID =====
    case 'aid_block':
      return (
        <>
          <path d="M20 9l9.5 4.2v7.8c0 5.4-3.8 9-9.5 11-5.7-2-9.5-5.6-9.5-11v-7.8L20 9Z" fill={color} fillOpacity="0.3" stroke={BONE} strokeWidth="1.35" />
          <path d="M20 12.5v15" stroke={GOLD} strokeWidth="1.3" strokeLinecap="round" />
        </>
      );
    case 'aid_attack':
      return (
        <>
          <path d="M10.5 27.5l14-14 3.5-2.5-2.5 3.5-14 14-1-1Z" fill={BONE} />
          <path d="M13 21.5l5.5 5.5" stroke={GOLD} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M10 14l5 1-3 3M26 30l-1-5-3 3" stroke={color} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </>
      );
    case 'aid_counter':
      return (
        <>
          <path d="M27 14a8.5 8.5 0 1 0 1.2 9" stroke={color} strokeWidth="1.9" fill="none" strokeLinecap="round" />
          <path d="M27 9.5v5.2h-5.2" stroke={GOLD} strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M15 24l10-10" stroke={BONE} strokeWidth="1.4" strokeLinecap="round" />
        </>
      );
    case 'aid_loyalty':
      return (
        <>
          <circle cx="20" cy="18" r="5" fill={color} fillOpacity="0.32" stroke={BONE} strokeWidth="1.3" />
          <path d="M12.5 29c1.2-4 4.2-6 7.5-6s6.3 2 7.5 6" stroke={GOLD} strokeWidth="1.6" fill="none" strokeLinecap="round" />
          <path d="M20 9.5l1.2 2.4 2.6.4-1.9 1.8.4 2.6L20 15.5l-2.3 1.2.4-2.6-1.9-1.8 2.6-.4L20 9.5Z" fill={GOLD} />
        </>
      );
    case 'aid_repress':
      return (
        <>
          <path d="M12 13h16M15 18h10" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M20 14v13M14.5 23l5.5 5 5.5-5" stroke={BONE} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </>
      );
    case 'aid_fortune':
      return (
        <>
          <path d="M20 8.5L23.5 16l7.5 1.1-5.4 5.2 1.3 7.4L20 26.2l-6.9 3.5 1.3-7.4L9 17.1l7.5-1.1L20 8.5Z" fill={GOLD} fillOpacity="0.35" stroke={GOLD} strokeWidth="1.3" strokeLinejoin="round" />
        </>
      );
    case 'aid_misfortune':
      return (
        <>
          <path d="M20 9l8.5 18h-17L20 9Z" fill={color} fillOpacity="0.28" stroke={BONE} strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M20 15v6M20 24v.8" stroke={GOLD} strokeWidth="2" strokeLinecap="round" />
        </>
      );
    case 'aid_pollen':
      return (
        <>
          <circle cx="15" cy="18" r="3" fill={color} />
          <circle cx="25" cy="16" r="2.6" fill={GOLD} />
          <circle cx="21" cy="25" r="3.2" fill={color} fillOpacity="0.7" />
          <circle cx="13" cy="26" r="1.5" fill={BONE} />
          <circle cx="27" cy="25" r="1.6" fill={BONE} />
        </>
      );
    case 'aid_combo':
      return (
        <>
          <path d="M10 24l11-11M16 28l13-13" stroke={BONE} strokeWidth="2.1" strokeLinecap="round" />
          <path d="M10 15l4-3M26 26l4-3" stroke={GOLD} strokeWidth="1.5" strokeLinecap="round" />
        </>
      );
    case 'aid_life_leech':
      return (
        <>
          <path d="M12 18c2-4 5-5.5 8-3 3-2.5 6-1 8 3-2.2 4.2-5 6.8-8 9.2-3-2.4-5.8-5-8-9.2Z" fill={color} fillOpacity="0.4" stroke={BONE} strokeWidth="1.2" />
          <path d="M20 10.5v7M17.5 15.5L20 18l2.5-2.5" stroke={GOLD} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </>
      );
    case 'aid_rooted':
      return (
        <>
          <path d="M20 9v14M20 17c-4 1-6.5 4.5-7 10M20 17c4 1 6.5 4.5 7 10M20 22c-2 2-3.5 4-4 7M20 22c2 2 3.5 4 4 7" stroke={color} strokeWidth="1.7" strokeLinecap="round" fill="none" />
          <circle cx="20" cy="11.5" r="2.2" fill={GOLD} />
        </>
      );
    case 'aid_peck':
      return (
        <>
          <path d="M9.5 14L27 18.5 14 28l4.5-7.5L9.5 14Z" fill={color} fillOpacity="0.4" stroke={BONE} strokeWidth="1.25" strokeLinejoin="round" />
          <path d="M24 23l5 4" stroke={GOLD} strokeWidth="1.5" strokeLinecap="round" />
        </>
      );
    case 'aid_bite':
      return (
        <>
          <path d="M11 14c4 3 14 3 18 0l-3.5 6-2-3-3.5 4-3.5-4-2 3L11 14Z" fill={BONE} />
          <path d="M11 26c4-3 14-3 18 0l-3.5-5-2 2.5L20 20l-3.5 3.5-2-2.5L11 26Z" fill={color} />
        </>
      );
    case 'aid_solar_strike':
      return (
        <>
          <circle cx="20" cy="20" r="5.5" fill={GOLD} fillOpacity="0.7" stroke={BONE} strokeWidth="1.2" />
          <path d="M20 8v4M20 28v4M8 20h4M28 20h4M11.5 11.5l2.8 2.8M25.7 25.7l2.8 2.8M28.5 11.5l-2.8 2.8M14.3 25.7l-2.8 2.8" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
        </>
      );
    case 'aid_suppression':
      return (
        <>
          <path d="M10.5 14.5h19l-3 11h-13l-3-11Z" fill={color} fillOpacity="0.3" stroke={BONE} strokeWidth="1.25" strokeLinejoin="round" />
          <path d="M20 9v9M16 15l4 4 4-4" stroke={GOLD} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </>
      );
    case 'aid_hp_restore':
      return (
        <>
          <circle cx="20" cy="20" r="10" fill={color} fillOpacity="0.18" stroke={color} strokeWidth="1.2" />
          <path d="M20 12.5v15M12.5 20h15" stroke="#46B58B" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M20 13.5v13M13.5 20h13" stroke={BONE} strokeWidth="1.1" strokeLinecap="round" />
        </>
      );
    case 'aid_icy_breath':
      return (
        <>
          <path d="M20 8v24M8 20h24M11.8 11.8l16.4 16.4M28.2 11.8L11.8 28.2" stroke="#89C9E8" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="20" cy="20" r="3.4" fill={BONE} stroke={GOLD} strokeWidth="1.1" />
        </>
      );

    // ===== 29 PASSIVE =====
    case 'pas_fence_sitter':
    case 'pas_sand_bag':
      return (
        <>
          <path d="M20 28.5s-8-4.8-8-10.5c0-3.2 2.4-5.5 5.2-5.5 1.4 0 2.3.7 2.8 1.5.5-.8 1.4-1.5 2.8-1.5 2.8 0 5.2 2.3 5.2 5.5 0 5.7-8 10.5-8 10.5Z" fill={color} fillOpacity="0.32" stroke={accent} strokeWidth="1.25" />
          {isElite && <circle cx="20" cy="19.5" r="2.2" fill={GOLD} />}
        </>
      );
    case 'pas_barks_armor':
    case 'pas_thick_skin':
    case 'pas_dragonscale':
      return (
        <>
          <path d="M20 9.5l9 4v7.2c0 5-3.6 8.3-9 10.3-5.4-2-9-5.3-9-10.3v-7.2l9-4Z" fill={color} fillOpacity="0.28" stroke={accent} strokeWidth="1.35" />
          <path d="M14.5 17.5l5.5 3 5.5-3M14.5 22l5.5 3 5.5-3" stroke={GOLD} strokeWidth="1.2" fill="none" strokeLinecap="round" />
        </>
      );
    case 'pas_dragonmight':
    case 'pas_vivacious':
      return (
        <>
          <path d="M20 10l4 7.5 7 1.5-5 5.5 1 7-7-3.5-7 3.5 1-7-5-5.5 7-1.5L20 10Z" fill={color} fillOpacity="0.28" stroke={accent} strokeWidth="1.25" strokeLinejoin="round" />
          {isElite && <circle cx="20" cy="20.5" r="2.5" fill={GOLD} />}
        </>
      );
    case 'pas_dragon_wing':
    case 'pas_withstand':
      return (
        <>
          <path d="M10 24c1-7 6-11.5 14-12.5-2.5 4-2.5 8 0 12 2-2 4.5-3 6-3-2 5.5-6.5 8.5-12.5 8.5-3.5 0-6-1.8-7.5-5Z" fill={color} fillOpacity="0.32" stroke={accent} strokeWidth="1.25" strokeLinejoin="round" />
        </>
      );
    case 'pas_armor_corrosion':
    case 'pas_dash':
    case 'pas_disarm':
      return (
        <>
          <path d="M20 9.5l8 4v6.8L20 29l-8-8.7v-6.8l8-4Z" fill={color} fillOpacity="0.18" stroke={color} strokeWidth="1.25" />
          <path d="M19.5 10l-2 7 5 1-3 10.5" stroke={accent} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </>
      );
    case 'pas_sharpness':
      return (
        <>
          <path d="M9.5 17h15M12.5 22h18M11 27h13" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M24 12l5 5-5 5" stroke={accent} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </>
      );
    case 'pas_ferocious':
    case 'pas_strong':
    case 'pas_false_tooth':
      return (
        <>
          <path d="M11 28L25 10l4 3.5-14 14.5-4 0Z" fill={color} fillOpacity="0.4" stroke={accent} strokeWidth="1.25" strokeLinejoin="round" />
          <path d="M12.5 21.5l6.5 6" stroke={GOLD} strokeWidth="1.6" strokeLinecap="round" />
        </>
      );
    case 'pas_vision':
    case 'pas_xray_vision':
      return (
        <>
          <circle cx="20" cy="20" r="9.5" stroke={accent} strokeWidth="1.2" fill={color} fillOpacity="0.15" />
          <circle cx="20" cy="20" r="4.5" stroke={color} strokeWidth="1.3" fill="none" />
          <circle cx="20" cy="20" r="1.8" fill={GOLD} />
          <path d="M20 8v4M20 28v4M8 20h4M28 20h4" stroke={accent} strokeWidth="1.15" strokeLinecap="round" />
        </>
      );
    case 'pas_rampage':
    case 'pas_natural_enemy':
      return (
        <>
          <path d="M12 26c1.5-8 6-14 15-15-2.5 6.5-5.5 12-10 17" fill={color} fillOpacity="0.42" stroke={accent} strokeWidth="1.25" strokeLinejoin="round" />
          <path d="M20 9.5l3 6 6 2-5.5 3.5L22 27" stroke={GOLD} strokeWidth="1.1" fill="none" strokeLinecap="round" />
        </>
      );
    case 'pas_sagacity':
      return (
        <>
          <circle cx="20" cy="18" r="6.5" fill={color} fillOpacity="0.28" stroke={accent} strokeWidth="1.25" />
          <path d="M15 26.5h10M16.5 29.5h7M20 11.5v-3" stroke={GOLD} strokeWidth="1.4" strokeLinecap="round" />
        </>
      );
    case 'pas_sharp_claws':
      return (
        <>
          <path d="M11 12c3.5 5 5.5 10.5 6 16M19 10.5c3.5 5.5 5.5 11.5 6 17.5M26.5 13c2.5 4.2 3.8 8.5 4 13" stroke={accent} strokeWidth="1.9" strokeLinecap="round" fill="none" />
          <path d="M11 12c3 4 4.5 8 5.2 12" stroke={color} strokeWidth="0.9" fill="none" />
        </>
      );
    default:
      return (
        <>
          <circle cx="20" cy="20" r="8" stroke={color} strokeWidth="1.3" fill={color} fillOpacity="0.2" />
          <circle cx="20" cy="20" r="2.5" fill={accent} />
        </>
      );
  }
}

export interface PetSkillIconProps {
  skillId: string;
  name: string;
  category: PetCategory | 'all';
  group: PetSkillGroup;
  size?: number;
  className?: string;
}

export const PetSkillIcon: React.FC<PetSkillIconProps> = ({
  skillId,
  name,
  category,
  group,
  size = 28,
  className = '',
}) => {
  const uid = useId();
  const pal = SKILL_PALETTE[category] || SKILL_PALETTE.all;
  const isElite = skillId.endsWith('_e');
  const glowId = `psg-${uid}`;

  // Distinct outer frame per skill group matching Pockie Ninja Aura / Parasitic / Aid / Passive tiers
  const frameBorder = isElite ? GOLD : group === 'aura' ? GOLD : group === 'aid' ? pal.color : pal.border;

  return (
    <span
      role="img"
      aria-label={name}
      title={name}
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${className}`}
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 40 40" width={size} height={size} className="block">
        <defs>
          <radialGradient id={glowId} cx="50%" cy="42%" r="60%">
            <stop offset="0%" stopColor={pal.color} stopOpacity={group === 'aura' || isElite ? '0.42' : '0.26'} />
            <stop offset="100%" stopColor={pal.bg} stopOpacity="1" />
          </radialGradient>
        </defs>

        {group === 'passive' ? (
          /* Octagonal stone seal */
          <polygon
            points="12,3 28,3 37,12 37,28 28,37 12,37 3,28 3,12"
            fill={`url(#${glowId})`}
            stroke={frameBorder}
            strokeWidth={isElite ? '2' : '1.4'}
          />
        ) : group === 'aura' ? (
          /* Double-ring Aura seal */
          <>
            <rect x="2.5" y="2.5" width="35" height="35" rx="7" fill={`url(#${glowId})`} stroke={GOLD} strokeWidth="1.8" />
            <rect x="5.5" y="5.5" width="29" height="29" rx="5" fill="none" stroke={pal.color} strokeOpacity="0.6" strokeWidth="1" strokeDasharray="3 2" />
          </>
        ) : group === 'parasitic' ? (
          /* Chamfered Parasitic seal */
          <>
            <polygon
              points="7,2.5 33,2.5 37.5,7 37.5,33 33,37.5 7,37.5 2.5,33 2.5,7"
              fill={`url(#${glowId})`}
              stroke={pal.border}
              strokeWidth="1.4"
            />
            <circle cx="20" cy="4.2" r="1.4" fill={GOLD} />
          </>
        ) : (
          /* Beveled Combat Aid plaque */
          <>
            <rect x="2.5" y="2.5" width="35" height="35" rx="4" fill={`url(#${glowId})`} stroke={frameBorder} strokeWidth="1.6" />
            <path d="M5 10V5h5M35 10V5h-5M5 30v5h5M35 30v5h-5" stroke={GOLD} strokeOpacity="0.65" strokeWidth="1.1" fill="none" />
          </>
        )}

        {renderPetSkillGlyph(skillId, pal.color)}

        {isElite && (
          <text
            x="32"
            y="34"
            textAnchor="middle"
            fontSize="8.5"
            fontWeight="800"
            fill={GOLD}
            stroke={INK}
            strokeWidth="2"
            paintOrder="stroke"
          >
            E
          </text>
        )}
      </svg>
    </span>
  );
};
