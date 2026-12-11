// 자동으로 갱신할 수 있는 데이터(기후, 미세먼지, 치안 지수, 환율)를 다시 받아 data/*.json 에 씁니다.
// 실행: npm run data:fetch   (Node 18 이상, 추가 패키지 없음)
// 에어비앤비·항공·헬스장 요금은 자동 수집이 막혀 있어 손으로 갱신합니다(README 참고).
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dataDir = path.join(root, "data");
const now = new Date();
const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`; // 현지 날짜
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130 Safari/537.36";
const regions = JSON.parse(await readFile(path.join(dataDir, "regions.json"), "utf8"));
const countries = JSON.parse(await readFile(path.join(dataDir, "countries.json"), "utf8"));
const currencies = [...new Set(Object.entries(countries).filter(([k]) => !k.startsWith("_")).map(([, c]) => c.currency))];
const only = process.argv.slice(2).find((a) => !a.startsWith("--")); // climate | safety | fx (생략하면 전부)
// --missing: 파일에 없는 지역만 받는다(지역을 추가했을 때). 받은 값은 기존 파일에 합친다.
const missingOnly = process.argv.includes("--missing");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function readOld(name) {
  try { return JSON.parse(await readFile(path.join(dataDir, name), "utf8")); } catch { return null; }
}

const round = (x, d = 1) => (x == null || Number.isNaN(x) ? null : Math.round(x * 10 ** d) / 10 ** d);
const mean = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : null);
// 429(요청 과다)·5xx 는 잠시 쉬었다가 최대 4번 다시 시도
async function fetchRetry(url) {
  for (let i = 0; ; i++) {
    const r = await fetch(url, { headers: { "user-agent": UA } });
    if (r.ok || i >= 3 || !(r.status === 429 || r.status >= 500)) return r;
    const wait = Number(r.headers.get("retry-after")) * 1000 || 15000 * (i + 1);
    console.warn(`  ${r.status}, ${Math.round(wait / 1000)}초 뒤 다시 시도`);
    await sleep(wait);
  }
}
async function getJson(url) {
  const r = await fetchRetry(url);
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.json();
}

// 1) 기후: Open-Meteo 과거 재분석(ERA5) 5년 일별 값 → 달별 평균
async function climate() {
  const START = "2021-01-01", END = "2025-12-31";
  const AQ_START = "2023-01-01", AQ_END = "2025-12-31";
  const out = {
    source: "open-meteo-archive",
    airSource: "open-meteo-air",
    fetchedAt: today,
    period: `${START}~${END}`,
    airPeriod: `${AQ_START}~${AQ_END}`,
    regions: {},
  };
  const oldC = await readOld("climate.json");
  if (missingOnly && oldC) Object.assign(out, { fetchedAt: oldC.fetchedAt, regions: { ...oldC.regions } });
  for (const r of regions) {
    if (missingOnly && out.regions[r.id]) continue;
    let w;
    try {
      w = await getJson(
      `https://archive-api.open-meteo.com/v1/archive?latitude=${r.lat}&longitude=${r.lon}&start_date=${START}&end_date=${END}&daily=temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=auto`
      );
    } catch (e) {
      console.warn("기후 실패(기존 값 유지)", r.id, e.message);
      if (oldC?.regions?.[r.id]) out.regions[r.id] = oldC.regions[r.id];
      continue;
    }
    let aq = null;
    try {
      aq = await getJson(
        `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${r.lat}&longitude=${r.lon}&start_date=${AQ_START}&end_date=${AQ_END}&hourly=pm2_5&timezone=auto`
      );
    } catch (e) {
      console.warn("미세먼지 실패", r.id, e.message);
    }
    const months = [];
    for (let m = 1; m <= 12; m++) {
      const idx = w.daily.time.map((t, i) => (Number(t.slice(5, 7)) === m ? i : -1)).filter((i) => i >= 0);
      const tmax = idx.map((i) => w.daily.temperature_2m_max[i]).filter((x) => x != null);
      const tmin = idx.map((i) => w.daily.temperature_2m_min[i]).filter((x) => x != null);
      const pr = idx.map((i) => w.daily.precipitation_sum[i]).filter((x) => x != null);
      const years = new Set(idx.map((i) => w.daily.time[i].slice(0, 4))).size || 1;
      let pm = null;
      if (aq?.hourly?.time) {
        const v = aq.hourly.time
          .map((t, i) => (Number(t.slice(5, 7)) === m ? aq.hourly.pm2_5[i] : null))
          .filter((x) => x != null);
        pm = round(mean(v), 1);
      }
      months.push({
        m,
        tmax: round(mean(tmax)),
        tmin: round(mean(tmin)),
        rainDays: round(pr.filter((x) => x >= 1).length / years),
        precipMm: round(pr.reduce((s, x) => s + x, 0) / years, 0),
        pm25: pm,
        days: tmax.length,
      });
    }
    out.regions[r.id] = months;
    console.log("기후", r.id, "12월", JSON.stringify(months[11]));
  }
  await writeFile(path.join(dataDir, "climate.json"), JSON.stringify(out, null, 1) + "\n");
}

