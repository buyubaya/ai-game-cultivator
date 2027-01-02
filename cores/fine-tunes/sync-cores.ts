import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '../..');
const CORES_DIR = path.join(ROOT, 'cores');
const GENERATED_DATA_DIR = path.join(ROOT, 'src/data/generated');
const GENERATED_STYLE_DIR = path.join(ROOT, 'src/styles');

export interface CoreFileHashes {
  all: Record<string, string>;
  balanceAffecting: Record<string, string>;
  combinedBalanceHash: string;
}

function sha256(content: string): string {
  return crypto.createHash('sha256').update(content, 'utf8').digest('hex');
}

function stripBackticks(s: string): string {
  return s.trim().replace(/^`+|`+$/g, '').trim();
}

function parseFirstNumber(s: string): number | null {
  const cleaned = stripBackticks(s).replace(/[^\d.-]/g, '');
  if (!cleaned) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

function parseRange(s: string): [number, number] | null {
  const cleaned = stripBackticks(s).replace(/\+/g, '');
  const m = cleaned.match(/(-?\d+(?:\.\d+)?)\s*[–—-]\s*(-?\d+(?:\.\d+)?)/);
  if (!m) return null;
  return [Number(m[1]), Number(m[2])];
}

export function computeCoreHashes(): CoreFileHashes {
  const all: Record<string, string> = {};
  const balanceAffecting: Record<string, string> = {};

  const walk = (dir: string, relPrefix: string) => {
    const entries = fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      if (entry.name === 'fine-tunes' && dir === CORES_DIR) continue;
      if (entry.name === 'README.md' && dir === CORES_DIR) continue;
      const fullPath = path.join(dir, entry.name);
      const relPath = relPrefix ? `${relPrefix}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        walk(fullPath, relPath);
      } else if (/\.(md|json)$/i.test(entry.name)) {
        const hash = sha256(fs.readFileSync(fullPath, 'utf8'));
        all[relPath] = hash;
        // UI_THEME.md, UI_RULES.md, SKILL_FX_TODO.md, and ENEMIES_PLAN.md are visual/tracking — excluded from balance hash
        if (
          entry.name !== 'UI_THEME.md' &&
          entry.name !== 'UI_RULES.md' &&
          entry.name !== 'SKILL_FX_TODO.md' &&
          entry.name !== 'ENEMIES_PLAN.md'
        ) {
          balanceAffecting[relPath] = hash;
        }
      }
    }
  };

  walk(CORES_DIR, '');
  const combinedInput = Object.entries(balanceAffecting)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}:${v}`)
    .join('\n');

  return {
    all,
    balanceAffecting,
    combinedBalanceHash: sha256(combinedInput),
  };
}

function generateThemeCss() {
  const uiThemePath = path.join(CORES_DIR, 'UI_THEME.md');
  const raw = fs.readFileSync(uiThemePath, 'utf8');
  const match = raw.match(/<!--\s*THEME_TOKENS_START\s*-->([\s\S]*?)<!--\s*THEME_TOKENS_END\s*-->/);
  if (!match) {
    throw new Error('Could not find THEME_TOKENS_START/END block in cores/UI_THEME.md');
  }

  const themeVars: { token: string; value: string; desc: string }[] = [];
  for (const line of match[1].split('\n')) {
    const trimmed = line.trim();
    if (!trimmed.startsWith('|')) continue;
    const cols = trimmed.split('|').map((c) => c.trim()).filter(Boolean);
    if (cols.length < 2) continue;
    const token = stripBackticks(cols[0]);
    const value = stripBackticks(cols[1]);
    if (!token.startsWith('--')) continue;
    themeVars.push({ token, value, desc: cols[2] ? cols[2].trim() : '' });
  }

  const tailwindThemeTokens = themeVars.filter(
    (v) => v.token.startsWith('--color-') || v.token.startsWith('--font-')
  );
  const rootOnlyTokens = themeVars.filter(
    (v) => v.token.startsWith('--theme-')
  );
  const colorScheme =
    rootOnlyTokens.find((v) => v.token === '--theme-color-scheme')?.value || 'light';

  const css = `/* AUTO-GENERATED FROM cores/UI_THEME.md — DO NOT EDIT MANUALLY */
/* Run "npm run sync:cores" (or build) after updating cores/UI_THEME.md */

@theme {
${tailwindThemeTokens.map((t) => `  ${t.token}: ${t.value};`).join('\n')}
}

:root {
  color-scheme: ${colorScheme};
${rootOnlyTokens.map((t) => `  ${t.token}: ${t.value};`).join('\n')}
  background-color: var(--color-paper-canvas);
  color: var(--color-ink-950);
  font-family: var(--font-sans);
}
`;

  fs.mkdirSync(GENERATED_STYLE_DIR, { recursive: true });
  fs.writeFileSync(path.join(GENERATED_STYLE_DIR, 'theme.generated.css'), css, 'utf8');
  return themeVars.length;
}

function generateEquipmentsOverrides() {
  const eqPath = path.join(CORES_DIR, 'EQUIPMENTS.md');
  const raw = fs.readFileSync(eqPath, 'utf8');
  const weaponOverrides: Record<string, { name: string; viName: string; level: number; atkMin: number; atkMax: number; description: string }> = {};
  const armorOverrides: Record<string, { name: string; viName: string; level: number; defense: number; description: string }> = {};

  const accessoryOverrides: Record<string, { slot: 'ring' | 'necklace'; name: string; viName: string; level: number; description: string }> = {};

  for (const line of raw.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed.startsWith('|')) continue;
    const cols = trimmed.split('|').map((c) => c.trim()).filter((_, idx, arr) => idx > 0 && idx < arr.length - 1);
    if (cols.length < 7) continue;
    const id = stripBackticks(cols[1]);
    if (id.startsWith('wp_')) {
      const range = parseRange(cols[5]);
      const level = parseFirstNumber(cols[4]);
      if (range && level !== null) {
        weaponOverrides[id] = {
          name: stripBackticks(cols[2]),
          viName: stripBackticks(cols[3]),
          level,
          atkMin: range[0],
          atkMax: range[1],
          description: cols[6].trim(),
        };
      }
    } else if (id.startsWith('ar_helm_')) {
      const level = parseFirstNumber(cols[4]);
      const defense = parseFirstNumber(cols[5]);
      if (level !== null && defense !== null) {
        armorOverrides[id] = {
          name: stripBackticks(cols[2]),
          viName: stripBackticks(cols[3]),
          level,
          defense,
          description: cols[6].trim(),
        };
      }
    } else if (id.startsWith('ac_ring_') || id.startsWith('ac_neck_')) {
      const level = parseFirstNumber(cols[4]);
      if (level !== null) {
        accessoryOverrides[id] = {
          slot: id.startsWith('ac_ring_') ? 'ring' : 'necklace',
          name: stripBackticks(cols[2]),
          viName: stripBackticks(cols[3]),
          level,
          description: cols[6].trim(),
        };
      }
    }
  }

  const balanceScales = {
    weaponAffixScale: 1.0,
    armorAffixScale: 1.0,
  };
  const scaleBlock = raw.match(/<!--\s*EQUIPMENT_SCALES_START\s*-->([\s\S]*?)<!--\s*EQUIPMENT_SCALES_END\s*-->/);
  if (scaleBlock) {
    for (const line of scaleBlock[1].split('\n')) {
      const trimmed = line.trim();
      if (!trimmed.startsWith('|')) continue;
      const cols = trimmed.split('|').map((c) => c.trim()).filter((_, idx, arr) => idx > 0 && idx < arr.length - 1);
      if (cols.length < 2) continue;
      const key = stripBackticks(cols[0]);
      const val = parseFirstNumber(cols[1]);
      if (val !== null && (key === 'weaponAffixScale' || key === 'armorAffixScale')) {
        balanceScales[key] = Number(val.toFixed(2));
      }
    }
  }

  const ts = `/* AUTO-GENERATED FROM cores/EQUIPMENTS.md — DO NOT EDIT MANUALLY */
export interface EquipmentWeaponOverride {
  name: string;
  viName: string;
  level: number;
  atkMin: number;
  atkMax: number;
  description: string;
}

export interface EquipmentArmorOverride {
  name: string;
  viName: string;
  level: number;
  defense: number;
  description: string;
}

export interface EquipmentAccessoryOverride {
  slot: 'ring' | 'necklace';
  name: string;
  viName: string;
  level: number;
  description: string;
}

export const EQUIPMENT_BALANCE_SCALES_FROM_CORE = ${JSON.stringify(balanceScales, null, 2)};

export const EQUIPMENT_WEAPON_OVERRIDES: Record<string, EquipmentWeaponOverride> = ${JSON.stringify(weaponOverrides, null, 2)};

export const EQUIPMENT_ARMOR_OVERRIDES: Record<string, EquipmentArmorOverride> = ${JSON.stringify(armorOverrides, null, 2)};

export const EQUIPMENT_ACCESSORY_OVERRIDES: Record<string, EquipmentAccessoryOverride> = ${JSON.stringify(accessoryOverrides, null, 2)};
`;

  fs.mkdirSync(GENERATED_DATA_DIR, { recursive: true });
  fs.writeFileSync(path.join(GENERATED_DATA_DIR, 'equipments.generated.ts'), ts, 'utf8');
  return {
    weapons: Object.keys(weaponOverrides).length,
    armors: Object.keys(armorOverrides).length,
    accessories: Object.keys(accessoryOverrides).length,
    scales: balanceScales,
  };
}

