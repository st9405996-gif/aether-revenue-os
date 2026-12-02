import { useState } from "react";

type Task = "research_summary" | "lead_fit" | "email_draft" | "reply_classification" | "social_draft";
const tasks: { value: Task; label: string }[] = [
  { value: "research_summary", label: "Company research summary" },
  { value: "lead_fit", label: "Lead fit assessment" },
  { value: "email_draft", label: "Email draft" },
  { value: "reply_classification", label: "Classify a reply" },
  { value: "social_draft", label: "Social post draft" }
];

export function AiStudio({ canUse }: { canUse: boolean }) {
  const [task, setTask] = useState<Task>("research_summary");
  const [context, setContext] = useState("");
  const [output, setOutput] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function run() {
    setBusy(true); setError(""); setOutput("");
    try {
      const response = await fetch("/api/ai/draft", {
        method: "POST", credentials: "same-origin",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ task, context })
      });
      const data = await response.json() as { error?: string; result?: unknown; model?: string };
      if (!response.ok) throw new Error(data.error || "AI request failed.");
      setOutput(typeof data.result === "string" ? data.result : JSON.stringify(data.result, null, 2));
    } catch (e) {
      setError(e instanceof Error ? e.message : "AI request failed.");
    } finally { setBusy(false); }
  }

  return <section className="panel crm-panel">
    <div className="section-head"><div><div className="eyebrow">WORKERS AI</div><h2>AI Research & Draft Studio</h2></div><span className="tag">Draft-only</span></div>
    <p className="muted-note">Use AI to summarize supplied company information, assess lead fit, draft emails, classify replies or prepare social content. This tool does not search the web, send emails or publish content.</p>
    {error && <p className="error-message" role="alert">{error}</p>}
    <label className="field">AI task<select value={task} onChange={(e) => setTask(e.target.value as Task)} disabled={!canUse || busy}>{tasks.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
    <label className="field">Company information / context<textarea rows={9} maxLength={6000} value={context} onChange={(e) => setContext(e.target.value)} placeholder="Paste public company information or the text you want the AI to review…" disabled={!canUse || busy}/></label>
    <div className="form-actions"><span className="muted-note">{context.length}/6000 characters</span><button className="primary-button" disabled={!canUse || busy || !context.trim()} onClick={() => void run()}>{busy ? "Working…" : "Generate draft"}</button></div>
    {output && <section className="panel roadmap"><div className="eyebrow">AI OUTPUT · REVIEW BEFORE USE</div><pre className="ai-output">{output}</pre><button className="secondary-button" onClick={() => void navigator.clipboard.writeText(output)}>Copy output</button></section>}
    {!canUse && <p className="muted-note">AI drafting is available to owner, admin and operator roles.</p>}
  </section>;
}
