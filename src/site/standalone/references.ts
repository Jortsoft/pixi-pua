import { isRegexStart, skipRegex, skipString } from './scanner';

const LOCAL_DECLARATION = /\b(?:const|let|var|function|class|interface|type|enum)\s+([A-Za-z_$][\w$]*)/g;
const FREE_IDENTIFIER = /(^|[^.\w$]|\.\.\.)([A-Za-z_$][\w$]*)/g;

export function references(text: string): Set<string> {
  const code = maskLiterals(text);
  const refs = mentions(code);
  for (const match of code.matchAll(LOCAL_DECLARATION)) refs.delete(match[1]);
  return refs;
}

export function mentions(code: string): Set<string> {
  const names = new Set<string>();
  for (const match of code.matchAll(FREE_IDENTIFIER)) {
    const start = (match.index ?? 0) + match[1].length;
    if (!isKey(code, start, start + match[2].length)) names.add(match[2]);
  }
  return names;
}

function isKey(code: string, start: number, end: number): boolean {
  let after = end;
  while (/\s/.test(code[after] ?? '')) after++;
  const optional = code[after] === '?';
  if (optional) {
    after++;
    while (/\s/.test(code[after] ?? '')) after++;
  }
  if (code[after] !== ':') return false;
  if (optional) return true;

  let before = start - 1;
  while (before >= 0 && /\s/.test(code[before])) before--;
  return before >= 0 && '{,;('.includes(code[before]);
}

export function maskLiterals(text: string): string {
  let out = '';
  let i = 0;

  while (i < text.length) {
    const ch = text[i];
    let end = -1;

    if (ch === '/' && text[i + 1] === '/') {
      const newline = text.indexOf('\n', i);
      end = newline < 0 ? text.length : newline;
    } else if (ch === '/' && text[i + 1] === '*') {
      const close = text.indexOf('*/', i + 2);
      end = close < 0 ? text.length : close + 2;
    } else if (ch === "'" || ch === '"') {
      end = skipString(text, i, ch);
    } else if (ch === '`') {
      end = skipTemplate(text, i);
    } else if (ch === '/' && isRegexStart(text, i)) {
      end = skipRegex(text, i);
    }

    if (end < 0) {
      out += ch;
      i++;
    } else {
      out += ' '.repeat(end - i);
      i = end;
    }
  }

  return out;
}

function skipTemplate(text: string, i: number): number {
  let j = i + 1;
  while (j < text.length) {
    if (text[j] === '\\') j += 2;
    else if (text[j] === '`') return j + 1;
    else j++;
  }
  return j;
}
