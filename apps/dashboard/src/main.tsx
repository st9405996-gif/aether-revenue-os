import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";

type ApiState =
  | { status: "checking" }
  | { status: "connected"; email: string }
  | { status: "access_required" }
  | { status: "not_configured" }
  | { status: "unavailable" };

function App() {
  const [api, setApi] = useState<ApiState>({ status: "checking" });

  useEffect(() => {
    const controller = new AbortController();

    async function checkApi() {
      try {
        const response = await fetch("/api/me", {
          method: "GET",
          credentials: "same-origin",
          headers: { Accept: "application/json" },
          signal: controller.signal
        });

        if (response.status === 401 || response.status === 403) {
          setApi({ status: "access_required" });
          return;
        }
        if (response.status === 503) {
          setApi({ status: "not_configured" });
          return;
        }
        if (!response.ok) {
          setApi({ status: "unavailable" });
          return;
        }

        const data = (await response.json()) as { email?: unknown };
        if (typeof data.email !== "string" || !data.email) {
          setApi({ status: "unavailable" });
          return;
        }
        setApi({ status: "connected", email: data.email });
      } catch {
        if (!controller.signal.aborted) setApi({ status: "unavailable" });
      }
    }

    void checkApi();
    return () => controller.abort();
  }, []);

  const statusLabel = {
    checking: "Checking API",
    connected: "API connected",
    access_required: "Access required",
    not_configured: "Setup incomplete",
    unavailable: "API unavailable"
  }[api.status];

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">AETHER <span>REVENUE OS</span></div>
        <nav aria-label="Main navigation">
          <a className="active" href="#overview">Overview</a>
          <a href="#leads">Lead Discovery</a>
          <a href="#crm">CRM</a>
          <a href="#research">AI Research</a>
          <a href="#email">Email Studio</a>
          <a href="#campaigns">Campaigns</a>
          <a href="#social">Social Studio</a>
          <a href="#calendar">Content Calendar</a>
          <a href="#analytics">Analytics</a>
          <a href="#approvals">Approvals</a>
          <a href="#activity">Activity Logs</a>
          <a href="#integrations">Integrations</a>
          <a href="#settings">Settings</a>
        </nav>
        <div className="sidebar-foot">Private workspace · Internal use</div>
      </aside>
      <main className="main">
        <header className="topbar">
          <div>
            <div className="eyebrow">AETHER-TRADE / REVENUE OPERATIONS</div>
            <h1>Overview</h1>
          </div>
          <div className={`status status-${api.status}`} role="status" aria-live="polite">
            <i /> {statusLabel}
          </div>
        </header>
        {api.status === "connected" && (
          <p className="identity">Signed in as {api.email}</p>
        )}
        {api.status === "access_required" && (
          <section className="notice notice-warning">
            <strong>Authentication required</strong>
            <p>Cloudflare Access did not provide a valid session for this account. Check the Access application and its email allowlist.</p>
          </section>
        )}
        {api.status === "not_configured" && (
          <section className="notice notice-warning">
            <strong>API authentication is not configured</strong>
            <p>The API is intentionally failing closed. Configure the Access team domain, audience and approved email allowlist before enabling dashboard access.</p>
          </section>
        )}
        {api.status === "unavailable" && (
          <section className="notice notice-warning">
            <strong>API connection unavailable</strong>
            <p>The dashboard could not reach its same-origin API. This is expected until the dashboard and API are deployed behind the same private application boundary.</p>
          </section>
        )}
        <section className="notice">
          <strong>Workspace foundation</strong>
          <p>Dashboard and API connection checks are in place. Integrations and external actions remain disabled until authentication, approvals and runtime checks are configured.</p>
        </section>
        <section className="grid">
          <article className="panel metric"><span>Leads</span><b>—</b><small>Awaiting CRM module</small></article>
          <article className="panel metric"><span>Pending approvals</span><b>—</b><small>Approval API foundation added</small></article>
          <article className="panel metric"><span>Email activity</span><b>—</b><small>Mailflare adapter not activated</small></article>
          <article className="panel metric"><span>Social posts</span><b>—</b><small>Publishing disabled</small></article>
        </section>
        <section className="panel roadmap">
          <div className="section-head"><div><div className="eyebrow">IMPLEMENTATION</div><h2>Build sequence</h2></div><span className="tag">Phase 1</span></div>
          <ol>
            <li><span className="done">01</span><div><b>Repository foundation</b><small>Workspace, dashboard shell and API Worker structure</small></div></li>
            <li><span className="done">02</span><div><b>API identity check</b><small>Dashboard now checks the authenticated API identity</small></div></li>
            <li><span>03</span><div><b>Database and audit trail</b><small>Dedicated D1 migrations, approvals and idempotency</small></div></li>
            <li><span>04</span><div><b>Integration adapters</b><small>Mailflare and AI services, after safe runtime verification</small></div></li>
          </ol>
        </section>
      </main>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
