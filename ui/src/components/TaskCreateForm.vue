<script setup lang="ts">
import type { TaskResponse } from '@tasks/shared';
import { ref } from 'vue';
import type { NewTask, TaskPatch } from '../api/tasksApi';
import { messageFor } from '../format/errors';
import { useTasksUi } from '../plugin';
import TaskForm from './TaskForm.vue';

const props = defineProps<{
  /** The project the task is created in. */
  projectId: string;
}>();
const emit = defineEmits<{
  /** The task was created; the package then navigates to its page. */
  created: [task: TaskResponse];
}>();

const { api, links, navigate } = useTasksUi();

const busy = ref(false);
const error = ref<string | null>(null);

async function onSubmit(value: NewTask | TaskPatch) {
  busy.value = true;
  error.value = null;
  try {
    const task = await api.createTask(props.projectId, value as NewTask);
    emit('created', task);
    await navigate(links.task(task.id));
  } catch (caught) {
    error.value = messageFor(caught);
  } finally {
    busy.value = false;
  }
}

function onCancel() {
  void navigate(links.project(props.projectId));
}
</script>

<template>
  <TaskForm :busy="busy" :error="error" @submit="onSubmit" @cancel="onCancel" />
</template>
