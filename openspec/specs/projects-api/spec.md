# projects-api Specification

## Purpose

The HTTP API for creating, reading, editing, deleting and listing projects. The API is open: no endpoint requires signing in.

## Requirements

### Requirement: JSON errors
Every error response of the API SHALL be JSON of the form `{ "error": "<code>" }`. A request to an unknown path under `/api` SHALL be answered 404 `{"error":"not_found"}`.

#### Scenario: Unknown path
- **WHEN** anyone calls `GET /api/nothing-here`
- **THEN** the response is 404 `{"error":"not_found"}`

### Requirement: Project representation
A project in a response SHALL have `id`, `key`, `name`, `description`, `createdAt` and `updatedAt`.

#### Scenario: Reading a project
- **WHEN** anyone calls `GET /api/projects/<id>` for project `WEB` named "Website"
- **THEN** the response is 200 with its id, key `WEB`, name "Website", its description and both timestamps

### Requirement: Listing projects
`GET /api/projects` SHALL return all projects as a list ordered by key. It SHALL NOT be paged.

#### Scenario: Two projects
- **WHEN** projects `WEB` and `API` exist and anyone calls `GET /api/projects`
- **THEN** the response is 200 with `API` followed by `WEB`

#### Scenario: No projects
- **WHEN** no projects exist
- **THEN** the response is 200 with an empty list

### Requirement: Looking up a project
Endpoints that take a project in the URL SHALL take its uuid. A value that isn't a uuid, or that matches no project, SHALL be answered 404 `{"error":"not_found"}`.

#### Scenario: Malformed id
- **WHEN** anyone calls `GET /api/projects/not-a-uuid`
- **THEN** the response is 404 `{"error":"not_found"}`

#### Scenario: Unknown id
- **WHEN** anyone calls `GET /api/projects/<a uuid no project has>`
- **THEN** the response is 404 `{"error":"not_found"}`

### Requirement: Creating a project
`POST /api/projects` with `key`, `name` and optional `description` (default empty) SHALL create a project and respond 201 with it. The key SHALL be trimmed and uppercased before it is checked. The name SHALL be trimmed and 1 to 200 characters long; the description SHALL be at most 10000 characters.

#### Scenario: New project
- **WHEN** anyone posts `{ "key": " web ", "name": "Website" }`
- **THEN** the response is 201 with key `WEB`, name "Website" and an empty description

#### Scenario: Invalid key
- **WHEN** anyone posts a project with key `W` or `1AB`
- **THEN** the response is 400 `{"error":"invalid_key"}` and no project is created

#### Scenario: Key taken
- **WHEN** anyone posts a project with key `WEB` and project `WEB` exists
- **THEN** the response is 409 `{"error":"key_taken"}`

#### Scenario: Missing name
- **WHEN** anyone posts `{ "key": "WEB" }` or a name that is empty after trimming
- **THEN** the response is 400 `{"error":"invalid_request"}`

### Requirement: Editing a project
`PATCH /api/projects/:projectId` with at least one of `name`, `description` and `key` SHALL update the project and respond 200 with it. Names and descriptions SHALL follow the rules for creating. Keys never change: a `key` equal to the current key after trimming and uppercasing SHALL be accepted and ignored, and any other key SHALL be answered 409 `{"error":"key_immutable"}` with nothing changed.

#### Scenario: Rename
- **WHEN** anyone patches project `WEB` with `{ "name": "Public website" }`
- **THEN** the response is 200 with the new name and a later `updatedAt`

#### Scenario: Same key sent back
- **WHEN** anyone patches project `WEB` with `{ "key": "web", "description": "Notes" }`
- **THEN** the response is 200 with key `WEB` and the new description

#### Scenario: Changing the key
- **WHEN** anyone patches project `WEB` with `{ "key": "SITE" }`
- **THEN** the response is 409 `{"error":"key_immutable"}` and the project is unchanged

#### Scenario: Empty body
- **WHEN** anyone patches a project with `{}`
- **THEN** the response is 400 `{"error":"invalid_request"}`

### Requirement: Deleting a project
`DELETE /api/projects/:projectId` SHALL delete the project and all its tasks and respond 204.

#### Scenario: Delete
- **WHEN** anyone deletes project `WEB`, which has two tasks
- **THEN** the response is 204, and both `GET /api/projects/<id>` and `GET /api/tasks/WEB-0001` answer 404
