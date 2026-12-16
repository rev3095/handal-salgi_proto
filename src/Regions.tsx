// 지역 화면: 실제 지도 + 나라 → 권역(큰 지역)별 목록. 나라·권역으로 걸러 볼 수 있습니다.
import { useMemo, useState } from "react";
import { countries, countryCodes, countryKo, meta, regions, zoneKo, type Region } from "./data";
import type { RegionResult } from "./scoring";
import { MapView, type Pin } from "./MapView";
import { mapsSearchUrl } from "./links";
import { Bar, Section, man } from "./ui";
import { ui, t } from "./copy";
import { destCode } from "./Result";

export function regionPin(r: RegionResult, top: boolean): Pin {
  const g = r.region;
  return {
    id: g.id,
    lat: g.lat,
    lon: g.lon,
    label: r.excluded ? "–" : String(r.rank),
    title: `${g.nameKo} (${g.nameEn})`,
    lines: [
      `${countryKo(g.country)} · ${zoneKo(g)}`,
      r.excluded ? `제외: ${r.excluded}` : `종합 ${r.final.toFixed(1)}점 · ${man(r.total)}`,
      `가성비 ${Math.round(r.gaseongbi)} · 가심비 ${Math.round(r.gasimbi)}`,
    ],
    actions: [
      { label: "상세 보기", href: `#/region/${g.id}` },
      { label: "구글 지도", href: mapsSearchUrl(`${g.nameEn}`), external: true },
    ],
    tone: r.excluded ? "dim" : top ? "top" : "normal",
  };
}

/** 추천 결과 등 다른 화면에서도 쓰는 지도 */
export function ResultsMap({ results, height }: { results: RegionResult[]; height?: number }) {
  const topId = results.find((r) => !r.excluded)?.region.id;
  return <MapView pins={results.map((r) => regionPin(r, r.region.id === topId))} height={height} ariaLabel="지역 지도" />;
}

export function Regions({ results }: { results: RegionResult[] }) {
  const [country, setCountry] = useState<string>("all");
  const [zone, setZone] = useState<string>("all");
  const [maxCost, setMaxCost] = useState<number>(0); // 0 = 제한 없음(만원)
  const topId = results.find((r) => !r.excluded)?.region.id;

  const shown = useMemo(
    () => results.filter((r) => (country === "all" || r.region.country === country) && (zone === "all" || r.region.zone === zone) && (!maxCost || r.total <= maxCost)),
    [results, country, zone, maxCost],
  );
  // 나라 → 권역 → 지역(종합 순위 순). 지역이 있는 권역만 보여 준다.
  const groups = countryCodes
    .filter((c) => country === "all" || c === country)
    .map((c) => ({
      code: c,
      zones: Object.entries(countries[c].zones)
        .filter(([z]) => zone === "all" || z === zone)
        .map(([z, name]) => ({ id: z, name, items: shown.filter((r) => r.region.country === c && r.region.zone === z) }))
        .filter((z) => z.items.length > 0),
    }))
    .filter((g) => g.zones.length > 0);
  const zoneOptions = country === "all" ? [] : Object.entries(countries[country].zones).filter(([z]) => regions.some((r: Region) => r.country === country && r.zone === z));

  return (
    <div className="stack">
      <div className="hero">
        <p className="kicker">{ui.pages.regions.kicker}</p>
        <h1>{t(ui.pages.regions.title)}</h1>
        <p>지도의 숫자는 현재 조건으로 계산한 종합 순위입니다. 핀을 누르면 비용과 점수가 나옵니다. 조사일 {meta.collectedAt}.</p>
      </div>

      <Section title="지도">
        <div className="chips" role="group" aria-label="총비용 상한">
          {[0, 200, 300, 400].map((v) => (
            <button key={v} type="button" className={maxCost === v ? "on" : ""} onClick={() => setMaxCost(v)}>{v ? `${v}만원 이하` : "비용 전체"}</button>
          ))}
        </div>
        <div className="chips" role="group" aria-label="나라 선택">
          <button type="button" className={country === "all" ? "on" : ""} onClick={() => { setCountry("all"); setZone("all"); }}>전체</button>
          {countryCodes.map((c) => (
            <button key={c} type="button" className={country === c ? "on" : ""} onClick={() => { setCountry(c); setZone("all"); }}>
              {countryKo(c)} {results.filter((r) => r.region.country === c).length}
            </button>
          ))}
        </div>
        {zoneOptions.length > 1 && (
          <div className="chips sub" role="group" aria-label="권역 선택">
            <button type="button" className={zone === "all" ? "on" : ""} onClick={() => setZone("all")}>{countryKo(country)} 전체</button>
            {zoneOptions.map(([z, name]) => (
              <button key={z} type="button" className={zone === z ? "on" : ""} onClick={() => setZone(z)}>{name}</button>
            ))}
          </div>
        )}
        <MapView pins={shown.map((r) => regionPin(r, r.region.id === topId))} ariaLabel="지역 지도" />
        <p className="hint">
          <span className="pin pin-top inline">1</span> 추천 1순위 <span className="pin pin-normal inline">2</span> 그 밖의 순위 <span className="pin pin-dim inline">–</span> 조건에서 제외 · 지도를 한 번 누르면 휠로 확대할 수 있습니다. 지도 타일은 OpenStreetMap에서 받아 옵니다.
        </p>
      </Section>

      {groups.map((g) => (
        <Section key={g.code} title={`${countryKo(g.code)} · 권역별`}>
          {g.zones.map((z) => (
            <div key={z.id} className="zone">
              <h3>
                {z.name} <small>{z.items.length}곳</small>
              </h3>
              <div className="ranklist">
                {z.items.map((r) => (
                  <a className={`rank${r.excluded ? " dim" : ""}`} key={r.region.id} href={`#/region/${r.region.id}`}>
                    <span className="rank-n">{r.excluded ? "제외" : r.rank}</span>
                    <span className="rank-main">
                      <span className="code-chip">{destCode(r.region)}</span> <b>{r.region.nameKo}</b> <small>{r.region.area} · {man(r.total)}</small>
                      <span className="hint">{r.region.summary}</span>
                      <Bar value={r.gaseongbi} cls="f-val" label="가성비" />
                      <Bar value={r.gasimbi} cls="f-sat" label="가심비" />
                    </span>
                    <span className="rank-score">{r.excluded ? "—" : r.final.toFixed(1)}</span>
                  </a>
                ))}
              </div>
            </div>
          ))}
        </Section>
      ))}
    </div>
  );
}
