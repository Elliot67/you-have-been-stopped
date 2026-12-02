/** Compiled form of a group's site list. */
export interface CompiledGroup {
  /** Pages to track and block, `null` when the list has no valid block pattern. */
  block: RegExp | null;
  /** Exceptions (`+pattern`), `null` when there are none. */
  allow: RegExp | null;
  /** 1-based line numbers of the raw text that were ignored because they cannot be compiled. */
  invalidLines: number[];
}

const SPECIAL_CHARS = /[.|?+^$()[\]{}\\]/g;

/**
 * Converts one normalized site pattern to a regular expression source.
 * Port of LeechBlock's `patternToRegExp()` (common.js).
 */
function patternToRegExp(pattern: string, matchAllSubdomains: boolean): string {
  const subdomains = matchAllSubdomains ? '([^/]*\\.)?' : '(www\\.)?';
  // Deviation from LeechBlock: a pattern without path must match the whole host name, so `example.com` does not
  // match `example.community.org` (the host ends at a port, path, query, fragment or the end of the URL).
  const hostEnd = pattern.includes('/') ? '' : '(?=[:/?#]|$)';
  return (
    subdomains +
    pattern
      .replace(SPECIAL_CHARS, '\\$&') // fix special chars
      .replace(/[^\x00-\x7F]/gu, encodeURIComponent) // fix unicode chars (whole code points, so emoji do not throw)
      .replace(/^www\\\./, '') // remove existing www prefix
      .replace(/\*\\\+/g, '.+') // convert plus-wildcards
      .replace(/\*{2,}/g, '.{STAR}') // convert super-wildcards
      .replace(/\*/g, '[^\\/]{STAR}') // convert wildcards
      .replace(/{STAR}/g, '*') + // convert stars
    hostEnd
  );
}

/** Strips what the user may type but does not matter: `http(s)://`, a leading `www.`, a trailing `/`. */
function normalizePattern(pattern: string): string {
  return pattern
    .replace(/^https?:\/+/i, '')
    .replace(/^www\./i, '')
    .replace(/\/+$/, '');
}

/**
 * Compiles a raw site list (one pattern per line). Port of LeechBlock's `getRegExpSites()` (common.js),
 * reduced to block and allow (`+`) patterns. Lines LeechBlock would treat differently (`~` keywords,
 * `>` referrers, `FILE`), lines with inner spaces and lines left empty after normalization are ignored
 * and reported in `invalidLines`.
 */
export function compileSites(sites: string, matchAllSubdomains: boolean): CompiledGroup {
  const blocks: string[] = [];
  const allows: string[] = [];
  const invalidLines: number[] = [];

  sites.split(/\r\n|\r|\n/).forEach((rawLine, index) => {
    const line = rawLine.trim();
    if (line === '' || line.startsWith('#')) return;

    const allow = line.startsWith('+');
    const body = allow ? line.slice(1) : line;
    const pattern = normalizePattern(body);
    if (
      pattern === '' ||
      /\s/.test(pattern) ||
      pattern.startsWith('~') ||
      pattern.startsWith('>') ||
      pattern.startsWith('+') ||
      pattern === 'FILE'
    ) {
      invalidLines.push(index + 1);
      return;
    }

    let source: string;
    try {
      source = patternToRegExp(pattern, matchAllSubdomains);
      new RegExp(source, 'i');
    } catch {
      invalidLines.push(index + 1);
      return;
    }
    (allow ? allows : blocks).push(source);
  });

  const toRegExp = (sources: string[]): RegExp | null =>
    sources.length > 0 ? new RegExp(`^https?:\\/+([\\w:]+@)?(${sources.join('|')})`, 'i') : null;

  return { block: toRegExp(blocks), allow: toRegExp(allows), invalidLines };
}

/** Whether `url` belongs to the group: matched by a block pattern and by no exception. */
export function matchesGroup(url: string, compiled: CompiledGroup): boolean {
  if (!compiled.block || !/^https?:/i.test(url)) return false;
  return compiled.block.test(url) && !compiled.allow?.test(url);
}

/**
 * Value offsets `[start, end)` of each comment line, from its "#" to the end of the line (same rule as `compileSites`).
 * Used to grey comments in the sites editor. Expects "\n" line ends, like a textarea value.
 */
export function commentSpans(value: string): [number, number][] {
  const spans: [number, number][] = [];
  let lineStart = 0;
  for (const line of value.split('\n')) {
    const indent = line.length - line.trimStart().length;
    if (line.trimStart().startsWith('#')) spans.push([lineStart + indent, lineStart + line.trimEnd().length]);
    lineStart += line.length + 1;
  }
  return spans;
}
