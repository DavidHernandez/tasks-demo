<script setup lang="ts">
import { TaskDetail } from '@tasks/ui';
import { computed, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import NotFoundView from './NotFoundView.vue';

const route = useRoute();
const taskId = computed(() => String(route.params.taskId));
const notFound = ref(false);

watch(taskId, () => {
  notFound.value = false;
});
</script>

<template>
  <NotFoundView v-if="notFound" />
  <TaskDetail v-else :task-id="taskId" @not-found="notFound = true" />
</template>
