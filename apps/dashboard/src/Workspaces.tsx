import { useEffect, useState } from "react";
import { ResearchFollowups } from "./ResearchFollowups";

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
  const [emailStrategy,setEmailStrategy]=useState<Row|null>(null);
  const [mailboxes,setMailboxes]=useState<Array<{id:string;label:string;from:string;country_code?:string|null}>>([]);
  function countryCodeForMarket(value:string):string|null {
    const hint=value.trim().toLowerCase();
    if(/^(ae|are)$|\buae\b|united arab emirates/.test(hint)) return "AE";
    if(/^(gb|gbr|uk)$|\buk\b|united kingdom|great britain|england|scotland|wales/.test(hint)) return "GB";
    if(/^(us|usa)$|\busa\b|united states/.test(hint)) return "US";
    return /^[A-Z]{2}$/.test(value.trim())?value.trim().toUpperCase():null;
  }
  function mailboxForMarket(value:string) {
    const code=countryCodeForMarket(value);
    if(!code) return undefined;
    return mailboxes.find(m=>m.country_code===code) ??
      mailboxes.find(m=>code==="AE"?/uae/i.test(m.label+" "+m.from):code==="GB"?/\buk\b|united kingdom/i.test(m.label+" "+m.from):code==="US"?/usa|united states/i.test(m.label+" "+m.from):false);
  }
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
  useEffect(()=>{if(section!=="email")return;fetch("/api/mailflare/mailboxes",{credentials:"same-origin",headers:{Accept:"application/json"}}).then(async r=>{const d=await r.json() as {mailboxes?:Array<{id:string;label?:string;from?:string;country_code?:string|null}>};if(r.ok)setMailboxes((d.mailboxes??[]).map(m=>({id:m.id,label:m.label??m.id,from:m.from??"",country_code:m.country_code??null})));}).catch(()=>setMailboxes([]));},[section]);

  async function sendMailflareTest() {
    if(role!=="owner"||busy) return;
    setBusy(true);setError("");setNotice("");
    try {
      const response=await fetch("/api/mailflare/test-email",{method:"POST",credentials:"same-origin",headers:{Accept:"application/json"}});
      const data=await response.json() as {error?:string;status?:string;recipient?:string;message_id?:string;delivery?:string};
      if(!response.ok) throw new Error(data.error||"Mailflare test failed.");
      setNotice("Mailflare accepted one test email for "+(data.recipient??"the signed-in owner")+". Message ID: "+(data.message_id??"not supplied")+". Provider acceptance is not delivery confirmation.");
    } catch(e) {
      setError(e instanceof Error?e.message:"Mailflare test failed.");
    } finally {
      setBusy(false);
    }
  }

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
      const response=await fetch("/api/email-drafts/"+encodeURIComponent(id)+"/schedule",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({scheduled_at:new Date(form.schedule_at).toISOString(),timezone:Intl.DateTimeFormat().resolvedOptions().timeZone,...(form.mailbox_id?{mailbox_id:form.mailbox_id}:{})})});
      const data=await response.json() as {error?:string;notice?:string};
      if(!response.ok) throw new Error(data.error||"Could not schedule draft.");
      setNotice(data.notice||"Mailflare accepted the scheduled message.");await load();
    } catch(e){setError(e instanceof Error?e.message:"Scheduling failed.");}
    finally{setBusy(false);}
  }

  async function generateSalesEmail() {
    setBusy(true);setError("");setNotice("");setEmailStrategy(null);
    try {
      const response=await fetch("/api/ai/email-strategy",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json",Accept:"application/json"},body:JSON.stringify({
        company_name:form.strategy_company_name,website:form.strategy_website,industry:form.strategy_industry,
        market:form.strategy_market,employee_range:form.strategy_employee_range||"any",
        product_focus:form.product_focus||"recommend",objective:form.email_objective||"demo",tone:form.email_tone||"consultative",
        evidence:form.strategy_evidence,recipient_email:form.recipient_email,sender_email:form.sender_email
      })});
      const data=await response.json() as Row & {error?:string};
      if(!response.ok) throw new Error(data.error||"Could not generate email strategy.");
      setEmailStrategy(data);setForm(v=>({...v,subject:String(data.subject??""),body_text:String(data.body_text??"")}));
      setNotice("Strategy generated. Review the company evidence, product choice and full email before saving.");
    } catch(e){setError(e instanceof Error?e.message:"Email strategy failed.");}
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
    {section==="email"&&row.status==="approved"&&typeof row.id==="string"&&canApprove&&<div className="form-actions"><label className="field">Schedule approved draft<input type="datetime-local" value={form.schedule_at??""} onChange={e=>setForm(v=>({...v,schedule_at:e.target.value}))}/></label>{mailboxes.length>0&&<label className="field">Mailflare sender mailbox<select value={form.mailbox_id??mailboxes.find(m=>m.from.toLowerCase()===String(row.sender_email??"").toLowerCase())?.id??""} onChange={e=>setForm(v=>({...v,mailbox_id:e.target.value}))}><option value="">Select mailbox</option>{mailboxes.map(m=><option key={m.id} value={m.id}>{m.label} · {m.from}</option>)}</select></label>}<button className="secondary-button" disabled={busy||!form.schedule_at||!mailboxes.some(m=>m.id===(form.mailbox_id??mailboxes.find(x=>x.from.toLowerCase()===String(row.sender_email??"").toLowerCase())?.id??""))} onClick={()=>void scheduleEmail(row.id as string)}>Queue schedule</button></div>}
    {row.status==="pending"&&typeof row.id==="string"&&section==="approvals"&&canApprove&&<div className="form-actions"><button className="secondary-button" disabled={busy} onClick={()=>void review(row.id as string,"rejected")}>Reject</button><button className="primary-button" disabled={busy} onClick={()=>void review(row.id as string,"approved")}>Approve</button></div>}</article>;

  return <section className="panel crm-panel workspace-panel">
    <div className="section-head"><div><div className="eyebrow">AETHER REVENUE OPERATIONS</div><h2>{titles[section]}</h2></div><button className="secondary-button" onClick={()=>void load()} disabled={busy}>Refresh</button></div>
    {error&&<p className="error-message" role="alert">{error}</p>}{notice&&<p className="success-message" role="status">{notice}</p>}
    {section==="prospecting"&&<><p className="muted-note">Uses OpenStreetMap public data with incomplete coverage. Current research reads the company homepage only. Company-size selection is a targeting preference, not verified employee data; contact emails are never guessed.</p>{canWrite&&<form className="workspace-form" onSubmit={e=>{e.preventDefault();void post("/api/prospecting/discover",{city:form.city,country:form.country,industry:form.industry,product_focus:form.product_focus||"recommend",employee_range:form.employee_range||"any"});}}>{field("city","City","Dubai")}{field("country","Country","United Arab Emirates")}{field("industry","Industry / keyword","freight forwarding")}<label className="field">Primary product focus<select value={form.product_focus??"recommend"} onChange={e=>setForm(v=>({...v,product_focus:e.target.value}))}><option value="recommend">Let AI recommend between both products</option><option value="shipment_follow_up">Shipment Follow-Up</option><option value="document_intelligence">Document Intelligence</option></select></label><label className="field">Preferred company size (not verified)<select value={form.employee_range??"any"} onChange={e=>setForm(v=>({...v,employee_range:e.target.value}))}><option value="any">Any size</option><option value="1-50">1–50 employees</option><option value="51-100">51–100 employees</option><option value="101-200">101–200 employees</option><option value="200+">200+ employees</option></select></label><div className="form-actions"><button className="primary-button" disabled={busy||!form.city?.trim()||!form.country?.trim()||!form.industry?.trim()}>Discover companies</button></div></form>}{researchOutput&&<pre className="workspace-copy">{researchOutput}</pre>}</>}
    {section==="email"&&<><p className="muted-note">Initial outreach is restricted to Shipment Follow-Up and Document Intelligence. AI recommends one product from company evidence. Both official limited interactive demo links are included in the draft. Nothing is sent until an individually approved draft is scheduled through a configured Mailflare integration.</p>{canWrite&&<><form className="workspace-form" onSubmit={e=>{e.preventDefault();void generateSalesEmail();}}>
<label className="field">Company name<input value={form.strategy_company_name??""} placeholder="ABC Freight Forwarding" onChange={e=>setForm(v=>({...v,strategy_company_name:e.target.value}))}/></label>
<label className="field">Company website<input value={form.strategy_website??""} placeholder="https://company.com" onChange={e=>setForm(v=>({...v,strategy_website:e.target.value}))}/></label>
<label className="field">Industry<input value={form.strategy_industry??""} placeholder="Freight Forwarder" onChange={e=>setForm(v=>({...v,strategy_industry:e.target.value}))}/></label>
<label className="field">Market / country<input value={form.strategy_market??""} placeholder="UAE" onChange={e=>setForm(v=>{const next:Record<string,string>={...v,strategy_market:e.target.value};const match=mailboxForMarket(e.target.value);if(match)next.sender_email=match.from;return next;})}/></label>
<label className="field">Sender mailbox<select value={form.sender_email??""} onChange={e=>setForm(v=>({...v,sender_email:e.target.value}))}><option value="">Choose sender mailbox</option>{mailboxes.map(m=><option key={m.id} value={m.from}>{m.label} · {m.from}{m.country_code?" · "+m.country_code:""}</option>)}</select><small>Country matching preselects the mailbox; you can change it manually.</small></label>
<label className="field">Preferred company size (targeting only)<select value={form.strategy_employee_range??"any"} onChange={e=>setForm(v=>({...v,strategy_employee_range:e.target.value}))}><option value="any">Any size</option><option value="1-50">1–50</option><option value="51-100">51–100</option><option value="101-200">101–200</option><option value="200+">200+</option></select></label>
<label className="field">Product to pitch<select value={form.product_focus??"recommend"} onChange={e=>setForm(v=>({...v,product_focus:e.target.value}))}><option value="recommend">AI recommends from the two products</option><option value="shipment_follow_up">Shipment Follow-Up</option><option value="document_intelligence">Document Intelligence</option></select></label>
<label className="field">Email objective<select value={form.email_objective??"demo"} onChange={e=>setForm(v=>({...v,email_objective:e.target.value}))}><option value="demo">Introduce relevant demo</option><option value="limited_test">Invite to try limited interactive test</option><option value="discovery_call">Start a discovery conversation</option><option value="paid_pilot">Discuss a small paid pilot after demo</option></select></label>
<label className="field">Email tone<select value={form.email_tone??"consultative"} onChange={e=>setForm(v=>({...v,email_tone:e.target.value}))}><option value="consultative">Consultative and problem-first</option><option value="professional">Professional and direct</option><option value="concise">Short and conversational</option></select></label>
<label className="field workspace-full">Research evidence / notes (optional)<textarea rows={4} value={form.strategy_evidence??""} placeholder="Paste verified facts or the AI research summary. Do not add guessed problems." onChange={e=>setForm(v=>({...v,strategy_evidence:e.target.value}))}/></label>
<label className="field">Recipient email (optional)<input type="email" value={form.recipient_email??""} placeholder="name@company.com" onChange={e=>setForm(v=>({...v,recipient_email:e.target.value}))}/></label>

<div className="form-actions"><button className="primary-button" disabled={busy||!form.strategy_company_name?.trim()} type="submit">Research angle & generate email</button></div></form>
{emailStrategy&&<article className="panel workspace-row"><h3>AI email strategy — review before saving</h3><p><b>Recommended product:</b> {String(emailStrategy.recommended_product??"Not specified")}</p><p><b>Strategy:</b> {String(emailStrategy.strategy??"")}</p><p><b>Problem hypothesis:</b> {String(emailStrategy.problem_hypothesis??"")}</p><p><b>Evidence notes:</b> {String(emailStrategy.evidence_notes??"")}</p><p><b>Unknowns:</b> {String(emailStrategy.unknowns??"")}</p></article>}
<form className="workspace-form" onSubmit={e=>{e.preventDefault();void post("/api/email-drafts",{recipient_email:form.recipient_email||null,sender_email:form.sender_email||null,subject:form.subject,body_text:form.body_text});}}>
<label className="field">Email subject<input value={form.subject??""} placeholder="A question about your shipment workflows" onChange={e=>setForm(v=>({...v,subject:e.target.value}))}/></label>
<label className="field workspace-full">Editable email body<textarea rows={12} value={form.body_text??""} onChange={e=>setForm(v=>({...v,body_text:e.target.value}))}/></label>
<div className="form-actions"><button className="primary-button" disabled={busy||!form.subject?.trim()||!form.body_text?.trim()}>Save as email draft</button></div></form></>}</>}
    {section==="campaigns"&&<>{canWrite&&<form className="workspace-form" onSubmit={e=>{e.preventDefault();void post("/api/campaigns",{name:form.name,channel:form.channel||"email",market:form.market||null,notes:form.notes||null});}}>{field("name","Campaign name","UAE logistics operations") }<label className="field">Channel<select value={form.channel??"email"} onChange={e=>setForm(v=>({...v,channel:e.target.value}))}><option value="email">Email</option><option value="linkedin">LinkedIn</option><option value="facebook">Facebook</option><option value="instagram">Instagram</option><option value="youtube">YouTube</option></select></label>{field("market","Market","UAE / UK / USA")}<div className="form-actions"><button className="primary-button" disabled={busy||!form.name?.trim()}>Create campaign</button></div></form>}</>}
    {section==="social"&&<><p className="muted-note">Create platform-specific drafts. Publishing is disabled; approval is a review checkpoint only.</p>{canWrite&&<form className="workspace-form" onSubmit={e=>{e.preventDefault();void post("/api/social-posts",{platform:form.platform||"linkedin",title:form.title||null,content:form.content,scheduled_at:form.scheduled_at||null});}}><label className="field">Platform<select value={form.platform??"linkedin"} onChange={e=>setForm(v=>({...v,platform:e.target.value}))}><option value="linkedin">LinkedIn</option><option value="facebook">Facebook</option><option value="instagram">Instagram</option><option value="youtube">YouTube</option></select></label>{field("title","Title (optional)","Trade operations insight")}<label className="field workspace-full">Post content<textarea rows={6} value={form.content??""} onChange={e=>setForm(v=>({...v,content:e.target.value}))}/></label>{field("scheduled_at","Proposed schedule (optional)","","datetime-local")}<div className="form-actions"><button className="primary-button" disabled={busy||!form.content?.trim()}>Save social draft</button></div></form>}</>}
    {section==="email"&&<p className="muted-note">Only individually approved drafts can be scheduled. Mailflare executes the scheduled delivery after the owner enables its dedicated integration; while disabled, the schedule action is blocked.</p>}
    {section==="calendar"&&<p className="muted-note">Calendar view lists saved social drafts and proposed schedule dates. Nothing is published automatically.</p>}
    {section==="analytics"&&<div className="grid workspace-metrics">{Object.entries(metrics).map(([k,v])=><article className="panel metric" key={k}><span>{k.replaceAll("_"," ")}</span><b>{String(v)}</b><small>Live D1 records</small></article>)}</div>}
    {section==="approvals"&&<p className="muted-note">Approving a draft does not execute an external action. A separate verified integration and explicit send/publish control is required.</p>}
    {section==="integrations"&&<div className="integration-list"><p><b>Mailflare</b> — test-only send is restricted to the signed-in owner; campaign sending remains disabled.</p>{role==="owner"&&<><p className="muted-note">This sends exactly one test message from the configured Sales mailbox to your signed-in owner email. It does not enable campaign sending.</p><button className="primary-button" onClick={sendMailflareTest} disabled={busy}> {busy?"Sending test…":"Send one test email to my account"} </button></>}<p><b>Sellbird AI</b> — reuse assessment pending; no live integration asserted.</p><p><b>Workers AI</b> — draft generation configured; runtime availability should be tested in the dashboard.</p><p><b>Social platforms</b> — draft-only; publishing adapters and permissions not configured.</p></div>}
    {section==="settings"&&<div className="integration-list"><p>Private Cloudflare Access gate and server-side JWT/email allowlist are enabled.</p><p>Production sending and social publishing remain disabled by default.</p><p>Market quotas and location targeting are configured under Markets & Locations.</p></div>}
    {section!=="analytics"&&section!=="integrations"&&section!=="settings"&&section!=="calendar"&&busy&&<p className="empty-state">Loading…</p>}
    {section!=="analytics"&&section!=="integrations"&&section!=="settings"&&rows.length===0&&!busy&&<p className="empty-state">No records yet.</p>}
    {section!=="analytics"&&section!=="integrations"&&section!=="settings"&&<div className="workspace-list">{rows.filter(row=>section!=="calendar"||Boolean(row.scheduled_at)).map(card)}</div>}
    {!canWrite&&<p className="muted-note">Viewer role is read-only.</p>}
    {(section==="prospecting"||section==="email")&&<ResearchFollowups section={section} role={role}/>}
  </section>;
}
