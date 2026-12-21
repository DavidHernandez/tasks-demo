# @tasks/ui

Vue 3 components for the screens of the tasks app: the project list, a project's task list,
the task page (fields, editing, delete) and the task create form. The web app uses them itself,
and other Vue apps can install them too.

The components load and change data only through a `TasksApi` object that the host app passes
in. They link to the host's own pages and navigate through the host's router, so they work with
any router and URL layout.

- [Build and pack](#build-and-pack)
- [Install in another repository](#install-in-another-repository)
- [Updating](#updating)
- [Why not a git dependency](#why-not-a-git-dependency)
- [GitHub Packages, once the repo has a GitHub remote](#github-packages-once-the-repo-has-a-github-remote)
- [Usage](#usage)
- [Reference](#reference)
- [Developing the package](#developing-the-package)

## Build and pack

From the root of this repository:

```sh
npm ci
npm run package -w ui
```

`package` runs `npm pack`. Its `prepack` step builds the package first (`vue-tsc` and
`vite build`). The result is `ui/tasks-ui-<version>.tgz`, which holds:

- `dist/tasks-ui.js`: an ES module. Vue and `markdown-it` are imports. `@tasks/shared` is
  bundled in, so consumers never install it.
- `dist/index.d.ts`: every type in one file, including the API response types.
- `dist/style.css`: the stylesheet.

`npm run build -w ui` builds `dist/` without packing it.

## Install in another repository

Install the tarball by path, or by URL once it is published somewhere (for example as a GitHub
release asset):

```sh
npm install ../tasks/ui/tasks-ui-0.1.0.tgz
# or
npm install https://example.com/releases/tasks-ui-0.1.0.tgz
```

npm records it in `package.json` as a `file:` or URL dependency. Commit the tarball, or keep it
at a stable URL, so that `npm ci` works on other machines.

The host app needs Vue 3.5 or later (`vue` is a peer dependency, so the package uses the app's
own Vue) and a bundler that understands ES modules and CSS imports, such as Vite.

## Updating

1. Bump `version` in `ui/package.json` on every release, so every tarball has its own name.
2. Run `npm run package -w ui` from the same commit as the server you will use it with. The
   bundled API types then match that server.
3. In the other repository, run `npm install` with the new tarball, then commit the change to
   `package.json` and the lockfile.

## Why not a git dependency

`npm install git+https://…/tasks.git` can only install the root package of a git repository.
Here that is the private monorepo root, not `ui/`, and npm has no syntax for a sub-folder. A
git dependency would also have to build `ui/` with this repository's workspaces during the
install. pnpm and Yarn can install a sub-folder of a git repository, but this repository uses
npm, so that route isn't supported. Use the tarball or a registry instead.

## GitHub Packages, once the repo has a GitHub remote

The repository has no GitHub remote yet. Once it has one, the package can be published to
GitHub Packages:

1. GitHub Packages requires the package scope to match the GitHub owner (user or
   organisation). Rename the package to `@<owner>/tasks-ui` in `ui/package.json`. For consumers,
   only the import specifier changes (`@<owner>/tasks-ui` instead of `@tasks/ui`).
2. Add the registry to `ui/package.json`:

   ```json
   "publishConfig": { "registry": "https://npm.pkg.github.com" }
   ```

3. Publish with a token that has `write:packages`. Keep the token out of the repository, for
   example in the user's `~/.npmrc`:

   ```
   //npm.pkg.github.com/:_authToken=<token>
   ```

   ```sh
   npm publish -w ui
   ```

4. In the consuming repository, add an `.npmrc` with `@<owner>:registry=https://npm.pkg.github.com`
   and a token that has `read:packages`, then `npm install @<owner>/tasks-ui`.

## Usage

Install the plugin and import the stylesheet once, in the app's entry:

```ts
import { createApp } from 'vue';
import { createHttpTasksApi, createTasksUi } from '@tasks/ui';
import '@tasks/ui/style.css';
import App from './App.vue';
import { router } from './router';

createApp(App)
  .use(router)
  .use(
    createTasksUi({
      // Same-origin requests by default; pass baseUrl for an API on another origin.
      api: createHttpTasksApi({ baseUrl: 'http://localhost:3000' }),
      // The hrefs of the host's pages. The components render real links, so opening one in
      // a new tab works.
      links: {
        task: (taskId) => `/tasks/${taskId}`,
        project: (projectId) => `/projects/${projectId}`,
      },
      // A plain click on a link calls this. Modified and middle clicks are left to the browser.
      navigate: (href) => router.push(href),
      // Optional: how deletions are confirmed (default window.confirm).
      confirm: (message) => myDialog.confirm(message),
    }),
  )
  .mount('#app');
```

The API has no authentication, so an API on another origin must allow the host's origin
(the backend doesn't send CORS headers; in development the Vite proxy avoids the issue).

**Errors.** Every failed call rejects with an `ApiError` that has `status` (0 for a network
failure) and `code` (the API's error code). `messageFor(error)` turns it into the message the
components show.

**Own API client.** `api` can be any object that implements `TasksApi`, such as a wrapper that
caches some calls or an in-memory fake in tests.

**The screens.**

```vue
<ProjectList />
<TaskListView :project-id="projectId" />
<TaskCreateForm :project-id="projectId" @created="(task) => log(task.id)" />
<TaskDetail
  :task-id="taskId"
  @loaded="(task) => setTitle(task.id)"
  @not-found="showNotFound = true"
/>
```

`TaskCreateForm` opens the new task's page through `navigate`, and Cancel goes back to the
project. After a delete, `TaskDetail` goes to the task's project. `ProjectList` and
`TaskListView` expose `reload()` through a template ref.

**Styles.** `@tasks/ui/style.css` styles the components with no stylesheet from the web app.
Its general rules (tables, labels, form controls, `.error`, `.hint`, `.badge`, `.actions`) only
apply inside the screen components, which have the class `tasks-ui` on their root. They use
`:where()`, so the host's own styles override them easily.

## Reference

| Export                                                | What it is                                                     |
| ----------------------------------------------------- | -------------------------------------------------------------- |
| `createTasksUi(options)`                              | The Vue plugin: `api`, `links`, `navigate`, optional `confirm` |
| `useTasksUi()`                                        | The installed options, in the host's own components            |
| `createHttpTasksApi(options)`                         | `TasksApi` over the REST API: optional `baseUrl`               |
| `createHttpRequest(options)`                          | The request function underneath                                |
| `ApiError`, `messageFor`                              | Errors and their messages                                      |
| `renderMarkdown`, `MarkdownEditor`                    | Safe Markdown rendering, and a text area with a preview        |
| `ProjectList`                                         | Every project                                                  |
| `TaskListView`, `TaskTable`                           | A project's tasks, and the table on its own                    |
| `TaskDetail`                                          | The task page body                                             |
| `TaskForm`, `TaskCreateForm`                          | The task form, and the create form                             |
| `UiLink`                                              | A link that navigates through the host                         |
| Types `TasksApi`, `TasksUiOptions`, `TaskResponse`, … | The API client, the options and the API's responses            |

## Developing the package

Inside this repository the web app compiles the package from `ui/src`, through aliases in
`frontend/vite.config.ts` and `frontend/tsconfig.json`. Development, type checks and tests don't
need `ui/dist`, and changes hot-reload in the running web app. `npm run lint`,
`format:check`, `typecheck` and `test` at the root cover `ui/`.

- `src/api/`: `TasksApi`, the HTTP client and `ApiError`
- `src/components/`: the components (screen components have the `tasks-ui` root class)
- `src/plugin.ts`: `createTasksUi`, `useTasksUi` and the links
- `src/styles/`: `base.css` and the `index.css` entry
- `src/testing/`: the fake `fetch`, fixtures, `memoryApi` and `mountWithUi`. The package's and
  the web app's tests share them (the web app imports them as `@tasks/ui/testing`). They are not
  part of the build.
- `src/lib.ts`: the build entry (the public API plus the stylesheet)
