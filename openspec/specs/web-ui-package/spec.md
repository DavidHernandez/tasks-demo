# web-ui-package Specification

## Purpose

The `@tasks/ui` package: the project list, task table, task page and task forms as reusable Vue 3 components. Any Vue app can install them and feed them data through a `TasksApi` implementation.

## Requirements

### Requirement: Package exports
The repository SHALL contain a workspace package named `@tasks/ui`. It SHALL export `createHttpTasksApi`, `ApiError`, the `TasksApi` interface, the `createTasksUi` plugin, `messageFor`, `renderMarkdown`, and the components `UiLink`, `MarkdownEditor`, `TaskTable`, `TaskListView`, `TaskForm`, `TaskDetail`, `TaskCreateForm` and `ProjectList`. It SHALL also export a stylesheet, `@tasks/ui/style.css`, that styles them.

#### Scenario: Components exported
- **WHEN** a Vue app imports `@tasks/ui` and `@tasks/ui/style.css`
- **THEN** it can render a project list, a task list, a task page and a task create form, styled without any stylesheet from the web app

### Requirement: Data through the TasksApi interface
`TasksApi` SHALL have the methods `listProjects`, `getProject`, `createProject`, `updateProject`, `deleteProject`, `listProjectTasks`, `getTask`, `createTask`, `updateTask` and `deleteTask`. The package's components SHALL load and change data only through the `TasksApi` the host passes in; they SHALL NOT call `fetch` directly or import code from the web app.

#### Scenario: Fake API
- **WHEN** a test installs the package with an in-memory `TasksApi` and renders a task list
- **THEN** the list shows the tasks that the fake returns, and no network request is made

### Requirement: HTTP implementation
`createHttpTasksApi` SHALL return a `TasksApi` over the REST API. It SHALL send same-origin requests by default and SHALL accept an optional `baseUrl`. Every failed request SHALL reject with an `ApiError` carrying the HTTP status and the API's error code; a network failure SHALL reject with an `ApiError` that says the server can't be reached.

#### Scenario: Same-origin request
- **WHEN** the HTTP implementation is created without a `baseUrl` and loads `WEB-0001`
- **THEN** it requests `GET /api/tasks/WEB-0001` on the page's own origin

#### Scenario: Base URL
- **WHEN** it is created with `baseUrl` `http://localhost:3000` and lists the projects
- **THEN** it requests `GET http://localhost:3000/api/projects`

#### Scenario: API error
- **WHEN** a request answers 409 `{"error":"key_taken"}`
- **THEN** the call rejects with an `ApiError` of status 409 and code `key_taken`

### Requirement: Plugin setup
`createTasksUi` SHALL be a Vue plugin taking `api` (a `TasksApi`), `links` (`project(projectId)` and `task(taskId)`, returning hrefs), `navigate` (a function that moves to an href) and an optional `confirm` (used before deletes; defaults to the browser's confirm dialog).

#### Scenario: Custom confirm
- **WHEN** the host passes a `confirm` that resolves false and the user clicks delete on a task page
- **THEN** the task is not deleted

### Requirement: Links and navigation from the host
The package SHALL build links with the host's `links` functions and SHALL move to another page only through the host's `navigate`. It SHALL NOT depend on a particular router or URL layout. `UiLink` SHALL render a real anchor with the host's href, so opening it in a new tab works.

#### Scenario: Task link
- **WHEN** the host's task link function maps `WEB-0001` to `/tasks/WEB-0001`
- **THEN** the task table row for `WEB-0001` links to `/tasks/WEB-0001`

#### Scenario: Plain click navigates in the app
- **WHEN** a user clicks a link without a modifier key
- **THEN** the package calls `navigate` with the link's href, and the browser doesn't load a new page

#### Scenario: Modified click left to the browser
- **WHEN** a user Ctrl-clicks or middle-clicks a link
- **THEN** the package doesn't call `navigate`

### Requirement: Error messages and Markdown helpers
`messageFor` SHALL turn an error into a readable message for each API error code (`invalid_request`, `invalid_key`, `key_taken`, `key_immutable`, `not_found`) and for a network failure. `renderMarkdown` SHALL render Markdown safely: raw HTML is shown as text, only `http`, `https` and `mailto` targets become links, links open in a new tab with `rel="noopener noreferrer"`, and images are not loaded. `MarkdownEditor` SHALL offer a text area with a preview rendered by `renderMarkdown`.

#### Scenario: Key taken message
- **WHEN** `messageFor` gets an `ApiError` with code `key_taken`
- **THEN** it returns a message saying that key is already used by another project

#### Scenario: HTML in Markdown
- **WHEN** `renderMarkdown` gets `<img src=x onerror=alert(1)>` followed by `[x](javascript:alert(1))`
- **THEN** the output shows the HTML as text, contains no image element and no link to `javascript:alert(1)`

### Requirement: Installable from another repository
`npm run package -w ui` SHALL build an ES module bundle with type declarations and the stylesheet and pack it into `ui/tasks-ui-<version>.tgz`. Vue SHALL be a peer dependency, and the archive SHALL NOT require other workspace packages at install time.

#### Scenario: Installed into a separate app
- **WHEN** the archive is installed into a new Vue 3 project outside this repository, which imports the components and the stylesheet
- **THEN** the project installs, type-checks and builds, using its own copy of Vue

### Requirement: Web app built on the package
The web app SHALL render its project list, task tables, task page and task create form with the package's components, passing `createHttpTasksApi()` and links matching its own routes.

#### Scenario: Task links in the web app
- **WHEN** a user clicks `WEB-0001` in the web app's task table
- **THEN** the app opens `/tasks/WEB-0001` without a full page load