function generatePetsOverrides() {
  const petPath = path.join(CORES_DIR, 'PETS.md');
  const raw = fs.readFileSync(petPath, 'utf8');

  const speciesStats: Record<string, {
    maxHp: number;
    maxChakra: number;
    atkMin: number;
    atkMax: number;
    armor: number;
    dodgePct: number;
    blockPct: number;
    critPct: number;
    speedBonusSec: number;
  }> = {};

  for (const line of raw.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed.startsWith('|')) continue;
    const cols = trimmed.split('|').map((c) => c.trim()).filter((_, idx, arr) => idx > 0 && idx < arr.length - 1);
    if (cols.length < 15) continue;
    const id = stripBackticks(cols[1]);
    if (!id.startsWith('pet_')) continue;
    const atkRange = parseRange(cols[9]);
    const maxHp = parseFirstNumber(cols[7]);
    const maxChakra = parseFirstNumber(cols[8]);
    const armor = parseFirstNumber(cols[10]);
    const dodgePct = parseFirstNumber(cols[11]);
    const blockPct = parseFirstNumber(cols[12]);
    const critPct = parseFirstNumber(cols[13]);
    const speedRaw = parseFirstNumber(cols[14]);
    if (
      atkRange &&
      maxHp !== null &&
      maxChakra !== null &&
      armor !== null &&
      dodgePct !== null &&
      blockPct !== null &&
      critPct !== null &&
      speedRaw !== null
    ) {
      speciesStats[id] = {
        maxHp,
        maxChakra,
        atkMin: atkRange[0],
        atkMax: atkRange[1],
        armor,
        dodgePct,
        blockPct,
        critPct,
        speedBonusSec: Math.abs(speedRaw),
      };
    }
  }

  const ts = `/* AUTO-GENERATED FROM cores/PETS.md — DO NOT EDIT MANUALLY */
export interface PetSpeciesStatOverride {
  maxHp: number;
  maxChakra: number;
  atkMin: number;
  atkMax: number;
  armor: number;
  dodgePct: number;
  blockPct: number;
  critPct: number;
  speedBonusSec: number;
}

export const PET_SPECIES_STAT_OVERRIDES: Record<string, PetSpeciesStatOverride> = ${JSON.stringify(speciesStats, null, 2)};
`;

  fs.mkdirSync(GENERATED_DATA_DIR, { recursive: true });
  fs.writeFileSync(path.join(GENERATED_DATA_DIR, 'pets.generated.ts'), ts, 'utf8');
  return { species: Object.keys(speciesStats).length };
}

