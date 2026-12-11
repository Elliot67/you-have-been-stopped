import type { BrowserContext, Worker } from '@playwright/test';
import { expect, test } from './fixtures';
import { fakeSite, makeGroup, makeUsage, message, readStorage, seed } from './helpers';
import type { Group } from '../../utils/types';

declare const chrome: any;

test('settings: create, edit with warnings, delete a group', async ({ background, page, extensionId }) => {
  await page.goto(`chrome-extension://${extensionId}/options.html`);
  await page.getByTestId('options-new-group').click();

  // Pristine form: no warning shown, although the new group has no name and no site.
  await expect(page.getByTestId('group-warnings')).toHaveCount(0);
  // A field changed then left shows its warnings; still focused, not yet.
  await page.getByTestId('group-name').fill('x');
  await page.getByTestId('group-name').fill('');
  await expect(page.getByTestId('group-warning-name')).toHaveCount(0);
  await page.getByTestId('group-sites').focus();
  await expect(page.getByTestId('group-warning-name')).toContainText(await message(background, 'validation_noName'));
  await expect(page.getByTestId('group-warning-sites')).toHaveCount(0);
  // A submit reveals every warning (under each field) and does not save yet.
  await page.getByTestId('group-save').click();
  await expect(page.getByTestId('group-warning-name')).toContainText(await message(background, 'validation_noName'));
  await expect(page.getByTestId('group-warning-sites')).toContainText(await message(background, 'validation_noSites'));
  await expect(page.getByTestId('group-warnings')).toBeVisible();
  expect((await readStorage<Group[] | undefined>(background, 'groups'))?.length ?? 0).toBe(0);

  await page.getByTestId('group-name').fill('Social');
  await expect(page.getByTestId('group-warning-name')).toHaveCount(0);
  await page.getByTestId('group-sites').fill('reddit.com\nhas space.com');
  await page.getByTestId('group-budget-hours').fill('1');
  await expect(page.getByTestId('group-warning-sites')).toContainText(
    await message(background, 'validation_invalidLine'),
  );
  await page.getByTestId('group-budget-minutes').fill('30');
  await page.getByTestId('group-period').selectOption('7200');
  await page.getByTestId('group-day-0').click();
  await page.getByTestId('group-mode-grayscale').click();
  await page.getByTestId('group-save').click();

  await expect.poll(async () => (await readStorage<Group[]>(background, 'groups'))?.length).toBe(1);
  const [group] = await readStorage<Group[]>(background, 'groups');
  expect(group).toMatchObject({
    name: 'Social',
    sites: 'reddit.com\nhas space.com',
    budgetMinutes: 90,
    periodSeconds: 7200,
    activeDays: [false, true, true, true, true, true, true],
    blockMode: 'grayscale',
    enabled: true,
  });
  const card = page.getByTestId(`options-group-${group!.id}`);
  await expect(card).toBeVisible();
  // The list only shows an indicator, named after the warnings.
  await expect(page.getByTestId(`options-group-warnings-${group!.id}`)).toHaveAttribute(
    'aria-label',
    await message(background, 'validation_invalidLine'),
  );

  // Edit: existing data starts non-pristine, its warnings are visible at once. A zero budget is warned about too.
  await page.getByTestId(`options-group-edit-${group!.id}`).click();
  await expect(page.getByTestId('group-warning-sites')).toContainText(
    await message(background, 'validation_invalidLine'),
  );
  await page.getByTestId('group-budget-hours').fill('0');
  await page.getByTestId('group-budget-minutes').fill('0');
  await expect(page.getByTestId('group-warning-budget')).toContainText(
    await message(background, 'validation_zeroBudget'),
  );
  await expect(page.getByTestId('group-period')).toHaveValue('7200');
  await page.getByTestId('group-day-all').click();
  // Every warning is already visible: saving works at the first submit.
  await page.getByTestId('group-save').click();
  await expect.poll(async () => (await readStorage<Group[]>(background, 'groups'))[0]!.budgetMinutes).toBe(0);
  expect((await readStorage<Group[]>(background, 'groups'))[0]!.activeDays).toEqual([
    true,
    true,
    true,
    true,
    true,
    true,
    true,
  ]);

  // Enabled switch saves immediately.
  await page.getByTestId(`options-group-toggle-${group!.id}`).click();
  await expect.poll(async () => (await readStorage<Group[]>(background, 'groups'))[0]!.enabled).toBe(false);

  // Delete with inline confirmation.
  await page.getByTestId(`options-group-edit-${group!.id}`).click();
  await page.getByTestId('group-delete').getByRole('button').click();
  await page.getByTestId('group-delete').getByRole('button').last().click();
  await expect.poll(async () => (await readStorage<Group[]>(background, 'groups')).length).toBe(0);
  await expect(page.getByTestId('options-new-group')).toBeVisible();
});

