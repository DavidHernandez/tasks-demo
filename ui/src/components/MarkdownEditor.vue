<script setup lang="ts">
import { computed, ref } from 'vue';
import { renderMarkdown } from '../format/markdown';

const props = defineProps<{ id: string; invalid?: boolean }>();
const text = defineModel<string>({ required: true });

/** Which pane narrow screens show; wide screens show both side by side. */
const pane = ref<'write' | 'preview'>('write');
// Safe for v-html: renderMarkdown escapes raw HTML and filters link targets.
const preview = computed(() => renderMarkdown(text.value));
const previewId = computed(() => `${props.id}-preview`);
</script>

<template>
  <div class="markdown-editor" :class="`show-${pane}`" data-test="markdown-editor">
    <div class="toggle" role="group" aria-label="Editor view">
      <button
        type="button"
        :aria-pressed="pane === 'write'"
        data-test="show-write"
        @click="pane = 'write'"
      >
        Write
      </button>
      <button
        type="button"
        :aria-pressed="pane === 'preview'"
        data-test="show-preview"
        @click="pane = 'preview'"
      >
        Preview
      </button>
    </div>
    <div class="panes">
      <textarea
        :id="id"
        v-model="text"
        class="write"
        :aria-invalid="invalid"
        :aria-describedby="previewId"
        data-test="markdown-input"
      />
      <!-- eslint-disable vue/no-v-html -- renderMarkdown output is safe (see markdown.ts) -->
      <div
        :id="previewId"
        class="preview markdown"
        aria-label="Preview"
        data-test="markdown-preview"
        v-html="preview"
      />
      <!-- eslint-enable vue/no-v-html -->
    </div>
  </div>
</template>

<style scoped>
.toggle {
  display: none;
  gap: 0.3rem;
}
.toggle button {
  margin-top: 0;
}
.toggle button[aria-pressed='true'] {
  font-weight: 700;
}
.panes {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
}
.write {
  min-height: 20rem;
  min-width: 0;
  box-sizing: border-box;
  font-family: ui-monospace, monospace;
}
.preview {
  border: 1px solid #d0d7de;
  padding: 0 0.8rem;
  min-height: 20rem;
  overflow-wrap: anywhere;
}
@media (max-width: 48rem) {
  .toggle {
    display: flex;
  }
  .panes {
    grid-template-columns: 1fr;
  }
  .show-write .preview,
  .show-preview .write {
    display: none;
  }
}
</style>
