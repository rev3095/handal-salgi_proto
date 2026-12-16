// 매물 둘러보기: 예산 입력 없이 바로 지역별 현지 월세·직거래 매물·현지 사이트를 본다.
// 가격은 현지 커뮤니티·현지 매물 사이트 조사값(data/local.json, data/direct.json)만 쓰고, 원화는 현재 환율로 환산.
import { useState } from "react";
import localJson from "../data/local.json";
import directJson from "../data/direct.json";
import { regions, countries, countryKo, fx, krwPerEff, bestRoute, exchange } from "./data";
import { MapView, type Pin } from "./MapView";
import { krAreas, krGroups } from "./KrLocal";
import { fmt } from "./ui";
import { mapsSearchUrl } from "./links";
import { priceUnit } from "./Guide";

type Rent = { low?: number | null; median: number | null; high?: number | null; n?: number | null; currency: string; date?: string; check?: string };
type Channel = { kind: string; name: string; url: string; lang?: string; how?: string };
type Listing = { name: string; area: string; type: string; price: number; currency?: string; date: string; url: string; stale?: boolean; terms?: string; check?: string; local?: boolean; country?: string };
type LocalListing = { name: string; area?: string; type: string; monthly: number | null; currency: string; url: string | null; terms?: string; date?: string; check?: string };
const local = localJson as unknown as { regions: Record<string, { channels: Channel[]; localRent?: { studio?: Rent; room?: Rent }; listings?: LocalListing[] }> };
const direct = directJson as unknown as { regions: Record<string, { searchUrl: string; listings: Listing[] }> };

const curCountry = Object.fromEntries(Object.entries(countries as Record<string, { currency: string }>).map(([k, c]) => [c.currency, k]));
/** 환전 후 실제 원화(현지 환전 시세 반영, 없으면 기준환율) */
const krwOf = (cur: string) => (curCountry[cur] ? krwPerEff(curCountry[cur]) : fx.krwPer[cur]);
const won = (v: number | null | undefined, cur: string) => {
  const k = krwOf(cur);
  return v != null && k ? `약 ${fmt(Math.round((v * k) / 10000))}만원` : "";
};
const TYPE_KO: Record<string, string> = { room: "방", studio: "스튜디오", "1br": "1BR", house: "집", condo: "콘도", share: "셰어" };

function RentLine({ label, r }: { label: string; r?: Rent }) {
  if (!r || r.median == null) return <div className="bw-rent"><span className="l">{label}</span><span className="v muted">미확인</span></div>;
  return (
    <div className="bw-rent">
      <span className="l">{label}</span>
      <span className="v">{won(r.median, r.currency)}<small>/월</small></span>
      <span className="s">{fmt(r.median)} {r.currency}{r.low != null && r.high != null ? ` · ${fmt(r.low)}~${fmt(r.high)}` : ""}{r.n ? ` · ${r.n}건` : ""}{r.check === "summary" ? " · 검색 요약" : ""}</span>
    </div>
  );
}

