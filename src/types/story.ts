import { FighterStats, SkillCategory } from './game';
import type {
  EquipmentAffix,
  EquipmentLoadout,
  EquipmentQuality,
  EquipmentSlot,
} from './equipment';

export type GameMode = 'start' | 'balance-workbench' | 'attribute-select' | 'story-playing';

export type StartingElement = 'fire' | 'water' | 'earth' | 'lightning' | 'wind' | 'body';

export interface StartingElementMeta {
  id: StartingElement;
  name: string;
  viName: string;
  description: string;
  bonusStats: Partial<FighterStats>;
  startingSkillId: string;
  starterSkillIds: string[];
  category: SkillCategory;
}

export interface StoryChoice {
  text: string;
  hint?: string;
  pros?: string;
  cons?: string;
  reqFlag?: string;
  reqKarmaMin?: number;
  reqKarmaMax?: number;
  reqRealmMin?: number;
  reqSpirit?: number;
  reqBody?: number;
  reqElement?: string;
  outcome?: string;
  exp?: number;
  stones?: number;
  hp?: number;
  hpPct?: number;
  nlPct?: number;
  age?: number;
  karma?: number;
  ending?: string;
  artifact?: string;
  skill?: string;
  fight?: string;
  fightExp?: number;
  fightStones?: number;
  fightArtifact?: string;
  chance?: number;
  fail?: string;
  failHp?: number;
  failStones?: number;
  failExp?: number;
  flags?: string;
  startStory?: string;
  lore?: string;
}

export interface StoryEvent {
  id: string;
  type: 'event' | 'bicanh';
  title: string;
  text: string;
  group?: string;
  chain?: string;
  chainStep?: number;
  ttl?: number;
  cooldown?: number;
  choices: StoryChoice[];
}

export interface StoryArc {
  id: string;
  title: string;
  tagline?: string;
  intro?: string;
  steps: string[];
  rewardText?: string;
  rewardExp?: number;
  rewardStones?: number;
  rewardArtifact?: string;
  rewardSkill?: string;
  lore?: string;
}

export interface LoreEntry {
  id: string;
  title: string;
  category: 'region' | 'story' | 'sect' | 'faction' | 'character' | 'item' | 'legend' | string;
  hint?: string;
  text: string;
}

export interface ArtifactDefinition {
  id: string;
  name: string;
  rarity: 'linh' | 'huyen' | 'than';
  element: SkillCategory | 'neutral';
  minRegion?: number;
  mods: {
    hp?: number;
    atk?: number;
    def?: number;
    nl?: number;
    dmgPct?: number;
    elemDmgPct?: number;
    ignoreDefPct?: number;
    lifestealPct?: number;
    shieldPct?: number;
    expPct?: number;
    stonesPct?: number;
    revive?: boolean;
  };
  description: string;
}

export interface RegionDefinition {
  id: string;
  index: number;
  name: string;
  layers: number;
  expectedRealm: number;
  loreId: string;
  events: string[];
  bicanh: string[];
  enemies: string[];
  elites: string[];
  bossId: string;
  description: string;
}

export interface OriginDefinition {
  id: string;
  name: string;
  isMortal: boolean;
  baseLifespan: number;
  element?: StartingElement;
  startingStones: number;
  bonusHp?: number;
  bonusAtk?: number;
  bonusDef?: number;
  bonusNl?: number;
  description: string;
}

export type SectTier = 'low' | 'high';

export interface SectDefinition {
  id: string;
  name: string;
  tier: SectTier;
  minLevel: number;
  realmReq: number;
  loreId?: string;
  bonusStats: Partial<FighterStats>;
  trialReq: {
    minBody: number;
    minSpirit: number;
  };
  trialExaminer: {
    name: string;
    title: string;
    tier: number;
  };
  description: string;
}

export interface EnemyTemplate {
  id: string;
  name: string;
  roleLabel: string;
  description: string;
  enemyKind: 'human' | 'beast';
  element: SkillCategory;
  hp: number;
  atk: number;
  def: number;
  exp: number;
  stones: number;
  isBoss?: boolean;
  skills: (string | null)[];
  passiveId: string | null;
}

export type MapNodeType = 'battle' | 'event' | 'bicanh' | 'shop' | 'rest' | 'elite' | 'boss';

export interface MapNode {
  id: string;
  type: MapNodeType;
  layer: number;
  index: number;
  label: string;
  refId?: string; // eventId, bicanhId, or enemyId
  untilStep?: number; // for bicanh nodes
  expired?: boolean;
}

export interface BicanhRuntimeState {
  id: string;
  openedAtStep?: number;
  untilStep?: number;
  nextAtStep?: number;
  isOpen: boolean;
}

