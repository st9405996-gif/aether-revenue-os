import { useEffect, useState } from "react";

type Section = "prospecting" | "email" | "campaigns" | "social" | "calendar" | "analytics" | "approvals" | "activity" | "integrations" | "settings";
type Role = "owner" | "admin" | "operator" | "viewer";
type Row = Record<string, unknown>;

const titles: Record<Section,string> = {
  prospecting:"Company Discovery & Research",
  email:"Email Studio", campaigns:"Campaigns", social:"Social Studio", calendar:"Content Calendar",
  analytics:"Growth Analytics", approvals:"Approvals", activity:"Activity Logs",
  integrations:"Integrations", settings:"Settings"
};

export function Workspaces({ section, role }: { section: Section; role: Role }) {
  const [rows,setRows]=useState<Row[]>([]);
  const [researchOutput,setResearchOutput]=useState("");
  const [metrics,setMetrics]=useState<Row>({});
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  const [form,setForm]=useState<Record<string,string>>({});
  const canWrite=role!=="viewer";
  const canApprove=role==="owner"||role==="admin";

  async function load() {
    setBusy(true);setError("");setNotice("");
    try {
      const path=section==="prospecting"?"/api/prospecting/results":section==="email"?"/api/email-drafts":section==="campaigns"?"/api/campaigns":
        section==="social"||section==="calendar"?"/api/social-posts":section==="approvals"?"/api/approvals":
        section==="activity"?"/api/activity":section==="analytics"?"/api/analytics":null;
      if(!path){setRows([]);setBusy(false);return;}
      const response=await fetch(path,{credentials:"same-origin",headers:{Accept:"application/json"}});
      const data=await response.json() as Record<string,unknown>;
      if(!response.ok) throw new Error(typeof data.error==="string"?data.error:"Could not load data.");
      if(section==="analytics") setMetrics((data.metrics as Row)??{});
      else {
        const key=section==="prospecting"?"results":section==="email"?"drafts":section==="campaigns"?"campaigns":section==="approvals"?"approvals":section==="activity"?"activity":"posts";
        const list=data[key];
        setRows(Array.isArray(list)?list as Row[]:[]);
      }
    } catch(e){setError(e instanceof Error?e.message:"Could not load data.");}
    finally{setBusy(false);}
  }
  useEffect(()=>{void load();},[section]);

  async function post(path:string,payload:Row) {
    setBusy(true);setError("");setNotice("");
    try {
      const response=await fetch(path,{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json",Accept:"application/json"},body:JSON.stringify(payload)});
      const data=await response.json() as {error?:string};
      if(!response.ok) throw new Error(data.error||"Action failed.");
      setForm({});setNotice("Saved. No external message was sent or social post published.");await load();
    } catch(e){setError(e instanceof Error?e.message:"Action failed.");}
    finally{setBusy(false);}
  }
  async function review(id:string,status:"approved"|"rejected") {
    setBusy(true);setError("");
    try {
      const response=await fetch("/api/approvals/"+encodeURIComponent(id),{method:"PATCH",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({status})});
      const data=await response.json() as {error?:string};
      if(!response.ok) throw new Error(data.error||"Review failed.");
      setNotice("Approval "+status+". External action was not executed.");await load();
    } catch(e){setError(e instanceof Error?e.message:"Review failed.");}
    finally{setBusy(false);}
  }
  async function researchProspect(id:string) {
    setBusy(true);setError("");setResearchOutput("");
    try {
      const response=await fetch("/api/prospecting/"+encodeURIComponent(id)+"/research",{method:"POST",credentials:"same-origin"});
      const data=await response.json() as {error?:string;result?:unknown};
      if(!response.ok) throw new Error(data.error||"Research failed.");
      setResearchOutput(JSON.stringify(data.result,null,2));setNotice("Website research saved with source evidence.");await load();
    } catch(e){setError(e instanceof Error?e.message:"Research failed.");}
    finally{setBusy(false);}
  }
  async function importProspect(id:string) {
    setBusy(true);setError("");
    try {
      const response=await fetch("/api/prospecting/"+encodeURIComponent(id)+"/import",{method:"POST",credentials:"same-origin"});
      const data=await response.json() as {error?:string};
      if(!response.ok) throw new Error(data.error||"Import failed.");
      setNotice("Company imported into CRM. Verify its research before outreach.");await load();
    } catch(e){setError(e instanceof Error?e.message:"Import failed.");}
    finally{setBusy(false);}
  }
  async function scheduleEmail(id:string) {
    if(!form.schedule_at) {setError("Choose a schedule time first.");return;}
    setBusy(true);setError("");
    try {
      const response=await fetch("/api/email-drafts/"+encodeURIComponent(id)+"/schedule",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({scheduled_at:new Date(form.schedule_at).toISOString(),timezone:Intl.DateTimeFormat().resolvedOptions().timeZone})});
      const data=await response.json() as {error?:string;notice?:string};
      if(!response.ok) throw new Error(data.error||"Could not schedule draft.");
      setNotice(data.notice||"Mailflare accepted the scheduled message.");await load();
    } catch(e){setError(e instanceof Error?e.message:"Scheduling failed.");}
    finally{setBusy(false);}
  }
  async function requestApproval(id:string,type:"email"|"social") {
    setBusy(true);setError("");
    try {
      const path=type==="email"?"/api/email-drafts/":"/api/social-posts/";
      const response=await fetch(path+encodeURIComponent(id)+"/request-approval",{method:"POST",credentials:"same-origin"});
      const data=await response.json() as {error?:string};
      if(!response.ok) throw new Error(data.error||"Could not request approval.");
      setNotice("Sent to approval queue. Nothing has been sent or published.");await load();
    } catch(e){setError(e instanceof Error?e.message:"Could not request approval.");}
    finally{setBusy(false);}
  }

  const field=(key:string,label:string,placeholder="",type="text")=><label className="field" key={key}>{label}<input type={type} value={form[key]??""} placeholder={placeholder} onChange={e=>setForm(v=>({...v,[key]:e.target.value}))}/></label>;
  const card=(row:Row)=><article className="panel workspace-row" key={String(row.id)}>{Object.entries(row).filter(([k,v])=>v!==null&&v!==undefined&&!["id","created_by","updated_at","created_at","approval_id","provider_message_id","external_post_id","body_text","content"].includes(k)).slice(0,6).map(([k,v])=><div className="workspace-value" key={k}><small>{k.replaceAll("_"," ")}</small><b>{String(v)}</b></div>)}{typeof row.subject==="string"&&<p><b>{row.subject}</b></p>}{typeof row.body_text==="string"&&<p className="workspace-copy">{row.body_text}</p>}{typeof row.content==="string"&&<p className="workspace-copy">{row.content}</p>}{row.status==="draft"&&typeof row.id==="string"&&(section==="email"||section==="social")&&canWrite&&<button className="secondary-button" disabled={busy} onClick={()=>void requestApproval(row.id as string,section==="email"?"email":"social")}>Request approval</button>}{section==="prospecting"&&typeof row.id==="string"&&<div className="form-actions"><button className="secondary-button" disabled={busy} onClick={()=>void researchProspect(row.id as string)}>Research website</button><button className="secondary-button" disabled={busy||row.status==="imported"} onClick={()=>void importProspect(row.id as string)}>Import to CRM</button></div>}
    {section==="email"&&row.status==="approved"&&typeof row.id==="string"&&canApprove&&<div className="form-actions"><label className="field">Schedule approved draft<input type="datetime-local" value={form.schedule_at??""} onChange={e=>setForm(v=>({...v,schedule_at:e.target.value}))}/></label><button className="secondary-button" disabled={busy||!form.schedule_at} onClick={()=>void scheduleEmail(row.id as string)}>Queue schedule</button></div>}
    {row.status==="pending"&&typeof row.id==="string"&&section==="approvals"&&canApprove&&<div className="form-actions"><button className="secondary-button" disabled={busy} onClick={()=>void review(row.id as string,"rejected")}>Reject</button><button className="primary-button" disabled={busy} onClick={()=>void review(row.id as string,"approved")}>Approve</button></div>}</article>;

  return <section className="panel crm-panel workspace-panel">
    <div className="section-head"><div><div className="eyebrow">AETHER REVENUE OPERATIONS</div><h2>{titles[section]}</h2></div><button className="secondary-button" onClick={()=>void load()} disabled={busy}>Refresh</button></div>
    {error&&<p className="error-message" role="alert">{error}</p>}{notice&&<p className="success-message" role="status">{notice}</p>}
    {section==="prospecting"&&<><p className="muted-note">Uses OpenStreetMap free public data. Coverage is incomplete. Website research uses Workers AI on public page text; contact emails are not guessed.</p>{canWrite&&<form className="workspace-form" onSubmit={e=>{e.preventDefault();void post("/api/prospecting/discover",{city:form.city,country:form.country,industry:form.industry});}}>{field("city","City","Dubai")}{field("country","Country","United Arab Emirates")}{field("industry","Industry / keyword","freight forwarding")}<div className="form-actions"><button className="primary-button" disabled={busy||!form.city?.trim()||!form.country?.trim()||!form.industry?.trim()}>Discover companies</button></div></form>}{researchOutput&&<pre className="workspace-copy">{researchOutput}</pre>}</>}
    {section==="email"&&<><p className="muted-note">Drafts are stored privately. Approval does not send email; Mailflare execution remains disabled until its authenticated runtime test and send controls are completed.</p>{canWrite&&<form className="workspace-form" onSubmit={e=>{e.preventDefault();void post("/api/email-drafts",{recipient_email:form.recipient_email||null,sender_email:form.sender_email||null,subject:form.subject,body_text:form.body_text});}}>{field("recipient_email","Recipient email (optional)","name@company.com","email")}{field("sender_email","Sender email (optional)","sales@aethertrade.cloud","email")}{field("subject","Subject","Shipment follow-up workflow") }<label className="field workspace-full">Email body<textarea rows={6} value={form.body_text??""} onChange={e=>setForm(v=>({...v,body_text:e.target.value}))}/></label><div className="form-actions"><button className="primary-button" disabled={busy||!form.subject?.trim()||!form.body_text?.trim()}>Save draft</button></div></form>}</>}
    {section==="campaigns"&&<>{canWrite&&<form className="workspace-form" onSubmit={e=>{e.preventDefault();void post("/api/campaigns",{name:form.name,channel:form.channel||"email",market:form.market||null,notes:form.notes||null});}}>{field("name","Campaign name","UAE logistics operations") }<label className="field">Channel<select value={form.channel??"email"} onChange={e=>setForm(v=>({...v,channel:e.target.value}))}><option value="email">Email</option><option value="linkedin">LinkedIn</option><option value="facebook">Facebook</option><option value="instagram">Instagram</option><option value="youtube">YouTube</option></select></label>{field("market","Market","UAE / UK / USA")}<div className="form-actions"><button className="primary-button" disabled={busy||!form.name?.trim()}>Create campaign</button></div></form>}</>}
    {section==="social"&&<><p className="muted-note">Create platform-specific drafts. Publishing is disabled; approval is a review checkpoint only.</p>{canWrite&&<form className="workspace-form" onSubmit={e=>{e.preventDefault();void post("/api/social-posts",{platform:form.platform||"linkedin",title:form.title||null,content:form.content,scheduled_at:form.scheduled_at||null});}}><label className="field">Platform<select value={form.platform??"linkedin"} onChange={e=>setForm(v=>({...v,platform:e.target.value}))}><option value="linkedin">LinkedIn</option><option value="facebook">Facebook</option><option value="instagram">Instagram</option><option value="youtube">YouTube</option></select></label>{field("title","Title (optional)","Trade operations insight")}<label className="field workspace-full">Post content<textarea rows={6} value={form.content??""} onChange={e=>setForm(v=>({...v,content:e.target.value}))}/></label>{field("scheduled_at","Proposed schedule (optional)","","datetime-local")}<div className="form-actions"><button className="primary-button" disabled={busy||!form.content?.trim()}>Save social draft</button></div></form>}</>}
    {section==="email"&&<p className="muted-note">Only individually approved drafts can be scheduled. Mailflare executes the scheduled delivery after the owner enables its dedicated integration; while disabled, the schedule action is blocked.</p>}
    {section==="calendar"&&<p className="muted-note">Calendar view lists saved social drafts and proposed schedule dates. Nothing is published automatically.</p>}
    {section==="analytics"&&<div className="grid workspace-metrics">{Object.entries(metrics).map(([k,v])=><article className="panel metric" key={k}><span>{k.replaceAll("_"," ")}</span><b>{String(v)}</b><small>Live D1 records</small></article>)}</div>}
    {section==="approvals"&&<p className="muted-note">Approving a draft does not execute an external action. A separate verified integration and explicit send/publish control is required.</p>}
    {section==="integrations"&&<div className="integration-list"><p><b>Mailflare</b> — API contract documented; authenticated runtime test pending; sending disabled.</p><p><b>Sellbird AI</b> — reuse assessment pending; no live integration asserted.</p><p><b>Workers AI</b> — draft generation configured; runtime availability should be tested in the dashboard.</p><p><b>Social platforms</b> — draft-only; publishing adapters and permissions not configured.</p></div>}
    {section==="settings"&&<div className="integration-list"><p>Private Cloudflare Access gate and server-side JWT/email allowlist are enabled.</p><p>Production sending and social publishing remain disabled by default.</p><p>Market quotas and location targeting are configured under Markets & Locations.</p></div>}
    {section!=="analytics"&&section!=="integrations"&&section!=="settings"&&section!=="calendar"&&busy&&<p className="empty-state">Loading…</p>}
    {section!=="analytics"&&section!=="integrations"&&section!=="settings"&&rows.length===0&&!busy&&<p className="empty-state">No records yet.</p>}
    {section!=="analytics"&&section!=="integrations"&&section!=="settings"&&<div className="workspace-list">{rows.filter(row=>section!=="calendar"||Boolean(row.scheduled_at)).map(card)}</div>}
    {!canWrite&&<p className="muted-note">Viewer role is read-only.</p>}
  </section>;
}
