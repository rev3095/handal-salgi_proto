// 시드 데이터의 빠진 연결을 찾습니다: 지역마다 항공·헬스장·기후·치안 항목이 있는지, 출처 id가 등록돼 있는지.
// 실행: npm run check
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "data");
const load = async (f) => JSON.parse(await readFile(path.join(dir, f), "utf8"));
const [regions, sources, flights, gyms, entry, climate, safety, fx, countriesRaw] = await Promise.all(
  ["regions.json", "sources.json", "flights.json", "gyms.json", "entry.json", "climate.json", "safety.json", "fx.json", "countries.json"].map(load)
);
const countries = Object.fromEntries(Object.entries(countriesRaw).filter(([k]) => !k.startsWith("_")));
const errors = [];
const warnings = [];
const known = new Set(Object.keys(sources.sources));
const srcKeys = new Set(["src", "src2", "officialSrc", "source", "airSource"]);
function walk(node, where) {
  if (Array.isArray(node)) return node.forEach((x, i) => walk(x, `${where}[${i}]`));
  if (node && typeof node === "object")
    for (const [k, v] of Object.entries(node)) {
      if (srcKeys.has(k) && typeof v === "string" && !known.has(v)) errors.push(`${where}.${k}: 등록되지 않은 출처 "${v}"`);
      if (k === "listSrc") v.forEach((s) => known.has(s) || errors.push(`${where}.listSrc: 등록되지 않은 출처 "${s}"`));
      walk(v, `${where}.${k}`);
    }
}
Object.entries({ regions, flights, gyms, entry, climate, safety, fx }).forEach(([n, d]) => walk(d, n));
// 나라 설정: 통화·환율·비자 단계·링크·입국 절차가 모두 있어야 계산과 화면이 돈다
for (const [code, c] of Object.entries(countries)) {
  for (const k of ["nameKo", "currency", "currencyKo", "returnTicketNote", "gymSearchLocal"]) if (!c[k]) errors.push(`countries.${code}: ${k} 없음`);
  if (!(fx.krwPer[c.currency] > 0)) errors.push(`countries.${code}: fx.json 에 ${c.currency} 환율 없음 (npm run data:fetch fx)`);
  for (const k of ["esim", "rideHail"]) if (!/^https:\/\//.test(c.links?.[k]?.url ?? "")) errors.push(`countries.${code}: links.${k}.url 없음`);
  const tiers = c.visa?.tiers ?? [];
  if (!tiers.length) errors.push(`countries.${code}: visa.tiers 없음`);
  tiers.forEach((t, i) => {
    const last = i === tiers.length - 1;
    if (last !== (t.untilDay == null)) errors.push(`countries.${code}: visa.tiers[${i}] untilDay 는 마지막 단계만 null 이어야 함`);
    if (i > 0 && !last && !(t.untilDay > tiers[i - 1].untilDay)) errors.push(`countries.${code}: visa.tiers[${i}] untilDay 가 앞 단계보다 커야 함`);
    if (!(t.score >= 0 && t.score <= 100) || !(t.fee >= 0) || !t.text) errors.push(`countries.${code}: visa.tiers[${i}] score(0~100)·fee·text 확인`);
  });
  const e = entry.countries[code];
  if (!e) errors.push(`countries.${code}: entry.json 의 countries 에 입국 절차 없음`);
  else for (const k of ["visa", "arrivalForm", "steps", "cautions", "telecom", "transport", "embassyCheck"]) if (!e[k]) errors.push(`entry.countries.${code}: ${k} 없음`);
}
for (const r of regions) {
  if (countries[r.country] && !countries[r.country].zones?.[r.zone]) errors.push(`${r.id}: countries.json 의 ${r.country}.zones 에 없는 권역 "${r.zone}"`);
  if (!countries[r.country]) errors.push(`${r.id}: countries.json 에 없는 나라 "${r.country}"`);
  if (flights.routes[r.id]?.access === "separate" && !flights.routes[r.id].via) errors.push(`${r.id}: 별도 발권인데 flights.json 에 via(경유 공항) 없음`);
  if (!flights.routes[r.id]) errors.push(`${r.id}: flights.json 에 경로 없음`);
  if (!gyms.regions[r.id]) errors.push(`${r.id}: gyms.json 에 항목 없음`);
  if (climate.regions[r.id]?.length !== 12) errors.push(`${r.id}: climate.json 12개월 자료 없음`);
  if (!safety.regions[r.id]) warnings.push(`${r.id}: 치안 지수 없음(화면에 미확인, 계산은 중립 50) — npm run data:fetch -- safety --missing`);
  if (!(r.airbnb.median > 0)) errors.push(`${r.id}: 에어비앤비 중앙값 없음`);
  if (!r.airbnb.listings.length) errors.push(`${r.id}: 저가 매물 없음`);
}
if (!(fx.krwPer.THB > 0 && fx.krwPer.PHP > 0)) errors.push("fx.json: 환율 없음");
if (warnings.length) console.warn(["경고:", ...warnings].join(String.fromCharCode(10)));
if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log(`데이터 점검 통과: 나라 ${Object.keys(countries).length}곳, 지역 ${regions.length}곳, 출처 ${known.size}개`);
