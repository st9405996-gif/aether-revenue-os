import React from "react";
import { createRoot } from "react-dom/client";
import "./style.css";

function App() {
  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">AETHER <span>REVENUE OS</span></div>
        <nav>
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
          <div><div className="eyebrow">AETHER-TRADE / REVENUE OPERATIONS</div><h1>Overview</h1></div>
          <div className="status"><i /> Foundation mode</div>
        </header>
        <section className="notice">
          <strong>Workspace foundation</strong>
          <p>Dashboard shell is in place. Integrations and external actions remain disabled until authentication, approvals and runtime checks are configured.</p>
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
            <li><span>02</span><div><b>Private authentication</b><small>Cloudflare Access JWT validation and explicit allowlist</small></div></li>
            <li><span>03</span><div><b>Database and audit trail</b><small>Dedicated D1 migrations, approvals and idempotency</small></div></li>
            <li><span>04</span><div><b>Integration adapters</b><small>Mailflare and AI services, after safe runtime verification</small></div></li>
          </ol>
        </section>
      </main>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<React.StrictMode><App /></React.StrictMode>);
