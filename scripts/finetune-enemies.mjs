#!/usr/bin/env node
/**
 * Fine-tune công bằng cho hệ thống enemy trong cores/ENEMIES.md.
 *
 * Mô phỏng đầy đủ: manaCost phẳng + hồi mana (8%/lượt, +4% khi đánh thường, passive manaRegen),
 * hiệu ứng trạng thái (burn, poison, armorBreak, stun, slow, lifesteal, heal, shield, dodgeDown, seal),
 * passive enemy (dodgeUp, critUp, atkUp, hpUp, armorUp, lifesteal, damageReduction, manaRegen, regen)
 * và 4 mức đồ hỗ trợ của người chơi (none/light/medium/strong = +0/+15/+30/+50% chỉ số chiến đấu chính).
 *
 * Điều kiện cân bằng (cùng cảnh giới):
 *   - Không đồ: win-rate trong dải "hên xui" theo hạng (normal 55–70%, elite 45–58%, boss 35–48%).
 *   - Có đồ vừa (+30%): ≥95% với normal/elite, ≥90% với boss.
 *   - Có đồ mạnh (+50%): ~100% với normal/elite (≥98%), ≥95% với boss.
 *
 * Cách dùng:
 *   node scripts/finetune-enemies.mjs --all          # chạy lần lượt mọi enemy, ghi ENEMIES_PLAN.md sau từng enemy
 *   node scripts/finetune-enemies.mjs --all --write  # như trên + ghi chỉ số đã tinh chỉnh lại ENEMIES.md
 *   node scripts/finetune-enemies.mjs --enemy e_t0_boss --write
 *   node scripts/finetune-enemies.mjs --report       # chỉ in báo cáo hiện trạng, không sửa gì
 *
 * An toàn: giới hạn số vòng lặp (MAX_ITER), số trận mỗi lần đo (BATTLES), timeout tổng (DEADLINE_MS)
 * và guard số lượt mỗi trận (MAX_STEPS). Không có dependency ngoài Node.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const ENEMIES_PATH = path.join(ROOT, 'cores', 'ENEMIES.md');
const PLAN_PATH = path.join(ROOT, 'cores', 'ENEMIES_PLAN.md');

// ---- Giới hạn an toàn (chống infinite loop) ----
const MAX_ITER = 14;
const BATTLES = 160;
const MAX_STEPS = 4000;
const DEADLINE_MS = 120_000;
const MAX_BATTLE_SEC = 180;

// Hồi mana của enemy (% mana tối đa)
const MANA_REGEN_TURN_PCT = 8;
const MANA_REGEN_NORMAL_ATK_PCT = 4;

// Win-rate mục tiêu khi KHÔNG có đồ hỗ trợ (cùng cảnh giới, "hên xui") theo hạng quái
const TARGETS = {
  normal: { low: 0.55, high: 0.70 },
  elite: { low: 0.45, high: 0.58 },
  boss: { low: 0.35, high: 0.48 },
};

// Mức đồ hỗ trợ: % cộng vào HP tối đa, ATK min/max, Giáp, Mana tối đa của người chơi
const GEAR_LEVELS = [
  { id: 'none', pct: 0 },
  { id: 'light', pct: 15 },
  { id: 'medium', pct: 30 },
  { id: 'strong', pct: 50 },
];

// Win-rate tối thiểu khi có đồ hỗ trợ theo hạng
const GEAR_MIN = {
  medium: { normal: 0.95, elite: 0.95, boss: 0.90 },
  strong: { normal: 0.98, elite: 0.98, boss: 0.95 },
};

// ---- RNG có seed (kết quả lặp lại được) ----
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---- Parse ENEMIES.md ----
// Mỗi block bắt đầu bằng `## <prefix> <id>` và kết thúc ở heading `##`/`###` kế tiếp.
function parseBlocks(md, prefix) {
  const blocks = {};
  const re = new RegExp(`^## ${prefix} (\\S+)\\s*$`, 'gm');
  const matches = [...md.matchAll(re)];
  for (let i = 0; i < matches.length; i++) {
    const id = matches[i][1];
    const start = matches[i].index + matches[i][0].length;
    const end = i + 1 < matches.length ? matches[i + 1].index : md.length;
    const rest = md.slice(start, end);
    const cut = rest.search(/\n#{2,3} /);
    const body = cut >= 0 ? rest.slice(0, cut) : rest;
    const fields = {};
    for (const line of body.split('\n')) {
      const m = line.match(/^([a-zA-Z_]+):\s*(.*)$/);
      if (m) fields[m[1]] = m[2].trim();
    }
    blocks[id] = fields;
  }
  return blocks;
}

function parseEnemies() {
  const md = fs.readFileSync(ENEMIES_PATH, 'utf8');
  const rawSkills = parseBlocks(md, 'skill');
  // Chuẩn hóa khóa skill: procChance -> proc, cooldown -> cd, effectValue/effectDuration -> value/duration
  const skills = {};
  for (const [id, f] of Object.entries(rawSkills)) {
    skills[id] = {
      name: f.name || id,
      element: f.element || 'body',
      trigger: f.trigger || 'active',
      proc: Number(f.procChance) || 0,
      dmgPct: Number(f.dmgPct) || 100,
      cd: Number(f.cooldown) || 0,
      manaCost: Number(f.manaCost) || 0,
      effectType: f.effectType && f.effectType !== 'null' ? f.effectType : null,
      effectValue: Number(f.effectValue) || 0,
      effectDuration: Number(f.effectDuration) || 0,
      description: f.description || '',
    };
  }
  const rawPassives = parseBlocks(md, 'passive');
  const passives = {};
  for (const [id, f] of Object.entries(rawPassives)) {
    passives[id] = {
      name: f.name || id,
      effectType: f.effectType && f.effectType !== 'null' ? f.effectType : null,
      value: Number(f.effectValue) || 0,
      description: f.description || '',
    };
  }
  const enemies = parseBlocks(md, 'enemy');
  const list = Object.entries(enemies).map(([id, f]) => ({
    id,
    name: f.name || id,
    tier: Number(f.tier ?? 0),
    realm: f.realm || '',
    rank: f.rank || 'normal',
    element: f.element || 'body',
    hp: Number(f.hp) || 500,
    armor: Number(f.armor) || 30,
    mana: Number(f.mana) || 260,
    speed: Number(f.speed) || 3.0,
    atkMin: Number(f.atkMin) || 30,
    atkMax: Number(f.atkMax) || 38,
    critPct: Number(f.critPct) || 5,
    dodgePct: Number(f.dodgePct) || 4,
    hitPct: Number(f.hitPct) || 4,
    resist: Number(f.resist) || 0,
    skills: (f.skills || '')
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s && s !== 'null' && skills[s]),
    passives: (f.passive || '')
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s && s !== 'null' && passives[s]),
  }));
  return { md, skills, passives, enemies: list };
}

// ---- Skill người chơi (rút từ src/data/skills.ts, balanced) ----
const P_SKILLS = {
  fireball: { name: 'Viêm Cầu', trigger: 'active', proc: 33, dmgPct: 130, costPct: 4 },
  gale_palm: { name: 'Liệt Phong Chưởng', trigger: 'additional', proc: 26, dmgPct: 108, costPct: 4 },
  mud_wall: { name: 'Thổ Bích', trigger: 'reactive', proc: 24, reflectPct: 50, costPct: 2, cd: 3 },
  mystical_palm: { name: 'Hồi Xuân Chưởng', trigger: 'reactive', proc: 24, healPct: 14, costPct: 5, maxUses: 3, cd: 3 },
  chidori: { name: 'Lôi Thiết', trigger: 'active', proc: 18, dmgPct: 150, costPct: 4 },
  thunderfall: { name: 'Lôi Giáng', trigger: 'additional', proc: 20, dmgPct: 75, costPct: 6, cd: 6 },
  lotus_skill: { name: 'Liên Hoa', trigger: 'active', proc: 22, dmgPct: 210, costPct: 4, cd: 5 },
  great_strength: { name: 'Quái Lực', trigger: 'active', proc: 14, dmgPct: 100, hpPct: 4.5, costPct: 4, maxUses: 2, cd: 6 },
  substitution: { name: 'Thế Thân', trigger: 'reactive', proc: 18, mitPct: 75, costPct: 4, maxUses: 4, cd: 5 },
};

function playerSkillIdsForTier(tier) {
  const ids = ['fireball', 'gale_palm'];
  if (tier >= 1) ids.push('mud_wall');
  if (tier >= 2) ids.push('mystical_palm');
  if (tier >= 3) ids.push('chidori');
  if (tier >= 4) ids.push('thunderfall');
  if (tier >= 5) ids.push('lotus_skill');
  if (tier >= 7) ids.push('great_strength');
  if (tier >= 8) ids.push('substitution');
  return ids;
}

// Trạng thái chiến đấu dùng chung cho người chơi và enemy
function baseCombatState() {
  return {
    shield: 0,
    shieldTurns: 0,
    burn: null, // { value: % HP tối đa mỗi lượt, turns }
    poison: null,
    armorBreakDebuff: null, // { value: giáp phẳng bị trừ, turns }
    slow: null, // { value: % tăng speedSec, turns }
    dodgeDownDebuff: null, // { value: % Né bị trừ phẳng, turns }
    stunTurns: 0,
    sealTurns: 0,
    lifestealPct: 0,
    damageReductionPct: 0,
    manaRegenPct: 0,
    regenPct: 0,
  };
}

function makePlayer(tier, gearPct = 0) {
  // Chỉ số nền đúng theo roguelike.ts (mỗi cảnh giới +75 HP, +19/+23 ATK, +14 giáp, +35 NL)
  // Đồ hỗ trợ nhân HP tối đa, ATK min/max, Giáp, Mana tối đa theo (1 + gearPct/100)
  const mul = 1 + gearPct / 100;
  const maxHp = Math.round((270 + 75 * tier) * mul);
  const maxMana = Math.round((350 + 35 * tier) * mul);
  return {
    ...baseCombatState(),
    name: gearPct > 0 ? `Tiêu Chuẩn (+${gearPct}% đồ)` : 'Tiêu Chuẩn',
    gearPct,
    maxHp,
    hp: maxHp,
    maxMana,
    mana: maxMana,
    atkMin: Math.round((52 + 19 * tier) * mul),
    atkMax: Math.round((65 + 23 * tier) * mul),
    armor: Math.round((45 + 14 * tier) * mul),
    speed: 3.2,
    critPct: 5,
    dodgePct: 4,
    hitPct: 4,
    antiCritPct: 2,
    armorBreak: 10,
    blockPct: 4,
    piercePct: 2,
    resist: 0,
    skills: playerSkillIdsForTier(tier),
    skillState: {},
  };
}

function makeFighterFromEnemy(e, skills, passives) {
  const f = {
    ...baseCombatState(),
    name: e.name,
    maxHp: e.hp,
    hp: e.hp,
    maxMana: e.mana,
    mana: e.mana,
    atkMin: e.atkMin,
    atkMax: e.atkMax,
    armor: e.armor,
    speed: e.speed,
    critPct: e.critPct,
    dodgePct: e.dodgePct,
    hitPct: e.hitPct,
    antiCritPct: 0,
    armorBreak: Math.round(6 + e.tier * 2),
    blockPct: 4,
    piercePct: 2,
    resist: e.resist,
    skills: e.skills,
    skillDefs: skills,
    skillState: {},
  };

  // Áp passive của enemy
  for (const pid of e.passives || []) {
    const p = passives[pid];
    if (!p || !p.effectType) continue;
    switch (p.effectType) {
      case 'atkUp':
        f.atkMin = Math.round(f.atkMin * (1 + p.value / 100));
        f.atkMax = Math.round(f.atkMax * (1 + p.value / 100));
        break;
      case 'hpUp':
        f.maxHp = Math.round(f.maxHp * (1 + p.value / 100));
        f.hp = f.maxHp;
        break;
      case 'armorUp':
        f.armor = Math.max(0, f.armor + Math.round(p.value));
        break;
      case 'dodgeUp':
        f.dodgePct += p.value;
        break;
      case 'critUp':
        f.critPct += p.value;
        break;
      case 'lifesteal':
        f.lifestealPct += p.value;
        break;
      case 'damageReduction':
        f.damageReductionPct += p.value;
        break;
      case 'manaRegen':
        f.manaRegenPct += p.value;
        break;
      case 'regen':
        f.regenPct += p.value;
        break;
      default:
        break;
    }
  }
  return f;
}

// Chi phí mana: skill enemy dùng manaCost phẳng, skill người chơi dùng costPct % mana tối đa
function skillCost(f, def) {
  if (def.manaCost != null && def.manaCost > 0) return def.manaCost;
  return Math.round((f.maxMana * (def.costPct || 4)) / 100);
}

function canUse(f, sid, def, now) {
  const st = f.skillState[sid] || (f.skillState[sid] = { uses: 0, last: -999 });
  if (def.maxUses && st.uses >= def.maxUses) return false;
  if (def.cd && now - st.last < def.cd) return false;
  return f.mana >= skillCost(f, def);
}

function spend(f, sid, def, now) {
  const st = f.skillState[sid] || (f.skillState[sid] = { uses: 0, last: -999 });
  f.mana = Math.max(0, f.mana - skillCost(f, def));
  st.uses += 1;
  st.last = now;
}

// ---- Hiệu ứng trạng thái ----
function healSelf(f, amount) {
  if (f.hp <= 0) return;
  f.hp = Math.min(f.maxHp, f.hp + Math.round(amount));
}

function addTimed(holder, key, value, turns) {
  const cur = holder[key];
  holder[key] = {
    value: Math.max(value, cur ? cur.value : 0),
    turns: Math.max(turns, cur ? cur.turns : 0),
  };
}

// Áp hiệu ứng của skill: debuff lên mục tiêu chỉ khi trúng (hit), buff/hồi máu lên bản thân luôn áp dụng
function applySkillEffect(def, caster, target, dealt, hit) {
  const type = def.effectType;
  if (!type) return;
  const val = def.effectValue || 0;
  const dur = def.effectDuration || 0;
  if (val <= 0) return;
  switch (type) {
    case 'burn':
      if (hit && dur > 0) addTimed(target, 'burn', val, dur);
      break;
    case 'poison':
      if (hit && dur > 0) addTimed(target, 'poison', val, dur);
      break;
    case 'armorBreak':
      if (hit && dur > 0) addTimed(target, 'armorBreakDebuff', val, dur);
      break;
    case 'dodgeDown':
      if (hit && dur > 0) addTimed(target, 'dodgeDownDebuff', val, dur);
      break;
    case 'slow':
      if (hit && dur > 0) addTimed(target, 'slow', val, dur);
      break;
    case 'stun':
      if (hit) target.stunTurns = Math.max(target.stunTurns, dur || val);
      break;
    case 'seal':
      if (hit) target.sealTurns = Math.max(target.sealTurns, dur || val);
      break;
    case 'lifesteal':
      if (hit && dealt > 0) healSelf(caster, (dealt * val) / 100);
      break;
    case 'heal':
      healSelf(caster, (caster.maxHp * val) / 100);
      break;
    case 'shield': {
      const s = Math.round((caster.maxHp * val) / 100);
      caster.shield = Math.min(caster.maxHp, caster.shield + s);
      caster.shieldTurns = Math.max(caster.shieldTurns, dur || 1);
      break;
    }
    default:
      break;
  }
}

// Đầu lượt hành động của bản thân: hồi máu passive, DoT burn/poison, hết hạn khiên, kiểm tra choáng
function startTurn(f) {
  if (f.regenPct > 0 && f.hp > 0) {
    healSelf(f, (f.maxHp * f.regenPct) / 100);
  }
  let dot = 0;
  for (const key of ['burn', 'poison']) {
    const d = f[key];
    if (d && d.turns > 0) {
      dot += Math.round((f.maxHp * d.value) / 100);
      d.turns -= 1;
      if (d.turns <= 0) f[key] = null;
    }
  }
  if (dot > 0) applyDamage(f, dot);
  if (f.shieldTurns > 0) {
    f.shieldTurns -= 1;
    if (f.shieldTurns <= 0) {
      f.shield = 0;
      f.shieldTurns = 0;
    }
  }
  if (f.stunTurns > 0) {
    f.stunTurns -= 1;
    return false;
  }
  return true;
}

// Cuối lượt: giảm thời hạn debuff của bản thân
function endTurn(f) {
  for (const key of ['armorBreakDebuff', 'slow', 'dodgeDownDebuff']) {
    const d = f[key];
    if (d && d.turns > 0) {
      d.turns -= 1;
      if (d.turns <= 0) f[key] = null;
    }
  }
  if (f.sealTurns > 0) f.sealTurns -= 1;
}

function nextInterval(f) {
  const slow = f.slow && f.slow.turns > 0 ? f.slow.value : 0;
  return Math.max(1.15, f.speed * (1 + slow / 100));
}

// Trừ khiên trước rồi mới trừ HP
function applyDamage(target, amount) {
  let left = Math.max(0, Math.round(amount));
  let absorbed = 0;
  if (target.shield > 0) {
    absorbed = Math.min(target.shield, left);
    target.shield -= absorbed;
    left -= absorbed;
    if (target.shield <= 0) {
      target.shield = 0;
      target.shieldTurns = 0;
    }
  }
  const hpDmg = Math.min(target.hp, left);
  target.hp = Math.max(0, target.hp - left);
  return { absorbed, hpDmg, total: absorbed + hpDmg };
}

// Sát thương 1 đòn theo đúng công thức combat.ts
function dealDamage(att, def, rng, mult, opts = {}) {
  const baseAtk = att.atkMin + rng() * Math.max(0, att.atkMax - att.atkMin);
  let raw = baseAtk * mult;
  if (opts.hpPct) raw += (def.maxHp * opts.hpPct) / 100;

  // Né / Chính xác (trừ thêm dodgeDown của đối thủ)
  const dodgeDown = def.dodgeDownDebuff && def.dodgeDownDebuff.turns > 0 ? def.dodgeDownDebuff.value : 0;
  const effDodge = Math.max(0, Math.min(38, def.dodgePct - dodgeDown - att.hitPct));
  if (rng() * 100 < effDodge) return { dmg: 0, dodged: true };

  // Giáp: DR = effArmor / (effArmor + 400), trần 65% (trừ armorBreak của attacker và debuff armorBreak)
  const breakDebuff = def.armorBreakDebuff && def.armorBreakDebuff.turns > 0 ? def.armorBreakDebuff.value : 0;
  const effArmor = Math.max(
    0,
    (def.armor || 0) * (1 - (opts.ignoreArmorPct || 0) / 100) - (att.armorBreak || 0) - breakDebuff
  );
  const dr = Math.min(0.65, effArmor / (effArmor + 400));
  let dmg = raw * (1 - dr);

  // Kháng hệ của enemy (giảm phẳng %)
  if (!opts.isEnemyAttacker && def.resist) {
    dmg *= 1 - Math.min(60, def.resist) / 100;
  }

  // Chặn
  const effBlock = Math.max(0, Math.min(45, (def.blockPct || 0) - (att.piercePct || 0)));
  if (rng() * 100 < effBlock) dmg *= 0.65;

  // Chí mạng
  const effCrit = Math.max(0, Math.min(55, (att.critPct || 0) - (def.antiCritPct || 0)));
  if (rng() * 100 < effCrit) dmg *= 1.75;

  // Giảm sát thương nhận vào (passive damageReduction)
  if (def.damageReductionPct > 0) {
    dmg *= 1 - Math.min(80, def.damageReductionPct) / 100;
  }

  // Sàn sát thương max(10, 8% ATK)
  const floor = Math.max(10, Math.round((att.atkMin + att.atkMax) / 2 * 0.08));
  return { dmg: Math.max(floor, Math.round(dmg)), dodged: false };
}

// ---- Mô phỏng 1 trận ----
function simulate(enemy, skills, passives, tier, rng, gearPct = 0) {
  const p = makePlayer(tier, gearPct);
  const e = makeFighterFromEnemy(enemy, skills, passives);

  let now = 0;
  let pNext = p.speed;
  let eNext = e.speed;
  let pTurns = 0;
  let eTurns = 0;
  let steps = 0;
  let pDealt = 0;
  let eDealt = 0;

  const enemyActive = e.skills.filter((sid) => (skills[sid]?.trigger || 'active') === 'active');
  const enemyReactive = e.skills.filter((sid) => skills[sid]?.trigger === 'reactive');

  const applyReaction = (defender, isEnemy, attacker, incoming, nowT) => {
    // Phản đòn của bên bị đánh
    let dmg = incoming;
    const sids = isEnemy ? enemyReactive : p.skills.filter((s) => P_SKILLS[s]?.trigger === 'reactive');
    for (const sid of sids) {
      const def = isEnemy ? skills[sid] : P_SKILLS[sid];
      if (!def || rng() * 100 >= def.proc) continue;
      if (!canUse(defender, sid, def, nowT)) continue;
      spend(defender, sid, def, nowT);
      if (isEnemy) {
        if (def.trigger === 'reactive') {
          dmg = Math.round(dmg * 0.85);
          const ref = Math.max(10, Math.round(((attacker.atkMin + attacker.atkMax) / 2) * (def.dmgPct / 100) * 0.6));
          const r = applyDamage(attacker, ref);
          eDealt += r.total;
          applySkillEffect(def, defender, attacker, r.total, true);
        }
      } else {
        if (sid === 'mud_wall') {
          const ref = Math.round(dmg * ((def.reflectPct || 50) / 100));
          const r = applyDamage(attacker, ref);
          pDealt += r.total;
        } else if (sid === 'mystical_palm') {
          const heal = Math.round((defender.maxHp - defender.hp) * ((def.healPct || 14) / 100));
          defender.hp = Math.min(defender.maxHp, defender.hp + heal);
        } else if (sid === 'substitution') {
          dmg = Math.round(dmg * (1 - (def.mitPct || 75) / 100));
        }
      }
    }
    return dmg;
  };

  const playerTurn = (t) => {
    pTurns += 1;
    const canAct = startTurn(p);
    if (p.hp <= 0 || !canAct) {
      endTurn(p);
      return;
    }
    let acted = false;
    if (p.sealTurns <= 0) {
      for (const sid of p.skills) {
        const def = P_SKILLS[sid];
        if (!def || def.trigger !== 'active') continue;
        if (rng() * 100 >= def.proc) continue;
        if (!canUse(p, sid, def, t)) continue;
        spend(p, sid, def, t);
        const dmg = dealDamage(p, e, rng, (def.dmgPct || 100) / 100, { hpPct: def.hpPct || 0 });
        if (!dmg.dodged) {
          dmg.dmg = applyReaction(e, true, p, dmg.dmg, t);
          const r = applyDamage(e, dmg.dmg);
          pDealt += r.total;
        }
        acted = true;
        break;
      }
    }
    if (!acted) {
      const dmg = dealDamage(p, e, rng, 1.0);
      if (!dmg.dodged) {
        dmg.dmg = applyReaction(e, true, p, dmg.dmg, t);
        const r = applyDamage(e, dmg.dmg);
        pDealt += r.total;
      }
    }
    // Đòn phụ
    for (const sid of p.skills) {
      const def = P_SKILLS[sid];
      if (!def || def.trigger !== 'additional') continue;
      if (rng() * 100 >= def.proc) continue;
      if (!canUse(p, sid, def, t)) continue;
      spend(p, sid, def, t);
      const dmg = dealDamage(p, e, rng, (def.dmgPct || 100) / 100);
      if (!dmg.dodged) {
        dmg.dmg = applyReaction(e, true, p, dmg.dmg, t);
        const r = applyDamage(e, dmg.dmg);
        pDealt += r.total;
      }
    }
    endTurn(p);
  };

  const enemyTurn = (t) => {
    eTurns += 1;
    const canAct = startTurn(e);
    // Hồi mana đầu mỗi lượt hành động của bản thân: 8% + passive manaRegen
    e.mana = Math.min(e.maxMana, e.mana + (e.maxMana * (MANA_REGEN_TURN_PCT + e.manaRegenPct)) / 100);
    if (e.hp <= 0 || !canAct) {
      endTurn(e);
      return;
    }
    let acted = false;
    if (e.sealTurns <= 0) {
      for (const sid of enemyActive) {
        const def = skills[sid];
        if (!def || rng() * 100 >= def.proc) continue;
        if (!canUse(e, sid, def, t)) continue;
        spend(e, sid, def, t);
        const dmg = dealDamage(e, p, rng, (def.dmgPct || 100) / 100);
        if (!dmg.dodged) {
          dmg.dmg = applyReaction(p, false, e, dmg.dmg, t);
          const r = applyDamage(p, dmg.dmg);
          eDealt += r.total;
          applySkillEffect(def, e, p, r.total, true);
          if (e.lifestealPct > 0) healSelf(e, (r.total * e.lifestealPct) / 100);
        } else {
          applySkillEffect(def, e, p, 0, false);
        }
        acted = true;
        break;
      }
    }
    if (!acted) {
      const dmg = dealDamage(e, p, rng, 1.0);
      if (!dmg.dodged) {
        dmg.dmg = applyReaction(p, false, e, dmg.dmg, t);
        const r = applyDamage(p, dmg.dmg);
        eDealt += r.total;
        if (e.lifestealPct > 0) healSelf(e, (r.total * e.lifestealPct) / 100);
      }
      // Phải đánh thường: hồi thêm 4% mana tối đa
      e.mana = Math.min(e.maxMana, e.mana + (e.maxMana * MANA_REGEN_NORMAL_ATK_PCT) / 100);
    }
    endTurn(e);
  };

  while (p.hp > 0 && e.hp > 0 && steps < MAX_STEPS) {
    steps += 1;
    const pReady = pNext <= now + 1e-6;
    const eReady = eNext <= now + 1e-6;
    if (!pReady && !eReady) {
      now = Math.min(pNext, eNext);
      if (now > MAX_BATTLE_SEC) break;
      continue;
    }
    if (pReady && eReady) {
      if (p.speed <= e.speed) {
        playerTurn(now);
        if (e.hp <= 0) break;
        pNext = now + nextInterval(p);
        enemyTurn(now);
        eNext = now + nextInterval(e);
      } else {
        enemyTurn(now);
        if (p.hp <= 0) break;
        eNext = now + nextInterval(e);
        playerTurn(now);
        pNext = now + nextInterval(p);
      }
    } else if (pReady) {
      playerTurn(now);
      pNext = now + nextInterval(p);
    } else {
      enemyTurn(now);
      eNext = now + nextInterval(e);
    }
    if (now > MAX_BATTLE_SEC) break;
  }

  const won = e.hp <= 0 && p.hp > 0;
  return {
    won,
    time: now,
    pTurns,
    eTurns,
    playerHpPct: Math.max(0, p.hp / p.maxHp),
    enemyHpPct: Math.max(0, e.hp / e.maxHp),
    pDealt,
    eDealt,
  };
}

function measure(enemy, skills, passives, deadline, gearPct = 0) {
  const tier = enemy.tier;
  const n = BATTLES;
  let wins = 0;
  let timeSum = 0;
  let turnsSum = 0;
  let hpSum = 0;
  let ttkSum = 0;
  let winCount = 0;
  let maxTime = 0;
  let le15 = 0;
  let le30 = 0;

  let idHash = 2166136261;
  for (let c = 0; c < enemy.id.length; c++) {
    idHash = Math.imul(idHash ^ enemy.id.charCodeAt(c), 16777619);
  }
  for (let i = 0; i < n; i++) {
    if (Date.now() > deadline) break; // chống treo
    const rng = mulberry32(0x9e3779b9 ^ (i * 2654435761) ^ idHash);
    const r = simulate(enemy, skills, passives, tier, rng, gearPct);
    if (r.won) {
      wins += 1;
      ttkSum += r.time;
      winCount += 1;
    }
    timeSum += r.time;
    turnsSum += r.pTurns;
    hpSum += r.playerHpPct;
    if (r.time > maxTime) maxTime = r.time;
    if (r.time <= 15) le15 += 1;
    if (r.time <= 30) le30 += 1;
  }

  return {
    battles: n,
    winRate: wins / n,
    avgTime: timeSum / n,
    avgTurns: turnsSum / n,
    avgPlayerHpPct: hpSum / n,
    avgTtk: winCount ? ttkSum / winCount : 0,
    maxTime,
    pctLe15: le15 / n,
    pctLe30: le30 / n,
  };
}

// Đo đồng thời 4 mức đồ trên cùng bộ seed để so sánh công bằng
function measureAll(enemy, skills, passives, deadline) {
  const out = {};
  for (const g of GEAR_LEVELS) {
    out[g.id] = measure(enemy, skills, passives, deadline, g.pct);
  }
  return out;
}

// ---- Skeleton theo cảnh giới + hạng (normal < elite < boss), tune ATK trong dải có ràng buộc ----
function skeletonFor(enemy) {
  const t = enemy.tier;
  const pHp = 270 + 75 * t;
  const pAtkMin = 52 + 19 * t;
  const pAtkMax = 65 + 23 * t;
  const pArmor = 45 + 14 * t;
  const f = {
    normal: { hp: 0.96, atk: 0.90, armor: 0.90 },
    elite: { hp: 1.22, atk: 0.90, armor: 0.98 },
    boss: { hp: 1.36, atk: 0.91, armor: 1.02 },
  }[enemy.rank] || { hp: 1, atk: 1, armor: 1 };
  return {
    hp: Math.round(pHp * f.hp),
    atkMin: Math.round(pAtkMin * f.atk),
    atkMax: Math.round(pAtkMax * f.atk),
    armor: Math.round(pArmor * f.armor),
  };
}

function tuneEnemyAtk(enemy, skills, passives, deadline, verbose, baseStats) {
  const target = TARGETS[enemy.rank] || TARGETS.normal;
  const minMed = GEAR_MIN.medium[enemy.rank] ?? GEAR_MIN.medium.normal;
  const minStrong = GEAR_MIN.strong[enemy.rank] ?? GEAR_MIN.strong.normal;
  const base = baseStats || skeletonFor(enemy);

  let lo = 0.15;
  let hi = 2.5;
  let best = null;
  let bestScore = Infinity;
  let usedIter = 0;

  const applyScale = (k) => {
    const atkScale = Math.pow(k, 0.82);
    enemy.hp = Math.max(40, Math.round(base.hp * k));
    enemy.atkMin = Math.max(5, Math.round(base.atkMin * atkScale));
    enemy.atkMax = Math.max(6, Math.round(base.atkMax * atkScale));
    enemy.armor = Math.max(0, Math.round(base.armor * (1 + (k - 1) * 0.4)));
  };

  for (let iter = 0; iter <= MAX_ITER; iter++) {
    if (Date.now() > deadline) break;
    usedIter = iter;
    const k = (lo + hi) / 2;
    applyScale(k);

    const gear = measureAll(enemy, skills, passives, deadline);
    const none = gear.none.winRate;
    const med = gear.medium.winRate;
    const strong = gear.strong.winRate;

    const noGearDist = none < target.low ? target.low - none : none > target.high ? none - target.high : 0;
    const medDist = Math.max(0, minMed - med);
    const strongDist = Math.max(0, minStrong - strong);
    const score = noGearDist + medDist * 1.5 + strongDist * 1.5;

    if (verbose) {
      console.log(
        `  [${iter}] k=${k.toFixed(3)} hp=${enemy.hp} atk=${enemy.atkMin}-${enemy.atkMax} armor=${enemy.armor} ` +
          `none=${fmtPct(none)} med=${fmtPct(med)} strong=${fmtPct(strong)} score=${score.toFixed(3)}`
      );
    }

    if (score < bestScore) {
      bestScore = score;
      best = { stats: gear.none, gear, hp: enemy.hp, atkMin: enemy.atkMin, atkMax: enemy.atkMax, armor: enemy.armor };
    }
    if (score === 0) break;

    // Win no-gear quá cao => địch quá yếu => tăng scale; quá thấp => giảm scale.
    // No-gear trong dải nhưng có đồ vẫn thua nhiều => địch quá mạnh => giảm scale.
    if (none > target.high) lo = k;
    else hi = k;
  }

  if (best) {
    enemy.hp = best.hp;
    enemy.atkMin = best.atkMin;
    enemy.atkMax = best.atkMax;
    enemy.armor = best.armor;
    return { ...best, iterations: usedIter };
  }
  return null;
}

function fmtPct(v) {
  return `${(v * 100).toFixed(1)}%`;
}

function fmtNum(v) {
  return Number.isFinite(v) ? v.toFixed(1) : '0.0';
}

// ---- Cập nhật ENEMIES.md với chỉ số đã tune ----
function applyEnemyToMarkdown(md, enemy) {
  const re = new RegExp(`(## enemy ${enemy.id}\\n[\\s\\S]*?)(?=\\n## enemy |\\n### Tier |$)`);
  const m = md.match(re);
  if (!m) return md;
  let block = m[1];
  block = block.replace(/^hp: \d+$/m, `hp: ${enemy.hp}`);
  block = block.replace(/^armor: \d+$/m, `armor: ${enemy.armor}`);
  block = block.replace(/^atkMin: \d+$/m, `atkMin: ${enemy.atkMin}`);
  block = block.replace(/^atkMax: \d+$/m, `atkMax: ${enemy.atkMax}`);
  return md.replace(m[1], block);
}

// ---- ENEMIES_PLAN.md ----
const PLAN_HEADER = '| # | Enemy ID | Tên | Tier | Hạng | Hệ | Trạng thái | Win-rate (không đồ) | Thời gian giết TB (s) | Số lượt sống sót TB | HP người chơi còn TB | Đồ nhẹ (+15%) | Đồ vừa (+30%) | Đồ mạnh (+50%) | Vòng tune | Ghi chú |';
const PLAN_SEP = '|---|----------|-----|------|------|----|------------|---------------------|------------------------|---------------------|----------------------|---------------|---------------|----------------|-----------|---------|';
const PLAN_COLS = 16;

function ensurePlanFile(enemies) {
  if (fs.existsSync(PLAN_PATH)) {
    const existing = fs.readFileSync(PLAN_PATH, 'utf8');
    if (existing.includes('| Đồ nhẹ (+15%) |')) return existing;
  }
  const lines = [];
  lines.push('# ENEMIES_PLAN — Theo dõi tiến độ fine-tune từng enemy');
  lines.push('');
  lines.push('> Trạng thái: `pending` → `done`. Có thể dừng giữa chừng; chạy lại script sẽ bỏ qua enemy đã `done`.');
  lines.push('> Win-rate đo với người chơi cùng cảnh giới: cột đầu là không đồ (dải hên xui), ba cột sau là đồ hỗ trợ +15%/+30%/+50% chỉ số chiến đấu chính.');
  lines.push('');
  lines.push(PLAN_HEADER);
  lines.push(PLAN_SEP);
  enemies.forEach((e, idx) => {
    lines.push(`| ${idx + 1} | ${e.id} | ${e.name} | ${e.tier} | ${e.rank} | ${e.element} | pending | - | - | - | - | - | - | - | 0 | Chưa fine-tune |`);
  });
  lines.push('');
  const content = lines.join('\n');
  fs.writeFileSync(PLAN_PATH, content, 'utf8');
  return content;
}

function isDoneInPlan(id) {
  if (!fs.existsSync(PLAN_PATH)) return false;
  const md = fs.readFileSync(PLAN_PATH, 'utf8');
  const row = md.split('\n').find((l) => l.includes(`| ${id} |`));
  return Boolean(row && /\| done \|/.test(row));
}

function updatePlanEntry(enemy, stats, gear, iterations, note) {
  const md = fs.readFileSync(PLAN_PATH, 'utf8');
  const lines = md.split('\n');
  const idx = lines.findIndex((l) => l.includes(`| ${enemy.id} |`));
  if (idx < 0) return;
  const cells = lines[idx].split('|').map((c) => c.trim()).slice(1, -1);
  if (cells.length < PLAN_COLS) return;
  cells[6] = 'done';
  cells[7] = fmtPct(stats.winRate);
  cells[8] = stats.avgTtk.toFixed(1);
  cells[9] = stats.avgTurns.toFixed(1);
  cells[10] = fmtPct(stats.avgPlayerHpPct);
  cells[11] = fmtPct(gear.light.winRate);
  cells[12] = fmtPct(gear.medium.winRate);
  cells[13] = fmtPct(gear.strong.winRate);
  cells[14] = String(iterations);
  cells[15] = note;
  lines[idx] = `| ${cells.join(' | ')} |`;
  fs.writeFileSync(PLAN_PATH, lines.join('\n'), 'utf8');
}

// ---- Main ----
function main() {
  const args = process.argv.slice(2);
  const doAll = args.includes('--all');
  const doWrite = args.includes('--write');
  const doReport = args.includes('--report');
  const enemyIdx = args.indexOf('--enemy');
  const onlyId = enemyIdx >= 0 ? args[enemyIdx + 1] : null;

  const parsed = parseEnemies();
  const all = parsed.enemies.sort((a, b) => a.tier - b.tier || ['normal', 'elite', 'boss'].indexOf(a.rank) - ['normal', 'elite', 'boss'].indexOf(b.rank));
  const skills = parsed.skills;
  const passives = parsed.passives;
  const deadline = Date.now() + DEADLINE_MS;

  ensurePlanFile(all);

  if (doReport || (!doAll && !onlyId)) {
    console.log('ID | Tier | Hạng | Hệ | Win% (không đồ) | Đồ nhẹ +15% | Đồ vừa +30% | Đồ mạnh +50% | Thời gian TB (s) | Max (s) | <=15s | <=30s');
    for (const e of all) {
      const gear = measureAll(e, skills, passives, deadline);
      const s = gear.none;
      console.log(
        `${e.id} | ${e.tier} | ${e.rank} | ${e.element} | ${fmtPct(s.winRate)} | ${fmtPct(gear.light.winRate)} | ` +
          `${fmtPct(gear.medium.winRate)} | ${fmtPct(gear.strong.winRate)} | ${s.avgTime.toFixed(1)} | ${s.maxTime.toFixed(1)} | ${fmtPct(s.pctLe15)} | ${fmtPct(s.pctLe30)}`
      );
    }
    return;
  }

  const targets = onlyId ? all.filter((e) => e.id === onlyId) : all;
  if (targets.length === 0) {
    console.error(`Không tìm thấy enemy: ${onlyId}`);
    process.exitCode = 1;
    return;
  }

  let md = parsed.md;
  const verbose = process.env.VERBOSE === '1';

  for (const enemy of targets) {
    if (Date.now() > deadline) {
      console.log('⏱ Đã chạm timeout tổng, dừng an toàn. Trạng thái còn lại được giữ trong ENEMIES_PLAN.md để chạy tiếp.');
      break;
    }
    if (!onlyId && isDoneInPlan(enemy.id) && !process.env.FORCE) {
      console.log(`↷ Bỏ qua ${enemy.id} (đã done trong ENEMIES_PLAN.md)`);
      continue;
    }

    const sk = skeletonFor(enemy);
    enemy.hp = sk.hp;
    enemy.armor = sk.armor;
    enemy.atkMin = sk.atkMin;
    enemy.atkMax = sk.atkMax;

    let iterations = 0;
    const target = TARGETS[enemy.rank] || TARGETS.normal;
    if (verbose) console.log(`  [0] ${enemy.id}: hp=${enemy.hp} atk=${enemy.atkMin}-${enemy.atkMax} armor=${enemy.armor} win=${fmtPct(measure(enemy, skills, passives, deadline).winRate)}`);

    const tuned = tuneEnemyAtk(enemy, skills, passives, deadline, verbose, sk);
    let stats;
    let gear;
    if (tuned) {
      stats = tuned.stats;
      gear = tuned.gear;
      iterations = tuned.iterations;
    } else {
      gear = measureAll(enemy, skills, passives, deadline);
      stats = gear.none;
    }

    const minMed = GEAR_MIN.medium[enemy.rank] ?? GEAR_MIN.medium.normal;
    const minStrong = GEAR_MIN.strong[enemy.rank] ?? GEAR_MIN.strong.normal;
    const inBand = stats.winRate >= target.low && stats.winRate <= target.high;
    const gearOk = gear.medium.winRate >= minMed && gear.strong.winRate >= minStrong;
    let note;
    if (inBand && gearOk) {
      note = `Đạt: no-gear ${fmtPct(target.low)}-${fmtPct(target.high)}, đồ vừa ≥${fmtPct(minMed)}, mạnh ≥${fmtPct(minStrong)}`;
    } else if (!inBand && !gearOk) {
      note = `Lệch cả no-gear lẫn đồ sau ${iterations} vòng`;
    } else if (!inBand) {
      note = `Lệch no-gear sau ${iterations} vòng (ngưỡng ${fmtPct(target.low)}-${fmtPct(target.high)})`;
    } else {
      note = `Đạt no-gear nhưng thiếu điều kiện đồ (cần vừa ≥${fmtPct(minMed)}, mạnh ≥${fmtPct(minStrong)})`;
    }

    updatePlanEntry(enemy, stats, gear, iterations, note);
    if (doWrite) md = applyEnemyToMarkdown(md, enemy);

    console.log(
      `✓ ${enemy.id} (${enemy.name}) tier ${enemy.tier} ${enemy.rank}: none ${fmtPct(stats.winRate)} | ` +
        `nhẹ ${fmtPct(gear.light.winRate)} | vừa ${fmtPct(gear.medium.winRate)} | mạnh ${fmtPct(gear.strong.winRate)}, ` +
        `TB ${stats.avgTime.toFixed(1)}s (max ${stats.maxTime.toFixed(1)}s, <=15s ${fmtPct(stats.pctLe15)}, <=30s ${fmtPct(stats.pctLe30)}), ` +
        `sống ${stats.avgTurns.toFixed(1)} lượt, HP còn ${fmtPct(stats.avgPlayerHpPct)}, ` +
        `tune ${iterations} vòng → ${inBand && gearOk ? 'OK' : 'LỆCH NGƯỠNG'}`
    );
  }

  if (doWrite) {
    fs.writeFileSync(ENEMIES_PATH, md, 'utf8');
    console.log('Đã ghi chỉ số fine-tune vào cores/ENEMIES.md');
  }
}

main();
