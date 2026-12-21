<script setup lang="ts">
import type { ProjectResponse } from '@tasks/shared';
import { errorCodeOf, messageFor, TaskCreateForm } from '@tasks/ui';
import { computed, ref, watch } from 'vue';
import { RouterLink, useRoute } from 'vue-router';
import { tasksApi } from '../tasksUi';
import NotFoundView from './NotFoundView.vue';

const route = useRoute();
const projectId = computed(() => String(route.params.projectId));

const state = ref<'loading' | 'ready' | 'not-found' | 'error'>('loading');
const project = ref<ProjectResponse | null>(null);
const error = ref<string | null>(null);

watch(
  projectId,
  async (id) => {
    state.value = 'loading';
    try {
      project.value = await tasksApi.getProject(id);
      state.value = 'ready';
    } catch (caught) {
      state.value = errorCodeOf(caught) === 'not_found' ? 'not-found' : 'error';
      error.value = messageFor(caught);
    }
  },
  { immediate: true },
);
</script>

<template>
  <NotFoundView v-if="state === 'not-found'" />
  <p v-else-if="state === 'loading'">Loading…</p>
  <p v-else-if="state === 'error'" class="error" role="alert">{{ error }}</p>
  <section v-else-if="project">
    <p>
      <RouterLink :to="`/projects/${project.id}`"
        >{{ project.key }} · {{ project.name }}</RouterLink
      >
    </p>
    <h1>New task</h1>
    <TaskCreateForm :project-id="project.id" />
  </section>
</template>