function parseSkillTuple(tupleStr: string) {
  const cleaned = stripBackticks(tupleStr);
  if (!cleaned || cleaned.includes('giữ nguyên')) return null;
  const parts = cleaned.split('/').map((p) => p.trim());
  if (parts.length !== 11) return null;
  const nums = parts.map((p) => Number(p));
  if (nums.some((n) => !Number.isFinite(n))) return null;
  return {
    procChance: nums[0],
    dmgPct: nums[1],
    hpPctDmg: nums[2],
    chakraPctDmg: nums[3],
    healPct: nums[4],
    chakraCostPct: nums[5],
    durationSec: nums[6],
    maxUses: nums[7],
    cooldownSec: nums[8],
    effectValue: nums[9],
    maxStacks: nums[10],
  };
}

function generateSkillsOverrides() {
  const skillPath = path.join(CORES_DIR, 'SKILLS.md');
  const raw = fs.readFileSync(skillPath, 'utf8');
  const skillOverrides: Record<string, { raw?: ReturnType<typeof parseSkillTuple>; balanced?: ReturnType<typeof parseSkillTuple> }> = {};

  for (const line of raw.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed.startsWith('|')) continue;
    const cols = trimmed.split('|').map((c) => c.trim()).filter((_, idx, arr) => idx > 0 && idx < arr.length - 1);
    if (cols.length < 7) continue;
    const idx = parseFirstNumber(cols[0]);
    if (idx === null || idx < 1 || idx > 100) continue;
    const id = stripBackticks(cols[1]);
    if (!id || !/^[a-z0-9_]+$/i.test(id)) continue;
    const rawTuple = parseSkillTuple(cols[5]);
    const balTuple = parseSkillTuple(cols[6]);
    if (rawTuple) {
      skillOverrides[id] = {
        raw: rawTuple,
        balanced: balTuple || rawTuple,
      };
    }
  }

  const ts = `/* AUTO-GENERATED FROM cores/SKILLS.md — DO NOT EDIT MANUALLY */
import type { TunableSkillParams } from '../../types/game';

export const SKILL_PARAM_OVERRIDES_FROM_CORE: Record<
  string,
  { raw?: TunableSkillParams; balanced?: TunableSkillParams }
> = ${JSON.stringify(skillOverrides, null, 2)};
`;

  fs.mkdirSync(GENERATED_DATA_DIR, { recursive: true });
  fs.writeFileSync(path.join(GENERATED_DATA_DIR, 'skills.generated.ts'), ts, 'utf8');
  return { skills: Object.keys(skillOverrides).length };
}

