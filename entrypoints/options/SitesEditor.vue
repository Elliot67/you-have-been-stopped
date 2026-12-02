<script lang="ts" setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import WarningIndicator from '@/components/WarningIndicator.vue';
import { t, type MessageKey } from '@/utils/i18n';
import { commentSpans } from '@/utils/patterns';

/** Sites textarea (mono, no wrap) with a left gutter marking ignored lines, and a collapsible syntax help. */
const props = defineProps<{ id: string; invalidLines: number[]; warnings?: string[] }>();
const sites = defineModel<string>({ required: true });

const lineCount = computed(() => sites.value.split('\n').length);
const rows = computed(() => Math.min(16, Math.max(6, lineCount.value + 1)));
const invalid = computed(() => new Set(props.invalidLines));
const hasWarnings = computed(() => (props.warnings?.length ?? 0) > 0);
const describedBy = computed(() =>
  [hasWarnings.value && `${props.id}-warnings`, `${props.id}-help`, props.invalidLines.length && `${props.id}-invalid`]
    .filter(Boolean)
    .join(' '),
);

const scrollTop = ref(0);
function onScroll(event: Event) {
  scrollTop.value = (event.target as HTMLTextAreaElement).scrollTop;
}

// --- Comment lines in grey, as a progressive enhancement ---
// OpaqueRange (`createValueRange`, Chromium only for now) lets the CSS Custom Highlight API reach text inside a
// textarea. Elsewhere (Firefox) the textarea simply stays uncolored.

const COMMENT_HIGHLIGHT = 'yhbs-site-comment';
type ValueRangeTextarea = HTMLTextAreaElement & { createValueRange(start: number, end: number): AbstractRange };

const textarea = ref<HTMLTextAreaElement>();
const canHighlight =
  typeof CSS !== 'undefined' &&
  'highlights' in CSS &&
  typeof Highlight !== 'undefined' &&
  'createValueRange' in HTMLTextAreaElement.prototype;
const commentHighlight = canHighlight ? new Highlight() : undefined;

function updateCommentHighlight() {
  const element = textarea.value as ValueRangeTextarea | undefined;
  if (!commentHighlight || !element) return;
  commentHighlight.clear();
  for (const [start, end] of commentSpans(element.value)) commentHighlight.add(element.createValueRange(start, end));
}

if (commentHighlight) {
  CSS.highlights.set(COMMENT_HIGHLIGHT, commentHighlight);
  watch([sites, textarea], updateCommentHighlight, { flush: 'post', immediate: true });
  onBeforeUnmount(() => CSS.highlights.delete(COMMENT_HIGHLIGHT));
}

const syntax: { example: string; key: MessageKey }[] = [
  { example: 'reddit.com', key: 'options_syntaxDomain' },
  { example: 'youtube.com/shorts', key: 'options_syntaxPath' },
  { example: '*.reddit.com', key: 'options_syntaxStar' },
  { example: 'example.com/**/comments', key: 'options_syntaxDoubleStar' },
  { example: '+reddit.com/r/programming', key: 'options_syntaxException' },
  { example: '# work stuff', key: 'options_syntaxComment' },
];
</script>

<template>
  <div class="field">
    <div class="field__label-row">
      <label class="field__label" :class="{ 'field__label--warning': hasWarnings }" :for="id">{{
        t('options_sites')
      }}</label>
      <WarningIndicator v-if="hasWarnings" />
    </div>
    <div class="sites">
      <div class="sites__gutter" aria-hidden="true">
        <div class="sites__gutter-lines" :style="{ transform: `translateY(${-scrollTop}px)` }">
          <div v-for="line in lineCount" :key="line" class="sites__gutter-line">
            <span v-if="invalid.has(line)" class="sites__marker" :data-testid="`group-sites-invalid-${line}`">!</span>
          </div>
        </div>
      </div>
      <textarea
        :id="id"
        ref="textarea"
        v-model="sites"
        class="sites__textarea"
        :rows="rows"
        wrap="off"
        spellcheck="false"
        autocapitalize="off"
        autocomplete="off"
        :placeholder="t('options_sitesPlaceholder')"
        :aria-describedby="describedBy"
        data-testid="group-sites"
        @scroll="onScroll"
      />
    </div>
    <div v-if="hasWarnings" :id="`${id}-warnings`" class="field__warnings" data-testid="group-warning-sites">
      <p v-for="message in warnings" :key="message" class="field__warning">{{ message }}</p>
    </div>
    <p :id="`${id}-help`" class="field__help">{{ t('options_sitesHelp') }}</p>
    <p v-if="invalidLines.length" :id="`${id}-invalid`" class="visually-hidden">
      {{ t('options_invalidLinesList', invalidLines.join(', ')) }}
    </p>

    <details class="syntax">
      <summary class="text-small">{{ t('options_syntaxHelp') }}</summary>
      <table class="syntax__table text-small">
        <tbody>
          <tr v-for="row in syntax" :key="row.key">
            <td class="mono syntax__example">{{ row.example }}</td>
            <td>{{ t(row.key) }}</td>
          </tr>
        </tbody>
      </table>
      <p class="text-small text-muted">{{ t('options_syntaxSubdomains') }}</p>
    </details>
  </div>
</template>

<style scoped>
.sites {
  display: flex;
  align-items: stretch;
  border: var(--border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  overflow: hidden;
}

.sites:focus-within {
  box-shadow: var(--shadow-sm);
  outline: var(--focus-ring);
  outline-offset: 2px;
}

.sites__gutter {
  flex: none;
  width: 28px;
  overflow: hidden;
  border-right: var(--border);
  background: var(--color-muted);
}

.sites__gutter-lines {
  padding-top: var(--space-2);
}

.sites__gutter-line {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 22px;
}

.sites__marker {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  border: var(--border);
  border-radius: var(--radius-round);
  background: var(--color-warning);
  color: var(--color-on-warning);
  font-size: 11px;
  line-height: 1;
  font-weight: 800;
}

.sites__textarea {
  flex: 1;
  min-width: 0;
  padding: var(--space-2) var(--space-3);
  border: none;
  background: var(--color-surface);
  color: var(--color-ink);
  font-family: var(--font-mono);
  font-size: 14px;
  line-height: 22px;
  white-space: pre;
  overflow: auto;
  resize: vertical;
}

.sites__textarea:focus {
  outline: none;
}

.sites__textarea::placeholder {
  color: var(--color-ink-muted);
}

.syntax summary {
  width: fit-content;
  font-weight: 600;
  cursor: pointer;
  text-decoration: underline;
  text-decoration-thickness: 2px;
  text-underline-offset: 3px;
}

.syntax summary:hover,
.syntax summary:focus-visible {
  text-decoration-style: wavy;
}

.syntax[open] {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.syntax__table {
  border-collapse: collapse;
}

.syntax__table td {
  padding: var(--space-1) var(--space-3) var(--space-1) 0;
  vertical-align: top;
}

.syntax__example {
  white-space: nowrap;
}
</style>
