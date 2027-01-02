/* ============================================================================
 * eventScoresBuilder.js  —  single-file, pure JavaScript, no dependencies
 * ----------------------------------------------------------------------------
 * MỤC TIÊU
 *   Sinh bảng điểm thưởng "onSuccess" cho từng sự kiện trong story.json.
 *   eventScoresBuilder(storyInput, options?) -> Array<EventScore>
 *   Kết quả có ĐÚNG MỘT bản ghi cho mỗi eventId (kể cả sự kiện không có thưởng:
 *   các lượng cộng bằng 0, stats = {}, otherRewards = []).
 *
 * SCHEMA MỖI BẢN GHI
 *   {
 *     eventId: "ev.xxx",
 *     group: 1,                          // khớp group của sự kiện trong story
 *     onSuccess: {
 *       cultivation: 15,                 // tu vi
 *       stats: { physique: 1 },          // tên chỉ số -> lượng cộng
 *       spiritStones: 10,                // linh thạch
 *       righteousness: 2,                // chính khí
 *       demonicAffinity: 0,              // ma tính
 *       otherRewards: ["reward.phap-bao"] // ID hợp lệ (mảng rỗng nếu không có)
 *     }
 *   }
 *
 * PHẠM VI
 *   - Chỉ mô tả phần thưởng khi sự kiện mở khóa THÀNH CÔNG.
 *   - KHÔNG định nghĩa hình phạt thất bại, KHÔNG định vị trí/thời điểm trên map,
 *     KHÔNG đọc tọa độ hay dữ liệu địa hình.
 *   - Thuần xác định (không random): cùng input luôn ra cùng output.
 *
 * CODE FLOW (tóm tắt)
 *   1. readInput()        : nhận chuỗi JSON hoặc object đã parse -> object story
 *   2. validateStory()    : lỗi chặn -> throw Error; cảnh báo -> warnings[]
 *   3. buildCatalog()     : chỉ mục reward (id -> loại) + danh sách tên chỉ số
 *   4. for each event:
 *        a. resolveGroupInfo()   : đơn vị tu vi của group (maxCultivation)
 *        b. computeDifficulty()  : độ khó 1..5 từ kind, boss, unlock, secretRealm...
 *        c. pickArchetype()      : chọn kiểu thưởng theo hash(eventId) + trọng số
 *        d. computeRewards()     : tính từng trường theo hệ số archetype * độ khó
 *        e. normalizeRecord()    : ép schema, mặc định 0 / {} / []
 *   5. ensureDiversity()  : bảo đảm luôn có archetype "chỉ tu vi" và "không tu vi"
 *   6. trả về mảng đã sẵn sàng JSON.stringify -> ghi eventScores.json
 *
 * CÁCH DÙNG (Node) — snippet chỉ là ví dụ, file này KHÔNG tự đọc/ghi file:
 *   const fs = require('fs');
 *   const { eventScoresBuilder, eventScoresBuilderWithReport } = require('./eventScoresBuilder.js');
 *   const raw = fs.readFileSync('story.txt', 'utf8');
 *   const scores = eventScoresBuilder(raw);            // -> mảng bản ghi
 *   fs.writeFileSync('eventScores.json', JSON.stringify(scores, null, 2), 'utf8');
 *   // hoặc lấy kèm cảnh báo:
 *   const { scores: s2, warnings } = eventScoresBuilderWithReport(raw);
 *
 * CÁCH DÙNG (trình duyệt, không cần build):
 *   <script src="eventScoresBuilder.js"></script>
 *   const scores = eventScoresBuilder(storyObjectOrJsonString);
 * ========================================================================== */

