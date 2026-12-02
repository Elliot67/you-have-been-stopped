import { createApp, type App } from 'vue';
import type { ContentScriptContext } from 'wxt/utils/content-script-context';
import { createShadowRootUi, type ShadowRootContentScriptUi } from 'wxt/utils/content-script-ui/shadow-root';
import tokensCss from '../../assets/styles/tokens.css?inline';
import type { TimerCorner } from '../../utils/types';
import { keepAttached, whenDocumentElement } from './dom';
import Timer from './Timer.vue';
import timerCss from './timer.css?inline';

/** Countdown timer pill, in a corner of the page. */
export function createTimer(ctx: ContentScriptContext): { set: (shown: boolean, corner: TimerCorner) => void } {
  let ui: ShadowRootContentScriptUi<App> | undefined;
  let uiPromise: Promise<ShadowRootContentScriptUi<App>> | undefined;
  let wanted = false;
  let corner: TimerCorner = 'top-left';
  let stopWatching: (() => void) | null = null;

  function ensureUi() {
    uiPromise ??= createShadowRootUi(ctx, {
      name: 'yhbs-timer',
      position: 'inline',
      anchor: () => document.documentElement,
      append: 'last',
      mode: 'open',
      isolateEvents: true,
      css: `${tokensCss}\n${timerCss}`,
      onMount(container) {
        const app = createApp(Timer);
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
    ui.shadowHost.dataset.corner = corner;
    if (wanted && !stopWatching) {
      whenDocumentElement(() => {
        if (!wanted || stopWatching || !ui) return;
        ui.mount();
        stopWatching = keepAttached(ui.shadowHost);
      });
    } else if (!wanted && stopWatching) {
      unmount();
    }
  }

  function unmount() {
    stopWatching?.();
    stopWatching = null;
    ui?.remove();
  }

  ctx.onInvalidated(() => {
    wanted = false;
    if (stopWatching) unmount();
  });

  return {
    set(shown, nextCorner) {
      wanted = shown;
      corner = nextCorner;
      if (ui) sync();
      else if (shown) void ensureUi().then(sync);
    },
  };
}
