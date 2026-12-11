import fs from 'node:fs';
import path from 'node:path';
import type { BrowserContext, Page, Worker } from '@playwright/test';
import { getPeriodStart } from '../../utils/periods';
import type { Group, GroupUsage, Settings } from '../../utils/types';

// Service worker global, only used inside `evaluate` callbacks.
declare const chrome: any;

export const SITE_HTML = fs.readFileSync(path.resolve('tests/e2e/pages/site.html'), 'utf8');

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

/**
 * Makes the content script of `page` lose the replies of the background, as Firefox does for a page frozen in the
 * back/forward cache or when the extension process is killed: messages still reach the background, but their reply
 * never comes back (no answer, no error). Chrome itself turns such cases into errors, hence this simulation.
 * Runs in the content script's isolated world (Chrome DevTools Protocol). Returns the controls of the simulation.
 */
export async function loseReplies(
  page: Page,
  extensionId: string,
): Promise<{ set: (lost: number | 'all' | 'none') => Promise<void>; sentAt: () => Promise<number[]> }> {
  const cdp = await page.context().newCDPSession(page);
  // Context ids change when the page comes back from the back/forward cache (same JS state): looked up on each call.
  const worlds = new Set<number>();
  cdp.on('Runtime.executionContextCreated', ({ context }) => {
    if (context.auxData?.type === 'isolated') worlds.add(context.id);
  });
  cdp.on('Runtime.executionContextDestroyed', ({ executionContextId }) => worlds.delete(executionContextId));
  cdp.on('Runtime.executionContextsCleared', () => worlds.clear());
  await cdp.send('Runtime.enable');
  const evaluate = async (contextId: number, expression: string) =>
    (await cdp.send('Runtime.evaluate', { contextId, expression, returnByValue: true })).result.value;
  /** In the content script world of the page set up below (`installed`), or of the current page. */
  const run = async (expression: string, installed = true) => {
    const check = `chrome.runtime?.id === ${JSON.stringify(extensionId)}${installed ? ' && !!globalThis.__lost' : ''}`;
    for (const id of [...worlds].reverse()) {
      if ((await evaluate(id, check).catch(() => false)) === true) return evaluate(id, expression);
    }
    throw new Error('Content script world not found');
  };
  await run(
    `(() => {
      if (globalThis.__lost) return;
      const original = chrome.runtime.sendMessage.bind(chrome.runtime);
      globalThis.__lost = { left: 0, sentAt: [] };
      chrome.runtime.sendMessage = (message, callback) => {
        const lost = globalThis.__lost;
        lost.sentAt.push(Date.now());
        if (lost.left <= 0) return original(message, callback);
        lost.left -= 1;
        original(message, () => void chrome.runtime.lastError);
      };
    })()`,
    false,
  );
  return {
    set: async (lost) => {
      const left = lost === 'all' ? 'Infinity' : lost === 'none' ? '0' : String(lost);
      await run(`globalThis.__lost.left = ${left}`);
    },
    sentAt: async () => (await run('globalThis.__lost.sentAt')) as number[],
  };
}
