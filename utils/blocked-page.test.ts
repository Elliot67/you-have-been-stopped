import { describe, expect, it } from 'vitest';
import { blockedPageUrl, parseBlockedTarget } from './blocked-page';

const BASE = 'chrome-extension://abc/blocked.html';

describe('blocked page address', () => {
  it('round-trips the blocked address, query and hash included', () => {
    const target = 'https://www.reddit.com/r/all?sort=new&x=a%20b#top';
    const url = new URL(blockedPageUrl(BASE, target));
    expect(url.href.split('?')[0]).toBe(BASE);
    expect(parseBlockedTarget(url.search)).toBe(target);
  });

  it('refuses a missing, invalid or non-web address', () => {
    expect(parseBlockedTarget('')).toBeNull();
    expect(parseBlockedTarget('?url=')).toBeNull();
    expect(parseBlockedTarget('?url=not%20a%20url')).toBeNull();
    expect(parseBlockedTarget(`?url=${encodeURIComponent('javascript:alert(1)')}`)).toBeNull();
    expect(parseBlockedTarget(`?url=${encodeURIComponent('chrome://settings')}`)).toBeNull();
  });
});
