import { useEffect, useState } from "react";

type Market = {
  country_code: string; country_name: string; enabled: number; daily_target: number;
  min_daily_target: number; max_daily_target: number;
  locations: { mode: "all" | "selected"; regions: string[]; cities: string[]; excludedRegions: string[]; excludedCities: string[] };
  industries: string[]; timezone?: string | null;
};
type Props = { canManage: boolean };
type LocationDraft = { mode: "all" | "selected"; regions: string; cities: string; excludedRegions: string; excludedCities: string };
const emptyLocation = (): LocationDraft => ({ mode: "all", regions: "", cities: "", excludedRegions: "", excludedCities: "" });
const split = (value: string) => value.split(",").map((v) => v.trim()).filter(Boolean);

export function Markets({ canManage }: Props) {
  const [markets, setMarkets] = useState<Market[]>([]);
  const [quotaMode, setQuotaMode] = useState<"combined" | "per_country">("combined");
  const [combinedTarget, setCombinedTarget] = useState("100");
  const [locations, setLocations] = useState<Record<string, LocationDraft>>({});
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [target, setTarget] = useState("20");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function load() {
    setBusy(true);
    try {
      const response = await fetch("/api/markets", { credentials: "same-origin" });
      const data = await response.json() as { error?: string; settings?: { quota_mode?: "combined" | "per_country"; combined_daily_target?: number }; markets?: Market[] };
      if (!response.ok) throw new Error(data.error || "Could not load market settings.");
      const list = data.markets ?? [];
      setMarkets(list);
      setQuotaMode(data.settings?.quota_mode ?? "combined");
      setCombinedTarget(String(data.settings?.combined_daily_target ?? 100));
      setLocations(Object.fromEntries(list.map((m) => [m.country_code, {
        mode: m.locations?.mode ?? "all",
        regions: (m.locations?.regions ?? []).join(", "),
        cities: (m.locations?.cities ?? []).join(", "),
        excludedRegions: (m.locations?.excludedRegions ?? []).join(", "),
        excludedCities: (m.locations?.excludedCities ?? []).join(", ")
      }])));
    } catch (error) { setMessage(error instanceof Error ? error.message : "Load failed."); }
    finally { setBusy(false); }
  }
  useEffect(() => { void load(); }, []);

  async function saveSettings() {
    setBusy(true); setMessage("");
    try {
      const r = await fetch("/api/markets/settings", { method: "PUT", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ quota_mode: quotaMode, combined_daily_target: Number(combinedTarget) }) });
      const d = await r.json() as { error?: string };
      if (!r.ok) throw new Error(d.error || "Could not save settings.");
      setMessage("Quota settings saved.");
    } catch (e) { setMessage(e instanceof Error ? e.message : "Save failed."); }
    finally { setBusy(false); }
  }
  async function addCountry(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    try {
      const r = await fetch("/api/markets", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ country_code: code.trim().toUpperCase(), country_name: name.trim(), daily_target: Number(target), locations: { mode: "all", regions: [], cities: [], excludedRegions: [], excludedCities: [] }, industries: [] }) });
      const d = await r.json() as { error?: string };
      if (!r.ok) throw new Error(d.error || "Could not add country.");
      setCode(""); setName(""); setTarget("20"); await load(); setMessage("Country added.");
    } catch (e) { setMessage(e instanceof Error ? e.message : "Could not add country."); }
    finally { setBusy(false); }
  }
  async function saveMarket(m: Market) {
    const loc = locations[m.country_code] ?? emptyLocation();
    setBusy(true); setMessage("");
    try {
      const r = await fetch("/api/markets/" + m.country_code, { method: "PUT", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
        country_name: m.country_name, enabled: m.enabled === 1, daily_target: m.daily_target,
        min_daily_target: m.min_daily_target, max_daily_target: m.max_daily_target,
        locations: { mode: loc.mode, regions: split(loc.regions), cities: split(loc.cities), excludedRegions: split(loc.excludedRegions), excludedCities: split(loc.excludedCities) },
        industries: m.industries ?? [], timezone: m.timezone ?? null
      }) });
      const d = await r.json() as { error?: string };
      if (!r.ok) throw new Error(d.error || "Could not save market.");
      setMessage(m.country_name + " saved.");
    } catch (e) { setMessage(e instanceof Error ? e.message : "Save failed."); }
    finally { setBusy(false); }
  }
  const update = (code: string, patch: Partial<Market>) => setMarkets((all) => all.map((m) => m.country_code === code ? { ...m, ...patch } : m));
  const updateLocation = (code: string, patch: Partial<LocationDraft>) => setLocations((all) => ({ ...all, [code]: { ...(all[code] ?? emptyLocation()), ...patch } }));

  return <section className="panel crm-panel">
    <div className="section-head"><div><div className="eyebrow">MULTI-MARKET TARGETING</div><h2>Countries, quotas & locations</h2></div><span className="tag">Expandable</span></div>
    <p className="muted-note">Add any ISO country code. Set a combined daily target or independent targets per country. Configure regions, provinces, cities and exclusions for each market.</p>
    {message && <p className={/saved|added/i.test(message) ? "success-message" : "error-message"} role="status">{message}</p>}
    <section className="panel roadmap">
      <div className="eyebrow">DAILY QUOTA MODE</div>
      <label className="field">Allocation mode<select value={quotaMode} disabled={!canManage} onChange={(e) => setQuotaMode(e.target.value as "combined" | "per_country")}><option value="combined">Combined target across enabled countries</option><option value="per_country">Separate target for each country</option></select></label>
      <label className="field" style={{ marginTop: 12 }}>Combined daily target<input type="number" min="0" max="100000" value={combinedTarget} disabled={!canManage} onChange={(e) => setCombinedTarget(e.target.value)} /></label>
      <p className="muted-note">Country minimum/maximum limits are allocation guardrails in combined mode. In per-country mode, each enabled country's daily target applies independently.</p>
      {canManage && <button className="primary-button" disabled={busy} onClick={() => void saveSettings()}>Save quota settings</button>}
    </section>
    {canManage && <section className="panel roadmap"><div className="eyebrow">ADD MARKET</div><h2>Add a country</h2>
      <form className="market-add-form" onSubmit={addCountry}>
        <label className="field">ISO alpha-2 code<input required maxLength={2} placeholder="AE" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())}/></label>
        <label className="field">Country name<input required placeholder="United Arab Emirates" value={name} onChange={(e) => setName(e.target.value)}/></label>
        <label className="field">Daily target<input required type="number" min="0" value={target} onChange={(e) => setTarget(e.target.value)}/></label>
        <button className="primary-button" disabled={busy}>Add country</button>
      </form>
    </section>}
    {markets.map((m) => {
      const loc = locations[m.country_code] ?? emptyLocation();
      return <article className="panel roadmap" key={m.country_code}>
        <div className="section-head"><div><div className="eyebrow">{m.country_code}</div><h2>{m.country_name}</h2></div>
          <label className="market-toggle"><input type="checkbox" checked={m.enabled === 1} disabled={!canManage} onChange={(e) => update(m.country_code, { enabled: e.target.checked ? 1 : 0 })}/> Enabled</label>
        </div>
        <div className="market-fields">
          <label className="field">Daily target<input type="number" min="0" disabled={!canManage} value={m.daily_target} onChange={(e) => update(m.country_code, { daily_target: Number(e.target.value) })}/></label>
          <label className="field">Minimum allocation<input type="number" min="0" disabled={!canManage} value={m.min_daily_target} onChange={(e) => update(m.country_code, { min_daily_target: Number(e.target.value) })}/></label>
          <label className="field">Maximum allocation (0 = no cap)<input type="number" min="0" disabled={!canManage} value={m.max_daily_target} onChange={(e) => update(m.country_code, { max_daily_target: Number(e.target.value) })}/></label>
          <label className="field">Location mode<select disabled={!canManage} value={loc.mode} onChange={(e) => updateLocation(m.country_code, { mode: e.target.value as "all" | "selected" })}><option value="all">All locations in country</option><option value="selected">Only selected locations</option></select></label>
        </div>
        <div className="market-fields">
          <label className="field">States / provinces / regions<input disabled={!canManage} placeholder="Florida, Texas, Ontario" value={loc.regions} onChange={(e) => updateLocation(m.country_code, { regions: e.target.value })}/></label>
          <label className="field">Cities<input disabled={!canManage} placeholder="Miami, Houston, Toronto" value={loc.cities} onChange={(e) => updateLocation(m.country_code, { cities: e.target.value })}/></label>
          <label className="field">Excluded regions<input disabled={!canManage} value={loc.excludedRegions} onChange={(e) => updateLocation(m.country_code, { excludedRegions: e.target.value })}/></label>
          <label className="field">Excluded cities<input disabled={!canManage} value={loc.excludedCities} onChange={(e) => updateLocation(m.country_code, { excludedCities: e.target.value })}/></label>
        </div>
        {canManage && <div className="form-actions"><button className="primary-button" disabled={busy} onClick={() => void saveMarket(m)}>Save {m.country_code}</button></div>}
      </article>;
    })}
    {markets.length === 0 && !busy && <p className="empty-state">No target countries configured. Add your first market above.</p>}
    {!canManage && <p className="muted-note">Your role can view but cannot change market settings.</p>}
  </section>;
}
