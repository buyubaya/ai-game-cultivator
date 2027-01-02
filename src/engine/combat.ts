import {
  PASSIVE_MAP,
  resolveSkillParams,
  SKILL_MAP,
} from '../data/skills';
import {
  CORE_ENEMY_MAP,
  CORE_ENEMY_PASSIVES,
  CORE_ENEMY_SKILLS,
  ENEMY_EFFECT_LABELS,
  ENEMY_ELEMENT_META,
  type CoreEnemySkillDef,
} from '../data/enemies';
import {
  BattleResult,
  BuildConfig,
  CombatCallout,
  CombatLogEntry,
  CombatSide,
  FighterSnapshot,
  FormulaRules,
  SkillDefinition,
  SkillOverrides,
  TunableSkillParams,
} from '../types/game';
import type { PetCombatSummary, ResolvedPetLoadout, ResolvedPetSkillEntry } from '../types/pet';
import { applyPetStatsToOwner } from './petResolver';

const CORE_MANA_REGEN_TURN_PCT = 8;
const CORE_MANA_REGEN_NORMAL_ATK_PCT = 4;

interface TimedCoreDebuff {
  value: number;
  turns: number;
}

interface ActiveFighterState {
  side: CombatSide;
  name: string;
  config: BuildConfig;
  hp: number;
  maxHp: number;
  chakra: number;
  maxChakra: number;
  nextActionTime: number;
  actionsTaken: number;
  // Status durations (in seconds remaining or end time)
  burnUntil: number;
  poisonUntil: number;
  drunk: boolean;
  amaterasuTurns: number;
  amaterasuStacks: number;
  amaterasuBurnDmg: number;
  deathMirageActive: boolean;
  deathMirageHpPct: number;
  deathMirageChakraPct: number;
  prayerUntil: number;
  bloodboilUntil: number;
  sunsetActive: boolean;
  mistHideActive: boolean;
  crystalFrozenUntil: number;
  mudRiverUntil: number;
  clayUntil: number;
  clayStartedAt: number;
  clayAccumulatedDmg: number;
  clayDetonatePct: number;
  clayCasterSide: CombatSide;
  stunUntil: number;
  stunBlocksRebirth: boolean;
  fiveElementSealUntil: number;
  deadDemonSealUntil: number;
  deadDemonSealPct: number;
  sexyUntil: number;
  lotusWeakUntil: number;
  lotusBlockPenalty: number;
  earthPrisonStacks: number;
  earthPrisonArmorLoss: number;
  trigramChakraMult: number;
  staticFieldPoints: number;
  staticFieldMitigationPct: number;
  darkCloudOwned: boolean;
  darkCloudHpPct: number;
  darkCloudMaxCharges: number;
  darkCloudCharges: number;
  gatesOpen: number;
  lastGateTime: number;
  liquorCritBonus: number;
  liquorHitPenaltyOnEnemy: number;
  snaredDodgePenalty: number;
  cursedSealActive: boolean;
  cursedSealCap: number;
  preHealTicks: number;
  preHealPct: number;
  izanagiActive: boolean;
  izanagiReductionPct: number;
  reviveChecks: number;
  revivesUsed: number;
  skillUses: Record<string, number>;
  skillLastUsedAt: Record<string, number>;
  // Core ENEMIES.md system state (isolated; inactive for legacy builds)
  isCoreEnemy: boolean;
  coreEnemySkillIds: string[];
  coreEnemyPassiveIds: string[];
  coreResistPct: number;
  coreLifestealPct: number;
  coreDamageReductionPct: number;
  coreManaRegenPct: number;
  coreRegenPct: number;
  coreShield: number;
  coreShieldTurns: number;
  coreBurn: TimedCoreDebuff | null;
  corePoison: TimedCoreDebuff | null;
  coreArmorBreak: TimedCoreDebuff | null;
  coreSlow: TimedCoreDebuff | null;
  coreDodgeDown: TimedCoreDebuff | null;
  coreStunTurns: number;
  coreSealTurns: number;
  // Tracking metrics
  damageDealt: number;
  hitsAttempted: number;
  zeroDmgHits: number;
  dodges: number;
  blocks: number;
  crits: number;
  skillStats: Record<string, { procs: number; damage: number; heal: number; attempts: number }>;
}

export interface LiveCombatFrame {
  timeSec: number;
  player: FighterSnapshot;
  enemy: FighterSnapshot;
  newLogs: CombatLogEntry[];
  debugLogs?: string[];
  callouts: CombatCallout[];
  attackerSide: CombatSide | null;
  defenderHitSide: CombatSide | null;
  petActed?: boolean;
  petBlocked?: boolean;
  finished: boolean;
  result?: BattleResult;
}

