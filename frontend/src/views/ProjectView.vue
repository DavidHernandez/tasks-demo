<script setup lang="ts">
import type { ProjectResponse } from '@tasks/shared';
import { errorCodeOf, messageFor, renderMarkdown, TaskListView } from '@tasks/ui';
import { computed, ref, watch } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import { tasksApi } from '../tasksUi';
import NotFoundView from './NotFoundView.vue';

const route = useRoute();
const router = useRouter();
const projectId = computed(() => String(route.params.projectId));

const state = ref<'loading' | 'ready' | 'not-found' | 'error'>('loading');
const project = ref<ProjectResponse | null>(null);
const error = ref<string | null>(null);
const editing = ref(false);
const name = ref('');
const description = ref('');
const busy = ref(false);
const actionError = ref<string | null>(null);
// Safe for v-html: renderMarkdown escapes raw HTML and filters link targets.
const descriptionHtml = computed(() => renderMarkdown(project.value?.description ?? ''));

async function load() {
  state.value = 'loading';
  editing.value = false;
  try {
    project.value = await tasksApi.getProject(projectId.value);
    state.value = 'ready';
  } catch (caught) {
    state.value = errorCodeOf(caught) === 'not_found' ? 'not-found' : 'error';
    error.value = messageFor(caught);
  }
}

watch(projectId, load, { immediate: true });

function startEditing() {
  if (!project.value) return;
  name.value = project.value.name;
  description.value = project.value.description;
  actionError.value = null;
  editing.value = true;
}

async function onSave() {
  busy.value = true;
  actionError.value = null;
  try {
    project.value = await tasksApi.updateProject(projectId.value, {
      name: name.value,
      description: description.value,
    });
    editing.value = false;
  } catch (caught) {
    actionError.value = messageFor(caught);
  } finally {
    busy.value = false;
  }
}

async function onDelete() {
  const current = project.value;
  if (!current) return;
  const message = `Delete project ${current.key} and all its tasks? This can't be undone.`;
  if (!window.confirm(message)) return;
  busy.value = true;
  actionError.value = null;
  try {
    await tasksApi.deleteProject(current.id);
    await router.push('/projects');
  } catch (caught) {
    actionError.value = messageFor(caught);
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <NotFoundView v-if="state === 'not-found'" />
  <p v-else-if="state === 'loading'">Loading…</p>
  <p v-else-if="state === 'error'" class="error" role="alert">{{ error }}</p>
  <section v-else-if="project">
    <p><RouterLink to="/projects">Projects</RouterLink></p>
    <form v-if="editing" data-test="project-edit-form" @submit.prevent="onSave">
      <p>
        Key: <strong>{{ project.key }}</strong>
      </p>
      <label for="project-name">Name</label>
      <input
        id="project-name"
        v-model="name"
        type="text"
        maxlength="200"
        data-test="project-name"
      />
      <label for="project-description">Description</label>
      <textarea
        id="project-description"
        v-model="description"
        maxlength="10000"
        data-test="project-description"
      />
      <p v-if="actionError" class="error" role="alert">{{ actionError }}</p>
      <div class="actions">
        <button type="submit" :disabled="busy" data-test="save-project">Save</button>
        <button type="button" @click="editing = false">Cancel</button>
      </div>
    </form>
    <template v-else>
      <h1>
        <span class="key" data-test="project-key">{{ project.key }}</span>
        <span data-test="project-name-text">{{ project.name }}</span>
      </h1>
      <!-- eslint-disable vue/no-v-html -- renderMarkdown output is safe (see @tasks/ui) -->
      <div
        v-if="project.description"
        class="markdown"
        data-test="project-description-text"
        v-html="descriptionHtml"
      />
      <!-- eslint-enable vue/no-v-html -->
      <p v-if="actionError" class="error" role="alert">{{ actionError }}</p>
      <div class="actions">
        <button type="button" :disabled="busy" data-test="edit-project" @click="startEditing">
          Edit
        </button>
        <button type="button" :disabled="busy" data-test="delete-project" @click="onDelete">
          Delete
        </button>
      </div>
    </template>

    <h2>Tasks</h2>
    <p>
      <RouterLink :to="`/projects/${project.id}/tasks/new`" data-test="new-task">
        New task
      </RouterLink>
    </p>
    <TaskListView :project-id="project.id" />
  </section>
</template>

<style scoped>
.key {
  color: #59636e;
  margin-right: 0.5rem;
}
</style>
