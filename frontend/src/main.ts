import '@tasks/ui/style.css';
import { createApp } from 'vue';
import { createWebHistory } from 'vue-router';
import App from './App.vue';
import { createAppRouter } from './router';
import { webTasksUi } from './tasksUi';

const router = createAppRouter(createWebHistory());

createApp(App).use(router).use(webTasksUi(router)).mount('#app');