export interface LiveCombatSession {
  step: () => LiveCombatFrame;
  isFinished: () => boolean;
  getResult: () => BattleResult | undefined;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function rollBaseAtk(min: number, max: number): number {
  const lo = Math.min(min, max);
  const hi = Math.max(min, max);
  return lo + Math.random() * (hi - lo);
}

function getEffectiveStatPct(rawValue: number, rules: FormulaRules): number {
  return rules.usePointMode ? rawValue / Math.max(1, rules.pointsPerPercent) : rawValue;
}

function initFighter(side: CombatSide, config: BuildConfig): ActiveFighterState {
  const coreDef = config.coreEnemyId ? CORE_ENEMY_MAP[config.coreEnemyId] : undefined;
  const effStats = { ...config.stats };
  const passiveIds = coreDef ? coreDef.passives : config.enemyPassiveIds || [];
  const coreSkillIds = coreDef ? coreDef.skills.filter((sid) => Boolean(CORE_ENEMY_SKILLS[sid])) : [];
  let coreLifestealPct = 0;
  let coreDamageReductionPct = 0;
  let coreManaRegenPct = 0;
  let coreRegenPct = 0;

  if (coreDef || passiveIds.length > 0) {
    for (const pid of passiveIds) {
      const p = CORE_ENEMY_PASSIVES[pid];
      if (!p || !p.effectType) continue;
      switch (p.effectType) {
        case 'atkUp':
          effStats.atkMin = Math.round(effStats.atkMin * (1 + p.effectValue / 100));
          effStats.atkMax = Math.round(effStats.atkMax * (1 + p.effectValue / 100));
          break;
        case 'hpUp':
          effStats.maxHp = Math.round(effStats.maxHp * (1 + p.effectValue / 100));
          break;
        case 'armorUp':
          effStats.armor = Math.max(0, effStats.armor + Math.round(p.effectValue));
          break;
        case 'dodgeUp':
          effStats.dodgePct += p.effectValue;
          break;
        case 'critUp':
          effStats.critPct += p.effectValue;
          break;
        case 'lifesteal':
          coreLifestealPct += p.effectValue;
          break;
        case 'damageReduction':
          coreDamageReductionPct += p.effectValue;
          break;
        case 'manaRegen':
          coreManaRegenPct += p.effectValue;
          break;
        case 'regen':
          coreRegenPct += p.effectValue;
          break;
        default:
          break;
      }
    }
  }

  const effConfig: BuildConfig = coreDef || passiveIds.length > 0 ? { ...config, stats: effStats } : config;
  const skillStats: ActiveFighterState['skillStats'] = {};
  for (const sid of effConfig.slots) {
    if (sid) skillStats[sid] = { procs: 0, damage: 0, heal: 0, attempts: 0 };
  }
  for (const sid of coreSkillIds) {
    if (!skillStats[sid]) skillStats[sid] = { procs: 0, damage: 0, heal: 0, attempts: 0 };
  }
  return {
    side,
    name: effConfig.name,
    config: effConfig,
    hp:
      typeof effConfig.initialHp === 'number'
        ? Math.max(1, Math.min(effStats.maxHp, Math.round(effConfig.initialHp)))
        : effStats.maxHp,
    maxHp: effStats.maxHp,
    chakra: effStats.maxChakra,
    maxChakra: effStats.maxChakra,
    nextActionTime: effStats.speedSec,
    actionsTaken: 0,
    burnUntil: 0,
    poisonUntil: 0,
    drunk: false,
    amaterasuTurns: 0,
    amaterasuStacks: 0,
    amaterasuBurnDmg: 0,
    deathMirageActive: false,
    deathMirageHpPct: 0,
    deathMirageChakraPct: 0,
    prayerUntil: 0,
    bloodboilUntil: 0,
    sunsetActive: false,
    mistHideActive: false,
    crystalFrozenUntil: 0,
    mudRiverUntil: 0,
    clayUntil: 0,
    clayStartedAt: 0,
    clayAccumulatedDmg: 0,
    clayDetonatePct: 0,
    clayCasterSide: side,
    stunUntil: 0,
    stunBlocksRebirth: false,
    fiveElementSealUntil: 0,
    deadDemonSealUntil: 0,
    deadDemonSealPct: 0,
    sexyUntil: 0,
    lotusWeakUntil: 0,
    lotusBlockPenalty: 0,
    earthPrisonStacks: 0,
    earthPrisonArmorLoss: 0,
    trigramChakraMult: 1,
    staticFieldPoints: 0,
    staticFieldMitigationPct: 0,
    darkCloudOwned: false,
    darkCloudHpPct: 0,
    darkCloudMaxCharges: 5,
    darkCloudCharges: 0,
    gatesOpen: 0,
    lastGateTime: -10,
    liquorCritBonus: 0,
    liquorHitPenaltyOnEnemy: 0,
    snaredDodgePenalty: 0,
    cursedSealActive: false,
    cursedSealCap: 0,
    preHealTicks: 0,
    preHealPct: 0,
    izanagiActive: false,
    izanagiReductionPct: 0,
    reviveChecks: 0,
    revivesUsed: 0,
    skillUses: {},
    skillLastUsedAt: {},
    isCoreEnemy: Boolean(coreDef),
    coreEnemySkillIds: coreSkillIds,
    coreEnemyPassiveIds: passiveIds,
    coreResistPct: coreDef ? coreDef.resist : effConfig.resistPct || 0,
    coreLifestealPct,
    coreDamageReductionPct,
    coreManaRegenPct,
    coreRegenPct,
    coreShield: 0,
    coreShieldTurns: 0,
    coreBurn: null,
    corePoison: null,
    coreArmorBreak: null,
    coreSlow: null,
    coreDodgeDown: null,
    coreStunTurns: 0,
    coreSealTurns: 0,
    damageDealt: 0,
    hitsAttempted: 0,
    zeroDmgHits: 0,
    dodges: 0,
    blocks: 0,
    crits: 0,
    skillStats,
  };
}

function getStatusLabels(f: ActiveFighterState, now: number): string[] {
  const list: string[] = [];
  if (f.burnUntil > now || (f.coreBurn && f.coreBurn.turns > 0)) list.push('Bỏng');
  if (f.poisonUntil > now || (f.corePoison && f.corePoison.turns > 0)) list.push('Độc');
  if (f.drunk) list.push('Say');
  if (f.amaterasuTurns > 0) list.push(`Thiên Chiếu ×${f.amaterasuStacks}`);
  if (f.deathMirageActive) list.push('Ảo Ảnh');
  if (f.prayerUntil > now) list.push('Bất Tử');
  if (f.stunUntil > now || f.coreStunTurns > 0) list.push('Choáng');
  if (f.sexyUntil > now) list.push('Mị Hoặc');
  if (f.crystalFrozenUntil > now) list.push('Đóng Băng');
  if (f.mudRiverUntil > now) list.push('Trì Hoãn');
  if (f.coreSlow && f.coreSlow.turns > 0) list.push(`Chậm +${f.coreSlow.value}%`);
  if (f.coreArmorBreak && f.coreArmorBreak.turns > 0) list.push(`Phá Giáp -${f.coreArmorBreak.value}`);
  if (f.coreDodgeDown && f.coreDodgeDown.turns > 0) list.push(`Giảm Né -${f.coreDodgeDown.value}%`);
  if (f.coreSealTurns > 0) list.push('Phong Ấn');
  if (f.clayUntil > now) list.push('Đất Sét');
  if (f.fiveElementSealUntil > now) list.push('Phong Ngũ Hành');
  if (f.deadDemonSealUntil > now) list.push('Thi Quỷ');
  if (f.bloodboilUntil > now) list.push('Phần Huyết');
  if (f.sunsetActive) list.push('Tịch Dương');
  if (f.mistHideActive) list.push('Vụ Ẩn');
  if (f.staticFieldPoints > 0) list.push(`Khiên ×${f.staticFieldPoints}`);
  if (f.coreShield > 0) list.push(`Khiên ${f.coreShield}`);
  if (f.darkCloudOwned && (f.darkCloudMaxCharges <= 0 || f.darkCloudCharges > 0)) {
    list.push(f.darkCloudMaxCharges > 0 ? `Hắc Vân ×${f.darkCloudCharges}` : 'Hắc Vân');
  }
  if (f.gatesOpen > 0) list.push(`Bát Môn ${f.gatesOpen}`);
  if (f.izanagiActive) list.push('Izanagi');
  if (f.lotusWeakUntil > now) list.push('Suy Yếu');
  return list;
}

function getPassiveMult(f: ActiveFighterState, skill: SkillDefinition, rules: FormulaRules): number {
  const skillDmgAdj = f.config.skillDmgMultPct
    ? Math.max(0.1, 1 + f.config.skillDmgMultPct / 100)
    : 1;
  if (!rules.applyPassiveMasteryBonus || !f.config.passiveId) return skillDmgAdj;
  const passive = PASSIVE_MAP[f.config.passiveId];
  if (!passive) return skillDmgAdj;
  if (passive.category === skill.category) {
    return (1 + passive.bonusPct / 100) * skillDmgAdj;
  }
  return skillDmgAdj;
}

function canUseSkill(
  f: ActiveFighterState,
  skill: SkillDefinition,
  params: TunableSkillParams,
  now: number,
  rules: FormulaRules,
  isBlockedByElementSeal: boolean
): boolean {
  if (skill.lockedByDefault && !rules.allowLockedSkills) return false;
  if (isBlockedByElementSeal && skill.isFiveElement) return false;
  const uses = f.skillUses[skill.id] || 0;
  if (params.maxUses > 0 && uses >= params.maxUses) return false;
  const lastAt = f.skillLastUsedAt[skill.id];
  if (params.cooldownSec > 0 && lastAt !== undefined && now - lastAt < params.cooldownSec) return false;
  if (params.chakraCostPct > 0) {
    const cost = Math.round((f.maxChakra * params.chakraCostPct) / 100 * f.trigramChakraMult);
    if (f.chakra < cost) return false;
  }
  return true;
}

function spendChakra(
  f: ActiveFighterState,
  skill: SkillDefinition,
  params: TunableSkillParams,
  logFn: (msg: string, tags?: string[]) => void,
  now: number,
  divineMarkPct: number = 0
): boolean {
  if (params.chakraCostPct <= 0) return true;
  const markMult = skill.category === 'seal' && divineMarkPct > 0 ? 1 + (divineMarkPct * 5) / 100 : 1;
  const cost = Math.round(((f.maxChakra * params.chakraCostPct) / 100) * f.trigramChakraMult * markMult);
  if (f.chakra < cost) return false;
  f.chakra = Math.max(0, f.chakra - cost);
  if (skill.category === 'seal' && divineMarkPct > 0) {
    const selfDmg = Math.max(1, Math.round((f.maxHp * divineMarkPct) / 100));
    f.hp = Math.max(1, f.hp - selfDmg);
  }
  if (skill.isChakraSkill && f.bloodboilUntil > now) {
    const recoil = Math.round(f.maxHp * 0.015);
    f.hp = Math.max(1, f.hp - recoil);
    logFn(`${f.name} chịu ${recoil} sát thương phản lực từ Phần Huyết Quyết`, ['PHẢN LỰC']);
  }
  return true;
}

function getCurrentInterval(f: ActiveFighterState, now: number): number {
  let interval = f.config.stats.speedSec;
  if (f.gatesOpen > 0) {
    const gateSkill = f.config.slots.includes('eight_inner_gates') ? SKILL_MAP.eight_inner_gates : null;
    const perGate = gateSkill ? 0.08 : 0.08;
    interval = interval / (1 + f.gatesOpen * perGate);
  }
  if (f.mudRiverUntil > now) {
    interval = interval * 1.45;
  }
  if (f.lotusWeakUntil > now) {
    interval = interval * 1.25;
  }
  if (f.coreSlow && f.coreSlow.turns > 0) {
    interval = interval * (1 + f.coreSlow.value / 100);
  }
  return Math.max(1.15, interval);
}

function addTimedDebuff(cur: TimedCoreDebuff | null, value: number, turns: number): TimedCoreDebuff {
  return {
    value: Math.max(value, cur ? cur.value : 0),
    turns: Math.max(turns, cur ? cur.turns : 0),
  };
}

function applyShieldedDamage(target: ActiveFighterState, amount: number): { absorbed: number; hpDmg: number; total: number } {
  let left = Math.max(0, Math.round(amount));
  let absorbed = 0;
  if (target.coreShield > 0) {
    absorbed = Math.min(target.coreShield, left);
    target.coreShield -= absorbed;
    left -= absorbed;
    if (target.coreShield <= 0) {
      target.coreShield = 0;
      target.coreShieldTurns = 0;
    }
  }
  const hpDmg = Math.min(target.hp, left);
  target.hp = Math.max(0, target.hp - left);
  return { absorbed, hpDmg, total: absorbed + hpDmg };
}

function endCoreTurn(f: ActiveFighterState) {
  if (f.coreArmorBreak && f.coreArmorBreak.turns > 0) {
    f.coreArmorBreak.turns -= 1;
    if (f.coreArmorBreak.turns <= 0) f.coreArmorBreak = null;
  }
  if (f.coreSlow && f.coreSlow.turns > 0) {
    f.coreSlow.turns -= 1;
    if (f.coreSlow.turns <= 0) f.coreSlow = null;
  }
  if (f.coreDodgeDown && f.coreDodgeDown.turns > 0) {
    f.coreDodgeDown.turns -= 1;
    if (f.coreDodgeDown.turns <= 0) f.coreDodgeDown = null;
  }
  if (f.coreSealTurns > 0) {
    f.coreSealTurns -= 1;
  }
}

function makeCoreSkillShim(def: CoreEnemySkillDef): SkillDefinition {
  const elem = ENEMY_ELEMENT_META[def.element]?.category || 'body';
  return {
    id: def.id,
    index: 0,
    name: def.name,
    viName: def.name,
    category: elem,
    iconUrl: '',
    trigger: def.trigger === 'reactive' ? 'under_attack' : 'by_yourself',
    triggerLabel: def.trigger === 'reactive' ? 'Phản đòn' : 'Chủ động',
    limitation: '',
    effectSummary: def.description,
    rawEffectNote: def.description,
    isRanged: elem === 'tool' || elem === 'fire' || elem === 'lightning' || elem === 'water',
    raw: {
      procChance: def.procChance,
      dmgPct: def.dmgPct,
      hpPctDmg: 0,
      chakraPctDmg: 0,
      healPct: def.effectType === 'heal' ? def.effectValue : 0,
      chakraCostPct: 0,
      durationSec: def.effectDuration,
      maxUses: 0,
      cooldownSec: def.cooldown,
      effectValue: def.effectValue,
      maxStacks: 0,
    },
    balanced: {
      procChance: def.procChance,
      dmgPct: def.dmgPct,
      hpPctDmg: 0,
      chakraPctDmg: 0,
      healPct: def.effectType === 'heal' ? def.effectValue : 0,
      chakraCostPct: 0,
      durationSec: def.effectDuration,
      maxUses: 0,
      cooldownSec: def.cooldown,
      effectValue: def.effectValue,
      maxStacks: 0,
    },
  };
}

export function createLiveCombatSession(
  playerBuild: BuildConfig,
  enemyBuild: BuildConfig,
  baseMode: 'raw' | 'balanced',
  overrides: SkillOverrides,
  rules: FormulaRules,
  playerPetLoadout?: ResolvedPetLoadout | null,
  enableDebug: boolean = false
): LiveCombatSession {
  const effPlayerBuild: BuildConfig = playerPetLoadout
    ? { ...playerBuild, stats: applyPetStatsToOwner(playerBuild.stats, playerPetLoadout) }
    : playerBuild;
  const player = initFighter('player', effPlayerBuild);
  const enemy = initFighter('enemy', enemyBuild);
  const petSkillMap: Record<string, ResolvedPetSkillEntry> = {};
  if (playerPetLoadout) {
    for (const sk of playerPetLoadout.activeSkills) {
      petSkillMap[sk.skillId] = sk;
    }
  }
  const petSummary: PetCombatSummary | null = playerPetLoadout
    ? {
        petName: playerPetLoadout.pet.nickname?.trim() || playerPetLoadout.formName,
        speciesId: playerPetLoadout.species.id,
        category: playerPetLoadout.species.category,
        totalDamage: 0,
        totalHeal: 0,
        totalReflect: 0,
        totalPrevented: 0,
        procsBySkill: {},
      }
    : null;
  const recordPetProc = (skillId: string, damage = 0, heal = 0, reflect = 0, prevented = 0) => {
    if (!petSummary) return;
    if (skillId === 'aid_block') {
      framePetBlocked = true;
    } else {
      framePetActed = true;
    }
    if (!petSummary.procsBySkill[skillId]) {
      petSummary.procsBySkill[skillId] = { procs: 0, damage: 0, heal: 0 };
    }
    petSummary.procsBySkill[skillId].procs += 1;
    petSummary.procsBySkill[skillId].damage += damage;
    petSummary.procsBySkill[skillId].heal += heal;
    petSummary.totalDamage += damage;
    petSummary.totalHeal += heal;
    petSummary.totalReflect += reflect;
    petSummary.totalPrevented += prevented;
  };
  const getPetAidBoost = (): number => {
    if (!playerPetLoadout) return 0;
    const loyalty = petSkillMap.aid_loyalty?.value || 0;
    const perception = petSkillMap.para_perception?.value || 0;
    return loyalty + perception;
  };
  let petPollenAtkPenaltyPct = 0;
  let petSolarHitPenalty = 0;
  let petSacrificeUsed = false;
  let petPhotoProcs = 0;
  let petMomentaryProcs = 0;
  let petIcyLastAt = -999;

  const tickSec = rules.tickMs / 1000;
  let now = 0;
  let nextLogId = 1;
  let nextCalloutId = 1;
  let finished = false;
  let finalResult: BattleResult | undefined;
  let currentStreak = 0;
  let maxStreak = 0;
  const allLogs: CombatLogEntry[] = [];
  let frameLogs: CombatLogEntry[] = [];
  let frameDebugLogs: string[] = [];
  let frameCallouts: CombatCallout[] = [];
  let frameAttacker: CombatSide | null = null;
  let frameDefenderHit: CombatSide | null = null;
  let framePetActed = false;
  let framePetBlocked = false;
  let initialized = false;

  const getParams = (id: string): TunableSkillParams => {
    const s = SKILL_MAP[id];
    return resolveSkillParams(s, baseMode, overrides);
  };

  const pushDebug = (msg: string) => {
    if (!enableDebug) return;
    frameDebugLogs.push(msg);
  };

  const describeSlots = (f: ActiveFighterState) => {
    if (f.isCoreEnemy) {
      const skillsText = f.coreEnemySkillIds
        .map((sid, idx) => {
          const def = CORE_ENEMY_SKILLS[sid];
          if (!def) return `Ô${idx + 1}:${sid}(?)`;
          return `Ô${idx + 1}:${def.name}[${sid}|${def.trigger}|p=${def.procChance}%|cd=${def.cooldown}s|mp=${def.manaCost}]`;
        })
        .join(' , ');
      const passivesText = f.coreEnemyPassiveIds
        .map((pid) => CORE_ENEMY_PASSIVES[pid]?.name || pid)
        .join(', ');
      return `${skillsText || 'trống'}${passivesText ? ` | Passive: ${passivesText}` : ''}`;
    }
    return f.config.slots
      .map((sid, idx) => {
        if (!sid) return `Ô${idx + 1}:trống`;
        const sk = SKILL_MAP[sid];
        if (!sk) return `Ô${idx + 1}:${sid}(?)`;
        const p = getParams(sid);
        return `Ô${idx + 1}:${sk.viName}[${sid}|${sk.trigger}|p=${p.procChance}%|max=${p.maxUses}|cd=${p.cooldownSec}s|mp=${p.chakraCostPct}%]`;
      })
      .join(' , ');
  };

  const applyCoreEnemyEffect = (
    def: CoreEnemySkillDef,
    caster: ActiveFighterState,
    target: ActiveFighterState,
    dealt: number,
    hit: boolean
  ) => {
    const type = def.effectType;
    const val = def.effectValue || 0;
    const dur = def.effectDuration || 0;
    if (!type || val <= 0) return;
    const label = ENEMY_EFFECT_LABELS[type] || type;
    switch (type) {
      case 'burn':
        if (hit && dur > 0) {
          target.coreBurn = addTimedDebuff(target.coreBurn, val, dur);
          pushLog(caster.side, caster.name, `${def.name} gây ${label} ${val}% HP max/lượt (${dur} lượt) lên ${target.name}.`, {
            skillName: def.name,
            skillId: def.id,
            tags: ['BỎNG'],
          });
        }
        break;
      case 'poison':
        if (hit && dur > 0) {
          target.corePoison = addTimedDebuff(target.corePoison, val, dur);
          pushLog(caster.side, caster.name, `${def.name} gây ${label} ${val}% HP max/lượt (${dur} lượt) lên ${target.name}.`, {
            skillName: def.name,
            skillId: def.id,
            tags: ['ĐỘC'],
          });
        }
        break;
      case 'armorBreak':
        if (hit && dur > 0) {
          target.coreArmorBreak = addTimedDebuff(target.coreArmorBreak, val, dur);
          pushLog(caster.side, caster.name, `${def.name} phá ${val} giáp của ${target.name} (${dur} lượt).`, {
            skillName: def.name,
            skillId: def.id,
            tags: ['PHÁ GIÁP'],
          });
        }
        break;
      case 'dodgeDown':
        if (hit && dur > 0) {
          target.coreDodgeDown = addTimedDebuff(target.coreDodgeDown, val, dur);
          pushLog(caster.side, caster.name, `${def.name} giảm ${val}% Né của ${target.name} (${dur} lượt).`, {
            skillName: def.name,
            skillId: def.id,
            tags: ['DEBUFF'],
          });
        }
        break;
      case 'slow':
        if (hit && dur > 0) {
          target.coreSlow = addTimedDebuff(target.coreSlow, val, dur);
          pushLog(caster.side, caster.name, `${def.name} làm chậm ${val}% nhịp đòn của ${target.name} (${dur} lượt).`, {
            skillName: def.name,
            skillId: def.id,
            tags: ['CHẬM'],
          });
        }
        break;
      case 'stun':
        if (hit) {
          target.coreStunTurns = Math.max(target.coreStunTurns, dur || val);
          pushLog(caster.side, caster.name, `${def.name} làm Choáng ${target.name} ${dur || val} lượt!`, {
            skillName: def.name,
            skillId: def.id,
            tags: ['CHOÁNG'],
          });
          pushCallout(target.side, def.name, 'CHOÁNG', 'status', def.id, 'status');
        }
        break;
      case 'seal':
        if (hit) {
          target.coreSealTurns = Math.max(target.coreSealTurns, dur || val);
          pushLog(caster.side, caster.name, `${def.name} phong ấn chiêu chủ động của ${target.name} ${dur || val} lượt!`, {
            skillName: def.name,
            skillId: def.id,
            tags: ['PHONG ẤN'],
          });
          pushCallout(target.side, def.name, 'PHONG ẤN', 'status', def.id, 'status');
        }
        break;
      case 'lifesteal':
        if (hit && dealt > 0 && caster.hp > 0) {
          const heal = Math.round((dealt * val) / 100);
          caster.hp = Math.min(caster.maxHp, caster.hp + heal);
          if (caster.skillStats[def.id]) caster.skillStats[def.id].heal += heal;
          pushLog(caster.side, caster.name, `${def.name} hút ${heal} HP.`, {
            skillName: def.name,
            skillId: def.id,
            heal,
            tags: ['HÚT MÁU'],
          });
          pushCallout(caster.side, def.name, `+${heal}`, 'heal', def.id, 'reactive');
        }
        break;
      case 'heal':
        if (caster.hp > 0) {
          const heal = Math.round((caster.maxHp * val) / 100);
          caster.hp = Math.min(caster.maxHp, caster.hp + heal);
          if (caster.skillStats[def.id]) caster.skillStats[def.id].heal += heal;
          pushLog(caster.side, caster.name, `${def.name} hồi ${heal} HP (${val}% HP max).`, {
            skillName: def.name,
            skillId: def.id,
            heal,
            tags: ['HỒI MÁU'],
          });
          pushCallout(caster.side, def.name, `+${heal}`, 'heal', def.id, 'reactive');
        }
        break;
      case 'shield': {
        const s = Math.round((caster.maxHp * val) / 100);
        caster.coreShield = Math.min(caster.maxHp, caster.coreShield + s);
        caster.coreShieldTurns = Math.max(caster.coreShieldTurns, dur || 1);
        pushLog(caster.side, caster.name, `${def.name} tạo khiên ${s} (${val}% HP max, ${dur || 1} lượt).`, {
          skillName: def.name,
          skillId: def.id,
          tags: ['KHIÊN'],
        });
        pushCallout(caster.side, def.name, `KHIÊN +${s}`, 'block', def.id, 'reactive');
        break;
      }
      default:
        break;
    }
  };

  const pushLog = (
    side: CombatSide | 'system',
    actorName: string,
    text: string,
    opts?: {
      targetSide?: CombatSide;
      skillName?: string;
      skillId?: string;
      damage?: number;
      heal?: number;
      tags?: string[];
    }
  ) => {
    const entry: CombatLogEntry = {
      id: nextLogId++,
      timeSec: Number(now.toFixed(1)),
      side,
      targetSide: opts?.targetSide,
      actorName,
      text,
      skillName: opts?.skillName,
      skillId: opts?.skillId,
      damage: opts?.damage,
      heal: opts?.heal,
      tags: opts?.tags || [],
    };
    allLogs.push(entry);
    frameLogs.push(entry);
  };

  const pushCallout = (
    side: CombatSide,
    skillName: string,
    valueText: string,
    kind: CombatCallout['kind'],
    skillId?: string,
    role?: CombatCallout['role'],
    slotNumber?: number,
    targetSide?: CombatSide
  ) => {
    frameCallouts.push({
      id: nextCalloutId++,
      side,
      targetSide,
      skillId,
      skillName,
      valueText,
      kind,
      role,
      slotNumber,
      timestamp: Date.now() + nextCalloutId,
    });
  };

  const checkRevive = (target: ActiveFighterState): boolean => {
    if (target.hp > 0) return false;
    // Check Creation Rebirth if equipped and unlocked and not stunned by Great Strength
    if (
      target.config.slots.includes('creation_rebirth') &&
      rules.allowLockedSkills &&
      !target.stunBlocksRebirth
    ) {
      const skill = SKILL_MAP.creation_rebirth;
      const p = getParams(skill.id);
      if (p.maxUses === 0 || target.revivesUsed < p.maxUses) {
        const drop = p.effectValue || 25;
        const chance = Math.max(0, p.procChance - target.reviveChecks * drop);
        target.reviveChecks += 1;
        if (Math.random() * 100 < chance) {
          target.revivesUsed += 1;
          const healed = Math.max(1, Math.round((target.maxHp * p.healPct) / 100));
          target.hp = healed;
          target.skillStats[skill.id].procs += 1;
          target.skillStats[skill.id].heal += healed;
          pushLog(target.side, target.name, `kích hoạt ${skill.viName} (${chance.toFixed(0)}%) hồi sinh với ${healed} HP!`, {
            skillName: skill.viName,
            skillId: skill.id,
            heal: healed,
            tags: ['HỒI SINH'],
          });
          pushCallout(target.side, skill.viName, `+${healed}`, 'heal', skill.id, 'reactive');
          return true;
        }
      }
    }
    return false;
  };

  const checkBattleEnd = (): boolean => {
    if (player.hp <= 0) {
      if (!checkRevive(player)) {
        finalize('enemy');
        return true;
      }
    }
    if (enemy.hp <= 0) {
      if (!checkRevive(enemy)) {
        finalize('player');
        return true;
      }
    }
    return false;
  };

  const finalize = (winner: CombatSide | 'draw') => {
    finished = true;
    const label =
      winner === 'player'
        ? `${player.name} chiến thắng`
        : winner === 'enemy'
          ? `${enemy.name} chiến thắng`
          : `Hòa do chạm mốc ${rules.maxBattleSec}s`;
    pushLog('system', 'Hệ thống', `Kết thúc tại ${now.toFixed(1)}s: ${label}.`);
    finalResult = {
      winner,
      durationSec: Number(now.toFixed(1)),
      logs: allLogs,
      playerDamageDealt: player.damageDealt,
      enemyDamageDealt: enemy.damageDealt,
      playerHitsAttempted: player.hitsAttempted,
      enemyHitsAttempted: enemy.hitsAttempted,
      playerZeroDmgHits: player.zeroDmgHits,
      enemyZeroDmgHits: enemy.zeroDmgHits,
      playerDodges: player.dodges,
      enemyDodges: enemy.dodges,
      playerBlocks: player.blocks,
      enemyBlocks: enemy.blocks,
      playerCrits: player.crits,
      enemyCrits: enemy.crits,
      playerFinalHp: Math.max(0, Math.round(player.hp)),
      longestMissOrZeroStreak: maxStreak,
      playerSkillStats: player.skillStats,
      enemySkillStats: enemy.skillStats,
      ...(petSummary ? { petSummary } : {}),
    };
  };

  const runInCombatSkills = (self: ActiveFighterState, opp: ActiveFighterState) => {
    for (const sid of self.config.slots) {
      if (!sid) continue;
      const skill = SKILL_MAP[sid];
      if (!skill || skill.trigger !== 'in_combat') continue;
      const p = getParams(sid);
      if (!canUseSkill(self, skill, p, now, rules, false)) continue;

      if (sid === 'sunset' && !self.mistHideActive) {
        self.sunsetActive = true;
        self.skillUses[sid] = 1;
        self.skillStats[sid].procs += 1;
        pushLog(self.side, self.name, `mở ${skill.viName} (tăng dần cơ hội ×2 ngũ hành, trần ${p.effectValue}%).`, {
          skillName: skill.viName,
          skillId: sid,
          tags: ['KHAI TRẬN'],
        });
      } else if (sid === 'mist_hide' && !self.sunsetActive) {
        self.mistHideActive = true;
        self.skillUses[sid] = 1;
        self.skillStats[sid].procs += 1;
        pushLog(self.side, self.name, `mở ${skill.viName} (miễn Bỏng, triệt tiêu & phản tối đa ${p.effectValue}%).`, {
          skillName: skill.viName,
          skillId: sid,
          tags: ['KHAI TRẬN'],
        });
      } else if (sid === 'flying_thunder_god') {
        self.darkCloudOwned = true;
        self.darkCloudHpPct = p.hpPctDmg;
        self.darkCloudMaxCharges = p.maxStacks > 0 ? p.maxStacks : 0;
        self.darkCloudCharges = self.darkCloudMaxCharges;
        self.skillUses[sid] = 1;
        self.skillStats[sid].procs += 1;
        pushLog(self.side, self.name, `triệu ${skill.viName} (Hắc Vân ${p.hpPctDmg}% HP tối đa).`, {
          skillName: skill.viName,
          skillId: sid,
          tags: ['KHAI TRẬN'],
        });
      } else if (sid === 'liquor') {
        opp.drunk = true;
        self.liquorCritBonus = 4;
        self.liquorHitPenaltyOnEnemy = p.effectValue || 10;
        self.skillUses[sid] = 1;
        self.skillStats[sid].procs += 1;
        pushLog(self.side, self.name, `dùng ${skill.viName}: ${opp.name} rơi vào trạng thái Say (-${self.liquorHitPenaltyOnEnemy}% Hit, +4% Crit).`, {
          skillName: skill.viName,
          skillId: sid,
          tags: ['SAY'],
        });
      } else if (sid === 'cursed_seal') {
        self.cursedSealActive = true;
        self.cursedSealCap = p.effectValue || 32;
        self.skillUses[sid] = 1;
        self.skillStats[sid].procs += 1;
        pushLog(self.side, self.name, `kích hoạt ${skill.viName} (máu càng thấp công càng mạnh, trần +${self.cursedSealCap}%).`, {
          skillName: skill.viName,
          skillId: sid,
          tags: ['KHAI TRẬN'],
        });
      }
    }
    if (self.side === 'player' && playerPetLoadout && petSummary) {
      pushLog('player', petSummary.petName, `xuất chiến hỗ trợ (${playerPetLoadout.species.name} · ${playerPetLoadout.formName}, ${playerPetLoadout.activeSkills.length} kỹ năng kích hoạt).`, {
        tags: ['LINH THÚ'],
      });
      if (petSkillMap.aid_pollen) {
        petPollenAtkPenaltyPct = Math.min(35, petSkillMap.aid_pollen.value);
        recordPetProc('aid_pollen');
        pushLog('player', petSummary.petName, `Độc Phấn phủ địch (-${petPollenAtkPenaltyPct}% Công).`, {
          skillName: 'Độc Phấn',
          skillId: 'aid_pollen',
          tags: ['LINH THÚ'],
        });
      }
      if (petSkillMap.aid_solar_strike) {
        petSolarHitPenalty = Math.min(10, petSkillMap.aid_solar_strike.value);
        recordPetProc('aid_solar_strike');
        pushLog('player', petSummary.petName, `Quang Kích lóa mắt địch (-${petSolarHitPenalty}% Chính xác).`, {
          skillName: 'Quang Kích',
          skillId: 'aid_solar_strike',
          tags: ['LINH THÚ'],
        });
      }
    }
  };

  const applyDamage = (
    attacker: ActiveFighterState,
    defender: ActiveFighterState,
    skill: SkillDefinition | null,
    dmgMult: number,
    isAdditionalAttack: boolean,
    isRanged: boolean,
    bonusHpPct: number = 0,
    ignorePrayer: boolean = false,
    ignoreArmorPct: number = 0
  ) => {
    attacker.hitsAttempted += 1;
    frameAttacker = attacker.side;
    const tags: string[] = [];

    const attackRole: CombatCallout['role'] = isAdditionalAttack ? 'additional' : 'main';
    const attackSlotIdx = skill ? attacker.config.slots.indexOf(skill.id) : -1;
    const attackSlotNumber = attackSlotIdx >= 0 ? attackSlotIdx + 1 : undefined;

    // 1. Dodge vs Hit (capped by hard cap, accounting for core dodgeDown debuff)
    const coreDodgeLoss =
      defender.coreDodgeDown && defender.coreDodgeDown.turns > 0 ? defender.coreDodgeDown.value : 0;
    const rawDodge =
      getEffectiveStatPct(defender.config.stats.dodgePct, rules) -
      defender.snaredDodgePenalty -
      coreDodgeLoss;
    defender.snaredDodgePenalty = 0; // Snared lasts 1 turn
    const rawHit =
      getEffectiveStatPct(attacker.config.stats.hitPct, rules) -
      attacker.liquorHitPenaltyOnEnemy -
      (attacker.side === 'enemy' ? petSolarHitPenalty : 0);
    const effDodge = clamp(rawDodge - rawHit, 0, rules.maxDodgePct);

    if (Math.random() * 100 < effDodge) {
      defender.dodges += 1;
      attacker.zeroDmgHits += 1;
      currentStreak += 1;
      maxStreak = Math.max(maxStreak, currentStreak);
      pushLog(attacker.side, attacker.name, `${skill ? skill.viName : 'Đánh thường'} bị ${defender.name} né tránh!`, {
        skillName: skill?.viName,
        skillId: skill?.id,
        damage: 0,
        tags: ['NÉ'],
      });
      pushCallout(attacker.side, skill?.viName || 'Đánh thường', 'HỤT', 'miss', skill?.id, attackRole, attackSlotNumber);
      pushCallout(defender.side, skill?.viName || 'Đánh thường', 'NÉ', 'dodge', undefined, 'reactive');
      return 0;
    }

    // 2. Prayer invulnerability (Water Colliding Wave bypasses Prayer)
    if (defender.prayerUntil > now && !ignorePrayer) {
      attacker.zeroDmgHits += 1;
      currentStreak += 1;
      maxStreak = Math.max(maxStreak, currentStreak);
      pushLog(attacker.side, attacker.name, `${skill ? skill.viName : 'Đánh thường'} chạm Kỳ Đảo bất tử của ${defender.name} (0 dmg).`, {
        skillName: skill?.viName,
        skillId: skill?.id,
        damage: 0,
        tags: ['BẤT TỬ'],
      });
      pushCallout(attacker.side, skill?.viName || 'Đánh thường', '0', 'miss', skill?.id, attackRole, attackSlotNumber);
      pushCallout(defender.side, 'Kỳ Đảo', 'BẤT TỬ', 'block', 'prayer', 'reactive');
      return 0;
    }

    // 2b. Pet Mysterious Technique — chance to evade HP damage completely
    if (defender.side === 'player' && petSkillMap.para_mysterious_tech && !isAdditionalAttack) {
      const evadePct = Math.min(35, petSkillMap.para_mysterious_tech.value);
      if (Math.random() * 100 < evadePct) {
        defender.dodges += 1;
        attacker.zeroDmgHits += 1;
        const estPrev = Math.round(rollBaseAtk(attacker.config.stats.atkMin, attacker.config.stats.atkMax) * dmgMult);
        recordPetProc('para_mysterious_tech', 0, 0, 0, estPrev);
        pushLog('player', petSummary?.petName || 'Linh Thú', `Huyền Ảo Bí Pháp giúp né hoàn toàn sát thương!`, {
          skillName: 'Huyền Ảo Bí Pháp',
          skillId: 'para_mysterious_tech',
          tags: ['LINH THÚ'],
        });
        pushCallout(attacker.side, skill?.viName || 'Đánh thường', 'HỤT', 'miss', skill?.id, attackRole, attackSlotNumber);
        pushCallout('player', 'Huyền Ảo Bí Pháp', 'NÉ', 'dodge', 'para_mysterious_tech', 'pet');
        return 0;
      }
    }

    // 3. Mist-hide nullify & counter (capped, respects CD)
    if (defender.mistHideActive && !isAdditionalAttack) {
      const mp = getParams('mist_hide');
      const lastMist = defender.skillLastUsedAt.mist_hide ?? -99;
      if (mp.cooldownSec === 0 || now - lastMist >= mp.cooldownSec) {
        const mistChance = Math.min(mp.effectValue || 25, 4 + defender.actionsTaken * 2.5);
        if (Math.random() * 100 < mistChance) {
          defender.skillLastUsedAt.mist_hide = now;
          defender.skillStats.mist_hide.procs += 1;
          attacker.zeroDmgHits += 1;
          currentStreak += 1;
          maxStreak = Math.max(maxStreak, currentStreak);
          const counterDmg = Math.max(
            rules.minDamageFlat,
            Math.round(rollBaseAtk(defender.config.stats.atkMin, defender.config.stats.atkMax) * (mp.dmgPct / 100))
          );
          attacker.hp = Math.max(0, attacker.hp - counterDmg);
          defender.damageDealt += counterDmg;
          defender.skillStats.mist_hide.damage += counterDmg;
          pushLog(defender.side, defender.name, `Vụ Ẩn triệt tiêu đòn và phản ${counterDmg} sát thương!`, {
            skillName: 'Vụ Ẩn',
            skillId: 'mist_hide',
            damage: counterDmg,
            tags: ['PHẢN ĐÒN'],
          });
          pushCallout(attacker.side, skill?.viName || 'Đánh thường', '0', 'miss', skill?.id, attackRole, attackSlotNumber);
          pushCallout(defender.side, 'Vụ Ẩn', `${counterDmg}`, 'damage', 'mist_hide', 'reactive');
          return 0;
        }
      }
    }

    // Check Under-Attack reactive defense skills on defender (unless stunned by Great Strength)
    let substitutionUsed = false;
    let substMitigationPct = 0;
    let mudWallUsed = false;
    let mudWallReflectPct = 0;
    let windstormCounter: SkillDefinition | null = null;
    let prayerBlockedNow = false;
    if (defender.stunUntil <= now || !defender.stunBlocksRebirth) {
      const elemSealed = defender.fiveElementSealUntil > now;
      for (const sid of defender.config.slots) {
        if (!sid) continue;
        const dSkill = SKILL_MAP[sid];
        if (!dSkill || dSkill.trigger !== 'under_attack') continue;
        const dp = getParams(sid);
        if (!canUseSkill(defender, dSkill, dp, now, rules, elemSealed)) continue;

        if (sid === 'prayer') {
          if (Math.random() * 100 < dp.procChance) {
            if (!spendChakra(defender, dSkill, dp, (m, t) => pushLog(defender.side, defender.name, m, { tags: t }), now)) continue;
            defender.prayerUntil = now + dp.durationSec;
            defender.skillUses[sid] = (defender.skillUses[sid] || 0) + 1;
            defender.skillLastUsedAt[sid] = now;
            defender.skillStats[sid].procs += 1;
            pushLog(defender.side, defender.name, `kích hoạt Kỳ Đảo, bất tử ${dp.durationSec}s!`, {
              skillName: dSkill.viName,
              skillId: sid,
              tags: ['BẤT TỬ'],
            });
            if (!ignorePrayer) {
              prayerBlockedNow = true;
            }
          }
        } else if (sid === 'eight_inner_gates') {
          if (defender.gatesOpen < (dp.maxStacks || 6) && now - defender.lastGateTime >= (dp.cooldownSec || 10)) {
            defender.gatesOpen += 1;
            defender.lastGateTime = now;
            defender.skillStats[sid].procs += 1;
            pushLog(defender.side, defender.name, `mở Bát Môn cổng thứ ${defender.gatesOpen} (+${defender.gatesOpen * (dp.effectValue || 8)}% tốc).`, {
              skillName: dSkill.viName,
              skillId: sid,
              tags: ['TĂNG TỐC'],
            });
          }
        } else if (sid === 'substitution' && !isAdditionalAttack && !mudWallUsed) {
          if (Math.random() * 100 < dp.procChance) {
            if (!spendChakra(defender, dSkill, dp, (m, t) => pushLog(defender.side, defender.name, m, { tags: t }), now)) continue;
            substitutionUsed = true;
            substMitigationPct = dp.effectValue || 75;
            defender.skillUses[sid] = (defender.skillUses[sid] || 0) + 1;
            defender.skillLastUsedAt[sid] = now;
            defender.skillStats[sid].procs += 1;
            if (attacker.burnUntil > now && defender.burnUntil <= now && !defender.mistHideActive) {
              defender.burnUntil = now + 8;
            }
            pushLog(defender.side, defender.name, `dùng Thế Thân Thuật giảm ${substMitigationPct}% sát thương!`, {
              skillName: dSkill.viName,
              skillId: sid,
              tags: ['CHẶN'],
            });
          }
        } else if (sid === 'mud_wall' && !isRanged && !substitutionUsed) {
          if (Math.random() * 100 < dp.procChance) {
            if (!spendChakra(defender, dSkill, dp, (m, t) => pushLog(defender.side, defender.name, m, { tags: t }), now)) continue;
            mudWallUsed = true;
            mudWallReflectPct = dp.effectValue || 45;
            defender.skillUses[sid] = (defender.skillUses[sid] || 0) + 1;
            defender.skillLastUsedAt[sid] = now;
            defender.skillStats[sid].procs += 1;
            pushLog(defender.side, defender.name, `dựng Thổ Bích chuẩn bị phản ${mudWallReflectPct}% dmg!`, {
              skillName: dSkill.viName,
              skillId: sid,
              tags: ['PHẢN ĐÒN'],
            });
          }
        } else if (sid === 'windstorm_array' && skill?.id !== 'bomb') {
          if (Math.random() * 100 < dp.procChance) {
            if (!spendChakra(defender, dSkill, dp, (m, t) => pushLog(defender.side, defender.name, m, { tags: t }), now)) continue;
            windstormCounter = dSkill;
            defender.skillLastUsedAt[sid] = now;
            defender.skillStats[sid].procs += 1;
          }
        } else if (sid === 'mystical_palm') {
          if (defender.hp < defender.maxHp * 0.9 && Math.random() * 100 < dp.procChance) {
            if (!spendChakra(defender, dSkill, dp, (m, t) => pushLog(defender.side, defender.name, m, { tags: t }), now)) continue;
            const lostHp = defender.maxHp - defender.hp;
            let healAmt = Math.round((lostHp * dp.healPct) / 100);
            if (defender.side === 'player' && petSkillMap.para_puppeteer) {
              healAmt = Math.round(healAmt * Math.max(0.25, 1 - (petSkillMap.para_puppeteer.value * 5) / 100));
            }
            if (defender.deadDemonSealUntil > now) healAmt = Math.round(healAmt * (1 - defender.deadDemonSealPct / 100));
            defender.hp = Math.min(defender.maxHp, defender.hp + healAmt);
            defender.poisonUntil = 0;
            defender.skillUses[sid] = (defender.skillUses[sid] || 0) + 1;
            defender.skillLastUsedAt[sid] = now;
            defender.skillStats[sid].procs += 1;
            defender.skillStats[sid].heal += healAmt;
            pushLog(defender.side, defender.name, `dùng Hồi Xuân Chưởng hồi ${healAmt} HP (giải Độc).`, {
              skillName: dSkill.viName,
              skillId: sid,
              heal: healAmt,
              tags: ['HỒI MÁU'],
            });
            pushCallout(defender.side, 'Hồi Xuân Chưởng', `+${healAmt}`, 'heal', 'mystical_palm', 'reactive');
          }
        } else if (sid === 'izanagi') {
          const izChance = Math.min(dp.maxStacks || 22, dp.procChance + defender.actionsTaken * 1.5);
          if (Math.random() * 100 < izChance) {
            if (!spendChakra(defender, dSkill, dp, (m, t) => pushLog(defender.side, defender.name, m, { tags: t }), now)) continue;
            defender.izanagiActive = true;
            defender.izanagiReductionPct = dp.effectValue || 35;
            defender.skillLastUsedAt[sid] = now;
            defender.skillStats[sid].procs += 1;
            pushLog(defender.side, defender.name, `kích hoạt Izanagi (giảm ${defender.izanagiReductionPct}% mọi sát thương).`, {
              skillName: dSkill.viName,
              skillId: sid,
              tags: ['GIẢM DMG'],
            });
          }
        }
      }
    }

    if (prayerBlockedNow) {
      attacker.zeroDmgHits += 1;
      currentStreak += 1;
      maxStreak = Math.max(maxStreak, currentStreak);
      pushCallout(attacker.side, skill?.viName || 'Đánh thường', '0', 'miss', skill?.id, attackRole, attackSlotNumber);
      pushCallout(defender.side, 'Kỳ Đảo', 'BẤT TỬ', 'block', 'prayer', 'reactive');
      return 0;
    }

    // Calculate base damage
    const baseAtk = rollBaseAtk(attacker.config.stats.atkMin, attacker.config.stats.atkMax);
    const passiveMult = skill ? getPassiveMult(attacker, skill, rules) : 1;
    let rawDmg = baseAtk * dmgMult * passiveMult;

    if (attacker.config.allDmgMultPct) {
      rawDmg *= Math.max(0.1, 1 + attacker.config.allDmgMultPct / 100);
    }

    // Cursed Seal of Heaven attack boost
    if (attacker.cursedSealActive) {
      const missingPct = ((attacker.maxHp - attacker.hp) / attacker.maxHp) * 100;
      const bonus = Math.min(attacker.cursedSealCap, missingPct * 0.4);
      rawDmg *= 1 + bonus / 100;
    }

    // Crystal Blade next-hit boost
    if (attacker.crystalFrozenUntil > now) {
      // Crystal frozen applies to the defender; handled below
    }
    if (defender.crystalFrozenUntil > now) {
      const cp = getParams('crystal_blade');
      rawDmg *= (cp.effectValue || 175) / 100;
      defender.crystalFrozenUntil = 0;
      tags.push('PHÁ BĂNG');
    }

    // Amaterasu stacks on defender amplify Fire damage
    if (defender.amaterasuStacks > 0 && skill?.category === 'fire') {
      rawDmg *= 1 + defender.amaterasuStacks * 0.04;
    }

    // Thunderfall / Chidori deal -1/3 damage vs Static Field
    if (defender.staticFieldPoints > 0 && (skill?.id === 'thunderfall' || skill?.id === 'chidori')) {
      rawDmg *= 0.67;
    }

    // Dead Demon Consuming Seal debuff on attacker
    if (attacker.deadDemonSealUntil > now) {
      const sealFactor =
        skill?.category === 'body' || skill?.id === 'assasinate'
          ? Math.min(0.8, (attacker.deadDemonSealPct + 20) / 100)
          : attacker.deadDemonSealPct / 100;
      rawDmg *= 1 - sealFactor;
      tags.push('THI QUỶ');
    }

    // Bonus % max HP damage (e.g. Great Strength)
    if (bonusHpPct > 0) {
      rawDmg += (defender.maxHp * bonusHpPct) / 100;
    }

    // Pet damage modifiers (offensive & defensive trade-offs)
    if (attacker.side === 'enemy' && petPollenAtkPenaltyPct > 0) {
      rawDmg *= 1 - petPollenAtkPenaltyPct / 100;
    }
    if (attacker.side === 'player' && playerPetLoadout) {
      if (petSkillMap.para_puppeteer && skill?.category === 'tool') {
        rawDmg *= 1 + petSkillMap.para_puppeteer.value / 100;
      }
      if (petSkillMap.para_chill_ripple && skill?.category === 'water') {
        rawDmg *= 1 + petSkillMap.para_chill_ripple.value / 100;
      }
      if (petSkillMap.para_melee && (skill?.category === 'body' || !skill)) {
        rawDmg *= 1 + petSkillMap.para_melee.value / 100;
      }
      if (petSkillMap.para_divine_mark && skill?.category === 'seal') {
        rawDmg *= 1 + petSkillMap.para_divine_mark.value / 100;
      }
      if (petSkillMap.para_excited) {
        const hasPosBuff =
          attacker.bloodboilUntil > now ||
          attacker.sunsetActive ||
          attacker.mistHideActive ||
          attacker.gatesOpen > 0 ||
          attacker.prayerUntil > now;
        if (hasPosBuff) {
          rawDmg *= 1 + petSkillMap.para_excited.value / 100;
        }
      }
    }
    if (defender.side === 'player' && playerPetLoadout) {
      if (petSkillMap.para_chill_ripple && skill?.category === 'fire') {
        rawDmg *= 1 + petSkillMap.para_chill_ripple.value / 100;
      }
      if (petSkillMap.para_melee && skill?.category === 'illusion') {
        rawDmg *= 1 + petSkillMap.para_melee.value / 100;
      }
      if (petSkillMap.para_dragon_blood) {
        rawDmg *= 1 - Math.min(30, petSkillMap.para_dragon_blood.value) / 100;
      }
    }

    // 4. Armor / Armor Break (soft curve K, hard cap maxArmorDR, plus core armorBreak debuff)
    const coreArmorLoss =
      defender.coreArmorBreak && defender.coreArmorBreak.turns > 0 ? defender.coreArmorBreak.value : 0;
    const rawArmor = Math.max(0, defender.config.stats.armor - defender.earthPrisonArmorLoss);
    const effArmor = Math.max(
      0,
      rawArmor * (1 - ignoreArmorPct / 100) - attacker.config.stats.armorBreak - coreArmorLoss
    );
    const armorDr = Math.min(rules.maxArmorDrPct / 100, effArmor / (effArmor + Math.max(1, rules.armorConstantK)));
    let finalDmg = rawDmg * (1 - armorDr);

    // 4b. Core enemy flat elemental resist (only reduces non-core-enemy incoming damage, capped at 60%)
    if (!attacker.isCoreEnemy && defender.coreResistPct > 0) {
      finalDmg *= 1 - Math.min(60, defender.coreResistPct) / 100;
    }

    // 5. Block vs Pierce (capped)
    const effBlock = clamp(
      getEffectiveStatPct(defender.config.stats.blockPct, rules) -
        defender.lotusBlockPenalty -
        getEffectiveStatPct(attacker.config.stats.piercePct, rules),
      0,
      rules.maxBlockPct
    );
    let wasBlocked = false;
    if (Math.random() * 100 < effBlock) {
      wasBlocked = true;
      defender.blocks += 1;
      finalDmg *= 1 - rules.blockReductionPct / 100;
      tags.push('CHẶN');
    }

    // 6. Crit vs Anti-Crit (capped, optional Pockie Pirates HP/Speed formula)
    const pirateAntiCrit = rules.usePirateAntiCrit
      ? (defender.maxHp * 0.75) / 1000 + (10 / defender.config.stats.speedSec) * 0.25
      : 0;
    const effCrit = clamp(
      getEffectiveStatPct(attacker.config.stats.critPct, rules) +
        attacker.liquorCritBonus -
        getEffectiveStatPct(defender.config.stats.antiCritPct, rules) -
        pirateAntiCrit,
      0,
      rules.maxCritPct
    );
    let wasCrit = false;
    if (Math.random() * 100 < effCrit) {
      wasCrit = true;
      attacker.crits += 1;
      const effCritMult =
        attacker.config.stats.critDmgMult !== 1.75
          ? attacker.config.stats.critDmgMult
          : rules.globalCritMult;
      finalDmg *= Math.max(1.1, effCritMult);
      tags.push('CHÍ MẠNG');
    }

    // Sunset chance for ×2 on five-element jutsu
    if (attacker.sunsetActive && skill?.isFiveElement) {
      const sp = getParams('sunset');
      const sunsetChance = Math.min(sp.effectValue || 28, 3 + attacker.actionsTaken * 2.5);
      if (Math.random() * 100 < sunsetChance) {
        finalDmg *= 2;
        attacker.skillStats.sunset.procs += 1;
        tags.push('TỊCH DƯƠNG ×2');
      }
    }

    // Substitution damage reduction
    if (substitutionUsed) {
      finalDmg *= 1 - substMitigationPct / 100;
    }

    // Static Field shield point mitigation
    if (defender.staticFieldPoints > 0) {
      defender.staticFieldPoints -= 1;
      finalDmg *= 1 - defender.staticFieldMitigationPct / 100;
      tags.push('KHIÊN');
    }

    // Izanagi reduction
    if (defender.izanagiActive) {
      finalDmg *= 1 - defender.izanagiReductionPct / 100;
      defender.izanagiActive = false;
      tags.push('IZANAGI');
    }

    // Pet Block aid reduction
    let petBlockedHit = false;
    if (defender.side === 'player' && petSkillMap.aid_block && !isAdditionalAttack) {
      const blkChance = Math.min(60, petSkillMap.aid_block.procChance + getPetAidBoost());
      if (Math.random() * 100 < blkChance) {
        petBlockedHit = true;
        const beforeBlk = finalDmg;
        const redPct = Math.min(75, petSkillMap.aid_block.value);
        finalDmg *= 1 - redPct / 100;
        const prevented = Math.max(0, Math.round(beforeBlk - finalDmg));
        recordPetProc('aid_block', 0, 0, 0, prevented);
        tags.push('LINH THÚ ĐỠ');
        if (prevented > 0) {
          pushLog('player', petSummary?.petName || 'Linh Thú', `Hộ Vệ chặn giúp ${prevented} sát thương.`, {
            skillName: 'Hộ Vệ',
            skillId: 'aid_block',
            tags: ['LINH THÚ'],
          });
          pushCallout('player', 'Hộ Vệ', `ĐỠ -${prevented}`, 'block', 'aid_block', 'pet');
        }
      }
    }

    // 6b. Core enemy passive damageReduction
    if (defender.coreDamageReductionPct > 0) {
      finalDmg *= 1 - Math.min(80, defender.coreDamageReductionPct) / 100;
    }

    // 7. Minimum Damage Floor (prevents endless 0-dmg stalls!)
    const floorDmg =
      rules.minDamageFloorPct > 0 || rules.minDamageFlat > 0
        ? Math.max(rules.minDamageFlat, Math.round((baseAtk * rules.minDamageFloorPct) / 100))
        : 0;
    let dmgInt = Math.max(floorDmg, Math.round(finalDmg));

    // 7b. Core enemy reactive skills (flat manaCost, 0.85x incoming dmg, counter hit + effect)
    if (defender.isCoreEnemy && defender.hp > 0) {
      for (const rSid of defender.coreEnemySkillIds) {
        const rDef = CORE_ENEMY_SKILLS[rSid];
        if (!rDef || rDef.trigger !== 'reactive') continue;
        if (Math.random() * 100 >= rDef.procChance) continue;
        const lastUsed = defender.skillLastUsedAt[rSid];
        if (rDef.cooldown > 0 && lastUsed !== undefined && now - lastUsed < rDef.cooldown) continue;
        if (defender.chakra < rDef.manaCost) continue;
        defender.chakra = Math.max(0, defender.chakra - rDef.manaCost);
        defender.skillLastUsedAt[rSid] = now;
        defender.skillUses[rSid] = (defender.skillUses[rSid] || 0) + 1;
        if (defender.skillStats[rSid]) defender.skillStats[rSid].procs += 1;

        dmgInt = Math.round(dmgInt * 0.85);
        const avgAtk = (attacker.config.stats.atkMin + attacker.config.stats.atkMax) / 2;
        const refDmg = Math.max(rules.minDamageFlat, Math.round(avgAtk * (rDef.dmgPct / 100) * 0.6));
        const refRes = applyShieldedDamage(attacker, refDmg);
        defender.damageDealt += refRes.total;
        if (defender.skillStats[rSid]) defender.skillStats[rSid].damage += refRes.total;
        tags.push('PHẢN ĐÒN');
        pushLog(defender.side, defender.name, `${rDef.name} phản đòn ${refRes.total} sát thương${refRes.absorbed > 0 ? ` (khiên đỡ ${refRes.absorbed})` : ''}.`, {
          skillName: rDef.name,
          skillId: rDef.id,
          damage: refRes.total,
          tags: ['PHẢN ĐÒN'],
        });
        pushCallout(defender.side, rDef.name, `${refRes.total}`, 'damage', rDef.id, 'reactive');
        applyCoreEnemyEffect(rDef, defender, attacker, refRes.total, true);
      }
    }

    if (dmgInt <= 0) {
      attacker.zeroDmgHits += 1;
      currentStreak += 1;
      maxStreak = Math.max(maxStreak, currentStreak);
    } else {
      currentStreak = 0;
    }

    const dmgRes = applyShieldedDamage(defender, dmgInt);
    if (dmgRes.absorbed > 0) {
      tags.push(`KHIÊN -${dmgRes.absorbed}`);
    }
    attacker.damageDealt += dmgRes.total;
    if (skill && attacker.skillStats[skill.id]) {
      attacker.skillStats[skill.id].damage += dmgRes.total;
    }
    if (defender.clayUntil > now) {
      defender.clayAccumulatedDmg += dmgRes.total;
    }
    frameDefenderHit = defender.side;

    pushLog(
      attacker.side,
      attacker.name,
      `${skill ? `thi triển ${skill.viName}` : 'đánh thường'} trúng ${defender.name} gây ${dmgRes.total} sát thương`,
      {
        skillName: skill?.viName || 'Đánh thường',
        skillId: skill?.id,
        damage: dmgRes.total,
        tags,
      }
    );
    pushCallout(
      attacker.side,
      skill?.viName || 'Đánh thường',
      `${dmgRes.total}${wasCrit ? '!' : ''}`,
      wasCrit ? 'crit' : wasBlocked ? 'block' : 'damage',
      skill?.id,
      attackRole,
      attackSlotNumber
    );

    // 8. Lifesteal (gear + core passive) / Assassinate / Mud Wall reflect / Windstorm counter / After-injury skills
    const totalLsPct = attacker.config.stats.lifestealPct + attacker.coreLifestealPct;
    if (totalLsPct > 0 && dmgRes.total > 0) {
      const ls = Math.round((dmgRes.total * totalLsPct) / 100);
      attacker.hp = Math.min(attacker.maxHp, attacker.hp + ls);
    }

    if ((defender.config.stats.reflectPct || 0) > 0 && dmgInt > 0 && defender.hp > 0) {
      const gearRef = Math.round((dmgInt * Math.min(40, defender.config.stats.reflectPct || 0)) / 100);
      if (gearRef > 0) {
        attacker.hp = Math.max(0, attacker.hp - gearRef);
        defender.damageDealt += gearRef;
        pushLog(defender.side, defender.name, `Trang bị phản lại ${gearRef} sát thương lên ${attacker.name}.`, {
          damage: gearRef,
          tags: ['PHẢN ĐÒN'],
        });
      }
    }

    if (mudWallUsed && dmgInt > 0) {
      const refDmg = Math.round((dmgInt * mudWallReflectPct) / 100);
      attacker.hp = Math.max(0, attacker.hp - refDmg);
      defender.damageDealt += refDmg;
      defender.skillStats.mud_wall.damage += refDmg;
      pushLog(defender.side, defender.name, `Thổ Bích phản lại ${refDmg} sát thương lên ${attacker.name}.`, {
        skillName: 'Thổ Bích',
        skillId: 'mud_wall',
        damage: refDmg,
        tags: ['PHẢN ĐÒN'],
      });
    }

    if (windstormCounter && defender.hp > 0) {
      const wp = getParams('windstorm_array');
      const cDmg = Math.max(
        rules.minDamageFlat,
        Math.round(rollBaseAtk(defender.config.stats.atkMin, defender.config.stats.atkMax) * (wp.dmgPct / 100))
      );
      attacker.hp = Math.max(0, attacker.hp - cDmg);
      defender.damageDealt += cDmg;
      defender.skillStats.windstorm_array.damage += cDmg;
      pushLog(defender.side, defender.name, `Phong Bạo Trận phản công ${cDmg} sát thương!`, {
        skillName: 'Phong Bạo Trận',
        skillId: 'windstorm_array',
        damage: cDmg,
        tags: ['PHẢN ĐÒN'],
      });
    }

    // After injury reactive skills (Balsam, Pre-Healing)
    if (defender.hp > 0 && dmgInt > 0) {
      const elemSealed = defender.fiveElementSealUntil > now;
      for (const sid of defender.config.slots) {
        if (!sid) continue;
        const aSkill = SKILL_MAP[sid];
        if (!aSkill || aSkill.trigger !== 'after_injury') continue;
        const ap = getParams(sid);
        if (!canUseSkill(defender, aSkill, ap, now, rules, elemSealed)) continue;
        if (Math.random() * 100 >= ap.procChance) continue;
        if (!spendChakra(defender, aSkill, ap, (m, t) => pushLog(defender.side, defender.name, m, { tags: t }), now)) continue;
        defender.skillUses[sid] = (defender.skillUses[sid] || 0) + 1;
        defender.skillLastUsedAt[sid] = now;
        defender.skillStats[sid].procs += 1;

        if (sid === 'balsam') {
          const bDmg = Math.max(
            rules.minDamageFlat,
            Math.round(rollBaseAtk(defender.config.stats.atkMin, defender.config.stats.atkMax) * (ap.dmgPct / 100))
          );
          attacker.hp = Math.max(0, attacker.hp - bDmg);
          defender.damageDealt += bDmg;
          defender.skillStats[sid].damage += bDmg;
          if (attacker.drunk && !attacker.mistHideActive) {
            attacker.burnUntil = Math.max(attacker.burnUntil, now) + (attacker.burnUntil > now ? 1 : ap.durationSec || 12);
          }
          pushLog(defender.side, defender.name, `Tán Hỏa Liên phản ${bDmg} sát thương${attacker.drunk ? ' (gia hạn Bỏng)' : ''}.`, {
            skillName: 'Tán Hỏa Liên',
            skillId: sid,
            damage: bDmg,
            tags: ['PHẢN ĐÒN'],
          });
        } else if (sid === 'pre_healing') {
          defender.preHealTicks = ap.effectValue || 2;
          defender.preHealPct = ap.healPct;
          defender.poisonUntil = 0;
          pushLog(defender.side, defender.name, `cài Dự Trị Liệu (${ap.healPct}% HP max × ${defender.preHealTicks} lượt, giải Độc).`, {
            skillName: 'Dự Trị Liệu',
            skillId: sid,
            tags: ['HỒI MÁU'],
          });
        }
      }
    }

    // Pet reactive hooks when player attacks (Blood Curse melee lifesteal)
    if (attacker.side === 'player' && dmgInt > 0 && playerPetLoadout && !isRanged && petSkillMap.para_blood_curse) {
      let heal = Math.round((dmgInt * petSkillMap.para_blood_curse.value) / 100);
      if (petSkillMap.para_puppeteer) {
        heal = Math.round(heal * Math.max(0.25, 1 - (petSkillMap.para_puppeteer.value * 5) / 100));
      }
      if (heal > 0) {
        attacker.hp = Math.min(attacker.maxHp, attacker.hp + heal);
        recordPetProc('para_blood_curse', 0, heal);
        if (heal >= 8) {
          pushLog('player', petSummary?.petName || 'Linh Thú', `Huyết Chú hút hồi ${heal} HP.`, {
            skillName: 'Huyết Chú',
            skillId: 'para_blood_curse',
            heal,
            tags: ['LINH THÚ'],
          });
          pushCallout('player', 'Huyết Chú', `+${heal}`, 'heal', 'para_blood_curse', 'pet');
        }
      }
    }

    // Pet reactive hooks when player is hit
    if (defender.side === 'player' && dmgInt > 0 && playerPetLoadout && petSummary) {
      const aidBoost = getPetAidBoost();
      const healFactor = petSkillMap.para_puppeteer
        ? Math.max(0.25, 1 - (petSkillMap.para_puppeteer.value * 5) / 100)
        : 1;

      if (petBlockedHit && (petSkillMap.aid_counter || petSkillMap.para_inviolable) && defender.hp > 0) {
        const ctrChance =
          (petSkillMap.aid_counter?.procChance || 0) +
          (petSkillMap.para_inviolable?.value || 0) +
          aidBoost * 0.4;
        if (Math.random() * 100 < Math.min(60, ctrChance)) {
          const pct = petSkillMap.aid_counter?.value || 50;
          const cDmg = Math.max(
            rules.minDamageFlat,
            Math.round(rollBaseAtk(defender.config.stats.atkMin, defender.config.stats.atkMax) * (pct / 100))
          );
          attacker.hp = Math.max(0, attacker.hp - cDmg);
          defender.damageDealt += cDmg;
          recordPetProc(petSkillMap.aid_counter ? 'aid_counter' : 'para_inviolable', cDmg, 0, cDmg);
          pushLog('player', petSummary.petName, `phản kích gây ${cDmg} sát thương lên ${attacker.name}.`, {
            skillName: 'Phản Kích',
            skillId: 'aid_counter',
            damage: cDmg,
            tags: ['LINH THÚ'],
          });
          pushCallout('player', 'Phản Kích', `PHẢN ${cDmg}`, 'damage', 'aid_counter', 'pet');
        }
      } else if (!petBlockedHit && petSkillMap.para_inviolable && defender.hp > 0) {
        if (Math.random() * 100 < Math.min(35, petSkillMap.para_inviolable.value)) {
          const cDmg = Math.max(
            rules.minDamageFlat,
            Math.round(rollBaseAtk(defender.config.stats.atkMin, defender.config.stats.atkMax) * 0.45)
          );
          attacker.hp = Math.max(0, attacker.hp - cDmg);
          defender.damageDealt += cDmg;
          recordPetProc('para_inviolable', cDmg, 0, cDmg);
          pushLog('player', petSummary.petName, `Bất Khả Xâm Phạm phản công ${cDmg} sát thương lên ${attacker.name}.`, {
            skillName: 'Bất Khả Xâm Phạm',
            skillId: 'para_inviolable',
            damage: cDmg,
            tags: ['LINH THÚ'],
          });
          pushCallout('player', 'Bất Khả Xâm Phạm', `PHẢN ${cDmg}`, 'damage', 'para_inviolable', 'pet');
        }
      }

      if (petSkillMap.para_spine_prot && !isRanged && defender.hp > 0) {
        const ref = Math.max(1, Math.round((dmgInt * petSkillMap.para_spine_prot.value) / 100));
        attacker.hp = Math.max(0, attacker.hp - ref);
        defender.damageDealt += ref;
        recordPetProc('para_spine_prot', ref, 0, ref);
        if (ref >= 8) {
          pushLog('player', petSummary.petName, `Gai Giáp phản lại ${ref} sát thương.`, {
            skillName: 'Gai Giáp',
            skillId: 'para_spine_prot',
            damage: ref,
            tags: ['LINH THÚ'],
          });
          pushCallout('player', 'Gai Giáp', `GAI ${ref}`, 'block', 'para_spine_prot', 'pet');
        }
      }

      if (petSkillMap.aid_hp_restore && defender.hp > 0) {
        const chance = Math.min(45, petSkillMap.aid_hp_restore.procChance + aidBoost);
        if (Math.random() * 100 < chance) {
          const heal = Math.round(((defender.maxHp * petSkillMap.aid_hp_restore.value) / 100) * healFactor);
          defender.hp = Math.min(defender.maxHp, defender.hp + heal);
          recordPetProc('aid_hp_restore', 0, heal);
          pushLog('player', petSummary.petName, `Hồi Huyết phục hồi ${heal} HP cho chủ.`, {
            skillName: 'Hồi Huyết',
            skillId: 'aid_hp_restore',
            heal,
            tags: ['LINH THÚ'],
          });
          pushCallout('player', 'Hồi Huyết', `+${heal}`, 'heal', 'aid_hp_restore', 'pet');
        }
      }

      if (petSkillMap.para_photosynthesis && petPhotoProcs < 3 && defender.hp > 0) {
        if (Math.random() * 100 < (petSkillMap.para_photosynthesis.procChance || 20)) {
          petPhotoProcs += 1;
          const heal = Math.round(((defender.maxHp * petSkillMap.para_photosynthesis.value) / 100) * healFactor);
          defender.hp = Math.min(defender.maxHp, defender.hp + heal);
          recordPetProc('para_photosynthesis', 0, heal);
          pushLog('player', petSummary.petName, `Quang Hợp hồi phục ${heal} HP.`, {
            skillName: 'Quang Hợp',
            skillId: 'para_photosynthesis',
            heal,
            tags: ['LINH THÚ'],
          });
          pushCallout('player', 'Quang Hợp', `+${heal}`, 'heal', 'para_photosynthesis', 'pet');
        }
      }

      if (petSkillMap.para_momentary_rec && petMomentaryProcs < 2 && defender.hp > 0) {
        if (Math.random() * 100 < 14) {
          petMomentaryProcs += 1;
          const heal = Math.round((dmgInt + (defender.maxHp * petSkillMap.para_momentary_rec.value) / 100) * healFactor);
          defender.hp = Math.min(defender.maxHp, defender.hp + heal);
          petPollenAtkPenaltyPct = Math.min(35, petPollenAtkPenaltyPct + 3);
          recordPetProc('para_momentary_rec', 0, heal);
          pushLog('player', petSummary.petName, `Hồi Tức tức thời phục hồi ${heal} HP.`, {
            skillName: 'Hồi Tức',
            skillId: 'para_momentary_rec',
            heal,
            tags: ['LINH THÚ'],
          });
          pushCallout('player', 'Hồi Tức', `+${heal}`, 'heal', 'para_momentary_rec', 'pet');
        }
      }

      if (petSkillMap.para_sacrifice && !petSacrificeUsed && defender.hp > 0 && defender.hp < defender.maxHp * 0.2) {
        petSacrificeUsed = true;
        const heal = Math.round(((defender.maxHp * petSkillMap.para_sacrifice.value) / 100) * healFactor);
        defender.hp = Math.min(defender.maxHp, defender.hp + heal);
        recordPetProc('para_sacrifice', 0, heal);
        pushLog('player', petSummary.petName, `Hiến Tế hào quang hồi ${heal} HP khi nguy kịch!`, {
          skillName: 'Hiến Tế',
          skillId: 'para_sacrifice',
          heal,
          tags: ['LINH THÚ'],
        });
        pushCallout('player', 'Hiến Tế', `+${heal}`, 'heal', 'para_sacrifice', 'pet');
      }
    }

    return dmgInt;
  };

  const executeTurn = (actor: ActiveFighterState, target: ActiveFighterState) => {
    // 0. Check Detonating Clay expiry before/at turn
    if (target.clayUntil > 0 && now >= target.clayUntil) {
      const boom = Math.round((target.clayAccumulatedDmg * target.clayDetonatePct) / 100);
      target.clayUntil = 0;
      target.clayStartedAt = 0;
      target.clayAccumulatedDmg = 0;
      if (boom > 0) {
        target.hp = Math.max(0, target.hp - boom);
        const caster = target.clayCasterSide === 'player' ? player : enemy;
        caster.damageDealt += boom;
        if (caster.skillStats.detonating_clay) caster.skillStats.detonating_clay.damage += boom;
        pushLog(caster.side, caster.name, `Đất Sét Nổ phát nổ gây ${boom} sát thương tích lũy!`, {
          skillName: 'Đất Sét Nổ',
          skillId: 'detonating_clay',
          damage: boom,
          tags: ['NỔ'],
        });
        pushCallout(caster.side, 'Đất Sét Nổ', `${boom}!`, 'crit', 'detonating_clay', 'reactive');
        if (checkBattleEnd()) return;
      }
    }

    // 1. Apply DoTs BEFORE acting (Burn 3% HP max, Poison 3% HP max, Amaterasu burn, Death Mirage, Pre-Heal, Regen)
    if (actor.burnUntil > now) {
      const burn = Math.round(actor.maxHp * 0.03);
      actor.hp = Math.max(0, actor.hp - burn);
      pushLog(actor.side, actor.name, `chịu ${burn} sát thương Bỏng trước lượt.`, { tags: ['BỎNG'], damage: burn });
      pushCallout(actor.side, 'Bỏng', `-${burn}`, 'status', undefined, 'status');
    }
    if (actor.poisonUntil > now) {
      const poi = Math.round(actor.maxHp * 0.03);
      actor.hp = Math.max(0, actor.hp - poi);
      pushLog(actor.side, actor.name, `chịu ${poi} sát thương Độc trước lượt.`, { tags: ['ĐỘC'], damage: poi });
    }
    if (actor.amaterasuTurns > 0) {
      actor.amaterasuTurns -= 1;
      const aDmg = Math.round(actor.amaterasuBurnDmg);
      actor.hp = Math.max(0, actor.hp - aDmg);
      pushLog(actor.side, actor.name, `chịu ${aDmg} hắc hỏa Thiên Chiếu (không thể xóa).`, { tags: ['BỎNG'], damage: aDmg });
    }
    if (actor.deathMirageActive) {
      const hpDrain = Math.round((actor.maxHp * actor.deathMirageHpPct) / 100);
      const mpDrain = Math.round((actor.maxChakra * actor.deathMirageChakraPct) / 100);
      actor.hp = Math.max(0, actor.hp - hpDrain);
      actor.chakra = Math.max(0, actor.chakra - mpDrain);
      pushLog(actor.side, actor.name, `Tử Vong Huyễn Cảnh rút ${hpDrain} HP & ${mpDrain} Chakra.`, { tags: ['ẢO ẢNH'], damage: hpDrain });
    }
    if (actor.preHealTicks > 0 && actor.hp > 0) {
      actor.preHealTicks -= 1;
      const h = Math.round((actor.maxHp * actor.preHealPct) / 100);
      actor.hp = Math.min(actor.maxHp, actor.hp + h);
      pushLog(actor.side, actor.name, `Dự Trị Liệu hồi ${h} HP.`, { tags: ['HỒI MÁU'], heal: h });
    }
    if (actor.config.stats.regenPerAction > 0 && actor.hp > 0) {
      actor.hp = Math.min(actor.maxHp, actor.hp + actor.config.stats.regenPerAction);
    }
    if ((actor.config.stats.manaRegenPerAction || 0) > 0 && actor.hp > 0) {
      actor.chakra = Math.min(actor.maxChakra, actor.chakra + (actor.config.stats.manaRegenPerAction || 0));
    }

    // 1b. Core ENEMIES.md start-of-turn hooks (passive HP regen, burn/poison DoT, shield expiry, mana regen 8% + passive)
    if (actor.coreRegenPct > 0 && actor.hp > 0) {
      const reg = Math.round((actor.maxHp * actor.coreRegenPct) / 100);
      actor.hp = Math.min(actor.maxHp, actor.hp + reg);
      if (reg > 0) {
        pushLog(actor.side, actor.name, `Sinh Cơ hồi ${reg} HP.`, { tags: ['HỒI MÁU'], heal: reg });
      }
    }
    if (actor.coreBurn && actor.coreBurn.turns > 0) {
      const dmg = Math.round((actor.maxHp * actor.coreBurn.value) / 100);
      const res = applyShieldedDamage(actor, dmg);
      pushLog(actor.side, actor.name, `chịu ${res.total} sát thương Thiêu đốt trước lượt.`, { tags: ['BỎNG'], damage: res.total });
      pushCallout(actor.side, 'Thiêu đốt', `-${res.total}`, 'status', undefined, 'status');
      actor.coreBurn.turns -= 1;
      if (actor.coreBurn.turns <= 0) actor.coreBurn = null;
    }
    if (actor.corePoison && actor.corePoison.turns > 0) {
      const dmg = Math.round((actor.maxHp * actor.corePoison.value) / 100);
      const res = applyShieldedDamage(actor, dmg);
      pushLog(actor.side, actor.name, `chịu ${res.total} sát thương Trúng độc trước lượt.`, { tags: ['ĐỘC'], damage: res.total });
      pushCallout(actor.side, 'Trúng độc', `-${res.total}`, 'status', undefined, 'status');
      actor.corePoison.turns -= 1;
      if (actor.corePoison.turns <= 0) actor.corePoison = null;
    }
    if (actor.coreShieldTurns > 0) {
      actor.coreShieldTurns -= 1;
      if (actor.coreShieldTurns <= 0) {
        actor.coreShield = 0;
        actor.coreShieldTurns = 0;
      }
    }
    if (actor.isCoreEnemy) {
      const manaGain = (actor.maxChakra * (CORE_MANA_REGEN_TURN_PCT + actor.coreManaRegenPct)) / 100;
      actor.chakra = Math.min(actor.maxChakra, actor.chakra + manaGain);
    }

    if (checkBattleEnd()) return;

    // 2. Check shared Dark Cloud (Flying Thunder God) tick — authentic Pockie Ninja rule:
    // Attacks both sides every turn; shifts to the opposite side on each turn, or randomly (50/50) if both fighters own it.
    const playerCloudActive = player.darkCloudOwned && (player.darkCloudMaxCharges <= 0 || player.darkCloudCharges > 0);
    const enemyCloudActive = enemy.darkCloudOwned && (enemy.darkCloudMaxCharges <= 0 || enemy.darkCloudCharges > 0);
    if (playerCloudActive || enemyCloudActive) {
      const bothOwnCloud = playerCloudActive && enemyCloudActive;
      const singleOwner = playerCloudActive ? player : enemy;
      const victim = bothOwnCloud ? (Math.random() < 0.5 ? player : enemy) : target;
      const cloudHpPct = bothOwnCloud
        ? Math.max(player.darkCloudHpPct, enemy.darkCloudHpPct)
        : singleOwner.darkCloudHpPct;
      const logOwner = bothOwnCloud ? actor : singleOwner;

      let cloudDmg = Math.round((victim.maxHp * cloudHpPct) / 100);
      const cloudTags = ['HẮC VÂN'];
      if (victim.prayerUntil > now) {
        cloudDmg = 0;
        cloudTags.push('BẤT TỬ');
      } else if (victim.staticFieldPoints > 0) {
        victim.staticFieldPoints -= 1;
        cloudDmg = Math.round(cloudDmg * (1 - victim.staticFieldMitigationPct / 100));
        cloudTags.push('KHIÊN');
      }
      if (cloudDmg > 0) {
        victim.hp = Math.max(0, victim.hp - cloudDmg);
        const creditOwner = bothOwnCloud ? (victim === player ? enemy : player) : singleOwner;
        if (victim !== creditOwner) {
          creditOwner.damageDealt += cloudDmg;
          creditOwner.skillStats.flying_thunder_god.damage += cloudDmg;
        }
      }
      victim.stunUntil = 0;
      victim.sexyUntil = 0;
      if (victim.config.slots.includes('static_field') && victim.staticFieldPoints < (getParams('static_field').maxStacks || 3)) {
        victim.staticFieldPoints += 1;
      }
      if (bothOwnCloud) {
        if (player.darkCloudMaxCharges > 0) player.darkCloudCharges -= 1;
        if (enemy.darkCloudMaxCharges > 0) enemy.darkCloudCharges -= 1;
      } else if (singleOwner.darkCloudMaxCharges > 0) {
        singleOwner.darkCloudCharges -= 1;
      }
      pushLog(logOwner.side, logOwner.name, `Hắc Vân giáng sét ${cloudDmg} dmg lên ${victim.name}.`, {
        targetSide: victim.side,
        skillName: 'Phi Lôi Thần',
        skillId: 'flying_thunder_god',
        damage: cloudDmg,
        tags: cloudTags,
      });
      pushCallout(
        logOwner.side,
        'Phi Lôi Thần',
        cloudDmg > 0 ? `-${cloudDmg}` : '0',
        cloudDmg === 0 ? 'block' : 'damage',
        'flying_thunder_god',
        'additional',
        undefined,
        victim.side
      );
      if (checkBattleEnd()) return;
    }

    // 3. Stun / Sexy Technique skip turn check (including core stun)
    if (actor.stunUntil > now || actor.sexyUntil > now || actor.coreStunTurns > 0) {
      const why = actor.coreStunTurns > 0 ? 'Choáng' : actor.stunUntil > now ? 'Choáng' : 'Mị Hoặc';
      if (actor.coreStunTurns > 0) actor.coreStunTurns -= 1;
      pushLog(actor.side, actor.name, `bị ${why}, bỏ qua lượt hành động.`, { tags: [why.toUpperCase()] });
      pushDebug(`[${now.toFixed(1)}s] ${actor.side === 'player' ? 'TA' : 'ĐỊCH'} ${actor.name}: BỎ LƯỢT vì ${why}`);
      endCoreTurn(actor);
      actor.nextActionTime = now + getCurrentInterval(actor, now);
      return;
    }

    // 4. Before-enemy-moves reactive skills on target (order-independent: all roll regardless of slot)
    const targetSealed = target.fiveElementSealUntil > now;
    let interruptedByWaterfall = false;
    for (const sid of target.config.slots) {
      if (!sid) continue;
      const tSkill = SKILL_MAP[sid];
      if (!tSkill || tSkill.trigger !== 'before_enemy_moves') continue;
      const tp = getParams(sid);
      if (!canUseSkill(target, tSkill, tp, now, rules, targetSealed)) continue;
      if (Math.random() * 100 >= tp.procChance) continue;

      if (sid === 'giant_waterfall') {
        const hasDebuff =
          target.burnUntil > now ||
          target.poisonUntil > now ||
          target.drunk ||
          target.mudRiverUntil > now ||
          target.deadDemonSealUntil > now;
        if (!hasDebuff) continue;
        if (!spendChakra(target, tSkill, tp, (m, t) => pushLog(target.side, target.name, m, { tags: t }), now)) continue;
        actor.stunUntil = now + tp.durationSec;
        target.burnUntil = 0; // Water removes burn
        target.skillUses[sid] = (target.skillUses[sid] || 0) + 1;
        target.skillLastUsedAt[sid] = now;
        target.skillStats[sid].procs += 1;
        pushLog(target.side, target.name, `Đại Bộc Bố ngắt đòn và làm Choáng ${actor.name} ${tp.durationSec}s!`, {
          skillName: tSkill.viName,
          skillId: sid,
          tags: ['CHOÁNG'],
        });
        interruptedByWaterfall = true;
      } else if (sid === 'great_mud_river') {
        if (!spendChakra(target, tSkill, tp, (m, t) => pushLog(target.side, target.name, m, { tags: t }), now)) continue;
        actor.mudRiverUntil = now + tp.durationSec;
        target.skillUses[sid] = (target.skillUses[sid] || 0) + 1;
        target.skillLastUsedAt[sid] = now;
        target.skillStats[sid].procs += 1;
        pushLog(target.side, target.name, `Thổ Lưu Hà làm chậm ${actor.name} trong ${tp.durationSec}s.`, {
          skillName: tSkill.viName,
          skillId: sid,
          tags: ['CHẬM'],
        });
      } else if (sid === 'earth_prison') {
        if (!spendChakra(target, tSkill, tp, (m, t) => pushLog(target.side, target.name, m, { tags: t }), now)) continue;
        const drain = Math.round((actor.maxChakra * tp.chakraPctDmg) / 100);
        actor.chakra = Math.max(0, actor.chakra - drain);
        target.chakra = Math.min(target.maxChakra, target.chakra + drain);
        if (actor.earthPrisonStacks < (tp.maxStacks || 3)) {
          actor.earthPrisonStacks += 1;
          actor.earthPrisonArmorLoss += tp.effectValue || 60;
        }
        target.skillLastUsedAt[sid] = now;
        target.skillStats[sid].procs += 1;
        pushLog(target.side, target.name, `Thổ Lao hút ${drain} Chakra và giảm ${tp.effectValue} giáp của ${actor.name}.`, {
          skillName: tSkill.viName,
          skillId: sid,
          tags: ['PHÁ GIÁP'],
        });
      } else if (sid === 'static_field') {
        if (target.staticFieldPoints >= (tp.maxStacks || 3)) continue;
        if (!spendChakra(target, tSkill, tp, (m, t) => pushLog(target.side, target.name, m, { tags: t }), now)) continue;
        target.staticFieldPoints = Math.min(tp.maxStacks || 3, target.staticFieldPoints + 2);
        target.staticFieldMitigationPct = tp.effectValue || 55;
        target.skillLastUsedAt[sid] = now;
        target.skillStats[sid].procs += 1;
        pushLog(target.side, target.name, `tạo Lôi Từ Thuẫn (${target.staticFieldPoints} điểm, giảm ${target.staticFieldMitigationPct}% dmg).`, {
          skillName: tSkill.viName,
          skillId: sid,
          tags: ['KHIÊN'],
        });
      }
    }

    if (interruptedByWaterfall) {
      pushDebug(`[${now.toFixed(1)}s] ${actor.side === 'player' ? 'TA' : 'ĐỊCH'} ${actor.name}: BỊ NGẮT ĐÒN bởi Đại Bộc Bố`);
      actor.nextActionTime = now + getCurrentInterval(actor, now);
      return;
    }

    actor.actionsTaken += 1;
    const actorSealed = actor.fiveElementSealUntil > now;

    // 5. Before-action skills (Bloodboil, Detonating Clay, Quickstep, Snared, Tailed Beast Heart)
    for (const sid of actor.config.slots) {
      if (!sid) continue;
      const bSkill = SKILL_MAP[sid];
      if (!bSkill || bSkill.trigger !== 'before_action') continue;
      const bp = getParams(sid);
      if (!canUseSkill(actor, bSkill, bp, now, rules, actorSealed)) continue;
      if (Math.random() * 100 >= bp.procChance) continue;

      if (sid === 'bloodboil') {
        if (!spendChakra(actor, bSkill, bp, (m, t) => pushLog(actor.side, actor.name, m, { tags: t }), now)) continue;
        actor.bloodboilUntil = now + bp.durationSec;
        actor.skillUses[sid] = 1;
        actor.skillStats[sid].procs += 1;
        pushLog(actor.side, actor.name, `mở Phần Huyết Quyết (+tỉ lệ xuất chiêu ${bp.durationSec}s).`, {
          skillName: bSkill.viName,
          skillId: sid,
          tags: ['BUFF'],
        });
      } else if (sid === 'detonating_clay') {
        if (!spendChakra(actor, bSkill, bp, (m, t) => pushLog(actor.side, actor.name, m, { tags: t }), now)) continue;
        target.clayStartedAt = now;
        target.clayUntil = now + bp.durationSec;
        target.clayAccumulatedDmg = 0;
        target.clayDetonatePct = bp.effectValue || 65;
        target.clayCasterSide = actor.side;
        actor.skillUses[sid] = 1;
        actor.skillStats[sid].procs += 1;
        pushLog(actor.side, actor.name, `bọc Đất Sét Nổ lên ${target.name} (nổ ${target.clayDetonatePct}% sau ${bp.durationSec}s).`, {
          skillName: bSkill.viName,
          skillId: sid,
          tags: ['HẸN NỔ'],
        });
      } else if (sid === 'quickstep') {
        if (!spendChakra(actor, bSkill, bp, (m, t) => pushLog(actor.side, actor.name, m, { tags: t }), now)) continue;
        actor.skillStats[sid].procs += 1;
        applyDamage(actor, target, bSkill, bp.dmgPct / 100, true, false);
        if (checkBattleEnd()) return;
      } else if (sid === 'snared') {
        if (!spendChakra(actor, bSkill, bp, (m, t) => pushLog(actor.side, actor.name, m, { tags: t }), now)) continue;
        target.snaredDodgePenalty = bp.effectValue || 8;
        actor.skillStats[sid].procs += 1;
        pushLog(actor.side, actor.name, `giăng Cạm Bẫy (-${target.snaredDodgePenalty}% Né của ${target.name} 1 lượt).`, {
          skillName: bSkill.viName,
          skillId: sid,
          tags: ['DEBUFF'],
        });
      } else if (sid === 'tailed_beast_heart') {
        const hasCleanable =
          actor.burnUntil > now || actor.poisonUntil > now || actor.mudRiverUntil > now || actor.deathMirageActive;
        if (!hasCleanable) continue;
        actor.burnUntil = 0;
        actor.poisonUntil = 0;
        actor.mudRiverUntil = 0;
        actor.deathMirageActive = false;
        actor.skillLastUsedAt[sid] = now;
        actor.skillStats[sid].procs += 1;
        pushLog(actor.side, actor.name, `Vĩ Thú Chi Tâm xóa 1 hiệu ứng bất lợi.`, {
          skillName: bSkill.viName,
          skillId: sid,
          tags: ['GIẢI TRỪ'],
        });
      }
    }

    // 5b. Core ENEMIES.md dedicated turn path (flat manaCost, 8%/+4% mana regen, 10 status effects, seal)
    if (actor.isCoreEnemy) {
      const sideLabel = actor.side === 'player' ? 'TA' : 'ĐỊCH';
      pushDebug(`[${now.toFixed(1)}s] CORE ${sideLabel} (${actor.name}) #${actor.actionsTaken} HP=${actor.hp}/${actor.maxHp} MP=${actor.chakra.toFixed(0)}/${actor.maxChakra} shield=${actor.coreShield} seal=${actor.coreSealTurns}`);
      let acted = false;
      if (actor.coreSealTurns <= 0) {
        for (let idx = 0; idx < actor.coreEnemySkillIds.length; idx++) {
          const sid = actor.coreEnemySkillIds[idx];
          const def = CORE_ENEMY_SKILLS[sid];
          if (!def || def.trigger !== 'active') continue;
          const lastAt = actor.skillLastUsedAt[sid];
          const onCd = def.cooldown > 0 && lastAt !== undefined && now - lastAt < def.cooldown;
          if (onCd || actor.chakra < def.manaCost) {
            pushDebug(`  Ô${idx + 1} ${def.name}: KHÔNG THỂ DÙNG [${onCd ? 'CD' : `THIẾU_MP(${actor.chakra.toFixed(0)}/${def.manaCost})`}]`);
            continue;
          }
          if (actor.skillStats[sid]) actor.skillStats[sid].attempts += 1;
          const roll = Math.random() * 100;
          if (roll >= def.procChance) {
            pushDebug(`  Ô${idx + 1} ${def.name}: roll=${roll.toFixed(1)} vs ${def.procChance}% -> TRƯỢT`);
            continue;
          }
          actor.chakra = Math.max(0, actor.chakra - def.manaCost);
          actor.skillUses[sid] = (actor.skillUses[sid] || 0) + 1;
          actor.skillLastUsedAt[sid] = now;
          if (actor.skillStats[sid]) actor.skillStats[sid].procs += 1;
          pushDebug(`  => CHỌN RA CHIÊU CORE Ô${idx + 1} ${def.name} (còn MP=${actor.chakra.toFixed(0)})`);

          const dodgesBefore = target.dodges;
          const shim = makeCoreSkillShim(def);
          const dealt = applyDamage(actor, target, shim, (def.dmgPct || 100) / 100, false, Boolean(shim.isRanged));
          const hit = target.dodges === dodgesBefore;
          applyCoreEnemyEffect(def, actor, target, dealt, hit);
          acted = true;
          break;
        }
      }
      if (!acted) {
        applyDamage(actor, target, null, 1.0, false, false);
        // Normal attack grants an extra +4% max mana regen
        actor.chakra = Math.min(actor.maxChakra, actor.chakra + (actor.maxChakra * CORE_MANA_REGEN_NORMAL_ATK_PCT) / 100);
      }
      endCoreTurn(actor);
      if (checkBattleEnd()) return;
      actor.nextActionTime = now + getCurrentInterval(actor, now);
      return;
    }

    // 6. Main active skill check — INDEPENDENT probability roll for ALL eligible slots (1..6).
    //    If multiple skills succeed, lowest slot order (1 < 2 < ... < 6) takes priority.
    //    Non-selected winning skills do NOT consume chakra, cooldown, or maxUses.
    //    If none succeed (or all slots are empty), perform a basic attack.
    const bloodboilBoost = actor.bloodboilUntil > now ? 10 : 0;
    const activeCandidates: { idx: number; sid: string; skill: SkillDefinition; p: TunableSkillParams }[] = [];
    const sideLabel = actor.side === 'player' ? 'TA' : 'ĐỊCH';
    pushDebug(`[${now.toFixed(1)}s] TURN ${sideLabel} (${actor.name}) #${actor.actionsTaken} HP=${actor.hp}/${actor.maxHp} MP=${actor.chakra}/${actor.maxChakra} sealed=${actorSealed} bb=${bloodboilBoost}%`);
    if (actor.coreSealTurns > 0) {
      pushDebug(`  Bị Phong Ấn (${actor.coreSealTurns} lượt) -> buộc đánh thường`);
    }
    for (let idx = 0; idx < actor.config.slots.length && actor.coreSealTurns <= 0; idx++) {
      const sid = actor.config.slots[idx];
      if (!sid) continue;
      const skill = SKILL_MAP[sid];
      if (!skill || (skill.trigger !== 'by_yourself' && skill.trigger !== 'auto')) continue;
      const p = getParams(sid);
      if (!canUseSkill(actor, skill, p, now, rules, actorSealed)) {
        if (enableDebug) {
          const uses = actor.skillUses[sid] || 0;
          const lastAt = actor.skillLastUsedAt[sid];
          const cost = Math.round(((actor.maxChakra * p.chakraCostPct) / 100) * actor.trigramChakraMult);
          const reasons: string[] = [];
          if (skill.lockedByDefault && !rules.allowLockedSkills) reasons.push('KHÓA');
          if (actorSealed && skill.isFiveElement) reasons.push('PHONG_ẤN');
          if (p.maxUses > 0 && uses >= p.maxUses) reasons.push(`HẾT_LƯỢT(${uses}/${p.maxUses})`);
          if (p.cooldownSec > 0 && lastAt !== undefined && now - lastAt < p.cooldownSec) {
            reasons.push(`CD_CÒN_${(p.cooldownSec - (now - lastAt)).toFixed(1)}s`);
          }
          if (p.chakraCostPct > 0 && actor.chakra < cost) reasons.push(`THIẾU_MP(${actor.chakra}/${cost})`);
          pushDebug(`  Ô${idx + 1} ${skill.viName}: KHÔNG THỂ DÙNG [${reasons.join(', ')}]`);
        }
        continue;
      }
      actor.skillStats[sid].attempts += 1;
      const spiritBonus = actor.config.skillProcBonusPct || 0;
      const effectiveProc = Math.min(
        spiritBonus > 0 ? 95 : 100,
        p.procChance + bloodboilBoost + spiritBonus
      );
      const roll = Math.random() * 100;
      const passed = roll < effectiveProc;
      pushDebug(
        `  Ô${idx + 1} ${skill.viName}: roll=${roll.toFixed(1)} vs ${effectiveProc}% (base=${p.procChance}%+bb=${bloodboilBoost}%+sp=${spiritBonus}%) -> ${passed ? 'TRÚNG' : 'TRƯỢT'}`
      );
      if (passed) {
        activeCandidates.push({ idx, sid, skill, p });
      }
    }

    let castedMain: SkillDefinition | null = null;
    const divineMarkVal = actor.side === 'player' ? petSkillMap.para_divine_mark?.value || 0 : 0;
    for (const candidate of activeCandidates) {
      const { idx, sid, skill, p } = candidate;
      if (!spendChakra(actor, skill, p, (m, t) => pushLog(actor.side, actor.name, m, { tags: t }), now, divineMarkVal)) {
        pushDebug(`  Ô${idx + 1} ${skill.viName}: THẤT BẠI ở bước trừ Chakra`);
        continue;
      }

      if (skill.isChakraSkill && actor.deathMirageActive) {
        actor.deathMirageActive = false;
      }

      castedMain = skill;
      actor.skillUses[sid] = (actor.skillUses[sid] || 0) + 1;
      actor.skillLastUsedAt[sid] = now;
      actor.skillStats[sid].procs += 1;
      pushDebug(
        `  => CHỌN RA CHIÊU Ô${idx + 1} ${skill.viName} (uses=${actor.skillUses[sid]}/${p.maxUses || '∞'}, cd=${p.cooldownSec}s, còn MP=${actor.chakra})`
      );

      if (sid === 'fireball') {
        const dealt = applyDamage(actor, target, skill, p.dmgPct / 100, false, true);
        if (dealt > 0 && target.drunk && !target.mistHideActive) {
          target.burnUntil = Math.max(target.burnUntil, now) + (target.burnUntil > now ? 1 : p.durationSec || 12);
        }
      } else if (sid === 'crystal_blade') {
        applyDamage(actor, target, skill, p.dmgPct / 100, false, false);
        target.crystalFrozenUntil = now + p.durationSec;
        target.bloodboilUntil = 0; // Nullifies Bloodboil
        target.burnUntil = 0; // Water removes Burn
      } else if (sid === 'chidori') {
        applyDamage(actor, target, skill, p.dmgPct / 100, false, false);
        target.stunUntil = 0;
        target.sexyUntil = 0;
        target.nextActionTime += p.durationSec;
      } else if (sid === 'rasengan') {
        const dealt = applyDamage(actor, target, skill, p.dmgPct / 100, false, false);
        if (dealt > 0) {
          const rec = Math.round((dealt * (p.effectValue || 25)) / 100);
          actor.hp = Math.max(1, actor.hp - rec);
          pushLog(actor.side, actor.name, `Loa Toàn Hoàn dội ${rec} phản lực.`, { tags: ['PHẢN LỰC'] });
        }
      } else if (sid === 'lotus_skill') {
        applyDamage(actor, target, skill, p.dmgPct / 100, false, false);
        actor.lotusWeakUntil = now + p.durationSec;
        actor.lotusBlockPenalty = p.effectValue || 20;
      } else if (sid === 'great_strength') {
        applyDamage(actor, target, skill, p.dmgPct / 100, false, false, p.hpPctDmg);
        target.stunUntil = now + p.durationSec;
        target.stunBlocksRebirth = true;
      } else if (sid === 'eight_trigram_palm') {
        applyDamage(actor, target, skill, p.dmgPct / 100, false, false);
        target.trigramChakraMult = (p.effectValue || 160) / 100;
      } else if (sid === 'bomb') {
        const kickChance = Math.min(75, (p.effectValue || 25) + actor.actionsTaken * 2.5);
        if (Math.random() * 100 < kickChance) {
          pushLog(target.side, target.name, `đá trả Bạo Viêm Châu ngược lại ${actor.name}!`, {
            skillName: 'Bạo Viêm Châu',
            skillId: sid,
            tags: ['ĐÁ TRẢ'],
          });
          applyDamage(actor, actor, skill, p.dmgPct / 100, false, true);
        } else {
          applyDamage(actor, target, skill, p.dmgPct / 100, false, true);
        }
      } else if (sid === 'five_element_seal') {
        applyDamage(actor, target, skill, p.dmgPct / 100, false, false);
        const dur = target.cursedSealActive ? p.durationSec * 0.5 : p.durationSec;
        target.fiveElementSealUntil = now + dur;
      } else if (sid === 'dead_demon_seal') {
        applyDamage(actor, target, skill, p.dmgPct / 100, false, false);
        const dur = target.cursedSealActive ? p.durationSec * 0.5 : p.durationSec;
        target.deadDemonSealUntil = now + dur;
        target.deadDemonSealPct = p.effectValue || 45;
      } else if (sid === 'assasinate') {
        const dealt = applyDamage(actor, target, skill, p.dmgPct / 100, false, false);
        if (dealt > 0) {
          let heal = Math.round((dealt * (p.effectValue || 35)) / 100);
          if (actor.deadDemonSealUntil > now) heal = Math.round(heal * 0.5);
          actor.hp = Math.min(actor.maxHp, actor.hp + heal);
          actor.skillStats[sid].heal += heal;
          target.drunk = false;
          target.poisonUntil = 0;
          target.burnUntil = 0;
          pushCallout(actor.side, 'Ám Sát', `+${heal}`, 'heal', 'assasinate', 'reactive');
        }
      } else if (sid === 'sexy_technique') {
        const hasBuff = target.bloodboilUntil > now || target.sunsetActive || target.mistHideActive || target.gatesOpen > 0;
        if (hasBuff) {
          target.sexyUntil = now + p.durationSec;
          pushLog(actor.side, actor.name, `Mị Hoặc Thuật khóa chân ${target.name} ${p.durationSec}s!`, {
            skillName: skill.viName,
            skillId: sid,
            tags: ['KHÓA CHÂN'],
          });
          pushCallout(actor.side, skill.viName, 'KHÓA CHÂN', 'status', sid, 'main', idx + 1);
        } else {
          applyDamage(actor, target, null, 1, false, false);
        }
      } else if (sid === 'chakra_blade') {
        applyDamage(actor, target, skill, p.dmgPct / 100, false, false);
        const mpCut = Math.round((actor.maxHp * p.chakraPctDmg) / 100);
        target.chakra = Math.max(0, target.chakra - mpCut);
      } else if (sid === 'amaterasu') {
        const dealt = applyDamage(actor, target, skill, p.dmgPct / 100, false, true);
        if (dealt > 0) {
          target.amaterasuStacks = Math.min(p.maxStacks || 3, target.amaterasuStacks + 1);
          target.amaterasuTurns = 2;
          target.amaterasuBurnDmg = (dealt * (p.effectValue || 30)) / 100;
        }
      } else if (sid === 'water_colliding_wave') {
        const pierce = Math.random() * 100 < (p.effectValue || 20);
        applyDamage(actor, target, skill, p.dmgPct / 100, false, true, 0, true, pierce ? p.effectValue || 20 : 0);
      }
      break;
    }

    // Fallback basic attack if all slots missed
    if (!castedMain) {
      applyDamage(actor, target, null, 1.0, false, false);
    }

    if (checkBattleEnd()) return;

    // 7. Additional attacks — INDEPENDENT probability roll across all slots, lowest order (1 < 2 < ... < 6) wins
    const additionalCandidates: { idx: number; sid: string; skill: SkillDefinition; p: TunableSkillParams }[] = [];
    for (let idx = 0; idx < actor.config.slots.length; idx++) {
      const sid = actor.config.slots[idx];
      if (!sid) continue;
      const eSkill = SKILL_MAP[sid];
      if (!eSkill || eSkill.trigger !== 'additional_attack') continue;
      const ep = getParams(sid);
      if (!canUseSkill(actor, eSkill, ep, now, rules, actorSealed)) continue;
      actor.skillStats[sid].attempts += 1;
      if (Math.random() * 100 < ep.procChance) {
        additionalCandidates.push({ idx, sid, skill: eSkill, p: ep });
      }
    }

    for (const candidate of additionalCandidates) {
      const { sid, skill: eSkill, p: ep } = candidate;
      if (!spendChakra(actor, eSkill, ep, (m, t) => pushLog(actor.side, actor.name, m, { tags: t }), now)) continue;
      actor.skillUses[sid] = (actor.skillUses[sid] || 0) + 1;
      actor.skillLastUsedAt[sid] = now;
      actor.skillStats[sid].procs += 1;

      if (sid === 'thunderfall') {
        applyDamage(actor, target, eSkill, ep.dmgPct / 100, true, true);
        target.stunUntil = 0;
        target.sexyUntil = 0;
        target.nextActionTime += ep.durationSec;
      } else if (sid === 'gale_palm') {
        applyDamage(actor, target, eSkill, ep.dmgPct / 100, true, false);
      } else if (sid === 'puppet') {
        applyDamage(actor, target, eSkill, ep.dmgPct / 100, true, true);
        target.poisonUntil = now + (ep.durationSec || 40);
      } else if (sid === 'death_mirage') {
        target.deathMirageActive = true;
        target.deathMirageHpPct = ep.hpPctDmg;
        target.deathMirageChakraPct = ep.chakraPctDmg;
        pushLog(actor.side, actor.name, `gieo Tử Vong Huyễn Cảnh lên ${target.name} (${ep.hpPctDmg}% HP & ${ep.chakraPctDmg}% Chakra/lượt).`, {
          skillName: eSkill.viName,
          skillId: sid,
          tags: ['ẢO ẢNH'],
        });
        pushCallout(actor.side, eSkill.viName, 'ẢO ẢNH', 'status', sid, 'additional', candidate.idx + 1);
      }
      if (checkBattleEnd()) return;
      break;
    }

    // 7b. Pet offensive assist skills after player attack
    if (actor.side === 'player' && playerPetLoadout && petSummary && !finished && target.hp > 0) {
      const aidBoost = getPetAidBoost();
      const fortuneBoost = petSkillMap.aid_fortune?.value || 0;
      const healFactor = petSkillMap.para_puppeteer
        ? Math.max(0.25, 1 - (petSkillMap.para_puppeteer.value * 5) / 100)
        : 1;
      const rollPetDmg = (pct: number) =>
        Math.max(
          rules.minDamageFlat,
          Math.round(rollBaseAtk(actor.config.stats.atkMin, actor.config.stats.atkMax) * (pct / 100))
        );

      if (petSkillMap.aid_attack) {
        const ch = Math.min(65, petSkillMap.aid_attack.procChance + aidBoost);
        if (Math.random() * 100 < ch) {
          const d = rollPetDmg(petSkillMap.aid_attack.value);
          target.hp = Math.max(0, target.hp - d);
          actor.damageDealt += d;
          recordPetProc('aid_attack', d);
          pushLog('player', petSummary.petName, `Trợ Công gây ${d} sát thương lên ${target.name}.`, {
            skillName: 'Trợ Công',
            skillId: 'aid_attack',
            damage: d,
            tags: ['LINH THÚ'],
          });
          pushCallout('enemy', 'Trợ Công', `-${d}`, 'damage', 'aid_attack', 'pet');
        }
      }
      if (petSkillMap.aid_combo && target.hp > 0) {
        const ch = Math.min(55, petSkillMap.aid_combo.procChance + aidBoost);
        if (Math.random() * 100 < ch) {
          const d = rollPetDmg(petSkillMap.aid_combo.value) * 2;
          target.hp = Math.max(0, target.hp - d);
          actor.damageDealt += d;
          recordPetProc('aid_combo', d);
          pushLog('player', petSummary.petName, `Liên Kích 2 đòn gây ${d} sát thương.`, {
            skillName: 'Liên Kích',
            skillId: 'aid_combo',
            damage: d,
            tags: ['LINH THÚ'],
          });
          pushCallout('enemy', 'Liên Kích', `-${d}!`, 'crit', 'aid_combo', 'pet');
        }
      }
      if (petSkillMap.aid_life_leech && target.hp > 0) {
        const ch = Math.min(55, petSkillMap.aid_life_leech.procChance + aidBoost);
        if (Math.random() * 100 < ch) {
          const d = rollPetDmg(petSkillMap.aid_life_leech.value);
          const h = Math.round(d * 0.5 * healFactor);
          target.hp = Math.max(0, target.hp - d);
          actor.hp = Math.min(actor.maxHp, actor.hp + h);
          actor.damageDealt += d;
          recordPetProc('aid_life_leech', d, h);
          pushLog('player', petSummary.petName, `Hút Huyết gây ${d} sát thương và hồi ${h} HP.`, {
            skillName: 'Hút Huyết',
            skillId: 'aid_life_leech',
            damage: d,
            heal: h,
            tags: ['LINH THÚ'],
          });
          pushCallout('enemy', 'Hút Huyết', `-${d}`, 'damage', 'aid_life_leech', 'pet');
          if (h > 0) pushCallout('player', 'Hút Huyết', `+${h}`, 'heal', 'aid_life_leech', 'pet');
        }
      }
      if (petSkillMap.aid_peck && target.hp > 0) {
        const ch = Math.min(55, petSkillMap.aid_peck.procChance + aidBoost);
        if (Math.random() * 100 < ch) {
          const d = Math.max(rules.minDamageFlat, Math.round((target.maxHp * petSkillMap.aid_peck.value) / 100));
          target.hp = Math.max(0, target.hp - d);
          actor.damageDealt += d;
          recordPetProc('aid_peck', d);
          pushLog('player', petSummary.petName, `Mổ Phá gây ${d} sát thương lên ${target.name}.`, {
            skillName: 'Mổ Phá',
            skillId: 'aid_peck',
            damage: d,
            tags: ['LINH THÚ'],
          });
          pushCallout('enemy', 'Mổ Phá', `-${d}`, 'damage', 'aid_peck', 'pet');
        }
      }
      if (petSkillMap.aid_bite && target.hp > 0) {
        const ch = Math.min(55, petSkillMap.aid_bite.procChance + aidBoost);
        if (Math.random() * 100 < ch) {
          const d = rollPetDmg(45);
          target.hp = Math.max(0, target.hp - d);
          actor.damageDealt += d;
          target.poisonUntil = Math.max(target.poisonUntil, now + 9);
          recordPetProc('aid_bite', d);
          pushLog('player', petSummary.petName, `Nọc Độc cắn gây ${d} sát thương & trúng độc 9s.`, {
            skillName: 'Nọc Độc',
            skillId: 'aid_bite',
            damage: d,
            tags: ['LINH THÚ'],
          });
          pushCallout('enemy', 'Nọc Độc', `-${d}`, 'damage', 'aid_bite', 'pet');
        }
      }
      if (petSkillMap.aid_rooted && target.hp > 0) {
        const ch = Math.min(45, petSkillMap.aid_rooted.procChance + aidBoost + fortuneBoost * 0.5);
        if (Math.random() * 100 < ch) {
          const d = rollPetDmg(petSkillMap.aid_rooted.value * 0.4);
          target.hp = Math.max(0, target.hp - d);
          actor.damageDealt += d;
          target.stunUntil = Math.max(target.stunUntil, now + 3);
          recordPetProc('aid_rooted', d);
          pushLog('player', petSummary.petName, `Triền Căn trói chân ${target.name} 3s.`, {
            skillName: 'Triền Căn',
            skillId: 'aid_rooted',
            damage: d,
            tags: ['LINH THÚ'],
          });
          pushCallout('enemy', 'Triền Căn', `-${d}`, 'damage', 'aid_rooted', 'pet');
        }
      }
      if (petSkillMap.aid_suppression && target.hp > 0) {
        const ch = Math.min(45, petSkillMap.aid_suppression.procChance + aidBoost + fortuneBoost * 0.5);
        if (Math.random() * 100 < ch) {
          const d = rollPetDmg(petSkillMap.aid_suppression.value * 0.4);
          target.hp = Math.max(0, target.hp - d);
          actor.damageDealt += d;
          target.stunUntil = Math.max(target.stunUntil, now + 3);
          recordPetProc('aid_suppression', d);
          pushLog('player', petSummary.petName, `Chấn Áp làm choáng ${target.name} 3s.`, {
            skillName: 'Chấn Áp',
            skillId: 'aid_suppression',
            damage: d,
            tags: ['LINH THÚ'],
          });
          pushCallout('enemy', 'Chấn Áp', `-${d}`, 'damage', 'aid_suppression', 'pet');
        }
      }
      if (petSkillMap.aid_icy_breath && target.hp > 0 && now - petIcyLastAt >= 30) {
        const ch = Math.min(55, petSkillMap.aid_icy_breath.procChance + aidBoost + fortuneBoost * 0.5);
        if (Math.random() * 100 < ch) {
          petIcyLastAt = now;
          const d = rollPetDmg(petSkillMap.aid_icy_breath.value * 0.45);
          target.hp = Math.max(0, target.hp - d);
          actor.damageDealt += d;
          target.stunUntil = Math.max(target.stunUntil, now + 3);
          recordPetProc('aid_icy_breath', d);
          pushLog('player', petSummary.petName, `Hàn Tức đóng băng ${target.name} 3s!`, {
            skillName: 'Hàn Tức',
            skillId: 'aid_icy_breath',
            damage: d,
            tags: ['LINH THÚ'],
          });
          pushCallout('enemy', 'Hàn Tức', `-${d}!`, 'crit', 'aid_icy_breath', 'pet');
        }
      }
      if (checkBattleEnd()) return;
    }

    endCoreTurn(actor);
    actor.nextActionTime = now + getCurrentInterval(actor, now);
  };

  const makeSnap = (f: ActiveFighterState): FighterSnapshot => {
    const interval = getCurrentInterval(f, now);
    const clayProgress =
      f.clayUntil > now && f.clayUntil > f.clayStartedAt
        ? Math.min(1, Math.max(0, (now - f.clayStartedAt) / (f.clayUntil - f.clayStartedAt)))
        : undefined;
    return {
      hp: f.hp,
      maxHp: f.maxHp,
      chakra: f.chakra,
      maxChakra: f.maxChakra,
      nextActionIn: Math.max(0, f.nextActionTime - now),
      actionInterval: interval,
      statuses: getStatusLabels(f, now),
      shieldPoints: f.staticFieldPoints,
      coreShield: f.coreShield,
      gatesOpen: f.gatesOpen,
      revivesUsed: f.revivesUsed,
      clayProgress,
    };
  };

  return {
    isFinished: () => finished,
    getResult: () => finalResult,
    step: (): LiveCombatFrame => {
      frameLogs = [];
      frameDebugLogs = [];
      frameCallouts = [];
      frameAttacker = null;
      frameDefenderHit = null;
      framePetActed = false;
      framePetBlocked = false;

      if (!initialized) {
        initialized = true;
        pushLog('system', 'Hệ thống', `Khai chiến: ${player.name} (${player.config.stats.speedSec}s/đòn) vs ${enemy.name} (${enemy.config.stats.speedSec}s/đòn).`);
        pushDebug(`[INIT] baseMode=${baseMode} allowLocked=${rules.allowLockedSkills} maxSec=${rules.maxBattleSec} overrides=${JSON.stringify(overrides)}`);
        pushDebug(`[SLOTS TA] ${player.name}: ${describeSlots(player)}`);
        pushDebug(`[SLOTS ĐỊCH] ${enemy.name}: ${describeSlots(enemy)}`);
        runInCombatSkills(player, enemy);
        runInCombatSkills(enemy, player);
      } else if (!finished) {
        const hadPendingActor =
          player.nextActionTime <= now + 0.001 ||
          enemy.nextActionTime <= now + 0.001;

        if (!hadPendingActor) {
          now = Number((now + tickSec).toFixed(2));
        }

        const playerReady = player.nextActionTime <= now + 0.001;
        const enemyReady = enemy.nextActionTime <= now + 0.001;

        // Higher speed (= smaller action interval) always acts first; slower side waits until the faster side finishes its turn
        if (playerReady && enemyReady) {
          const pInterval = getCurrentInterval(player, now);
          const eInterval = getCurrentInterval(enemy, now);
          const playerFirst =
            Math.abs(pInterval - eInterval) > 0.001
              ? pInterval < eInterval
              : player.config.stats.speedSec <= enemy.config.stats.speedSec;
          if (playerFirst) {
            executeTurn(player, enemy);
          } else {
            executeTurn(enemy, player);
          }
        } else if (playerReady) {
          executeTurn(player, enemy);
        } else if (enemyReady) {
          executeTurn(enemy, player);
        }

        const hasRemainingReady =
          player.nextActionTime <= now + 0.001 ||
          enemy.nextActionTime <= now + 0.001;
        if (!finished && now >= rules.maxBattleSec && !hasRemainingReady) {
          finalize('draw');
        }
      }

      return {
        timeSec: now,
        player: makeSnap(player),
        enemy: makeSnap(enemy),
        newLogs: frameLogs,
        debugLogs: enableDebug ? frameDebugLogs : undefined,
        callouts: frameCallouts,
        attackerSide: frameAttacker,
        defenderHitSide: frameDefenderHit,
        petActed: framePetActed,
        petBlocked: framePetBlocked,
        finished,
        result: finalResult,
      };
    },
  };
}

export function runSingleBattleSync(
  playerBuild: BuildConfig,
  enemyBuild: BuildConfig,
  baseMode: 'raw' | 'balanced',
  overrides: SkillOverrides,
  rules: FormulaRules,
  playerPetLoadout?: ResolvedPetLoadout | null
): BattleResult {
  const session = createLiveCombatSession(playerBuild, enemyBuild, baseMode, overrides, rules, playerPetLoadout);
  let guard = 0;
  while (!session.isFinished() && guard < 5000) {
    session.step();
    guard += 1;
  }
  return session.getResult()!;
}
