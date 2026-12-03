<script lang="ts" setup>
import WarningIndicator from '@/components/WarningIndicator.vue';
import { t } from '@/utils/i18n';

/**
 * Firefox: access to all websites is missing. Same banner in the popup and the settings; the button never
 * requests the permission itself, the parent opens the onboarding page, the only place that asks for it.
 */
const emit = defineEmits<{ open: [] }>();
</script>

<template>
  <div class="banner" role="alert" data-testid="access-banner">
    <WarningIndicator />
    <p class="banner__text text-small">{{ t('common_missingAccess') }}</p>
    <button type="button" class="btn btn--small" data-testid="access-banner-open" @click="emit('open')">
      {{ t('common_grantAccess') }}
    </button>
  </div>
</template>
