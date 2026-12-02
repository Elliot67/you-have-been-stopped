import fs from 'node:fs';
import path from 'node:path';
import type { BrowserContext, Page, Worker } from '@playwright/test';
import { getPeriodStart } from '../../utils/periods';
import type { Group, GroupUsage, Settings } from '../../utils/types';

// Service worker global, only used inside `evaluate` callbacks.
declare const chrome: any;

const SITE_HTML = fs.readFileSync(path.resolve('tests/e2e/pages/site.html'), 'utf8');

/** Answers every request matching `pattern` (e.g. `https://www.reddit.com/**`) with the local fake site. */
export async function fakeSite(context: BrowserContext, pattern: string, html = SITE_HTML): Promise<void> {
  await context.route(pattern, (route) =>
    route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: html }),
  );
}

export function makeGroup(overrides: Partial<Group> = {}): Group {
  return {
    id: overrides.id ?? `group-${Math.random().toString(36).slice(2, 10)}`,
    name: 'Social',
    enabled: true,
    sites: 'reddit.com',
    budgetMinutes: 15,
    periodSeconds: 86400,
    activeDays: [true, true, true, true, true, true, true],
    blockMode: 'overlay',
    ...overrides,
  };
}

/** Usage of the current period with `usedSeconds` already consumed. */
export function makeUsage(group: Group, usedSeconds: number, extra: Partial<GroupUsage> = {}): GroupUsage {
  const now = Date.now();
  return { periodStart: getPeriodStart(now, group.periodSeconds), usedSeconds, lastCountedAt: now, ...extra };
}

export interface Seed {
  groups?: Group[];
  settings?: Partial<Settings>;
  usage?: Record<string, GroupUsage>;
}

/** Writes raw values in `storage.local` from the service worker. */
export async function seed(background: Worker, data: Seed): Promise<void> {
  await background.evaluate(
    async (values) => {
      const toSet: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(values)) if (value !== undefined) toSet[key] = value;
      await chrome.storage.local.set(toSet);
    },
    data as Record<string, unknown>,
  );
}

export async function readStorage<T = unknown>(background: Worker, key: string): Promise<T> {
  return background.evaluate(async (k) => (await chrome.storage.local.get(k))[k], key) as Promise<T>;
}

/** Brings a page to the front (active tab + focused window for the extension). */
export async function focus(page: Page): Promise<void> {
  await page.bringToFront();
}

/** A message in the language the extension actually uses (the test browser may not be in English). */
export async function message(background: Worker, key: string, substitutions: string[] = []): Promise<string> {
  return background.evaluate(([k, subs]) => chrome.i18n.getMessage(k, subs) as string, [key, substitutions] as const);
}
