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
    const { name, description, owner, repo, language, environment, tier } = req.body ?? {};
    if (![name, owner, repo].every(v => typeof v === "string" && v.trim())) {
      return res.status(400).json({ error: "Name, owner and repository URL are required." });
    }
    let parsed;
    try { parsed = new URL(repo); } catch { return res.status(400).json({ error: "Repository must be a valid URL." }); }
    if (!["http:", "https:"].includes(parsed.protocol)) return res.status(400).json({ error: "Repository URL must use HTTP or HTTPS." });
    const services = await readServices();
    const service = {
      id: crypto.randomUUID(),
      name: name.trim(),
      description: String(description ?? "").trim(),
      owner: owner.trim(),
      repo: repo.trim(),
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
