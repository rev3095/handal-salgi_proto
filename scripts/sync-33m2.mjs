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

// 한 달 살 집(자취방)만: 숙박업 유형(호텔·모텔·펜션·게스트하우스·레지던스 등)은 뺀다.
const HOMES = new Set(["원룸건물", "오피스텔", "아파트", "단독주택", "연립빌라", "다세대주택", "다가구주택", "상가주택", "빌라", "도시형생활주택"]);
// 쉐어하우스·고시원은 자취방과 섞지 않고 따로 통계를 낸다.
const SHARED = { share: "쉐어하우스", gosiwon: "고시원" };
const skippedTypes = new Map();
const q = (s, p) => s[Math.min(s.length - 1, Math.floor(p * (s.length - 1) + 0.5))];
const changes = [];
for (const a of d.areas) {
  const towns = new Set(a.towns.split("·").map((t) => t.trim()));
  const all = await rooms(a);
  const inTown = (r) => towns.has(String(r.town).replace(/\d+가$/, "")) && Number.isFinite(r.usingFee);
  const sharedStats = {};
  for (const [k, t] of Object.entries(SHARED)) {
    const sv = all.filter((r) => r.propertyType === t && inTown(r)).map((r) => Math.round(((r.usingFee + (r.mgmtFee || 0)) * 4) / 10000) * 10000).sort((x, y) => x - y);
    sharedStats[k] = sv.length ? { low: sv[0], median: q(sv, 0.5), high: sv[sv.length - 1], n: sv.length } : { n: 0 };
  }
  a.shared = sharedStats;
  const homes = all.filter((r) => r.roomCnt === 1 && towns.has(String(r.town).replace(/\d+가$/, "")) && Number.isFinite(r.usingFee));
  for (const r of homes) if (!HOMES.has(r.propertyType) && !Object.values(SHARED).includes(r.propertyType)) skippedTypes.set(r.propertyType, (skippedTypes.get(r.propertyType) ?? 0) + 1);
  const ok = homes.filter((r) => HOMES.has(r.propertyType));
  const won = (x) => Math.round(x / 10000) * 10000;
  const v = ok.map((r) => won((r.usingFee + (r.mgmtFee || 0)) * 4)).sort((x, y) => x - y);
  if (v.length < 5) { changes.push(`${a.id}: 매물 ${v.length}건이라 갱신 안 함`); continue; }
  const disc = ok.map((r) => Number(r.longtermDiscountPer) || 0);
  const withDisc = disc.filter((x) => x > 0).sort((x, y) => x - y);
  const after = ok.map((r) => won(r.usingFee * 4 * (1 - (Number(r.longtermDiscountPer) || 0) / 100) + (r.mgmtFee || 0) * 4)).sort((x, y) => x - y);
  const next = {
    low: v[0], p25: q(v, 0.25), median: q(v, 0.5), p75: q(v, 0.75), high: v[v.length - 1], n: v.length,
    prices: v,
    discount: { share: Math.round((withDisc.length / ok.length) * 100), medianPer: withDisc.length ? q(withDisc, 0.5) : 0, medianAfter: q(after, 0.5) },
  };
  a.rent = next;
}
d.sources.rent.date = today;
d.sources.rent.sync = "scripts/sync-33m2.mjs (GitHub Actions 매주 자동 실행)";
console.log(changes.join("\n"));
console.log("숙박업 등으로 뺀 유형:", Object.fromEntries(skippedTypes));
d.sources.rent.filter = `방 1개 · 주거용 건물만(${[...HOMES].join("·")}), 호텔·모텔·펜션 등 숙박업 유형 제외`;
if (!dry) fs.writeFileSync(FILE, JSON.stringify(d, null, 2) + "\n");
