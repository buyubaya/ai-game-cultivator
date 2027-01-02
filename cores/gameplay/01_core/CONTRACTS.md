# 01.1 — Hợp Đồng Kiểu Dữ Liệu Dùng Chung (`CONTRACTS`)

> Tài liệu này là **nguồn định nghĩa kiểu dữ liệu (Type Contracts) duy nhất** cho toàn bộ module gameplay và giao tiếp 1 chiều với UI. Các tài liệu miền khác chỉ tham chiếu lại các kiểu tại đây để tránh trùng lặp hoặc lệch tên trường.

---

## 1. Trạng Thái Lượt Chơi (`RunState` & `RunStatus`)

```ts
export type RunStatus =
  | 'playing'
  | 'victory'        // Hạ Boss cuối ở Map 10 (Lv 100 + Full EXP)
  | 'dead_battle'    // HP về 0 trong chiến đấu (đã hết hiệu ứng hồi sinh)
  | 'dead_old_age'   // age >= maxLifespan
  | 'peaceful';      // [Optional] Kết thúc an phận qua sự kiện đời thường

export type ElementId =
  | 'fire'
  | 'water'
  | 'earth'
  | 'lightning'
  | 'wind'
  | 'body'
  | 'tool'
  | 'seal'
  | 'illusion'
  | 'healing'
  | 'scroll';

export type StarterElementId = 'fire' | 'water' | 'earth' | 'lightning' | 'wind' | 'body';

export type StatAllocKey =
  | 'atk'
  | 'maxHp'
  | 'armor'
  | 'maxChakra'
  | 'speed'
  | 'spirit'
  | 'aptitude'       // Chỉ được cộng lúc createRun (trần hiệu quả 10)
  | 'dodge'
  | 'hit'
  | 'armorBreak'
  | 'block'
  | 'pierce'
  | 'crit'
  | 'antiCrit'
  | 'critDmg'
  | 'lifesteal'
  | 'regen';

export type StatAllocMap = Partial<Record<StatAllocKey, number>>;

export interface FighterStats {
  atkMin: number;
  atkMax: number;
  speedSec: number;
  maxHp: number;
  maxChakra: number;
  armor: number;
  dodgePct: number;
  hitPct: number;
  armorBreak: number;
  blockPct: number;
  piercePct: number;
  critPct: number;
  antiCritPct: number;
  critDmgMult: number;
  lifestealPct: number;
  regenPerAction: number;
}

export interface RunState {
  seed: number;
  rngState: number;
  status: RunStatus;

  // Thời gian & tiến trình
  year: number;
  age: number;
  maxLifespan: number;
  currentGroup: number;        // 1..10
  level: number;               // 0..100
  realmId: number;             // 0..11 (ánh xạ trong 03_combat/CHARACTER_AND_STATS.md)
  exp: number;                 // EXP hiện tại trong level hiện tại
  bankedExp?: number;          // Dùng nếu BOSS_GATE_EXP_OVERFLOW === 'bank'
  bossGateUnlocked: boolean;   // true khi level === currentGroup*10 && exp >= expRequired(level)

  // Kinh tế & chỉ số ẩn Nhân quả
  spiritStones: number;        // >= 0
  karma: number;               // Chỉ số ẨN: 0..100, khởi đầu 50 (<50 ma tính, >50 chính khí)

  // Nhân vật
  startingElement: StarterElementId;
  innateTalentIds: string[];   // Khóa vĩnh viễn sau createRun
  baseStats: FighterStats;
  allocatedPoints: StatAllocMap;
  aptitude: number;            // Điểm Tư chất (effective clamp 0..10)
  currentHp: number;           // 1..computedMaxHp (giữ nguyên sau trận)
  currentChakra: number;

  // Kỹ năng, trang bị, linh thú
  unlockedSkillIds: string[];
  equippedSkillIds: string[];  // Tối đa 6 ô (ưu tiên 0 < 1 < ... < 5)
  skillMasteryRank: number;    // Tăng khi đã mở hết danh sách kỹ năng gốc
  passiveMasteryId: string | null;
  equipment: EquipmentLoadout;
  inventory: InventoryItem[];
  pets: PetInstance[];
  activePetId: string | null;

  // Cờ truyện, sự kiện & nhiệm vụ
  flags: Record<string, boolean>;
  completedEventIds: string[];
  recentEventIdsByGroup: Record<number, string[]>; // Cửa sổ chống lặp (RECENT_EVENT_WINDOW)
  activeStoryChains: Record<string, number>;       // storyChainId -> nextStep
  expiredSecretRealmIds: string[];                 // Đóng vĩnh viễn
  expiredInheritanceIds: string[];                 // Đóng vĩnh viễn
  claimedSecretRealmIds: string[];
  claimedInheritanceIds: string[];
  failedPeriodicCycles: Record<string, number>;    // nodeId/entityId -> cycleIndex đã thua
  activeQuests: QuestInstance[];
  completedQuestIdsThisYear: string[];

  // Tông môn & Khảo hạch nhập môn
  sectId?: string | null;
  sectContribution?: number;
  sectTrialCooldowns?: Record<string, number>;    // sectId -> year/age thất bại gần nhất (chờ sang năm sau)

  // Thế giới hiện tại
  playerPos: { x: number; y: number };             // Tọa độ chuẩn hóa [0, 1]²
  travelProgress?: number;                         // Tích lũy khi MOVE_TIME_COST_MODE === 'distance'
  maps: Record<number, GroupMapState>;
  pendingEncounter: PendingEncounter | null;
  reviveUsedThisRun: boolean;
  enabledExtensions?: Record<string, boolean>;     // Cờ bật/tắt module 06_extensions
  extensionState?: Record<string, unknown>;        // State riêng cho module mở rộng
  statsSummary: RunStatsSummary;                   // Phục vụ thống kê & fine-tune
}
```

