import type { BuildConfig } from '../types/game';
import enemyChibiRivalCutout from '../assets/images/enemy_chibi_rival_cutout.png';
import enemyDaoSwordsmanChibiCutout from '../assets/images/enemy_dao_swordsman_chibi_cutout.png';
import enemySpearGuardChibiCutout from '../assets/images/enemy_spear_guard_chibi_cutout.png';
import enemyElderMageChibiCutout from '../assets/images/enemy_elder_mage_chibi_cutout.png';
import enemySpiritTigerChibiCutout from '../assets/images/enemy_spirit_tiger_chibi_cutout.png';
import enemyStoneGolemChibiCutout from '../assets/images/enemy_stone_golem_chibi_cutout.png';
import enemyDragonDemonChibiCutout from '../assets/images/enemy_dragon_demon_chibi_cutout.png';

export type EnemySpriteId =
  | 'chibi_rival'
  | 'dao_swordsman'
  | 'spear_guard'
  | 'elder_mage'
  | 'spirit_tiger'
  | 'stone_golem'
  | 'dragon_demon';

export interface EnemySpriteMeta {
  id: EnemySpriteId;
  label: string;
  src: string;
  isLarge: boolean;
  stageClass: string;
  portraitClass: string;
  shadowClass: string;
}

export const ENEMY_SPRITE_LIST: EnemySpriteMeta[] = [
  {
    id: 'chibi_rival',
    label: 'Hắc Tu',
    src: enemyChibiRivalCutout,
    isLarge: false,
    stageClass: 'w-auto h-[80px] object-contain object-bottom select-none',
    portraitClass: 'object-[50%_18%] scale-[1.55]',
    shadowClass: 'w-[34px] h-[4px]',
  },
  {
    id: 'dao_swordsman',
    label: 'Ma tu',
    src: enemyDaoSwordsmanChibiCutout,
    isLarge: false,
    stageClass: 'w-auto h-[80px] object-contain object-bottom select-none',
    portraitClass: 'object-[52%_20%] scale-[1.55]',
    shadowClass: 'w-[36px] h-[4px]',
  },
  {
    id: 'spear_guard',
    label: 'Hộ vệ',
    src: enemySpearGuardChibiCutout,
    isLarge: false,
    stageClass: 'w-auto h-[80px] object-contain object-bottom select-none',
    portraitClass: 'object-[50%_20%] scale-[1.55]',
    shadowClass: 'w-[36px] h-[4px]',
  },
  {
    id: 'elder_mage',
    label: 'Trưởng lão',
    src: enemyElderMageChibiCutout,
    isLarge: false,
    stageClass: 'w-auto h-[82px] object-contain object-bottom select-none',
    portraitClass: 'object-[52%_24%] scale-[1.6]',
    shadowClass: 'w-[36px] h-[4px]',
  },
  {
    id: 'spirit_tiger',
    label: 'Yêu hổ',
    src: enemySpiritTigerChibiCutout,
    isLarge: true,
    stageClass: 'w-auto h-[96px] object-contain object-bottom select-none',
    portraitClass: 'object-[36%_24%] scale-[1.65]',
    shadowClass: 'w-[48px] h-[5px]',
  },
  {
    id: 'stone_golem',
    label: 'Khôi lỗi',
    src: enemyStoneGolemChibiCutout,
    isLarge: true,
    stageClass: 'w-auto h-[96px] object-contain object-bottom select-none',
    portraitClass: 'object-[46%_18%] scale-[1.65]',
    shadowClass: 'w-[51px] h-[5px]',
  },
  {
    id: 'dragon_demon',
    label: 'Yêu vương',
    src: enemyDragonDemonChibiCutout,
    isLarge: true,
    stageClass: 'w-auto h-[108px] object-contain object-bottom select-none beast-demon-sprite',
    portraitClass: 'object-[40%_28%] scale-[1.6] contrast-[1.06]',
    shadowClass: 'w-[51px] h-[5px]',
  },
];

export const ENEMY_SPRITE_MAP: Record<EnemySpriteId, EnemySpriteMeta> = ENEMY_SPRITE_LIST.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<EnemySpriteId, EnemySpriteMeta>
);

function simpleHash(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

/** Deterministically maps any story enemy or workbench boss preset to a fitting xianxia sprite. */
export function resolveEnemySprite(
  build: Pick<BuildConfig, 'id' | 'name' | 'roleLabel' | 'enemyKind'>
): EnemySpriteMeta {
  const hay = `${build.id} ${build.name} ${build.roleLabel || ''}`.toLowerCase();

  if (build.enemyKind === 'beast') {
    if (/(khôi|thạch|đá|đồng|tượng|nham|cơ quan|hắc giáp|chiến hồn|golem)/.test(hay)) {
      return ENEMY_SPRITE_MAP.stone_golem;
    }
    if (/(long|giao|yêu vương|ma vương|tà thần|đế|soái|boss|thủ lĩnh|huyết tôn)/.test(hay)) {
      return ENEMY_SPRITE_MAP.dragon_demon;
    }
    if (/(hổ|sói|lang|báo|hùng|gấu|linh thú|yêu thú|hoang thú|kỳ lân|thú|ưng|sư tử)/.test(hay)) {
      return ENEMY_SPRITE_MAP.spirit_tiger;
    }
    const beastPool: EnemySpriteId[] = ['spirit_tiger', 'stone_golem', 'dragon_demon'];
    return ENEMY_SPRITE_MAP[beastPool[simpleHash(build.id || build.name) % beastPool.length]];
  }

  // Human / humanoid enemies
  if (/(khôi|thạch|tượng|cổ giáp)/.test(hay)) {
    return ENEMY_SPRITE_MAP.stone_golem;
  }
  if (/(tà thần|ma vương|yêu vương|dị ma vương)/.test(hay)) {
    return ENEMY_SPRITE_MAP.dragon_demon;
  }
  if (/(lão|tôn|dược|đan|phù|hồn|ảo|y |đạo|độc|sư|chưởng môn|trưởng lão|mật sứ|cố vấn)/.test(hay)) {
    return ENEMY_SPRITE_MAP.elder_mage;
  }
  if (/(vệ|tướng|binh|hộ pháp|giáo đầu|thủ|trấn|kích|thương|sĩ|lính|đấu|gia đinh|đệ tử|soái)/.test(hay)) {
    return ENEMY_SPRITE_MAP.spear_guard;
  }
  if (/(kiếm|đao|huyết|sát|ma|hải tặc|cướp|tặc|khách|tu)/.test(hay)) {
    return ENEMY_SPRITE_MAP.chibi_rival;
  }

  return ENEMY_SPRITE_MAP.chibi_rival;
}
