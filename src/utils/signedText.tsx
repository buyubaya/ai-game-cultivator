import React from 'react';

export const POSITIVE_TEXT_CLASS = 'text-[#2D6340]';
export const NEGATIVE_TEXT_CLASS = 'text-[#9E322B]';

/**
 * Splits compact stat tags separated by "·" (e.g. "+2.5% Chiêu · -10% ST chiêu")
 * and colors each positive segment green and each negative segment red.
 */
export const SignedTag: React.FC<{ text: string; className?: string }> = ({
  text,
  className = '',
}) => {
  const parts = text.split('·').map((p) => p.trim()).filter(Boolean);
  return (
    <span className={className}>
      {parts.map((part, idx) => {
        const isNeg = part.startsWith('-') || /(?:^|\s)-\d/.test(part);
        const isPos = !isNeg && (part.startsWith('+') || /(?:^|\s)\+\d/.test(part));
        const colorClass = isNeg
          ? NEGATIVE_TEXT_CLASS
          : isPos
            ? POSITIVE_TEXT_CLASS
            : '';
        return (
          <React.Fragment key={`${part}-${idx}`}>
            {idx > 0 && <span className="text-ink-800/70"> · </span>}
            <span className={colorClass}>{part}</span>
          </React.Fragment>
        );
      })}
    </span>
  );
};

const INLINE_TOKEN_RE = /((?:tăng|Tăng|giảm|Giảm|trừ|Trừ|mất|Mất)\s+\d+(?:[.,]\d+)?%?(?:×)?|[+-]\d+(?:[.,]\d+)?%?(?:×)?)/g;

/**
 * Highlights signed numeric modifiers and tăng/giảm/trừ/mất values inside Vietnamese descriptions.
 * Positive values render in green, negative values render in red.
 */
export const SignedText: React.FC<{ text: string; className?: string }> = ({
  text,
  className = '',
}) => {
  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;

  for (const match of text.matchAll(INLINE_TOKEN_RE)) {
    const token = match[0];
    const start = match.index ?? 0;
    const prevChar = start > 0 ? text[start - 1] : '';

    // Avoid coloring hyphenated ranges/identifiers such as "10-20" or "lv-2".
    if ((token.startsWith('-') || token.startsWith('+')) && /[A-Za-z0-9]/.test(prevChar)) {
      continue;
    }

    if (start > lastIndex) {
      nodes.push(text.slice(lastIndex, start));
    }

    const lower = token.toLowerCase();
    const isNeg =
      token.startsWith('-') ||
      lower.startsWith('giảm') ||
      lower.startsWith('trừ') ||
      lower.startsWith('mất');

    nodes.push(
      <span
        key={`${start}-${token}`}
        className={`font-semibold font-mono-tab ${isNeg ? NEGATIVE_TEXT_CLASS : POSITIVE_TEXT_CLASS}`}
      >
        {token}
      </span>
    );
    lastIndex = start + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return <span className={className}>{nodes}</span>;
};

/**
 * Classifies an individual event delta chip as positive, negative, or neutral.
 */
export function classifyDeltaSentiment(
  text: string,
  fallbackSucceeded = true
): 'positive' | 'negative' {
  const trimmed = text.trim();
  const lower = trimmed.toLowerCase();

  if (trimmed.startsWith('+') || lower.includes('chính khí') || lower.includes('hồi phục') || lower.includes('mở khóa') || lower.includes('nhận ')) {
    // Still treat explicit karma/hp loss strings as negative if both appear oddly
    if (!trimmed.startsWith('-') && !lower.includes('tổn hao') && !lower.includes('hình phạt')) {
      return 'positive';
    }
  }
  if (
    trimmed.startsWith('-') ||
    lower.includes('mất ') ||
    lower.includes('trừ ') ||
    lower.includes('giảm ') ||
    lower.includes('tổn hao') ||
    lower.includes('bị thương') ||
    lower.includes('thọ nguyên -') ||
    lower.includes('nghiệp') ||
    lower.includes('nhiễm tạp') ||
    lower.includes('sát ý') ||
    lower.includes('hình phạt')
  ) {
    return 'negative';
  }
  return fallbackSucceeded ? 'positive' : 'negative';
}
