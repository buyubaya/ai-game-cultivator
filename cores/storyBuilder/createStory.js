/**
 * createStory.js — BUILD-TIME ONLY AI storyline generator
 * ------------------------------------------------------------------
 * Chức năng:
 *   Đọc dữ liệu cốt truyện gốc `story.original.json` (do `extractStory.js` trích xuất)
 *   và dùng Gemini (`gemini-helium` qua `@google/genai` Interactions API) để biên soạn
 *   1 lần duy nhất thành tuyến truyện riêng cho người chơi: `story.generated.json`.
 *
 * Nguyên tắc bắt buộc:
 *   - CHỈ dùng trong quá trình build / chạy Node CLI. KHÔNG BAO GIỜ import vào UI trình duyệt.
 *   - Người chơi là một TU SĨ CÙNG THỜI ĐẠI với nhân vật chính nguyên tác (không đóng thế):
 *     tùy từng lựa chọn mà người chơi có thể chạm mặt, kết giao, cạnh tranh hoặc hoàn toàn
 *     tránh mặt nhân vật gốc và đi con đường độc lập.
 *   - Giữ nguyên 100% ID & cấu trúc cho bản đồ/bí cảnh/truyền thừa/boss:
 *     `eventId`, `group`, `kind`, `unlock`, `locationId`, `characterIds`, `rewardIds`,
 *     `secretRealmId`, `inheritanceId`, `boss`, `groups[].bossEventId`,
 *     `locations`, `characters`, `rewards`, `secretRealms`, `inheritances`.
 *   - Không ngụy tạo dữ liệu khi thiếu GEMINI_API_KEY hoặc lỗi API.
 *
 * Cách chạy:
 *   npm run build:story
 *   # hoặc:
 *   node cores/storyBuilder/createStory.js [--input path] [--output path] [--group N]
 */

import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DEFAULT_INPUT = path.join(__dirname, 'story.original.json');
const DEFAULT_OUTPUT = path.join(__dirname, 'story.generated.json');
const DEFAULT_MODEL = 'gemini-helium';

const ALLOWED_PRESENCE = new Set([
  'direct_encounter',
  'rumor_echo',
  'shared_location',
  'independent',
]);

const ALLOWED_CONTACT_EFFECT = new Set([
  'meet',
  'befriend',
  'rival',
  'avoid',
  'none',
]);

const ALLOWED_RECURRENCE = new Set(['once', 'periodic']);

