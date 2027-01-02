import {
  CORE_ENEMIES,
  CORE_ENEMY_PASSIVES,
  CORE_ENEMY_SKILLS,
  type CoreEnemyDef,
  type CoreEnemyPassiveDef,
  type CoreEnemyRank,
  type CoreEnemySkillDef,
} from './generated/enemies.generated';
import type { BuildConfig, FighterStats, SkillCategory } from '../types/game';

export { CORE_ENEMIES, CORE_ENEMY_PASSIVES, CORE_ENEMY_SKILLS };
export type { CoreEnemyDef, CoreEnemyPassiveDef, CoreEnemyRank, CoreEnemySkillDef };

export const CORE_ENEMY_MAP: Record<string, CoreEnemyDef> = Object.fromEntries(
  CORE_ENEMIES.map((e) => [e.id, e])
);

export const ENEMY_RANK_META: Record<CoreEnemyRank, { label: string; textClass: string }> = {
  normal: { label: 'Thường', textClass: 'text-[#5B5244]' },
  elite: { label: 'Tinh anh', textClass: 'text-gold' },
  boss: { label: 'Thủ lĩnh', textClass: 'text-[#A83232]' },
};

export const ENEMY_ELEMENT_META: Record<string, { label: string; category: Exclude<SkillCategory, 'scroll'> }> = {
  fire: { label: 'Hỏa', category: 'fire' },
  water: { label: 'Thủy', category: 'water' },
  earth: { label: 'Thổ', category: 'earth' },
  lightning: { label: 'Lôi', category: 'lightning' },
  wind: { label: 'Phong', category: 'wind' },
  body: { label: 'Thể', category: 'body' },
  tool: { label: 'Khí cụ', category: 'tool' },
  seal: { label: 'Ấn', category: 'seal' },
  illusion: { label: 'Ảo ảnh', category: 'illusion' },
  healing: { label: 'Y thuật', category: 'healing' },
};

export const ENEMY_EFFECT_LABELS: Record<string, string> = {
  burn: 'Thiêu đốt',
  poison: 'Trúng độc',
  armorBreak: 'Phá giáp',
  stun: 'Choáng',
  slow: 'Làm chậm',
  lifesteal: 'Hút máu',
  heal: 'Hồi máu',
  shield: 'Khiên hộ thể',
  dodgeDown: 'Giảm né',
  seal: 'Phong ấn',
};

export const ENEMY_PASSIVE_LABELS: Record<string, string> = {
  dodgeUp: 'Né',
  critUp: 'Bạo kích',
  atkUp: 'Công',
  hpUp: 'Sinh lực',
  armorUp: 'Giáp',
  lifesteal: 'Hút máu',
  damageReduction: 'Giảm ST',
  manaRegen: 'Hồi NL',
  regen: 'Hồi HP',
};

const BEAST_NAME_RE = /(lang|hổ|long|xà|bằng|thú|yêu|quái|khuyển|hầu|báo|sói|trùng|mãng)/i;

export function inferEnemyKind(name: string): 'beast' | 'human' {
  return BEAST_NAME_RE.test(name) ? 'beast' : 'human';
}

export function getCoreEnemyById(id?: string | null): CoreEnemyDef | undefined {
  if (!id) return undefined;
  return CORE_ENEMY_MAP[id];
}

export function getCoreEnemySkills(enemy: CoreEnemyDef): CoreEnemySkillDef[] {
  return enemy.skills
    .map((sid) => CORE_ENEMY_SKILLS[sid])
    .filter((s): s is CoreEnemySkillDef => Boolean(s));
}

export function getCoreEnemyPassives(enemy: CoreEnemyDef): CoreEnemyPassiveDef[] {
  return enemy.passives
    .map((pid) => CORE_ENEMY_PASSIVES[pid])
    .filter((p): p is CoreEnemyPassiveDef => Boolean(p));
}

export function formatCoreEnemyEffect(skill: CoreEnemySkillDef): string {
  if (!skill.effectType || skill.effectValue <= 0) return 'Sát thương thuần';
  const label = ENEMY_EFFECT_LABELS[skill.effectType] || skill.effectType;
  switch (skill.effectType) {
    case 'burn':
    case 'poison':
      return `${label} ${skill.effectValue}% HP max/lượt (${skill.effectDuration} lượt)`;
    case 'armorBreak':
      return `${label} -${skill.effectValue} giáp (${skill.effectDuration} lượt)`;
    case 'dodgeDown':
      return `${label} -${skill.effectValue}% (${skill.effectDuration} lượt)`;
    case 'slow':
      return `${label} +${skill.effectValue}% nhịp đòn (${skill.effectDuration} lượt)`;
    case 'stun':
    case 'seal':
      return `${label} ${skill.effectDuration || skill.effectValue} lượt`;
    case 'lifesteal':
      return `${label} ${skill.effectValue}% sát thương`;
    case 'heal':
      return `${label} ${skill.effectValue}% HP max`;
    case 'shield':
      return `${label} ${skill.effectValue}% HP max (${skill.effectDuration} lượt)`;
    default:
      return `${label} ${skill.effectValue}`;
  }
}