function parseMdBlocks(md: string, prefix: string): Record<string, Record<string, string>> {
  const blocks: Record<string, Record<string, string>> = {};
  const re = new RegExp(`^## ${prefix} (\\S+)\\s*$`, 'gm');
  const matches = [...md.matchAll(re)];
  for (let i = 0; i < matches.length; i++) {
    const id = matches[i][1];
    const start = (matches[i].index ?? 0) + matches[i][0].length;
    const end = i + 1 < matches.length ? (matches[i + 1].index ?? md.length) : md.length;
    const rest = md.slice(start, end);
    const cut = rest.search(/\n#{2,3} /);
    const body = cut >= 0 ? rest.slice(0, cut) : rest;
    const fields: Record<string, string> = {};
    for (const line of body.split('\n')) {
      const m = line.match(/^([a-zA-Z_]+):\s*(.*)$/);
      if (m) fields[m[1]] = m[2].trim();
    }
    blocks[id] = fields;
  }
  return blocks;
}

function generateEnemiesData() {
  const enemiesPath = path.join(CORES_DIR, 'ENEMIES.md');
  if (!fs.existsSync(enemiesPath)) {
    return { enemies: 0, skills: 0, passives: 0 };
  }
  const raw = fs.readFileSync(enemiesPath, 'utf8');
  const rawSkills = parseMdBlocks(raw, 'skill');
  const rawPassives = parseMdBlocks(raw, 'passive');
  const rawEnemies = parseMdBlocks(raw, 'enemy');

  const skills = Object.fromEntries(
    Object.entries(rawSkills).map(([id, f]) => [
      id,
      {
        id,
        name: f.name || id,
        element: f.element || 'body',
        trigger: f.trigger === 'reactive' ? 'reactive' : 'active',
        procChance: Number(f.procChance) || 0,
        dmgPct: Number(f.dmgPct) || 100,
        cooldown: Number(f.cooldown) || 0,
        manaCost: Number(f.manaCost) || 0,
        effectType: f.effectType && f.effectType !== 'null' ? f.effectType : null,
        effectValue: Number(f.effectValue) || 0,
        effectDuration: Number(f.effectDuration) || 0,
        description: f.description || '',
      },
    ])
  );

  const passives = Object.fromEntries(
    Object.entries(rawPassives).map(([id, f]) => [
      id,
      {
        id,
        name: f.name || id,
        effectType: f.effectType && f.effectType !== 'null' ? f.effectType : null,
        effectValue: Number(f.effectValue) || 0,
        description: f.description || '',
      },
    ])
  );

  const enemies = Object.entries(rawEnemies).map(([id, f]) => ({
    id,
    name: f.name || id,
    tier: Number(f.tier ?? 0),
    realm: f.realm || '',
    rank: f.rank === 'boss' || f.rank === 'elite' ? f.rank : 'normal',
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
      .filter((s) => s && s !== 'null' && s in skills),
    passives: (f.passive || '')
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s && s !== 'null' && s in passives),
  }));

  const ts = `/* AUTO-GENERATED FROM cores/ENEMIES.md — DO NOT EDIT MANUALLY */
export type CoreEnemyRank = 'normal' | 'elite' | 'boss';

export interface CoreEnemySkillDef {
  id: string;
  name: string;
  element: string;
  trigger: 'active' | 'reactive';
  procChance: number;
  dmgPct: number;
  cooldown: number;
  manaCost: number;
  effectType: string | null;
  effectValue: number;
  effectDuration: number;
  description: string;
}

export interface CoreEnemyPassiveDef {
  id: string;
  name: string;
  effectType: string | null;
  effectValue: number;
  description: string;
}

export interface CoreEnemyDef {
  id: string;
  name: string;
  tier: number;
  realm: string;
  rank: CoreEnemyRank;
  element: string;
  hp: number;
  armor: number;
  mana: number;
  speed: number;
  atkMin: number;
  atkMax: number;
  critPct: number;
  dodgePct: number;
  hitPct: number;
  resist: number;
  skills: string[];
  passives: string[];
}

export const CORE_ENEMY_SKILLS: Record<string, CoreEnemySkillDef> = ${JSON.stringify(skills, null, 2)};

export const CORE_ENEMY_PASSIVES: Record<string, CoreEnemyPassiveDef> = ${JSON.stringify(passives, null, 2)};

export const CORE_ENEMIES: CoreEnemyDef[] = ${JSON.stringify(enemies, null, 2)};
`;

  fs.mkdirSync(GENERATED_DATA_DIR, { recursive: true });
  fs.writeFileSync(path.join(GENERATED_DATA_DIR, 'enemies.generated.ts'), ts, 'utf8');
  return {
    enemies: enemies.length,
    skills: Object.keys(skills).length,
    passives: Object.keys(passives).length,
  };
}

