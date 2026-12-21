<script setup lang="ts">
import type { TaskResponse } from '@tasks/shared';
import { ref, watch } from 'vue';
import { messageFor } from '../format/errors';
import { useTasksUi } from '../plugin';
import TaskTable from './TaskTable.vue';

const props = defineProps<{
  /** The project whose tasks are listed. */
  projectId: string;
}>();

const { api } = useTasksUi();

const tasks = ref<TaskResponse[] | null>(null);
const error = ref<string | null>(null);

/** Loads the project's tasks again. */
async function reload(): Promise<void> {
  const projectId = props.projectId;
  error.value = null;
  try {
    const loaded = await api.listProjectTasks(projectId);
    // Ignore tasks of a project the list has left in the meantime.
    if (props.projectId === projectId) tasks.value = loaded;
  } catch (caught) {
    error.value = messageFor(caught);
  }
}

watch(
  () => props.projectId,
  () => {
    tasks.value = null;
    void reload();
  },
  { immediate: true },
);
defineExpose({ reload });
</script>

<template>
  <div class="tasks-ui task-list-view">
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <p v-else-if="tasks === null">Loading…</p>
    <p v-else-if="tasks.length === 0" data-test="no-tasks">No tasks yet.</p>
    <TaskTable v-else :tasks="tasks" />
  </div>
</template>
