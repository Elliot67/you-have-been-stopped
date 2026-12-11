import path from 'node:path';
import { test as base, chromium, type BrowserContext, type Worker } from '@playwright/test';

const extensionPath = path.resolve('.output/chrome-mv3');

export const test = base.extend<{
  /** Back/forward cache on (Playwright turns it off by default). */
  backForwardCache: boolean;
  context: BrowserContext;
  background: Worker;
  extensionId: string;
}>({
  backForwardCache: [false, { option: true }],
  context: async ({ backForwardCache }, use) => {
    const context = await chromium.launchPersistentContext('', {
      channel: 'chromium',
      // English UI where the flag is honoured (not on macOS): tests compare texts through `message()` anyway.
      locale: 'en-US',
      args: [`--disable-extensions-except=${extensionPath}`, `--load-extension=${extensionPath}`, '--lang=en-US'],
      ignoreDefaultArgs: backForwardCache ? ['--disable-back-forward-cache'] : undefined,
    });
    await use(context);
    await context.close();
  },
  background: async ({ context }, use) => {
    let [background] = context.serviceWorkers();
    if (!background) background = await context.waitForEvent('serviceworker');
    await use(background);
  },
  extensionId: async ({ background }, use) => {
    await use(background.url().split('/')[2]!);
  },
});

export const expect = test.expect;
