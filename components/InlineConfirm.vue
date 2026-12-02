<script lang="ts" setup>
import { nextTick, ref } from 'vue';
import { t } from '@/utils/i18n';

/** Destructive action that turns into "Are you sure? [Cancel] [Confirm]" in place. No modal. */
/** `destructive`: the trigger is red too (the confirm button always is). */
defineProps<{ label: string; confirmLabel?: string; small?: boolean; destructive?: boolean }>();
const emit = defineEmits<{ confirm: [] }>();

const asking = ref(false);
const triggerButton = ref<HTMLButtonElement>();
const cancelButton = ref<HTMLButtonElement>();

// The clicked button disappears: keep keyboard focus inside the confirmation, and back on the trigger after.
async function ask() {
  asking.value = true;
  await nextTick();
  cancelButton.value?.focus();
}

async function cancel() {
  asking.value = false;
  await nextTick();
  triggerButton.value?.focus();
}

function confirm() {
  asking.value = false;
  emit('confirm');
}
</script>

<template>
  <span class="inline-confirm">
    <button
      v-if="!asking"
      ref="triggerButton"
      type="button"
      class="btn"
      :class="{ 'btn--small': small, 'btn--destructive': destructive }"
      @click="ask"
    >
      <slot name="icon" />{{ label }}
    </button>
    <template v-else>
      <span class="inline-confirm__question">{{ t('common_areYouSure') }}</span>
      <button ref="cancelButton" type="button" class="btn btn--ghost" :class="{ 'btn--small': small }" @click="cancel">
        {{ t('common_cancel') }}
      </button>
      <button type="button" class="btn btn--destructive" :class="{ 'btn--small': small }" @click="confirm">
        {{ confirmLabel ?? label }}
      </button>
    </template>
  </span>
</template>

<style scoped>
.inline-confirm {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.inline-confirm__question {
  font-weight: 600;
}
</style>
