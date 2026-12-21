<script setup lang="ts">
import { suggestKey } from '@tasks/shared';
import { messageFor, ProjectList } from '@tasks/ui';
import { ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { tasksApi } from '../tasksUi';

const router = useRouter();

const name = ref('');
const key = ref('');
const description = ref('');
/** Whether the user typed in the key field; until then it follows the name. */
const keyEdited = ref(false);
const busy = ref(false);
const error = ref<string | null>(null);

watch(name, (value) => {
  if (!keyEdited.value) key.value = value.trim() === '' ? '' : suggestKey(value);
});

async function onCreate() {
  busy.value = true;
  error.value = null;
  try {
    const project = await tasksApi.createProject({
      key: key.value,
      name: name.value,
      description: description.value,
    });
    await router.push(`/projects/${project.id}`);
  } catch (caught) {
    error.value = messageFor(caught);
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <section>
    <h1>Projects</h1>
    <ProjectList />

    <h2>New project</h2>
    <form data-test="project-form" @submit.prevent="onCreate">
      <label for="project-name">Name</label>
      <input
        id="project-name"
        v-model="name"
        type="text"
        maxlength="200"
        data-test="project-name"
      />
      <label for="project-key">Key</label>
      <input
        id="project-key"
        v-model="key"
        type="text"
        maxlength="5"
        aria-describedby="project-key-hint"
        data-test="project-key"
        @input="keyEdited = true"
      />
      <p id="project-key-hint" class="hint">
        2–5 letters or digits, starting with a letter. Task IDs start with it, such as WEB-0001. It
        can't be changed later.
      </p>
      <label for="project-description">Description</label>
      <textarea
        id="project-description"
        v-model="description"
        maxlength="10000"
        data-test="project-description"
      />
      <p v-if="error" class="error" role="alert" data-test="project-error">{{ error }}</p>
      <button type="submit" :disabled="busy" data-test="create-project">Create project</button>
    </form>
  </section>
</template>
