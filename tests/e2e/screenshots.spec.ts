import path from 'node:path';
import type { Page } from '@playwright/test';
import { test } from './fixtures';
import { fakeSite, makeGroup, makeUsage, seed } from './helpers';

// Visual review helper, not a regression test: `SCREENSHOTS_DIR=/some/dir npx playwright test screenshots`.
const dir = process.env.SCREENSHOTS_DIR;
test.skip(!dir, 'set SCREENSHOTS_DIR to take screenshots');

async function shoot(page: Page, name: string, width = 1000, height = 700) {
  for (const scheme of ['light', 'dark'] as const) {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ colorScheme: scheme });
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(dir!, `${name}-${scheme}.png`) });
  }
}

test('all screens', async ({ background, context, page, extensionId }) => {
  test.setTimeout(120_000);
  await fakeSite(context, 'https://www.reddit.com/**');
  await fakeSite(context, 'https://www.youtube.com/**');
  const base = `chrome-extension://${extensionId}`;

  await page.goto(`${base}/options.html`);
  await shoot(page, 'options-empty');
  await page.goto(`${base}/popup.html`);
  await shoot(page, 'popup-empty', 360, 400);

  const social = makeGroup({ name: 'Social', sites: 'reddit.com\nx.com', budgetMinutes: 15 });
  const video = makeGroup({ name: 'Video', sites: 'youtube.com/shorts', budgetMinutes: 60, periodSeconds: 43200 });
  const news = makeGroup({ name: '', sites: '', budgetMinutes: 0 });
  const off = makeGroup({ name: 'Shopping', sites: 'amazon.com', enabled: false });
  await seed(background, {
    groups: [social, video, news, off],
    usage: { [social.id]: makeUsage(social, 15 * 60), [video.id]: makeUsage(video, 3570) },
  });

  await page.goto(`${base}/popup.html`);
  await shoot(page, 'popup', 360, 600);
  await page.goto(`${base}/options.html`);
  await shoot(page, 'options-list', 1000, 1100);
  await shoot(page, 'options-list-mobile', 375, 1300);
  await page.getByTestId('options-bypass-value').focus();
  await page
    .locator('section[aria-labelledby="options-general-title"]')
    .screenshot({ path: path.join(dir!, 'options-general.png') });
  await page.setViewportSize({ width: 360, height: 1400 });
  await page
    .locator('section[aria-labelledby="options-general-title"]')
    .screenshot({ path: path.join(dir!, 'options-general-mobile.png') });
  await page.getByTestId(`options-group-edit-${social.id}`).click();
  await page
    .getByTestId('group-sites')
    .fill('# Social networks\nreddit.com\nx.com\nbad line here\n# Exceptions\n+reddit.com/r/programming');
  await shoot(page, 'options-form', 1000, 1300);
  await page.getByTestId('group-cancel').hover();
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(dir!, 'options-cancel-hover.png') });
  await shoot(page, 'options-form-mobile', 375, 1500);
  await page.getByTestId('group-day-0').click();
  await page.getByTestId('group-day-6').click();
  await shoot(page, 'options-form-days', 1000, 1300);
  await shoot(page, 'options-form-days-mobile', 320, 1500);
  await page.goto(`${base}/options.html`);
  await page.getByTestId(`options-group-edit-${news.id}`).click();
  await shoot(page, 'options-form-warnings', 1000, 1500);
  await shoot(page, 'options-form-warnings-mobile', 320, 1700);
  await page.goto(`${base}/onboarding.html`);
  await shoot(page, 'onboarding', 1000, 600);
  await shoot(page, 'onboarding-mobile', 375, 740);

  const site = await context.newPage();
  await site.goto('https://www.reddit.com/');
  await site.getByTestId('yhbs-overlay').waitFor();
  await shoot(site, 'overlay', 1200, 800);
  await site.waitForTimeout(5200);
  await shoot(site, 'overlay-ready', 1200, 800);
  await site.getByTestId('yhbs-open-settings').hover();
  await site.waitForTimeout(300);
  await shoot(site, 'overlay-link-hover', 1200, 800);
  await site.mouse.move(0, 0);
  await shoot(site, 'overlay-mobile', 375, 740);

  const shorts = await context.newPage();
  await shorts.goto('https://www.youtube.com/shorts/abc');
  await shorts.getByTestId('yhbs-timer').waitFor();
  await shoot(shorts, 'timer-warning', 600, 300);
  // Frames of the open / close morph.
  await shorts.emulateMedia({ colorScheme: 'light' });
  await shorts.getByTestId('yhbs-timer').click();
  for (const ms of [60, 140, 220]) {
    await shorts.waitForTimeout(ms === 60 ? 60 : 80);
    await shorts.screenshot({
      path: path.join(dir!, `timer-morph-${ms}.png`),
      clip: { x: 0, y: 0, width: 160, height: 60 },
    });
  }
  await shoot(shorts, 'timer-collapsed-warning', 600, 300);
});
