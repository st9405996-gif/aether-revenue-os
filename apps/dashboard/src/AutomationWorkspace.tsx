import { useEffect, useState } from "react";
import type { FormEvent } from "react";

type Role = "owner" | "admin" | "operator" | "viewer";
type Draft = {id:string;subject:string;body_text:string;sender_email:string|null;recipient_email:string|null;company_name:string|null;website:string|null;city:string|null;country:string|null;review_state:string;review_deadline_at:string|null};
type Run = {id:string;status:string;started_at:string;completed_at:string|null;metrics_json:string;error_summary:string|null};
type Settings = {research_enabled:boolean;drafting_enabled:boolean;max_discoveries_per_tick:number;max_drafts_per_tick:number;review_sla_hours:number};
type Suppression = {id:string;email?:string;domain?:string;reason:string;created_at:string};
type MailboxPolicy = {mailbox_id:string;country_code:string|null;timezone:string|null;daily_limit:number;sending_enabled:number;unconfigured?:boolean};
type WebhookEvent = {delivery_id:string;event_type:string;payload_json:string;received_at:string;processing_status:string};
export function AutomationWorkspace({role}:{role:Role}){
  const [settings,setSettings]=useState<Settings>({research_enabled:false,drafting_enabled:false,max_discoveries_per_tick:1,max_drafts_per_tick:1,review_sla_hours:24});
  const [runs,setRuns]=useState<Run[]>([]);
  const [eligibleMarkets,setEligibleMarkets]=useState(0);
  const [drafts,setDrafts]=useState<Draft[]>([]);
  const [draftEdits,setDraftEdits]=useState<Record<string,{recipient_email:string;sender_email:string;subject:string;body_text:string}>>({});
  const [emails,setEmails]=useState<Suppression[]>([]);
  const [domains,setDomains]=useState<Suppression[]>([]);
  const [paused,setPaused]=useState(true);
  const [policies,setPolicies]=useState<MailboxPolicy[]>([]);
  const [policyForm,setPolicyForm]=useState<MailboxPolicy|null>(null);
  const [domain,setDomain]=useState("aethertrade.cloud");
  const [selector,setSelector]=useState("");
  const [dnsResult,setDnsResult]=useState<Record<string,unknown>|null>(null);
  const [webhookEvents,setWebhookEvents]=useState<WebhookEvent[]>([]);
  const [envSending,setEnvSending]=useState(false);
  const [type,setType]=useState<"email"|"domain">("email");
  const [value,setValue]=useState("");
  const [reason,setReason]=useState("Unsubscribe / do not contact");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  const allowed=role==="owner"||role==="admin";
  async function load(){
    if(!allowed)return;
    setBusy(true);setError("");
    try{
      const [a,r,s,c,p,w]=await Promise.all([
        fetch("/api/automation/status",{credentials:"same-origin"}),
        fetch("/api/review-queue",{credentials:"same-origin"}),
        fetch("/api/suppressions",{credentials:"same-origin"}),
        fetch("/api/sending-controls",{credentials:"same-origin"}),
        fetch("/api/mailbox-policies",{credentials:"same-origin"}),
        fetch("/api/mailflare/webhook-events",{credentials:"same-origin"})
      ]);
      const [ad,rd,sd,cd,pd,wd]=await Promise.all([a.json(),r.json(),s.json(),c.json(),p.json(),w.json()]) as any[];
      for(const [response,data] of [[a,ad],[r,rd],[s,sd],[c,cd],[p,pd],[w,wd]] as any[])if(!response.ok)throw new Error(data.error||"Could not load automation controls.");
      if(ad.settings)setSettings({...ad.settings,research_enabled:Boolean(ad.settings.research_enabled),drafting_enabled:Boolean(ad.settings.drafting_enabled)});
      setRuns(ad.runs??[]);setEligibleMarkets(ad.eligible_market_count??0);setDrafts(rd.drafts??[]);setEmails(sd.emails??[]);setDomains(sd.domains??[]);
      setPaused(cd.control?.global_paused!==0);setEnvSending(Boolean(cd.environment_send_flag));setPolicies(pd.policies??[]);setWebhookEvents(wd.events??[]);if(!policyForm&&pd.policies?.length)setPolicyForm(pd.policies[0]);
    }catch(e){setError(e instanceof Error?e.message:"Could not load automation controls.");}
    finally{setBusy(false);}
  }
  useEffect(()=>{void load();},[role]);
  function draftValue(d:Draft){return draftEdits[d.id]??{recipient_email:d.recipient_email??"",sender_email:d.sender_email??"",subject:d.subject,body_text:d.body_text};}
  function updateDraft(id:string,key:"recipient_email"|"sender_email"|"subject"|"body_text",value:string){
    setDraftEdits(v=>{
      const draft=drafts.find(item=>item.id===id);
      const current=v[id]??(draft?draftValue(draft):{recipient_email:"",sender_email:"",subject:"",body_text:""});
      return {...v,[id]:{...current,[key]:value}};
    });
  }
  async function saveDraft(d:Draft){
    const values=draftValue(d);setBusy(true);setError("");setNotice("");
    try{
      const response=await fetch("/api/email-drafts/"+encodeURIComponent(d.id),{method:"PATCH",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify(values)});
      const data=await response.json() as {error?:string};if(!response.ok)throw new Error(data.error||"Could not save draft.");
      setDraftEdits(v=>{const next={...v};delete next[d.id];return next;});
      setNotice("Draft updated. Verify the recipient address and evidence before requesting approval.");await load();
    }catch(e){setError(e instanceof Error?e.message:"Could not save draft.");}
    finally{setBusy(false);}
  }
  async function saveSettings(){
    setBusy(true);setError("");setNotice("");
    try{
      const response=await fetch("/api/automation/settings",{method:"PUT",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify(settings)});
      const data=await response.json() as {error?:string};if(!response.ok)throw new Error(data.error||"Could not save settings.");
      setNotice("Automation settings saved. Changes are audited.");await load();
    }catch(e){setError(e instanceof Error?e.message:"Could not save settings.");}
    finally{setBusy(false);}
  }
  async function addSuppression(e:FormEvent<HTMLFormElement>){
    e.preventDefault();setBusy(true);setError("");setNotice("");
    try{
      const response=await fetch("/api/suppressions",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({type,value,reason})});
      const data=await response.json() as {error?:string};if(!response.ok)throw new Error(data.error||"Could not add suppression.");
      setValue("");setNotice("Suppression added and audited.");await load();
    }catch(e){setError(e instanceof Error?e.message:"Could not add suppression.");}
    finally{setBusy(false);}
  }
  async function setPause(next:boolean){
    setBusy(true);setError("");setNotice("");
    try{
      const response=await fetch("/api/sending-controls",{method:"PUT",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({global_paused:next})});
      const data=await response.json() as {error?:string};if(!response.ok)throw new Error(data.error||"Could not update global pause.");
      setPaused(next);setNotice(next?"Global sending pause is active.":envSending?"Database pause removed. The environment flag is enabled; mailbox policy and other safeguards still apply.":"Database pause removed, but the environment flag still blocks outbound sending.");await load();
    }catch(e){setError(e instanceof Error?e.message:"Could not update global pause.");}
    finally{setBusy(false);}
  }
  if(!allowed)return <section className="panel"><h2>Automation & Safety</h2><p className="muted-note">Owner or admin access is required to view automation controls and suppression records.</p></section>;
  return <section className="workspace-panel">
    <div className="section-head"><div><div className="eyebrow">PHASE A–D OPERATIONS</div><h2>Automation & Safety</h2></div><button className="secondary-button" onClick={()=>void load()} disabled={busy}>Refresh</button></div>
    {error&&<p className="error-message" role="alert">{error}</p>}{notice&&<p className="success-message" role="status">{notice}</p>}
    {drafts.length>0&&<p className="error-message" role="alert"><b>Review required:</b> {drafts.length} automated draft(s) are waiting for human review. Nothing will be sent automatically.</p>}
    <section className="panel">
      <div className="section-head"><div><h3>Research & draft pipeline</h3><p className="muted-note">Runs on the existing five-minute Cron. Eligible market targets: {eligibleMarkets}. Discovery only uses cities explicitly configured in Markets & Locations; a positive daily target and at least one city are required.</p></div><span className="tag">Draft-only</span></div>
      <div className="workspace-form">
        <label className="field"><span><input type="checkbox" checked={settings.research_enabled} onChange={e=>setSettings(v=>({...v,research_enabled:e.target.checked}))}/> Enable market discovery</span></label>
        <label className="field"><span><input type="checkbox" checked={settings.drafting_enabled} onChange={e=>setSettings(v=>({...v,drafting_enabled:e.target.checked}))}/> Enable research and draft preparation</span></label>
        <label className="field">Max discoveries per 5-minute tick<input type="number" min="0" max="5" value={settings.max_discoveries_per_tick} onChange={e=>setSettings(v=>({...v,max_discoveries_per_tick:Number(e.target.value)}))}/></label>
        <label className="field">Max drafts per 5-minute tick<input type="number" min="0" max="5" value={settings.max_drafts_per_tick} onChange={e=>setSettings(v=>({...v,max_drafts_per_tick:Number(e.target.value)}))}/></label>
        <label className="field">Review SLA (hours)<input type="number" min="1" max="168" value={settings.review_sla_hours} onChange={e=>setSettings(v=>({...v,review_sla_hours:Number(e.target.value)}))}/></label>
      </div>
      <div className="form-actions"><button className="primary-button" onClick={()=>void saveSettings()} disabled={busy}>Save automation settings</button></div>
      <p className="muted-note">No recipient email is inferred. Generated drafts remain unaddressed until a human verifies the correct contact. The pipeline never sends or schedules email.</p>
    </section>
    <section className="panel">
      <div className="section-head"><div><h3>Pending review queue</h3><p className="muted-note">{drafts.length} draft(s) awaiting human review</p></div></div>
      {drafts.length===0?<p className="empty-state">No automated drafts in the review queue yet.</p>:<div className="workspace-list">{drafts.map(d=><article className="panel workspace-row" key={d.id}>
        <div className="workspace-value"><small>Company</small><b>{d.company_name||"Unknown company"} · {d.city||""} {d.country||""}</b></div>
        <div className="workspace-value"><small>Review deadline</small><b>{d.review_deadline_at?new Date(d.review_deadline_at).toLocaleString():"Not set"} · {d.review_state}</b></div>
        <label className="field">Verified recipient email<input type="email" value={draftValue(d).recipient_email} placeholder="Enter only a published, verified company contact" onChange={e=>updateDraft(d.id,"recipient_email",e.target.value)}/></label>
        <label className="field">Sender mailbox<input value={draftValue(d).sender_email} onChange={e=>updateDraft(d.id,"sender_email",e.target.value)}/></label>
        <label className="field">Subject<input value={draftValue(d).subject} onChange={e=>updateDraft(d.id,"subject",e.target.value)}/></label>
        <label className="field">Email body<textarea rows={8} value={draftValue(d).body_text} onChange={e=>updateDraft(d.id,"body_text",e.target.value)}/></label>
        {d.website&&<p><a href={d.website} target="_blank" rel="noreferrer">Company website / evidence source</a></p>}
        <div className="form-actions"><button className="primary-button" disabled={busy} onClick={()=>void saveDraft(d)}>Save reviewed draft</button></div>
        <small>Draft only · verify recipient, sender, facts and wording before requesting approval</small>
      </article>)}</div>}
    </section>
    <section className="panel">
      <h3>Recent automation runs</h3>
      {runs.length===0?<p className="empty-state">No scheduled runs recorded yet.</p>:<div className="workspace-list">{runs.map(r=><article className="panel workspace-row" key={r.id}><b>{r.status}</b><small>{new Date(r.started_at).toLocaleString()}</small><p>{r.metrics_json}</p>{r.error_summary&&<p className="error-message">{r.error_summary}</p>}</article>)}</div>}
    </section>
    <section className="panel">
      <div className="section-head"><div><h3>Global sending control</h3><p className="muted-note">Both this pause and the environment send flag must permit sending. The environment flag is currently {envSending?"enabled":"disabled"}.</p></div><span className="tag">{paused?"Paused":"Database pause removed"}</span></div>
      <div className="form-actions"><button className="secondary-button" disabled={busy||paused} onClick={()=>void setPause(true)}>Pause all sending</button><button className="secondary-button" disabled={busy||!paused||role!=="owner"||!envSending} onClick={()=>void setPause(false)}>Remove pause</button></div>
      <p className="muted-note">{envSending?"The environment send flag is enabled. The global pause is "+(paused?"active":"removed")+". Mailbox policy and other safeguards remain separate requirements; this status does not confirm delivery readiness.":"Outbound sending remains disabled because the environment send flag is false. This dashboard cannot override that flag."}</p>
    </section>

    <section className="panel">
      <h3>Per-mailbox policy</h3>
      <p className="muted-note">Each mailbox has its own explicit enable flag, daily cap and timezone. A zero cap disables scheduling. The environment-level send flag remains an independent hard stop.</p>
      {policies.length===0?<p className="empty-state">No configured Mailflare mailboxes were returned.</p>:<>
        <label className="field">Mailbox<select value={policyForm?.mailbox_id??policies[0].mailbox_id} onChange={e=>setPolicyForm(policies.find(p=>p.mailbox_id===e.target.value)??null)}>{policies.map(p=><option key={p.mailbox_id} value={p.mailbox_id}>{p.mailbox_id}</option>)}</select></label>
        {policyForm&&<div className="workspace-form">
          <label className="field">Country code<input maxLength={2} value={policyForm.country_code??""} onChange={e=>setPolicyForm(v=>v?({...v,country_code:e.target.value.toUpperCase()}):v)}/></label>
          <label className="field">IANA timezone<input value={policyForm.timezone??""} placeholder="Europe/London" onChange={e=>setPolicyForm(v=>v?({...v,timezone:e.target.value}):v)}/></label>
          <label className="field">Daily scheduling cap (UTC day)<input type="number" min="0" max="1000" value={policyForm.daily_limit} onChange={e=>setPolicyForm(v=>v?({...v,daily_limit:Number(e.target.value)}):v)}/></label>
          <label className="field"><span><input type="checkbox" checked={policyForm.sending_enabled===1} onChange={e=>setPolicyForm(v=>v?({...v,sending_enabled:e.target.checked?1:0}):v)}/> Allow this mailbox (still requires environment send flag)</span></label>
          <div className="form-actions"><button className="primary-button" disabled={busy||role!=="owner"} onClick={async()=>{setBusy(true);setError("");try{const response=await fetch("/api/mailbox-policies",{method:"PUT",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({...policyForm,sending_enabled:policyForm.sending_enabled===1})});const data=await response.json() as {error?:string};if(!response.ok)throw new Error(data.error||"Could not save mailbox policy.");setNotice("Mailbox policy saved; environment-level sending remains disabled.");await load();}catch(e){setError(e instanceof Error?e.message:"Could not save mailbox policy.");}finally{setBusy(false);}}}>Save mailbox policy</button></div>
        </div>}
      </>}
    </section>
    <section className="panel">
      <h3>DNS authentication inspector</h3>
      <p className="muted-note">Read-only TXT lookup. Record presence is not a deliverability guarantee; DKIM inspection requires the exact selector configured by your mail provider.</p>
      <div className="workspace-form">
        <label className="field">Domain<input value={domain} onChange={e=>setDomain(e.target.value)}/></label>
        <label className="field">DKIM selector (optional)<input value={selector} onChange={e=>setSelector(e.target.value)} placeholder="e.g. resend"/></label>
        <div className="form-actions"><button className="secondary-button" disabled={busy||!domain.trim()} onClick={async()=>{setBusy(true);setError("");setDnsResult(null);try{const q=new URLSearchParams({domain,...(selector?{selector}:{})});const response=await fetch("/api/domain-auth?"+q.toString(),{credentials:"same-origin"});const data=await response.json() as Record<string,unknown>&{error?:string};if(!response.ok)throw new Error(data.error||"DNS lookup failed.");setDnsResult(data);}catch(e){setError(e instanceof Error?e.message:"DNS lookup failed.");}finally{setBusy(false);}}}>Inspect DNS records</button></div>
      </div>
      {dnsResult&&<pre className="workspace-copy">{JSON.stringify(dnsResult,null,2)}</pre>}
    </section>
    <section className="panel">
      <h3>Mailflare event intake</h3>
      <p className="muted-note">Signed receiver endpoint: <code>/api/mailflare/webhook</code>. It remains inactive until the same webhook signing secret is configured as the Revenue OS Worker secret <code>MAILFLARE_WEBHOOK_SECRET</code> and the endpoint is added in Mailflare.</p>
      <p className="muted-note">Current Mailflare event contract: inbound, outbound and failed. It does not provide distinct bounce or complaint events, so those cannot be automatically classified or suppressed yet. A failed send is not assumed to be a bounce.</p>
    </section>
    <section className="panel">
      <h3>Recent Mailflare webhook events</h3>
      {webhookEvents.length===0?<p className="empty-state">No signed Mailflare webhook events received. The receiver requires the Worker secret and a matching Mailflare webhook configuration.</p>:<div className="workspace-list">{webhookEvents.map(e=><article className="panel workspace-row" key={e.delivery_id}><b>{e.event_type}</b><small>{e.received_at} · {e.processing_status}</small><p>{e.payload_json}</p></article>)}</div>}
    </section>
    <section className="panel">
      <h3>Suppression list</h3>
      <form className="workspace-form" onSubmit={addSuppression}>
        <label className="field">Type<select value={type} onChange={e=>setType(e.target.value as "email"|"domain")}><option value="email">Email address</option><option value="domain">Entire domain</option></select></label>
        <label className="field">Value<input value={value} onChange={e=>setValue(e.target.value)} placeholder={type==="email"?"person@example.com":"example.com"} required/></label>
        <label className="field">Reason<input value={reason} onChange={e=>setReason(e.target.value)} required/></label>
        <div className="form-actions"><button className="primary-button" disabled={busy||!value.trim()}>Add suppression</button></div>
      </form>
      <div className="workspace-list">{emails.map(s=><article className="panel workspace-row" key={s.id}><b>{s.email}</b><small>{s.reason} · {s.created_at}</small></article>)}{domains.map(s=><article className="panel workspace-row" key={s.id}><b>Domain: {s.domain}</b><small>{s.reason} · {s.created_at}</small></article>)}</div>
    </section>
  </section>;
}
