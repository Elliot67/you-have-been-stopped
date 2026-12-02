import { beforeEach, describe, expect, it } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import { browser } from 'wxt/browser';
import { storage } from 'wxt/utils/storage';

// Checks the unit test harness itself: fake browser, WXT storage and environment.
describe('WXT test environment', () => {
  beforeEach(() => {
    fakeBrowser.reset();
  });

  it('provides an in-memory storage', async () => {
    await storage.setItem('local:probe', { ok: true });
    expect(await storage.getItem('local:probe')).toEqual({ ok: true });
    expect(await browser.storage.local.get('probe')).toEqual({ probe: { ok: true } });
  });

  it('resets storage between tests', async () => {
    expect(await storage.getItem('local:probe')).toBeNull();
  });

  it('runs in the fixed test timezone', () => {
    expect(Intl.DateTimeFormat().resolvedOptions().timeZone).toBe('Europe/Paris');
  });
});
