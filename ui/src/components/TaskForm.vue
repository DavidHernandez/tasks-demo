<script setup lang="ts">
import {
  TASK_PRIORITIES,
  TASK_STATUSES,
  type TaskPriority,
  type TaskResponse,
  type TaskStatus,
} from '@tasks/shared';
import { ref } from 'vue';
import type { NewTask, TaskPatch } from '../api/tasksApi';
import { priorityLabel, statusLabel } from '../format/labels';
import MarkdownEditor from './MarkdownEditor.vue';

const props = withDefaults(
  defineProps<{
    /** The task being edited; without it the form creates a task. */
    task?: TaskResponse | null;
    busy?: boolean;
    /** An error from the last save, shown above the buttons. */
    error?: string | null;
  }>(),
  { task: null, error: null },
);
const emit = defineEmits<{
  /** The new task (create) or only the changed fields (edit). */
  submit: [value: NewTask | TaskPatch];
  cancel: [];
}>();

const title = ref(props.task?.title ?? '');
const description = ref(props.task?.description ?? '');
const status = ref<TaskStatus>(props.task?.status ?? 'open');
const priority = ref<TaskPriority>(props.task?.priority ?? 'medium');
const dueDate = ref(props.task?.dueDate ?? '');
const titleMissing = ref(false);

function onSubmit() {
  titleMissing.value = title.value.trim() === '';
  if (titleMissing.value) return;
  const value: NewTask = {
    title: title.value.trim(),
    description: description.value,
    status: status.value,
    priority: priority.value,
    dueDate: dueDate.value === '' ? null : dueDate.value,
  };
  const task = props.task;
  if (!task) {
    emit('submit', value);
    return;
  }
  // When editing, send only what changed.
  const patch: TaskPatch = {};
  if (value.title !== task.title) patch.title = value.title;
  if (value.description !== task.description) patch.description = value.description;
  if (value.status !== task.status) patch.status = value.status;
  if (value.priority !== task.priority) patch.priority = value.priority;
  if (value.dueDate !== task.dueDate) patch.dueDate = value.dueDate;
  emit('submit', patch);
}
</script>

<template>
  <form class="tasks-ui task-form" novalidate data-test="task-form" @submit.prevent="onSubmit">
    <label for="task-title">Title</label>
    <input
      id="task-title"
      v-model="title"
      type="text"
      maxlength="255"
      :aria-invalid="titleMissing"
      data-test="task-title"
    />
    <p v-if="titleMissing" class="error" role="alert" data-test="title-error">
      A title is required.
    </p>
    <label for="task-description">Description</label>
    <MarkdownEditor id="task-description" v-model="description" />
    <label for="task-status">Status</label>
    <select id="task-status" v-model="status" data-test="task-status">
      <option v-for="s in TASK_STATUSES" :key="s" :value="s">{{ statusLabel(s) }}</option>
    </select>
    <label for="task-priority">Priority</label>
    <select id="task-priority" v-model="priority" data-test="task-priority">
      <option v-for="p in TASK_PRIORITIES" :key="p" :value="p">{{ priorityLabel(p) }}</option>
    </select>
    <label for="task-due">Due date</label>
    <div class="actions">
      <input id="task-due" v-model="dueDate" type="date" data-test="task-due" />
      <button
        v-if="dueDate"
        type="button"
        class="inline-button"
        data-test="clear-due"
        @click="dueDate = ''"
      >
        Clear
      </button>
    </div>
    <p v-if="error" class="error" role="alert" data-test="form-error">{{ error }}</p>
    <div class="actions">
      <button type="submit" :disabled="busy" data-test="save-task">
        {{ task ? 'Save' : 'Create task' }}
      </button>
      <button type="button" data-test="cancel-task" @click="emit('cancel')">Cancel</button>
    </div>
  </form>
</template>

<style scoped>
.inline-button {
  margin-top: 0;
}
</style>
