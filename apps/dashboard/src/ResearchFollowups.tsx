import { useEffect, useState } from "react";
import type { FormEvent } from "react";

type Role = "owner" | "admin" | "operator" | "viewer";
type Section = "prospecting" | "email";
type Row = Record<string, unknown>;
type Props = { section: Section; role: Role };

async function requestJson(path: string, init?: RequestInit): Promise<Row> {
  const response = await fetch(path, {
    credentials: "same-origin",
    headers: { Accept: "application/json", ...(init?.headers ?? {}) },
    ...init
  });
  const data = await response.json() as Row;
  if (!response.ok) throw new Error(typeof data.error === "string" ? data.error : "Request failed.");
  return data;
}

export function ResearchFollowups({ section, role }: Props) {
  const [prospects, setProspects] = useState<Row[]>([]);
  const [drafts, setDrafts] = useState<Row[]>([]);
  const [sequences, setSequences] = useState<Row[]>([]);
  const [inboundMessages, setInboundMessages] = useState<Row[]>([]);
  const [selectedProspect, setSelectedProspect] = useState("");
  const [selectedOriginal, setSelectedOriginal] = useState("");
  const [selectedSteps, setSelectedSteps] = useState<string[]>([]);
  const [delays, setDelays] = useState<Record<string, string>>({});
  const [decisionMakers, setDecisionMakers] = useState<Row[]>([]);
  const [research, setResearch] = useState<Row | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const canWrite = role !== "viewer";
  const canManage = role === "owner" || role === "admin";

  async function load() {
    setBusy(true); setError("");
    try {
      if (section === "prospecting") {
        const data = await requestJson("/api/prospecting/results");
        const items = Array.isArray(data.results) ? data.results as Row[] : [];
        setProspects(items);
        if (!selectedProspect && typeof items[0]?.id === "string") setSelectedProspect(items[0].id as string);
      } else {
        const [draftData, sequenceData, inboundData] = await Promise.all([
          requestJson("/api/email-drafts"),
          requestJson("/api/followups"),
          canManage ? requestJson("/api/inbound-messages") : Promise.resolve({messages:[]})
        ]);
        setDrafts(Array.isArray(draftData.drafts) ? draftData.drafts as Row[] : []);
        setSequences(Array.isArray(sequenceData.sequences) ? sequenceData.sequences as Row[] : []);
        setInboundMessages(Array.isArray(inboundData.messages) ? inboundData.messages as Row[] : []);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load this workspace.");
    } finally { setBusy(false); }
  }

  useEffect(() => { void load(); }, [section]);

  async function runResearch() {
    if (!selectedProspect) return;
    setBusy(true); setError(""); setNotice(""); setResearch(null);
    try {
      const data = await requestJson(`/api/prospecting/${encodeURIComponent(selectedProspect)}/research-pages`, { method: "POST" });
      setResearch(data);
      const people = await requestJson(`/api/prospecting/${encodeURIComponent(selectedProspect)}/decision-makers`);
      setDecisionMakers(Array.isArray(people.decision_makers) ? people.decision_makers as Row[] : []);
      setNotice(`Research complete. ${String(data.pages_read ?? 0)} public pages reviewed.`);
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Multi-page research failed."); }
    finally { setBusy(false); }
  }

  async function loadPeople() {
    if (!selectedProspect) return;
    setBusy(true); setError("");
    try {
      const people = await requestJson(`/api/prospecting/${encodeURIComponent(selectedProspect)}/decision-makers`);
      setDecisionMakers(Array.isArray(people.decision_makers) ? people.decision_makers as Row[] : []);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not load decision-makers."); }
    finally { setBusy(false); }
  }

  async function createSequence(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedOriginal || selectedSteps.length < 1) { setError("Choose an approved original draft and at least one approved follow-up draft."); return; }
    setBusy(true); setError(""); setNotice("");
    try {
      const steps = selectedSteps.map(id => ({ draft_id: id, delay_days: Number(delays[id] || "3") }));
      await requestJson("/api/followups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ original_draft_id: selectedOriginal, steps })
      });
      setSelectedSteps([]); setSelectedOriginal(""); setDelays({});
      setNotice("Follow-up sequence saved. No message was sent or scheduled.");
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Could not create follow-up sequence."); }
    finally { setBusy(false); }
  }

  async function syncInbound() {
    if (!canManage) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const data=await requestJson("/api/mailflare/sync-inbound",{method:"POST"});
      setNotice("Mailflare sync complete: "+String(data.received??0)+" new inbound messages, "+String(data.matched??0)+" matched replies.");
      await load();
    } catch(e) { setError(e instanceof Error?e.message:"Inbound sync failed."); }
    finally { setBusy(false); }
  }

  async function updateSequence(id: string, action: "pause" | "replied") {
    if (!canManage) return;
    setBusy(true); setError(""); setNotice("");
    try {
      await requestJson(`/api/followups/${encodeURIComponent(id)}/${action}`, { method: "POST" });
      setNotice(action === "replied" ? "Reply recorded. Future local follow-up steps cancelled." : "Sequence paused. Future local follow-up steps cancelled.");
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Could not update sequence."); }
    finally { setBusy(false); }
  }

  const approvedDrafts = drafts.filter(d => d.status === "approved" && typeof d.id === "string" && typeof d.recipient_email === "string");
  const followupOptions = approvedDrafts.filter(d => d.id !== selectedOriginal);
  const selectedProspectRow = prospects.find(p => p.id === selectedProspect);

  return <section className="panel crm-panel workspace-panel">
    <div className="section-head">
      <div><div className="eyebrow">RESEARCH & FOLLOW-UP OPERATIONS</div><h2>{section === "prospecting" ? "Multi-page research & decision-makers" : "Approved-draft follow-up sequences"}</h2></div>
      <button className="secondary-button" onClick={() => void load()} disabled={busy}>Refresh</button>
    </div>
    {error && <p className="error-message" role="alert">{error}</p>}
    {notice && <p className="success-message" role="status">{notice}</p>}
    {section === "prospecting" && <>
      <p className="muted-note">Research reads up to six public HTTPS pages on the prospect's own domain. Names are displayed only with source-page evidence; emails and roles are never guessed.</p>
      <div className="workspace-form">
        <label className="field workspace-full">Prospect
          <select value={selectedProspect} onChange={e => { setSelectedProspect(e.target.value); setDecisionMakers([]); setResearch(null); }}>
            <option value="">Select a discovered company</option>
            {prospects.map(p => <option key={String(p.id)} value={String(p.id)}>{String(p.company_name ?? p.domain ?? p.id)}</option>)}
          </select>
        </label>
        <div className="form-actions">
          <button className="primary-button" disabled={!canWrite || busy || !selectedProspect} onClick={() => void runResearch()}>Run multi-page research</button>
          <button className="secondary-button" disabled={busy || !selectedProspect} onClick={() => void loadPeople()}>Load decision-makers</button>
        </div>
      </div>
      {selectedProspectRow && <p className="muted-note">Website: {String(selectedProspectRow.website ?? "Not provided")} · Status: {String(selectedProspectRow.status ?? "unknown")}</p>}
      {research && <article className="panel workspace-row">
        <h3 className="workspace-full">Research result</h3>
        <p className="workspace-copy">{JSON.stringify(research.result ?? {}, null, 2)}</p>
        <p className="muted-note workspace-full">Sources reviewed: {Array.isArray(research.sources) ? research.sources.map(String).join(" · ") : "Not returned"}</p>
      </article>}
      <h3>Evidence-backed decision-makers ({decisionMakers.length})</h3>
      {decisionMakers.length === 0 ? <p className="empty-state">No saved decision-makers. Run multi-page research or load existing results.</p> :
        <div className="workspace-list">{decisionMakers.map(person => <article className="panel workspace-row" key={String(person.id)}>
          <b>{String(person.full_name ?? "Name unavailable")}</b>
          <span>{String(person.job_title ?? "Role unavailable")}</span>
          <span>Confidence: {String(person.confidence ?? "unknown")}</span>
          <p className="workspace-copy">{String(person.evidence_text ?? "")}</p>
          <a href={String(person.source_url ?? "#")} target="_blank" rel="noreferrer">Open source page</a>
        </article>)}</div>}
    </>}
    {section === "email" && <>
      <p className="muted-note">Sequences can only use already approved drafts for the same recipient. This screen creates and monitors sequences; it does not send messages. Reply detection depends on the Mailflare inbound webhook being configured.</p>
      {canManage && <form className="workspace-form" onSubmit={createSequence}>
        <label className="field workspace-full">Original approved email
          <select value={selectedOriginal} onChange={e => { setSelectedOriginal(e.target.value); setSelectedSteps([]); }}>
            <option value="">Choose original draft</option>
            {approvedDrafts.map(d => <option key={String(d.id)} value={String(d.id)}>{String(d.subject)} — {String(d.recipient_email)}</option>)}
          </select>
        </label>
        <div className="workspace-full"><b>Approved follow-up drafts for the same recipient</b>
          {followupOptions.filter(d => !selectedOriginal || String(d.recipient_email).toLowerCase() === String(approvedDrafts.find(x => x.id === selectedOriginal)?.recipient_email ?? "").toLowerCase()).map(d => {
            const id = String(d.id);
            return <div className="workspace-value" key={id}>
              <label><input type="checkbox" checked={selectedSteps.includes(id)} onChange={e => setSelectedSteps(current => e.target.checked ? [...current, id].slice(0,3) : current.filter(x => x !== id))}/> {String(d.subject)} — {String(d.recipient_email)}</label>
              {selectedSteps.includes(id) && <label className="field">Delay in days (2–30)<input type="number" min="2" max="30" value={delays[id] ?? "3"} onChange={e => setDelays(current => ({...current,[id]:e.target.value}))}/></label>}
            </div>;
          })}
        </div>
        <div className="form-actions"><button className="primary-button" disabled={busy || !selectedOriginal || selectedSteps.length === 0 || selectedSteps.some(id => { const n=Number(delays[id] ?? "3"); return !Number.isInteger(n)||n<2||n>30; })}>Create follow-up sequence</button></div>
      </form>}
      <div className="section-head"><h3>Recent inbound messages ({inboundMessages.length})</h3>{canManage&&<button className="secondary-button" disabled={busy} onClick={()=>void syncInbound()}>Sync Mailflare now</button>}</div>
      {inboundMessages.length === 0 ? <p className="empty-state">No inbound messages received yet.</p> :
        <div className="workspace-list">{inboundMessages.map(m => <article className="panel workspace-row" key={String(m.id)}>
          <b>{String(m.sender_email)}</b><span>{String(m.subject ?? "(no subject)")}</span><span>Received: {String(m.received_at)}</span>
          <span>{m.matched_email_draft_id ? "Matched to an outbound draft" : "Unmatched — manual review needed"}</span>
          <p className="workspace-copy">{String(m.body_text ?? "")}</p>
        </article>)}</div>}
      <h3>Sequences ({sequences.length})</h3>
      {sequences.length === 0 ? <p className="empty-state">No follow-up sequences yet.</p> :
        <div className="workspace-list">{sequences.map(s => <article className="panel workspace-row" key={String(s.id)}>
          <b>{String(s.recipient_email)}</b><span>Status: {String(s.status)}</span><span>Steps: {String(s.step_count ?? 0)}</span>
          {canManage && s.status === "active" && <div className="form-actions">
            <button className="secondary-button" disabled={busy} onClick={() => void updateSequence(String(s.id), "pause")}>Pause</button>
            <button className="secondary-button" disabled={busy} onClick={() => void updateSequence(String(s.id), "replied")}>Mark reply received</button>
          </div>}
        </article>)}</div>}
    </>}
  </section>;
}
