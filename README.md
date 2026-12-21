# tasks

A small task tracker: projects and their tasks. There is no login; anyone who can reach the
server can read and change everything. It is meant for local development and training.

This is an npm workspaces monorepo:

| Package     | What it is                                                                                                |
| ----------- | --------------------------------------------------------------------------------------------------------- |
| `backend/`  | TypeScript + Express 5 API, Kysely + pg for database access                                               |
| `frontend/` | TypeScript + Vue 3 app built with Vite                                                                    |
| `shared/`   | `@tasks/shared`: TypeScript types used by backend and frontend                                            |
| `ui/`       | `@tasks/ui`: Vue 3 components for task lists, the task page and project lists ([ui/README](ui/README.md)) |

## Prerequisites

- Docker with Compose v2 (`docker compose version`)
- Node.js 22 and npm 10 (to run lint, tests, etc. on the host and for editor tooling)

## First run

```sh
cp .env.example .env   # local defaults work as they are
npm ci                 # host dependencies (editor, lint, tests)
docker compose up      # Postgres, backend and frontend, with hot reload
```

On first start the backend container installs dependencies into its own volumes, so it
takes a minute or two. Then:

- Frontend: <http://localhost:5173> (the web UI; a banner warns when the backend or database
  is down, see [Web UI](#web-ui))
- Backend: <http://localhost:3000/api/health>
- Postgres: `localhost:5432`, databases `tasks_dev` (development) and `tasks_test` (tests)

Apply database migrations to the development database:

```sh
npm run migrate
```

## Daily commands

Run from the repository root:

| Command                 | What it does                                                        |
| ----------------------- | ------------------------------------------------------------------- |
| `npm run dev`           | Same as `docker compose up`: starts the whole stack with hot reload |
| `npm run migrate`       | Applies pending migrations to `DATABASE_URL`                        |
| `npm run seed:dev`      | Adds optional sample data (see [Sample data](#sample-data))         |
| `npm run lint`          | ESLint over all packages                                            |
| `npm run format`        | Rewrites files with Prettier                                        |
| `npm run format:check`  | Fails if any file is not Prettier-formatted                         |
| `npm run typecheck`     | `tsc` for shared and backend, `vue-tsc` for ui and frontend         |
| `npm test`              | Vitest for all packages                                             |
| `npm run package -w ui` | Builds `@tasks/ui` and packs it into `ui/tasks-ui-<version>.tgz`    |

Start the stack in the background and wait until every service is healthy:

```sh
docker compose up -d --wait
docker compose logs -f backend frontend
docker compose down
```

Migrations live in `backend/src/db/migrations/` and are run by Kysely's migrator, which
records applied migrations in the `kysely_migration` table. See [Data model](#data-model)
for the schema and how to add a migration.

## Host or container?

Both work, against the same Postgres:

- **On the host** (`npm run migrate`, `npm test`, `npm run lint`, …) tools read the root
  `.env`, which points at Postgres on `localhost:5432`. Postgres must be running
  (`docker compose up -d postgres --wait` is enough for tests and migrations).
  You can also run the apps on the host instead of in Compose:
  `npm run dev -w backend` and `npm run dev -w frontend` (stop the Compose `backend` and
  `frontend` services first so the ports are free).
- **In the containers**, Compose sets container-specific `DATABASE_URL`,
  `TEST_DATABASE_URL` and `VITE_API_PROXY_TARGET`, which take precedence over `.env`:

  ```sh
  docker compose exec backend npm run migrate
  docker compose exec backend npm test
  ```

Containers keep their `node_modules` in named volumes, separate from the host's. When
`package-lock.json` changes, the containers run `npm ci` on their next start
(`docker compose restart backend frontend`).

Backend tests always use `TEST_DATABASE_URL`, apply migrations to it first, and refuse to run
if it equals `DATABASE_URL`.

## Data model

The schema is created by the migration in `backend/src/db/migrations/` and typed by hand in
`backend/src/db/types.ts`. Both tables use `uuid` primary keys (`gen_random_uuid()`),
`created_at` and `updated_at`; the `set_updated_at()` trigger keeps `updated_at` current.

| Table      | What it holds                                                                                               | Relations              |
| ---------- | ----------------------------------------------------------------------------------------------------------- | ---------------------- |
| `projects` | Key (unique, 2–5 uppercase letters or digits starting with a letter), name, description, `next_task_number` | —                      |
| `tasks`    | Per-project number, title, Markdown description, status, priority, due date (`YYYY-MM-DD` or null)          | → `projects` (cascade) |

- A task's ID (e.g. `WEB-0001`) is derived from the project key and the task number; it is
  never stored.
- Task numbers are unique per project and never reused: creating a task increments
  `projects.next_task_number` in the same transaction.
- Status is one of `open`, `in-progress`, `blocked`, `done`, `cancelled`; priority one of
  `low`, `medium`, `high`, `urgent`. CHECK constraints match the constants in `@tasks/shared`.
- Deleting a project deletes its tasks.

### Adding a migration

1. Add `backend/src/db/migrations/NNNN_description.ts`, numbered after the last file
   (migrations run in name order), exporting `up` and `down`. `down` must undo `up` exactly.
   Migrations take `Kysely<any>` so they never depend on the current types; use the schema
   builder for tables and `sql` for CHECKs, functions and triggers.
2. Update the table interfaces in `backend/src/db/types.ts` (and `@tasks/shared` if an
   enumeration changes).
3. Apply it with `npm run migrate` (or `docker compose exec backend npm run migrate`).
   Never edit a migration that has already been applied anywhere; add a new one instead.

## REST API

All endpoints are under `/api`, take and return JSON, and need no authentication. Errors are
`{ "error": "<code>" }`: `invalid_request` (400, the body isn't valid), `invalid_key` (400),
`key_taken` (409), `key_immutable` (409) and `not_found` (404, also for unknown paths).

| Method | Path                             | Result                                                                       |
| ------ | -------------------------------- | ---------------------------------------------------------------------------- |
| GET    | `/api/health`                    | 200 `{ "status": "ok", "database": "ok" }`, or 503 when the database is down |
| GET    | `/api/projects`                  | Every project, ordered by key                                                |
| POST   | `/api/projects`                  | `{ key, name, description? }` → 201 project                                  |
| GET    | `/api/projects/:projectId`       | The project                                                                  |
| PATCH  | `/api/projects/:projectId`       | `{ name?, description? }` → project; a different `key` gives `key_immutable` |
| DELETE | `/api/projects/:projectId`       | 204; deletes its tasks too                                                   |
| GET    | `/api/projects/:projectId/tasks` | The project's tasks, ordered by number                                       |
| POST   | `/api/projects/:projectId/tasks` | `{ title, description?, status?, priority?, dueDate? }` → 201 task           |
| GET    | `/api/tasks/:taskId`             | The task (`WEB-0001`, any case, padding optional: `web-1`)                   |
| PATCH  | `/api/tasks/:taskId`             | Any of `title`, `description`, `status`, `priority`, `dueDate` → task        |
| DELETE | `/api/tasks/:taskId`             | 204                                                                          |

A project looks like
`{ "id", "key": "WEB", "name", "description", "createdAt", "updatedAt" }` and a task like
`{ "id": "WEB-0001", "number": 1, "projectId", "projectKey": "WEB", "title", "description",
"status": "open", "priority": "medium", "dueDate": null, "createdAt", "updatedAt" }`. New
tasks default to status `open`, priority `medium`, an empty description and no due date.
PATCH ignores unknown fields, so a whole task can be sent back; the last write wins.

```sh
curl -H 'Content-Type: application/json' -d '{"key":"WEB","name":"Website"}' \
  http://localhost:3000/api/projects
curl -H 'Content-Type: application/json' -d '{"title":"Write the README"}' \
  http://localhost:3000/api/projects/<project id>/tasks
curl http://localhost:3000/api/tasks/WEB-0001
```

The backend code lives in `backend/src/`: `projects/` and `tasks/` each have a `routes.ts`
(Express) and a `service.ts` (validation and queries); request bodies are checked with zod in
`validation.ts`.

## Web UI

The web app (`frontend/`) is a Vue 3 app that renders its screens with the
[`@tasks/ui`](ui/README.md) components:

| Route                            | Page                                                                         |
| -------------------------------- | ---------------------------------------------------------------------------- |
| `/projects`                      | Every project, and a "New project" form (the key is suggested from the name) |
| `/projects/:projectId`           | The project: description, edit, delete, its tasks and a "New task" link      |
| `/projects/:projectId/tasks/new` | The task form                                                                |
| `/tasks/:taskId`                 | The task page: fields, edit, delete                                          |

Descriptions are Markdown, rendered safely (raw HTML is shown as text, images aren't loaded).
A banner on every page warns when `GET /api/health` fails.

## Sample data

`npm run seed:dev` adds two sample projects, `WEB` and `APP`, with a few tasks each, to the
database in `DATABASE_URL` (run `npm run migrate` first). Projects whose key already exists
are skipped, so running it twice adds nothing.

## OpenSpec

The specs in `openspec/specs/` describe the app's behaviour. Changes go through OpenSpec
(`openspec/changes/`); see `openspec/config.yaml`.
