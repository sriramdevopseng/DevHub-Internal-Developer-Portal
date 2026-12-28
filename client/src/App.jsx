import { useEffect, useMemo, useState } from "react";
import { Activity, Boxes, BookOpen, ChevronRight, CircleHelp, Command, Download, ExternalLink, GitBranch, LayoutDashboard, Pencil, Plus, Search, Server, ShieldCheck, Trash2, X, Zap } from "lucide-react";

const API = import.meta.env.VITE_API_URL || "http://localhost:4000";
const initialForm = { name: "", description: "", owner: "", repo: "", healthUrl: "", language: "Node.js", environment: "Development", tier: "Tier 3" };

function App() {
  const [services, setServices] = useState([]);
  const [deployments, setDeployments] = useState([]);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All services");
  const [tierFilter, setTierFilter] = useState("All tiers");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [busy, setBusy] = useState(false);
  const [apiState, setApiState] = useState("Checking");
  const [healthChecks, setHealthChecks] = useState({});
  const [checkingId, setCheckingId] = useState(null);

  async function load() {
    try {
      const [health, serviceRes, deployRes] = await Promise.all([
        fetch(API + "/api/health"), fetch(API + "/api/services"), fetch(API + "/api/deployments")
      ]);
      if (!health.ok || !serviceRes.ok || !deployRes.ok) throw new Error("API unavailable");
      const data = await serviceRes.json();
      setServices(data); setDeployments(await deployRes.json()); setApiState("Connected");
    } catch { setApiState("Offline"); }
  }
  useEffect(() => { load(); }, []);

  const visible = useMemo(() => services.filter(s => {
    const text = [s.name, s.description, s.owner, s.language, s.tier].join(" ").toLowerCase();
    return text.includes(query.toLowerCase()) &&
      (filter === "All services" || s.environment === filter) &&
      (tierFilter === "All tiers" || (s.tier || "Tier 3") === tierFilter);
  }), [services, query, filter, tierFilter]);

  function openCreateForm() {
    setEditingId(null); setForm(initialForm); setShowForm(true);
  }
  function openEditForm(service) {
    setEditingId(service.id);
    setForm({
      name: service.name || "", description: service.description || "",
      owner: service.owner || "", repo: service.repo || "", healthUrl: service.healthUrl || "",
      language: service.language || "Node.js",
      environment: service.environment || "Development",
      tier: service.tier || "Tier 3"
    });
    setShowForm(true);
  }
  async function addService(e) {
    e.preventDefault(); setBusy(true);
    try {
      const url = API + "/api/services" + (editingId ? "/" + encodeURIComponent(editingId) : "");
      const res = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form)
      });
      const body = res.status === 204 ? null : await res.json();
      if (!res.ok) throw new Error(body?.error || "Could not save service");
      if (editingId) setServices(current => current.map(s => s.id === editingId ? body : s));
      else setServices(current => [body, ...current]);
      setForm(initialForm); setEditingId(null); setShowForm(false);
    } catch (err) { alert(err.message + ". Check that the API is running."); }
    finally { setBusy(false); }
  }
  async function removeService(id) {
    if (!confirm("Remove this service from the catalog?")) return;
    try {
      const res = await fetch(API + "/api/services/" + encodeURIComponent(id), { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed");
      setServices(current => current.filter(s => s.id !== id));
    } catch (err) { alert(err.message); }
  }

  async function checkServiceHealth(service) {
    setCheckingId(service.id);
    try {
      const response = await fetch(API + "/api/services/" + encodeURIComponent(service.id) + "/health");
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Health check failed");
      setHealthChecks(current => ({ ...current, [service.id]: result }));
    } catch (error) { alert(error.message); }
    finally { setCheckingId(null); }
  }

  async function checkAllHealth() {
    const configured = services.filter(service => service.healthUrl);
    if (!configured.length) return;
    setCheckingId("all");
    const results = await Promise.all(configured.map(async service => {
      try {
        const response = await fetch(API + "/api/services/" + encodeURIComponent(service.id) + "/health");
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Health check failed");
        return [service.id, result];
      } catch (error) {
        return [service.id, { status: "Unhealthy", error: error.message, checkedAt: new Date().toISOString() }];
      }
    }));
    setHealthChecks(current => ({ ...current, ...Object.fromEntries(results) }));
    setCheckingId(null);
  }

  function exportCatalog() {
    const columns = ["name", "description", "owner", "repo", "language", "environment", "status", "tier"];
    const escapeCell = value => {
      let text = String(value ?? "");
      if (/^[=+@-]/.test(text)) text = "'" + text;
      return '"' + text.replace(/"/g, '""') + '"';
    };
    const csv = [columns.join(","), ...services.map(service => columns.map(key => escapeCell(service[key])).join(","))].join("\r\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "devhub-service-catalog.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  const healthy = services.filter(s => s.status === "Healthy").length;
  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><Command size={21}/></div><span>dev<span className="brand-accent">hub</span></span><small>INTERNAL PLATFORM</small></div>
      <div className="workspace"><div className="workspace-icon">A</div><div><b>Acme Engineering</b><small>Developer workspace</small></div><ChevronRight size={15}/></div>
      <div className="nav-label">WORKSPACE</div>
      <nav><a className="active"><LayoutDashboard size={17}/> Overview</a><a href="#catalog"><Boxes size={17}/> Service catalog <span>{services.length}</span></a><a href="#deployments"><GitBranch size={17}/> Deployments</a><a href="#docs"><BookOpen size={17}/> Documentation</a></nav>
      <div className="nav-label">PLATFORM</div>
      <nav><a href="#health"><Activity size={17}/> Platform health</a><a href="#security"><ShieldCheck size={17}/> Access & security</a></nav>
      <div className="sidebar-bottom"><div className="help-icon"><CircleHelp size={17}/></div><div><b>Need a hand?</b><small>Explore the platform guide</small></div></div>
      <div className="profile"><div className="avatar">SD</div><div><b>Platform Developer</b><small>Local demo workspace</small></div><span className="online-dot"/></div>
    </aside>
    <main className="main">
      <header className="topbar"><div className="crumb">Workspace <ChevronRight size={14}/> <b>Overview</b></div><div className="top-actions"><span className={"api-pill " + (apiState === "Connected" ? "good" : "bad")}><i/> API {apiState}</span><button className="icon-btn" title="Refresh" onClick={load}><Activity size={17}/></button><div className="avatar small">SD</div></div></header>
      <section className="content">
        <div className="welcome"><div><div className="eyebrow"><Zap size={13}/> DEVELOPER EXPERIENCE PLATFORM</div><h1>Your engineering home.</h1><p>A single place to discover services, follow deployments and find what your team needs.</p></div><button className="primary" onClick={openCreateForm}><Plus size={17}/> Register a service</button></div>
        <div className="stats">
          <div className="stat-card"><div className="stat-top"><span>REGISTERED SERVICES</span><Boxes size={17}/></div><strong>{services.length.toString().padStart(2,"0")}</strong><small>Services in your catalog</small></div>
          <div className="stat-card"><div className="stat-top"><span>HEALTHY SERVICES</span><Activity size={17}/></div><strong>{healthy.toString().padStart(2,"0")}</strong><small>{Object.values(healthChecks).filter(item => item.status === "Healthy").length} live checks healthy</small></div>
          <div className="stat-card"><div className="stat-top"><span>DEPLOYMENTS</span><GitBranch size={17}/></div><strong>{deployments.length.toString().padStart(2,"0")}</strong><small>Sample activity records</small></div>
          <div className="stat-card"><div className="stat-top"><span>API STATUS</span><Server size={17}/></div><strong className="status-word">{apiState}</strong><small>Local backend connection</small></div>
        </div>
        <section className="panel" id="catalog">
          <div className="panel-heading"><div><h2>Service catalog</h2><p>Discover and manage your team's software services.</p></div><div className="panel-actions"><button className="secondary" onClick={checkAllHealth} disabled={!services.some(service => service.healthUrl) || checkingId === "all"}><Activity size={15}/>{checkingId === "all" ? "Checking..." : "Check all"}</button><button className="secondary" onClick={exportCatalog} disabled={services.length === 0}><Download size={15}/> Export CSV</button><button className="secondary" onClick={openCreateForm}><Plus size={15}/> Add service</button></div></div>
          <div className="toolbar"><div className="search"><Search size={16}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search services, owners, technologies..."/></div><select value={filter} onChange={e => setFilter(e.target.value)}><option>All services</option><option>Production</option><option>Staging</option><option>Development</option></select><select aria-label="Filter by service tier" value={tierFilter} onChange={e => setTierFilter(e.target.value)}><option>All tiers</option><option>Tier 1</option><option>Tier 2</option><option>Tier 3</option></select></div>
          <div className="table-wrap"><table><thead><tr><th>SERVICE</th><th>OWNER</th><th>TECHNOLOGY</th><th>ENVIRONMENT</th><th>STATUS</th><th>LIVE CHECK</th><th></th></tr></thead><tbody>
            {visible.map(s => <tr key={s.id}><td><div className="service-name"><div className="service-icon"><Boxes size={17}/></div><div><b>{s.name}</b><small>{s.description || "No description"} · {s.tier || "Tier 3"}</small></div></div></td><td>{s.owner}</td><td><span className="tech">{s.language}</span></td><td>{s.environment}</td><td><span className={"status " + s.status.toLowerCase()}><i/>{s.status}</span></td><td>{healthChecks[s.id] ? <span className={"status " + (healthChecks[s.id].status === "Healthy" ? "healthy" : "degraded")}><i/>{healthChecks[s.id].status} · {healthChecks[s.id].responseTimeMs}ms</span> : <span className="muted-check">{s.healthUrl ? "Not checked" : "URL not set"}</span>}</td><td><div className="row-actions"><button disabled={!s.healthUrl || checkingId === s.id} onClick={() => checkServiceHealth(s)} title="Run live health check">{checkingId === s.id ? "…" : "Check"}</button><a href={s.repo} target="_blank" rel="noreferrer" title="Open repository"><ExternalLink size={15}/></a><button onClick={() => openEditForm(s)} title="Edit service"><Pencil size={15}/></button><button onClick={() => removeService(s.id)} title="Remove service"><Trash2 size={15}/></button></div></td></tr>)}
            {visible.length === 0 && <tr><td colSpan="7" className="empty">No matching services. Try another search or register a service.</td></tr>}
          </tbody></table></div>
          <div className="panel-footer">Showing {visible.length} of {services.length} registered services <span>Catalog data stored by the local API</span></div>
        </section>
        <div className="lower-grid">
          <section className="panel" id="deployments"><div className="panel-heading"><div><h2>Recent deployments</h2><p>Latest recorded release activity.</p></div><GitBranch size={18}/></div><div className="deploy-list">{deployments.map(d => <div className="deploy" key={d.id}><div className={"deploy-icon " + d.status.toLowerCase()}><GitBranch size={16}/></div><div className="deploy-info"><b>{d.service}</b><small>{d.version} · {d.environment}</small></div><div className="deploy-meta"><span className={"deploy-status " + d.status.toLowerCase()}>{d.status}</span><small>{d.ago}</small></div></div>)}</div><div className="notice">Demo records only — not connected to a live CI/CD pipeline.</div></section>
          <section className="panel quick-panel" id="docs"><div className="panel-heading"><div><h2>Developer resources</h2><p>Useful starting points for your workflow.</p></div><BookOpen size={18}/></div><a className="resource" href="https://docs.github.com/en" target="_blank" rel="noreferrer"><div className="resource-icon">GH</div><div><b>GitHub documentation</b><small>Repositories, actions and collaboration</small></div><ExternalLink size={15}/></a><a className="resource" href="https://docs.docker.com/" target="_blank" rel="noreferrer"><div className="resource-icon docker">DK</div><div><b>Docker documentation</b><small>Containers and local environments</small></div><ExternalLink size={15}/></a><a className="resource" href="https://kubernetes.io/docs/" target="_blank" rel="noreferrer"><div className="resource-icon kube">K8</div><div><b>Kubernetes documentation</b><small>Workloads and orchestration</small></div><ExternalLink size={15}/></a></section>
        </div>
        <footer>DEVHUB · INTERNAL DEVELOPER PORTAL <span>Built for developer self-service · Zero-cost local edition</span></footer>
      </section>
    </main>
    {showForm && <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && setShowForm(false)}><form className="modal" onSubmit={addService}><div className="modal-head"><div><div className="eyebrow">SERVICE CATALOG</div><h2>{editingId ? "Edit service" : "Register a service"}</h2></div><button type="button" className="icon-btn" onClick={() => { setShowForm(false); setEditingId(null); }}><X size={18}/></button></div><label>Service name *<input required value={form.name} onChange={e => setForm({...form,name:e.target.value})} placeholder="e.g. Orders API"/></label><label>Description<input value={form.description} onChange={e => setForm({...form,description:e.target.value})} placeholder="What does this service do?"/></label><label>Owning team *<input required value={form.owner} onChange={e => setForm({...form,owner:e.target.value})} placeholder="e.g. Platform Engineering"/></label><label>Repository URL *<input required type="url" value={form.repo} onChange={e => setForm({...form,repo:e.target.value})} placeholder="https://github.com/org/repository"/></label><label>Health-check URL (optional)<input type="url" value={form.healthUrl} onChange={e => setForm({...form,healthUrl:e.target.value})} placeholder="https://your-service.example.com/health"/></label><div className="form-row"><label>Technology<select value={form.language} onChange={e => setForm({...form,language:e.target.value})}><option>Node.js</option><option>Python</option><option>Java</option><option>Go</option><option>TypeScript</option><option>Other</option></select></label><label>Environment<select value={form.environment} onChange={e => setForm({...form,environment:e.target.value})}><option>Development</option><option>Staging</option><option>Production</option></select></label></div><label>Service tier<select value={form.tier} onChange={e => setForm({...form,tier:e.target.value})}><option>Tier 1</option><option>Tier 2</option><option>Tier 3</option></select></label><div className="modal-actions"><button type="button" className="secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button><button className="primary" disabled={busy}>{busy ? "Saving..." : editingId ? "Save changes" : "Register service"}</button></div></form></div>}
  </div>;
}
export default App;