function validateCoreJson() {
  const requiredFiles = [
    'data/gameplay.json',
    'data/world.json',
    'data/starting-elements.json',
  ];
  for (const rel of requiredFiles) {
    const full = path.join(CORES_DIR, rel);
    if (!fs.existsSync(full)) {
      throw new Error(`Missing required core data file: cores/${rel}`);
    }
    JSON.parse(fs.readFileSync(full, 'utf8'));
  }
}

export function syncAllCores() {
  validateCoreJson();
  const themeTokens = generateThemeCss();
  const equipments = generateEquipmentsOverrides();
  const pets = generatePetsOverrides();
  const skills = generateSkillsOverrides();
  const enemies = generateEnemiesData();
  const hashes = computeCoreHashes();

  const manifest = {
    generatedAt: new Date().toISOString(),
    themeTokensCount: themeTokens,
    equipments,
    pets,
    skills,
    enemies,
    combinedBalanceHash: hashes.combinedBalanceHash,
    files: hashes.all,
  };
  fs.mkdirSync(GENERATED_DATA_DIR, { recursive: true });
  fs.writeFileSync(path.join(GENERATED_DATA_DIR, 'cores.manifest.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');

  console.log(
    `[sync:cores] Synced UI_THEME (${themeTokens} tokens), EQUIPMENTS (${equipments.weapons}w/${equipments.armors}a/${equipments.accessories}ac), PETS (${pets.species} species), SKILLS (${skills.skills} skills), ENEMIES (${enemies.enemies}e/${enemies.skills}s/${enemies.passives}p).`
  );
  return manifest;
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  syncAllCores();
}
