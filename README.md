# DevHub — Internal Developer Portal

A zero-cost, self-hostable Internal Developer Portal prototype for discovering services, viewing ownership and repository metadata, checking service health, and reviewing deployment records.

## Zero-cost approach
- Run locally with Node.js and npm.
- No paid API, database, domain, or cloud account is required.
- Service metadata is stored in a local JSON file for this starter version.
- Docker Compose is optional; Docker itself is not required to run the app.
- Deployment to any provider is optional. Keep the project local for a completely free demo.

## Stack
- React + Vite
- Node.js + Express
- JSON file persistence (starter; replace with PostgreSQL/MongoDB later if needed)
- Docker Compose
- GitHub Actions CI

## Run on Windows 10
1. Install Node.js LTS.
2. Clone this repository.
3. In the repository root, run `npm run setup` to install the root, API and frontend dependencies.
4. Run `npm run dev`.
5. Open the Vite URL shown in the terminal (normally http://localhost:5173).

The API runs on http://localhost:4000. Health endpoint: http://localhost:4000/api/health.

## Project structure
```
client/       React frontend
server/       Express API and local JSON data
.github/      GitHub Actions workflow
docker-compose.yml
package.json
```

## Current functionality
- Dashboard overview
- Searchable service catalog
- Add and delete services
- Service ownership, team, repository, environment and status metadata
- API health endpoint
- Deployment activity feed (sample records)

## Important
This is a portfolio starter and uses sample services/deployment records. A service marked healthy is demo metadata, not a live probe of a real production service. Do not present the sample deployment records as real deployments. Future enhancements can add real health probes, authentication/RBAC, database persistence and integrations with CI/CD systems.

## API
- `GET /api/health`
- `GET /api/services`
- `POST /api/services`
- `DELETE /api/services/:id`
- `GET /api/deployments`
