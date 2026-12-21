<script setup lang="ts">
import { RouterLink } from 'vue-router';
</script>

<template>
  <section data-test="not-found">
    <h1>Not found</h1>
    <p>This page doesn't exist.</p>
    <p><RouterLink to="/projects">Back to projects</RouterLink></p>
  </section>
</template>
