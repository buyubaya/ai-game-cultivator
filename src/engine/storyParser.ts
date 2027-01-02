import { StoryEvent, StoryArc, LoreEntry, StoryChoice } from '../types/story';
import { BuildConfig } from '../types/game';
import { BASE_LV1_STATS } from '../data/skills';
import { ENEMIES } from '../data/worldData';
import { CORE_ENEMIES, coreEnemyToBuildConfig, pickCoreEnemyForStory } from '../data/enemies';
import storyRawText from '../../cores/STORY.md?raw';

export interface ParsedStoryData {
  events: Record<string, StoryEvent>;
  stories: Record<string, StoryArc>;
  lores: Record<string, LoreEntry>;
  eventList: StoryEvent[];
  bicanhList: StoryEvent[];
  loreList: LoreEntry[];
}

function autoDeriveChoiceNotes(choice: StoryChoice): StoryChoice {
  const out: StoryChoice = { ...choice };
  if (!out.pros) {
    const p: string[] = [];
    if (out.exp && out.exp > 0) p.push(`Tu vi +${out.exp}`);
    if (out.stones && out.stones > 0) p.push(`Linh thạch +${out.stones}`);
    if (out.hpPct && out.hpPct > 0) p.push(`Hồi ${Math.round(out.hpPct * 100)}% HP`);
    if (out.nlPct && out.nlPct > 0) p.push(`Hồi ${Math.round(out.nlPct * 100)}% NL`);
    if (out.artifact) p.push(`Nhận bảo vật`);
    if (out.skill) p.push(`Học kỹ năng`);
    if (out.startStory) p.push(`Mở khóa ngoại truyện`);
    if (out.karma && out.karma > 0) p.push(`Nhân quả +${out.karma}`);
    if (out.fight) p.push(`Thắng trận nhận thưởng`);
    if (p.length > 0) out.pros = p.join('; ');
    else out.pros = 'Không mất gì';
  }
  if (!out.cons) {
    const c: string[] = [];
    if (typeof out.chance === 'number' && out.chance < 1) {
      c.push(`${Math.round((1 - out.chance) * 100)}% thất bại`);
    }
    if (out.hp && out.hp < 0) c.push(`HP ${out.hp}`);
    if (out.stones && out.stones < 0) c.push(`Linh thạch ${out.stones}`);
    if (out.age && out.age > 0) c.push(`+${out.age} tuổi`);
    if (out.karma && out.karma < 0) c.push(`Nhân quả ${out.karma}`);
    if (out.fight) c.push('Phải chiến đấu (không rút lui)');
    if (out.ending === 'peaceful') c.push('Kết thúc hành trình');
    if (c.length > 0) out.cons = c.join('; ');
    else out.cons = 'Không rủi ro';
  }
  if (out.startStory && (!out.hint || !out.hint.toLowerCase().includes('ngoại truyện'))) {
    out.hint = out.hint ? `${out.hint} · Mở khóa ngoại truyện` : 'Mở khóa ngoại truyện';
  }
  return out;
}