export function coreEnemyToBuildConfig(
  enemy: CoreEnemyDef,
  override?: { id?: string; name?: string; roleLabel?: string; description?: string; enemyKind?: 'beast' | 'human' }
): BuildConfig {
  const rankMeta = ENEMY_RANK_META[enemy.rank];
  const elemMeta = ENEMY_ELEMENT_META[enemy.element] || { label: enemy.element, category: 'body' as const };
  const passives = getCoreEnemyPassives(enemy);
  const passiveSummary = passives.length > 0 ? passives.map((p) => p.name).join(' · ') : 'Không passive';

  const stats: FighterStats = {
    atkMin: enemy.atkMin,
    atkMax: enemy.atkMax,
    speedSec: enemy.speed,
    dodgePct: enemy.dodgePct,
    maxHp: enemy.hp,
    maxChakra: enemy.mana,
    armor: enemy.armor,
    critPct: enemy.critPct,
    hitPct: enemy.hitPct,
    armorBreak: Math.round(6 + enemy.tier * 2),
    blockPct: 4,
    piercePct: 2,
    antiCritPct: 0,
    critDmgMult: 1.75,
    lifestealPct: 0,
    regenPerAction: 0,
  };

  const slots: (string | null)[] = [
    enemy.skills[0] ?? null,
    enemy.skills[1] ?? null,
    enemy.skills[2] ?? null,
    enemy.skills[3] ?? null,
    enemy.skills[4] ?? null,
    enemy.skills[5] ?? null,
  ];

  return {
    id: override?.id || enemy.id,
    name: override?.name || enemy.name,
    roleLabel: override?.roleLabel || `T${enemy.tier} · ${rankMeta.label} · Hệ ${elemMeta.label}`,
    archetype: enemy.realm,
    description: override?.description || `${enemy.realm} (${rankMeta.label} · Hệ ${elemMeta.label}). Nội tại: ${passiveSummary}.`,
    enemyKind: override?.enemyKind || inferEnemyKind(override?.name || enemy.name),
    stats,
    slots,
    passiveId: null,
    coreEnemyId: enemy.id,
    resistPct: enemy.resist,
    enemyRank: enemy.rank,
    enemyElement: enemy.element,
    enemyPassiveIds: [...enemy.passives],
    enemyTier: enemy.tier,
  };
}

export const CORE_ENEMY_BUILD_PRESETS: BuildConfig[] = CORE_ENEMIES.map((e) => coreEnemyToBuildConfig(e));

export const CORE_ENEMY_GROUPS: { tier: number; realm: string; enemies: BuildConfig[] }[] = (() => {
  const map = new Map<number, { tier: number; realm: string; enemies: BuildConfig[] }>();
  for (const e of CORE_ENEMIES) {
    if (!map.has(e.tier)) {
      map.set(e.tier, { tier: e.tier, realm: e.realm, enemies: [] });
    }
    map.get(e.tier)!.enemies.push(coreEnemyToBuildConfig(e));
  }
  return [...map.values()].sort((a, b) => a.tier - b.tier);
})();

/**
 * Picks a tier- and rank-matched core enemy from cores/ENEMIES.md for Story Mode battles.
 */
export function pickCoreEnemyForStory(
  fightId: string,
  playerRealmIndex: number,
  isBoss: boolean,
  isEliteHint: boolean = false
): CoreEnemyDef | undefined {
  const direct = CORE_ENEMY_MAP[fightId];
  if (direct) return direct;
  const clampedTier = Math.max(0, Math.min(10, Math.floor(playerRealmIndex)));
  const rank: CoreEnemyRank = isBoss ? 'boss' : isEliteHint ? 'elite' : 'normal';
  return (
    CORE_ENEMIES.find((e) => e.tier === clampedTier && e.rank === rank) ||
    CORE_ENEMIES.find((e) => e.tier === clampedTier) ||
    CORE_ENEMIES[0]
  );
}