const GROUP_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    groupSummary: {
      type: 'string',
      description: 'Tóm tắt 1-2 câu bối cảnh của khu vực này dưới góc nhìn một tu sĩ cùng thời đại.',
    },
    events: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          eventId: {
            type: 'string',
            description: 'Giữ nguyên chính xác eventId từ đầu vào.',
          },
          title: {
            type: 'string',
            description: 'Tiêu đề ngắn gọn (4-10 từ) giàu chất tu tiên cho sự kiện của người chơi.',
          },
          playerPerspective: {
            type: 'string',
            description: 'Một câu ngắn giải thích vai trò/cơ duyên của người chơi tại sự kiện này.',
          },
          protagonistPresence: {
            type: 'string',
            enum: ['direct_encounter', 'rumor_echo', 'shared_location', 'independent'],
            description: 'Mức độ hiện diện của nhân vật chính nguyên tác trong sự kiện này.',
          },
          text: {
            type: 'string',
            description:
              'Mô tả sự kiện 2-4 câu viết ở ngôi thứ hai ("ngươi" / "đạo hữu") cho tu sĩ cùng thời đại, KHÔNG đóng thế nhân vật chính nguyên tác.',
          },
          karmaRequirement: {
            type: 'object',
            description:
              'Tùy chọn: yêu cầu chỉ số ẩn nhân quả (0-100, mốc trung lập 50) để mở sự kiện này.',
            properties: {
              min: {
                type: 'number',
                description: 'Ngưỡng Chính khí tối thiểu (vd: 65 hoặc 70).',
              },
              max: {
                type: 'number',
                description: 'Ngưỡng Ma tính tối đa (vd: 30 hoặc 15).',
              },
              label: {
                type: 'string',
                description: 'Gợi ý đạo tâm ngắn gọn (không ghi thẳng con số karma nếu muốn giữ ẩn).',
              },
            },
          },
          choices: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                choiceId: {
                  type: 'string',
                  description: 'Mã định danh lựa chọn không dấu, nối bằng dấu gạch ngang.',
                },
                text: {
                  type: 'string',
                  description: 'Nhãn lựa chọn ngắn gọn, rõ hành động.',
                },
                contactEffect: {
                  type: 'string',
                  enum: ['meet', 'befriend', 'rival', 'avoid', 'none'],
                  description:
                    'Hệ quả đối với mối quan hệ với nhân vật chính nguyên tác (meet/befriend/rival nếu tiếp xúc, avoid nếu chủ động rẽ lối tránh mặt, none nếu độc lập).',
                },
                outcomeType: {
                  type: 'string',
                  enum: ['neutral', 'reward', 'risky', 'combat'],
                  description:
                    'Loại hệ quả: combat (bắt buộc chiến đấu thắng mới có thưởng — bắt buộc cho mọi nhánh nhận thưởng ở boss/truyền thừa), neutral (không thưởng cũng không phạt gì), reward (có thưởng thường), risky (mạo hiểm có rủi ro).',
                },
                requiresCombat: {
                  type: 'boolean',
                  description:
                    'True nếu lựa chọn bắt buộc vào trận chiến và phải THẮNG mới nhận được phần thưởng (bắt buộc với boss/truyền thừa).',
                },
                rewardOnWinOnly: {
                  type: 'boolean',
                  description:
                    'True nếu phần thưởng chỉ được trao sau khi chiến thắng (không thưởng an ủi khi thua/rút).',
                },
                noRewardNoPenalty: {
                  type: 'boolean',
                  description:
                    'True cho lựa chọn trung tính: không nhận phần thưởng nào và cũng không chịu bất kỳ hình phạt/tổn hao nào.',
                },
                outcome: {
                  type: 'string',
                  description: 'Kết quả ngắn gọn 1-2 câu sau khi người chơi chọn phương án này.',
                },
                karmaRequirement: {
                  type: 'object',
                  description:
                    'Tùy chọn: yêu cầu chỉ số ẩn nhân quả (0-100) riêng cho lựa chọn này.',
                  properties: {
                    min: {
                      type: 'number',
                      description: 'Ngưỡng Chính khí tối thiểu (vd: 65 hoặc 70).',
                    },
                    max: {
                      type: 'number',
                      description: 'Ngưỡng Ma tính tối đa (vd: 30 hoặc 15).',
                    },
                    label: {
                      type: 'string',
                      description: 'Gợi ý đạo tâm ngắn gọn.',
                    },
                  },
                },
              },
              required: ['choiceId', 'text', 'contactEffect', 'outcome'],
            },
          },
          recurrence: {
            type: 'string',
            enum: ['once', 'periodic'],
            description:
              'Chỉ áp dụng cho sự kiện bí cảnh / truyền thừa: "once" (chỉ mở 1 lần duy nhất, mặc định) hoặc "periodic" (mở lại theo chu kỳ cố định từ năm mở đầu tiên).',
          },
          cycleYears: {
            type: 'number',
            description:
              'Nếu recurrence === "periodic": số năm giữa các lần mở theo chu kỳ cố định (vd: 60 cho bí cảnh, 100 cho truyền thừa). Phải là số nguyên >= 2.',
          },
          openDurationYears: {
            type: 'number',
            description:
              'Số năm mở mỗi chu kỳ (số nguyên >= 1 và nhỏ hơn cycleYears nếu periodic).',
          },
          disappearOnCombatLoss: {
            type: 'boolean',
            description:
              'Mặc định true cho bí cảnh / truyền thừa: khi giao chiến thua sẽ biến mất ngay và không thể thử lại trong cùng chu kỳ.',
          },
        },
        required: [
          'eventId',
          'title',
          'playerPerspective',
          'protagonistPresence',
          'text',
          'choices',
        ],
      },
    },
  },
  required: ['groupSummary', 'events'],
};

