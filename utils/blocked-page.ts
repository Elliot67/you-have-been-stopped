/** Query parameter of the blocked page that holds the address of the blocked page. */
const TARGET_PARAM = 'url';

/** Address of the blocked page for `target`, from the extension page base URL (`runtime.getURL('/blocked.html')`). */
export function blockedPageUrl(base: string, target: string): string {
  const url = new URL(base);
  url.searchParams.set(TARGET_PARAM, target);
  return url.href;
}

/** The blocked address from the blocked page query string, or `null` when missing or not a web page. */
export function parseBlockedTarget(search: string): string | null {
  const raw = new URLSearchParams(search).get(TARGET_PARAM);
  if (!raw) return null;
  try {
    const url = new URL(raw);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : null;
  } catch {
    return null;
  }
}
