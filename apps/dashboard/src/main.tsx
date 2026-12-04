import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";
import { Markets } from "./Markets";
import { AiStudio } from "./AiStudio";
import { Workspaces } from "./Workspaces";
import { AutomationWorkspace } from "./AutomationWorkspace";

type Role = "owner" | "admin" | "operator" | "viewer";
type Identity = { email: string; role: Role };
type ApiState =
  | { status: "checking" }
  | { status: "connected"; identity: Identity }
  | { status: "access_required" }
  | { status: "not_configured" }
  | { status: "unavailable" };
type Resource = "companies" | "contacts" | "leads" | "deals" | "activities" | "tasks";
type Row = Record<string, string | number | null>;
type FormKind = "companies" | "contacts" | "leads" | "deals" | "tasks";

const resourceLabels: Record<Resource, string> = {
  companies: "Companies", contacts: "Contacts", leads: "Leads",
  deals: "Deals", activities: "Activities", tasks: "Tasks"
};

const formFields: Record<FormKind, { name: string; label: string; type?: string; required?: boolean }[]> = {
  companies: [
    { name: "name", label: "Company name", required: true },
    { name: "website", label: "Website" }, { name: "domain", label: "Domain" },
    { name: "country_code", label: "Country code (e.g. AE, GB, US)" },
    { name: "office_location", label: "Office location / city" },
    { name: "market", label: "Market (UAE, UK, USA)" },
    { name: "industry", label: "Industry" }, { name: "employee_range", label: "Employee range" },
    { name: "notes", label: "Notes" }
  ],
  contacts: [
    { name: "first_name", label: "First name", required: true },
    { name: "last_name", label: "Last name" }, { name: "company_id", label: "Company ID (optional)" },
    { name: "job_title", label: "Job title" }, { name: "email", label: "Email", type: "email" },
    { name: "phone", label: "Phone" }, { name: "linkedin_url", label: "LinkedIn URL" }
  ],
  leads: [
    { name: "title", label: "Lead title", required: true },
    { name: "company_id", label: "Company ID (optional)" },
    { name: "contact_id", label: "Contact ID (optional)" },
    { name: "market", label: "Market (UAE, UK, USA)" },
    { name: "source", label: "Public source URL", required: true }, { name: "fit_score", label: "Fit score (0–100)", type: "number" },
    { name: "fit_reason", label: "Fit reason" }, { name: "next_step", label: "Next step" }
  ],
  deals: [
    { name: "name", label: "Deal name", required: true },
    { name: "company_id", label: "Company ID (optional)" },
    { name: "stage", label: "Stage (prospecting, qualification, proposal, negotiation, won, lost)" },
    { name: "amount_minor", label: "Amount in minor currency units", type: "number" },
    { name: "currency", label: "Currency (3-letter code)" },
    { name: "probability", label: "Probability (0–100)", type: "number" },
    { name: "expected_close_date", label: "Expected close date", type: "date" }
  ],
  tasks: [
    { name: "title", label: "Task title", required: true },
    { name: "description", label: "Description" },
    { name: "priority", label: "Priority (low, normal, high)" },
    { name: "due_at", label: "Due date", type: "date" }
  ]
};