function findCanonProtagonist(originalStory) {
  const chars = Array.isArray(originalStory.characters) ? originalStory.characters : [];
  if (!chars.length) return { id: 'char.unknown', name: 'Nhân vật chính nguyên tác', mentions: 0 };
  return [...chars].sort((a, b) => (b.mentions || 0) - (a.mentions || 0))[0];
}

function buildSystemInstruction(originalStory, protagonist) {
  const worldTitle = originalStory.source?.title || originalStory.storyId || 'Thế giới tu tiên';
  return [
    `Bạn là biên kịch game nhập vai tu tiên lấy bối cảnh "${worldTitle}".`,
    `Nhân vật chính nguyên tác là "${protagonist.name}" (${protagonist.id}).`,
    'NHIỆM VỤ:',
    `Viết lại các sự kiện trong từng khu vực (group) thành tuyến truyện riêng cho NGƯỜI CHƠI — một TU SĨ CÙNG THỜI ĐẠI sống chung thế giới với ${protagonist.name}.`,
    'QUY TẮC BẮT BUỘC:',
    `1. TUYỆT ĐỐI KHÔNG biến người chơi thành ${protagonist.name}. Người chơi là một đạo hữu vô danh bước đi song song trong cùng thời đại.`,
    `2. Tùy sự kiện, để ${protagonist.name} xuất hiện như người đi trước, tin đồn xa gần, đồng đạo tình cờ chạm mặt tại bí cảnh/sơn môn, hoặc hoàn toàn không xuất hiện (independent).`,
    '3. Mỗi sự kiện phải có 2 đến 3 lựa chọn rõ ràng. Nếu sự kiện có cơ hội giao thoa với mạch truyện gốc (direct_encounter, rumor_echo hoặc shared_location), BẮT BUỘC có ít nhất 1 lựa chọn tiếp cận/kết giao/cạnh tranh (meet/befriend/rival) và 1 lựa chọn giữ khoảng cách/tự đi đường riêng (avoid).',
    '4. Giữ nguyên chính xác mọi `eventId` đầu vào, không thêm/bớt/đổi tên `eventId`.',
    '5. Hệ thống chỉ số ẩn NHÂN QUẢ (karma: 0..100, khởi đầu 50; >50 là chính khí, <50 là ma tính): trong mỗi khu vực, chọn lọc 1-2 sự kiện hoặc lựa chọn đặc biệt gắn `karmaRequirement` (vd. chính đạo `min: 65` hoặc `min: 70`; ma đạo `max: 30` hoặc `max: 15`). Không bao giờ khóa toàn bộ lựa chọn của một sự kiện bằng `karmaRequirement` (luôn chừa ít nhất 1 lựa chọn trung lập).',
    '6. QUY TẮC BOSS & TRUYỀN THỪA (BẮT BUỘC CHIẾN ĐẤU THẮNG): Với mọi sự kiện có `kind === "boss"`, có `boss`, hoặc có `inheritance` (truyền thừa), BẮT BUỘC viết tình huống sao cho muốn đoạt/nhận phần thưởng thì PHẢI chiến đấu với Boss hoặc Thủ hộ/Khảo nghiệm của truyền thừa và THẮNG mới nhận được phần thưởng (`requiresCombat: true`, `rewardOnWinOnly: true`, `outcomeType: "combat"`). TUYỆT ĐỐI KHÔNG viết nhánh nhận truyền thừa/chiến lợi phẩm miễn phí không cần đánh (riêng sự kiện truyền thừa có thể chừa 1 lựa chọn rút lui bình an với `outcomeType: "neutral"`, `noRewardNoPenalty: true` — không đánh, không thưởng, không phạt).',
    '7. QUY TẮC LỰA CHỌN TRUNG TÍNH (KHÔNG THƯỞNG, KHÔNG PHẠT): Trong các sự kiện thường (không phải boss), khuyến khích bố trí lựa chọn quan sát / lùi bước / từ chối dây dưa với `outcomeType: "neutral"` và `noRewardNoPenalty: true` — người chơi không nhận EXP/linh thạch/đồ nhưng cũng không mất máu, không mất nhân quả, không bị phạt gì.',
    '8. Giữ văn phong cổ phong tu tiên súc tích, giàu hình ảnh, hoàn toàn bằng tiếng Việt tự nhiên; gọi người chơi là "ngươi".',
    '9. QUY TẮC BÍ CẢNH & TRUYỀN THỪA (THUA TRẬN BIẾN MẤT & CHU KỲ): Mọi bí cảnh (`secretRealm`) và truyền thừa (`inheritance`) mặc định có `disappearOnCombatLoss: true` — nếu người chơi giao chiến thua sẽ biến mất ngay lập tức khỏi bản đồ. Khai báo `recurrence: "once"` (chỉ xuất hiện 1 lần, mất vĩnh viễn khi thua hoặc hết hạn) hoặc `recurrence: "periodic"` kèm `cycleYears` (chu kỳ cố định từ năm mở đầu tiên, vd. bí cảnh 60 năm, truyền thừa 100 năm) và `openDurationYears` (số năm mở mỗi chu kỳ, vd. 1–3 năm). Nếu không chắc chắn, mặc định `"once"`.',
    '10. Chỉ trả về đúng JSON tuân theo schema đã khai báo.',
  ].join('\n');
}

