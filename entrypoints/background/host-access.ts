import { browser } from 'wxt/browser';
import { missingHostAccessItem } from '@/utils/storage';

/**
 * Firefox only: checks host access to all sites, stores the flag shown as a banner by the popup and options,
 * and opens the onboarding page when access is missing right after install. On Chrome access is always granted.
 */
export async function checkHostAccess(openOnboardingIfMissing: boolean): Promise<void> {
  if (!import.meta.env.FIREFOX) return;
  const granted = await browser.permissions.contains({ origins: ['<all_urls>'] });
  if ((await missingHostAccessItem.getValue()) !== !granted) await missingHostAccessItem.setValue(!granted);
  if (!granted && openOnboardingIfMissing)
    await browser.tabs.create({ url: browser.runtime.getURL('/onboarding.html') });
}
