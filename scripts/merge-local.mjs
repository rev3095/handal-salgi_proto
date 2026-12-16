// 조사 결과(docs/research/*.json)를 앱 데이터(data/local.json, data/sources.json)로 합친다.
// 사용: node scripts/merge-local.mjs  — 조사 파일이 더 새 값이므로 같은 항목은 조사 쪽으로 덮어쓴다.
import fs from "fs";
const R = "docs/research", L = "data/local.json", S = "data/sources.json";
const local = JSON.parse(fs.readFileSync(L, "utf8"));
const src = JSON.parse(fs.readFileSync(S, "utf8"));
let added = 0;
const key = (x) => (typeof x === "string" ? x : x.text ?? x.label ?? JSON.stringify(x));
const mergeList = (a = [], b = []) => { const seen = new Set(a.map(key)); return [...a, ...b.filter((x) => !seen.has(key(x)))]; };
for (const f of fs.readdirSync(R).filter((x) => x.endsWith(".json"))) {
  const j = JSON.parse(fs.readFileSync(`${R}/${f}`, "utf8"));
  for (const [id, s] of Object.entries(j.sources ?? {})) if (!src.sources[id]) { src.sources[id] = s; added++; }
  for (const [id, r] of Object.entries(j.regions ?? {})) {
    const cur = (local.regions[id] ??= { channels: [], areas: [], tips: [] });
    for (const k of ["localRent", "vsBig", "terms", "budget", "mealCheap", "gyms", "listings"]) if (r[k] && Object.keys(r[k]).length) cur[k] = r[k];
    for (const k of ["channels", "areas", "tips"]) if (Array.isArray(r[k])) cur[k] = mergeList(cur[k], r[k]);
  }
  for (const [cc, c] of Object.entries(j.country ?? {})) {
    const cur = (local.countries[cc] ??= { tips: [], costs: [] });
    for (const k of ["tips", "costs"]) if (Array.isArray(c[k])) cur[k] = mergeList(cur[k], c[k]);
  }
}
fs.writeFileSync(L, JSON.stringify(local, null, 2) + "\n");
fs.writeFileSync(S, JSON.stringify(src, null, 2) + "\n");
console.log(`local.json 갱신, 새 출처 ${added}개`);