function buildGroupPrompt(group, groupEvents, locationsById, charsById, secretRealmsByEvent, inheritancesByEvent, protagonist) {
  const payload = {
    group: group.group,
    name: group.name,
    realm: group.realm,
    chapterRange: group.chapterRange,
    bossEventId: group.bossEventId,
    protagonist: { id: protagonist.id, name: protagonist.name },
    events: groupEvents.map((ev) => ({
      eventId: ev.eventId,
      kind: ev.kind,
      location: locationsById[ev.locationId]?.name || ev.locationId || null,
      characters: (ev.characterIds || []).map((id) => charsById[id]?.name || id),
      secretRealm: secretRealmsByEvent[ev.eventId]
        ? {
            name: secretRealmsByEvent[ev.eventId].name,
            description: secretRealmsByEvent[ev.eventId].description,
          }
        : null,
      inheritance: inheritancesByEvent[ev.eventId]
        ? {
            name: inheritancesByEvent[ev.eventId].name,
            description: inheritancesByEvent[ev.eventId].description,
          }
        : null,
      boss: ev.boss || null,
      originalSummary: ev.text,
      originalChoices: (ev.choices || []).map((c) => c.text),
    })),
  };

  return [
    `Hãy biên soạn lại toàn bộ ${groupEvents.length} sự kiện của Map ${group.group}: "${group.name}" (Cảnh giới: ${group.realm}).`,
    'Dữ liệu gốc để tham khảo bối cảnh:',
    JSON.stringify(payload, null, 2),
  ].join('\n\n');
}

async function callGeminiWithRetry(ai, params, maxAttempts = 3) {
  let lastErr;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const interaction = await ai.interactions.create(params);
      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        throw new Error('Phản hồi Gemini trống (không có output_text).');
      }
      return JSON.parse(rawText);
    } catch (err) {
      lastErr = err;
      if (attempt < maxAttempts) {
        const delayMs = 800 * Math.pow(2, attempt - 1);
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }
  }
  throw lastErr;
}

