/**
 * extractStory.js — v2 (tổng quát, dùng lại được cho MỌI cốt truyện)
 * ------------------------------------------------------------------
 * Hàm chính: extractStory(input, options) -> { json, raw, report }
 *
 *  input  : string (văn bản truyện | URL http/https | đường dẫn file | nội dung story.raw.txt),
 *           Uint8Array / ArrayBuffer / Blob / File (.epub, .txt, .html)
 *  options: {
 *    groups?: number,        // số nhóm N cần chia (mặc định 10) — alias: groupCount
 *    maxEventsPerGroup?: number, // số beats tối đa mỗi nhóm (mặc định 6, kèm 1 boss)
 *    log?: boolean           // in báo cáo kiểm tra ra console (mặc định true)
 *  }
 *
 * Trả về:
 *   json   : đối tượng story.original.json (storyId, groups, events, characters, locations,
 *            rewards, secretRealms, inheritances)
 *   raw    : nội dung story.raw.txt (nhật ký sự kiện chính, đọc lại được)
 *   report : báo cáo kiểm tra (số nhóm, số thực thể theo loại, cảnh giới nhận diện,
 *            cảnh báo thiếu dữ liệu, lỗi tham chiếu)
 *   writeFiles(dir) : tiện ích ghi story.original.json + story.raw.txt (chỉ chạy ở Node)
 *
 * ĐỊNH DẠNG STORY.RAW v1 (dạng văn bản thuần, tự mô tả, parse lại được):
 *   # STORY.RAW v1
 *   # storyId: <id>
 *   # title: <tên truyện>
 *   # author: <tác giả>
 *   # chapters: <tổng số chương>
 *   # groups: <N>
 *   === GROUP 1 | realm=... | maxCultivation=... | chapters=1-125 ===
 *   [EVENT] chapter=12 | kind=story | title=... | boss=0
 *   text: <mô tả sự kiện>
 *   characters: Tên 1|Tên 2
 *   location: Tên địa điểm
 *   ---
 * Khi truyền nội dung raw này vào extractStory(input) lần sau, module nhận diện marker
 * "# STORY.RAW v1" và dựng lại đúng json (eventId tái tạo y hệt vì hash dựa trên
 * nội dung chuẩn hoá + kind + số chương neo).
 *
 * LUỒNG XỬ LÝ:
 *   1. loadInput()        - nhận dạng đầu vào (raw / text / html / epub / url / path)
 *   2. readEpub()         - unzip -> container.xml -> OPF -> spine -> các chương theo thứ tự
 *   3. splitTextChapters()- văn bản thuần/HTML -> danh sách chương (theo tiêu đề hoặc chia đều)
 *   4. detectRealmMilestones() - dò thang cảnh giới từ chữ (cảnh giới/kỳ/tầng) + chương xuất hiện
 *   5. splitGroups()      - chia N nhóm theo mốc cảnh giới (thiếu thì chia bù theo khoảng chương)
 *   6. extractEntities()  - nhân vật / địa danh / bí cảnh / truyền thừa / boss từ nội dung thật
 *   7. buildEvents()      - chọn beat mạnh nhất mỗi nhóm, nén mô tả từ chương thật, gắn boss cuối nhóm
 *   8. buildStory()       - lắp groups/events/characters/locations/rewards/secretRealms/inheritances
 *   9. stringifyRaw()     - xuất story.raw.txt
 *  10. validateStory()    - kiểm tra N nhóm 1..N, eventId duy nhất, tham chiếu chéo, boss cùng nhóm,
 *                           reward không chứa số, nhóm cuối có ending
 *  11. parseRaw()         - đường vòng: đọc story.raw.txt -> dựng lại json
 * ------------------------------------------------------------------
 */

const dec = new TextDecoder('utf-8');

/* ================================================================
 * 0. TIỆN ÍCH CHUNG
 * ================================================================ */

/** Băm FNV-1a 32-bit. */
function fnv1a(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Bỏ dấu tiếng Việt + ký tự đặc biệt -> slug. */
function slugify(text) {
  return String(text)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function stableHash(seed) {
  return fnv1a(seed).toString(16).padStart(8, '0');
}

function normalizeContent(text) {
  return String(text).toLowerCase().replace(/\s+/g, ' ').trim();
}

function clampText(s, max) {
  if (s.length <= max) return s;
  let cut = s.slice(0, max);
  const lastSpace = cut.lastIndexOf(' ');
  if (lastSpace > max * 0.6) cut = cut.slice(0, lastSpace);
  return cut.replace(/[\s,;:–-]+$/, '') + '…';
}

function isNodeEnv() {
  return typeof process !== 'undefined' && !!(process.versions && process.versions.node);
}

/* ================================================================
 * 1. UNZIP / EPUB
 * ================================================================ */

function u32(b, o) { return (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0; }
function u16(b, o) { return b[o] | (b[o + 1] << 8); }

function isZipBytes(bytes) {
  return bytes && bytes.length > 4 && bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04;
}

function findEOCD(bytes) {
  for (let i = bytes.length - 22; i >= 0; i--) {
    if (bytes[i] === 0x50 && bytes[i + 1] === 0x4b && bytes[i + 2] === 0x05 && bytes[i + 3] === 0x06) return i;
  }
  throw new Error('extractStory: không tìm thấy EOCD trong file ZIP/EPUB');
}

async function inflateRaw(data) {
  if (typeof DecompressionStream === 'undefined') {
    throw new Error('extractStory: môi trường không hỗ trợ DecompressionStream (cần trình duyệt hiện đại hoặc Node >= 18)');
  }
  const ds = new DecompressionStream('deflate-raw');
  const stream = new Blob([data]).stream().pipeThrough(ds);
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** Đọc toàn bộ entry ZIP -> Map<path, Uint8Array>. */
async function unzip(bytes) {
  const eocd = findEOCD(bytes);
  const totalEntries = u16(bytes, eocd + 10);
  const cdOffset = u32(bytes, eocd + 16);
  const entries = new Map();
  let p = cdOffset;
  for (let i = 0; i < totalEntries; i++) {
    if (u32(bytes, p) !== 0x02014b50) break;
    const method = u16(bytes, p + 10);
    const compSize = u32(bytes, p + 20);
    const nameLen = u16(bytes, p + 28);
    const extraLen = u16(bytes, p + 30);
    const commentLen = u16(bytes, p + 32);
    const localOffset = u32(bytes, p + 42);
    const name = dec.decode(bytes.subarray(p + 46, p + 46 + nameLen));
    p += 46 + nameLen + extraLen + commentLen;
    const lNameLen = u16(bytes, localOffset + 26);
    const lExtraLen = u16(bytes, localOffset + 28);
    const dataStart = localOffset + 30 + lNameLen + lExtraLen;
    const raw = bytes.subarray(dataStart, dataStart + compSize);
    if (method === 0) entries.set(name, raw);
    else if (method === 8) {
      try { entries.set(name, await inflateRaw(raw)); } catch { /* bỏ qua entry hỏng */ }
    }
  }
  return entries;
}

function decodeEntry(entries, path) {
  const d = entries.get(path);
  return d ? dec.decode(d) : null;
}

function resolvePath(baseDir, href) {
  const parts = (baseDir ? baseDir.split('/') : []).concat(href.split('/'));
  const out = [];
  for (const part of parts) {
    if (!part || part === '.') continue;
    if (part === '..') out.pop(); else out.push(part);
  }
  return out.join('/');
}

function attr(tag, name) {
  const m = new RegExp(name + '\\s*=\\s*"([^"]*)"').exec(tag) || new RegExp(name + "\\s*=\\s*'([^']*)'").exec(tag);
  return m ? m[1] : '';
}

function decodeEntities(s) {
  return s
    .replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n))
    .replace(/&nbsp;/g, ' ');
}

function htmlToText(html) {
  return decodeEntities(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<(p|div|br|h\d|li|tr|section|article)[^>]*>/gi, '\n')
      .replace(/<[^>]+>/g, ' ')
  )
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n')
    .trim();
}

function parseXhtml(xhtml) {
  const titleM = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(xhtml);
  const h1M = /<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(xhtml);
  const h2M = /<h2[^>]*>([\s\S]*?)<\/h2>/i.exec(xhtml);
  const rawTitle = titleM ? titleM[1] : (h1M ? h1M[1] : (h2M ? h2M[1] : ''));
  const title = decodeEntities(rawTitle.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
  const bodyM = /<body[^>]*>([\s\S]*?)<\/body>/i.exec(xhtml);
  let body = bodyM ? bodyM[1] : xhtml;
  body = body.replace(/<h1[^>]*>[\s\S]*?<\/h1>/i, '');
  return { title, text: htmlToText(body) };
}

function chapterNumberOf(title, fallback) {
  const m = /(?:Chương|Hồi|Chapter|Phần)\s*(\d+)/i.exec(title || '');
  return m ? parseInt(m[1], 10) : fallback;
}

async function readEpub(bytes) {
  const entries = await unzip(bytes);
  const container = decodeEntry(entries, 'META-INF/container.xml');
  if (!container) throw new Error('extractStory: thiếu META-INF/container.xml');
  const rootM = /<rootfile[^>]*full-path\s*=\s*"([^"]+)"/i.exec(container);
  if (!rootM) throw new Error('extractStory: container.xml không có rootfile');
  const opfPath = rootM[1];
  const opfDir = opfPath.includes('/') ? opfPath.slice(0, opfPath.lastIndexOf('/')) : '';
  const opf = decodeEntry(entries, opfPath);
  if (!opf) throw new Error('extractStory: không đọc được OPF ' + opfPath);

  const manifest = new Map();
  const itemRe = /<item\b[^>]*>/gi;
  let m;
  while ((m = itemRe.exec(opf))) {
    const id = attr(m[0], 'id');
    const href = attr(m[0], 'href');
    if (id && href) manifest.set(id, href);
  }
  const titleM = /<dc:title[^>]*>([\s\S]*?)<\/dc:title>/i.exec(opf);
  const creatorM = /<dc:creator[^>]*>([\s\S]*?)<\/dc:creator>/i.exec(opf);
  const bookTitle = titleM ? decodeEntities(titleM[1]).trim() : '';
  const author = creatorM ? decodeEntities(creatorM[1]).trim() : '';

  const spineIds = [];
  const refRe = /<itemref\b[^>]*>/gi;
  while ((m = refRe.exec(opf))) {
    const idref = attr(m[0], 'idref');
    if (idref) spineIds.push(idref);
  }

  const chapters = [];
  for (const id of spineIds) {
    const href = manifest.get(id);
    if (!href) continue;
    const path = resolvePath(opfDir, href);
    if (/nav\.xhtml$/i.test(path) || /cover\.xhtml$/i.test(path)) continue;
    const content = decodeEntry(entries, path);
    if (content == null) continue;
    const parsed = parseXhtml(content);
    if (parsed.text.length < 40) continue;
    const number = chapterNumberOf(parsed.title, chapters.length + 1);
    chapters.push({ number: chapters.length + 1, title: parsed.title || ('Chương ' + (chapters.length + 1)), text: parsed.text, sourceNumber: number });
  }
  return { title: bookTitle, author, chapters };
}