(function (root) {
  'use strict';

  /* ==========================================================================
   * 1. HẰNG SỐ CẤU HÌNH HEURISTIC (chỉnh ở đây khi muốn cân bằng lại)
   * ======================================================================== */

  // Hệ số nhân độ khó theo tier 1..5 (tier thấp = dễ).
  const DIFFICULTY_MULTIPLIER = [0, 0.8, 1.0, 1.2, 1.4, 1.7];

  // Điểm độ khó cơ bản theo "kind" của sự kiện (không có trong bảng -> 2).
  const KIND_DIFFICULTY = {
    story: 1, social: 1, ally: 1, travel: 2, reward: 2, secret: 2,
    cultivation: 2, battle: 3, trial: 3, dungeon: 4, boss: 5, ending: 2
  };

  // Cộng thêm điểm độ khó khi sự kiện có dấu hiệu đặc biệt.
  const DIFFICULTY_BONUS = {
    requiresPeakCultivation: 1, // unlock.requiresPeakCultivation === true
    secretRealm: 1,             // có secretRealmId
    inheritance: 1,             // có inheritanceId
    boss: 2                     // có trường boss
  };

  // Đơn vị tu vi gốc cho group 1 khi story không cung cấp maxCultivation.
  const FALLBACK_GROUP_UNIT = 100;
  // Tăng trưởng đơn vị tu vi theo số thứ tự group khi thiếu maxCultivation.
  const FALLBACK_GROUP_GROWTH = 1.6;

  // Tỉ lệ cultivation so với đơn vị tu vi của group (trước khi nhân độ khó).
  // 0 = archetype đó KHÔNG tăng tu vi.
  const CULTIVATION_SHARE = {
    'cultivation-only': 0.22, // CHỈ tu vi (không linh thạch, không stats)
    'stone-and-stat': 0,      // KHÔNG tu vi, tăng linh thạch + stats
    'balanced': 0.16,
    'stat-focus': 0.08,
    'reward-only': 0,         // chỉ otherRewards
    'tribute': 0.32           // phần thưởng boss
  };

  // Tỉ lệ linh thạch (nhân với STONE_BASE * groupPower * độ khó).
  const STONE_BASE = 10;
  const STONE_SHARE = {
    'cultivation-only': 0, // KHÔNG linh thạch
    'stone-and-stat': 1.3,
    'balanced': 1.0,
    'stat-focus': 0.5,
    'reward-only': 0,
    'tribute': 1.2
  };

  // Tỉ lệ stats (nhân với giá trị chỉ số cơ bản). 0 = stats = {}.
  const STAT_SHARE = {
    'cultivation-only': 0,
    'stone-and-stat': 1.2,
    'balanced': 1.0,
    'stat-focus': 1.7,
    'reward-only': 0,
    'tribute': 1.2
  };

  // Chính khí: giá trị gốc * share * độ khó.
  const RIGHTEOUSNESS_BASE = 3;
  const RIGHTEOUSNESS_SHARE = {
    'cultivation-only': 0.3, 'stone-and-stat': 0.2, 'balanced': 1.0,
    'stat-focus': 0.5, 'reward-only': 0, 'tribute': 1.0
  };

  // Ma tính: chỉ xuất hiện ở sự kiện "tà khí" (xem DARK_KEYWORDS / kind).
  const DEMONIC_BASE = 2;
  const DEMONIC_SHARE = {
    'cultivation-only': 0.4, 'stone-and-stat': 0.3, 'balanced': 0.6,
    'stat-focus': 0.5, 'reward-only': 0, 'tribute': 1.0
  };
  const DARK_KINDS = { battle: true, dungeon: true, boss: true, trial: true };
  const DARK_KEYWORDS = ['ma ', 'ma tộc', 'ma giới', 'ma tu', 'cổ ma', 'quỷ', 'huyết', 'tà ', 'trụy', 'âm ', 'độc', 'yêu thú', 'cấm địa'];

  // Bảng archetype: trọng số chọn + điều kiện reward cần có.
  //   requires: các loại reward BẮT BUỘC phải có trong rewardIds của sự kiện.
  //   bossOnly: chỉ dành cho sự kiện boss.
  const ARCHETYPES = [
    { name: 'cultivation-only', weight: 26, requires: ['cultivation'], bossOnly: false },
    { name: 'stone-and-stat', weight: 20, requires: ['spiritStones'], bossOnly: false },
    { name: 'balanced', weight: 22, requires: [], bossOnly: false },
    { name: 'stat-focus', weight: 16, requires: [], bossOnly: false },
    { name: 'reward-only', weight: 10, requires: ['other'], bossOnly: false },
    { name: 'tribute', weight: 100, requires: [], bossOnly: true }
  ];

  // Phân loại reward theo từ khóa trong id/mô tả (không phụ thuộc tên story).
  const REWARD_TAG_RULES = [
    { tag: 'cultivation', pattern: /(tu[-_ ]?vi|cultivation|exp)/i },
    { tag: 'spiritStones', pattern: /(linh[-_ ]?thach|spirit[-_ ]?stone|stone)/i },
    { tag: 'righteousness', pattern: /(uy[-_ ]?tin|chinh[-_ ]?khi|righteous|reputation|honor)/i }
  ];

  // Danh sách tên chỉ số mặc định (dùng khi story không khai báo catalog stats).
  const DEFAULT_STAT_NAMES = ['physique', 'spirit', 'perception', 'fortune'];

  // Số chỉ số tối đa mỗi sự kiện.
  const MAX_STATS_PER_EVENT = 2;

  /* ==========================================================================
   * 2. TIỆN ÍCH THUẦN (hash tất định, ép số, clone)
   * ======================================================================== */

  // FNV-1a 32-bit: băm chuỗi -> số nguyên không dấu, thuần xác định.
  function fnv1a(str) {
    let h = 0x811c9dc5;
    const s = String(str);
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0;
    }
    return h >>> 0;
  }

  // Lấy số trong [0, 1) từ hash để chọn archetype/chỉ số một cách tất định.
  function unitHash(seed, salt) {
    return fnv1a(seed + '|' + salt) / 4294967296;
  }

  // Làm tròn không âm.
  function nonNegInt(x) {
    const n = Math.round(Number(x));
    return Number.isFinite(n) && n > 0 ? n : 0;
  }

  function isPlainObject(v) {
    return v !== null && typeof v === 'object' && !Array.isArray(v);
  }

  function isNonEmptyString(v) {
    return typeof v === 'string' && v.trim().length > 0;
  }

  /* ==========================================================================
   * 3. ĐỌC INPUT + VALIDATE
   * ======================================================================== */

  // 3.1 Chuẩn hóa input: chuỗi JSON -> object; object -> dùng trực tiếp.
  function readInput(storyInput) {
    if (typeof storyInput === 'string') {
      let parsed;
      try {
        parsed = JSON.parse(storyInput);
      } catch (err) {
        throw new Error('[eventScoresBuilder] storyInput không phải JSON hợp lệ: ' + err.message);
      }
      if (!isPlainObject(parsed)) {
        throw new Error('[eventScoresBuilder] storyInput phải là object JSON ở cấp gốc.');
      }
      return parsed;
    }
    if (isPlainObject(storyInput)) return storyInput;
    throw new Error('[eventScoresBuilder] storyInput phải là chuỗi JSON hoặc object đã parse.');
  }

  // 3.2 Validate: lỗi chặn (throw) vs cảnh báo (warnings[]).
  function validateStory(story, warnings) {
    if (!Array.isArray(story.events)) {
      throw new Error('[eventScoresBuilder] story thiếu mảng "events".');
    }
    const seen = Object.create(null);
    for (let i = 0; i < story.events.length; i++) {
      const ev = story.events[i];
      const where = 'events[' + i + ']';
      if (!isPlainObject(ev)) {
        throw new Error('[eventScoresBuilder] ' + where + ' không phải object.');
      }
      if (!isNonEmptyString(ev.eventId)) {
        throw new Error('[eventScoresBuilder] ' + where + ' thiếu eventId hợp lệ.');
      }
      if (seen[ev.eventId]) {
        throw new Error('[eventScoresBuilder] eventId bị trùng: "' + ev.eventId + '".');
      }
      seen[ev.eventId] = true;
      if (typeof ev.group !== 'number' || !Number.isFinite(ev.group)) {
        throw new Error('[eventScoresBuilder] sự kiện "' + ev.eventId + '" thiếu group hợp lệ.');
      }
      if (ev.rewardIds !== undefined && !Array.isArray(ev.rewardIds)) {
        throw new Error('[eventScoresBuilder] sự kiện "' + ev.eventId + '" có rewardIds sai kiểu (phải là mảng).');
      }
      if (ev.rewardIds) {
        for (let j = 0; j < ev.rewardIds.length; j++) {
          if (typeof ev.rewardIds[j] !== 'string' || !ev.rewardIds[j].trim()) {
            warnings.push('Sự kiện "' + ev.eventId + '" có rewardIds[' + j + '] không phải chuỗi hợp lệ — đã bỏ qua.');
          }
        }
      }
      if (ev.unlock !== undefined && !isPlainObject(ev.unlock)) {
        warnings.push('Sự kiện "' + ev.eventId + '" có unlock sai kiểu — bỏ qua dữ liệu unlock.');
      }
    }
  }

  /* ==========================================================================
   * 4. CHỈ MỤC REWARD + TÊN CHỈ SỐ
   * ======================================================================== */

  // 4.1 Xác định loại của một reward: cultivation | spiritStones | righteousness | other.
  function classifyReward(id, description) {
    const text = String(id || '') + ' ' + String(description || '');
    for (let i = 0; i < REWARD_TAG_RULES.length; i++) {
      if (REWARD_TAG_RULES[i].pattern.test(text)) return REWARD_TAG_RULES[i].tag;
    }
    return 'other';
  }

  // 4.2 Dựng catalog: Map id -> loại reward (từ story.rewards nếu có).
  function buildRewardCatalog(story, warnings) {
    const catalog = Object.create(null);
    if (Array.isArray(story.rewards)) {
      for (let i = 0; i < story.rewards.length; i++) {
        const r = story.rewards[i];
        if (!isPlainObject(r) || !isNonEmptyString(r.id)) {
          warnings.push('story.rewards[' + i + '] thiếu id hợp lệ — bỏ qua.');
          continue;
        }
        catalog[r.id] = classifyReward(r.id, r.description);
      }
    } else if (story.rewards !== undefined) {
      warnings.push('story.rewards không phải mảng — bỏ qua catalog reward.');
    }
    return catalog;
  }

  // 4.3 Tên chỉ số: lấy từ story.stats nếu có, nếu không dùng mặc định.
  function resolveStatNames(story) {
    const out = [];
    const src = story.stats || story.statNames || story.statsCatalog;
    if (Array.isArray(src)) {
      for (let i = 0; i < src.length; i++) {
        const s = src[i];
        if (typeof s === 'string' && s.trim()) out.push(s.trim());
        else if (isPlainObject(s) && isNonEmptyString(s.id || s.name)) out.push(String(s.id || s.name).trim());
      }
    }
    return out.length ? out : DEFAULT_STAT_NAMES.slice();
  }

  // 4.4 Chỉ mục group: group -> { maxCultivation, index }.
  function buildGroupIndex(story) {
    const idx = Object.create(null);
    const list = Array.isArray(story.groups) ? story.groups : [];
    for (let i = 0; i < list.length; i++) {
      const g = list[i];
      if (isPlainObject(g) && typeof g.group === 'number') {
        idx[g.group] = { maxCultivation: Number(g.maxCultivation) || 0, order: i };
      }
    }
    return idx;
  }

  /* ==========================================================================
   * 5. ĐỘ KHÓ + ARCHETYPE
   * ======================================================================== */

  // 5.1 Điểm độ khó 1..5 của sự kiện.
  function computeDifficulty(ev) {
    const kind = typeof ev.kind === 'string' ? ev.kind.toLowerCase() : '';
    let score = KIND_DIFFICULTY[kind] !== undefined ? KIND_DIFFICULTY[kind] : 2;
    if (isPlainObject(ev.unlock) && ev.unlock.requiresPeakCultivation === true) score += DIFFICULTY_BONUS.requiresPeakCultivation;
    if (isNonEmptyString(ev.secretRealmId)) score += DIFFICULTY_BONUS.secretRealm;
    if (isNonEmptyString(ev.inheritanceId)) score += DIFFICULTY_BONUS.inheritance;
    if (ev.boss) score += DIFFICULTY_BONUS.boss;
    return Math.max(1, Math.min(5, score));
  }

  // 5.2 Các loại reward mà sự kiện thực sự cung cấp (từ rewardIds hợp lệ).
  function resolveRewardTags(ev, catalog) {
    const tags = { cultivation: false, spiritStones: false, righteousness: false, other: false };
    const validOther = [];
    const ids = Array.isArray(ev.rewardIds) ? ev.rewardIds : [];
    for (let i = 0; i < ids.length; i++) {
      const id = ids[i];
      if (typeof id !== 'string' || !id.trim()) continue;
      let kind;
      if (Object.prototype.hasOwnProperty.call(catalog, id)) {
        kind = catalog[id];
      } else if (Object.keys(catalog).length === 0) {
        // Story không có catalog reward: vẫn phân loại theo từ khóa trong id.
        kind = classifyReward(id, '');
      } else {
        kind = null; // ID không tồn tại trong story.rewards -> để caller cảnh báo
      }
      if (kind === null) continue;
      if (kind === 'cultivation') tags.cultivation = true;
      else if (kind === 'spiritStones') tags.spiritStones = true;
      else if (kind === 'righteousness') tags.righteousness = true;
      else { tags.other = true; validOther.push(id); }
    }
    return { tags: tags, otherRewards: validOther };
  }

  // 5.3 Chọn archetype: lọc archetype đủ điều kiện rồi bốc theo trọng số bằng hash.
  function pickArchetype(ev, tags, difficulty) {
    const isBoss = !!ev.boss || (typeof ev.kind === 'string' && ev.kind.toLowerCase() === 'boss');
    const candidates = [];
    let totalWeight = 0;
    for (let i = 0; i < ARCHETYPES.length; i++) {
      const a = ARCHETYPES[i];
      if (a.bossOnly !== isBoss) continue;
      let ok = true;
      for (let r = 0; r < a.requires.length; r++) {
        if (!tags[a.requires[r]]) { ok = false; break; }
      }
      if (!ok) continue;
      candidates.push(a);
      totalWeight += a.weight;
    }
    if (!candidates.length) return 'balanced';
    let roll = unitHash(ev.eventId, 'archetype') * totalWeight;
    for (let i = 0; i < candidates.length; i++) {
      roll -= candidates[i].weight;
      if (roll < 0) return candidates[i].name;
    }
    return candidates[candidates.length - 1].name;
  }

  /* ==========================================================================
   * 6. TÍNH ĐIỂM CHO MỘT SỰ KIỆN
   * ======================================================================== */

  // 6.1 Đơn vị tu vi của group: ưu tiên maxCultivation trong story.
  function resolveGroupUnit(group, groupIndex) {
    const info = groupIndex[group];
    if (info && info.maxCultivation > 0) return info.maxCultivation;
    return Math.round(FALLBACK_GROUP_UNIT * Math.pow(FALLBACK_GROUP_GROWTH, Math.max(0, group - 1)));
  }

  // 6.2 Sinh bản ghi điểm cho một sự kiện.
  function scoreEvent(ev, ctx) {
    const group = ev.group;
    const unit = resolveGroupUnit(group, ctx.groupIndex);
    const groupPower = unit / 100; // 1 với group 1; tăng dần theo cảnh giới
    const difficulty = computeDifficulty(ev);
    const diffMult = DIFFICULTY_MULTIPLIER[difficulty];
    const resolved = resolveRewardTags(ev, ctx.catalog);

    // Cảnh báo khi rewardIds chứa ID không tồn tại trong story.rewards.
    if (Array.isArray(ev.rewardIds) && Object.keys(ctx.catalog).length > 0) {
      for (let i = 0; i < ev.rewardIds.length; i++) {
        const id = ev.rewardIds[i];
        if (typeof id === 'string' && id.trim() && !Object.prototype.hasOwnProperty.call(ctx.catalog, id)) {
          ctx.warnings.push('Sự kiện "' + ev.eventId + '" tham chiếu reward không tồn tại: "' + id + '" — đã loại khỏi otherRewards.');
        }
      }
    }

    const archetype = pickArchetype(ev, resolved.tags, difficulty);
    const hasAnyTag = resolved.tags.cultivation || resolved.tags.spiritStones || resolved.tags.righteousness || resolved.tags.other;

    // --- cultivation ---
    let cultivation = 0;
    if (resolved.tags.cultivation) {
      cultivation = nonNegInt(unit * CULTIVATION_SHARE[archetype] * diffMult);
    }

    // --- spiritStones ---
    let spiritStones = 0;
    if (resolved.tags.spiritStones) {
      spiritStones = nonNegInt(STONE_BASE * groupPower * STONE_SHARE[archetype] * diffMult);
    }

    // --- stats ---
    const stats = {};
    if (resolved.tags.cultivation || resolved.tags.spiritStones || resolved.tags.other) {
      const statShare = STAT_SHARE[archetype];
      if (statShare > 0) {
        const count = Math.min(MAX_STATS_PER_EVENT, ctx.statNames.length,
          unitHash(ev.eventId, 'statCount') < 0.55 ? 1 : 2);
        const baseStat = (1 + 0.6 * difficulty) * Math.pow(Math.max(1, groupPower), 0.35) * statShare;
        for (let k = 0; k < count; k++) {
          const idx = Math.floor(unitHash(ev.eventId, 'statName' + k) * ctx.statNames.length) % ctx.statNames.length;
          const name = ctx.statNames[(idx + k) % ctx.statNames.length];
          const value = nonNegInt(baseStat * (0.8 + 0.4 * unitHash(ev.eventId, 'statVal' + k)));
          if (value > 0) stats[name] = (stats[name] || 0) + value;
        }
      }
    }

    // --- righteousness ---
    let righteousness = 0;
    if (resolved.tags.righteousness) {
      righteousness = nonNegInt(RIGHTEOUSNESS_BASE * RIGHTEOUSNESS_SHARE[archetype] * diffMult);
    }

    // --- demonicAffinity: chỉ với sự kiện tà khí ---
    let demonicAffinity = 0;
    const isDark = !!DARK_KINDS[String(ev.kind || '').toLowerCase()] ||
      DARK_KEYWORDS.some(function (kw) { return String(ev.text || '').toLowerCase().indexOf(kw) >= 0; });
    if (isDark && unitHash(ev.eventId, 'demonic') < 0.45) {
      demonicAffinity = nonNegInt(DEMONIC_BASE * DEMONIC_SHARE[archetype] * diffMult *
        (0.6 + 0.6 * unitHash(ev.eventId, 'demonicVal')));
    }

    // --- otherRewards: mọi reward không thuộc 3 loại lõi, giữ nguyên ID hợp lệ ---
    const otherRewards = resolved.otherRewards.slice();

    return {
      eventId: ev.eventId,
      group: group,
      onSuccess: {
        cultivation: cultivation,
        stats: stats,
        spiritStones: spiritStones,
        righteousness: righteousness,
        demonicAffinity: demonicAffinity,
        otherRewards: otherRewards
      },
      _meta: { archetype: archetype, difficulty: difficulty, hasAnyTag: hasAnyTag }
    };
  }

  /* ==========================================================================
   * 7. ĐẢM BẢO ĐA DẠNG ARCHETYPE
   *    - Có ít nhất 1 sự kiện cultivation > 0 nhưng spiritStones = 0 và stats = {}
   *    - Có ít nhất 1 sự kiện cultivation = 0 nhưng spiritStones > 0 hoặc stats > 0
   * ======================================================================== */
  function ensureDiversity(records, ctx) {
    const hasCultOnly = records.some(function (r) {
      const o = r.onSuccess;
      return o.cultivation > 0 && o.spiritStones === 0 && Object.keys(o.stats).length === 0;
    });
    const hasNoCult = records.some(function (r) {
      const o = r.onSuccess;
      return o.cultivation === 0 && (o.spiritStones > 0 || Object.keys(o.stats).length > 0);
    });

    if (hasCultOnly && hasNoCult) return;

    // Ghi đè tất định lên sự kiện phù hợp đầu tiên (ưu tiên không phải boss).
    for (let i = 0; i < records.length; i++) {
      const r = records[i];
      const o = r.onSuccess;
      if (!hasCultOnly && r._meta.hasAnyTag && o.cultivation > 0 && o.spiritStones > 0 &&
          Object.keys(o.stats).length > 0 && r._meta.archetype !== 'tribute') {
        const unit = resolveGroupUnit(r.group, ctx.groupIndex);
        o.cultivation = nonNegInt(unit * CULTIVATION_SHARE['cultivation-only'] * DIFFICULTY_MULTIPLIER[r._meta.difficulty]);
        o.spiritStones = 0;
        o.stats = {};
        r._meta.archetype = 'cultivation-only';
        hasCultOnly = true;
      } else if (!hasNoCult && r._meta.hasAnyTag && o.cultivation > 0 &&
                 (o.spiritStones > 0 || Object.keys(o.stats).length > 0) && r._meta.archetype !== 'tribute') {
        const unit = resolveGroupUnit(r.group, ctx.groupIndex);
        const groupPower = unit / 100;
        o.cultivation = 0;
        o.spiritStones = nonNegInt(STONE_BASE * groupPower * STONE_SHARE['stone-and-stat'] * DIFFICULTY_MULTIPLIER[r._meta.difficulty]);
        const statName = ctx.statNames[Math.floor(unitHash(r.eventId, 'statName0') * ctx.statNames.length) % ctx.statNames.length];
        const statVal = nonNegInt((1 + 0.6 * r._meta.difficulty) * Math.pow(Math.max(1, groupPower), 0.35) * STAT_SHARE['stone-and-stat']);
        if (statVal > 0) o.stats = (function () { const s = {}; s[statName] = statVal; return s; })();
        r._meta.archetype = 'stone-and-stat';
        hasNoCult = true;
      }
      if (hasCultOnly && hasNoCult) break;
    }
  }

  /* ==========================================================================
   * 8. API CÔNG KHAI
   * ======================================================================== */

  // 8.1 Trả về { scores, warnings }.
  function eventScoresBuilderWithReport(storyInput, options) {
    const opts = isPlainObject(options) ? options : {};
    const warnings = [];
    const story = readInput(storyInput);
    validateStory(story, warnings);

    const ctx = {
      warnings: warnings,
      catalog: buildRewardCatalog(story, warnings),
      statNames: resolveStatNames(story),
      groupIndex: buildGroupIndex(story)
    };

    const records = [];
    for (let i = 0; i < story.events.length; i++) {
      records.push(scoreEvent(story.events[i], ctx));
    }

    ensureDiversity(records, ctx);

    // Bỏ metadata nội bộ, chỉ giữ schema công khai.
    const scores = records.map(function (r) {
      return { eventId: r.eventId, group: r.group, onSuccess: r.onSuccess };
    });

    if (typeof opts.onWarning === 'function') {
      for (let i = 0; i < warnings.length; i++) opts.onWarning(warnings[i]);
    }
    return { scores: scores, warnings: warnings };
  }

  // 8.2 API chính: trả về mảng bản ghi.
  function eventScoresBuilder(storyInput, options) {
    return eventScoresBuilderWithReport(storyInput, options).scores;
  }

  eventScoresBuilder.withReport = eventScoresBuilderWithReport;

  /* ==========================================================================
   * 9. EXPORT (CommonJS + global cho trình duyệt)
   * ======================================================================== */
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = eventScoresBuilder;
    module.exports.eventScoresBuilder = eventScoresBuilder;
    module.exports.eventScoresBuilderWithReport = eventScoresBuilderWithReport;
  }
  if (root) {
    root.eventScoresBuilder = eventScoresBuilder;
    root.eventScoresBuilderWithReport = eventScoresBuilderWithReport;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
