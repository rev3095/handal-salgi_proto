import { useMemo, useState } from "react";
import connJson from "../data/connectivity.json";
import connPhJson from "../data/connectivity-ph.json";
import connJpJson from "../data/connectivity-jp.json";
import connVnJson from "../data/connectivity-vn.json";
import { fx } from "./data";
import { Section, fmt } from "./ui";

interface Plan {
  brand: string; name: string; price: number; cur: string; days: number; data: string; after: string;
  src: string; check: "page" | "summary"; date: string; note?: string; perDay?: boolean; unknown?: boolean;
}
interface Group { id: string; kind: "big" | "local"; title: string; sub: string; plans: Plan[] }
type Conn = { researchedAt: string; days: number; groups: Group[]; tips: string[] };
const connTh = connJson as unknown as Conn;
const connPhRaw = connPhJson as unknown as Conn;
// 필리핀: 한국 로밍·알뜰폰 칸은 태국 파일 것을 그대로 쓰고(기간형은 나라와 무관), eSIM·현지 SIM만 필리핀 값.
const krGroups = connTh.groups.filter((g) => g.id === "kr-roaming" || g.id === "kr-mvno");
const connPh: Conn = { ...connPhRaw, groups: [...krGroups, ...connPhRaw.groups] };
const connJpRaw = connJpJson as unknown as Conn & { fx: { cur: string; krwPer: number; date: string } };
const connJp: Conn = { ...connJpRaw, groups: [...krGroups, ...connJpRaw.groups] };
const connVn: Conn = { ...(connVnJson as unknown as Conn), groups: [...krGroups, ...(connVnJson as unknown as Conn).groups] };
// fx.json에 엔화가 없어 일본 파일의 환율을 씀.
const krwPerCur = (cur: string): number | undefined => fx.krwPer[cur] ?? (cur === connJpRaw.fx.cur ? connJpRaw.fx.krwPer : undefined);
type Ctry = "TH" | "PH" | "JP" | "VN";
const META: Record<Ctry, { name: string; cur: string; unit: string; sim: string; localLabel: string }> = {
  TH: { name: "태국", cur: "THB", unit: "바트", sim: "태국 관광객 SIM 30일", localLabel: "로컬(태국 통신사·월세방)" },
  PH: { name: "필리핀", cur: "PHP", unit: "페소", sim: "필리핀 현지 SIM 데이터", localLabel: "로컬(필리핀 통신사)" },
  JP: { name: "일본", cur: "JPY", unit: "엔", sim: "일본 현지 월정액", localLabel: "로컬(일본 통신사)" },
  VN: { name: "베트남", cur: "VND", unit: "동", sim: "베트남 현지 SIM 30일 팩", localLabel: "로컬(베트남 통신사)" },
};

// 원화 환산. USD는 usd.KRW, 나머지는 krwPer 사용.
const krwOf = (p: Plan) => {
  const rate = p.cur === "KRW" ? 1 : p.cur === "USD" ? fx.usd.KRW : krwPerCur(p.cur);
  return rate ? p.price * rate : null;
};
// 30일 기준 원화(일일형은 계산하지 않음).
const per30 = (p: Plan) => {
  const k = krwOf(p);
  if (k == null || p.perDay) return null;
  return p.days >= 30 ? (k * 30) / p.days : null;
};
const sym: Record<string, string> = { KRW: "원", USD: "달러", THB: "바트", PHP: "페소", JPY: "엔", VND: "동" };
const priceText = (p: Plan) => (p.cur === "KRW" ? `${fmt(p.price)}원` : `${fmt(p.price, p.cur === "USD" ? 2 : 0)}${sym[p.cur] ?? p.cur}`);

type Filter = "all" | "big" | "local";