function normalizeKarmaRequirement(req) {
  if (!req || typeof req !== 'object') return null;
  const out = {};
  if (typeof req.min === 'number' && Number.isFinite(req.min)) {
    out.min = Math.max(0, Math.min(100, Math.round(req.min)));
  }
  if (typeof req.max === 'number' && Number.isFinite(req.max)) {
    out.max = Math.max(0, Math.min(100, Math.round(req.max)));
  }
  if (out.min === undefined && out.max === undefined) return null;
  if (out.min !== undefined && out.max !== undefined && out.min > out.max) return null;
  if (typeof req.label === 'string' && req.label.trim()) {
    out.label = req.label.trim();
  }
  return out;
}

function isBossEvent(ev) {
  return String(ev?.kind || '').toLowerCase() === 'boss' || Boolean(ev?.boss);
}

function isInheritanceEvent(ev) {
  return Boolean(ev?.inheritanceId);
}

function isSecretRealmEvent(ev) {
  return Boolean(ev?.secretRealmId);
}

function normalizeTimedSchedule(raw, fallback = {}) {
  const sourceRecurrence = raw?.recurrence ?? fallback?.recurrence;
  const sourceCycle = raw?.cycleYears ?? fallback?.cycleYears;
  const sourceDuration = raw?.openDurationYears ?? fallback?.openDurationYears;
  const recurrence = ALLOWED_RECURRENCE.has(sourceRecurrence) ? sourceRecurrence : 'once';

  const parsedCycle = Number(sourceCycle);
  const hasValidCycle = Number.isInteger(parsedCycle) && parsedCycle >= 2;
  const finalRecurrence = recurrence === 'periodic' && hasValidCycle ? 'periodic' : 'once';

  const parsedDuration = Number(sourceDuration);
  const baseDuration =
    Number.isInteger(parsedDuration) && parsedDuration >= 1 ? parsedDuration : undefined;

  if (finalRecurrence === 'periodic') {
    const clampedDuration =
      baseDuration !== undefined ? Math.min(baseDuration, parsedCycle - 1) : Math.min(2, parsedCycle - 1);
    return {
      recurrence: 'periodic',
      cycleYears: parsedCycle,
      openDurationYears: clampedDuration,
      disappearOnCombatLoss: true,
    };
  }

  return {
    recurrence: 'once',
    ...(baseDuration !== undefined ? { openDurationYears: baseDuration } : {}),
    disappearOnCombatLoss: true,
  };
}

