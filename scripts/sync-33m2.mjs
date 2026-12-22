// 삼삼엠투 공개 지도 API로 국내 지역별 방 1개 단기임대 4주 시세를 다시 계산한다.
// - robots.txt가 막지 않는 공개 지도 API만, 지역당 최대 30쪽(1,500건), 요청 사이 1초 대기.
// - 개별 매물 정보는 저장하지 않고 통계(최저·중앙·최고·건수)만 저장한다.
// - 지역 범위: 지역 중심 좌표 주변 상자 안에서 towns(동 이름)에 속한 매물만.
// 사용: node scripts/sync-33m2.mjs [--dry]
import fs from "node:fs";

const FILE = "docs/research/kr-local-2026.json";
const dry = process.argv.includes("--dry");
const d = JSON.parse(fs.readFileSync(FILE, "utf8"));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);

async function rooms(a) {
  const [dLat, dLon] = [0.06, 0.08];
  const out = [];
  for (let page = 1; page <= 30; page++) {
    const q = new URLSearchParams({ swLat: a.lat - dLat, swLng: a.lon - dLon, neLat: a.lat + dLat, neLng: a.lon + dLon, size: "50", page: String(page) });
    const res = await fetch(`https://web.33m2.co.kr/v1/use-auth/map/rooms?${q}`, { headers: { "User-Agent": "handal-salgi-sync (weekly stats)" } });
    if (!res.ok) throw new Error(`${a.id} HTTP ${res.status}`);
    const j = await res.json();
    const c = j?.data?.content ?? [];
    out.push(...c);
    await sleep(1000);
    if (j?.data?.last || c.length === 0) break;
  }
  return out;
}

const q = (s, p) => s[Math.min(s.length - 1, Math.floor(p * (s.length - 1) + 0.5))];
const changes = [];
for (const a of d.areas) {
  const towns = new Set(a.towns.split("·").map((t) => t.trim()));
  const all = await rooms(a);
  const v = all
    .filter((r) => r.roomCnt === 1 && towns.has(String(r.town).replace(/\d+가$/, "")) && Number.isFinite(r.usingFee))
    .map((r) => Math.round(((r.usingFee + (r.mgmtFee || 0)) * 4) / 10000) * 10000)
    .sort((x, y) => x - y);
  if (v.length < 5) { changes.push(`${a.id}: 매물 ${v.length}건이라 갱신 안 함`); continue; }
  const next = { low: v[0], median: q(v, 0.5), high: v[v.length - 1], n: v.length };
  changes.push(`${a.id}: 중앙값 ${a.rent.median / 1e4}→${next.median / 1e4}만, ${a.rent.n}→${next.n}건 (상자 안 전체 ${all.length}건)`);
  a.rent = next;
}
d.sources.rent.date = today;
d.sources.rent.sync = "scripts/sync-33m2.mjs (GitHub Actions 매주 자동 실행)";
console.log(changes.join("\n"));
if (!dry) fs.writeFileSync(FILE, JSON.stringify(d, null, 2) + "\n");
