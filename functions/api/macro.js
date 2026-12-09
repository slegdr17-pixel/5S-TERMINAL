const WB = "https://api.worldbank.org/v2/country";
const headers = { "Accept": "application/json", "User-Agent": "5S-Terminal/0.1 (public macro data integration)" };
async function worldBank(country, indicator, label) {
  const url = `${WB}/${country}/indicator/${indicator}?format=json&per_page=2`;
  const response = await fetch(url, { headers });
  if (!response.ok) throw new Error(`World Bank HTTP ${response.status}`);
  const json = await response.json();
  const rows = Array.isArray(json) ? json[1] : null;
  const item = rows?.find(x => x.value !== null);
  return { source: "World Bank", label, country, value: item?.value ?? null, unit: indicator.includes("ZG") ? "%" : "", period: item?.date ?? null, updated: new Date().toISOString(), url };
}
async function ecbUsdEur() {
  const url = "https://data-api.ecb.europa.eu/service/data/EXR/D.USD.EUR.SP00.A?lastNObservations=1&format=csvdata";
  const response = await fetch(url, { headers: { "Accept": "text/csv" } });
  if (!response.ok) throw new Error(`ECB HTTP ${response.status}`);
  const text = await response.text();
  const lines = text.trim().split(/\r?\n/);
  if (lines.length < 2) throw new Error("ECB returned no observations");
  const cols = lines[lines.length - 1].split(",");
  const header = lines[0].split(",");
  const value = Number(cols[header.indexOf("OBS_VALUE")]);
  const period = cols[header.indexOf("TIME_PERIOD")];
  if (!Number.isFinite(value)) throw new Error("ECB response did not contain a numeric observation");
  return { source: "European Central Bank", label: "USD / EUR reference rate", country: "Euro area", value, unit: "EUR per USD", period, updated: new Date().toISOString(), url };
}
async function fredSeries(apiKey, seriesId, label, unit) {
  const url = new URL("https://api.stlouisfed.org/fred/series/observations");
  url.search = new URLSearchParams({ series_id: seriesId, api_key: apiKey, file_type: "json", sort_order: "desc", limit: "1" });
  const response = await fetch(url, { headers });
  if (!response.ok) throw new Error(`FRED HTTP ${response.status}`);
  const json = await response.json();
  const item = json.observations?.find(x => x.value !== ".");
  return { source: "FRED", label, value: item ? Number(item.value) : null, unit, period: item?.date ?? null, updated: new Date().toISOString(), url: "https://fred.stlouisfed.org/" };
}
export async function onRequestGet({ env }) {
  const checks = await Promise.allSettled([
    worldBank("IND", "NY.GDP.MKTP.KD.ZG", "India GDP growth"),
    worldBank("USA", "NY.GDP.MKTP.KD.ZG", "United States GDP growth"),
    worldBank("IND", "FP.CPI.TOTL.ZG", "India inflation"),
    worldBank("USA", "FP.CPI.TOTL.ZG", "United States inflation"),
    ecbUsdEur()
  ]);
  const data = checks.filter(x => x.status === "fulfilled").map(x => x.value);
  const errors = checks.map((x,i)=>x.status==="rejected"?{provider:i===4?"ECB":"World Bank",message:String(x.reason?.message||x.reason)}:null).filter(Boolean);
  if (env.FRED_API_KEY) {
    const fred = await Promise.allSettled([
      fredSeries(env.FRED_API_KEY, "DGS10", "US 10-year Treasury yield", "%"),
      fredSeries(env.FRED_API_KEY, "FEDFUNDS", "Federal funds effective rate", "%"),
      fredSeries(env.FRED_API_KEY, "UNRATE", "US unemployment rate", "%")
    ]);
    fred.forEach((x)=>{if(x.status==="fulfilled")data.push(x.value);else errors.push({provider:"FRED",message:String(x.reason?.message||x.reason)});});
  }
  const providers = [
    { name:"World Bank", status:data.some(x=>x.source==="World Bank")?"connected":"error", detail:"Public indicator API; annual macro series" },
    { name:"ECB", status:data.some(x=>x.source==="European Central Bank")?"connected":"error", detail:"Daily euro foreign-exchange reference rate" },
    { name:"FRED", status:env.FRED_API_KEY?(data.some(x=>x.source==="FRED")?"connected":"error"):"needs_api_key", detail:env.FRED_API_KEY?"FRED observations API":"Add FRED_API_KEY as a Cloudflare Pages secret" },
    { name:"IMF", status:"not_configured", detail:"Dataset and API access configuration required" },
    { name:"BIS", status:"not_configured", detail:"Select SDMX datasets and series before ingestion" },
    { name:"OECD", status:"not_configured", detail:"Select SDMX datasets and series before ingestion" }
  ];
  return Response.json({ ok:data.length>0, generated_at:new Date().toISOString(), data, providers, errors, disclaimer:"Public macroeconomic and reference data. Values may be revised by publishers. Not investment advice or executable market quotes." }, { headers:{ "Cache-Control":"public, max-age=900, s-maxage=900", "Access-Control-Allow-Origin":"*" } });
}