export function parseStoryMarkdown(rawText: string): ParsedStoryData {
  const events: Record<string, StoryEvent> = {};
  const stories: Record<string, StoryArc> = {};
  const lores: Record<string, LoreEntry> = {};

  const lines = rawText.split('\n');
  let currentBlockType: 'event' | 'bicanh' | 'story' | 'lore' | null = null;
  let currentId = '';
  let currentEvent: Partial<StoryEvent> | null = null;
  let currentChoice: Partial<StoryChoice> | null = null;
  let currentStory: Partial<StoryArc> | null = null;
  let currentLore: Partial<LoreEntry> | null = null;

  const finalizeChoice = () => {
    if (currentEvent && currentChoice && currentChoice.text) {
      if (!currentEvent.choices) currentEvent.choices = [];
      currentEvent.choices.push(autoDeriveChoiceNotes(currentChoice as StoryChoice));
      currentChoice = null;
    }
  };

  const finalizeBlock = () => {
    finalizeChoice();
    if (currentBlockType === 'event' || currentBlockType === 'bicanh') {
      if (currentId && currentEvent) {
        currentEvent.id = currentId;
        currentEvent.type = currentBlockType;
        if (!currentEvent.choices) currentEvent.choices = [];
        events[currentId] = currentEvent as StoryEvent;
      }
      currentEvent = null;
    } else if (currentBlockType === 'story') {
      if (currentId && currentStory) {
        currentStory.id = currentId;
        if (!currentStory.steps) currentStory.steps = [];
        stories[currentId] = currentStory as StoryArc;
      }
      currentStory = null;
    } else if (currentBlockType === 'lore') {
      if (currentId && currentLore) {
        currentLore.id = currentId;
        lores[currentId] = currentLore as LoreEntry;
      }
      currentLore = null;
    }
    currentBlockType = null;
    currentId = '';
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line || line.startsWith('<!--') || line.startsWith('-->') || line === '---') {
      continue;
    }

    const blockMatch = line.match(/^##\s+(event|bicanh|story|lore)\s+(\S+)/i);
    if (blockMatch) {
      finalizeBlock();
      currentBlockType = blockMatch[1].toLowerCase() as 'event' | 'bicanh' | 'story' | 'lore';
      currentId = blockMatch[2];
      if (currentBlockType === 'event' || currentBlockType === 'bicanh') {
        currentEvent = { choices: [] };
      } else if (currentBlockType === 'story') {
        currentStory = { steps: [] };
      } else if (currentBlockType === 'lore') {
        currentLore = {};
      }
      continue;
    }

    if (line.startsWith('#')) {
      // Section header like ## NHÓM 1 ... closes the previous block safely
      finalizeBlock();
      continue;
    }

    if (!currentBlockType) continue;

    const colonIdx = line.indexOf(':');
    if (colonIdx === -1) continue;

    const key = line.slice(0, colonIdx).trim();
    const value = line.slice(colonIdx + 1).trim();

    if (currentBlockType === 'event' || currentBlockType === 'bicanh') {
      if (key === 'choice') {
        finalizeChoice();
        currentChoice = { text: value };
      } else if (currentChoice) {
        switch (key) {
          case 'hint': currentChoice.hint = value; break;
          case 'pros': currentChoice.pros = value; break;
          case 'cons': currentChoice.cons = value; break;
          case 'outcome': currentChoice.outcome = value; break;
          case 'exp': currentChoice.exp = parseFloat(value) || 0; break;
          case 'stones': currentChoice.stones = parseFloat(value) || 0; break;
          case 'hp': currentChoice.hp = parseFloat(value) || 0; break;
          case 'hpPct': currentChoice.hpPct = parseFloat(value) || 0; break;
          case 'nlPct': currentChoice.nlPct = parseFloat(value) || 0; break;
          case 'age': currentChoice.age = parseFloat(value) || 0; break;
          case 'karma': currentChoice.karma = parseFloat(value) || 0; break;
          case 'ending': currentChoice.ending = value; break;
          case 'artifact': currentChoice.artifact = value; break;
          case 'skill': currentChoice.skill = value; break;
          case 'fight': currentChoice.fight = value; break;
          case 'fightExp': currentChoice.fightExp = parseFloat(value) || 0; break;
          case 'fightStones': currentChoice.fightStones = parseFloat(value) || 0; break;
          case 'fightArtifact': currentChoice.fightArtifact = value; break;
          case 'chance': {
            const parsed = parseFloat(value);
            currentChoice.chance = Number.isFinite(parsed) ? parsed : 1;
            break;
          }
          case 'fail': currentChoice.fail = value; break;
          case 'failHp': currentChoice.failHp = parseFloat(value) || 0; break;
          case 'failStones': currentChoice.failStones = parseFloat(value) || 0; break;
          case 'failExp': currentChoice.failExp = parseFloat(value) || 0; break;
          case 'flags': currentChoice.flags = value; break;
          case 'startStory': currentChoice.startStory = value; break;
          case 'lore': currentChoice.lore = value; break;
          case 'reqFlag': currentChoice.reqFlag = value; break;
          case 'reqKarmaMin': currentChoice.reqKarmaMin = parseFloat(value) || 0; break;
          case 'reqKarmaMax': currentChoice.reqKarmaMax = parseFloat(value) || 0; break;
          case 'reqRealmMin': currentChoice.reqRealmMin = parseFloat(value) || 0; break;
          case 'reqSpirit': currentChoice.reqSpirit = parseFloat(value) || 0; break;
          case 'reqBody': currentChoice.reqBody = parseFloat(value) || 0; break;
          case 'reqElement': currentChoice.reqElement = value; break;
          default: break;
        }
      } else if (currentEvent) {
        switch (key) {
          case 'title': currentEvent.title = value; break;
          case 'text': currentEvent.text = value; break;
          case 'group': currentEvent.group = value; break;
          case 'chain': currentEvent.chain = value; break;
          case 'chainStep': currentEvent.chainStep = parseInt(value, 10) || 1; break;
          case 'ttl': currentEvent.ttl = parseInt(value, 10) || 0; break;
          case 'cooldown': currentEvent.cooldown = parseInt(value, 10) || 0; break;
          default: break;
        }
      }
    } else if (currentBlockType === 'story' && currentStory) {
      switch (key) {
        case 'title': currentStory.title = value; break;
        case 'tagline': currentStory.tagline = value; break;
        case 'intro': currentStory.intro = value; break;
        case 'steps':
          currentStory.steps = value.split(';').map((s) => s.trim()).filter(Boolean);
          break;
        case 'rewardText': currentStory.rewardText = value; break;
        case 'rewardExp': currentStory.rewardExp = parseFloat(value) || 0; break;
        case 'rewardStones': currentStory.rewardStones = parseFloat(value) || 0; break;
        case 'rewardArtifact': currentStory.rewardArtifact = value; break;
        case 'rewardSkill': currentStory.rewardSkill = value; break;
        case 'lore': currentStory.lore = value; break;
        default: break;
      }
    } else if (currentBlockType === 'lore' && currentLore) {
      switch (key) {
        case 'title': currentLore.title = value; break;
        case 'category': currentLore.category = value; break;
        case 'hint': currentLore.hint = value; break;
        case 'text': currentLore.text = value; break;
        default: break;
      }
    }
  }

  finalizeBlock();

  const allEvents = Object.values(events);
  const eventList = allEvents.filter((e) => e.type === 'event');
  const bicanhList = allEvents.filter((e) => e.type === 'bicanh');
  const loreList = Object.values(lores);

  return {
    events,
    stories,
    lores,
    eventList,
    bicanhList,
    loreList,
  };
}

