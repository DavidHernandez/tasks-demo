<script setup lang="ts">
import type { TaskResponse } from '@tasks/shared';
import { computed, ref, watch } from 'vue';
import type { NewTask, TaskPatch } from '../api/tasksApi';
import { errorCodeOf, messageFor } from '../format/errors';
import { formatDateTime, priorityLabel, statusLabel } from '../format/labels';
import { renderMarkdown } from '../format/markdown';
import { useTasksUi } from '../plugin';
import TaskForm from './TaskForm.vue';
import UiLink from './UiLink.vue';

const props = defineProps<{
  /** The task's ID, in any case. */
  taskId: string;
}>();
const emit = defineEmits<{
  /** The task has loaded. */
  loaded: [task: TaskResponse];
  /** An edit was saved. */
  saved: [task: TaskResponse];
  /** The task was deleted; the package then navigates to its project. */
  deleted: [task: TaskResponse];
  /** The task doesn't exist; the host shows its own page for that. */
  'not-found': [];
}>();

const { api, confirm, links, navigate } = useTasksUi();

const state = ref<'loading' | 'ready' | 'not-found' | 'error'>('loading');
const error = ref<string | null>(null);
const task = ref<TaskResponse | null>(null);
const editing = ref(false);
const busy = ref(false);
const actionError = ref<string | null>(null);
// Safe for v-html: renderMarkdown escapes raw HTML and filters link targets.
const description = computed(() => renderMarkdown(task.value?.description ?? ''));

async function load(): Promise<void> {
  state.value = 'loading';
  editing.value = false;
  actionError.value = null;
  try {
    task.value = await api.getTask(props.taskId);
    state.value = 'ready';
    emit('loaded', task.value);
  } catch (caught) {
    if (errorCodeOf(caught) === 'not_found') {
      state.value = 'not-found';
      emit('not-found');
    } else {
      state.value = 'error';
      error.value = messageFor(caught);
    }
  }
}

watch(() => props.taskId, load, { immediate: true });

async function onSave(patch: NewTask | TaskPatch) {
  if (!task.value) return;
  if (Object.keys(patch).length === 0) {
    editing.value = false;
    return;
  }
  busy.value = true;
  actionError.value = null;
  try {
    task.value = await api.updateTask(task.value.id, patch);
    editing.value = false;
    emit('saved', task.value);
  } catch (caught) {
    actionError.value = messageFor(caught);
  } finally {
    busy.value = false;
  }
}

async function onDelete() {
  const current = task.value;
  if (!current) return;
  if (!(await confirm(`Delete task ${current.id}? This can't be undone.`))) return;
  busy.value = true;
  actionError.value = null;
  try {
    await api.deleteTask(current.id);
    emit('deleted', current);
    await navigate(links.project(current.projectId));
  } catch (caught) {
    actionError.value = messageFor(caught);
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <div class="tasks-ui task-detail">
    <p v-if="state === 'loading'">Loading…</p>
    <p v-else-if="state === 'not-found'" data-test="task-not-found">This task doesn't exist.</p>
    <p v-else-if="state === 'error'" class="error" role="alert">{{ error }}</p>
    <template v-else-if="task">
      <h1>
        <span class="task-id" data-test="task-id">{{ task.id }}</span>
        <span data-test="task-title-text">{{ task.title }}</span>
      </h1>
      <TaskForm
        v-if="editing"
        :task="task"
        :busy="busy"
        :error="actionError"
        @submit="onSave"
        @cancel="editing = false"
      />
      <template v-else>
        <dl class="fields">
          <dt>Project</dt>
          <dd>
            <UiLink :href="links.project(task.projectId)" data-test="task-project">
              {{ task.projectKey }}
            </UiLink>
          </dd>
          <dt>Status</dt>
          <dd>
            <span class="badge" data-test="task-status-text">{{ statusLabel(task.status) }}</span>
          </dd>
          <dt>Priority</dt>
          <dd data-test="task-priority-text">{{ priorityLabel(task.priority) }}</dd>
          <dt>Due date</dt>
          <dd data-test="task-due-text">{{ task.dueDate ?? 'None' }}</dd>
          <dt>Created</dt>
          <dd>{{ formatDateTime(task.createdAt) }}</dd>
          <dt>Updated</dt>
          <dd>{{ formatDateTime(task.updatedAt) }}</dd>
        </dl>
        <!-- eslint-disable vue/no-v-html -- renderMarkdown output is safe (see markdown.ts) -->
        <div
          v-if="task.description"
          class="markdown"
          data-test="task-description"
          v-html="description"
        />
        <!-- eslint-enable vue/no-v-html -->
        <p v-if="actionError" class="error" role="alert" data-test="action-error">
          {{ actionError }}
        </p>
        <div class="actions">
          <button type="button" :disabled="busy" data-test="edit-task" @click="editing = true">
            Edit
          </button>
          <button type="button" :disabled="busy" data-test="delete-task" @click="onDelete">
            Delete
          </button>
        </div>
      </template>
    </template>
  </div>
</template>

<style scoped>
.task-id {
  color: #59636e;
  margin-right: 0.5rem;
}
.fields {
  display: grid;
  grid-template-columns: max-content 1fr;
  gap: 0.3rem 1rem;
}
.fields dt {
  font-weight: 600;
}
.fields dd {
  margin: 0;
}
</style>
