import {
  ArtifactDefinition,
  EnemyTemplate,
  OriginDefinition,
  RegionDefinition,
  SectDefinition,
} from '../types/story';
import gameplayData from '../../cores/data/gameplay.json';
import worldData from '../../cores/data/world.json';

/** 11 Realms EXP thresholds & lifespan bonuses — loaded directly from /cores/data/gameplay.json */
export const REALM_EXP_THRESHOLDS: number[] = gameplayData.realmExpThresholds;
export const REALM_LIFESPAN: number[] = gameplayData.realmLifespanBonus;

export const CULTIVATION_REALMS_11 = gameplayData.cultivationRealms11;

/** Maps story skill aliases from STORY.md to existing real combat skills in src/data/skills.ts */
export const STORY_SKILL_ALIASES = worldData.storySkillAliases as Record<
  string,
  { combatId: string; viName: string; desc: string; isPassive?: boolean; tier: 1 | 2 | 3 }
>;

/** 15 Origins — loaded from /cores/data/world.json */
export const ORIGINS: OriginDefinition[] = worldData.origins as OriginDefinition[];

/** 10 Sects (5 low-tier Lv 10 + 5 high-tier Lv 50) — loaded from /cores/data/world.json */
export const SECTS: SectDefinition[] = worldData.sects as SectDefinition[];

/** 39 Artifacts — loaded from /cores/data/world.json */
export const ARTIFACTS: ArtifactDefinition[] = worldData.artifacts as ArtifactDefinition[];

export const ARTIFACT_MAP: Record<string, ArtifactDefinition> = Object.fromEntries(
  ARTIFACTS.map((a) => [a.id, a])
);

export function maxArtifactRarityForRegion(regionIndex: number): 'linh' | 'huyen' | 'than' {
  if (regionIndex >= 5) return 'than';
  if (regionIndex >= 3) return 'huyen';
  return 'linh';
}

const RARITY_RANK: Record<'linh' | 'huyen' | 'than', number> = {
  linh: 0,
  huyen: 1,
  than: 2,
};

export function artifactAllowedAtRegion(artifactId: string, regionIndex: number): boolean {
  const art = ARTIFACT_MAP[artifactId];
  if (!art) return false;
  const maxRarity = maxArtifactRarityForRegion(regionIndex);
  if (RARITY_RANK[art.rarity] > RARITY_RANK[maxRarity]) return false;
  if (typeof art.minRegion === 'number' && regionIndex < art.minRegion) return false;
  return true;
}

export function neutralArtifactsForRegion(regionIndex: number): ArtifactDefinition[] {
  return ARTIFACTS.filter(
    (a) => a.element === 'neutral' && artifactAllowedAtRegion(a.id, regionIndex)
  );
}

/** 9 Regions — loaded from /cores/data/world.json */
export const REGIONS: RegionDefinition[] = worldData.regions as RegionDefinition[];

/** 61 Enemies — loaded from /cores/data/world.json */
export const ENEMIES: Record<string, EnemyTemplate> = worldData.enemies as Record<string, EnemyTemplate>;

export function getShopSkillPool(unlockedSkills: string[]): { id: string; viName: string; price: number; desc: string }[] {
  const candidates = worldData.shopSkillPool as { id: string; viName: string; price: number; desc: string }[];
  return candidates.filter((c) => !unlockedSkills.includes(c.id));
}
