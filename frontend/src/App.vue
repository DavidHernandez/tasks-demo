<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { RouterLink, RouterView } from 'vue-router';
import { fetchHealth, type HealthState } from './health';

const health = ref<HealthState>({ kind: 'loading' });

onMounted(async () => {
  health.value = await fetchHealth();
});
</script>

<template>
  <div
    v-if="health.kind === 'unavailable'"
    class="health-banner"
    role="alert"
    data-test="health-banner"
  >
    The server or its database is unavailable. Changes can't be loaded or saved right now.
  </div>
  <header class="app-header">
    <RouterLink to="/projects" class="app-name">tasks</RouterLink>
    <nav aria-label="Main">
      <RouterLink to="/projects">Projects</RouterLink>
    </nav>
  </header>
  <main class="app-main">
    <RouterView />
  </main>
</template>

<style>
body {
  font-family: system-ui, sans-serif;
  margin: 0;
  color: #1f2328;
}
a {
  color: #0969da;
}
table {
  border-collapse: collapse;
  width: 100%;
}
th,
td {
  text-align: left;
  padding: 0.35rem 0.6rem;
  border-bottom: 1px solid #d0d7de;
}
label {
  display: block;
  margin: 0.6rem 0 0.2rem;
  font-weight: 600;
}
input[type='text'],
input[type='date'],
textarea,
select {
  font: inherit;
  padding: 0.3rem;
  min-width: 16rem;
}
textarea {
  width: 100%;
  min-height: 6rem;
}
button {
  font: inherit;
  margin-top: 0.6rem;
}
.error {
  color: #cf222e;
}
.hint {
  color: #59636e;
  font-size: 0.9em;
}
.badge {
  display: inline-block;
  padding: 0.05rem 0.5rem;
  border-radius: 1rem;
  background: #eaeef2;
  font-size: 0.85em;
}
.actions {
  display: flex;
  gap: 0.5rem;
  align-items: center;
}
</style>

<style scoped>
.health-banner {
  padding: 0.4rem 1rem;
  background: #ffebe9;
  border-bottom: 1px solid #cf222e;
  font-weight: 600;
  text-align: center;
}
.app-header {
  display: flex;
  align-items: center;
  gap: 1.5rem;
  padding: 0.6rem 1rem;
  border-bottom: 1px solid #d0d7de;
}
.app-name {
  font-weight: 700;
  text-decoration: none;
  color: inherit;
}
.app-header nav {
  display: flex;
  gap: 1rem;
}
.app-main {
  max-width: 60rem;
  margin: 1.5rem auto;
  padding: 0 1rem;
}
</style>
