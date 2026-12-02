import { ref, shallowRef } from 'vue';
import type { PageState } from '../../utils/types';

/** Last `PageState` received from the background (shared by both in-page UIs). */
export const pageState = shallowRef<PageState | null>(null);

/** `performance.now()` when `pageState` was received, base of the local interpolation. */
export const stateReceivedAt = ref(0);

/** Timer shrunk into a dot. Kept in memory only: lasts until the page is reloaded. */
export const timerCollapsed = ref(false);
