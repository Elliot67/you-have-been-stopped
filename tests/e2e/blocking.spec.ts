import { expect, test } from './fixtures';
import { SITE_HTML, fakeSite, makeGroup, makeUsage, message, seed } from './helpers';

test.beforeEach(async ({ context }) => {
  await fakeSite(context, 'https://www.reddit.com/**');
});

test('expiry shows the overlay on all tabs of the group and blocks the page', async ({ background, context, page }) => {
  const group = makeGroup({ budgetMinutes: 1 });
  await seed(background, { groups: [group], usage: { [group.id]: makeUsage(group, 57) } });
  const second = await context.newPage();
  await second.goto('https://www.reddit.com/r/other');
  await page.goto('https://www.reddit.com/');
  await page.bringToFront();
  await page.evaluate(() => (window as unknown as { startVideo: () => Promise<void> }).startVideo());
  expect(await page.evaluate(() => (document.getElementById('video') as HTMLVideoElement).paused)).toBe(false);

  await expect(page.getByTestId('yhbs-overlay')).toBeVisible({ timeout: 10_000 });
  await expect(second.getByTestId('yhbs-overlay')).toBeVisible({ timeout: 5_000 });
  await expect(page.getByTestId('yhbs-overlay')).toContainText(await message(background, 'content_timesUp'));

  // Media paused, even when the site tries to play it again.
  expect(await page.evaluate(() => (document.getElementById('video') as HTMLVideoElement).paused)).toBe(true);
  await page.evaluate(() => (document.getElementById('video') as HTMLVideoElement).play().catch(() => {}));
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => (document.getElementById('video') as HTMLVideoElement).paused)).toBe(true);

  // Clicks, keys and scroll do not reach the page.
  await page.mouse.click(60, 80);
  await page
    .locator('#counter')
    .click({ force: true })
    .catch(() => {});
  await expect(page.locator('#counter')).toHaveText('Clicked 0');
  await page.keyboard.type('abc');
  expect(await page.locator('#text').inputValue()).toBe('');
  await page.mouse.wheel(0, 800);
  await page.waitForTimeout(200);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test('already expired site is blocked on load', async ({ background, page }) => {
  const group = makeGroup({ budgetMinutes: 1 });
  await seed(background, { groups: [group], usage: { [group.id]: makeUsage(group, 60) } });
  await page.goto('https://www.reddit.com/');
  await expect(page.getByTestId('yhbs-overlay')).toBeVisible();
  // Mounted as early as possible: present by the time the DOM is ready.
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.locator('yhbs-overlay')).toHaveCount(1, { timeout: 1000 });
});

test('bypass: wait, unblock all tabs, block again once consumed', async ({ background, context, page }) => {
  test.setTimeout(60_000);
  const group = makeGroup({ budgetMinutes: 1 });
  await seed(background, {
    groups: [group],
    settings: { bypassDurationsSeconds: [6, 60], showTimer: true, timerCorner: 'top-left', matchAllSubdomains: false },
    usage: { [group.id]: makeUsage(group, 60) },
  });
  const second = await context.newPage();
  await second.goto('https://www.reddit.com/r/other');
  await page.goto('https://www.reddit.com/');
  await page.bringToFront();

  const button = page.getByTestId('yhbs-bypass-6');
  await expect(button).toBeVisible();
  await expect(button).toBeDisabled();
  await page.waitForTimeout(3000);
  await expect(button).toBeDisabled();
  await expect(button).toBeEnabled({ timeout: 4000 });
  await expect(page.getByTestId('yhbs-wait')).toHaveAttribute('aria-valuenow', '100');
  await button.click();

  await expect(page.locator('yhbs-overlay')).toHaveCount(0, { timeout: 3000 });
  await expect(second.locator('yhbs-overlay')).toHaveCount(0, { timeout: 3000 });
  await expect(page.getByTestId('yhbs-timer')).toHaveAttribute('data-state', 'bypass');

  // 6 s of extra time, consumed on the active tab, then the block comes back everywhere.
  await expect(page.getByTestId('yhbs-overlay')).toBeVisible({ timeout: 15_000 });
  await expect(second.getByTestId('yhbs-overlay')).toBeVisible({ timeout: 5_000 });
  await expect(page.getByTestId('yhbs-bypass-6')).toBeDisabled();
});

test('grayscale mode: page usable, timer at 0:00', async ({ background, page }) => {
  const group = makeGroup({ budgetMinutes: 1, blockMode: 'grayscale' });
  await seed(background, { groups: [group], usage: { [group.id]: makeUsage(group, 60) } });
  await page.goto('https://www.reddit.com/');
  await expect.poll(() => page.evaluate(() => getComputedStyle(document.documentElement).filter)).toBe('grayscale(1)');
  await expect(page.locator('yhbs-overlay')).toHaveCount(0);
  await page.locator('#counter').click();
  await expect(page.locator('#counter')).toHaveText('Clicked 1');
  const timer = page.getByTestId('yhbs-timer');
  await expect(timer).toHaveText(/0:00/);
  await expect(timer).toHaveAttribute('data-state', 'expired');
});

test('period reset unblocks the page', async ({ background, page }) => {
  const group = makeGroup({ budgetMinutes: 1 });
  await seed(background, { groups: [group], usage: { [group.id]: makeUsage(group, 60) } });
  await page.goto('https://www.reddit.com/');
  await expect(page.getByTestId('yhbs-overlay')).toBeVisible();
  // The stored usage now belongs to a past period: the next heartbeat resets it.
  const yesterday = makeUsage(group, 60);
  yesterday.periodStart -= 86400 * 1000;
  await seed(background, { usage: { [group.id]: yesterday } });
  await expect(page.locator('yhbs-overlay')).toHaveCount(0, { timeout: 8000 });
  await expect(page.getByTestId('yhbs-timer')).toBeVisible();
});

