# tasks-api Specification

## Purpose

The HTTP API for creating, reading, editing, deleting and listing tasks. Tasks are identified by IDs like `WEB-0001`, built from the project key and a per-project number that is never reused. The API is open: no endpoint requires signing in.

## Requirements

### Requirement: Task IDs
Each task SHALL be identified by its project's key and its number, joined by `-`, with the number padded with zeros to 4 digits. Numbers of 10000 and above SHALL NOT be padded. Since keys never change, a task's ID SHALL never change.

#### Scenario: First task
- **WHEN** the first task is created in project `WEB`
- **THEN** its ID is `WEB-0001`

#### Scenario: Past 9999
- **WHEN** a task gets number 10000 in project `WEB`
- **THEN** its ID is `WEB-10000`

### Requirement: Looking up a task by its ID
Endpoints that take a task in the URL SHALL take its task ID. The lookup SHALL ignore letter case and leading zeros in the number, so `web-1` finds `WEB-0001`. A value that isn't a well-formed task ID, or that matches no task, SHALL be answered 404 `{"error":"not_found"}`.

#### Scenario: Different case and padding
- **WHEN** anyone calls `GET /api/tasks/web-1` and task `WEB-0001` exists
- **THEN** the response is 200 with task `WEB-0001`

#### Scenario: Malformed ID
- **WHEN** anyone calls `GET /api/tasks/not-a-task`
- **THEN** the response is 404 `{"error":"not_found"}`

#### Scenario: No such task
- **WHEN** anyone calls `GET /api/tasks/WEB-0099` and `WEB` has no task 99
- **THEN** the response is 404 `{"error":"not_found"}`

### Requirement: Task representation
A task in a response SHALL have `id` (its task ID), `number`, `projectId`, `projectKey`, `title`, `description`, `status`, `priority`, `dueDate` (`YYYY-MM-DD` or `null`), `createdAt` and `updatedAt`.

#### Scenario: Reading a task
- **WHEN** anyone calls `GET /api/tasks/WEB-0001`, a task with priority `high` due on 2027-01-15
- **THEN** the response is 200 with id `WEB-0001`, number 1, the project's id, `projectKey` `WEB`, its title, description and status, priority `high` and `dueDate` `2027-01-15`

### Requirement: Malformed task requests
A body SHALL be answered 400 `{"error":"invalid_request"}`, with nothing changed, when a required field is missing or has the wrong type, a title is empty after trimming or longer than 120 characters, a description is longer than 10000 characters, a status isn't `open`, `in-progress`, `blocked`, `done` or `cancelled`, a priority isn't `low`, `medium`, `high` or `urgent`, or a due date isn't a real `YYYY-MM-DD` date or `null`.

#### Scenario: Empty title
- **WHEN** anyone creates a task with the title `"   "`
- **THEN** the response is 400 `{"error":"invalid_request"}` and no task is created

#### Scenario: Unknown status
- **WHEN** anyone creates a task with status `doing`
- **THEN** the response is 400 `{"error":"invalid_request"}` and no task is created

#### Scenario: Unknown priority
- **WHEN** anyone patches a task with `{ "priority": "critical" }`
- **THEN** the response is 400 `{"error":"invalid_request"}` and the task is unchanged

#### Scenario: Impossible date
- **WHEN** anyone patches a task with `{ "dueDate": "2027-02-30" }`
- **THEN** the response is 400 `{"error":"invalid_request"}` and the task is unchanged

### Requirement: Creating a task
`POST /api/projects/:projectId/tasks` with a `title` and optional `description` (default empty), `status` (default `open`), `priority` (default `medium`) and `dueDate` (default `null`) SHALL create a task and respond 201 with it. The title SHALL be trimmed. An unknown or malformed project id SHALL be answered 404 `{"error":"not_found"}`.

#### Scenario: New task with defaults
- **WHEN** anyone posts `{ "title": "  Write the README " }` to project `WEB`, which has had no tasks before
- **THEN** the response is 201 with id `WEB-0001`, title "Write the README", status `open`, priority `medium`, an empty description and no due date

#### Scenario: Unknown project
- **WHEN** anyone posts a task to a project id that doesn't exist
- **THEN** the response is 404 `{"error":"not_found"}`

### Requirement: Task numbers are never reused
A new task SHALL take its project's `next_task_number`, and the counter SHALL be incremented in the same transaction as the insert. Numbers SHALL NOT be reused, even after a task is deleted, and concurrent creates SHALL get distinct numbers.

#### Scenario: After a delete
- **WHEN** `WEB-0002` is the newest task of `WEB`, it is deleted, and a new task is created in `WEB`
- **THEN** the new task is `WEB-0003`

#### Scenario: Concurrent creates
- **WHEN** two tasks are created in the same project at the same time
- **THEN** both succeed with different numbers

### Requirement: Listing a project's tasks
`GET /api/projects/:projectId/tasks` SHALL return all tasks of the project, ordered by number. It SHALL NOT take filters and SHALL NOT be paged. An unknown or malformed project id SHALL be answered 404 `{"error":"not_found"}`.

#### Scenario: Tasks in order
- **WHEN** project `WEB` has tasks 1, 2 and 3 and anyone lists its tasks
- **THEN** the response is 200 with `WEB-0001`, `WEB-0002` and `WEB-0003` in that order

#### Scenario: Project without tasks
- **WHEN** anyone lists the tasks of a project that has none
- **THEN** the response is 200 with an empty list

### Requirement: Editing a task
`PATCH /api/tasks/:taskId` with at least one of `title`, `description`, `status`, `priority` and `dueDate` SHALL change those fields and respond 200 with the task. Unknown keys SHALL be ignored, so an API client can send back a whole task. `dueDate: null` SHALL clear the due date. The last write SHALL win; there are no version checks.

#### Scenario: Close a task
- **WHEN** anyone patches `WEB-0001` with `{ "status": "done" }`
- **THEN** the response is 200 with status `done` and a later `updatedAt`, and the other fields are unchanged

#### Scenario: Whole task sent back
- **WHEN** anyone patches `WEB-0001` with the task as `GET` returned it, with only the title changed
- **THEN** the response is 200 with the new title, and `id`, `number` and the project are unchanged

#### Scenario: Clear the due date
- **WHEN** anyone patches a task with `{ "dueDate": null }`
- **THEN** the task has no due date

#### Scenario: Nothing to change
- **WHEN** anyone patches a task with `{}` or only unknown keys
- **THEN** the response is 400 `{"error":"invalid_request"}`

### Requirement: Deleting a task
`DELETE /api/tasks/:taskId` SHALL delete the task and respond 204.

#### Scenario: Delete
- **WHEN** anyone deletes `WEB-0001`
- **THEN** the response is 204 and `GET /api/tasks/WEB-0001` then answers 404