function mergeGroupEvents(
  group,
  originalEvents,
  aiResult,
  protagonist,
  secretRealmsByEvent = {},
  inheritancesByEvent = {},
  collectedSchedules = null
) {
  const aiById = new Map();
  for (const item of aiResult.events || []) {
    if (item && typeof item.eventId === 'string') {
      aiById.set(item.eventId, item);
    }
  }

  const missing = originalEvents
    .filter((ev) => !aiById.has(ev.eventId))
    .map((ev) => ev.eventId);
  if (missing.length > 0) {
    throw new Error(
      `[createStory] Kết quả AI cho group ${group.group} thiếu ${missing.length} eventId: ${missing.join(', ')}`
    );
  }

  return originalEvents.map((origEv) => {
    const gen = aiById.get(origEv.eventId);
    const presence = ALLOWED_PRESENCE.has(gen.protagonistPresence)
      ? gen.protagonistPresence
      : 'shared_location';
    const bossFlag = isBossEvent(origEv);
    const inhFlag = isInheritanceEvent(origEv);
    const combatGated = bossFlag || inhFlag;

    const choices = (Array.isArray(gen.choices) && gen.choices.length > 0 ? gen.choices : []).map(
      (ch, idx) => {
        const karmaReq = normalizeKarmaRequirement(ch.karmaRequirement);
        const requestedNeutral =
          !bossFlag && (ch.noRewardNoPenalty === true || ch.outcomeType === 'neutral');
        const enforceCombatChoice = bossFlag || (inhFlag && !requestedNeutral);
        const outcomeType = requestedNeutral
          ? 'neutral'
          : enforceCombatChoice
            ? 'combat'
            : ch.outcomeType === 'risky' || ch.outcomeType === 'reward' || ch.outcomeType === 'combat'
              ? ch.outcomeType
              : undefined;

        return {
          choiceId:
            typeof ch.choiceId === 'string' && ch.choiceId.trim()
              ? ch.choiceId.trim()
              : `${origEv.eventId}.choice-${idx + 1}`,
          text: String(ch.text || '').trim(),
          contactEffect: ALLOWED_CONTACT_EFFECT.has(ch.contactEffect) ? ch.contactEffect : 'none',
          outcome: String(ch.outcome || '').trim(),
          ...(outcomeType ? { outcomeType } : {}),
          ...(requestedNeutral ? { noRewardNoPenalty: true } : {}),
          ...(enforceCombatChoice ? { requiresCombat: true, rewardOnWinOnly: true } : {}),
          ...(karmaReq ? { karmaRequirement: karmaReq } : {}),
        };
      }
    );

    if (choices.length === 0 || choices.some((c) => !c.text)) {
      throw new Error(`[createStory] Sự kiện ${origEv.eventId} không có choices hợp lệ từ AI.`);
    }

    const eventKarmaReq = normalizeKarmaRequirement(gen.karmaRequirement);
    const linkedSecretRealm = isSecretRealmEvent(origEv) ? secretRealmsByEvent[origEv.eventId] || null : null;
    const linkedInheritance = isInheritanceEvent(origEv) ? inheritancesByEvent[origEv.eventId] || null : null;
    const isTimedEvent = Boolean(linkedSecretRealm || linkedInheritance || isSecretRealmEvent(origEv) || inhFlag);
    const schedule = isTimedEvent
      ? normalizeTimedSchedule(gen, linkedSecretRealm || linkedInheritance || origEv)
      : null;

    if (schedule && collectedSchedules) {
      if (origEv.secretRealmId || linkedSecretRealm) {
        collectedSchedules.secretRealmsByEvent.set(origEv.eventId, schedule);
      }
      if (origEv.inheritanceId || linkedInheritance) {
        collectedSchedules.inheritancesByEvent.set(origEv.eventId, schedule);
      }
    }

    return {
      ...origEv,
      title: String(gen.title || '').trim(),
      playerPerspective: String(gen.playerPerspective || '').trim(),
      protagonistPresence: presence,
      canonCharacterRef: {
        id: protagonist.id,
        name: protagonist.name,
      },
      ...(combatGated
        ? {
            requiresCombat: true,
            rewardsOnlyOnCombatWin: true,
            combatType: bossFlag ? 'boss' : 'inheritance_guardian',
          }
        : {}),
      ...(schedule ? schedule : {}),
      text: String(gen.text || origEv.text || '').trim(),
      ...(eventKarmaReq ? { karmaRequirement: eventKarmaReq } : {}),
      choices,
    };
  });
}