test('no bypass durations: the blocking screen offers no extra time', async ({ background, page }) => {
  const group = makeGroup({ budgetMinutes: 1 });
  await seed(background, {
    groups: [group],
    settings: { bypassDurationsSeconds: [], showTimer: true, timerCorner: 'top-left', matchAllSubdomains: false },
    usage: { [group.id]: makeUsage(group, 60) },
  });
  await page.goto('https://www.reddit.com/');
  await expect(page.getByTestId('yhbs-overlay')).toBeVisible();
  await expect(page.locator('yhbs-overlay .bypass')).toHaveCount(0);
});

test('Mike shows on the blocking screen, never as a broken image on a strict CSP site', async ({
  background,
  context,
  page,
}) => {
  const group = makeGroup({ budgetMinutes: 1, sites: 'reddit.com\nstrict.example' });
  await seed(background, { groups: [group], usage: { [group.id]: makeUsage(group, 60) } });

  await page.goto('https://www.reddit.com/');
  const mike = page.getByTestId('yhbs-overlay').locator('img.mike');
  await expect(mike).toBeVisible();
  await expect.poll(() => mike.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);

  await context.route('https://strict.example/**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'text/html; charset=utf-8',
      headers: { 'content-security-policy': "img-src 'self'" },
      body: '<!doctype html><title>Strict</title><p>Strict site</p>',
    }),
  );
  await page.goto('https://strict.example/');
  await expect(page.getByTestId('yhbs-overlay')).toBeVisible();
  const strictMike = page.getByTestId('yhbs-overlay').locator('img.mike');
  // Either the browser lets the extension image through, or it is removed: never a broken image.
  await expect
    .poll(async () =>
      (await strictMike.count()) === 0
        ? 'dropped'
        : await strictMike.evaluate((img: HTMLImageElement) =>
            img.complete ? (img.naturalWidth > 0 ? 'loaded' : 'broken') : 'loading',
          ),
    )
    .toMatch(/^(dropped|loaded)$/);
});

test('the blocking screen scrolls when it is taller than the screen, the page does not', async ({
  background,
  page,
}) => {
  const group = makeGroup({ budgetMinutes: 1 });
  await seed(background, { groups: [group], usage: { [group.id]: makeUsage(group, 60) } });
  await page.setViewportSize({ width: 375, height: 420 });
  await page.goto('https://www.reddit.com/');
  const overlay = page.getByTestId('yhbs-overlay');
  await expect(overlay).toBeVisible();
  expect(await overlay.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true);

  await page.mouse.move(180, 200);
  await page.mouse.wheel(0, 400);
  await expect.poll(() => overlay.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
  await expect(page.getByTestId('yhbs-close-tab')).toBeInViewport();
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

// Long feeds (Reddit, X): the page must come back where it was. Many sites give `html` and `body` a 100% height,
// where `overflow: hidden` on both clips the document to the screen and sends the page back to the top.
for (const layout of [
  { name: 'document scroll', css: '' },
  { name: 'full height html and body', css: 'html, body { height: 100%; }' },
]) {
  test(`after a bypass the page is back at the same scroll position (${layout.name})`, async ({
    background,
    context,
    page,
  }) => {
    test.setTimeout(40_000);
    await fakeSite(context, 'https://feed.example/**', SITE_HTML.replace('</style>', `${layout.css}</style>`));
    const group = makeGroup({ budgetMinutes: 1, sites: 'feed.example' });
    await seed(background, {
      groups: [group],
      settings: { bypassDurationsSeconds: [60], showTimer: true, timerCorner: 'top-left', matchAllSubdomains: false },
      usage: { [group.id]: makeUsage(group, 56) },
    });
    await page.goto('https://feed.example/');
    await page.bringToFront();
    await page.evaluate(() => window.scrollTo(0, 1500));
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(1500);

    await expect(page.getByTestId('yhbs-overlay')).toBeVisible({ timeout: 10_000 });
    const button = page.getByTestId('yhbs-bypass-60');
    await expect(button).toBeEnabled({ timeout: 7000 });
    await button.click();

    await expect(page.locator('yhbs-overlay')).toHaveCount(0, { timeout: 3000 });
    expect(await page.evaluate(() => window.scrollY)).toBe(1500);
  });
}

test('separate page: the tab goes to the blocked page, a bypass brings it back', async ({ background, page }) => {
  test.setTimeout(60_000);
  const group = makeGroup({ budgetMinutes: 1, blockMode: 'page' });
  await seed(background, {
    groups: [group],
    settings: { bypassDurationsSeconds: [6], showTimer: true, timerCorner: 'top-left', matchAllSubdomains: false },
    usage: { [group.id]: makeUsage(group, 60) },
  });
  await page.goto('https://www.reddit.com/r/all?sort=new');
  await page.bringToFront();

  await expect(page).toHaveURL(/\/blocked\.html\?url=/, { timeout: 5000 });
  await expect(page.getByTestId('blocked-page')).toContainText(await message(background, 'content_timesUp'));
  await expect(page.getByTestId('blocked-page')).toContainText('reddit.com');

  const button = page.getByTestId('blocked-bypass-6');
  await expect(button).toBeDisabled();
  await expect(button).toBeEnabled({ timeout: 7000 });
  await button.click();

  await expect(page).toHaveURL('https://www.reddit.com/r/all?sort=new', { timeout: 5000 });
  await expect(page.getByTestId('yhbs-timer')).toHaveAttribute('data-state', 'bypass');
  // Once the extra time is consumed, back to the blocked page.
  await expect(page).toHaveURL(/\/blocked\.html\?url=/, { timeout: 15_000 });
});
