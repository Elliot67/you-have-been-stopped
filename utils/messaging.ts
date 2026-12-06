import { defineExtensionMessaging } from '@webext-core/messaging';
import type { PageState } from './types';

export interface HeartbeatPayload {
  url: string;
  visible: boolean;
  hasFocus: boolean;
}

/**
 * Messages between content scripts / extension pages and the background.
 * The sender tab id always comes from `message.sender.tab`, never from the payload.
 */
export interface ProtocolMap {
  /** Content script or popup → background. Without a sender tab (popup), the state is computed without counting. */
  getState(data: { url: string }): PageState;
  heartbeat(data: HeartbeatPayload): PageState;
  grantBypass(data: { groupIds: string[]; seconds: number }): PageState;
  /** Blocked page → background: state of the blocked URL, computed without counting nor bookkeeping. */
  peekState(data: { url: string }): PageState;
  /** Content script → background: sends the sender tab to the blocked page (separate page block mode). */
  showBlockedPage(data: { url: string }): void;
  closeTab(): void;
  openOptions(): void;
  /** Background → content script (`sendMessage('stateChanged', state, tabId)`). */
  stateChanged(data: PageState): void;
}

export const { sendMessage, onMessage } = defineExtensionMessaging<ProtocolMap>();
