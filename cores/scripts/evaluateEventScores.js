/* ============================================================================
 * evaluateEventScores.js  —  single-file, pure JavaScript, no dependencies
 * (KHÔNG import eventScoresBuilder.js; tự chứa để copy sang project khác)
 * ----------------------------------------------------------------------------
 * MỤC TIÊU
 *   evaluateEventScores(eventScoresInput, N = 100, options?) -> Object
 *   Nhận dữ liệu eventScores.json (chuỗi JSON hoặc mảng/object đã parse) cùng
 *   N = level tối đa của cảnh giới cuối cùng, trả về object sẵn sàng ghi ra
 *   eventScores.evaluated.json gồm 2 khối chính:
 *     1) expCurve   : mốc EXP cần có cho từng level (level, expToNext, totalExp)
 *                     để người chơi đủ level gặp BOSS mà không quá khó/quá dễ.
 *     2) eventScores: bảng điểm đã cân chỉnh (scale) giữ nguyên schema gốc.
 *
 * Ý TƯỞNG CÂN BẰNG
 *   - Người chơi hoàn thành các sự kiện theo thứ tự group tăng dần (rồi theo
 *     thứ tự xuất hiện trong file).
 *   - Mục tiêu: hoàn thành khoảng TARGET_SHARE (mặc định 65%) tổng số sự kiện
 *     thì đạt level N (đủ trình đánh BOSS cuối).
 *   - Đường cong EXP: expToNext(L) = round(baseExp * growth^(L-1)), tức tăng
 *     dần theo cấp số nhân nhẹ — level đầu nhanh, về sau chậm dần hợp lý.
 *   - Vòng lặp fine-tune (testing-loop) có trần MAX_ITERATIONS, hoàn toàn xác
 *     định (không random), không thể chạy vô hạn:
 *       a. Lấy mốc K = round(TARGET_SHARE * M) sự kiện đầu tiên.
 *       b. Ngân sách EXP = tổng tu vi (đã scale) của K sự kiện đó.
 *       c. Fit growth bằng bisection để tổng đường cong = ngân sách.
 *       d. Cân lại scale = tổng đường cong / tổng tu vi gốc của K sự kiện.
 *       e. Mô phỏng lại tiến trình (có làm tròn) -> tỉ lệ sự kiện đạt level N.
 *       f. Nếu tỉ lệ lệch khỏi dải [MIN_SHARE, MAX_SHARE] thì chỉnh K ±1.
 *       g. Hội tụ khi scale không đổi và tỉ lệ nằm trong dải -> dừng sớm.
 *     Hết MAX_ITERATIONS vẫn thoát vòng lặp và báo converged = false.
 *
 * SCHEMA OUTPUT
 *   {
 *     expCurve: {
 *       maxLevel, totalEvents, eventsToReachMaxLevel, achievedEventShare,
 *       targetEventShare, growthRate, baseExp, totalExpToMaxLevel,
 *       levels: [ { level: 1, expToNext: 50, totalExp: 0 }, ... ]
 *     },
 *     eventScores: [ { eventId, group, onSuccess: { ... } } ],
 *     meta: { iterations, converged, clamped, scale, ... }
 *   }
 *
 * CÁCH DÙNG (Node) — snippet chỉ là ví dụ, file này KHÔNG tự đọc/ghi file:
 *   const fs = require('fs');
 *   const { evaluateEventScores } = require('./evaluateEventScores.js');
 *   const raw = fs.readFileSync('eventScores.json', 'utf8');
 *   const evaluated = evaluateEventScores(raw, 100); // N mặc định 100
 *   fs.writeFileSync('eventScores.evaluated.json',
 *     JSON.stringify(evaluated, null, 2), 'utf8');
 *
 * CÁCH DÙNG (trình duyệt, không cần build):
 *   <script src="evaluateEventScores.js"></script>
 *   const evaluated = evaluateEventScores(eventScoresArray, 100);
 * ========================================================================== */

