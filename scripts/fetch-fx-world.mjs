// 세계 환율(원화 기준)과 3년 추이를 받아 data/fx-world.json 으로 저장한다.
// - 최신값: open.er-api.com (USD 기준, 160여 개 통화, 하루 1회 갱신)
// - 추이: Frankfurter(유럽중앙은행 기준환율, 30여 개 통화). 동·대만달러 등은 추이 없음(미확인)
// 사용: npm run fx:world
import { writeFile } from "node:fs/promises";

const getJson = async (u) => { const r = await fetch(u, { redirect: "follow" }); if (!r.ok) throw new Error(`${r.status} ${u}`); return r.json(); };
const round = (v) => Number(v.toPrecision(5));
const ymd = (d) => d.toISOString().slice(0, 10);

const latest = await getJson("https://open.er-api.com/v6/latest/USD");
if (latest.result !== "success") throw new Error("er-api 실패");
const krwUsd = latest.rates.KRW;
const krwPer = {};
for (const [c, v] of Object.entries(latest.rates)) krwPer[c] = round(krwUsd / v);

const end = new Date(); const start = new Date(end); start.setFullYear(end.getFullYear() - 3);
const hist = await getJson(`https://api.frankfurter.dev/v1/${ymd(start)}..${ymd(end)}?base=KRW`);
const days = Object.entries(hist.rates).sort(([a], [b]) => a.localeCompare(b));
const lastDate = days.at(-1)[0];
const yearAgo = new Date(lastDate); yearAgo.setFullYear(yearAgo.getFullYear() - 1);
const history = {};
for (const cur of Object.keys(days.at(-1)[1])) {
  const pts = days.filter(([, r]) => r[cur]).map(([d, r]) => [d, 1 / r[cur]]);
  const y1 = pts.filter(([d]) => d >= ymd(yearAgo)).map(([, v]) => v);
  const avg = (a) => a.reduce((s, v) => s + v, 0) / a.length;
  // 월별 표본(매달 마지막 거래일)
  const monthly = {}; for (const [d, v] of pts) monthly[d.slice(0, 7)] = v;
  history[cur] = {
    now: round(pts.at(-1)[1]),
    avg1y: round(avg(y1)), min1y: round(Math.min(...y1)), max1y: round(Math.max(...y1)),
    avg3y: round(avg(pts.map(([, v]) => v))),
    monthly: Object.entries(monthly).map(([m, v]) => [m, round(v)]),
  };
}

const out = {
  _설명: "원화 기준 환율. krwPer = 외화 1단위의 원화 값. history = 유럽중앙은행 기준환율로 만든 3년 추이(월말 값). 자동 생성 파일이니 직접 고치지 말 것(npm run fx:world).",
  fetchedAt: ymd(new Date()),
  latest: { source: "open.er-api.com (ExchangeRate-API)", url: "https://www.exchangerate-api.com", rateDate: new Date(latest.time_last_update_unix * 1000).toISOString().slice(0, 10), krwPer },
  history: { source: "Frankfurter (유럽중앙은행 기준환율)", url: "https://frankfurter.dev", from: days[0][0], to: lastDate, byCur: history },
};
await writeFile(new URL("../data/fx-world.json", import.meta.url), JSON.stringify(out, null, 1) + "\n");
console.log(`환율 ${Object.keys(krwPer).length}개 통화, 추이 ${Object.keys(history).length}개 (${days[0][0]} ~ ${lastDate})`);
