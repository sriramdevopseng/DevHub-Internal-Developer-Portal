# DevHub — Internal Developer Portal

A zero-cost, self-hostable Internal Developer Portal prototype for discovering services, viewing ownership and repository metadata, checking API availability, and reviewing example deployment records.

## Zero-cost approach
- Run locally with Node.js and npm.
- No paid API, database, domain, or cloud account is required.
- Service metadata is stored in a local JSON file for this starter version.
- Docker Compose is optional; Docker itself is not required to run the app.
- Deployment to any provider is optional. Keep the project local for a completely free demo.

## Stack
- React + Vite
- Node.js + Express
- JSON file persistence (starter; replace with a database for multi-user production use)
- Node.js built-in test runner
- Docker Compose
- GitHub Actions CI

## Run on Windows 10
1. Install Node.js LTS.
2. Clone this repository.
3. In the repository root, run `npm run setup` to install the root, API and frontend dependencies.
4. Run `npm run dev`.
5. Open `http://localhost:5173`.

The API runs on `http://localhost:4000`. Health endpoint: `http://localhost:4000/api/health`.

## Test
Run the API test suite from the repository root:

```bash
npm test
```

The tests cover the health endpoint, service listing, required-field validation, service creation, deletion, and the sample deployment feed. Tests use a temporary JSON file and do not modify the sample catalog.

## Project structure
```
client/       React frontend
server/       Express API, local JSON data and automated tests
.github/      GitHub Actions workflow
docker-compose.yml
package.json
```

## Current functionality
- Dashboard overview
- Searchable service catalog with environment and service-tier filters
- Export the complete service catalog to Excel-compatible CSV
- Add, edit and delete services
- Service ownership, repository, technology, environment, criticality tier and status metadata\n- Optional live HTTP health checks with response status and latency\n- Run checks individually or check all configured services from the dashboard
- API health endpoint
- Deployment activity feed (sample records)
- Automated API endpoint tests
- GitHub Actions workflow that runs API tests and builds the frontend

## Important
This is a portfolio starter and uses sample services/deployment records. The catalog status field remains demo metadata. A live health check runs only when a trusted health-check URL is configured for that service and the user presses **Check**. The API makes an HTTP GET request with a five-second timeout; configure only endpoints you trust because the API server contacts the supplied URL. Deployment records are sample data and are not connected to a live CI/CD pipeline. The API health endpoint confirms that the API process responds; it does not check the health of registered services. Future enhancements can add real health probes, authentication/RBAC, database persistence and integrations with CI/CD systems.

## API
- `GET /api/health`
- `GET /api/services`
- `POST /api/services`
- `PUT /api/services/:id`
- `DELETE /api/services/:id`
- `GET /api/deployments`\n- `GET /api/services/:id/health`

Use the **Export CSV** action in the dashboard to download the current service catalog. The export includes service metadata and is generated in the browser; it does not upload data to a third party.

## Optional free hosted demo (Vercel + Render)

The repository includes a Render Blueprint at the root and Vercel SPA routing in `client/vercel.json`.

1. In Render, choose **New → Blueprint**, connect this repository and deploy the `render.yaml` blueprint. Copy the resulting API URL (for example, `https://devhub-api.onrender.com`).
2. In Vercel, import this repository and set the project **Root Directory** to `client`.
3. In Vercel project environment variables, add `VITE_API_URL` with the exact Render API URL (no trailing slash), then deploy or redeploy.
4. Verify the API by opening `<your-render-url>/api/health`. It should return JSON with `"status":"ok"`.
5. Open the Vercel deployment URL and confirm the header reports **API Connected**. Add a test service, edit it, refresh, and delete it to verify the round trip.

**Hosting limitation:** Render's free web services may sleep when idle, and this starter stores catalog data in a local JSON file. Data can be lost when the instance restarts or redeploys. This hosted setup is suitable for a portfolio demo, not production or durable multi-user use. The sample deployment feed is illustrative, not connected to a real CI/CD system.
