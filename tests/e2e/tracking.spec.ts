import { expect, test } from './fixtures';
import { fakeSite, makeGroup, readStorage, seed } from './helpers';
import type { GroupUsage } from '../../utils/types';

test.beforeEach(async ({ context }) => {
  await fakeSite(context, 'https://www.reddit.com/**');
  await fakeSite(context, 'https://www.example.org/**');
});

async function usedSeconds(background: Parameters<typeof readStorage>[0], groupId: string): Promise<number> {
  const usage = await readStorage<Record<string, GroupUsage> | undefined>(background, 'usage');
  return usage?.[groupId]?.usedSeconds ?? 0;
}

test('tracked page shows the timer, untracked page does not', async ({ background, page }) => {
  await seed(background, { groups: [makeGroup({ budgetMinutes: 15 })] });
  await page.goto('https://www.reddit.com/r/all');
  const timer = page.getByTestId('yhbs-timer');
  await expect(timer).toBeVisible();
  await expect(timer).toContainText(/1[45]:\d\d/);

  // Collapsed: a dot that blinks while time is counting.
  await timer.click();
  await expect(timer).toHaveAttribute('data-state', 'collapsed');
  await expect(page.locator('yhbs-timer .timer__dot')).toHaveClass(/timer__dot--blinking/);
  await timer.click();
  await expect(timer).toContainText(/1[45]:\d\d/);

  await page.goto('https://www.example.org/');
  await page.waitForTimeout(1000);
  await expect(page.locator('yhbs-timer')).toHaveCount(0);
});

test('usage grows on the active tab and stops on another tab', async ({ background, context, page }) => {
  const group = makeGroup();
  await seed(background, { groups: [group] });
  await page.goto('https://www.reddit.com/');
  await expect(page.getByTestId('yhbs-timer')).toBeVisible();
  await page.waitForTimeout(6500);
  const used = await usedSeconds(background, group.id);
  expect(used).toBeGreaterThanOrEqual(4);

  const other = await context.newPage();
  await other.goto('https://www.example.org/');
  await other.bringToFront();
  await other.waitForTimeout(6500);
  const after = await usedSeconds(background, group.id);
  // At most the interval in flight when switching.
  expect(after - used).toBeLessThanOrEqual(5.5);
  await other.waitForTimeout(6000);
  expect(await usedSeconds(background, group.id)).toBe(after);
});

test('two tabs of the same group never count double', async ({ background, context, page }) => {
  const group = makeGroup();
  await seed(background, { groups: [group] });
  const second = await context.newPage();
  await second.goto('https://www.reddit.com/r/two');
  await page.goto('https://www.reddit.com/r/one');
  await page.bringToFront();
  await page.waitForTimeout(11_000);
  expect(await usedSeconds(background, group.id)).toBeLessThanOrEqual(11.5);
});

test('SPA navigation into and out of a tracked path', async ({ background, page }) => {
  await seed(background, { groups: [makeGroup({ sites: 'reddit.com/r/tracked' })] });
  await page.goto('https://www.reddit.com/r/free');
  await page.waitForTimeout(1000);
  await expect(page.locator('yhbs-timer')).toHaveCount(0);

  await page.evaluate(() => history.pushState({}, '', '/r/tracked/post'));
  await expect(page.getByTestId('yhbs-timer')).toBeVisible({ timeout: 3000 });

  await page.evaluate(() => history.pushState({}, '', '/r/free/other'));
  await expect(page.locator('yhbs-timer')).toHaveCount(0, { timeout: 3000 });
});