/* ================================================================
 * 2. VĂN BẢN THUẦN / HTML -> CHƯƠNG
 * ================================================================ */

const HEADING_RE = /^\s*(?:#{1,3}\s+)?(?:Chương|Hồi|Quyển|Chapter|Phần|Part)\s*(\d+)\s*[:.\-–]?\s*(.*)$/i;

/** Cắt văn bản thành danh sách chương. Có tiêu đề thì theo tiêu đề, không thì chia đều. */
function splitTextChapters(text, targetCharsPerChapter = 3500) {
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  const chapters = [];
  let cur = null;
  for (const line of lines) {
    const h = HEADING_RE.exec(line);
    if (h && line.length <= 120) {
      if (cur) chapters.push(cur);
      cur = { title: line.replace(/^#+\s*/, '').trim(), lines: [] };
      continue;
    }
    if (!cur) cur = { title: '', lines: [] };
    cur.lines.push(line);
  }
  if (cur) chapters.push(cur);

  // Không có tiêu đề chương nào (hoặc chỉ 1 khối) -> chia đều theo ký tự
  const titled = chapters.filter(c => HEADING_RE.test(c.title)).length;
  if (titled === 0) {
    const paras = text.split(/\n+/).map(s => s.trim()).filter(Boolean);
    const chunks = [];
    let buf = [], size = 0;
    for (const p of paras) {
      buf.push(p); size += p.length;
      if (size >= targetCharsPerChapter) { chunks.push(buf.join('\n')); buf = []; size = 0; }
    }
    if (buf.length) chunks.push(buf.join('\n'));
    if (!chunks.length) chunks.push(text.trim() || ' ');
    return chunks.map((c, i) => ({ number: i + 1, title: 'Phần ' + (i + 1), text: c }));
  }

  return chapters
    .filter(c => c.lines.join('\n').trim().length > 20 || HEADING_RE.test(c.title))
    .map((c, i) => ({
      number: i + 1,
      title: c.title || ('Chương ' + (i + 1)),
      text: c.lines.join('\n').replace(/\n\s*\n+/g, '\n').trim(),
    }));
}

function looksLikeHtml(s) {
  return /^\s*(?:<!DOCTYPE html|<html[\s>]|<body[\s>]|<div[\s>]|<p[\s>])/i.test(s) || /<\/html>\s*$/i.test(s);
}

/* ================================================================
 * 3. NẠP ĐẦU VÀO
 * ================================================================ */

const RAW_MARKER = '# STORY.RAW v1';

function isRawText(text) {
  return typeof text === 'string' && (text.includes(RAW_MARKER) || /^=== GROUP \d+ \|/m.test(text));
}

function isRawFormat(obj) {
  return typeof obj === 'string' && isRawText(obj);
}

async function loadInput(input, report) {
  // 3.1 Chuỗi: raw | URL | đường dẫn file | văn bản truyện
  if (typeof input === 'string') {
    const trimmed = input.trim();
    if (isRawText(input)) return { kind: 'raw', text: input };
    if (/^https?:\/\//i.test(trimmed)) {
      if (typeof fetch === 'undefined') throw new Error('extractStory: môi trường không có fetch cho URL');
      const res = await fetch(trimmed);
      if (!res.ok) throw new Error('extractStory: không tải được URL ' + trimmed + ' (' + res.status + ')');
      const text = await res.text();
      return loadTextContent(text, trimmed.split('/').pop() || 'Truyện', report);
    }
    if (trimmed.length < 512 && !trimmed.includes('\n') && looksLikeFilePath(trimmed) && isNodeEnv()) {
      const fs = await import('node:fs/promises');
      const buf = await fs.readFile(trimmed);
      const bytes = new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
      return loadBytes(bytes, report);
    }
    return loadTextContent(input, '', report);
  }
  // 3.2 Mảng byte / Blob / File
  let bytes;
  if (input instanceof Uint8Array) bytes = input;
  else if (input instanceof ArrayBuffer) bytes = new Uint8Array(input);
  else if (typeof Blob !== 'undefined' && input instanceof Blob) bytes = new Uint8Array(await input.arrayBuffer());
  else throw new Error('extractStory: input không hợp lệ (cần string, Uint8Array, ArrayBuffer, Blob hoặc File)');
  return loadBytes(bytes, report);
}

function looksLikeFilePath(s) {
  return /^[./\\~]|^[A-Za-z]:[\\/]|\.(epub|txt|html?|json|md)$/i.test(s);
}

async function loadBytes(bytes, report) {
  if (isZipBytes(bytes)) {
    const epub = await readEpub(bytes);
    return { kind: 'chapters', title: epub.title, author: epub.author, chapters: epub.chapters };
  }
  const text = dec.decode(bytes);
  return loadTextContent(text, '', report);
}

function loadTextContent(text, fallbackTitle, report) {
  if (isRawText(text)) return { kind: 'raw', text };
  const titleM = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(text);
  const title = titleM ? decodeEntities(titleM[1]).replace(/\s+/g, ' ').trim() : (fallbackTitle || '');
  const plain = looksLikeHtml(text) ? htmlToText(text) : text;
  const chapters = splitTextChapters(plain);
  if (report && chapters.length === 1 && !HEADING_RE.test(chapters[0].title)) {
    report.warnings.push('Không phát hiện tiêu đề chương trong văn bản; đã chia tạm thành các phần theo độ dài.');
  }
  return { kind: 'chapters', title, author: '', chapters };
}

/* ================================================================
 * 4. NHẬN DIỆN CẢNH GIỚI (REALM) THEO NỘI DUNG
 * ================================================================ */

// Thang cảnh giới tu tiên phổ biến (thứ tự từ thấp -> cao). Có thể mở rộng dần.
const REALM_LADDER = [
  'Luyện Khí', 'Khai Mạch', 'Trúc Cơ', 'Kết Đan', 'Nguyên Anh', 'Hóa Thần',
  'Luyện Hư', 'Hợp Thể', 'Đại Thừa', 'Độ Kiếp', 'Phi Thăng', 'Chân Tiên',
];

const REALM_STOP = new Set(['Cảnh Giới', 'Thế Giới', 'Giới Diện', 'Thế Gian', 'Nhân Giới', 'Linh Giới', 'Ma Giới', 'Tiên Giới']);

/** Chương ngoại truyện / lời bạt / phụ lục: không tính là điểm tương tác. */
function isSideStory(ch) {
  const t = (ch && ch.title) || '';
  return /(ngoại truyện|ngoại chương|lời bạt|lời tác giả|mục lục|phụ lục|vĩ thanh)/i.test(t);
}

/** Chương liệt kê nhiều cảnh giới cùng lúc (giới thuyết hệ thống tu luyện) -> không dùng làm mốc. */
function isExpositoryChapter(ch) {
  let n = 0;
  for (const r of REALM_LADDER) if ((ch.text || '').includes(r) || (ch.title || '').includes(r)) n++;
  return n >= 4;
}

/**
 * Dò mốc cảnh giới: tìm chương xuất hiện đầu tiên của từng bậc trong REALM_LADDER,
 * đồng thời dò các cụm lạ "<Tên> kỳ/cảnh/giới" xuất hiện trong tiêu đề chương để bù khi truyện khác thang.
 */
function detectRealmMilestones(chapters) {
  const firstChapter = new Map();
  const titleSeen = new Map();
  const counts = new Map();
  for (const ch of chapters) {
    if (isSideStory(ch) || isExpositoryChapter(ch)) continue;
    const hay = (ch.title || '') + '\n' + (ch.text || '');
    for (const realm of REALM_LADDER) {
      if (hay.includes(realm)) {
        if (!firstChapter.has(realm)) firstChapter.set(realm, ch.number);
        counts.set(realm, (counts.get(realm) || 0) + 1);
      }
    }
    const rx = /([A-ZĐ][a-zà-ỹ]+(?:\s+[A-ZĐ][a-zà-ỹ]+){0,2})\s+(?:kỳ|cảnh|giới)\b/g;
    let m;
    while ((m = rx.exec(ch.title || ''))) {
      const name = m[1].trim();
      if (name.length < 4 || REALM_STOP.has(name) || REALM_LADDER.includes(name)) continue;
      if (!firstChapter.has(name)) firstChapter.set(name, ch.number);
      titleSeen.set(name, (titleSeen.get(name) || 0) + 1);
    }
  }

  // Tìm chương đầu tiên >= minChapter chứa cảnh giới (bỏ chương giới thuyết/ngoại truyện)
  const firstAtOrAfter = (realm, minChapter) => {
    for (const ch of chapters) {
      if (ch.number < minChapter) continue;
      if (isSideStory(ch) || isExpositoryChapter(ch)) continue;
      if ((ch.text || '').includes(realm) || (ch.title || '').includes(realm)) return ch.number;
    }
    return 0;
  };

  // Thang chuẩn: duyệt theo đúng thứ tự bậc và ép chương tăng dần
  const ladderMilestones = [];
  let lastChapter = 0;
  for (const realm of REALM_LADDER) {
    if (!firstChapter.has(realm)) continue;
    const chapter = firstAtOrAfter(realm, lastChapter + 1);
    if (!chapter) continue;
    ladderMilestones.push({ realm, chapter });
    lastChapter = chapter;
  }

  if (ladderMilestones.length) {
    // Cụm cảnh giới lạ (đã có tiêu đề + >= 3 lần) chỉ thêm nếu nằm sau mốc cuối
    const extra = [...firstChapter.keys()]
      .filter(r => !REALM_LADDER.includes(r) && titleSeen.get(r) >= 1 && (counts.get(r) || 0) >= 3 && firstChapter.get(r) > lastChapter)
      .map(r => ({ realm: r, chapter: firstChapter.get(r) }))
      .sort((a, b) => a.chapter - b.chapter);
    return ladderMilestones.concat(extra);
  }

  // Không có bậc nào trong thang chuẩn -> dùng cụm lạ xếp theo chương
  return [...firstChapter.keys()]
    .filter(r => titleSeen.get(r) >= 1 && (counts.get(r) || 0) >= 3)
    .map(r => ({ realm: r, chapter: firstChapter.get(r) }))
    .sort((a, b) => a.chapter - b.chapter);
}

/**
 * Chia N nhóm theo mốc cảnh giới.
 * - Nhiều mốc hơn N: gộp các cảnh giới liền kề (chọn mốc cắt theo phân vị).
 * - Ít mốc hơn N: tách bù khoảng chương lớn nhất cho tới đủ N (đánh dấu fallback).
 * - Không có mốc: chia đều theo chương, đặt tên "Giai đoạn i" + cảnh báo.
 */
function splitGroups(chapters, milestones, N, report) {
  const last = chapters[chapters.length - 1].number;
  const total = chapters.length;
  let starts = []; // [{chapter, realm, fallback}]

  if (milestones.length === 0) {
    report.warnings.push('Không nhận diện được cảnh giới nào trong văn bản; chia đều ' + N + ' nhóm theo số chương (fallback).');
    for (let i = 0; i < N; i++) {
      const ch = chapters[Math.floor((i * total) / N)].number;
      starts.push({ chapter: ch, realm: 'Giai đoạn ' + (i + 1), fallback: true });
    }
    return finalizeStarts(starts, chapters, last);
  }

  starts.push({ chapter: 1, realm: milestones[0].realm, fallback: false });

  if (milestones.length >= N) {
    // Chọn N-1 mốc cắt giữa các milestone sao cho các nhóm trải đều
    const inner = milestones.slice(1);
    const need = N - 1;
    for (let i = 0; i < need; i++) {
      const idx = need === 0 ? 0 : Math.round((i * inner.length) / need);
      const pick = inner[Math.min(idx, inner.length - 1)];
      if (pick.chapter <= starts[starts.length - 1].chapter) continue;
      starts.push({ chapter: pick.chapter, realm: pick.realm, fallback: false });
    }
  } else {
    for (let i = 1; i < milestones.length; i++) {
      starts.push({ chapter: milestones[i].chapter, realm: milestones[i].realm, fallback: false });
    }
    // Tách bù khoảng lớn nhất cho tới đủ N
    while (starts.length < N) {
      let best = -1, bestSize = -1;
      for (let i = 0; i < starts.length; i++) {
        const end = i + 1 < starts.length ? starts[i + 1].chapter - 1 : last;
        const size = end - starts[i].chapter + 1;
        if (size >= 4 && size > bestSize) { bestSize = size; best = i; }
      }
      if (best < 0) break;
      const end = best + 1 < starts.length ? starts[best + 1].chapter - 1 : last;
      const mid = Math.floor((starts[best].chapter + end) / 2);
      // Tên cảnh giới cho nhóm tách bù: kế thừa cảnh giới gốc, đánh số (tiếp), (tiếp 2)...
      const base = starts[best].realm.replace(/\s*\(tiếp(?: \d+)?\)$/, '');
      const existing = new Set(starts.map(s => s.realm));
      let k = 1;
      while (existing.has(base + (k === 1 ? ' (tiếp)' : ' (tiếp ' + k + ')'))) k++;
      starts.splice(best + 1, 0, { chapter: mid, realm: base + (k === 1 ? ' (tiếp)' : ' (tiếp ' + k + ')'), fallback: true });
    }
    if (starts.length < N) {
      report.warnings.push('Chỉ có ' + milestones.length + ' mốc cảnh giới và không thể tách bù đủ ' + N + ' nhóm; dùng ' + starts.length + ' nhóm.');
    }
  }

  // Đảm bảo nhóm đầu bắt đầu từ chương 1
  starts[0].chapter = 1;
  // Đánh số lại nhóm tách bù theo đúng thứ tự: "Hóa Thần", "Hóa Thần (tiếp)", "Hóa Thần (tiếp 2)"...
  {
    const seen = new Map();
    for (const s of starts) {
      const base = s.realm.replace(/\s*\(tiếp(?: \d+)?\)$/, '');
      if (base === s.realm) { seen.set(base, 0); continue; }
      const k = (seen.get(base) || 0) + 1;
      seen.set(base, k);
      s.realm = base + (k === 1 ? ' (tiếp)' : ' (tiếp ' + k + ')');
    }
  }
  return finalizeStarts(starts, chapters, last);
}

function finalizeStarts(starts, chapters, last) {
  // Gán maxCultivation tăng dần (không phụ thuộc nội dung số)
  const n = starts.length;
  return starts.map((s, i) => {
    const next = i + 1 < n ? starts[i + 1].chapter : last + 1;
    return {
      group: i + 1,
      realm: s.realm,
      fallback: !!s.fallback,
      from: s.chapter,
      to: Math.max(s.chapter, next - 1),
      maxCultivation: Math.round(100 * (i + 1) * (1 + 0.35 * i)),
    };
  });
}

/* ================================================================
 * 5. TRÍCH XUẤT THỰC THỂ TỪ NỘI DUNG THẬT
 * ================================================================ */

const NAME_STOP = new Set([
  'Chương', 'Quyển', 'Một', 'Hai', 'Ba', 'Bốn', 'Năm', 'Sáu', 'Bảy', 'Tám', 'Chín', 'Mười',
  'Nhưng', 'Sau', 'Trong', 'Khi', 'Nếu', 'Của', 'Không', 'Là', 'Và', 'Các', 'Những', 'Người',
  'Hắn', 'Nàng', 'Ta', 'Ngươi', 'Bọn', 'Thế', 'Đó', 'Này', 'Còn', 'Rồi', 'Vì', 'Do', 'Để',
  'Theo', 'Trước', 'Sau', 'Cùng', 'Với', 'Tại', 'Trên', 'Dưới', 'Giữa', 'Ngoài', 'Vào', 'Ra',
  'Đi', 'Đến', 'Lại', 'Cũng', 'Đã', 'Đang', 'Sẽ', 'Chỉ', 'Rất', 'Quá', 'Lắm', 'Được', 'Bị',
  'Thì', 'Mà', 'Nên', 'Như', 'Hơn', 'Tuy', 'Dù', 'Hoặc', 'Hay', 'Nếu', 'Thật', 'Thấy', 'Biết',
]);

/** Dò tên riêng ứng viên (cụm từ viết hoa 2-4 từ) kèm tần suất + số chương xuất hiện. */
function detectProperNames(chapters) {
  const phrases = new Map(); // name -> { count, chapters:Set }
  const rx = /(?:^|[^A-Za-zÀ-ỹ])([A-ZĐ][a-zà-ỹ]+(?:\s+[A-ZĐ][a-zà-ỹ]+){1,3})/g;
  for (const ch of chapters) {
    const hay = ch.title + '\n' + ch.text;
    let m;
    while ((m = rx.exec(hay))) {
      const raw = m[1].trim();
      const words = raw.split(/\s+/);
      const first = words[0];
      const last = words[words.length - 1];
      if (NAME_STOP.has(first) || NAME_STOP.has(last)) continue;
      if (words.some(w => w.length > 13)) continue;
      const rec = phrases.get(raw) || { count: 0, chapters: new Set() };
      rec.count++; rec.chapters.add(ch.number);
      phrases.set(raw, rec);
    }
  }
  // Gộp tên bị "đuôi" (ví dụ tên nhân vật kèm từ nối viết hoa không xảy ra vì đã lọc stopword)
  return [...phrases.entries()]
    .filter(([, rec]) => rec.count >= 3 && rec.chapters.size >= 2)
    .map(([name, rec]) => ({ name, count: rec.count, chapters: rec.chapters, first: Math.min(...rec.chapters) }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

const LOC_SUFFIX = /((?:[A-ZĐ][a-zà-ỹ]+\s+){0,2}(?:Sơn Mạch|Sơn|Cốc|Thành|Trấn|Điện|Đảo|Hải|Cung|Phủ|Môn|Tông|Tháp|Giới|Uyên|Lĩnh|Động|Uyên Thành|Thành Trì|Trang|Thôn|Thị Trấn))/g;
const SECRET_KW = /(bí cảnh|cấm địa|di tích|bí tàng|thượng cổ|truyền thừa|động phủ|di chỉ|chiến trường|tàn tích)/gi;
const INHERIT_KW = /(truyền thừa|công pháp|bí thuật|bí pháp|quyết|kinh|đại pháp|thuật|luyện khí|hóa anh|thánh thể)/g;

/** Dò địa danh theo hậu tố địa lý. */
function detectLocations(chapters) {
  const map = new Map();
  for (const ch of chapters) {
    const hay = ch.title + '\n' + ch.text;
    let m;
    LOC_SUFFIX.lastIndex = 0;
    while ((m = LOC_SUFFIX.exec(hay))) {
      const name = m[1].trim();
      if (name.length < 4 || NAME_STOP.has(name.split(/\s+/)[0])) continue;
      const rec = map.get(name) || { count: 0, chapters: new Set() };
      rec.count++; rec.chapters.add(ch.number);
      map.set(name, rec);
    }
  }
  return [...map.entries()]
    .filter(([, r]) => r.count >= 2)
    .map(([name, r]) => ({ name, count: r.count, first: Math.min(...r.chapters) }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

/** Dò bí cảnh và truyền thừa từ câu chứa từ khóa, kèm tên riêng lân cận. */
function detectSecretsAndInheritances(chapters, nameSet, locSet) {
  const secrets = new Map();
  const inherits = new Map();
  const nameList = [...nameSet].sort((a, b) => b.length - a.length);
  const locList = [...locSet].sort((a, b) => b.length - a.length);

  const findEntity = (sentence, list) => {
    for (const n of list) if (sentence.includes(n)) return n;
    return '';
  };

  for (const ch of chapters) {
    const sentences = ch.text.split(/(?<=[.!?…])\s+|\n+/).map(s => s.trim()).filter(s => s.length > 25);
    for (const sent of sentences) {
      if (/(bí cảnh|cấm địa|di tích|bí tàng|tàn tích|thượng cổ|chiến trường)/i.test(sent)) {
        const name = findEntity(sent, locList) || findEntity(sent, nameList.slice(0, 40));
        if (name && !secrets.has(name)) {
          secrets.set(name, { name, chapter: ch.number, text: clampText(sent, 160) });
        }
      }
      if (/(truyền thừa|công pháp|bí thuật|bí pháp|đại pháp|quyết|thuật)/i.test(sent)) {
        // tên công pháp: cụm viết hoa 2-4 từ trong câu, không phải tên người
        const rx = /([A-ZĐ][a-zà-ỹ]+(?:\s+[A-ZĐ][a-zà-ỹ]+){1,3})/g;
        let mm;
        while ((mm = rx.exec(sent))) {
          const ph = mm[1].trim();
          if (nameSet.has(ph) || NAME_STOP.has(ph.split(/\s+/)[0])) continue;
          if (!inherits.has(ph)) inherits.set(ph, { name: ph, chapter: ch.number, text: clampText(sent, 160) });
          break;
        }
      }
    }
  }
  return {
    secrets: [...secrets.values()].sort((a, b) => a.chapter - b.chapter).slice(0, 20),
    inherits: [...inherits.values()].sort((a, b) => a.chapter - b.chapter).slice(0, 20),
  };
}

/* ================================================================
 * 6. CHẤM ĐIỂM BEAT & CHỌN SỰ KIỆN
 * ================================================================ */

const KIND_PATTERNS = [
  ['battle', /(chém|giết|đánh bại|trảm|giao chiến|đại chiến|quyết chiến|vây công|tấn công|nổ tung|chiến đấu|hạ gục|đối đầu)/g],
  ['cultivation', /(đột phá|tiến giai|tu luyện|bế quan|luyện đan|tăng tiến|đại thành|cảnh giới)/g],
  ['trial', /(thử thách|khảo nghiệm|tranh đoạt|đấu giá|cạnh tranh|hiểm cảnh|truy sát|truy lùng|sinh tử)/g],
  ['social', /(gặp gỡ|kết giao|giao dịch|thỏa thuận|hội nghị|hội đàm|gặp lại|bái sư|liên thủ)/g],
  ['secret', /(bí mật|bí cảnh|truyền thừa|phát hiện|bí thuật|cấm địa|di tích|cổ bảo)/g],
];

function scoreText(text) {
  const scores = { battle: 0, cultivation: 0, trial: 0, social: 0, secret: 0 };
  for (const [kind, rx] of KIND_PATTERNS) {
    rx.lastIndex = 0;
    scores[kind] = (text.match(rx) || []).length;
  }
  const total = scores.battle + scores.cultivation + scores.trial + scores.social + scores.secret;
  let bestKind = 'story';
  let bestVal = 0;
  for (const k of Object.keys(scores)) if (scores[k] > bestVal) { bestVal = scores[k]; bestKind = k; }
  return { total, kind: bestKind, scores };
}

/** Tách câu và chọn câu mô tả mạnh nhất trong chương. */
function bestSentence(text) {
  const sentences = text.split(/(?<=[.!?…])\s+|\n+/).map(s => s.replace(/\s+/g, ' ').trim()).filter(s => s.length >= 60 && s.length <= 400);
  if (sentences.length === 0) return clampText(text.replace(/\s+/g, ' ').trim(), 200);
  let best = sentences[0], bestScore = -1;
  for (const s of sentences) {
    const sc = scoreText(s).total * 2 + Math.min(s.length, 220) / 220;
    if (sc > bestScore) { bestScore = sc; best = s; }
  }
  return clampText(best, 240);
}

function chapterScore(ch) {
  const s = scoreText(ch.text);
  return s.total + s.scores.battle * 1.5;
}

/** Chọn beat mạnh nhất cho một nhóm; boss là sự kiện cuối nhóm. */
function pickBeats(group, chapters, maxEvents, report) {
  const slice = chapters.filter(c => c.number >= group.from && c.number <= group.to);
  const pool = slice.length ? slice : [chapters[chapters.length - 1]];

  // Boss: chương cuối nhóm có điểm combat cao nhất (quét ngược từ cuối nhóm)
  let bossChapter = null, bossScore = -1;
  for (const ch of pool) {
    const sc = chapterScore(ch);
    if (sc >= bossScore) { bossScore = sc; bossChapter = ch; }
  }
  // Ưu tiên chương gần cuối nhóm nếu điểm tương đương
  if (pool.length > 3) {
    const tail = pool.slice(Math.floor(pool.length * 0.6));
    let tBest = null, tScore = -1;
    for (const ch of tail) { const sc = chapterScore(ch); if (sc >= tScore) { tScore = sc; tBest = ch; } }
    if (tBest && tScore >= bossScore * 0.7) bossChapter = tBest;
  }

  // Ứng viên beat khác: chương có điểm cao, rải theo nhóm
  const others = pool.filter(c => c !== bossChapter);
  const ranked = others.map(ch => ({ ch, score: chapterScore(ch), kind: scoreText(ch.text).kind }))
    .sort((a, b) => b.score - a.score || a.ch.number - b.ch.number);

  const want = Math.max(1, maxEvents - 1);
  const picked = [];
  const bucket = Math.max(1, Math.ceil(others.length / want));
  const used = new Set();
  // chia nhóm nhỏ theo vị trí để beats trải đều (không phụ thuộc thứ tự hiển thị)
  const ranges = [];
  for (let i = 0; i < want && others.length > 0; i++) {
    const start = Math.floor((i * others.length) / want);
    const end = Math.floor(((i + 1) * others.length) / want);
    const seg = others.slice(start, Math.max(end, start + 1));
    let best = null, bestSc = -1;
    for (const ch of seg) {
      const sc = chapterScore(ch);
      if (sc > bestSc) { bestSc = sc; best = ch; }
    }
    if (best && !used.has(best.number)) { used.add(best.number); picked.push(best); }
  }
  // Nếu chưa đủ (nhóm quá ít chương) dùng các chương còn lại
  for (const r of ranked) {
    if (picked.length >= want) break;
    if (!used.has(r.ch.number)) { used.add(r.ch.number); picked.push(r.ch); }
  }
  picked.sort((a, b) => a.number - b.number);
  if (picked.length === 0 && pool.length === 0) report.warnings.push('Nhóm ' + group.group + ' không có chương nào để chọn sự kiện.');
  return { picked, bossChapter };
}

/** Tìm tên nhân vật/địa danh xuất hiện trong chương để gắn tham chiếu. */
function entitiesInText(text, names, locs) {
  const chars = names.filter(n => n.count > 0 && text.includes(n.name)).map(n => n.name);
  const loc = locs.find(l => text.includes(l.name));
  return { chars, loc: loc ? loc.name : '' };
}

/* ================================================================
 * 7. DỰNG TRUYỆN TỪ CHƯƠNG
 * ================================================================ */

const REWARD_CATALOG = [
  ['reward.tu-vi', 'Tu vi tăng tiến sau mỗi trận chiến và lần luyện tập.'],
  ['reward.linh-thach', 'Linh thạch thu được khi dẹp yêu thú và tầm bảo.'],
  ['reward.uy-tin', 'Uy tín trong môn phái và lòng tin của người dân khi giúp đỡ họ.'],
  ['reward.linh-duoc', 'Linh dược và đan dược quý thu thập được trong chuyến đi.'],
  ['reward.cong-phap', 'Công pháp và bí thuật lĩnh ngộ được từ di sản cổ nhân.'],
  ['reward.phap-bao', 'Pháp bảo và cổ bảo chiếm được sau đại chiến.'],
];

function rewardIdsFor(kind) {
  switch (kind) {
    case 'cultivation': return ['reward.tu-vi', 'reward.cong-phap'];
    case 'battle': return ['reward.tu-vi', 'reward.linh-thach', 'reward.phap-bao'];
    case 'secret': return ['reward.linh-duoc', 'reward.cong-phap'];
    case 'social': return ['reward.uy-tin'];
    case 'boss': return ['reward.tu-vi', 'reward.phap-bao', 'reward.uy-tin'];
    default: return ['reward.tu-vi', 'reward.linh-thach'];
  }
}

function makeEventId(groupNo, chapterNo, kind, text) {
  const seed = normalizeContent(text) + '|' + kind + '|' + chapterNo + '|g' + groupNo;
  return 'ev.' + groupNo + '-' + chapterNo + '-' + kind + '-' + stableHash(seed);
}

function makeChoices(kind, key) {
  const c = [{ choiceId: key + '.tien-hanh', text: 'Tiến hành' }];
  if (kind === 'boss') { c[0].text = 'Quyết chiến'; c.push({ choiceId: key + '.danh-thuc', text: 'Thức tỉnh toàn lực' }); }
  else if (kind === 'cultivation') c.push({ choiceId: key + '.be-quan', text: 'Bế quan đột phá' });
  else if (kind === 'secret') c.push({ choiceId: key + '.tham-do', text: 'Thăm dò trước' });
  else c.push({ choiceId: key + '.quan-sat', text: 'Quan sát thêm' });
  return c;
}

function buildFromChapters(loaded, options, report) {
  const chapters = loaded.chapters;
  const N = options.groups;
  const maxEvents = options.maxEventsPerGroup;
  const title = loaded.title || 'Truyện chưa đặt tên';
  const author = loaded.author || '';

  // 7.1 Nhận diện cảnh giới + chia nhóm
  const milestones = detectRealmMilestones(chapters);
  report.realms = milestones.map(m => m.realm);
  if (milestones.length < N) {
    report.warnings.push('Chỉ nhận diện được ' + milestones.length + ' mốc cảnh giới; sẽ tách bù để đủ ' + N + ' nhóm nếu có thể.');
  }
  const rawGroups = splitGroups(chapters, milestones, N, report);

  // 7.2 Trích xuất thực thể
  const namesAll = detectProperNames(chapters);
  const locsAll = detectLocations(chapters);
  const nameSet = new Set(namesAll.map(n => n.name));
  const locSet = new Set(locsAll.map(l => l.name));
  const { secrets, inherits } = detectSecretsAndInheritances(chapters, nameSet, locSet);
  const protagonist = namesAll.length ? namesAll[0].name : 'Nhân vật chính';

  const characters = new Map(); // id -> {id,name,firstChapter,mentions}
  const locations = new Map();
  const ensureChar = (name, firstChapter) => {
    const id = 'char.' + slugify(name);
    if (!characters.has(id)) {
      const rec = namesAll.find(n => n.name === name);
      characters.set(id, { id, name, firstChapter: firstChapter || (rec ? rec.first : 1), mentions: rec ? rec.count : 1 });
    }
    return id;
  };
  const ensureLoc = (name, groupNo, firstChapter) => {
    const id = 'loc.' + slugify(name);
    if (!locations.has(id)) {
      const rec = locsAll.find(l => l.name === name);
      locations.set(id, { id, name, group: groupNo, firstChapter: firstChapter || (rec ? rec.first : 1), mentions: rec ? rec.count : 1 });
    }
    return id;
  };
  ensureChar(protagonist, 1);
  // Đưa nhân vật/địa danh phổ biến vào danh sách gốc (tối đa 40/30)
  const topNames = namesAll.slice(0, 40);
  const topLocs = locsAll.slice(0, 30);
  topNames.forEach(n => ensureChar(n.name, n.first));

  const events = [];
  const groups = [];
  const eventRefs = []; // giữ map group -> events để gắn bí cảnh/truyền thừa

  for (const g of rawGroups) {
    const slice = chapters.filter(c => c.number >= g.from && c.number <= g.to);
    // Địa danh chủ đạo của nhóm
    const groupLocCount = new Map();
    for (const ch of slice) for (const l of topLocs) if (ch.text.includes(l.name) || ch.title.includes(l.name)) groupLocCount.set(l.name, (groupLocCount.get(l.name) || 0) + 1);
    let primaryLocName = [...groupLocCount.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || '';
    if (!primaryLocName) {
      primaryLocName = (g.realm || ('Vùng ' + g.group)) + ' (vùng ' + g.group + ')';
      report.warnings.push('Nhóm ' + g.group + ' không nhận diện được địa danh; dùng tên tạm.');
    }
    const primaryLocId = ensureLoc(primaryLocName, g.group, g.from);

    const { picked, bossChapter } = pickBeats(g, chapters, maxEvents, report);
    const groupEvents = [];

    const pushEvent = (ch, kind, opts = {}) => {
      const rawSentence = opts.text || bestSentence(ch.text);
      const ent = entitiesInText(ch.title + ' ' + ch.text, topNames, topLocs);
      let locName = ent.loc || primaryLocName;
      let locId = ensureLoc(locName, g.group, g.from);
      const charIds = new Set();
      charIds.add(ensureChar(protagonist, 1));
      // thêm tối đa 3 nhân vật xuất hiện thật trong chương
      let added = 0;
      for (const cname of ent.chars) {
        if (added >= 3) break;
        if (cname === protagonist) continue;
        charIds.add(ensureChar(cname, ch.number));
        added++;
      }
      if (opts.extraChar) charIds.add(ensureChar(opts.extraChar, ch.number));

      const eventId = makeEventId(g.group, ch.number, kind, rawSentence);
      const key = slugify('g' + g.group + '-ch' + ch.number + '-' + kind);
      const ev = {
        eventId,
        group: g.group,
        kind,
        text: rawSentence,
        chapter: ch.number,
        chapterTitle: ch.title,
        choices: makeChoices(kind, key),
        unlock: kind === 'boss'
          ? { groups: [g.group], boss: true, requiresPeakCultivation: true }
          : { groups: [g.group] },
        locationId: locId,
        characterIds: [...charIds],
        rewardIds: rewardIdsFor(kind).filter(id => REWARD_CATALOG.some(r => r[0] === id)),
      };
      if (kind === 'boss') ev.boss = { name: opts.bossName || '', enemies: opts.enemies || [] };
      events.push(ev);
      groupEvents.push(ev);
      return ev;
    };

    // Beats thường
    for (const ch of picked) {
      const kind = scoreText(ch.text).kind;
      pushEvent(ch, kind === 'boss' ? 'battle' : kind);
    }

    // Boss cuối nhóm
    let bossEvent = null;
    if (bossChapter) {
      const enemyCandidates = topNames
        .filter(n => n.name !== protagonist && (bossChapter.text.includes(n.name) || bossChapter.title.includes(n.name)))
        .slice(0, 3).map(n => n.name);
      const bossName = enemyCandidates[0] || ('Thủ lĩnh vùng ' + g.group);
      const bossText = bestSentence(bossChapter.text);
      bossEvent = pushEvent(bossChapter, 'boss', {
        text: bossText,
        bossName,
        enemies: enemyCandidates.length ? enemyCandidates : [bossName],
        extraChar: enemyCandidates[0],
      });
      if (!enemyCandidates.length) {
        report.warnings.push('Nhóm ' + g.group + ': không tìm thấy tên đối thủ rõ ràng ở chương boss; dùng tên mô tả.');
      }
    } else {
      // Không có chương nào -> tạo sự kiện boss tối thiểu từ chương cuối cùng
      const fallbackCh = slice[slice.length - 1] || chapters[chapters.length - 1];
      bossEvent = pushEvent(fallbackCh, 'boss', { bossName: 'Thủ lĩnh bóng tối', enemies: ['Thủ lĩnh bóng tối'] });
      report.warnings.push('Nhóm ' + g.group + ' thiếu chương boss; đã tạo boss fallback.');
    }

    // Nhóm cuối cần sự kiện kết cục
    if (g.group === rawGroups.length) {
      const lastCh = slice[slice.length - 1] || chapters[chapters.length - 1];
      const lastEv = groupEvents[groupEvents.length - 1];
      if (!lastEv || lastEv.kind !== 'ending') {
        // nếu chương cuối trùng boss thì vẫn tạo event ending riêng ở chương cuối
        const endingText = bestSentence(lastCh.text);
        pushEvent(lastCh, 'ending', { text: endingText });
      }
    }

    const bossEventId = bossEvent ? bossEvent.eventId : (groupEvents[groupEvents.length - 1]?.eventId || '');
    groups.push({
      group: g.group,
      realm: g.realm,
      maxCultivation: g.maxCultivation,
      bossEventId,
      name: g.realm + ' — ' + primaryLocName,
      chapterRange: [g.from, g.to],
      accumulation: {
        cultivation: 'Tích lũy tu vi qua các sự kiện tu luyện và chiến đấu trong nhóm',
        spiritStones: 'Tích lũy linh thạch qua các sự kiện tầm bảo và dẹp yêu thú trong nhóm',
      },
      unlockNext: 'Chỉ sau khi đánh bại boss của nhóm mới mở nhóm kế tiếp',
      fallbackSplit: !!g.fallback,
    });
    eventRefs.push(groupEvents);
  }

  // 7.3 Bí cảnh / truyền thừa: gắn vào event có chương gần nhất
  const findEventForChapter = (chapterNo) => {
    let best = null, bestDist = Infinity;
    for (const ev of events) {
      const d = Math.abs(ev.chapter - chapterNo);
      if (d < bestDist) { bestDist = d; best = ev; }
    }
    return best;
  };

  const secretRealms = [];
  secrets.forEach((s, i) => {
    const ev = findEventForChapter(s.chapter);
    if (!ev) return;
    const locId = ensureLoc(s.name, ev.group, s.chapter);
    secretRealms.push({
      id: 'sec.' + slugify(s.name),
      name: s.name,
      group: ev.group,
      description: clampText(s.text, 160),
      locationId: locId,
      eventId: ev.eventId,
    });
  });

  const inheritances = [];
  inherits.forEach((s) => {
    const ev = findEventForChapter(s.chapter);
    if (!ev) return;
    inheritances.push({
      id: 'inh.' + slugify(s.name),
      name: s.name,
      group: ev.group,
      description: clampText(s.text, 160),
      eventId: ev.eventId,
    });
  });

  // Gắn tham chiếu ngược lên event
  for (const sr of secretRealms) {
    const ev = events.find(e => e.eventId === sr.eventId);
    if (ev && !ev.secretRealmId) ev.secretRealmId = sr.id;
  }
  for (const inh of inheritances) {
    const ev = events.find(e => e.eventId === inh.eventId);
    if (ev && !ev.inheritanceId) ev.inheritanceId = inh.id;
  }

  const story = {
    storyId: slugify(title) || 'truyen',
    source: {
      title,
      author,
      chapterCount: chapters.length,
      firstChapter: chapters[0]?.title || '',
      lastChapter: chapters[chapters.length - 1]?.title || '',
      format: 'chapters',
    },
    groups,
    events,
    characters: [...characters.values()],
    locations: [...locations.values()],
    rewards: REWARD_CATALOG.map(([id, description]) => ({ id, description })),
    secretRealms,
    inheritances,
  };
  return story;
}

/* ================================================================
 * 8. STORY.RAW.TXT — XUẤT & ĐỌC LẠI
 * ================================================================ */

function stringifyRaw(story) {
  const out = [];
  out.push(RAW_MARKER);
  out.push('# storyId: ' + story.storyId);
  out.push('# title: ' + (story.source?.title || ''));
  out.push('# author: ' + (story.source?.author || ''));
  out.push('# chapters: ' + (story.source?.chapterCount || 0));
  out.push('# firstChapter: ' + (story.source?.firstChapter || ''));
  out.push('# lastChapter: ' + (story.source?.lastChapter || ''));
  out.push('# format: ' + (story.source?.format || 'chapters'));
  out.push('# groups: ' + story.groups.length);
  out.push('# Định dạng: mỗi nhóm bắt đầu bằng "=== GROUP n | realm=... | name=... | maxCultivation=... | chapters=a-b | fallback=0/1 ==="');
  out.push('# Mỗi sự kiện: [EVENT] chapter=.. | kind=.. | title=.. | boss=0/1 rồi text / characters / location / secretRealm / inheritance / bossName / bossEnemies');
  out.push('# Sau các nhóm là 4 bảng: === CHARACTERS ===, === LOCATIONS ===, === SECRET REALMS ===, === INHERITANCES ===');
  out.push('');
  const locById = new Map(story.locations.map(l => [l.id, l]));
  const charById = new Map(story.characters.map(c => [c.id, c]));
  const clean = (s) => String(s || '').replace(/\|/g, '/').replace(/\s*\n\s*/g, ' ');
  for (const g of story.groups) {
    out.push('=== GROUP ' + g.group
      + ' | realm=' + clean(g.realm)
      + ' | name=' + clean(g.name || g.realm)
      + ' | maxCultivation=' + g.maxCultivation
      + ' | chapters=' + g.chapterRange[0] + '-' + g.chapterRange[1]
      + ' | fallback=' + (g.fallbackSplit ? 1 : 0) + ' ===');
    const evs = story.events.filter(e => e.group === g.group);
    for (const e of evs) {
      out.push('[EVENT] chapter=' + (e.chapter || '') + ' | kind=' + e.kind + ' | title=' + clean(e.chapterTitle) + ' | boss=' + (e.kind === 'boss' ? 1 : 0));
      out.push('text: ' + clean(e.text));
      const cnames = (e.characterIds || []).map(id => charById.get(id)?.name || id).join('|');
      out.push('characters: ' + cnames);
      out.push('location: ' + clean(locById.get(e.locationId)?.name || ''));
      if (e.secretRealmId) out.push('secretRealm: ' + clean(story.secretRealms.find(s => s.id === e.secretRealmId)?.name || e.secretRealmId));
      if (e.inheritanceId) out.push('inheritance: ' + clean(story.inheritances.find(s => s.id === e.inheritanceId)?.name || e.inheritanceId));
      if (e.boss) out.push('bossName: ' + clean(e.boss.name || ''));
      if (e.boss && Array.isArray(e.boss.enemies) && e.boss.enemies.length) out.push('bossEnemies: ' + e.boss.enemies.map(clean).join('|'));
      out.push('---');
    }
    out.push('');
  }
  // Bảng thực thể: giữ nguyên id gốc để đọc lại khớp tuyệt đối
  out.push('=== CHARACTERS ===');
  for (const c of story.characters) {
    out.push(c.id + ' | ' + clean(c.name) + ' | first=' + (c.firstChapter || 1) + ' | mentions=' + (c.mentions || 1));
  }
  out.push('');
  out.push('=== LOCATIONS ===');
  for (const l of story.locations) {
    out.push(l.id + ' | ' + clean(l.name) + ' | group=' + (l.group || 1) + ' | first=' + (l.firstChapter || 1) + ' | mentions=' + (l.mentions || 1));
  }
  out.push('');
  out.push('=== SECRET REALMS ===');
  for (const s of story.secretRealms) {
    out.push(s.id + ' | ' + clean(s.name) + ' | group=' + s.group + ' | location=' + (s.locationId || '') + ' | event=' + (s.eventId || '') + ' | ' + clean(s.description));
  }
  out.push('');
  out.push('=== INHERITANCES ===');
  for (const s of story.inheritances) {
    out.push(s.id + ' | ' + clean(s.name) + ' | group=' + s.group + ' | event=' + (s.eventId || '') + ' | ' + clean(s.description));
  }
  out.push('');
  return out.join('\n');
}

/** Đọc story.raw.txt -> dựng lại story object (eventId tái tạo giống hệt). */
function parseRaw(rawText, report) {
  const lines = rawText.replace(/\r\n?/g, '\n').split('\n');
  const meta = { storyId: '', title: '', author: '', chapters: 0, groups: 0, firstChapter: '', lastChapter: '' };
  const groups = [];
  const events = [];
  const characters = new Map();
  const locations = new Map();
  const secretRealms = [];
  const inheritances = [];
  let section = 'groups'; // groups | characters | locations | secretRealms | inheritances

  let curGroup = null;
  let curEvent = null;

  // Lượt 1: đọc header + 4 bảng thực thể để giữ nguyên id, thứ tự và mô tả gốc.
  // Nhờ vậy khi đọc lại sự kiện, mọi tham chiếu đều trỏ đúng thực thể cũ, không sinh bản trùng.
  {
    let sec = 'groups';
    for (const line of lines) {
      const s = line.trim();
      if (!s || s.startsWith('# STORY.RAW')) continue;
      if (s.startsWith('#')) {
        const m = /^#\s*(storyId|title|author|chapters|groups|firstChapter|lastChapter|format):\s*(.*)$/.exec(s);
        if (m) meta[m[1]] = m[2].trim();
        continue;
      }
      if (s === '=== CHARACTERS ===') { sec = 'characters'; continue; }
      if (s === '=== LOCATIONS ===') { sec = 'locations'; continue; }
      if (s === '=== SECRET REALMS ===') { sec = 'secretRealms'; continue; }
      if (s === '=== INHERITANCES ===') { sec = 'inheritances'; continue; }
      if (s.startsWith('=== GROUP ')) { sec = 'groups'; continue; }
      if (sec === 'characters') {
        const p = s.split('|').map(x => x.trim());
        if (p.length >= 2 && p[0].startsWith('char.')) {
          const first = /first=(\d+)/.exec(s); const men = /mentions=(\d+)/.exec(s);
          characters.set(p[0], { id: p[0], name: p[1], firstChapter: first ? parseInt(first[1], 10) : 1, mentions: men ? parseInt(men[1], 10) : 1 });
        }
      } else if (sec === 'locations') {
        const p = s.split('|').map(x => x.trim());
        if (p.length >= 2 && p[0].startsWith('loc.')) {
          const gr = /group=(\d+)/.exec(s); const first = /first=(\d+)/.exec(s); const men = /mentions=(\d+)/.exec(s);
          locations.set(p[0], { id: p[0], name: p[1], group: gr ? parseInt(gr[1], 10) : 1, firstChapter: first ? parseInt(first[1], 10) : 1, mentions: men ? parseInt(men[1], 10) : 1 });
        }
      } else if (sec === 'secretRealms') {
        const p = s.split('|').map(x => x.trim());
        if (p.length >= 2 && p[0].startsWith('sec.')) {
          const g = /group=(\d+)/.exec(s); const loc = /location=(\S*)/.exec(s); const ev = /event=(\S*)/.exec(s);
          const desc = p.slice(5).join(' | ').trim();
          secretRealms.push({ id: p[0], name: p[1], group: g ? parseInt(g[1], 10) : 1, description: desc, locationId: loc ? loc[1] : '', eventId: ev ? ev[1] : '' });
        }
      } else if (sec === 'inheritances') {
        const p = s.split('|').map(x => x.trim());
        if (p.length >= 2 && p[0].startsWith('inh.')) {
          const g = /group=(\d+)/.exec(s); const ev = /event=(\S*)/.exec(s);
          const desc = p.slice(4).join(' | ').trim();
          inheritances.push({ id: p[0], name: p[1], group: g ? parseInt(g[1], 10) : 1, description: desc, eventId: ev ? ev[1] : '' });
        }
      }
    }
  }
  const ensureChar = (name, idOverride) => {
    const id = idOverride || ('char.' + slugify(name));
    if (!characters.has(id)) characters.set(id, { id, name, firstChapter: 1, mentions: 1 });
    return id;
  };
  const ensureLoc = (name, groupNo, idOverride) => {
    const id = idOverride || ('loc.' + slugify(name));
    if (!locations.has(id)) locations.set(id, { id, name, group: groupNo, firstChapter: 1, mentions: 1 });
    return id;
  };
  const flushEvent = () => {
    if (!curEvent || !curGroup) { curEvent = null; return; }
    const chapterNo = curEvent.chapter || 1;
    const kind = curEvent.kind || 'story';
    const text = curEvent.text || ('Sự kiện chương ' + chapterNo);
    const eventId = makeEventId(curGroup.group, chapterNo, kind, text);
    const key = slugify('g' + curGroup.group + '-ch' + chapterNo + '-' + kind);
    const charIds = new Set();
    for (const n of curEvent.characters) if (n) charIds.add(ensureChar(n));
    if (charIds.size === 0) charIds.add(ensureChar('Nhân vật chính'));
    const locName = curEvent.location || (curGroup.realm + ' (vùng ' + curGroup.group + ')');
    const locId = ensureLoc(locName, curGroup.group);
    const ev = {
      eventId,
      group: curGroup.group,
      kind,
      text,
      chapter: chapterNo,
      chapterTitle: curEvent.title || '',
      choices: makeChoices(kind, key),
      unlock: kind === 'boss' ? { groups: [curGroup.group], boss: true, requiresPeakCultivation: true } : { groups: [curGroup.group] },
      locationId: locId,
      characterIds: [...charIds],
      rewardIds: rewardIdsFor(kind === 'ending' ? 'story' : kind),
    };
    if (kind === 'boss') {
      const enemies = curEvent.bossEnemies && curEvent.bossEnemies.length ? curEvent.bossEnemies : (curEvent.bossName ? [curEvent.bossName] : []);
      ev.boss = { name: curEvent.bossName || enemies[0] || '', enemies };
    }
    events.push(ev);
    if (kind === 'boss') curGroup.bossEventId = eventId;
    // Bí cảnh / truyền thừa: ưu tiên bản đã có trong bảng (giữ nguyên id + mô tả gốc), chỉ tạo mới khi bảng thiếu.
    if (curEvent.secretRealm) {
      const id = 'sec.' + slugify(curEvent.secretRealm);
      ev.secretRealmId = id;
      const existing = secretRealms.find(s => s.id === id);
      if (existing) {
        if (!existing.eventId) existing.eventId = eventId;
        if (!existing.locationId) existing.locationId = locId;
      } else {
        secretRealms.push({ id, name: curEvent.secretRealm, group: curGroup.group, description: clampText(text, 160), locationId: locId, eventId });
      }
    }
    if (curEvent.inheritance) {
      const id = 'inh.' + slugify(curEvent.inheritance);
      ev.inheritanceId = id;
      const existing = inheritances.find(s => s.id === id);
      if (existing) {
        if (!existing.eventId) existing.eventId = eventId;
      } else {
        inheritances.push({ id, name: curEvent.inheritance, group: curGroup.group, description: clampText(text, 160), eventId });
      }
    }
    curEvent = null;
  };

  for (const line of lines) {
    const s = line.trim();
    if (!s || s.startsWith('# STORY.RAW')) continue;
    if (s.startsWith('#')) {
      const m = /^#\s*(storyId|title|author|chapters|groups|firstChapter|lastChapter|format):\s*(.*)$/.exec(s);
      if (m) meta[m[1]] = m[2].trim();
      continue;
    }
    // Chuyển section: bảng thực thể đã đọc ở lượt 1, ở đây chỉ cần dừng đọc sự kiện
    if (s === '=== CHARACTERS ===') { flushEvent(); if (curGroup) { groups.push(curGroup); curGroup = null; } section = 'characters'; continue; }
    if (s === '=== LOCATIONS ===') { section = 'locations'; continue; }
    if (s === '=== SECRET REALMS ===') { section = 'secretRealms'; continue; }
    if (s === '=== INHERITANCES ===') { section = 'inheritances'; continue; }
    if (section !== 'groups') continue;

    // section === 'groups'
    const gM = /^===\s*GROUP\s+(\d+)\s*\|\s*realm=(.*?)\s*\|(?:\s*name=(.*?)\s*\|)?\s*maxCultivation=(\d+)\s*\|\s*chapters=(\d+)-(\d+)(?:\s*\|\s*fallback=(\d))?\s*===/.exec(s);
    if (gM) {
      flushEvent();
      if (curGroup) groups.push(curGroup);
      curGroup = {
        group: parseInt(gM[1], 10),
        realm: gM[2].trim(),
        maxCultivation: parseInt(gM[4], 10),
        bossEventId: '',
        name: (gM[3] || gM[2]).trim(),
        chapterRange: [parseInt(gM[5], 10), parseInt(gM[6], 10)],
        accumulation: {
          cultivation: 'Tích lũy tu vi qua các sự kiện tu luyện và chiến đấu trong nhóm',
          spiritStones: 'Tích lũy linh thạch qua các sự kiện tầm bảo và dẹp yêu thú trong nhóm',
        },
        unlockNext: 'Chỉ sau khi đánh bại boss của nhóm mới mở nhóm kế tiếp',
        fallbackSplit: gM[7] === '1',
      };
      continue;
    }
    const eM = /^\[EVENT\]\s*chapter=(\d+)\s*\|\s*kind=([a-z]+)\s*\|\s*title=(.*?)\s*\|\s*boss=(\d)$/.exec(s);
    if (eM) {
      flushEvent();
      curEvent = {
        chapter: parseInt(eM[1], 10),
        kind: eM[2],
        title: eM[3],
        characters: [],
        location: '',
        text: '',
        secretRealm: '',
        inheritance: '',
        bossName: '',
        bossEnemies: [],
      };
      continue;
    }
    if (!curEvent) continue;
    if (s.startsWith('text:')) curEvent.text = s.slice(5).trim();
    else if (s.startsWith('characters:')) curEvent.characters = s.slice(11).split('|').map(x => x.trim()).filter(Boolean);
    else if (s.startsWith('location:')) curEvent.location = s.slice(9).trim();
    else if (s.startsWith('secretRealm:')) curEvent.secretRealm = s.slice(12).trim();
    else if (s.startsWith('inheritance:')) curEvent.inheritance = s.slice(12).trim();
    else if (s.startsWith('bossName:')) curEvent.bossName = s.slice(9).trim();
    else if (s.startsWith('bossEnemies:')) curEvent.bossEnemies = s.slice(12).split('|').map(x => x.trim()).filter(Boolean);
    else if (s === '---') flushEvent();
  }
  flushEvent();
  if (curGroup) groups.push(curGroup);

  // Nhóm nào thiếu boss -> gán sự kiện cuối nhóm làm boss
  for (const g of groups) {
    if (!g.bossEventId) {
      const evs = events.filter(e => e.group === g.group);
      const last = evs[evs.length - 1];
      if (last) {
        last.kind = 'boss';
        g.bossEventId = last.eventId;
        report.warnings.push('raw: nhóm ' + g.group + ' thiếu boss, gán sự kiện cuối làm boss.');
      }
    }
  }
  if (groups.length < (parseInt(meta.groups, 10) || 0)) {
    report.warnings.push('raw: đọc được ' + groups.length + ' nhóm, ít hơn số nhóm ghi trong header (' + meta.groups + ').');
  }

  return {
    storyId: meta.storyId || slugify(meta.title || 'truyen'),
    source: {
      title: meta.title || 'Truyện chưa đặt tên',
      author: meta.author || '',
      chapterCount: parseInt(meta.chapters, 10) || 0,
      firstChapter: meta.firstChapter || '',
      lastChapter: meta.lastChapter || '',
      format: meta.format || 'raw',
    },
    groups,
    events,
    characters: [...characters.values()],
    locations: [...locations.values()],
    rewards: REWARD_CATALOG.map(([id, description]) => ({ id, description })),
    secretRealms,
    inheritances,
  };
}

/* ================================================================
 * 9. KIỂM TRA
 * ================================================================ */

function validateStory(story, expectedGroups) {
  const errors = [];
  const err = (path, msg) => errors.push(path + ': ' + msg);

  if (!Array.isArray(story.groups)) err('$.groups', 'groups phải là mảng');
  else {
    if (story.groups.length !== expectedGroups) err('$.groups', 'cần ' + expectedGroups + ' nhóm, hiện có ' + story.groups.length);
    const seen = new Set();
    story.groups.forEach((g, i) => {
      if (!Number.isInteger(g.group) || g.group < 1 || g.group > expectedGroups) err('$.groups[' + i + '].group', 'phải là số nguyên 1..' + expectedGroups);
      if (seen.has(g.group)) err('$.groups[' + i + '].group', 'trùng nhóm ' + g.group);
      seen.add(g.group);
      if (!g.realm) err('$.groups[' + i + '].realm', 'thiếu cảnh giới');
      if (typeof g.maxCultivation !== 'number') err('$.groups[' + i + '].maxCultivation', 'thiếu mốc tu vi');
    });
  }

  const ids = new Set();
  (story.events || []).forEach((e, i) => {
    if (!e.eventId) err('$.events[' + i + '].eventId', 'thiếu eventId');
    else if (ids.has(e.eventId)) err('$.events[' + i + '].eventId', 'eventId trùng ' + e.eventId);
    ids.add(e.eventId);
  });
  const eventById = new Map((story.events || []).map(e => [e.eventId, e]));
  const groupNums = new Set((story.groups || []).map(g => g.group));

  (story.events || []).forEach((e, i) => {
    if (!groupNums.has(e.group)) err('$.events[' + i + '].group', 'nhóm ' + e.group + ' không tồn tại');
    if (!e.text) err('$.events[' + i + '].text', 'thiếu mô tả');
    if (!Array.isArray(e.choices) || e.choices.length === 0) err('$.events[' + i + '].choices', 'cần ít nhất một lựa chọn');
  });

  (story.groups || []).forEach((g, i) => {
    const inGroup = (story.events || []).filter(e => e.group === g.group);
    if (inGroup.length === 0) err('$.groups[' + i + ']', 'nhóm ' + g.group + ' không có sự kiện');
    const boss = eventById.get(g.bossEventId);
    if (!boss) err('$.groups[' + i + '].bossEventId', 'không tìm thấy boss ' + g.bossEventId);
    else if (boss.group !== g.group) err('$.groups[' + i + '].bossEventId', 'boss phải cùng nhóm ' + g.group);
    else if (boss.kind !== 'boss') err('$.groups[' + i + '].bossEventId', 'sự kiện chỉ định không phải kind=boss');
  });

  // Nhóm cuối phải có ending
  const lastGroup = story.groups?.[story.groups.length - 1];
  if (lastGroup && !(story.events || []).some(e => e.group === lastGroup.group && e.kind === 'ending')) {
    err('$.events', 'nhóm cuối (nhóm ' + lastGroup.group + ') thiếu sự kiện kind=ending');
  }

  const locIds = new Set((story.locations || []).map(l => l.id));
  const charIds = new Set((story.characters || []).map(c => c.id));
  const rewIds = new Set((story.rewards || []).map(r => r.id));
  (story.events || []).forEach((e, i) => {
    if (e.locationId && !locIds.has(e.locationId)) err('$.events[' + i + '].locationId', 'không tìm thấy location ' + e.locationId);
    (e.characterIds || []).forEach((c, j) => { if (!charIds.has(c)) err('$.events[' + i + '].characterIds[' + j + ']', 'không tìm thấy character ' + c); });
    (e.rewardIds || []).forEach((r, j) => { if (!rewIds.has(r)) err('$.events[' + i + '].rewardIds[' + j + ']', 'không tìm thấy reward ' + r); });
  });

  (story.secretRealms || []).forEach((s, i) => {
    if (s.eventId && !eventById.has(s.eventId)) err('$.secretRealms[' + i + '].eventId', 'không tìm thấy event ' + s.eventId);
    if (s.locationId && !locIds.has(s.locationId)) err('$.secretRealms[' + i + '].locationId', 'không tìm thấy location ' + s.locationId);
  });
  (story.inheritances || []).forEach((s, i) => {
    if (s.eventId && !eventById.has(s.eventId)) err('$.inheritances[' + i + '].eventId', 'không tìm thấy event ' + s.eventId);
  });

  (story.rewards || []).forEach((r, i) => {
    if (typeof r.description !== 'string' || !r.description.trim()) err('$.rewards[' + i + '].description', 'thiếu mô tả');
    if (/\d/.test(r.description)) err('$.rewards[' + i + '].description', 'không được chứa chữ số: ' + r.description);
  });

  return errors;
}

/* ================================================================
 * 10. ĐIỂM VÀO — extractStory(input, options)
 * ================================================================ */

export async function extractStory(input, options = {}) {
  const N = Math.max(1, Math.min(50, Math.floor(Number(options.groups ?? options.groupCount ?? 10) || 10)));
  const maxEventsPerGroup = Math.max(2, Math.floor(Number(options.maxEventsPerGroup) || 6));
  const log = options.log !== false;

  const report = {
    ok: false,
    groups: 0,
    events: 0,
    counts: {},
    realms: [],
    warnings: [],
    errors: [],
  };

  // 1. Nạp đầu vào (raw / text / html / epub / url / path)
  const loaded = await loadInput(input, report);

  // 2. Dựng story
  let story;
  if (loaded.kind === 'raw') {
    story = parseRaw(loaded.text, report);
    report.sourceFormat = 'raw';
  } else {
    story = buildFromChapters(loaded, { groups: N, maxEventsPerGroup }, report);
    report.sourceFormat = 'chapters';
  }

  // 3. Kiểm tra
  const errors = validateStory(story, loaded.kind === 'raw' ? story.groups.length : N);
  report.errors = errors;
  report.ok = errors.length === 0;
  report.groups = story.groups.length;
  report.events = story.events.length;
  report.counts = {
    characters: story.characters.length,
    locations: story.locations.length,
    rewards: story.rewards.length,
    secretRealms: story.secretRealms.length,
    inheritances: story.inheritances.length,
  };

  // 4. Xuất raw
  const raw = stringifyRaw(story);

  // 5. Báo cáo ra console
  if (log) {
    console.log('[extractStory] source=' + report.sourceFormat +
      ' | groups=' + report.groups + ' | events=' + report.events +
      ' | characters=' + report.counts.characters + ' | locations=' + report.counts.locations +
      ' | secretRealms=' + report.counts.secretRealms + ' | inheritances=' + report.counts.inheritances);
    if (report.realms.length) console.log('[extractStory] cảnh giới nhận diện: ' + report.realms.join(' → '));
    for (const w of report.warnings) console.warn('[extractStory] cảnh báo: ' + w);
    if (errors.length) {
      console.error('[extractStory] LỖI (' + errors.length + '):\n - ' + errors.join('\n - '));
    } else {
      console.log('[extractStory] kiểm tra hợp lệ: OK');
    }
  }

  if (errors.length) {
    throw new Error('extractStory: dữ liệu không hợp lệ:\n - ' + errors.join('\n - '));
  }

  // 6. Tiện ích ghi file (chỉ dùng khi caller muốn; không tự ghi)
  const writeFiles = async (dir = '.') => {
    if (!isNodeEnv()) throw new Error('extractStory.writeFiles: chỉ chạy được trong môi trường Node');
    const fs = await import('node:fs/promises');
    const path = await import('node:path');
    const outJson = path.join(dir, 'story.original.json');
    const outRaw = path.join(dir, 'story.raw.txt');
    await fs.writeFile(outJson, JSON.stringify(story, null, 2), 'utf8');
    await fs.writeFile(outRaw, raw, 'utf8');
    return { json: outJson, raw: outRaw };
  };

  return { json: story, raw, report, writeFiles };
}

export { extractStory as storyBuilder };
export default extractStory;