export const DEFAULT_STORY_DATA: ParsedStoryData = parseStoryMarkdown(storyRawText);

/**
 * Converts an enemy template from worldData.ts into a battle-ready BuildConfig
 * backed by the tuned stats, custom skills, passives, and flat mana system from cores/ENEMIES.md.
 */
export function getStoryEnemyConfig(fightId: string, playerRealmIndex = 0): BuildConfig {
  const tpl = ENEMIES[fightId];

  if (tpl) {
    const eliteRe = /(tinh anh|hộ pháp|trại chủ|đấu sĩ|tướng|thủ tịch|ấn linh|khí linh|thị vệ)/i;
    const isEliteHint = eliteRe.test(tpl.name) || eliteRe.test(tpl.roleLabel);
    const coreEnemy = pickCoreEnemyForStory(
      fightId,
      playerRealmIndex,
      Boolean(tpl.isBoss),
      isEliteHint
    );
    if (coreEnemy) {
      return coreEnemyToBuildConfig(coreEnemy, {
        id: tpl.id,
        name: tpl.name,
        roleLabel: `${tpl.roleLabel} · T${coreEnemy.tier}`,
        description: tpl.description,
        enemyKind: tpl.enemyKind,
      });
    }
    const b = BASE_LV1_STATS;
    return {
      id: tpl.id,
      name: tpl.name,
      roleLabel: tpl.roleLabel,
      description: tpl.description,
      enemyKind: tpl.enemyKind,
      stats: {
        ...b,
        maxHp: Math.round(tpl.hp * 3.2),
        maxChakra: Math.round(280 + tpl.hp * 0.2),
        atkMin: Math.round(tpl.atk * 3.8),
        atkMax: Math.round(tpl.atk * 4.7),
        speedSec: tpl.isBoss ? 2.9 : 3.2,
        armor: Math.round(tpl.def * 4.2),
        critPct: tpl.isBoss ? 9 : 5,
        hitPct: tpl.isBoss ? 8 : 5,
        dodgePct: tpl.element === 'wind' || tpl.element === 'illusion' ? 9 : 4,
      },
      slots: [
        tpl.skills[0] ?? null,
        tpl.skills[1] ?? null,
        tpl.skills[2] ?? null,
        tpl.skills[3] ?? null,
        tpl.skills[4] ?? null,
        tpl.skills[5] ?? null,
      ],
      passiveId: tpl.passiveId,
    };
  }

  const fallbackCore = pickCoreEnemyForStory(fightId, playerRealmIndex, false, false) || CORE_ENEMIES[0];
  return coreEnemyToBuildConfig(fallbackCore, {
    id: fightId || fallbackCore.id,
    name: 'Hậu Sơn Thú Dữ',
    roleLabel: `Yêu thú hạ giai · T${fallbackCore.tier}`,
    description: 'Thú dữ hung hãn chặn đường tu sĩ trên tiên lộ.',
    enemyKind: 'beast',
  });
}
