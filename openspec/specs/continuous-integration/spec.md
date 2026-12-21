# continuous-integration Specification

## Purpose

Defines the GitHub Actions pipeline for the `main` branch: when it runs and the checks it runs.

## Requirements

### Requirement: Single CI workflow
The repository SHALL define its CI in one GitHub Actions workflow file, `.github/workflows/ci.yml`, with a single tests job. Every action it uses SHALL be pinned to a major version tag, and the workflow SHALL pass `actionlint` without findings.

#### Scenario: One workflow file
- **WHEN** someone lists `.github/workflows/`
- **THEN** it contains only `ci.yml`

#### Scenario: Lint the workflow
- **WHEN** `actionlint` runs in the repository root
- **THEN** it reports no findings

### Requirement: Runs only for main
The workflow SHALL run on pushes to `main` and on a manual run (`workflow_dispatch`) for `main`. It SHALL NOT run for pushes to other branches, for tags or for pull requests, and a manual run started for any other ref SHALL run no jobs.

#### Scenario: Push to main
- **WHEN** a commit is pushed to `main`
- **THEN** the workflow runs

#### Scenario: Push to another branch or a tag
- **WHEN** a commit is pushed to a branch other than `main`, or a tag is pushed
- **THEN** the workflow does not run

#### Scenario: Pull request
- **WHEN** a pull request is opened or updated
- **THEN** the workflow does not run

#### Scenario: Manual run on another branch
- **WHEN** someone starts the workflow manually for a branch other than `main`
- **THEN** no job runs

### Requirement: Newer runs cancel older ones
A new run of the workflow for `main` SHALL cancel any run of it for `main` still in progress.

#### Scenario: Two pushes in quick succession
- **WHEN** a second commit is pushed to `main` while the run for the first is still in progress
- **THEN** the first run is cancelled and the second run continues

### Requirement: Tests job runs every check
The tests job SHALL install dependencies with `npm ci` on Node 22 and run `npm run lint`, `npm run format:check`, `npm run typecheck` and `npm run test`, against a Postgres 17 service. The job SHALL fail when any of them fails.

#### Scenario: All checks pass
- **WHEN** lint, format check, typecheck and all tests pass
- **THEN** the tests job succeeds

#### Scenario: A check fails
- **WHEN** any of lint, format check, typecheck or a test fails
- **THEN** the tests job fails and the workflow run is marked failed

### Requirement: Test configuration without secrets
The tests job SHALL point `DATABASE_URL` and `TEST_DATABASE_URL` at the Postgres service, as two different databases. It SHALL NOT read any repository or organization secret, and the workflow's token permissions SHALL be no more than `contents: read`.

#### Scenario: Fresh repository settings
- **WHEN** the workflow runs in a repository with no Actions secrets configured
- **THEN** the tests job has all the configuration it needs and runs the tests
