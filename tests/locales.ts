import fs from 'node:fs';
import path from 'node:path';

/**
 * Reads a flat `locales/<lang>.yml` file (one `key: value` per line, `#` comments) for unit tests.
 * Values are single-quoted (Prettier style), double-quoted or plain scalars.
 */
export function readLocale(lang: string): Record<string, string> {
  const text = fs.readFileSync(path.resolve(`locales/${lang}.yml`), 'utf8');
  const messages: Record<string, string> = {};
  for (const line of text.split('\n')) {
    const match = /^([A-Za-z0-9_]+):\s*(.*)$/.exec(line);
    if (!match) continue;
    const [, key, raw] = match as unknown as [string, string, string];
    const value = raw.trim();
    if (value.startsWith("'")) messages[key] = value.slice(1, -1).replaceAll("''", "'");
    else if (value.startsWith('"')) messages[key] = JSON.parse(value) as string;
    else messages[key] = value;
  }
  return messages;
}