export function Browse({ go }: { go: (h: string) => void }) {
  const cs = [...new Set(regions.map((r) => r.country))];
  const [c, setC] = useState<string>("all");
  const [kind, setKind] = useState<"all" | "room" | "studio">("all");
  const [maxWon, setMaxWon] = useState<number>(0); // 만원, 0 = 제한 없음
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const toWon = (p: number, cur: string) => (krwOf(cur) ? (p * krwOf(cur)) / 10000 : Infinity);
  const list = regions
    .filter((r) => c === "all" || r.country === c)
    .map((r) => {
      const l = local.regions[r.id];
      const cur = (countries as Record<string, { currency: string }>)[r.country]?.currency ?? "";
      const base = l?.localRent?.room?.median ?? l?.localRent?.studio?.median ?? null;
      const cheapKrw = base != null && krwOf(cur) ? base * krwOf(cur) : Infinity;
      return { r, l, cur, cheapKrw };
    })
    .sort((a, b) => a.cheapKrw - b.cheapKrw);
  // 국내(한국) 핀: 방 1개 단기임대 4주 중앙값(공과금 대부분 포함). 해외 핀(월세)과 기준이 달라 팝업에 적는다
  const krPins: Pin[] = c === "all" || c === "KR" ? krAreas.map((a) => ({
    id: `kr-${a.id}`, lat: a.lat, lon: a.lon, wide: true,
    label: `${Math.round(a.rent.median / 10000)}만원`,
    tone: "normal",
    title: `${a.name} · 한국(${krGroups.find((g) => g.id === a.group)?.name ?? ""})`,
    lines: [
      `단기임대 방 1개 4주 중앙값 ${fmt(Math.round(a.rent.median / 10000))}만원 (매물 ${a.rent.n}건, ${fmt(Math.round(a.rent.low / 10000))}~${fmt(Math.round(a.rent.high / 10000))}만원)`,
      "관리비·공과금 대부분 포함, 청소비·보증금(반환) 제외. 출처 삼삼엠투 2026-12-17",
      `이동: ${a.access}`,
    ],
    actions: [{ label: "국내 비교 보기", href: "#/korea" }],
  })) : [];

  return (
    <div className="stack">
      <section className="card bw-hero">
        <h1>현지 매물 바로 보기</h1>
        <p>예산을 정하지 않아도 됩니다. 현지인이 쓰는 매물 사이트·커뮤니티에서 조사한 월세를 원화로 바꿔 싼 순서로 보여 줍니다. 에어비앤비 같은 해외 예약 사이트 가격이 아닙니다.</p>
        <div className="chips" role="group" aria-label="나라 선택">
          <button type="button" className={c === "all" ? "on" : ""} onClick={() => setC("all")}>전체</button>
          {cs.map((x) => <button key={x} type="button" className={c === x ? "on" : ""} onClick={() => setC(x)}>{countryKo(x)}</button>)}
          <button type="button" className={c === "KR" ? "on" : ""} onClick={() => setC("KR")}>한국</button>
        </div>
        <div className="chips" role="group" aria-label="방 종류">
          {([["all", "모든 방"], ["room", "방 한 칸·하숙"], ["studio", "스튜디오·1BR·집"]] as const).map(([k, t]) => (
            <button key={k} type="button" className={kind === k ? "on" : ""} onClick={() => setKind(k)}>{t}</button>
          ))}
        </div>
        <div className="chips" role="group" aria-label="월세 상한">
          {[0, 30, 50, 80].map((v) => (
            <button key={v} type="button" className={maxWon === v ? "on" : ""} onClick={() => setMaxWon(v)}>{v ? `월 ${v}만원 이하` : "가격 전체"}</button>
          ))}
        </div>
        <p className="hint">가격이 어떻게 나왔고 어떻게 계약하는지는 <a href="#/guide">계약 가이드</a>, 현지 사이트에서 직접 찾고 현지어로 문의하려면 <a href={c === "all" ? "#/community" : `#/community/${c}`}>해외 커뮤니티</a>를 보세요. 원화는 이번 주 환율 기준 환산값입니다. <a href="#/input">조건 넣고 추천받기 →</a></p>
      </section>

      <section className="card bw-map">
        <MapView
          height={460}
          ariaLabel="지역별 현지 월세 지도"
          pins={[...krPins, ...list.map(({ r, l, cur }, i): Pin => {
            const room = l?.localRent?.room, studio = l?.localRent?.studio;
            const base = room?.median ?? studio?.median ?? null;
            const v = base != null && krwOf(cur) ? Math.round((base * krwOf(cur)) / 10000) : null;
            const b = bestRoute(r.country);
            const where = exchange.countries[r.country]?.regionsWhere?.[r.id];
            return {
              id: r.id, lat: r.lat, lon: r.lon, wide: true,
              label: v != null ? `${v}만원` : "미확인",
              tone: i === 0 && v != null ? "top" : v == null ? "dim" : "normal",
              title: `${r.nameKo} · ${countryKo(r.country)}`,
              lines: [
                room?.median != null ? `방 한 칸 ${won(room.median, cur)} (${fmt(room.median)} ${cur})` : "방 한 칸 미확인",
                studio?.median != null ? `스튜디오 ${won(studio.median, cur)} (${fmt(studio.median)} ${cur})` : "스튜디오 미확인",
                b ? `환전: ${b.label} 기준(기준환율 대비 ${b.vsMidPct}%)` : "환전: 기준환율 기준(현지 환전 시세 조사 중)",
                ...(where ? [`환전할 곳(장소 확인 전): ${where}`] : []),
              ],
              actions: [
                { label: "지역 자세히", href: `#/region/${r.id}` },
                ...(where ? [{ label: "환전소 지도", href: mapsSearchUrl(`${where.split(/[·,]/)[0]} ${r.nameEn}`), external: true }] : []),
              ],
            };
          })]}
        />
        <p className="hint">핀의 금액은 해외는 방 한 칸(없으면 스튜디오) 월세 중앙값을 <b>환전 후 원화</b>로 바꾼 값, 한국은 단기임대 방 1개 4주 중앙값입니다. 나라를 누르면 그 나라만 보입니다. 핀을 누르면 상세가 나옵니다.</p>
      </section>

      {c === "KR" && <section className="card"><p>국내 지역은 매물 목록 대신 <a href="#/korea">국내 한달살기</a>에서 제주·수도권 로컬·지방 로컬·지방 신도시를 방값·식비·인프라로 비교합니다.</p></section>}
      <div className="bw-grid">
        {list.map(({ r, l, cur }) => {
          const d = direct.regions[r.id];
          // 직거래 글(direct.json) + 현지 사이트·커뮤니티 매물(local.json listings), 주소가 같으면 한 번만
          const all: Listing[] = [...(d?.listings ?? []), ...(l?.listings ?? []).filter((x) => x.monthly != null && x.url).map((x) => ({ name: x.name, area: x.area ?? "", type: x.type, price: x.monthly as number, currency: x.currency, date: x.date ?? "", url: x.url as string, stale: (x as { stale?: boolean }).stale, terms: x.terms, check: x.check, local: true }))];
          const seen = new Set<string>();
          const uniq = all.filter((x) => !seen.has(x.url) && !!seen.add(x.url));
          const fit = uniq
            .filter((x) => kind === "all" || (kind === "room" ? x.type === "room" : x.type !== "room"))
            .filter((x) => !maxWon || toWon(x.price, x.currency ?? cur) <= maxWon)
            .sort((a, b) => Number(!!a.stale) - Number(!!b.stale) || a.price - b.price); // 오래된 글은 뒤로
          const top = open[r.id] ? fit : fit.slice(0, 5);
          const ch = (l?.channels ?? []).filter((x) => x.kind !== "big").slice(0, 4);
          return (
            <article key={r.id} id={`bw-${r.id}`} className="card bw-card">
              <header>
                <h2>{r.nameKo} <small>{countryKo(r.country)} · {r.area}</small></h2>
              </header>
              <div className="bw-rents">
                <RentLine label="방 한 칸·하숙" r={l?.localRent?.room} />
                <RentLine label="스튜디오·원룸" r={l?.localRent?.studio} />
              </div>
              {top.length > 0 && (
                <ul className="bw-list">
                  {top.map((x) => (
                    <li key={x.url}>
                      <span className="bw-l"><a href={x.url} target="_blank" rel="noreferrer noopener"><span className="tag">{TYPE_KO[x.type] ?? x.type}</span> {x.name} ↗{x.stale && <small className="stale-tag"> 1년 넘은 글</small>}</a>
                      {x.area && <a className="map-pin" href={mapsSearchUrl(`${x.area}, ${r.nameEn}`)} target="_blank" rel="noreferrer noopener" title="구글 지도에서 동네 위치 보기">📍 {x.area}</a>}</span>
                      <b>{fmt(x.price)} {x.currency ?? cur} <small>{won(x.price, x.currency ?? cur)}</small></b>
                      <small className="bw-why">근거: {priceUnit(x)} · 게시·조사일 {x.date || "미확인"} · {x.check === "summary" ? "검색 요약" : x.check === "page" ? "페이지 확인" : x.local ? "확인 방식 미확인" : "직거래 글 페이지"} · 지불·계약 방식은 <a href={`#/guide/${r.country}`}>계약 가이드</a></small>
                    </li>
                  ))}
                </ul>
              )}
              {fit.length > 5 && (
                <button type="button" className="btn ghost sm" onClick={() => setOpen({ ...open, [r.id]: !open[r.id] })}>{open[r.id] ? "접기" : `매물 ${fit.length}건 모두 보기`}</button>
              )}
              {ch.length > 0 && (
                <div className="bw-ch">
                  {ch.map((x) => <a key={x.url} className="btn ghost sm" href={x.url} target="_blank" rel="noreferrer noopener" title={x.how}>{x.name} ↗</a>)}
                </div>
              )}
              <button type="button" className="btn sm" onClick={() => go(`#/region/${r.id}`)}>지역 자세히</button>
            </article>
          );
        })}
      </div>
      <p className="hint">매물 글은 이미 마감됐을 수 있습니다. 방을 직접 보고 계약서를 받기 전에는 송금하지 마세요.</p>
    </div>
  );
}
