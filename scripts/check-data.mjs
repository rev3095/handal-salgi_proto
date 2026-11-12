// 시드 데이터의 빠진 연결을 찾습니다: 지역마다 항공·헬스장·기후·치안 항목이 있는지, 출처 id가 등록돼 있는지.
// 실행: npm run check
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "data");
const load = async (f) => JSON.parse(await readFile(path.join(dir, f), "utf8"));
const [regions, sources, flights, gyms, entry, climate, safety, fx] = await Promise.all(
  ["regions.json", "sources.json", "flights.json", "gyms.json", "entry.json", "climate.json", "safety.json", "fx.json"].map(load)
);
const errors = [];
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
for (const r of regions) {
  if (!flights.routes[r.id]) errors.push(`${r.id}: flights.json 에 경로 없음`);
  if (!gyms.regions[r.id]) errors.push(`${r.id}: gyms.json 에 항목 없음`);
  if (climate.regions[r.id]?.length !== 12) errors.push(`${r.id}: climate.json 12개월 자료 없음`);
  if (!safety.regions[r.id]) errors.push(`${r.id}: safety.json 에 항목 없음`);
  if (!(r.airbnb.median > 0)) errors.push(`${r.id}: 에어비앤비 중앙값 없음`);
  if (!r.airbnb.listings.length) errors.push(`${r.id}: 저가 매물 없음`);
}
if (!(fx.krwPer.THB > 0 && fx.krwPer.PHP > 0)) errors.push("fx.json: 환율 없음");
if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log(`데이터 점검 통과: 지역 ${regions.length}곳, 출처 ${known.size}개`);