---

## 2. Quy Định Chuẩn Cho Chỉ Số Ẩn Nhân Quả (`karma`)

Để tránh lặp lại quy tắc qua nhiều tệp, **`karma`** tuân theo đúng 4 quy định sau trên toàn hệ thống:
1. **Miền giá trị & Tính chất ẩn:** `0 <= karma <= 100`, khởi đầu **`50`** (trung lập). Mọi biến động đều kẹp cứng `[0, 100]`. Đây là **chỉ số ẩn**, UI không hiển thị số hay thanh đo trực tiếp.
2. **Cổng sự kiện:** Lựa chọn/sự kiện có thể đặt ngưỡng `reqKarmaMin` (nhánh chính khí, vd. `> 65`, `> 70`) hoặc `reqKarmaMax` (nhánh ma đạo, vd. `< 30`, `< 15`).
3. **Thưởng sát thương nhánh Ma tính (`karma < 50`):**
   - `demonicGap = karma < 50 ? Math.abs(50 - karma) : 0`
   - `karmaDmgMult = 1 + demonicGap * KARMA_DMG_PER_POINT` (`0.003` `[TUNE]` → tối đa `×1.15` ở `karma = 0`), nhân vào **Bước 5 (Sát thương thô)** trong `COMBAT_ENGINE.md`.
4. **Phạt khuếch đại khi mất `karma` (`delta < 0`) lúc `karma < 50`:**
   - `extraLoss = karma < 50 ? round(Math.abs(50 - karma) * KARMA_PENALTY_SCALE_PER_PT) : 0` (`0.08` `[TUNE]`)
   - `nextKarma = clamp(karma - (baseLoss + extraLoss), 0, 100)`.
   - Người chơi `karma >= 50` không chịu `extraLoss` và không được cộng `karmaDmgMult`.

---

## 3. Hợp Đồng Bản Đồ, Sự Kiện & Thực Thể Con