export function Connect() {
  const [filter, setFilter] = useState<Filter>("all");
  const [ctry, setCtry] = useState<Ctry>("TH");
  const conn = ctry === "PH" ? connPh : ctry === "JP" ? connJp : ctry === "VN" ? connVn : connTh;
  const m = META[ctry];
  const all = useMemo(() => conn.groups.flatMap((g) => g.plans.map((p) => ({ g, p, k30: per30(p) }))), [conn]);
  const ranked = all.filter((x) => x.k30 != null && x.k30 > 0).sort((a, b) => a.k30! - b.k30!);
  const cheapest = (kind: Filter) => ranked.find((x) => kind === "all" || x.g.kind === kind);
  // 브랜드별 최저가: 한국 통신사 + 알뜰폰의 30일 기간형만(일일형은 30일 환산이 커서 제외).
  const krPlans = conn.groups.filter((g) => g.id === "kr-roaming" || g.id === "kr-mvno").flatMap((g) => g.plans).filter((p) => !p.perDay && p.days >= 30);
  const brandMin = [...new Set(krPlans.map((p) => p.brand))].map((b) => krPlans.filter((p) => p.brand === b).sort((a, c) => a.price - c.price)[0]);
  const thTourist = conn.groups.find((g) => g.kind === "local")?.plans[0];
  const bigMin = ranked.find((x) => x.g.id === "kr-roaming") ?? cheapest("big");
  const localMin = ranked.find((x) => x.g.kind === "local" && x.p.price > 0);
  const maxBar = Math.max(...ranked.map((x) => x.k30!));
  const shown = conn.groups.filter((g) => filter === "all" || g.kind === filter);

  return (
    <div className="stack">
      <div className="hero">
        <p className="kicker">CONNECT · 통신</p>
        <h1>{m.name}에서 한 달, 인터넷은 얼마?</h1>
        <p>한국 통신사 로밍, 해외 eSIM, {m.name} 현지 SIM을 30일 기준 원화로 나란히 놓았습니다. 환율 1{m.unit} {krwPerCur(m.cur)}원, 1달러 {fmt(fx.usd.KRW)}원 ({fx.rateDate}).</p>
      </div>

      <div className="seg" role="radiogroup" aria-label="나라">
        {(["TH", "PH", "JP", "VN"] as Ctry[]).map((c) => (
          <label key={c} className={ctry === c ? "on" : ""}>
            <input type="radio" name="netc" checked={ctry === c} onChange={() => setCtry(c)} style={{ position: "absolute", opacity: 0 }} />
            {META[c].name}
          </label>
        ))}
      </div>

      <div className="net-summary">
        {brandMin.map((p) => (
          <div key={p.brand} className="card net-tile">
            <p className="eyebrow">{p.brand} 로밍 최저</p>
            <p className="net-big">{fmt(p.price)}원</p>
            <p className="sub">{p.name} · {p.data} · {p.days}일</p>
          </div>
        ))}
        {localMin && (
          <div className="card net-tile local">
            <p className="eyebrow">{m.name} 로컬 최저</p>
            <p className="net-big">{fmt(Math.round(localMin.k30! / 100) * 100)}원</p>
            <p className="sub">{localMin.p.brand} {localMin.p.name} · {priceText(localMin.p)}</p>
            {localMin.p.date < "2026" && <p className="hint warn">{localMin.p.date.slice(0, 4)}년 자료 · 현재 가격 미확인</p>}
          </div>
        )}
      </div>

      {bigMin && localMin && (
        <Section title="한눈에 보기" sub="30일 기준 원화. 일일형·무료 Wi-Fi는 막대에서 뺐습니다.">
          <ol className="net-bars">
            {ranked.filter((x) => x.p.price > 0).map(({ g, p, k30 }) => (
              <li key={g.id + p.brand + p.name}>
                <span className="net-label"><span className={`net-tag ${g.kind}`}>{g.kind === "local" ? "로컬" : "대형"}</span>{p.brand} · {p.name}</span>
                <span className="net-track"><span className={`net-fill ${g.kind}`} style={{ width: `${Math.max(3, (k30! / maxBar) * 100)}%` }} /></span>
                <span className="net-num">{fmt(Math.round(k30! / 100) * 100)}원</span>
              </li>
            ))}
          </ol>
          <p className="hint">
            가장 싼 한국 통신사 로밍({bigMin.p.brand} {bigMin.p.name}, {bigMin.p.data})은 소진 후 저속입니다. {thTourist && per30(thTourist) != null && <>현지에서 사면 {thTourist.brand} {thTourist.name}이 약 {fmt(Math.round(per30(thTourist)! / 100) * 100)}원입니다.</>} 한국 '하루 무제한' 로밍을 30일 내내 쓰면 33만 원이 넘습니다.
          </p>
        </Section>
      )}

      <div className="seg" role="radiogroup" aria-label="구분">
        {([["all", "전체"], ["big", "대형 업체(한국 통신사·eSIM)"], ["local", m.localLabel]] as [Filter, string][]).map(([k, l]) => (
          <label key={k} className={filter === k ? "on" : ""}>
            <input type="radio" name="netf" checked={filter === k} onChange={() => setFilter(k)} style={{ position: "absolute", opacity: 0 }} />
            {l}
          </label>
        ))}
      </div>

      {shown.map((g) => (
        <Section key={g.id} title={`${g.kind === "local" ? "로컬 · " : "대형 · "}${g.title}`} sub={g.sub}>
          <div className="tablewrap">
            <table>
              <thead>
                <tr><th>브랜드·상품</th><th>가격</th><th>30일 원화</th><th>데이터</th><th>출처</th></tr>
              </thead>
              <tbody>
                {g.plans.map((p) => {
                  const k = per30(p);
                  return (
                    <tr key={p.brand + p.name}>
                      <td><strong>{p.brand}</strong><br />{p.name}{p.note && <><br /><span className="hint">{p.note}</span></>}</td>
                      <td>{p.unknown ? "—" : <>{priceText(p)}{p.perDay ? " /일" : ` / ${p.days}일`}</>}</td>
                      <td>{p.unknown ? "미공개" : p.price === 0 ? "월세 포함" : k != null ? `${fmt(Math.round(k / 100) * 100)}원` : p.perDay && krwOf(p) != null ? <>{fmt(Math.round((krwOf(p)! * 30) / 100) * 100)}원<br /><span className="hint">매일 30일 쓸 때</span></> : "—"}</td>
                      <td>{p.data}<br /><span className="hint">{p.after}</span></td>
                      <td>
                        {p.src ? <a href={p.src} target="_blank" rel="noopener noreferrer">열기</a> : <span className="hint">출처 없음</span>}
                        <br /><span className={`hint ${p.check === "summary" ? "warn" : ""}`}>{p.check === "page" ? "페이지 확인" : "검색 요약만"} · {p.date}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Section>
      ))}

      <Section title="고르는 요령">
        <ul>{conn.tips.map((t) => <li key={t}>{t}</li>)}</ul>
        <p className="hint">조사일 {conn.researchedAt}. 요금은 자주 바뀌니 가입 전에 각 출처에서 다시 확인하세요. "검색 요약만"은 페이지를 직접 열어 확인하지 못한 값입니다.</p>
      </Section>
    </div>
  );
}
