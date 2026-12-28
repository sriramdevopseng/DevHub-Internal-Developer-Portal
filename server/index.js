import express from "express";
import cors from "cors";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import crypto from "node:crypto";

const app = express();
const PORT = process.env.PORT || 4000;
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_FILE = process.env.DEVHUB_DATA_FILE || path.join(__dirname, "data", "services.json");

app.use(cors());
app.use(express.json({ limit: "100kb" }));

async function readServices() {
  try {
    const data = JSON.parse(await fs.readFile(DATA_FILE, "utf8"));
    return Array.isArray(data) ? data : [];
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
}
async function writeServices(services) {
  await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
  await fs.writeFile(DATA_FILE, JSON.stringify(services, null, 2) + "\n");
}
function validServiceInput(body) {
  const { name, owner, repo, healthUrl } = body ?? {};
  if (![name, owner, repo].every(v => typeof v === "string" && v.trim())) {
    return { error: "Name, owner and repository URL are required." };
  }
  try {
    const parsed = new URL(repo);
    if (!["http:", "https:"].includes(parsed.protocol)) return { error: "Repository URL must use HTTP or HTTPS." };
  } catch { return { error: "Repository must be a valid URL." }; }
  if (healthUrl) {
    try {
      const health = new URL(healthUrl);
      if (!["http:", "https:"].includes(health.protocol)) return { error: "Health URL must use HTTP or HTTPS." };
    } catch { return { error: "Health URL must be a valid URL." }; }
  }
  return null;
}

const deployments = [
  { id: "dep-1042", service: "Customer Web App", version: "v1.8.2", environment: "Production", status: "Successful", ago: "Today · 10:42" },
  { id: "dep-1039", service: "Identity API", version: "v2.4.0", environment: "Production", status: "Successful", ago: "Today · 09:18" },
  { id: "dep-1031", service: "Billing Worker", version: "v0.9.5", environment: "Staging", status: "Failed", ago: "Yesterday · 16:30" }
];

app.get("/api/health", (_req, res) => res.json({ status: "ok", service: "devhub-api", timestamp: new Date().toISOString() }));
app.get("/api/services", async (_req, res, next) => {
  try { res.json(await readServices()); } catch (e) { next(e); }
});
app.post("/api/services", async (req, res, next) => {
  try {
    const invalid = validServiceInput(req.body);
    if (invalid) return res.status(400).json(invalid);
    const { name, description, owner, repo, healthUrl, language, environment, tier } = req.body;
    const services = await readServices();
    const service = {
      id: crypto.randomUUID(),
      name: name.trim(),
      description: String(description ?? "").trim(),
      owner: owner.trim(),
      repo: repo.trim(),
      healthUrl: String(healthUrl ?? "").trim(),
      language: String(language ?? "Not specified").trim(),
      environment: String(environment ?? "Development").trim(),
      status: "Unknown",
      tier: String(tier ?? "Tier 3").trim()
    };
    services.unshift(service);
    await writeServices(services);
    res.status(201).json(service);
  } catch (e) { next(e); }
});
app.put("/api/services/:id", async (req, res, next) => {
  try {
    const invalid = validServiceInput(req.body);
    if (invalid) return res.status(400).json(invalid);
    const services = await readServices();
    const index = services.findIndex(s => s.id === req.params.id);
    if (index === -1) return res.status(404).json({ error: "Service not found." });
    const current = services[index];
    const { name, description, owner, repo, healthUrl, language, environment, tier } = req.body;
    const updated = {
      ...current,
      name: name.trim(),
      description: String(description ?? "").trim(),
      owner: owner.trim(),
      repo: repo.trim(),
      healthUrl: healthUrl === undefined ? current.healthUrl ?? "" : String(healthUrl ?? "").trim(),
      language: String(language ?? current.language ?? "Not specified").trim(),
      environment: String(environment ?? current.environment ?? "Development").trim(),
      tier: String(tier ?? current.tier ?? "Tier 3").trim()
    };
    services[index] = updated;
    await writeServices(services);
    res.json(updated);
  } catch (e) { next(e); }
});
app.get("/api/services/:id/health", async (req, res, next) => {
  try {
    const services = await readServices();
    const service = services.find(item => item.id === req.params.id);
    if (!service) return res.status(404).json({ error: "Service not found." });
    if (!service.healthUrl) return res.status(400).json({ error: "Add a health-check URL to this service first." });
    const started = Date.now();
    try {
      const response = await fetch(service.healthUrl, {
        method: "GET",
        signal: AbortSignal.timeout(5000),
        redirect: "manual",
        headers: { "user-agent": "DevHub-Health-Check/1.0" }
      });
      const result = {
        status: response.ok ? "Healthy" : "Unhealthy",
        statusCode: response.status,
        responseTimeMs: Date.now() - started,
        checkedAt: new Date().toISOString()
      };
      return res.json(result);
    } catch (error) {
      return res.json({
        status: "Unhealthy",
        error: error.name === "TimeoutError" || error.name === "AbortError" ? "Health check timed out after 5 seconds." : "Endpoint could not be reached.",
        responseTimeMs: Date.now() - started,
        checkedAt: new Date().toISOString()
      });
    }
  } catch (error) { next(error); }
});
app.delete("/api/services/:id", async (req, res, next) => {
  try {
    const services = await readServices();
    const remaining = services.filter(s => s.id !== req.params.id);
    if (remaining.length === services.length) return res.status(404).json({ error: "Service not found." });
    await writeServices(remaining);
    res.status(204).end();
  } catch (e) { next(e); }
});
app.get("/api/deployments", (_req, res) => res.json(deployments));
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: "Internal server error." });
});

export { app };

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  app.listen(PORT, () => console.log(`DevHub API listening on http://localhost:${PORT}`));
}
