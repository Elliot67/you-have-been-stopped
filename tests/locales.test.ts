import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { readLocale } from './locales';

describe('locales', () => {
  const en = readLocale('en');
  const fr = readLocale('fr');

  it('are flat files with one message per line', () => {
    const lines = fs
      .readFileSync('locales/en.yml', 'utf8')
      .split('\n')
      .filter((line) => line.trim() && !line.startsWith('#'));
    expect(lines.length).toBe(Object.keys(en).length);
  });

  it('have the same keys in English and French', () => {
    expect(Object.keys(fr).sort()).toEqual(Object.keys(en).sort());
  });

  it('use the same substitutions in English and French', () => {
    const subs = (message: string) => [...message.matchAll(/\$\d/g)].map((m) => m[0]).sort();
    for (const key of Object.keys(en)) expect(subs(fr[key] ?? ''), key).toEqual(subs(en[key]!));
  });

  it('never contain an em-dash', () => {
    for (const message of [...Object.values(en), ...Object.values(fr)]) expect(message).not.toContain('\u2014');
  });
});