function validateGeneratedStory(originalStory, generatedStory) {
  const origEventIds = new Set((originalStory.events || []).map((e) => e.eventId));
  const genEventIds = new Set((generatedStory.events || []).map((e) => e.eventId));
  if (origEventIds.size !== genEventIds.size) {
    throw new Error(
      `[createStory] Số lượng eventId không khớp: gốc=${origEventIds.size}, sinh=${genEventIds.size}`
    );
  }
  for (const id of origEventIds) {
    if (!genEventIds.has(id)) {
      throw new Error(`[createStory] Thiếu eventId trong kết quả cuối: ${id}`);
    }
  }
  for (const ev of generatedStory.events || []) {
    if (isBossEvent(ev) || isInheritanceEvent(ev)) {
      if (!ev.requiresCombat || !ev.rewardsOnlyOnCombatWin) {
        throw new Error(
          `[createStory] Sự kiện boss/truyền thừa ${ev.eventId} bắt buộc có requiresCombat & rewardsOnlyOnCombatWin.`
        );
      }
      for (const ch of ev.choices || []) {
        if (!ch.noRewardNoPenalty && !ch.requiresCombat) {
          throw new Error(
            `[createStory] Lựa chọn ${ch.choiceId} trong ${ev.eventId} không thể nhận thưởng khi chưa thắng trận.`
          );
        }
      }
    }
  }
  for (const g of generatedStory.groups || []) {
    if (g.bossEventId && !genEventIds.has(g.bossEventId)) {
      throw new Error(`[createStory] Group ${g.group} tham chiếu bossEventId không tồn tại: ${g.bossEventId}`);
    }
  }
  const validateTimedList = (items, label) => {
    for (const item of items || []) {
      const id = item?.id || item?.eventId || item?.name || 'unknown';
      if (item?.disappearOnCombatLoss !== true) {
        throw new Error(`[createStory] ${label} ${id} phải có disappearOnCombatLoss: true.`);
      }
      if (!ALLOWED_RECURRENCE.has(item?.recurrence)) {
        throw new Error(`[createStory] ${label} ${id} có recurrence không hợp lệ: ${item?.recurrence}`);
      }
      if (item.recurrence === 'periodic') {
        if (!Number.isInteger(item.cycleYears) || item.cycleYears < 2) {
          throw new Error(`[createStory] ${label} ${id} (periodic) phải có cycleYears nguyên >= 2.`);
        }
        if (
          !Number.isInteger(item.openDurationYears) ||
          item.openDurationYears < 1 ||
          item.openDurationYears >= item.cycleYears
        ) {
          throw new Error(
            `[createStory] ${label} ${id} (periodic) phải có openDurationYears nguyên trong [1, ${item.cycleYears - 1}].`
          );
        }
      }
    }
  };
  validateTimedList(generatedStory.secretRealms, 'Bí cảnh');
  validateTimedList(generatedStory.inheritances, 'Truyền thừa');
}

