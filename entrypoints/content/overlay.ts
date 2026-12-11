import { createApp, type App } from 'vue';
import type { ContentScriptContext } from 'wxt/utils/content-script-context';
import { createShadowRootUi, type ShadowRootContentScriptUi } from 'wxt/utils/content-script-ui/shadow-root';
import tokensCss from '../../assets/styles/tokens.css?inline';
import { keepAttached, overrideInlineStyle, whenDocumentElement } from './dom';
import Overlay from './Overlay.vue';
import overlayCss from './overlay.css?inline';

export interface OverlayActions {
  /** Asks the background for extra time, resolves to `true` when the page is unblocked. */
  grant: (seconds: number) => Promise<boolean>;
  closeTab: () => void;
  openSettings: () => void;
}

const BLOCKED_KEY_EVENTS = ['keydown', 'keyup', 'keypress'] as const;
const BLOCKED_SCROLL_EVENTS = ['wheel', 'touchmove'] as const;

/**
 * Blocking screen: a full-page shadow root UI plus page side effects (input, scroll, focus,
 * media and fullscreen locks), all undone when it is removed.
 */
export function createOverlay(ctx: ContentScriptContext, actions: OverlayActions): { set: (shown: boolean) => void } {
  let ui: ShadowRootContentScriptUi<App> | undefined;
  let uiPromise: Promise<ShadowRootContentScriptUi<App>> | undefined;
  let wanted = false;
  let cleanup: (() => void) | null = null;

  function ensureUi() {
    uiPromise ??= createShadowRootUi(ctx, {
      name: 'yhbs-overlay',
      position: 'inline',
      anchor: () => document.documentElement,
      append: 'last',
      mode: 'open',
      isolateEvents: true,
      css: `${tokensCss}\n${overlayCss}`,
      onMount(container) {
        const app = createApp(Overlay, { ...actions });
        app.mount(container);
        return app;
      },
      onRemove(app) {
        app?.unmount();
      },
    }).then((created) => (ui = created));
    return uiPromise;
  }

  function sync() {
    if (!ui || ctx.isInvalid) return;
    if (wanted && !cleanup) whenDocumentElement(() => wanted && !cleanup && mount(ui!));
    else if (!wanted && cleanup) unmount();
  }

  function mount(created: ShadowRootContentScriptUi<App>) {
    created.mount();
    cleanup = lockPage(created.shadowHost, () => focusDialog(created.shadow));
    focusDialog(created.shadow);
  }

  function unmount() {
    cleanup?.();
    cleanup = null;
    ui?.remove();
  }

  ctx.onInvalidated(() => {
    wanted = false;
    if (cleanup) unmount();
  });

  return {
    set(shown) {
      wanted = shown;
      if (ui) sync();
      else if (shown) void ensureUi().then(sync);
    },
  };
}

function focusDialog(shadow: ShadowRoot) {
  const dialog = shadow.querySelector<HTMLElement>('[role="dialog"]');
  if (dialog && !dialog.contains(shadow.activeElement)) dialog.focus({ preventScroll: true });
}

/** Applies every page lock while the overlay is shown; returns the function that releases them. */
function lockPage(host: HTMLElement, refocus: () => void): () => void {
  const releases: (() => void)[] = [];
  const listen = (
    target: Window | Document,
    type: string,
    handler: (event: Event) => void,
    options: AddEventListenerOptions = { capture: true },
  ) => {
    target.addEventListener(type, handler, options);
    releases.push(() => target.removeEventListener(type, handler, options));
  };
  const isFromOverlay = (event: Event) => event.target === host;

  // Keyboard: site shortcuts never see a key; a stray key brings the focus back into the dialog.
  for (const type of BLOCKED_KEY_EVENTS) {
    listen(window, type, (event) => {
      if (isFromOverlay(event)) return;
      event.stopImmediatePropagation();
      event.preventDefault();
      if (type === 'keydown') refocus();
    });
  }
  // Focus trap: the page cannot take the focus (autofocus, scripts).
  listen(document, 'focusin', (event) => {
    if (!isFromOverlay(event)) refocus();
  });
  // Scroll: the overlay itself may scroll (small screens), the page never does.
  for (const type of BLOCKED_SCROLL_EVENTS) {
    listen(
      window,
      type,
      (event) => {
        if (!isFromOverlay(event) && event.cancelable) event.preventDefault();
      },
      { capture: true, passive: false },
    );
  }

  // Scroll lock on <html> now and on <body> as soon as it exists (document_start).
  // With `html, body { height: 100% }` (frequent on long feeds), `overflow: hidden` on both clips the document to the
  // screen and the browser sends the page back to the top: the scroll position is saved now and put back on release.
  const scrollX = window.scrollX;
  const scrollY = window.scrollY;
  const overflowLocks = [overrideInlineStyle(document.documentElement, 'overflow', 'hidden')];
  let bodyLocked = false;
  const lockBody = () => {
    if (bodyLocked || !document.body) return;
    bodyLocked = true;
    overflowLocks.push(overrideInlineStyle(document.body, 'overflow', 'hidden'));
  };
  lockBody();
  releases.push(() => {
    overflowLocks.forEach((lock) => lock.restore());
    // `instant`: no smooth scrolling from the top, even when the site sets `scroll-behavior: smooth`.
    if (window.scrollX !== scrollX || window.scrollY !== scrollY) {
      window.scrollTo({ left: scrollX, top: scrollY, behavior: 'instant' });
    }
  });
  releases.push(keepAttached(host, lockBody));

  // Media: pause everything now, and anything that starts later. Nothing resumes afterwards.
  // `play` does not cross shadow boundaries (custom players), so open shadow roots are also swept regularly.
  pauseAllMedia(document);
  listen(document, 'play', (event) => {
    if (event.target instanceof HTMLMediaElement) event.target.pause();
  });
  const sweep = window.setInterval(() => pauseAllMedia(document), MEDIA_SWEEP_MS);
  releases.push(() => window.clearInterval(sweep));

  // Fullscreen: leave it now and whenever the page tries again.
  const exitFullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  };
  exitFullscreen();
  listen(document, 'fullscreenchange', exitFullscreen);

  return () => releases.splice(0).forEach((release) => release());
}

const MEDIA_SWEEP_MS = 1000;

/** Pauses every playing media element of the document, including inside open shadow roots. */
function pauseAllMedia(root: Document | ShadowRoot): void {
  root.querySelectorAll<HTMLMediaElement>('video, audio').forEach((media) => {
    if (!media.paused) media.pause();
  });
  root.querySelectorAll('*').forEach((element) => {
    if (element.shadowRoot) pauseAllMedia(element.shadowRoot);
  });
}