// 2) 치안: Numbeo Crime 페이지의 Safety Index 와 입력자 수
async function safety() {
  const out = { source: "numbeo-crime", fetchedAt: today, regions: {} };
  const oldS = await readOld("safety.json");
  if (missingOnly && oldS) Object.assign(out, { fetchedAt: oldS.fetchedAt, regions: { ...oldS.regions } });
  for (const r of regions) {
    if (missingOnly && out.regions[r.id]) continue;
    const url = `https://www.numbeo.com/crime/in/${r.numbeoSlug}`;
    const res = await fetchRetry(url);
    await sleep(1500);
    if (!res.ok) {
      console.warn("치안 실패(기존 값 유지)", r.id, res.status);
      if (oldS?.regions?.[r.id]) out.regions[r.id] = oldS.regions[r.id];
      continue;
    }
    const html = (await res.text()).replace(/\s+/g, " ");
    const num = (re) => {
      const m = html.match(re);
      return m ? Number(m[1]) : null;
    };
    const text = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
    const contrib = text.match(/(\d+)\s+contributors?/i);
    const upd = text.match(/Last update:\s*([A-Za-z]+ \d{4})/i);
    out.regions[r.id] = {
      url,
      safetyIndex: num(/Safety Index:.{0,120}?([\d.]+)/),
      crimeIndex: num(/Crime Index:.{0,120}?([\d.]+)/),
      safeDay: num(/Safety walking alone during daylight.{0,200}?([\d.]+)/),
      safeNight: num(/Safety walking alone during night.{0,200}?([\d.]+)/),
      contributors: contrib ? Number(contrib[1]) : null,
      lastUpdate: upd ? upd[1] : null,
    };
    // 200 이어도 값이 없으면(차단 페이지 등) 기존 값을 지키고, 기존 값도 없으면 항목을 만들지 않는다
    if (out.regions[r.id].safetyIndex == null) {
      console.warn("치안 값 없음(기존 값 유지)", r.id);
      if (oldS?.regions?.[r.id]) out.regions[r.id] = oldS.regions[r.id];
      else delete out.regions[r.id];
      continue;
    }
    console.log("치안", r.id, JSON.stringify(out.regions[r.id]));
  }
  await writeFile(path.join(dataDir, "safety.json"), JSON.stringify(out, null, 1) + "\n");
}

// 3) 환율: open.er-api.com (USD 기준) → 1바트·1페소의 원화 값
async function fx() {
  const j = await getJson("https://open.er-api.com/v6/latest/USD");
  const krw = j.rates.KRW;
  const out = {
    source: "er-api",
    fetchedAt: today,
    rateDate: new Date(j.time_last_update_unix * 1000).toISOString().slice(0, 10),
    usd: { KRW: krw, ...Object.fromEntries(currencies.map((c) => [c, j.rates[c]])) },
    krwPer: { ...Object.fromEntries(currencies.map((c) => [c, Number((krw / j.rates[c]).toPrecision(4))])), KRW: 1 },
  };
  const missing = currencies.filter((c) => !(j.rates[c] > 0));
  if (missing.length) throw new Error(`환율 응답에 없는 통화: ${missing.join(", ")}`);
  await writeFile(path.join(dataDir, "fx.json"), JSON.stringify(out, null, 1) + "\n");
  console.log("환율", JSON.stringify(out.krwPer));
}

const jobs = { climate, safety, fx };
for (const [name, fn] of Object.entries(jobs)) {
  if (only && only !== name) continue;
  try {
    await fn();
  } catch (e) {
    console.error(`[${name}] 실패: ${e.message} — 기존 파일을 그대로 둡니다.`);
    process.exitCode = 1;
  }
}
