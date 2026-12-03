import { browser } from 'wxt/browser';
import { missingHostAccessItem } from '@/utils/storage';

/**
 * Checks host access to all sites, stores the flag shown as a banner by the popup and options, and opens the
 * onboarding page when access is missing right after install. Firefox can withhold or revoke it; Chrome grants it
 * at install, but the user can restrict the extension's site access later ("on click", "on specific sites").
 */
export async function checkHostAccess(openOnboardingIfMissing: boolean): Promise<void> {
  const granted = await browser.permissions.contains({ origins: ['<all_urls>'] });
  if ((await missingHostAccessItem.getValue()) !== !granted) await missingHostAccessItem.setValue(!granted);
  if (!granted && openOnboardingIfMissing)
    await browser.tabs.create({ url: browser.runtime.getURL('/onboarding.html') });
}
