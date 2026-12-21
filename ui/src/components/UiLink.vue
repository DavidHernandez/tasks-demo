<script setup lang="ts">
import { useTasksUi } from '../plugin';

const props = defineProps<{ href: string; target?: string }>();
const { navigate } = useTasksUi();

/**
 * A plain primary click navigates inside the host app; modified and middle clicks, and links
 * with a target, are left to the browser (new tab, new window, download). The same rule as
 * vue-router's RouterLink.
 */
function onClick(event: MouseEvent) {
  if (event.defaultPrevented || event.button !== 0 || props.target) return;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  void navigate(props.href);
}
</script>

<template>
  <a :href="href" :target="target" @click="onClick"><slot /></a>
</template>