test('settings: deep link from the popup pre-fills a new group', async ({ page, extensionId }) => {
  await page.goto(`chrome-extension://${extensionId}/options.html#new?site=${encodeURIComponent('reddit.com')}`);
  await expect(page.getByTestId('group-sites')).toHaveValue('reddit.com');
});

/**
 * Opens the popup as a tab whose "current tab" lookup returns `site` (a real popup has no tab of its own;
 * opened as a page it would find itself).
 */
async function openPopup(context: BrowserContext, background: Worker, extensionId: string, siteUrl: string) {
  const [siteTab] = await background.evaluate(
    (url) => chrome.tabs.query({ url }) as Promise<{ id: number }[]>,
    siteUrl,
  );
  const popup = await context.newPage();
  await popup.addInitScript((tab) => {
    const query = chrome.tabs.query.bind(chrome.tabs);
    chrome.tabs.query = (info: { active?: boolean; currentWindow?: boolean }) =>
      info.active && info.currentWindow ? chrome.tabs.get(tab.id).then((t: unknown) => [t]) : query(info);
  }, siteTab!);
  await popup.goto(`chrome-extension://${extensionId}/popup.html`);
  return popup;
}

test('popup: current page status and groups', async ({ background, context, page, extensionId }) => {
  await fakeSite(context, 'https://www.reddit.com/**');
  const social = makeGroup({ name: 'Social', budgetMinutes: 15 });
  const news = makeGroup({ name: 'News', sites: 'example.com', enabled: false });
  await seed(background, { groups: [social, news], usage: { [social.id]: makeUsage(social, 60) } });
  await page.goto('https://www.reddit.com/r/all');

  const popup = await openPopup(context, background, extensionId, 'https://www.reddit.com/*');
  await expect(popup.getByTestId('popup-current')).toContainText('reddit.com');
  await expect(popup.getByTestId('popup-current')).toContainText('14:00');
  // The groups of the page are only listed below, not repeated in the card.
  await expect(popup.getByTestId('popup-current')).not.toContainText('Social');
  await expect(popup.getByTestId(`popup-group-${social.id}`)).toContainText('14:00');
  await expect(popup.getByTestId(`popup-group-${news.id}`)).toContainText('News');
  await expect(popup.getByTestId('popup-open-settings')).toBeVisible();
});

test('popup: "Add to group" adds the current site', async ({ background, context, page, extensionId }) => {
  await fakeSite(context, 'https://news.example.org/**');
  const news = makeGroup({ name: 'News', sites: 'example.com' });
  await seed(background, { groups: [news] });
  await page.goto('https://news.example.org/today');

  const popup = await openPopup(context, background, extensionId, 'https://news.example.org/*');
  await popup.getByTestId('popup-add-to-group').click();
  await popup.getByTestId(`popup-add-to-group-${news.id}`).click();
  await expect
    .poll(async () => (await readStorage<Group[]>(background, 'groups'))[0]!.sites)
    .toBe('example.com\nnews.example.org');
  // The page is now tracked.
  await expect(page.getByTestId('yhbs-timer')).toBeVisible({ timeout: 6000 });
});

