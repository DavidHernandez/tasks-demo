# data-model Specification

## Purpose

Defines the app's persistent data model, projects and tasks, and the integrity rules the database enforces whatever code path writes to it.

## Requirements

### Requirement: Schema created by one migration
The repository SHALL have a single migration, `0000_initial`. Running it on an empty database SHALL create the `set_updated_at()` trigger function and the tables `projects` and `tasks`, and rolling it back SHALL remove them again.

#### Scenario: Fresh database
- **WHEN** `npm run migrate` runs against an empty database
- **THEN** the `projects` and `tasks` tables exist and a second run reports nothing to apply

#### Scenario: Round trip
- **WHEN** the migration is applied, rolled back and applied again
- **THEN** every step succeeds and the final schema has both tables

### Requirement: Projects table
`projects` SHALL have `id` (uuid primary key, default `gen_random_uuid()`), `key` (text, not null, unique), `name` (text, not null), `description` (text, not null, default `''`), `next_task_number` (integer, not null, default 1), `created_at` and `updated_at` (timestamptz, not null, default `now()`).

#### Scenario: Defaults on insert
- **WHEN** a project is inserted with only a key and a name
- **THEN** it gets a generated id, an empty description, `next_task_number` 1, and `created_at` and `updated_at` set to the current time

### Requirement: Project key format and uniqueness
A project key SHALL match `^[A-Z][A-Z0-9]{1,4}$`: 2 to 5 uppercase letters or digits, starting with a letter. Keys SHALL be unique across all projects.

#### Scenario: Valid keys
- **WHEN** projects are inserted with the keys `WEB`, `A1` and `TASKS`
- **THEN** the inserts succeed

#### Scenario: Invalid keys
- **WHEN** a project is inserted with the key `W`, `web`, `1AB` or `TOOLONG`
- **THEN** the insert is rejected

#### Scenario: Duplicate key
- **WHEN** a project is inserted with a key another project already has
- **THEN** the insert is rejected

### Requirement: Tasks table
`tasks` SHALL have `id` (uuid primary key), `project_id` (uuid, not null, referencing `projects` with `ON DELETE CASCADE`), `number` (integer, not null), `title` (text, not null), `description` (text, not null, default `''`), `status` (text, not null, default `open`), `priority` (text, not null, default `medium`), `due_date` (date, nullable), `created_at` and `updated_at`.

#### Scenario: Defaults on insert
- **WHEN** a task is inserted with only a project, a number and a title
- **THEN** it has an empty description, status `open`, priority `medium` and no due date

### Requirement: Task status and priority values
`status` SHALL be one of `open`, `in-progress`, `blocked`, `done` or `cancelled`. `priority` SHALL be one of `low`, `medium`, `high` or `urgent`.

#### Scenario: Unknown status
- **WHEN** a task is inserted or updated with status `doing`
- **THEN** the write is rejected

#### Scenario: Unknown priority
- **WHEN** a task is inserted or updated with priority `critical`
- **THEN** the write is rejected

### Requirement: Task numbering
Task numbers and `next_task_number` SHALL be at least 1. Each `(project_id, number)` pair SHALL be unique; the same number MAY appear in different projects.

#### Scenario: Duplicate number in a project
- **WHEN** a second task with number 1 is inserted in the same project
- **THEN** the insert is rejected

#### Scenario: Same number in two projects
- **WHEN** tasks with number 1 are inserted in two different projects
- **THEN** both inserts succeed

#### Scenario: Number zero
- **WHEN** a task is inserted with number 0, or a project's `next_task_number` is set to 0
- **THEN** the write is rejected

### Requirement: Deleting a project deletes its tasks
Deleting a project SHALL delete all of its tasks.

#### Scenario: Cascade
- **WHEN** a project with three tasks is deleted
- **THEN** none of its tasks remain

### Requirement: Updated time maintained by a trigger
A `BEFORE UPDATE` trigger on both tables SHALL call `set_updated_at()`, which sets `updated_at` to the current time on every update.

#### Scenario: Task updated
- **WHEN** a task's title is changed
- **THEN** its `updated_at` is later than before and its `created_at` is unchanged

#### Scenario: Project updated
- **WHEN** a project's name is changed
- **THEN** its `updated_at` is later than before