export async function createStory(originalStory, options = {}) {
  const apiKey = options.apiKey || process.env.GEMINI_API_KEY;
  if (!apiKey || !String(apiKey).trim()) {
    throw new Error(
      '[createStory] Thiếu GEMINI_API_KEY. Hãy cấu hình GEMINI_API_KEY trong biến môi trường hoặc file .env trước khi chạy build:story.'
    );
  }

  if (!originalStory || !Array.isArray(originalStory.groups) || !Array.isArray(originalStory.events)) {
    throw new Error('[createStory] Đầu vào story.original.json không hợp lệ (thiếu groups/events).');
  }

  const model = options.model || DEFAULT_MODEL;
  const seed = Number.isFinite(options.seed) ? Number(options.seed) : 1;
  const onlyGroup = Number.isFinite(options.onlyGroup) ? Number(options.onlyGroup) : null;
  const log = options.log !== false;

  const ai = new GoogleGenAI({
    apiKey: String(apiKey).trim(),
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  const protagonist = findCanonProtagonist(originalStory);
  const systemInstruction = buildSystemInstruction(originalStory, protagonist);

  const locationsById = Object.fromEntries((originalStory.locations || []).map((l) => [l.id, l]));
  const charsById = Object.fromEntries((originalStory.characters || []).map((c) => [c.id, c]));
  const secretRealmsByEvent = Object.fromEntries(
    (originalStory.secretRealms || []).filter((s) => s.eventId).map((s) => [s.eventId, s])
  );
  const inheritancesByEvent = Object.fromEntries(
    (originalStory.inheritances || []).filter((s) => s.eventId).map((s) => [s.eventId, s])
  );

  const generatedGroups = [];
  const generatedEvents = [];
  const collectedSchedules = {
    secretRealmsByEvent: new Map(),
    inheritancesByEvent: new Map(),
  };

  for (const group of originalStory.groups) {
    if (onlyGroup !== null && group.group !== onlyGroup) {
      generatedGroups.push(group);
      continue;
    }

    const groupEvents = originalStory.events.filter((ev) => ev.group === group.group);
    if (groupEvents.length === 0) {
      generatedGroups.push(group);
      continue;
    }

    if (log) {
      console.log(`[createStory] Đang biên soạn Map ${group.group}/${originalStory.groups.length}: ${group.name} (${groupEvents.length} sự kiện)...`);
    }

    const prompt = buildGroupPrompt(
      group,
      groupEvents,
      locationsById,
      charsById,
      secretRealmsByEvent,
      inheritancesByEvent,
      protagonist
    );

    const aiResult = await callGeminiWithRetry(ai, {
      model,
      input: prompt,
      system_instruction: systemInstruction,
      generation_config: {
        seed: seed + group.group * 31,
      },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: GROUP_RESPONSE_SCHEMA,
      },
      store: false,
    });

    const mergedEvents = mergeGroupEvents(
      group,
      groupEvents,
      aiResult,
      protagonist,
      secretRealmsByEvent,
      inheritancesByEvent,
      collectedSchedules
    );
    generatedGroups.push({
      ...group,
      playerSummary: String(aiResult.groupSummary || '').trim(),
    });
    generatedEvents.push(...mergedEvents);
  }

  const generatedStory = {
    storyId: `${originalStory.storyId || 'story'}.player-edition`,
    mode: 'contemporary-cultivator',
    generatedBy: {
      script: 'cores/storyBuilder/createStory.js',
      model,
      seed,
      generatedAt: new Date().toISOString(),
    },
    source: {
      ...originalStory.source,
      basedOnStoryId: originalStory.storyId || 'story',
    },
    canonProtagonist: {
      id: protagonist.id,
      name: protagonist.name,
      role: 'Tu sĩ đồng thời đại — có thể gặp gỡ, kết giao, cạnh tranh hoặc lướt qua nhau tùy lựa chọn.',
    },
    karmaSystem: {
      min: 0,
      max: 100,
      neutral: 50,
      hidden: true,
    },
    groups: generatedGroups,
    events: generatedEvents,
    characters: originalStory.characters || [],
    locations: originalStory.locations || [],
    rewards: originalStory.rewards || [],
    secretRealms: (originalStory.secretRealms || []).map((sr) => ({
      ...sr,
      ...normalizeTimedSchedule(collectedSchedules.secretRealmsByEvent.get(sr.eventId), sr),
    })),
    inheritances: (originalStory.inheritances || []).map((inh) => ({
      ...inh,
      ...normalizeTimedSchedule(collectedSchedules.inheritancesByEvent.get(inh.eventId), inh),
    })),
  };

  if (onlyGroup === null) {
    validateGeneratedStory(originalStory, generatedStory);
  }

  return generatedStory;
}

function parseCliArgs(argv) {
  const args = {
    input: DEFAULT_INPUT,
    output: DEFAULT_OUTPUT,
    model: DEFAULT_MODEL,
    seed: 1,
    onlyGroup: null,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if ((a === '--input' || a === '-i') && argv[i + 1]) args.input = path.resolve(argv[++i]);
    else if ((a === '--output' || a === '-o') && argv[i + 1]) args.output = path.resolve(argv[++i]);
    else if ((a === '--model' || a === '-m') && argv[i + 1]) args.model = argv[++i];
    else if (a === '--seed' && argv[i + 1]) args.seed = Number(argv[++i]) || 1;
    else if (a === '--group' && argv[i + 1]) args.onlyGroup = Number(argv[++i]) || null;
  }
  return args;
}

const isCliRun =
  process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;

if (isCliRun) {
  (async () => {
    const args = parseCliArgs(process.argv.slice(2));
    const raw = await fs.readFile(args.input, 'utf8');
    const originalStory = JSON.parse(raw);
    const generatedStory = await createStory(originalStory, {
      model: args.model,
      seed: args.seed,
      onlyGroup: args.onlyGroup,
      log: true,
    });
    await fs.writeFile(args.output, JSON.stringify(generatedStory, null, 2) + '\n', 'utf8');
    console.log(
      `[createStory] Hoàn tất! Đã ghi ${generatedStory.events.length} sự kiện vào ${args.output}`
    );
  })().catch((err) => {
    console.error(err?.message || err);
    process.exit(1);
  });
}

export default createStory;