export type PillEffectType =
  | 'heal_hp_pct'
  | 'restore_nl_pct'
  | 'add_exp'
  | 'boost_atk'
  | 'boost_hp_armor'
  | 'buff_next_battle_dmg_pct';

export interface PillDefinition {
  id: string;
  name: string;
  itemKind?: 'pill' | 'talisman';
  rarity: 'linh' | 'huyen' | 'than';
  effectType: PillEffectType;
  value: number;
  secondaryValue?: number;
  maxUsesPerRun?: number;
  basePrice: number;
  sectContributionPrice?: number;
  description: string;
}

export interface ConsumableStack {
  pillId: string;
  quantity: number;
}

export type SectTaskKind = 'errand' | 'combat';

export type SectTaskDifficulty = 'normal' | 'hard' | 'danger' | 'extreme';

export interface SectTaskItem {
  id: string;
  sectId: string;
  title: string;
  description: string;
  kind: SectTaskKind;
  difficulty: SectTaskDifficulty;
  expReward: number;
  stoneReward: number;
  contributionReward: number;
  gearDropChancePct?: number;
  pillDropChancePct?: number;
  enemyTierOffset?: number;
  checkStat?: 'body' | 'spirit';
  completed?: boolean;
}

export interface SectBossDef {
  id: string;
  sectId: string;
  order: number;
  name: string;
  title: string;
  description: string;
  realmReq: number;
  tierOffset: number;
  unlockSkillId: string;
  unlockSkillName: string;
  rewardExp: number;
  rewardStones: number;
  rewardContribution: number;
}

export interface ShopItem {
  id: string;
  kind: 'equipment' | 'pill' | 'artifact' | 'skill';
  refId: string;
  name: string;
  description: string;
  price: number;
  purchased?: boolean;
  equipmentData?: CollectedEquipmentItem;
  stock?: number;
  soldCount?: number;
}

export interface RunLogEntry {
  id: string;
  step: number;
  age: number;
  title: string;
  text: string;
  kind: 'event' | 'battle' | 'bicanh' | 'story' | 'system' | 'realm' | 'ending';
}

export type RunStatus = 'playing' | 'victory' | 'dead' | 'peaceful';
export type RunEndCause = 'slain' | 'battle' | 'old_age' | 'peaceful' | null;

export interface RoguelikeMetaStats {
  totalRuns: number;
  highestRealm: number;
  victories: number;
  peacefulEndings: number;
  lastSeed?: number;
}

export interface CollectedEquipmentItem {
  uid: string;
  slot: EquipmentSlot;
  itemId: string;
  enhance: number;
  quality: EquipmentQuality;
  affixes: EquipmentAffix[];
}

export interface PlayerCharacter {
  name: string;
  age: number;
  maxLifespan: number;
  realmIndex: number; // 0 to 10 (11 realms matching REALM_EXP_THRESHOLDS)
  spiritLevel: number; // Extra spirit points allocated
  aptitude?: number; // Tư chất (effective capped at 10, +6% positive EXP per point)
  artifactSpiritBonus?: number; // Bonus spirit from artifacts/events
  bodyBonus?: number; // Legacy save compatibility (Body is now derived automatically)
  affinity: StartingElement;
  stats: FighterStats;
  currentHp: number;
  currentChakra: number;
  exp: number; // Tu vi tích lũy
  freeStatPoints: number;
  allocatedStats?: { atk: number; hp: number; armor: number; spirit: number };
  yangYuanStones: number;
  karma: number; // Nhân quả (-10 đến +10)
  equippedSkills: (string | null)[]; // 6 slots
  passiveId: string | null;
  unlockedSkills: string[];
  unlockedPassives: string[];
  artifacts: string[]; // Các bảo vật/ấn ký đã nhận
  equipmentBag?: CollectedEquipmentItem[]; // Trang bị thu thập được trong Túi trữ vật
  consumableBag?: ConsumableStack[]; // Đan dược cất trong Túi trữ vật
  pillUsageCounts?: Record<string, number>; // Đếm số lần dùng đan tăng chỉ số vĩnh viễn
  equippedGear?: EquipmentLoadout; // Trang bị đang mặc từ Túi trữ vật
  equippedBagUids?: Partial<Record<EquipmentSlot, string>>;
  flags: Record<string, boolean>; // Flags đã mở
  activeStories: { storyId: string; stepIndex: number }[];
  completedStories: string[];
  visitedEventIds: string[];
  sect: string | null;
  sectContribution?: number;
  sectDefeatedBosses?: string[];
  sectTrialCooldowns?: Record<string, number>; // sectId -> player.age of failed trial (retry next year)
  nextBattleDmgBuffPct?: number;
  title: string;
  origin?: string; // Legacy save compatibility (Origins removed in V2)
  originId?: string;
  innateTalentId?: string; // Thiên phú nội tại chọn 1 lần đầu game (khóa vĩnh viễn)
}

