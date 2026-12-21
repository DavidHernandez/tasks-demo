<script setup lang="ts">
import type { ProjectResponse } from '@tasks/shared';
import { onMounted, ref } from 'vue';
import { messageFor } from '../format/errors';
import { useTasksUi } from '../plugin';
import UiLink from './UiLink.vue';

const { api, links } = useTasksUi();

const projects = ref<ProjectResponse[] | null>(null);
const error = ref<string | null>(null);

/** Loads the projects again. */
async function reload(): Promise<void> {
  error.value = null;
  try {
    projects.value = await api.listProjects();
  } catch (caught) {
    error.value = messageFor(caught);
  }
}

onMounted(reload);
defineExpose({ reload });
</script>

<template>
  <div class="tasks-ui project-list-view">
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <p v-else-if="projects === null">Loading…</p>
    <p v-else-if="projects.length === 0" data-test="no-projects">No projects yet.</p>
    <table v-else data-test="project-list">
      <thead>
        <tr>
          <th>Key</th>
          <th>Name</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="project in projects" :key="project.id" :data-test="`project-${project.key}`">
          <td>
            <UiLink :href="links.project(project.id)">{{ project.key }}</UiLink>
          </td>
          <td>
            <UiLink :href="links.project(project.id)">{{ project.name }}</UiLink>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
