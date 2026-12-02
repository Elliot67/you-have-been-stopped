import type { ContentScriptContext } from 'wxt/utils/content-script-context';

const POLL_MS = 1000;

/** Minimal typing of the Navigation API (not in every TypeScript DOM lib nor every browser). */
interface NavigationLike extends EventTarget {
  currentEntry: unknown;
}

/**
 * Calls `onChange` when the page URL changes without a reload (SPA navigation).
 * Navigation API when available (`currententrychange` fires once the URL is committed,
 * `pushState`/`replaceState` included), else `popstate` + `hashchange` + polling every second.
 */
export function watchUrl(ctx: ContentScriptContext, onChange: (url: string) => void): void {
  let lastUrl = location.href;
  const check = () => {
    if (ctx.isInvalid || location.href === lastUrl) return;
    lastUrl = location.href;
    onChange(lastUrl);
  };

  const navigation = (window as unknown as { navigation?: NavigationLike }).navigation;
  if (navigation && typeof navigation.addEventListener === 'function') {
    ctx.addEventListener(navigation, 'currententrychange', check);
    ctx.addEventListener(navigation, 'navigatesuccess', check);
  } else {
    ctx.setInterval(check, POLL_MS);
  }
  ctx.addEventListener(window, 'popstate', check);
  ctx.addEventListener(window, 'hashchange', check);
}
