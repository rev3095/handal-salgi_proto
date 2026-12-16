// 직거래 매물: 현지인이 공개로 올린 임대 글(PH.rentals에서 손으로 옮김). data/direct.json
import { useState } from "react";
import directJson from "../data/direct.json";
import { fx, regions, countries } from "./data";
import { fmt } from "./ui";
import { mapsSearchUrl } from "./links";

interface Listing { name: string; area: string; type: "room" | "studio" | "1br" | "house"; price: number; terms: string | null; date: string; url: string }
const direct = directJson as unknown as {
  note: string;
  source: { name: string; url: string; checked: string };
  regions: Record<string, { searchUrl: string; listings: Listing[] }>;
};

const TYPE_KO: Record<Listing["type"], string> = { room: "방", studio: "스튜디오", "1br": "1BR", house: "집" };
const FILTERS = [["all", "전체"], ["room", "방"], ["studio", "스튜디오·1BR"]] as const;

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

export function DirectListings({ id }: { id: string }) {
  const d = direct.regions[id];
  const [f, setF] = useState<(typeof FILTERS)[number][0]>("all");
  if (!d || d.listings.length === 0) return null;
  const shown = d.listings
    .filter((l) => f === "all" || (f === "room" ? l.type === "room" : l.type === "studio" || l.type === "1br"))
    .sort((a, b) => a.price - b.price);
  const cur = countries[regions.find((r) => r.id === id)!.country].currency;
  const sym = cur === "PHP" ? "₱" : "";
  const unit = sym ? "" : ` ${cur}`;
  const krw = fx.krwPer[cur];
  const man = (p: number) => (krw ? ` (약 ${fmt(Math.round((p * krw) / 10000))}만원)` : "");
  const med = shown.length ? median(shown.map((l) => l.price)) : null;

  return (
    <div className="direct">
      <h3>직거래 매물 {d.listings.length}건</h3>
      <p className="hint">
        현지인이 페이스북 등에 공개로 올린 임대 글입니다. 링크를 누르면 원글로 가서 집주인에게 직접 연락할 수 있습니다.
        에어비앤비보다 훨씬 싸지만 대부분 장기 계약 조건이라, 한두 달만 살 수 있는지 먼저 물어봐야 합니다.
      </p>
      <div className="direct-filter" role="tablist">
        {FILTERS.map(([k, label]) => (
          <button key={k} type="button" role="tab" aria-selected={f === k} className={f === k ? "on" : ""} onClick={() => setF(k)}>
            {label}
          </button>
        ))}
        {med != null && <span className="hint">월세 중앙값 <b>{sym}{fmt(med)}{unit}</b>{man(med)} · {shown.length}건</span>}
      </div>
      <ul className="listing direct-list">
        {shown.map((l) => (
          <li key={l.url}>
            <span>
              <span className="tag">{TYPE_KO[l.type]}</span> <a href={l.url} target="_blank" rel="noreferrer noopener">{l.name} ↗</a>
              <small className="hint"> · <a href={mapsSearchUrl(`${l.area}, ${regions.find((r) => r.id === id)!.nameEn}`)} target="_blank" rel="noreferrer noopener">📍 {l.area}</a> · 게시 {l.date}</small>
              {l.terms && <small className="direct-terms">{l.terms}</small>}
            </span>
            <b>{sym}{fmt(l.price)}{unit}<small className="hint">/월{man(l.price)}</small></b>
          </li>
        ))}
      </ul>
      <p className="hint">
        출처: <a href={d.searchUrl} target="_blank" rel="noreferrer noopener">{direct.source.name}에서 더 보기 ↗</a> (조사일 {direct.source.checked}).
        게시물이 이미 마감됐을 수 있습니다. 방을 직접 보고 계약서를 받기 전에는 송금하지 마세요.
      </p>
    </div>
  );
}
