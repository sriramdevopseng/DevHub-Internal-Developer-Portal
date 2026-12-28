import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "devhub-test-"));
process.env.DEVHUB_DATA_FILE = path.join(tempDir, "services.json");
const { app } = await import("../index.js");
const server = app.listen(0);
const baseUrl = await new Promise(resolve => server.once("listening", () => {
  resolve(`http://127.0.0.1:${server.address().port}`);
}));

test("health endpoint reports the API as available", async () => {
  const response = await fetch(`${baseUrl}/api/health`);
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.status, "ok");
  assert.equal(body.service, "devhub-api");
});

test("service catalog supports list, create, validation, update and delete", async () => {
  const initial = await fetch(`${baseUrl}/api/services`);
  assert.equal(initial.status, 200);
  assert.deepEqual(await initial.json(), []);

  const invalid = await fetch(`${baseUrl}/api/services`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ name: "Missing fields" })
  });
  assert.equal(invalid.status, 400);

  const created = await fetch(`${baseUrl}/api/services`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      name: "Orders API",
      owner: "Platform Team",
      repo: "https://github.com/example/orders-api",
      healthUrl: baseUrl + "/api/health",
      language: "Node.js",
      environment: "Development"
    })
  });
  assert.equal(created.status, 201);
  const service = await created.json();
  assert.equal(service.name, "Orders API");
  assert.ok(service.id);

  const liveCheck = await fetch(`${baseUrl}/api/services/${service.id}/health`);
  const liveResult = await liveCheck.json();
  assert.equal(liveCheck.status, 200);
  assert.equal(liveResult.status, "Healthy");
  assert.equal(liveResult.statusCode, 200);

  const listed = await fetch(`${baseUrl}/api/services`);
  assert.equal((await listed.json()).length, 1);

  const updated = await fetch(`${baseUrl}/api/services/${service.id}`, {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      name: "Orders Platform API",
      owner: "Platform Engineering",
      repo: "https://github.com/example/orders-platform",
      healthUrl: baseUrl + "/api/health",
      language: "TypeScript",
      environment: "Staging",
      description: "Updated service description"
    })
  });
  assert.equal(updated.status, 200);
  const updatedService = await updated.json();
  assert.equal(updatedService.id, service.id);
  assert.equal(updatedService.name, "Orders Platform API");
  assert.equal(updatedService.environment, "Staging");
  assert.equal(updatedService.healthUrl, baseUrl + "/api/health");

  const missingUpdate = await fetch(`${baseUrl}/api/services/not-real`, {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      name: "Missing",
      owner: "Team",
      repo: "https://github.com/example/missing"
    })
  });
  assert.equal(missingUpdate.status, 404);

  const missingHealth = await fetch(`${baseUrl}/api/services/not-real/health`);
  assert.equal(missingHealth.status, 404);

  const deleted = await fetch(`${baseUrl}/api/services/${service.id}`, { method: "DELETE" });
  assert.equal(deleted.status, 204);

  const missing = await fetch(`${baseUrl}/api/services/${service.id}`, { method: "DELETE" });
  assert.equal(missing.status, 404);
});

test("deployment endpoint returns the documented demo feed", async () => {
  const response = await fetch(`${baseUrl}/api/deployments`);
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.length, 3);
});

test.after(async () => {
  await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  await fs.rm(tempDir, { recursive: true, force: true });
});
