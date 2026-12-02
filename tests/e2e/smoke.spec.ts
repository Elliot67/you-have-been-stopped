import { expect, test } from './fixtures';
import { fakeSite } from './helpers';

test('extension loads its background service worker', async ({ extensionId }) => {
  expect(extensionId).toMatch(/^[a-p]{32}$/);
});

test('extension pages render', async ({ page, extensionId }) => {
  for (const name of ['popup', 'options', 'onboarding']) {
    await page.goto(`chrome-extension://${extensionId}/${name}.html`);
    await expect(page.locator('#app')).not.toBeEmpty();
  }
});

test('untracked page shows nothing', async ({ context, page }) => {
  await fakeSite(context, 'https://www.example.org/**');
  await page.goto('https://www.example.org/');
  await page.waitForTimeout(1000);
  await expect(page.locator('yhbs-timer')).toHaveCount(0);
  await expect(page.locator('yhbs-overlay')).toHaveCount(0);
});
