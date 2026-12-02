<script lang="ts" setup>
/**
 * On/off switch: 44x24 track, `role="switch"` + `aria-checked`.
 * The state does not rely on the knob position alone (Atlassian-style): a check (on) or cross (off) mark inside the
 * track. The associated label also changes slightly with the state (`.switch-label--off`, see base.css).
 * Give it an accessible name with `label` (aria-label) or `aria-labelledby` (falls through).
 */
defineProps<{ label?: string }>();
const checked = defineModel<boolean>({ required: true });
</script>

<template>
  <button
    type="button"
    role="switch"
    class="switch"
    :aria-checked="checked ? 'true' : 'false'"
    :aria-label="label"
    @click="checked = !checked"
  >
    <span class="switch__track" aria-hidden="true">
      <svg class="switch__mark switch__mark--on" viewBox="0 0 24 24" width="12" height="12">
        <path
          d="M20 6 9 17l-5-5"
          fill="none"
          stroke="currentColor"
          stroke-width="4"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
      <svg class="switch__mark switch__mark--off" viewBox="0 0 24 24" width="10" height="10">
        <path d="M18 6 6 18M6 6l12 12" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" />
      </svg>
      <span class="switch__knob" />
    </span>
  </button>
</template>

<style scoped>
.switch {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  padding: 0;
  border: none;
  background: none;
  color: var(--color-ink);
  font: inherit;
  cursor: pointer;
  border-radius: var(--radius-sm);
}

.switch__track {
  position: relative;
  display: block;
  flex: none;
  width: 44px;
  height: 24px;
  border: var(--border);
  border-radius: var(--radius-pill);
  background: var(--color-muted);
}

.switch__mark {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
}

.switch__mark--on {
  left: 5px;
  color: var(--color-invert-ink);
  visibility: hidden;
}

.switch__mark--off {
  right: 6px;
  color: var(--color-ink-muted);
}

.switch[aria-checked='true'] .switch__mark--on {
  visibility: visible;
}

.switch[aria-checked='true'] .switch__mark--off {
  visibility: hidden;
}

.switch__knob {
  position: absolute;
  top: 2px;
  left: 2px;
  width: 16px;
  height: 16px;
  border: var(--border);
  border-radius: 3px;
  background: var(--color-surface);
  transition: transform var(--duration-fast) var(--easing);
}

.switch[aria-checked='true'] .switch__track {
  background: var(--color-invert-bg);
}

.switch[aria-checked='true'] .switch__knob {
  transform: translateX(20px);
  border-color: var(--color-invert-bg);
}

@media (pointer: coarse) {
  .switch {
    min-width: 44px;
    min-height: 44px;
  }
}
</style>