test('settings: bypass durations from 0 to 5', async ({ background, page, extensionId }) => {
  const durations = async () =>
    ((await readStorage<{ bypassDurationsSeconds: number[] } | undefined>(background, 'settings'))
      ?.bypassDurationsSeconds ?? [30, 60, 300]) as number[];
  await page.goto(`chrome-extension://${extensionId}/options.html`);

  await page.getByTestId('options-bypass-value').fill('2');
  await page.getByTestId('options-bypass-add').click();
  await expect.poll(durations).toEqual([30, 60, 120, 300]);

  await page.getByTestId('options-bypass-value').fill('45');
  await page.getByTestId('options-bypass-unit-seconds').click();
  await page.getByTestId('options-bypass-add').click();
  await expect.poll(durations).toEqual([30, 45, 60, 120, 300]);
  // Full: the add row disappears.
  await expect(page.getByTestId('options-bypass-add')).toHaveCount(0);

  for (const seconds of [30, 45, 60, 120, 300]) await page.getByTestId(`options-bypass-remove-${seconds}`).click();
  await expect.poll(durations).toEqual([]);
});

test('settings: comment lines of the sites editor are highlighted where OpaqueRange exists', async ({
  page,
  extensionId,
}) => {
  await page.goto(`chrome-extension://${extensionId}/options.html`);
  await page.getByTestId('options-new-group').click();
  const supported = await page.evaluate(() => 'createValueRange' in HTMLTextAreaElement.prototype);
  test.skip(!supported, 'OpaqueRange not available in this Chromium');

  const highlightSize = () => page.evaluate(() => CSS.highlights.get('yhbs-site-comment')?.size ?? -1);
  await expect.poll(highlightSize).toBe(0);
  await page.getByTestId('group-sites').fill('# social\nreddit.com\n  # video\nyoutube.com');
  await expect.poll(highlightSize).toBe(2);
  await page.getByTestId('group-sites').fill('reddit.com');
  await expect.poll(highlightSize).toBe(0);
});

test('missing access: settings show the popup banner, which leads to the onboarding page', async ({
  background,
  context,
  page,
  extensionId,
}) => {
  // Access really removed (the user's own gesture in chrome://extensions > Details > Site access): the flag comes
  // from the background's own check. Writing it from the test raced with that check, which put it back to false.
  const extensions = await context.newPage();
  await extensions.goto(`chrome://extensions/?id=${extensionId}`);
  await extensions.locator('select#hostAccess').selectOption('ON_CLICK');

  await page.bringToFront();
  await page.goto(`chrome-extension://${extensionId}/options.html`);
  const banner = page.getByTestId('access-banner');
  await expect(banner).toContainText(await message(background, 'common_missingAccess'));
  await banner.getByTestId('access-banner-open').click();
  await expect(page).toHaveURL(`chrome-extension://${extensionId}/onboarding.html`);
  await expect(page.getByTestId('onboarding-success')).toHaveCount(0);

  // Access back: success state, whose button replaces this tab with the settings.
  await extensions.locator('select#hostAccess').selectOption('ON_ALL_SITES');
  await expect(page.getByTestId('onboarding-success')).toBeVisible();
  const tabs = context.pages().length;
  await page.getByTestId('onboarding-open-settings').click();
  await expect(page).toHaveURL(`chrome-extension://${extensionId}/options.html`);
  expect(context.pages()).toHaveLength(tabs);
  await expect(page.getByTestId('access-banner')).toHaveCount(0);
});

test('Chrome site access restricted by the user: banner shown, gone once access is back', async ({
  context,
  page,
  extensionId,
}) => {
  const settings = await context.newPage();
  await settings.goto(`chrome-extension://${extensionId}/options.html`);
  await expect(settings.getByTestId('access-banner')).toHaveCount(0);

  // The user's own gesture, as in chrome://extensions > Details > Site access.
  await page.goto(`chrome://extensions/?id=${extensionId}`);
  await page.locator('select#hostAccess').selectOption('ON_CLICK');
  await expect(settings.getByTestId('access-banner')).toBeVisible();

  await page.locator('select#hostAccess').selectOption('ON_ALL_SITES');
  await expect(settings.getByTestId('access-banner')).toHaveCount(0);
});
