<script setup lang="ts">
import type { TaskResponse } from '@tasks/shared';
import { priorityLabel, statusLabel } from '../format/labels';
import { useTasksUi } from '../plugin';
import UiLink from './UiLink.vue';

defineProps<{ tasks: TaskResponse[] }>();

const { links } = useTasksUi();
</script>

<template>
  <table class="tasks-ui task-table" data-test="task-table">
    <thead>
      <tr>
        <th>ID</th>
        <th>Title</th>
        <th>Status</th>
        <th>Priority</th>
        <th>Due</th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="task in tasks" :key="task.id" :data-test="`task-${task.id}`">
        <td class="task-id">
          <UiLink :href="links.task(task.id)">{{ task.id }}</UiLink>
        </td>
        <td>{{ task.title }}</td>
        <td>
          <span class="badge">{{ statusLabel(task.status) }}</span>
        </td>
        <td>{{ priorityLabel(task.priority) }}</td>
        <td>{{ task.dueDate ?? '' }}</td>
      </tr>
    </tbody>
  </table>
</template>

<style scoped>
.task-id {
  white-space: nowrap;
}
</style>