export interface MapEventEquipmentSpec {
  itemId: string;
  name: string;
  slot: string;
  quality: string;
  level: number;
}

export interface MapCompletedEventEntry {
  choiceId: string;
  choiceText: string;
  contactEffect: 'meet' | 'befriend' | 'rival' | 'avoid' | 'none';
  outcome: string;
  failed: boolean;
  isNeutral?: boolean;
  combatRequired?: boolean;
  expGained: number;
  stonesGained: number;
  equipmentsGained: MapEventEquipmentSpec[];
  statsGained: Record<string, number>;
  hpLossPct: number;
  hpLostActual?: number;
  karmaShift: 'up' | 'down' | 'none';
  karmaDeltaApplied?: number;
  breakthroughs?: string[];
}

export interface MapNpcSpawnRecord {
  id: string;
  group: number;
  year: number;
  name: string;
  rank: 'normal' | 'elite';
  level: number;
  x: number;
  y: number;
  expReward: number;
  stoneReward: number;
  defeated: boolean;
}

export interface MapFailedTimedRecord {
  permanent: boolean;
  failedCycle: number;
}

export interface MapEventOutcomeInput {
  eventId: string;
  eventTitle?: string;
  failed?: boolean;
  exp?: number;
  spiritStones?: number;
  stats?: Record<string, number>;
  equipments?: MapEventEquipmentSpec[];
  hpLossPct?: number;
  hpFloor?: number;
  karmaDelta?: number; // delta on 0..100 hiddenKarma scale
  nextHiddenKarma?: number;
  completedRecord?: MapCompletedEventEntry;
}

export interface MapEventAppliedSummary {
  expActual: number;
  stonesActual: number;
  hpLostActual: number;
  karmaDeltaApplied: number;
  statsApplied: Record<string, number>;
  equipmentsAdded: string[];
  breakthroughs: string[];
}

export interface RoguelikeRunState {
  version: number;
  seed: number;
  rngState: number;
  status: RunStatus;
  cause: RunEndCause;
  endingSummary?: string;
  pendingEnding: 'peaceful' | null;
  pendingStoryId: string | null;
  pendingStoryStepIndex: number;
  regionIndex: number;
  layer: number; // current layer within region
  step: number; // global step counter for bicanh ttl/cooldown
  kills: number;
  reviveUsed: boolean;
  recentEvents: string[]; // rolling anti-repeat window (max 4 ids in current region)
  unlockedLore: string[];
  bicanhStates: Record<string, BicanhRuntimeState>;
  currentMap: MapNode[];
  activeEvent: StoryEvent | null;
  activeEventNodeId: string | null;
  activeEventResult: {
    title: string;
    text: string;
    succeeded: boolean;
    deltas: string[];
    fromBicanh?: boolean;
  } | null;
  activeShop: ShopItem[] | null;
  marketItems?: ShopItem[];
  marketGeneratedAge?: number;
  marketDiscountPct?: number;
  sectTasks?: SectTaskItem[];
  sectTasksAge?: number;
  sectTasksSectId?: string | null;
  activeSectBattle?: {
    kind: 'task' | 'boss' | 'trial';
    refId: string;
    sectId: string;
    enemyName: string;
    enemyRoleLabel: string;
    tier: number;
    isBoss: boolean;
    rewardExp: number;
    rewardStones: number;
    rewardContribution: number;
    difficulty?: SectTaskDifficulty;
    gearDropChancePct?: number;
    pillDropChancePct?: number;
    unlockSkillId?: string;
  } | null;
  activeRest: boolean;
  activeBattle: {
    enemyId: string;
    enemyName: string;
    fromEvent: boolean;
    isBoss: boolean;
    rewardExp?: number;
    rewardStones?: number;
    rewardArtifact?: string;
    nodeId?: string;
  } | null;
  // Persisted region map state (CanvasRegionMap)
  mapYear?: number;
  mapHiddenKarma?: number;
  mapCompletedEvents?: Record<string, MapCompletedEventEntry>;
  mapNpcsByGroup?: Record<string, MapNpcSpawnRecord[]>;
  mapFailedTimedByKey?: Record<string, MapFailedTimedRecord>;
  player: PlayerCharacter;
  logs: RunLogEntry[];
}
