# service-health Specification

## Purpose

Lets developers and the frontend check whether the backend is running and can reach its database.

## Requirements

### Requirement: Health endpoint
The backend SHALL expose `GET /api/health`, which returns JSON with an overall `status` and a `database` status, using the response type from the shared package.

#### Scenario: Everything up
- **WHEN** anyone requests `GET /api/health` and the database answers a trivial query
- **THEN** the response is HTTP 200 with body `{"status":"ok","database":"ok"}`

#### Scenario: Database unreachable
- **WHEN** anyone requests `GET /api/health` and the database query fails or times out
- **THEN** the response is HTTP 503 with body `{"status":"error","database":"error"}` and no connection details or error messages in the body

### Requirement: Frontend health banner
The frontend SHALL request the health endpoint through the same origin (the dev server proxies `/api` to the backend) when the app loads and show a warning banner on every page when the backend or database is unavailable. When both are up, it SHALL show no banner.

#### Scenario: Backend healthy
- **WHEN** the app loads and the health endpoint returns 200
- **THEN** no health banner is shown

#### Scenario: Backend down
- **WHEN** the app loads and the health request fails or returns 503
- **THEN** a banner says that the backend is unavailable instead of failing silently