(function (root) {
  'use strict';

  /* ==========================================================================
   * 1. HẰNG SỐ CẤU HÌNH CALIBRATION / TESTING-LOOP
   * ======================================================================== */

  // Level tối đa mặc định (cảnh giới cuối cùng).
  const DEFAULT_MAX_LEVEL = 100;

  // Mục tiêu: hoàn thành ~65% tổng số sự kiện là đạt level N.
  const TARGET_SHARE = 0.65;
  // Dải chấp nhận được quanh mục tiêu (tránh quá khó / quá dễ).
  const MIN_SHARE = 0.60;
  const MAX_SHARE = 0.70;

  // EXP cần để lên level 2 (level 1 -> 2). Đây là mốc neo của toàn đường cong.
  const BASE_EXP = 50;

  // Mốc neo vùng đầu game: một sự kiện trung bình ở nhóm đầu tiên (có tu vi)
  // chỉ nên bằng FIRST_EVENT_EXP_SHARE lần EXP cần để lên level 2.
  //   = 1.0  -> sự kiện đầu cho ~1 level (không quá dễ, không quá khó)
  //   < 1    -> đầu game khó lên level hơn
  //   > 1    -> đầu game lên level nhanh hơn
  const FIRST_EVENT_EXP_SHARE = 1.0;

  // Tăng trưởng tối đa giữa hai level liên tiếp (chặn đường cong dốc quá).
  const MAX_GROWTH_RATE = 1.12;

  // Trần vòng lặp fine-tune: bảo đảm KHÔNG BAO GIỜ infinite.
  const MAX_ITERATIONS = 40;
  // Số bước bisection cố định để fit growth (thuần xác định, đủ chính xác).
  const BISECTION_STEPS = 60;
  // Ngưỡng hội tụ tương đối của scale giữa hai vòng lặp.
  const SCALE_TOLERANCE = 1e-4;

  // Hệ số làm mềm cho các phần thưởng phụ (linh thạch, chính khí, ma tính,
  // stats): dùng scale^(SOFTEN) để không phóng đại quá mức khi scale lớn.
  const SECONDARY_SOFTEN = 0.6;

  /* ==========================================================================
   * 2. TIỆN ÍCH THUẦN
   * ======================================================================== */

  function isPlainObject(v) {
    return v !== null && typeof v === 'object' && !Array.isArray(v);
  }

  function isNonEmptyString(v) {
    return typeof v === 'string' && v.trim().length > 0;
  }

  function isFiniteNumber(v) {
    return typeof v === 'number' && Number.isFinite(v);
  }

  function clamp(x, lo, hi) {
    return Math.max(lo, Math.min(hi, x));
  }

  // Làm tròn phần thưởng sau scale: giá trị 0 giữ nguyên 0 (bảo toàn archetype),
  // giá trị dương luôn tối thiểu 1 để không bị "nuốt" mất phần thưởng.
  function scaleReward(value, factor) {
    if (!(value > 0)) return 0;
    return Math.max(1, Math.round(value * factor));
  }

  /* ==========================================================================
   * 3. ĐỌC INPUT + VALIDATE
   * ======================================================================== */

  // 3.1 Nhận chuỗi JSON, mảng, hoặc object có trường eventScores.
  function readInput(eventScoresInput) {
    let data = eventScoresInput;
    if (typeof data === 'string') {
      try {
        data = JSON.parse(data);
      } catch (err) {
        throw new Error('[evaluateEventScores] eventScoresInput không phải JSON hợp lệ: ' + err.message);
      }
    }
    if (Array.isArray(data)) return data;
    if (isPlainObject(data) && Array.isArray(data.eventScores)) return data.eventScores;
    throw new Error('[evaluateEventScores] eventScoresInput phải là mảng, hoặc object có mảng "eventScores".');
  }

  // 3.2 Chuẩn hóa + validate từng bản ghi; lỗi chặn -> throw, cảnh báo -> warnings[].
  function normalizeRecords(inputArray, warnings) {
    if (inputArray.length === 0) {
      throw new Error('[evaluateEventScores] eventScores rỗng — không có dữ liệu để đánh giá.');
    }
    const seen = Object.create(null);
    const records = [];
    for (let i = 0; i < inputArray.length; i++) {
      const rec = inputArray[i];
      const where = 'eventScores[' + i + ']';
      if (!isPlainObject(rec)) throw new Error('[evaluateEventScores] ' + where + ' không phải object.');
      if (!isNonEmptyString(rec.eventId)) throw new Error('[evaluateEventScores] ' + where + ' thiếu eventId hợp lệ.');
      if (seen[rec.eventId]) throw new Error('[evaluateEventScores] eventId bị trùng: "' + rec.eventId + '".');
      seen[rec.eventId] = true;
      if (!isFiniteNumber(rec.group)) throw new Error('[evaluateEventScores] "' + rec.eventId + '" thiếu group hợp lệ.');
      if (!isPlainObject(rec.onSuccess)) throw new Error('[evaluateEventScores] "' + rec.eventId + '" thiếu onSuccess.');

      const o = rec.onSuccess;
      const numericFields = ['cultivation', 'spiritStones', 'righteousness', 'demonicAffinity'];
      for (let f = 0; f < numericFields.length; f++) {
        const key = numericFields[f];
        if (!isFiniteNumber(o[key])) {
          throw new Error('[evaluateEventScores] "' + rec.eventId + '" onSuccess.' + key + ' phải là số.');
        }
        if (o[key] < 0) {
          throw new Error('[evaluateEventScores] "' + rec.eventId + '" onSuccess.' + key + ' không được âm.');
        }
      }
      if (!isPlainObject(o.stats)) throw new Error('[evaluateEventScores] "' + rec.eventId + '" onSuccess.stats phải là object.');
      const stats = {};
      const statNames = Object.keys(o.stats);
      for (let s = 0; s < statNames.length; s++) {
        const name = statNames[s];
        const val = o.stats[name];
        if (!isFiniteNumber(val) || val < 0) {
          throw new Error('[evaluateEventScores] "' + rec.eventId + '" onSuccess.stats.' + name + ' phải là số không âm.');
        }
        stats[name] = val;
      }
      if (!Array.isArray(o.otherRewards)) {
        throw new Error('[evaluateEventScores] "' + rec.eventId + '" onSuccess.otherRewards phải là mảng.');
      }
      const otherRewards = [];
      for (let r = 0; r < o.otherRewards.length; r++) {
        if (!isNonEmptyString(o.otherRewards[r])) {
          warnings.push('"' + rec.eventId + '" có otherRewards[' + r + '] không phải chuỗi hợp lệ — đã loại.');
          continue;
        }
        otherRewards.push(o.otherRewards[r]);
      }

      // Cảnh báo khi giá trị không phải số nguyên (vẫn chấp nhận, sẽ làm tròn khi scale).
      for (let f = 0; f < numericFields.length; f++) {
        const key = numericFields[f];
        if (!Number.isInteger(o[key])) warnings.push('"' + rec.eventId + '" onSuccess.' + key + ' không phải số nguyên — sẽ làm tròn.');
      }

      records.push({
        eventId: rec.eventId,
        group: rec.group,
        onSuccess: {
          cultivation: o.cultivation,
          stats: stats,
          spiritStones: o.spiritStones,
          righteousness: o.righteousness,
          demonicAffinity: o.demonicAffinity,
          otherRewards: otherRewards
        }
      });
    }
    return records;
  }

  // 3.3 Validate N.
  function validateMaxLevel(N) {
    if (!Number.isInteger(N) || N < 2) {
      throw new Error('[evaluateEventScores] N phải là số nguyên >= 2 (level tối đa của cảnh giới cuối cùng).');
    }
    if (N > 10000) {
      throw new Error('[evaluateEventScores] N quá lớn (> 10000) — hãy dùng giá trị hợp lý hơn.');
    }
  }

  /* ==========================================================================
   * 4. ĐƯỜNG CONG EXP + FIT GROWTH
   * ======================================================================== */

  // 4.1 Chi phí EXP để đi từ level L lên L+1 (L = 1..N-1).
  function buildCosts(N, baseExp, growth) {
    const costs = new Array(N); // costs[L] = exp cần để lên level L+1
    let weight = 1;
    for (let L = 1; L < N; L++) {
      costs[L] = Math.max(1, Math.round(baseExp * weight));
      weight *= growth;
    }
    return costs;
  }

  // 4.2 Tổng EXP của toàn đường cong với growth cho trước.
  function totalForGrowth(N, baseExp, growth) {
    let total = 0;
    let weight = 1;
    for (let L = 1; L < N; L++) {
      total += Math.max(1, Math.round(baseExp * weight));
      weight *= growth;
    }
    return total;
  }

  // 4.3 Fit growth sao cho tổng đường cong = budget (bisection cố định bước).
  function fitGrowth(N, baseExp, maxGrowth, budget) {
    const minTotal = totalForGrowth(N, baseExp, 1);
    const maxTotal = totalForGrowth(N, baseExp, maxGrowth);
    if (budget <= minTotal) return { growth: 1, total: minTotal, clamped: 'low' };
    if (budget >= maxTotal) return { growth: maxGrowth, total: maxTotal, clamped: 'high' };
    let lo = 1;
    let hi = maxGrowth;
    for (let i = 0; i < BISECTION_STEPS; i++) {
      const mid = (lo + hi) / 2;
      if (totalForGrowth(N, baseExp, mid) < budget) lo = mid;
      else hi = mid;
    }
    const growth = (lo + hi) / 2;
    return { growth: growth, total: totalForGrowth(N, baseExp, growth), clamped: null };
  }

  // 4.4 Dựng mảng level: expToNext (level L -> L+1) và totalExp (EXP tích lũy
  //     cần để đạt level L, bắt đầu từ 0 ở level 1).
  function buildLevels(N, costs) {
    const levels = [];
    let cumulative = 0;
    for (let L = 1; L <= N; L++) {
      levels.push({
        level: L,
        expToNext: L < N ? costs[L] : 0,
        totalExp: cumulative
      });
      if (L < N) cumulative += costs[L];
    }
    return levels;
  }

  /* ==========================================================================
   * 5. MÔ PHỎNG TIẾN TRÌNH
   * ======================================================================== */

  // 5.1 Người chơi làm lần lượt các sự kiện theo thứ tự (group tăng dần, rồi
  //     thứ tự gốc). Trả về level sau mỗi sự kiện và sự kiện thứ mấy đạt level N.
  function simulateProgression(orderedCultivation, levels, N) {
    const totalExpToLevel = new Array(N + 1);
    for (let L = 1; L <= N; L++) totalExpToLevel[L] = levels[L - 1].totalExp;

    const levelAfter = new Array(orderedCultivation.length);
    let level = 1;
    let cumulative = 0;
    let reachedAt = -1; // 1-based index of event that reaches level N
    let maxJump = 0;
    let prevLevel = 1;

    for (let i = 0; i < orderedCultivation.length; i++) {
      cumulative += orderedCultivation[i];
      while (level < N && cumulative >= totalExpToLevel[level + 1]) level++;
      levelAfter[i] = level;
      if (level - prevLevel > maxJump) maxJump = level - prevLevel;
      prevLevel = level;
      if (level === N && reachedAt === -1) reachedAt = i + 1;
    }
    return {
      levelAfter: levelAfter,
      reachedAt: reachedAt, // -1 nếu không bao giờ đạt level N
      reachedShare: reachedAt === -1 ? Infinity : reachedAt / orderedCultivation.length,
      maxJump: maxJump
    };
  }

  /* ==========================================================================
   * 6. SCALE PHẦN THƯỞNG
   * ======================================================================== */

  // 6.1 Scale toàn bộ phần thưởng theo hệ số; giữ nguyên 0 và giữ mảng otherRewards.
  function scaleRecords(records, scale) {
    const secondaryFactor = Math.pow(scale, SECONDARY_SOFTEN);
    return records.map(function (rec) {
      const o = rec.onSuccess;
      const stats = {};
      const statNames = Object.keys(o.stats);
      for (let s = 0; s < statNames.length; s++) {
        const name = statNames[s];
        const val = scaleReward(o.stats[name], secondaryFactor);
        if (val > 0) stats[name] = val;
      }
      return {
        eventId: rec.eventId,
        group: rec.group,
        onSuccess: {
          cultivation: scaleReward(o.cultivation, scale),
          stats: stats,
          spiritStones: scaleReward(o.spiritStones, secondaryFactor),
          righteousness: scaleReward(o.righteousness, secondaryFactor),
          demonicAffinity: scaleReward(o.demonicAffinity, secondaryFactor),
          otherRewards: o.otherRewards.slice()
        }
      };
    });
  }

  /* ==========================================================================
   * 7. VÒNG LẶP FINE-TUNE (BOUNDED, DETERMINISTIC)
   * ======================================================================== */

  function runCalibration(records, N, cfg, warnings) {
    const M = records.length;

    // Thứ tự hoàn thành: group tăng dần, cùng group giữ thứ tự gốc.
    const order = records.map(function (_, i) { return i; }).sort(function (a, b) {
      if (records[a].group !== records[b].group) return records[a].group - records[b].group;
      return a - b;
    });
    const orderedCultivation = order.map(function (i) { return records[i].onSuccess.cultivation; });

    // Tổng tu vi theo thứ tự hoàn thành (tiền tố).
    const prefix = new Array(M + 1);
    prefix[0] = 0;
    for (let i = 0; i < M; i++) prefix[i + 1] = prefix[i] + orderedCultivation[i];
    const totalCultivation = prefix[M];

    // Trường hợp không có tu vi nào: không thể neo đường cong, trả về trạng thái
    // ổn định (growth = 1, scale = 1) kèm cảnh báo, KHÔNG chạy vòng lặp.
    if (totalCultivation <= 0) {
      warnings.push('Tất cả sự kiện có cultivation = 0 — không thể neo đường cong EXP; giữ nguyên eventScores.');
      const costs = buildCosts(N, cfg.baseExp, 1);
      const levels = buildLevels(N, costs);
      return {
        order: order, orderedCultivation: orderedCultivation, scale: 1, growth: 1,
        costs: costs, levels: levels, clamped: null,
        iterations: 0, converged: false,
        reachedAt: -1, reachedShare: Infinity, maxJump: 0, kTarget: 0
      };
    }

    // (a) Neo vùng đầu game: trung bình tu vi của các sự kiện CÓ tu vi trong
    //     nhóm đầu tiên phải bằng FIRST_EVENT_EXP_SHARE lần EXP lên level 2.
    const firstGroup = records[order[0]].group;
    let firstGroupSum = 0;
    let firstGroupCount = 0;
    for (let i = 0; i < M; i++) {
      if (records[order[i]].group !== firstGroup) continue;
      const c = orderedCultivation[i];
      if (c > 0) { firstGroupSum += c; firstGroupCount++; }
    }
    const avgFirstGroup = firstGroupCount > 0 ? firstGroupSum / firstGroupCount : 0;
    let scale = avgFirstGroup > 0 ? (cfg.firstEventExpShare * cfg.baseExp) / avgFirstGroup : 1;

    // Mốc K: số sự kiện đầu tiên dự kiến đạt level N.
    let kTarget = clamp(Math.round(cfg.targetShare * M), 1, M);
    // Bảo đảm mốc K luôn có tu vi dương (tránh chia cho 0 khi K sự kiện đầu
    // toàn cultivation = 0).
    while (kTarget < M && prefix[kTarget] <= 0) kTarget++;
    let growth = 1;
    let costs = buildCosts(N, cfg.baseExp, 1);
    let levels = buildLevels(N, costs);
    let sim = null;
    let clamped = null;
    let converged = false;
    let iterations = 0;

    for (let iter = 1; iter <= cfg.maxIterations; iter++) {
      iterations = iter;

      // (b) Tổng EXP tích lũy (đã scale) tại sự kiện thứ K.
      const budget = prefix[kTarget] * scale;

      // (c) Fit growth bằng bisection sao cho tổng đường cong = budget.
      const fit = fitGrowth(N, cfg.baseExp, cfg.maxGrowthRate, budget);
      growth = fit.growth;
      clamped = fit.clamped;

      // (d) Nếu đường cong bị chặn (không thể fit bằng growth: N quá nhỏ so
      //     với mốc neo, hoặc điểm quá nhỏ so với baseExp), cân lại scale để
      //     tổng đường cong vẫn khớp đúng mốc K. Khi đó mốc neo vùng đầu game
      //     bị nới lỏng — đây là fallback cần thiết để không bao giờ "vô nghiệm".
      if (clamped && prefix[kTarget] > 0) {
        scale = fit.total / prefix[kTarget];
      }

      // (e) Dựng lại đường cong + mô phỏng tiến trình với giá trị đã làm tròn.
      costs = buildCosts(N, cfg.baseExp, growth);
      levels = buildLevels(N, costs);
      const scaledCultivation = orderedCultivation.map(function (c) {
        return c > 0 ? Math.max(1, Math.round(c * scale)) : 0;
      });
      sim = simulateProgression(scaledCultivation, levels, N);

      // (f) Nếu tỉ lệ sự kiện đạt level N lệch khỏi dải [minShare, maxShare],
      //     dịch mốc K một bước rồi fit lại ở vòng sau.
      let adjusted = false;
      if (sim.reachedShare < cfg.minShare && kTarget < M) {
        kTarget = Math.min(M, kTarget + 1);
        adjusted = true;
      } else if (sim.reachedShare > cfg.maxShare && kTarget > 1) {
        kTarget = Math.max(1, kTarget - 1);
        adjusted = true;
      }

      // (g) Hội tụ: tỉ lệ đã nằm trong dải và không còn phải dịch mốc K.
      if (!adjusted && sim.reachedShare >= cfg.minShare && sim.reachedShare <= cfg.maxShare) {
        converged = true;
        break;
      }

      // Nếu đã chạm biên (K = 1 hoặc K = M) mà không thể điều chỉnh thêm,
      // dừng vòng lặp để báo chưa hội tụ thay vì lặp vô ích.
      if (!adjusted) break;
    }

    if (!converged) {
      warnings.push('Vòng lặp fine-tune dừng sau ' + iterations + ' vòng mà chưa hội tụ trong dải ' +
        cfg.minShare + '–' + cfg.maxShare + ' — dùng kết quả tốt nhất hiện có.');
    }

    return {
      order: order, orderedCultivation: orderedCultivation, scale: scale, growth: growth,
      costs: costs, levels: levels, clamped: clamped,
      iterations: iterations, converged: converged,
      reachedAt: sim ? sim.reachedAt : -1,
      reachedShare: sim ? sim.reachedShare : Infinity,
      maxJump: sim ? sim.maxJump : 0,
      kTarget: kTarget
    };
  }

  /* ==========================================================================
   * 8. API CÔNG KHAI
   * ======================================================================== */

  // 8.1 Trả về { evaluated, warnings }.
  function evaluateEventScoresWithReport(eventScoresInput, N, options) {
    const maxLevel = N === undefined || N === null ? DEFAULT_MAX_LEVEL : N;
    validateMaxLevel(maxLevel);

    const opts = isPlainObject(options) ? options : {};
    const warnings = [];

    const inputArray = readInput(eventScoresInput);
    const records = normalizeRecords(inputArray, warnings);

    const cfg = {
      targetShare: isFiniteNumber(opts.targetShare) ? opts.targetShare : TARGET_SHARE,
      minShare: isFiniteNumber(opts.minShare) ? opts.minShare : MIN_SHARE,
      maxShare: isFiniteNumber(opts.maxShare) ? opts.maxShare : MAX_SHARE,
      baseExp: isFiniteNumber(opts.baseExp) ? opts.baseExp : BASE_EXP,
      firstEventExpShare: isFiniteNumber(opts.firstEventExpShare) ? opts.firstEventExpShare : FIRST_EVENT_EXP_SHARE,
      maxGrowthRate: isFiniteNumber(opts.maxGrowthRate) ? opts.maxGrowthRate : MAX_GROWTH_RATE,
      maxIterations: Number.isInteger(opts.maxIterations) && opts.maxIterations > 0
        ? Math.min(opts.maxIterations, 200) : MAX_ITERATIONS
    };
    if (cfg.minShare > cfg.maxShare || cfg.targetShare < cfg.minShare || cfg.targetShare > cfg.maxShare) {
      throw new Error('[evaluateEventScores] Cấu hình tỉ lệ không hợp lệ: cần minShare <= targetShare <= maxShare.');
    }

    const cal = runCalibration(records, maxLevel, cfg, warnings);

    // Scale lại toàn bộ bản ghi, giữ nguyên thứ tự gốc của input.
    const scaled = scaleRecords(records, cal.scale);

    // Mô phỏng lại trên bảng đã scale (để báo cáo kết quả cuối cùng chính xác).
    const orderedScaled = cal.order.map(function (i) { return scaled[i].onSuccess.cultivation; });
    const finalSim = simulateProgression(orderedScaled, cal.levels, maxLevel);

    const evaluated = {
      expCurve: {
        maxLevel: maxLevel,
        totalEvents: records.length,
        eventsToReachMaxLevel: finalSim.reachedAt === -1 ? null : finalSim.reachedAt,
        achievedEventShare: finalSim.reachedShare === Infinity
          ? null : Math.round(finalSim.reachedShare * 1000) / 1000,
        targetEventShare: cfg.targetShare,
        acceptableShareRange: [cfg.minShare, cfg.maxShare],
        growthRate: Math.round(cal.growth * 100000) / 100000,
        baseExp: cfg.baseExp,
        totalExpToMaxLevel: cal.levels[maxLevel - 1].totalExp,
        levels: cal.levels
      },
      eventScores: scaled,
      meta: {
        iterations: cal.iterations,
        converged: cal.converged,
        clamped: cal.clamped,
        scale: Math.round(cal.scale * 10000) / 10000,
        secondaryScale: Math.round(Math.pow(cal.scale, SECONDARY_SOFTEN) * 10000) / 10000,
        maxLevelsGainedInOneEvent: finalSim.maxJump,
        targetEventCount: cal.kTarget
      }
    };

    if (typeof opts.onWarning === 'function') {
      for (let i = 0; i < warnings.length; i++) opts.onWarning(warnings[i]);
    }
    return { evaluated: evaluated, warnings: warnings };
  }

  // 8.2 API chính: trả về object sẵn sàng ghi ra eventScores.evaluated.json.
  function evaluateEventScores(eventScoresInput, N, options) {
    return evaluateEventScoresWithReport(eventScoresInput, N, options).evaluated;
  }

  evaluateEventScores.withReport = evaluateEventScoresWithReport;

  /* ==========================================================================
   * 9. EXPORT (CommonJS + global cho trình duyệt)
   * ======================================================================== */
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = evaluateEventScores;
    module.exports.evaluateEventScores = evaluateEventScores;
    module.exports.evaluateEventScoresWithReport = evaluateEventScoresWithReport;
  }
  if (root) {
    root.evaluateEventScores = evaluateEventScores;
    root.evaluateEventScoresWithReport = evaluateEventScoresWithReport;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
