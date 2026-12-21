# dev-environment Specification

## Purpose

Defines how a developer runs the tasks app locally and checks their code: the npm workspaces layout, the Compose-based environment, configuration, database migrations, the test database, and the quality commands.

## Requirements

### Requirement: Workspace layout
The repository SHALL be an npm workspaces monorepo with the packages `shared` (types used by backend and frontend), `backend` (Express 5, Kysely, pg, zod), `ui` (`@tasks/ui`, Vue 3 components) and `frontend` (Vue 3, Vite, vue-router).

#### Scenario: Type change propagates
- **WHEN** a field is removed from a shared type that the backend and frontend use
- **THEN** `npm run typecheck` fails in both packages

### Requirement: One-command local environment
Running `docker compose up` from the repository root SHALL start Postgres 17, the backend (with `tsx watch`) and the frontend (Vite), with the backend and frontend reloading automatically when source files on the host change. The backend SHALL start only after Postgres reports it is ready.

#### Scenario: Fresh start
- **WHEN** a developer with Docker and Node.js 22 clones the repo, copies `.env.example` to `.env` and runs `docker compose up`
- **THEN** Postgres, the backend and the frontend start, the frontend is reachable on `http://localhost:5173` and the backend on `http://localhost:3000`

#### Scenario: Hot reload
- **WHEN** a backend or frontend source file is edited while the environment is running
- **THEN** the change takes effect without rebuilding or restarting the container

### Requirement: Configuration through environment variables
All runtime configuration SHALL come from environment variables, documented with safe local defaults in `.env.example`, and real `.env` files SHALL NOT be committed. The backend SHALL read `DATABASE_URL` (required) and `PORT` (default 3000); tests SHALL read `TEST_DATABASE_URL`; the frontend dev server SHALL read `VITE_API_PROXY_TARGET`, the backend it proxies `/api` to.

#### Scenario: Documented variables
- **WHEN** a developer opens `.env.example`
- **THEN** it lists every variable the backend, frontend, tests and Compose file read, with a comment and a local default

#### Scenario: Missing required variable
- **WHEN** the backend starts without `DATABASE_URL`
- **THEN** it exits with an error message naming the missing variable

### Requirement: Database migrations command
The repository SHALL provide `npm run migrate`, which applies all pending migrations to the database in `DATABASE_URL`. Running it again with nothing pending SHALL succeed without changes.

#### Scenario: Apply pending migrations
- **WHEN** a developer runs `npm run migrate` against an empty database
- **THEN** the `0000_initial` migration is applied and recorded so it is not applied again

#### Scenario: Migrations in the container
- **WHEN** a developer runs `docker compose exec backend npm run migrate`
- **THEN** migrations are applied to the Compose development database

### Requirement: Separate test database
Postgres in the local environment SHALL provide a test database separate from the development database. Backend tests SHALL run against `TEST_DATABASE_URL` with migrations applied, and SHALL refuse to run when it is missing or equal to `DATABASE_URL`.

#### Scenario: Test database exists
- **WHEN** the Compose Postgres volume is created for the first time
- **THEN** both the development database and the test database exist

#### Scenario: Tests use the test database
- **WHEN** `npm test` runs backend tests that touch the database
- **THEN** they connect using `TEST_DATABASE_URL`, migrations are applied to it before the tests, and the development database is unchanged

#### Scenario: Same database configured twice
- **WHEN** `npm test` runs with `TEST_DATABASE_URL` equal to `DATABASE_URL`
- **THEN** the backend tests fail with an error before touching the database

### Requirement: Quality commands
The repository root SHALL provide `npm run lint`, `npm run format:check`, `npm run typecheck` and `npm test`, each covering every workspace package (`shared`, `backend`, `frontend` and `ui`) and exiting non-zero on any failure.

#### Scenario: Clean repository passes
- **WHEN** the four commands run on the freshly set-up repository
- **THEN** each exits with status 0

#### Scenario: Lint error fails
- **WHEN** a file in any package contains a lint error
- **THEN** `npm run lint` exits non-zero and names the file

#### Scenario: Formatting drift fails
- **WHEN** a file is not formatted according to the project's formatter settings
- **THEN** `npm run format:check` exits non-zero, and `npm run format` rewrites it

#### Scenario: UI package checked
- **WHEN** a component in `ui/` has a type error or a failing test
- **THEN** `npm run typecheck` or `npm test` exits non-zero

### Requirement: UI package used from source in the workspace
Inside the repository, the web app SHALL use the `@tasks/ui` source directly. Development, type checking and tests SHALL work from a clean checkout without building the package first, and a change to the package SHALL show up in the running web app with hot reload.

#### Scenario: Clean checkout
- **WHEN** `npm ci` runs on a clean checkout and is followed by `npm run typecheck` and `npm test`
- **THEN** both pass without `ui/dist` existing

#### Scenario: Type change reaches the web app
- **WHEN** a prop that the web app passes is removed from a `@tasks/ui` component
- **THEN** `npm run typecheck` fails in the frontend