```ts
export type MapNodeType =
  | 'settlement'
  | 'event'
  | 'secretRealm'
  | 'inheritance'
  | 'npc'
  | 'boss';

export type MapNodeStatus =
  | 'active'
  | 'locked'
  | 'upcoming'
  | 'expired'
  | 'failed'
  | 'defeated'
  | 'completed';

export interface MapNode {
  id: string;
  group: number;
  type: MapNodeType;
  status: MapNodeStatus;
  x: number;
  y: number;
  refId: string;
  locationId?: string;
  startYear?: number;
  endYear?: number;
  recurrence?: 'once' | 'periodic';
  cycleYears?: number;
  openDurationYears?: number;
  disappearOnCombatLoss?: boolean;
  spawnedYear?: number;
  enemyRank?: 'normal' | 'elite';
  enemyLevel?: number;
}

export interface GroupMapState {
  group: number;
  nodes: MapNode[];
  npcCountThisYear: number;
  lastNpcSpawnYear: number;
}

export interface EventRequirements {
  reqFlags?: string[];
  reqCompletedEvents?: string[];
  reqMinLevel?: number;
  reqMinRealm?: number;
  reqMinBody?: number;
  reqMinSpirit?: number;
  reqKarmaMin?: number;
  reqKarmaMax?: number;
  reqElement?: ElementId;
}

export interface ChoiceEffectSpec {
  exp?: number;
  spiritStones?: number;
  hp?: number;
  hpPct?: number;
  hpLossPct?: number;
  chakraPct?: number;
  karma?: number;
  karmaLoss?: number;
  aptitudeDelta?: number;
  ageDelta?: number;
  flags?: Record<string, boolean>;
  itemIds?: string[];
  equipmentIds?: string[];
  skillIds?: string[];
  petIds?: string[];
  startStoryChain?: string;
  fightEnemyId?: string;
  ending?: 'peaceful';
}
```

---

## 4. Hợp Đồng Giao Tiếp 1 Chiều (`Command`, `Snapshot`, `RejectedReason`)

```ts
export type EngineCommand =
  | { type: 'createRun'; payload: CreateRunInput }
  | { type: 'moveToNode'; nodeId: string }
  | { type: 'skipYear' }
  | { type: 'resolveEventChoice'; eventId: string; choiceId: string }
  | { type: 'buyShopItem'; itemId: string }
  | { type: 'sellItem'; itemId: string }
  | { type: 'equipItem'; itemId: string }
  | { type: 'enhanceEquipment'; slot: 'weapon' | 'helm' | 'ring' | 'necklace' }
  | { type: 'useItem'; itemId: string }
  | { type: 'paidHeal'; healPct: 0.25 | 0.5 | 1.0 }
  | { type: 'slowRest' }
  | { type: 'train' }
  | { type: 'setEquippedSkills'; skillIds: string[] }
  | { type: 'allocateStatPoint'; key: Exclude<StatAllocKey, 'aptitude'>; amount: number }
  | { type: 'setActivePet'; petId: string | null }
  | { type: 'enhancePet'; petId: string }
  | { type: 'feedPet'; petId: string; itemId: string }
  | { type: 'acceptQuest'; questId: string }
  | { type: 'claimQuest'; questId: string }
  | { type: 'attemptSectTrialByStats'; sectId: string }
  | { type: 'startSectTrialCombat'; sectId: string }
  | { type: 'fleeCombat' };

export type RejectedReason =
  | 'RUN_NOT_PLAYING'
  | 'ENCOUNTER_PENDING'
  | 'INVALID_NODE_OR_EMPTY_COORD'
  | 'BOSS_GATE_LOCKED'
  | 'REQUIREMENT_NOT_MET'
  | 'NOT_OPEN_YET'
  | 'EXPIRED_PERMANENTLY'
  | 'ALREADY_DEFEATED'
  | 'ALREADY_COMPLETED'
  | 'REQ_FLAG_MISSING'
  | 'REQ_EVENT_PREREQ'
  | 'REQ_LEVEL_TOO_LOW'
  | 'REQ_REALM_TOO_LOW'
  | 'REQ_BODY_TOO_LOW'
  | 'REQ_SPIRIT_TOO_LOW'
  | 'REQ_KARMA_TOO_LOW'
  | 'REQ_KARMA_TOO_HIGH'
  | 'REQ_ELEMENT_MISMATCH'
  | 'TRIAL_COOLDOWN_NEXT_YEAR'
  | 'FLEE_FORBIDDEN'
  | 'INSUFFICIENT_RESOURCES';

export interface EngineStepResult {
  nextState: RunState;
  accepted: boolean;
  rejectedReason?: RejectedReason;
  combatResult?: CombatResult;
  choiceResolution?: ChoiceResolution;
}
```

