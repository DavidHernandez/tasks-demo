# web-ui Specification

## Purpose

The browser app for working with projects and tasks. Nobody signs in: every page is open to anyone who can reach the app.

## Requirements

### Requirement: Layout and routes
Every page SHALL show a header with the app name linking to `/projects`, and the health banner described in the service-health spec. The app SHALL have these routes: `/` redirects to `/projects`; `/projects`; `/projects/:projectId`; `/projects/:projectId/tasks/new`; `/tasks/:taskId`. Any other path SHALL show a not found page.

#### Scenario: Root path
- **WHEN** a user opens `/`
- **THEN** the app shows `/projects`

#### Scenario: Unknown path
- **WHEN** a user opens `/nothing-here`
- **THEN** the app shows a not found page with a link to `/projects`

#### Scenario: Unknown project or task
- **WHEN** a user opens `/projects/<unknown id>` or `/tasks/WEB-9999` and the API answers 404
- **THEN** the app shows the not found page

### Requirement: Projects page
`/projects` SHALL list all projects with their key and name, each linking to its project page, and SHALL show an empty state when there are none.

#### Scenario: Two projects
- **WHEN** projects `API` and `WEB` exist and a user opens `/projects`
- **THEN** the page lists `API` and `WEB` in that order, each linking to `/projects/<id>`

### Requirement: Creating a project
The projects page SHALL have a "New project" form with key, name and description. Until the user edits the key field, it SHALL be pre-filled with a key suggested from the name. On success the app SHALL open the new project's page.

#### Scenario: Suggested key
- **WHEN** a user types "Website" in the name field without touching the key field
- **THEN** the key field shows a suggested key such as `WEB`

#### Scenario: Edited key is kept
- **WHEN** the user types `SITE` in the key field and then changes the name
- **THEN** the key field still shows `SITE`

#### Scenario: Key taken
- **WHEN** the API answers 409 `key_taken`
- **THEN** the form stays open with the user's input and a message that the key is already used

### Requirement: Project page
`/projects/:projectId` SHALL show the project's name, key and description (Markdown rendered safely), a "New task" link to `/projects/:projectId/tasks/new`, and the project's tasks in a table with the columns ID, title, status, priority and due date. Each task ID SHALL link to its task page. A project without tasks SHALL show an empty state.

#### Scenario: Tasks table
- **WHEN** a user opens the page of project `WEB`, which has tasks 1 and 2
- **THEN** the table lists `WEB-0001` and `WEB-0002` in that order with their title, status, priority and due date

### Requirement: Editing and deleting a project
The project page SHALL have an edit form for the name and description; the key SHALL NOT be editable. It SHALL have a delete button that asks for confirmation, deletes the project and its tasks, and returns to `/projects`.

#### Scenario: Rename
- **WHEN** a user changes the name to "Public website" and saves
- **THEN** the page shows the new name

#### Scenario: Delete confirmed
- **WHEN** a user clicks delete and confirms
- **THEN** the project is deleted and the app shows `/projects` without it

#### Scenario: Delete cancelled
- **WHEN** a user clicks delete and cancels the confirmation
- **THEN** nothing is deleted

### Requirement: Creating a task
`/projects/:projectId/tasks/new` SHALL show a task form with title, description (with a Markdown preview), status, priority and due date, defaulting to status open, priority medium and no due date. After saving, the app SHALL open the new task's page.

#### Scenario: New task
- **WHEN** a user enters the title "Write the README" in project `WEB` and saves
- **THEN** the app creates the task and opens `/tasks/WEB-0001`

#### Scenario: Empty title
- **WHEN** a user tries to save with an empty title
- **THEN** the form shows that the title is required and nothing is sent

### Requirement: Task page
`/tasks/:taskId` SHALL show the task's ID, title, project (linking to its project page), status, priority, due date, description (Markdown rendered safely), and created and updated times. It SHALL have an edit form for title, description, status, priority and due date, and a delete button that asks for confirmation, deletes the task and returns to its project page.

#### Scenario: Edit a task
- **WHEN** a user changes the status of `WEB-0001` to done and saves
- **THEN** the page shows status done

#### Scenario: Delete a task
- **WHEN** a user deletes `WEB-0001` and confirms
- **THEN** the task is deleted and the app shows the page of project `WEB`

### Requirement: Error messages
When an API request fails, the app SHALL show a readable message for the error code and keep the user's input. A network failure SHALL show that the server can't be reached.

#### Scenario: Validation error
- **WHEN** saving a task answers 400 `invalid_request`
- **THEN** the form stays open with the user's changes and a message that the input isn't valid

#### Scenario: Network failure
- **WHEN** a request fails because the server can't be reached
- **THEN** the page shows that the server can't be reached
