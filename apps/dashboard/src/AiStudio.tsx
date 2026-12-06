import { useState } from "react";

type Task = "research_summary" | "lead_fit" | "email_draft" | "reply_classification" | "social_draft" | "sales_strategy_eval";
const tasks: { value: Task; label: string }[] = [
  { value: "research_summary", label: "Company research summary" },
  { value: "lead_fit", label: "AETHER lead-fit assessment" },
  { value: "email_draft", label: "Personalized email draft" },
  { value: "reply_classification", label: "Classify a reply" },
  { value: "social_draft", label: "Social post draft" },
  { value: "sales_strategy_eval", label: "Sales Strategist (synthetic test only)" }
];

const sectors = [
  "Freight forwarder / forwarding agent",
  "Customs broker / customs logistics",
  "Importer / exporter",
  "NVOCC / shipping agency / cargo agent",
  "3PL / logistics operator / distribution",
  "International trading company",
  "Manufacturer / wholesaler / distributor",
  "Trade documentation / supply-chain services",
  "Other / not yet known"
];

const markets = ["UAE", "UK", "USA", "Singapore", "European Union", "Other / not specified"];

function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const parts = text.split(/(\\*\\*[^*]+\\*\\*|\\*[^*]+\\*|__[^_]+__|_[^_]+_|`[^`]+`)/g).filter(Boolean);
  return parts.map((part, index) => {
    const key = `${keyPrefix}-${index}`;
    if ((part.startsWith("**") && part.endsWith("**")) || (part.startsWith("__") && part.endsWith("__"))) {
      return <strong key={key}>{part.slice(2, -2)}</strong>;
    }
    if ((part.startsWith("*") && part.endsWith("*")) || (part.startsWith("_") && part.endsWith("_"))) {
      return <em key={key}>{part.slice(1, -1)}</em>;
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return <code key={key}>{part.slice(1, -1)}</code>;
    }
    return part;
  });
}

function MarkdownOutput({ value }: { value: string }) {
  const lines = value.replace(/\\r\\n?/g, "\\n").split("\\n");
  const blocks: React.ReactNode[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;
  const flushList = () => {
    if (!list) return;
    const Tag = list.ordered ? "ol" : "ul";
    blocks.push(<Tag key={`list-${blocks.length}`}>{list.items.map((item, i) => <li key={i}>{renderInline(item, `li-${blocks.length}-${i}`)}</li>)}</Tag>);
    list = null;
  };
  lines.forEach((raw, index) => {
    const line = raw.trim();
    if (!line) { flushList(); return; }
    const bullet = line.match(/^[-*+]\\s+(.+)$/);
    const numbered = line.match(/^\\d+[.)]\\s+(.+)$/);
    if (bullet || numbered) {
      const ordered = !!numbered;
      if (list && list.ordered !== ordered) flushList();
      if (!list) list = { ordered, items: [] };
      list.items.push((bullet || numbered)![1]);
      return;
    }
    flushList();
    const heading = line.match(/^(#{1,3})\\s+(.+)$/);
    if (heading) {
      const Tag = heading[1].length === 1 ? "h3" : heading[1].length === 2 ? "h4" : "h5";
      blocks.push(<Tag key={`h-${index}`}>{renderInline(heading[2], `h-${index}`)}</Tag>);
    } else {
      blocks.push(<p key={`p-${index}`}>{renderInline(line, `p-${index}`)}</p>);
    }
  });
  flushList();
  return <div className="ai-output-markdown">{blocks}</div>;
}


export function AiStudio({ canUse }: { canUse: boolean }) {
  const [task, setTask] = useState<Task>("lead_fit");
  const [sector, setSector] = useState(sectors[0]);
  const [market, setMarket] = useState(markets[0]);
  const [companyName, setCompanyName] = useState("");
  const [website, setWebsite] = useState("");
  const [context, setContext] = useState("");
  const [syntheticProfileId, setSyntheticProfileId] = useState("SYNTH-FWD-001");
  const [output, setOutput] = useState("");
  const [outputWarning, setOutputWarning] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState("");

  async function run() {
    setBusy(true); setError(""); setOutput(""); setOutputWarning("");
    const businessContext = task === "sales_strategy_eval"
      ? `SYNTHETIC_TEST_PROFILE_ID: ${syntheticProfileId}`
      : [
          "USER-SELECTED COMPANY PROFILE",
          `Company: ${companyName.trim() || "Not provided"}`,
          `Website: ${website.trim() || "Not provided"}`,
          `Sector selected by user: ${sector}`,
          `Target market selected by user: ${market}`,
          "Company information supplied for analysis (unverified until checked):",
          context.trim()
        ].join("\\n");
    try {
      const response = await fetch("/api/ai/draft", {
        method: "POST", credentials: "same-origin",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ task, context: businessContext })
      });
      const data = await response.json() as { error?: string; result?: string; model?: string; truncated?: boolean };
      if (!response.ok) throw new Error(data.error || "AI request failed.");
      if (typeof data.result !== "string" || !data.result.trim()) throw new Error("AI returned an empty response. Please retry.");
      setOutput(data.result.trim());
      if (data.truncated) setOutputWarning("AI response reached its output limit and may be incomplete. Do not save or use this report; run it again after adjusting the supplied context.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "AI request failed.");
    } finally { setBusy(false); }
  }

  async function saveResearch() {
    if (outputWarning) { setError("This response is incomplete and cannot be saved. Run the AI task again first."); return; }
    setBusy(true); setError(""); setSaved("");
    try {
      const response = await fetch("/api/research-reports", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ summary: output, sources: website.trim() ? [website.trim()] : [], confidence: "AI-assisted; evidence not independently verified" }) });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error || "Could not save report.");
      setSaved("Research report saved to Revenue OS.");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save report."); }
    finally { setBusy(false); }
  }

  return <section className="panel crm-panel">
    <div className="section-head"><div><div className="eyebrow">AETHER BUSINESS BRAIN · WORKERS AI</div><h2>AI Research & Draft Studio</h2></div><span className="tag">Draft-only</span></div>
    <p className="muted-note">The AI now has AETHER-TRADE's product positioning, target sectors, buyer roles, fit signals and claim restrictions built into its instructions. It can analyze information you provide; live web discovery and automatic company sourcing are not connected yet.</p>
    {error && <p className="error-message" role="alert">{error}</p>}
    <label className="field">AI task<select value={task} onChange={(e) => setTask(e.target.value as Task)} disabled={!canUse || busy}>{tasks.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
    {task === "sales_strategy_eval" ? <>
      <p className="muted-note">Synthetic-only evaluation. The API loads a built-in fictional profile and ignores real-company fields. No prospect research, contact discovery, outreach, or sending occurs.</p>
      <label className="field">Fictional test profile<select value={syntheticProfileId} onChange={(e) => setSyntheticProfileId(e.target.value)} disabled={!canUse || busy}>
        <option value="SYNTH-FWD-001">Freight forwarder · shipment follow-up workflow</option>
        <option value="SYNTH-IMP-002">Importer · trade-document review workflow</option>
        <option value="SYNTH-3PL-003">3PL · two independently evidenced workflows</option>
        <option value="SYNTH-DOM-004">Domestic retailer · no fit</option>
        <option value="SYNTH-MFG-005">Exporter · insufficient evidence</option>
        <option value="SYNTH-CUST-006">Customs broker · custom workflow discovery</option>
      </select></label>
    </> : <>
      <div className="grid">
        <label className="field">Target sector<select value={sector} onChange={(e) => setSector(e.target.value)} disabled={!canUse || busy}>{sectors.map((item) => <option key={item}>{item}</option>)}</select></label>
        <label className="field">Target market<select value={market} onChange={(e) => setMarket(e.target.value)} disabled={!canUse || busy}>{markets.map((item) => <option key={item}>{item}</option>)}</select></label>
      </div>
      <label className="field">Company name<input value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="Company to assess…" disabled={!canUse || busy}/></label>
      <label className="field">Company website<input type="url" value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://example.com" disabled={!canUse || busy}/></label>
      <label className="field">Company information / public research<textarea rows={8} maxLength={6000} value={context} onChange={(e) => setContext(e.target.value)} placeholder="Paste company About page, services, locations, shipment/trade clues, job titles, or public company information. The AI will distinguish evidence from assumptions…" disabled={!canUse || busy}/></label>
    </>}
    <div className="form-actions"><span className="muted-note">{task === "sales_strategy_eval" ? "Built-in synthetic fixture · No external search" : `${context.length}/6000 characters · No external search`}</span><button className="primary-button" onClick={() => void run()} disabled={!canUse || busy || (task !== "sales_strategy_eval" && !context.trim() && !companyName.trim() && !website.trim())}>{busy ? "Working…" : task === "sales_strategy_eval" ? "Evaluate synthetic profile" : "Analyze with AETHER context"}</button></div>
    {output && <section className="panel roadmap"><div className="eyebrow">AI OUTPUT · REVIEW BEFORE USE</div>{outputWarning && <p className="error-message" role="alert">{outputWarning}</p>}<div className="ai-output"><MarkdownOutput value={output} /></div><div className="form-actions"><button className="secondary-button" onClick={() => void navigator.clipboard.writeText(output)}>Copy output</button>{(task === "research_summary" || task === "lead_fit") && <button className="primary-button" disabled={busy || !!outputWarning} onClick={() => void saveResearch()}>Save research report</button>}</div>{saved && <p className="success-message" role="status">{saved}</p>}</section>}
    {!canUse && <p className="muted-note">AI drafting is available to owner, admin and operator roles.</p>}
  </section>;
}