---

## 5. Kiểu Hỗ Trợ Bổ Sung (`PendingEncounter`, `Loadout`, `Results`)

```ts
export interface CreateRunInput {
  seed?: number;
  startingElement: StarterElementId;
  starterSkillId: string;
  freePoints: StatAllocMap;
  innateTalentIds: string[];
  enabledExtensions?: Record<string, boolean>;
}

export type EquipmentSlot = 'weapon' | 'helm' | 'ring' | 'necklace';
export type ItemQuality = 'pham' | 'linh' | 'huyen' | 'dia' | 'thien' | 'than';

export interface EquipmentInstance {
  id: string;
  templateId: string;
  slot: EquipmentSlot;
  quality: ItemQuality;
  enhanceLevel: number;        // 0..12
  baseStats: Partial<FighterStats>;
  affixes: Array<{ key: string; value: number }>;
}

export type EquipmentLoadout = Partial<Record<EquipmentSlot, EquipmentInstance>>;

export interface InventoryItem {
  id: string;
  kind:
    | 'heal_pill'
    | 'chakra_pill'
    | 'exp_pill'
    | 'lifespan_pill'
    | 'pet_food'
    | 'enhance_stone'
    | 'skill_book'
    | 'equipment';
  refId: string;
  quantity: number;
  equipment?: EquipmentInstance;
}

export interface PetInstance {
  id: string;
  speciesId: string;
  category: 'artificial' | 'plant' | 'beast' | 'channeling' | 'dragon';
  quality: Exclude<ItemQuality, 'than'>;
  enhanceLevel: number;        // 0..18 (1..8: form 1, 9..17: form 2, 18: form 3)
  baseOpenSlots: number;       // 1..3
  skillIds: string[];          // tối đa 6 ô mở theo enhanceLevel
}

export interface QuestInstance {
  id: string;
  questType: 'hunt_npc' | 'collect_material' | 'patrol_escort' | 'realm_errand';
  group: number;
  targetCount: number;
  progress: number;
  yearCost: number;
  completed: boolean;
}

export type PendingEncounter =
  | { kind: 'combat'; nodeId: string; enemyId: string; source: 'npc' | 'boss' | 'secretRealm' | 'inheritance' | 'event' | 'sect_trial'; allowFlee: boolean }
  | { kind: 'event'; nodeId: string; eventId: string; shuffledChoiceIds: string[] }
  | { kind: 'settlement'; nodeId: string; locationId: string };

export interface CombatEvent {
  t: number;
  actor: 'player' | 'enemy';
  kind: string;
  skillId?: string;
  damage?: number;
  dodged?: boolean;
  blocked?: boolean;
  crit?: boolean;
  playerHp: number;
  enemyHp: number;
}

export interface CombatResult {
  outcome: 'win' | 'lose' | 'draw' | 'fled';
  durationSec: number;
  playerHpAfter: number;
  playerChakraAfter: number;
  events: CombatEvent[];
}

export interface ChoiceResolution {
  eventId: string;
  choiceId: string;
  outcomeType: 'neutral' | 'reward' | 'risky' | 'combat';
  succeeded: boolean;
  triggeredCombat: boolean;
  appliedEffects: ChoiceEffectSpec;
}

export interface RunStatsSummary {
  totalKills: number;
  totalYearsSkipped: number;
  totalStonesEarned: number;
  totalStonesSpentOnHeal: number;
  maxGroupReached: number;
  maxLevelReached: number;
}
```