function App() {
  const [api, setApi] = useState<ApiState>({ status: "checking" });
  const [activeSection, setActiveSection] = useState<"overview" | "crm" | "markets" | "ai" | "prospecting" | "email" | "campaigns" | "social" | "calendar" | "analytics" | "approvals" | "activity" | "integrations" | "settings" | "automation">("overview");
  const [resource, setResource] = useState<Resource>("companies");
  const [records, setRecords] = useState<Partial<Record<Resource, Row[]>>>({});
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [formKind, setFormKind] = useState<FormKind | null>(null);
  const [formValues, setFormValues] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [overviewMetrics, setOverviewMetrics] = useState<Record<string, number>>({});

  useEffect(() => {
    const controller = new AbortController();
    async function checkApi() {
      try {
        const response = await fetch("/api/me", {
          credentials: "same-origin",
          headers: { Accept: "application/json" },
          signal: controller.signal
        });
        if (response.status === 401 || response.status === 403) {
          setApi({ status: "access_required" }); return;
        }
        if (response.status === 503) { setApi({ status: "not_configured" }); return; }
        if (!response.ok) { setApi({ status: "unavailable" }); return; }
        const data = await response.json() as Partial<Identity>;
        if (typeof data.email !== "string" || !data.email || typeof data.role !== "string") {
          setApi({ status: "unavailable" }); return;
        }
        setApi({ status: "connected", identity: { email: data.email, role: data.role as Role } });
      } catch {
        if (!controller.signal.aborted) setApi({ status: "unavailable" });
      }
    }
    void checkApi();
    return () => controller.abort();
  }, []);

  async function loadResource(selected: Resource) {
    setLoading(true); setLoadError("");
    try {
      const response = await fetch(`/api/crm/${selected}?limit=100`, {
        credentials: "same-origin", headers: { Accept: "application/json" }
      });
      const data = await response.json() as Record<string, unknown>;
      if (!response.ok) throw new Error(typeof data.error === "string" ? data.error : "Could not load CRM records.");
      const rows = data[selected];
      setRecords((current) => ({ ...current, [selected]: Array.isArray(rows) ? rows as Row[] : [] }));
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Could not load CRM records.");
    } finally { setLoading(false); }
  }

  useEffect(() => {
    if (api.status === "connected" && activeSection === "crm") void loadResource(resource);
  }, [api.status, activeSection, resource]);

  const canWrite = api.status === "connected" && api.identity.role !== "viewer";
  const statusLabel = useMemo(() => ({
    checking: "Checking API", connected: "API connected", access_required: "Access required",
    not_configured: "Setup incomplete", unavailable: "API unavailable"
  }[api.status]), [api.status]);

  useEffect(() => {
    if (api.status !== "connected") return;
    const controller = new AbortController();
    fetch("/api/analytics", { credentials: "same-origin", headers: { Accept: "application/json" }, signal: controller.signal })
      .then(async (response) => {
        const data = await response.json() as { metrics?: Record<string, number> };
        if (response.ok && data.metrics) setOverviewMetrics(data.metrics);
      }).catch(() => undefined);
    return () => controller.abort();
  }, [api.status]);

  function openForm(kind: FormKind) {
    setFormKind(kind); setFormValues({}); setNotice(""); setLoadError("");
  }

  async function submitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!formKind || !canWrite) return;
    setSaving(true); setNotice(""); setLoadError("");
    const payload: Record<string, string | number> = {};
    for (const [key, value] of Object.entries(formValues)) {
      if (!value.trim()) continue;
      payload[key] = ["fit_score", "amount_minor", "probability"].includes(key) ? Number(value) : value.trim();
    }
    try {
      const response = await fetch(`/api/crm/${formKind}`, {
        method: "POST", credentials: "same-origin",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error || "Record could not be created.");
      setFormKind(null); setFormValues({});
      setNotice(`${resourceLabels[formKind]} record created. Audit event recorded.`);
      if (resource === formKind) await loadResource(resource);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Record could not be created.");
    } finally { setSaving(false); }
  }

  const rows = records[resource] ?? [];
  const columns = rows.length ? Object.keys(rows[0]).filter((key) =>
    !["created_by", "updated_at", "archived_at", "notes", "description", "fit_reason", "next_step", "loss_reason"].includes(key)
  ).slice(0, 7) : [];

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">AETHER <span>REVENUE OS</span></div>
        <nav aria-label="Main navigation">
          <a className={activeSection === "overview" ? "active" : ""} href="#overview" onClick={() => setActiveSection("overview")}>Overview</a>
          <a href="#prospecting" className={activeSection === "prospecting" ? "active" : ""} onClick={() => setActiveSection("prospecting")}>Company Discovery</a>
          <a href="#leads" onClick={() => { setActiveSection("crm"); setResource("leads"); }}>Lead Discovery / CRM</a>
          <a className={activeSection === "markets" ? "active" : ""} href="#markets" onClick={() => setActiveSection("markets")}>Markets & Locations</a>
          <a className={activeSection === "crm" ? "active" : ""} href="#crm" onClick={() => setActiveSection("crm")}>CRM</a>
          <a className={activeSection === "ai" ? "active" : ""} href="#research" onClick={() => setActiveSection("ai")}>AI Research & Drafts</a><a className={activeSection === "email" ? "active" : ""} href="#email" onClick={() => setActiveSection("email")}>Email Studio</a>
          <a className={activeSection === "campaigns" ? "active" : ""} href="#campaigns" onClick={() => setActiveSection("campaigns")}>Campaigns</a>
          <a className={activeSection === "social" ? "active" : ""} href="#social" onClick={() => setActiveSection("social")}>Social Studio</a>
          <a className={activeSection === "calendar" ? "active" : ""} href="#calendar" onClick={() => setActiveSection("calendar")}>Content Calendar</a>
          <a className={activeSection === "analytics" ? "active" : ""} href="#analytics" onClick={() => setActiveSection("analytics")}>Analytics</a>
          <a className={activeSection === "approvals" ? "active" : ""} href="#approvals" onClick={() => setActiveSection("approvals")}>Approvals</a>
          <a className={activeSection === "activity" ? "active" : ""} href="#activity" onClick={() => setActiveSection("activity")}>Activity Logs</a>
          <a className={activeSection === "integrations" ? "active" : ""} href="#integrations" onClick={() => setActiveSection("integrations")}>Integrations</a>
          <a className={activeSection === "settings" ? "active" : ""} href="#settings" onClick={() => setActiveSection("settings")}>Settings</a>
          <a className={activeSection === "automation" ? "active" : ""} href="#automation" onClick={() => setActiveSection("automation")}>Automation & Safety</a>
        </nav>
        <div className="sidebar-foot">Private workspace · Internal use</div>
      </aside>
      <main className="main">
        <header className="topbar">
          <div><div className="eyebrow">AETHER-TRADE / REVENUE OPERATIONS</div><h1>{activeSection === "overview" ? "Overview" : activeSection === "markets" ? "Markets & Locations" : activeSection === "ai" ? "AI Research & Draft Studio" : activeSection === "crm" ? "CRM workspace" : activeSection === "automation" ? "Automation & Safety" : activeSection.charAt(0).toUpperCase()+activeSection.slice(1)}</h1></div>
          <div className={`status status-${api.status}`} role="status" aria-live="polite"><i /> {statusLabel}</div>
        </header>
        {api.status === "connected" && <p className="identity">Signed in as {api.identity.email} · Role: <b>{api.identity.role}</b></p>}
        {api.status === "access_required" && <section className="notice notice-warning"><strong>Authentication required</strong><p>Cloudflare Access did not provide a valid session for this account. Check the Access application and its email allowlist.</p></section>}
        {api.status === "not_configured" && <section className="notice notice-warning"><strong>Setup incomplete</strong><p>The API is intentionally failing closed. Configure Access, the owner identity and database migrations before enabling dashboard access.</p></section>}
        {api.status === "unavailable" && <section className="notice notice-warning"><strong>API connection unavailable</strong><p>The dashboard could not reach its same-origin API. Runtime deployment and routing are not configured yet.</p></section>}

        {activeSection === "overview" && <>
          <section className="notice"><strong>Private Revenue OS workspace</strong><p>CRM, market targeting and AI-assisted drafts are available. Lead sourcing is manual until a public company-data provider is connected. Email sending and social publishing remain disabled until integrations are verified and explicitly enabled.</p></section>
          <section className="grid">
            <article className="panel metric"><span>Companies</span><b>{overviewMetrics.companies ?? "—"}</b><small>Live D1 records</small></article>
            <article className="panel metric"><span>Leads</span><b>{overviewMetrics.leads ?? "—"}</b><small>Source-backed records</small></article>
            <article className="panel metric"><span>Email drafts</span><b>{overviewMetrics.email_drafts ?? "—"}</b><small>Stored drafts</small></article>
            <article className="panel metric"><span>Pending approvals</span><b>{overviewMetrics.pending_approvals ?? "—"}</b><small>Awaiting review</small></article>
            <article className="panel metric"><span>Approved messages</span><b>{overviewMetrics.approved_messages ?? "—"}</b><small>Not yet sent</small></article>
            <article className="panel metric"><span>Sent messages</span><b>{overviewMetrics.sent_messages ?? "—"}</b><small>Accepted by provider</small></article>
            <article className="panel metric"><span>Active campaigns</span><b>{overviewMetrics.active_campaigns ?? "—"}</b><small>Live D1 records</small></article>
            <article className="panel metric"><span>Scheduled posts</span><b>{overviewMetrics.scheduled_posts ?? "—"}</b><small>Not published automatically</small></article>
          </section>
          <section className="panel roadmap">
            <div className="section-head"><div><div className="eyebrow">RELEASE STATUS</div><h2>Operational guardrails</h2></div><span className="tag">Human-controlled</span></div>
            <ol>
              <li><span className="done">01</span><div><b>Private access and isolated infrastructure</b><small>Dedicated Worker, D1 and Cloudflare Access</small></div></li>
              <li><span className="done">02</span><div><b>CRM and multi-market settings</b><small>Company, contact, lead and quota records</small></div></li>
              <li><span className="done">03</span><div><b>AETHER Business Brain</b><small>Business-aware AI drafting with claim restrictions</small></div></li>
              <li><span>04</span><div><b>External integrations</b><small>Mailflare runtime verification and public lead-data source still pending</small></div></li>
            </ol>
          </section>
        </>}
        
        {activeSection === "markets" && <Markets canManage={api.status === "connected" && ["owner", "admin"].includes(api.identity.role)} />}

        {activeSection === "automation" && api.status === "connected" && <AutomationWorkspace role={api.identity.role} />}

        {activeSection === "ai" && <AiStudio canUse={api.status === "connected" && api.identity.role !== "viewer"} />}

        {["prospecting","email","campaigns","social","calendar","analytics","approvals","activity","integrations","settings"].includes(activeSection) && api.status === "connected" && <Workspaces section={activeSection as "prospecting" | "email" | "campaigns" | "social" | "calendar" | "analytics" | "approvals" | "activity" | "integrations" | "settings"} role={api.identity.role} />}

        {activeSection === "crm" && <section className="panel crm-panel">
          <div className="section-head crm-heading">
            <div><div className="eyebrow">CUSTOMER RELATIONSHIP MANAGEMENT</div><h2>{resourceLabels[resource]}</h2></div>
            {canWrite && resource !== "activities" && <button className="primary-button" onClick={() => openForm(resource as FormKind)}>+ Add {resource.slice(0, -1)}</button>}
          </div>
          {resource === "leads" && <p className="muted-note">Source-backed lead register: add companies found through verified public sources and include the exact source URL. Automated public-web discovery is not connected yet; duplicate company domains are blocked.</p>}
          <div className="resource-tabs">
            {(Object.keys(resourceLabels) as Resource[]).map((key) => <button key={key} className={resource === key ? "selected" : ""} onClick={() => { setResource(key); setNotice(""); setLoadError(""); }}>{resourceLabels[key]}</button>)}
          </div>
          {notice && <p className="success-message" role="status">{notice}</p>}
          {loadError && <p className="error-message" role="alert">{loadError}</p>}
          {api.status !== "connected" && <p className="empty-state">Connect and authenticate the API to load CRM records.</p>}
          {api.status === "connected" && loading && <p className="empty-state">Loading {resourceLabels[resource].toLowerCase()}…</p>}
          {api.status === "connected" && !loading && !loadError && rows.length === 0 && <p className="empty-state">No {resourceLabels[resource].toLowerCase()} yet. Create the first record when database setup is complete.</p>}
          {api.status === "connected" && !loading && rows.length > 0 && <div className="table-wrap"><table><thead><tr>{columns.map((column) => <th key={column}>{column.replaceAll("_", " ")}</th>)}</tr></thead><tbody>{rows.map((row, index) => <tr key={String(row.id ?? index)}>{columns.map((column) => <td key={column}>{row[column] === null || row[column] === undefined ? "—" : String(row[column])}</td>)}</tr>)}</tbody></table></div>}
          <div className="crm-foot"><span>{rows.length} loaded · Maximum 100 per resource</span><button className="secondary-button" onClick={() => void loadResource(resource)} disabled={loading || api.status !== "connected"}>Refresh</button></div>
          {api.status === "connected" && api.identity.role === "viewer" && <p className="muted-note">Viewer access is read-only. An owner or admin must grant a write-capable role.</p>}
        </section>}

        {formKind && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) setFormKind(null); }}>
          <section className="form-modal" role="dialog" aria-modal="true" aria-labelledby="form-title">
            <div className="section-head"><div><div className="eyebrow">NEW CRM RECORD</div><h2 id="form-title">Add {resourceLabels[formKind].slice(0, -1)}</h2></div><button className="close-button" onClick={() => setFormKind(null)} disabled={saving}>×</button></div>
            <form onSubmit={submitForm}>
              {formFields[formKind].map((field) => <label className="field" key={field.name}>{field.label}{field.type === "number" ? <input type="number" min="0" max={field.name === "fit_score" || field.name === "probability" ? "100" : undefined} value={formValues[field.name] ?? ""} required={field.required} onChange={(event) => setFormValues((current) => ({ ...current, [field.name]: event.target.value }))} /> : <input type={field.type ?? "text"} value={formValues[field.name] ?? ""} required={field.required} onChange={(event) => setFormValues((current) => ({ ...current, [field.name]: event.target.value }))} />}</label>)}
              <div className="form-actions"><button type="button" className="secondary-button" onClick={() => setFormKind(null)} disabled={saving}>Cancel</button><button type="submit" className="primary-button" disabled={saving}>{saving ? "Saving…" : "Create record"}</button></div>
            </form>
          </section>
        </div>}
      </main>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
