import { useEffect, useState } from "react";
import {
  entry, flights, gyms, fx, safety, meta, countries, countryKo, curKo, curOf, toManwon,
  numbeoDatum, chickenDatum, airbnbDatum, listingDatum, flightDatum, gymListDatum, ptDatum, safetyDatum, climateDatum, fxDatum, factDatum,
  type Region,
} from "./data";
import { ACCESS_LABEL, imputedPtInfo, stayClimate, visaInfo, type Prefs, type RegionResult } from "./scoring";
import { flightLinks, lodgingLinks, mapsSearchUrl } from "./links";
import { CostTable, ScoreBreakdown, destCode } from "./Result";
import { ui } from "./copy";
import { MapView } from "./MapView";
import { LocalPanel } from "./Local";
import { zoneKo } from "./data";
import { Bar, Cite, ExtLink, LinkGroups, Section, ShortStayNote, Val, fmt, man } from "./ui";

interface Props { region: Region; result: RegionResult; prefs: Prefs; total: number }

const TABS = [
  ["sum", "요약"], ["map", "위치"], ["flight", "항공"], ["home", "숙소"], ["gym", "헬스장·PT"], ["life", "생활"], ["entry", "비자·입국"], ["check", "준비물"], ["after", "도착 후"],
] as const;

function Checklist({ storageKey, groups }: { storageKey: string; groups: { title: string; items: string[] }[] }) {
  const [done, setDone] = useState<Record<string, boolean>>(() => {
    try { return JSON.parse(localStorage.getItem(storageKey) ?? "{}"); } catch { return {}; }
  });
  useEffect(() => {
    try { localStorage.setItem(storageKey, JSON.stringify(done)); } catch { /* 저장 불가 환경에서는 메모리만 사용 */ }
  }, [done, storageKey]);
  const all = groups.flatMap((g) => g.items);
  const count = all.filter((i) => done[i]).length;
  return (
    <div>
      <p className="hint">{count} / {all.length} 완료 · 체크 상태는 이 브라우저에만 저장됩니다.</p>
      {groups.map((g) => (
        <div key={g.title}>
          <h3>{g.title}</h3>
          <ul className="checks">
            {g.items.map((i) => (
              <li key={i}>
                <label className="check">
                  <input type="checkbox" checked={!!done[i]} onChange={(e) => setDone({ ...done, [i]: e.target.checked })} />
                  <span>{i}</span>
                </label>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

export function Detail({ region: r, result, prefs, total }: Props) {
  const c = entry.countries[r.country];
  const f = flights.routes[r.id];
  const g = gyms.regions[r.id];
  const cur = curKo(r.country);
  const sc = stayClimate(r.id, prefs.checkin, prefs.checkout);
  const s = safety.regions[r.id];
  const stayDays = result.nights + 1;
  const visa = visaInfo(r.country, stayDays);
  const won = (local: number) => `약 ${fmt(Math.round((local * fx.krwPer[curOf(r.country)]) / 100) * 100)}원`;
  const form = c.arrivalForm.name as string;
  const fill = (t: string) => t.replace("{arrivalForm}", form);
  const capManwon = Math.max(30, Math.round((prefs.budget * 0.45) / (result.nights / 30) / 10) * 10);
  const originHasData = prefs.origin === flights.origin;

  return (
    <div className="stack">
      <section className="card pick">
        <div className="arrive">
          <div className="arrive-top">
            <span>{ui.pages.detail.kicker}</span>
            <span>{countryKo(r.country)} · {zoneKo(r)}</span>
          </div>
          <div className="arrive-main">
            <span className="arrive-code">{destCode(r)}</span>
            <h1 className="arrive-city">
              {r.nameKo} <small>{r.nameEn} · {r.area}</small>
            </h1>
            <span className="arrive-rank">
              {result.excluded ? <>조건에서<br />제외</> : <><b>{result.rank}</b><small>위 / {total}곳</small></>}
            </span>
          </div>
          <dl className="arrive-meta">
            <div><dt>총비용</dt><dd>{man(result.total)}</dd></div>
            <div><dt>종합</dt><dd>{result.excluded ? "—" : result.final.toFixed(1)}</dd></div>
            <div><dt>체류</dt><dd>{result.nights}박</dd></div>
            <div><dt>입국</dt><dd>{visa.feeLocal > 0 ? "비자 비용 있음" : "비자 비용 없음"}</dd></div>
          </dl>
        </div>
        <p>{r.summary}</p>
        {result.excluded && <p className="warn">{result.excluded}</p>}
        <div className="linkrow">
          <a className="btn primary" href={`#/plan/${r.id}`}>{r.nameKo} 예약 준비하기</a>
        </div>
        <nav className="tabs" aria-label="상세 항목">
          {TABS.map(([id, label]) => (
            <button key={id} type="button" onClick={() => document.getElementById(`sec-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" })}>
              {label}
            </button>
          ))}
        </nav>
      </section>

      <Section id="sec-sum" title="요약: 내 조건으로 계산한 비용과 점수" sub={`${prefs.checkin} ~ ${prefs.checkout} (${result.nights}박) · PT 주 ${prefs.ptPerWeek}회 · 예산 ${fmt(prefs.budget)}만원`}>
        <div className="stats">
          <div>
            <span className="stat-l">총비용</span>
            <span className="stat-v">{man(result.total)}</span>
            <span className={result.overBudget > 0 ? "stat-s warn" : "stat-s"}>{result.overBudget > 0 ? `예산보다 ${man(result.overBudget)} 많음` : `예산보다 ${man(prefs.budget - result.total)} 적음`}</span>
          </div>
          <div>
            <span className="stat-l">종합 점수</span>
            <span className="stat-v">{result.final.toFixed(1)}</span>
            <span className="stat-s">가성비 {result.gaseongbi.toFixed(0)} · 가심비 {result.gasimbi.toFixed(0)}</span>
          </div>
        </div>
        <CostTable r={result} />
        <h3>가심비 항목</h3>
        <ScoreBreakdown r={result} prefs={prefs} />
        {result.warnings.length > 0 && (
          <ul className="warnlist">
            {result.warnings.map((w) => <li key={w}>{w}</li>)}
          </ul>
        )}
        <div className="proscons">
          <div>
            <h3>장점</h3>
            <ul>{r.pros.map((x) => <li key={x}>{x}</li>)}</ul>
          </div>
          <div>
            <h3>단점</h3>
            <ul>{r.cons.map((x) => <li key={x}>{x}</li>)}</ul>
          </div>
        </div>
        <p className="hint">장단점 문장의 근거: <Cite d={factDatum("report-living", meta.collectedAt)} /></p>
      </Section>

      <Section id="sec-map" title="위치" sub={`${countryKo(r.country)} · ${zoneKo(r)} · ${r.area}`}>
        <MapView
          height={300}
          singleZoom={11}
          ariaLabel={`${r.nameKo} 지도`}
          pins={[{ id: r.id, lat: r.lat, lon: r.lon, label: "●", title: `${r.nameKo} (${r.nameEn})`, lines: [r.area], tone: "top", actions: [{ label: "구글 지도", href: mapsSearchUrl(r.nameEn), external: true }] }]}
        />
        <div className="linkgrid">
          <ExtLink href={mapsSearchUrl(r.nameEn)} hint="구글 지도에서 동네·거리 보기">{r.nameKo} 지도 열기</ExtLink>
          <ExtLink href={mapsSearchUrl(`gym in ${r.nameEn}`)} hint="헬스장 위치와 후기">헬스장 지도</ExtLink>
          <ExtLink href={`https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(`${r.airport} airport`)}&destination=${encodeURIComponent(r.nameEn)}`} hint="공항에서 가는 길">{r.airport} 공항 → {r.nameKo}</ExtLink>
        </div>
        <p className="hint">핀은 도시 중심 좌표입니다. 헬스장·숙소의 정확한 위치는 구글 지도에서 확인하세요.</p>
      </Section>

      <Section id="sec-flight" title="항공" sub={`조사 조건: ${flights.origin} 출발, ${flights.out} 출국 ~ ${flights.back} 귀국 왕복`}>
        <dl className="kv">
          <dt>가장 싼 경로</dt>
          <dd>
            {f.cheapest.route}
            <br />
            <Val d={flightDatum(r)} />
          </dd>
          {f.alts.map((a) => (
            <div key={a.route} className="kvrow">
              <dt>대안</dt>
              <dd>
                {a.route}
                <br />
                <Val d={{ ...flightDatum(r), v: a.price }} />
              </dd>
            </div>
          ))}
          <dt>가는 길 유형</dt>
          <dd>{ACCESS_LABEL[f.access]}</dd>
          {f.ground && (
            <>
              <dt>공항에서 이동</dt>
              <dd>
                {f.ground.label}
                <br />
                <Val d={{ v: f.ground.oneWay ? f.ground.oneWay[0] : null, unit: cur, src: f.ground.src, date: null, n: null }}>
                  {f.ground.oneWay ? `편도 ${f.ground.oneWay[0]}~${f.ground.oneWay[1]}${cur} (${won(f.ground.oneWay[0])}~)` : "미확인"}
                </Val>
                <p className="hint">{f.ground.note}</p>
              </dd>
            </>
          )}
        </dl>
        {!originHasData && <p className="warn">{prefs.origin} 출발 요금은 조사하지 않았습니다(미확인). 위 금액은 인천 출발 기준이며, 아래 링크는 {prefs.origin} 출발로 열립니다.</p>}
        <ul className="notes">
          {f.tips.map((t) => <li key={t}>{t}</li>)}
          <li>{flights.note}</li>
        </ul>
        <h3>내 날짜로 검색 ({prefs.checkin} ~ {prefs.checkout})</h3>
        <p className="hint">같은 날짜·노선으로 채운 검색 화면이 열립니다. 사이트마다 잡히는 항공사·여행사가 달라 2~3곳을 같이 보면 최저가를 놓칠 일이 줄어듭니다. 수하물 포함 여부는 결제 전에 확인하세요.</p>
        <LinkGroups items={flightLinks(r, prefs.origin, prefs.checkin, prefs.checkout)} />
      </Section>

      <Section id="sec-local" title="로컬로 구하기: 현지 월세·커뮤니티·요령" sub="대형 예약 사이트보다 싼 현지 방식">
        <LocalPanel id={r.id} country={r.country} />
      </Section>

      <Section id="sec-home" title="한 달 살 집" sub={`에어비앤비 조사 조건: ${meta.researchWindow.checkin} ~ ${meta.researchWindow.checkout}, 집 전체, 성인 1명, 추천순 첫 페이지`}>
        <dl className="kv">
          <dt>에어비앤비 월 요금 중앙값</dt>
          <dd><Val d={airbnbDatum(r, "median")} digits={1} /></dd>
          <dt>첫 페이지 최저 / 최고</dt>
          <dd>
            <Val d={airbnbDatum(r, "low")} digits={1} /> <Val d={airbnbDatum(r, "high")} digits={1} />
          </dd>
          <dt>Numbeo 1베드 월세 (연 계약)</dt>
          <dd>
            <Val d={numbeoDatum(r, "rentCenter")}>중심 {fmt(r.numbeo.rentCenter)}{cur} ({man(toManwon(r.numbeo.rentCenter, r.country))})</Val>
            <Val d={numbeoDatum(r, "rentOutside")}>외곽 {fmt(r.numbeo.rentOutside)}{cur} ({man(toManwon(r.numbeo.rentOutside, r.country))})</Val>
          </dd>
        </dl>
        <h3>저가 매물 (조회 당시 월 요금)</h3>
        <ul className="listing">
          {r.airbnb.listings.map((l) => (
            <li key={l.url}>
              <a href={l.url} target="_blank" rel="noreferrer noopener">{l.name} ↗</a>
              <Val d={listingDatum(l)} digits={1} />
            </li>
          ))}
        </ul>
        {r.localRent.length > 0 && (
          <>
            <h3>현지 직접 계약 시세</h3>
            <ul className="notes">
              {r.localRent.map((x) => (
                <li key={x.text}>
                  {x.text} <Cite d={factDatum(x.src, x.date, { n: x.n ?? null, url: x.url ?? meta.sources[x.src]?.url })} />
                </li>
              ))}
            </ul>
          </>
        )}
        {r.localRent.length === 0 && <p className="hint">현지 직접 계약 시세: <span className="grade g-X">미확인</span></p>}
        <ul className="notes">
          <li>에어비앤비 수치는 추천순 첫 페이지 표본이라 시장 전체 평균이 아닙니다. 공과금 포함, 보증금 없음 조건입니다.</li>
          <li>매물을 직접 보고 계약서에 서명하기 전에는 송금하지 마세요. 첫 3~5박만 예약하고 현지에서 방을 본 뒤 월 계약을 맺는 방법이 안전합니다.</li>
        </ul>
        {countries[r.country].shortStay && <ShortStayNote rule={countries[r.country].shortStay!} nights={result.nights} />}
        <h3>내 날짜로 검색 ({prefs.checkin} ~ {prefs.checkout})</h3>
        <LinkGroups items={lodgingLinks(r, prefs.checkin, prefs.checkout, capManwon)} />
        <details>
          <summary>현지 월세로 직접 계약할 때 확인할 것</summary>
          <ul className="checks-plain">
            <li>최소 계약 기간: 현지 임대는 장기 계약이 기본인 곳이 많아, 한 달만 빌려주는지 먼저 묻기</li>
            <li>보증금 액수와 돌려받는 조건·시점(퇴실 점검 방식)</li>
            <li>전기·수도·인터넷·관리비가 월세에 포함되는지, 따로라면 어떻게 계산하는지</li>
            <li>외국인에게 임대가 가능한지, 여권 사본 등 필요한 서류</li>
            <li>건물 규약상 단기 임대가 허용되는지(콘도·아파트)</li>
            <li>계약서를 받고, 방을 직접 본 뒤에만 송금하기</li>
          </ul>
          <p className="hint">이 앱은 현지 매물 가격을 자동으로 가져오지 않습니다. 현지 포털에 공개 API가 없고, 자동 수집은 이용약관 위반이기 때문입니다.</p>
        </details>
        <p className="hint">가격 상한 {capManwon}만원은 예산의 45%를 숙소에 쓴다고 보고 월 단위로 환산한 값입니다.</p>
      </Section>

      <Section id="sec-gym" title="헬스장·PT">
        <dl className="kv">
          <dt>평균 월 회비 (Numbeo)</dt>
          <dd>
            <Val d={numbeoDatum(r, "gym")}>{fmt(r.numbeo.gym)}{cur} ({won(r.numbeo.gym)}){r.numbeo.gymRange ? ` · 범위 ${fmt(r.numbeo.gymRange[0])}~${fmt(r.numbeo.gymRange[1])}` : ""}</Val>
          </dd>
          <dt>PT 회당</dt>
          <dd>
            <Val d={ptDatum(r)}>
              {g.pt.perSession && g.pt.status !== "included" ? `${fmt(g.pt.perSession[0])}~${fmt(g.pt.perSession[1])}${cur} (${won(g.pt.perSession[0])}~)` : g.pt.status === "included" ? "코칭 포함 회비" : "미확인"}
            </Val>
            <p className="hint">{g.pt.packs}{g.pt.flagNote ? ` · ${g.pt.flagNote}` : ""}</p>
            {g.pt.est != null && g.pt.estNote && <p className="hint">비용 계산에 쓴 값: {g.pt.status === "included" ? "" : `${fmt(g.pt.est)}${cur} — `}{g.pt.estNote}</p>}
            {g.pt.est == null && (() => { const im = imputedPtInfo(r.country); return im ? <p className="hint">PT를 받는 조건이면 {im.scope === "all" ? "다른 나라 확인값의 원화 중앙값" : "같은 나라 확인값의 중앙값"}({fmt(im.value)}{cur})을 추정치로 넣고 D등급으로 표시합니다.</p> : <p className="hint">확인된 PT 요금이 없어 총비용에 PT를 넣지 않습니다.</p>; })()}
          </dd>
        </dl>
        {g.gyms.length > 0 ? (
          <>
            <h3>가격이 확인된 헬스장 {g.gyms.length}곳</h3>
            {g.listNote && <p className="hint">{g.listNote}</p>}
            <ul className="gyms">
              {g.gyms.map((x) => (
                <li key={x.name}>
                  <div className="gym-head">
                    <b>{x.name}</b>
                    <span className="gym-price">
                      {x.monthly != null ? `월 ${fmt(x.monthly)}${cur}` : x.monthlyRange ? `월 ${fmt(x.monthlyRange[0] as number)}${x.monthlyRange[1] ? `~${fmt(x.monthlyRange[1])}` : "~"}${cur}` : "월 회비 미확인"}
                      {" · "}
                      {x.dayPass ? `일일권 ${x.dayPass[0] === x.dayPass[1] ? x.dayPass[0] : `${x.dayPass[0]}~${x.dayPass[1]}`}${cur}` : "일일권 미확인"}
                    </span>
                  </div>
                  <p className="hint">{x.area} · {x.equip}</p>
                  <p className="hint">
                    <Cite d={gymListDatum(r, x, x.monthly ?? x.monthlyRange?.[0] ?? null)} />{" "}
                    <a href={x.url ?? mapsSearchUrl(`${x.name} ${r.nameEn}`)} target="_blank" rel="noreferrer noopener">{x.url ? "공식 페이지 ↗" : "지도에서 보기 ↗"}</a>
                    {x.url && <> · <a href={mapsSearchUrl(`${x.name} ${r.nameEn}`)} target="_blank" rel="noreferrer noopener">지도 ↗</a></>}
                  </p>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p>개별 헬스장 요금: <span className="grade g-X">미확인</span></p>
        )}
        <ul className="notes">{g.notes.map((n) => <li key={n}>{n}</li>)}</ul>
        <div className="linkgrid">
          <ExtLink href={mapsSearchUrl(`gym in ${r.nameEn}`)} hint="구글 지도 검색">{r.nameKo} 헬스장 지도</ExtLink>
          <ExtLink href={mapsSearchUrl(`${countries[r.country].gymSearchLocal} ${r.nameEn}`)} hint="현지어 검색어">현지어로 검색</ExtLink>
        </div>
        <details>
          <summary>로컬 헬스장에서 PT 찾는 순서</summary>
          <ol className="notes">{gyms.howToFindPt.map((x) => <li key={x}>{x}</li>)}</ol>
          <p className="hint"><Cite d={factDatum("report-living", meta.collectedAt)} /></p>
        </details>
      </Section>

      <Section id="sec-life" title="생활: 식비·기후·치안·통신·교통">
        <dl className="kv">
          <dt>저렴한 식당 한 끼</dt>
          <dd><Val d={numbeoDatum(r, "meal")}>{r.numbeo.meal}{cur} ({won(r.numbeo.meal)})</Val></dd>
          <dt>닭가슴살 1kg</dt>
          <dd><Val d={chickenDatum(r)} /></dd>
          <dt>환율</dt>
          <dd><Val d={fxDatum(curOf(r.country))}>1{cur} = {fx.krwPer[curOf(r.country)]}원</Val></dd>
          <dt>체류 기간 기후</dt>
          <dd>
            {sc ? (
              <>
                <Val d={climateDatum(sc.tmax, "°C")}>최고 {sc.tmax}°C · 최저 {sc.tmin}°C · 강수 {sc.precipMm}mm/월</Val>
                <Val d={climateDatum(sc.pm25, "㎍/㎥", true)}>초미세먼지(PM2.5) {sc.pm25 ?? "미확인"}㎍/㎥</Val>
                <p className="hint">재분석 자료라 지점 관측값과 다를 수 있고, 약한 비가 실제보다 자주 잡힙니다.</p>
              </>
            ) : <span className="grade g-X">미확인</span>}
          </dd>
          <dt>치안 지수 (0~100, 높을수록 안전)</dt>
          <dd>
            <Val d={safetyDatum(r)} digits={1} />
            {s && <p className="hint">낮에 혼자 걷기 {s.safeDay} · 밤에 혼자 걷기 {s.safeNight} (이용자 설문 기반)</p>}
          </dd>
          <dt>외교부 여행경보</dt>
          <dd>
            <span className="grade g-X">미확인</span> 이번 조사에서 확인하지 못했습니다.{" "}
            <a href="https://www.0404.go.kr/" target="_blank" rel="noreferrer noopener">해외안전여행에서 확인 ↗</a>
          </dd>
          <dt>통신</dt>
          <dd>{c.telecom.text} <span className="grade g-X">요금 미확인</span></dd>
          <dt>현지 교통</dt>
          <dd>{c.transport.text} <span className="grade g-X">요금 미확인</span></dd>
        </dl>
      </Section>

      <Section id="sec-entry" title={`비자·입국 절차 (${c.nameKo})`}>
        <dl className="kv">
          <dt>무비자 체류</dt>
          <dd>
            <b>{c.visa.freeLabel ?? (c.visa.freeDays ? `${c.visa.freeDays}일` : "미확정")}</b>
            <p>{c.visa.text}</p>
            <Cite d={factDatum(c.visa.src, c.visa.date, { flag: c.visa.flag, n: c.visa.n ?? null, nNote: c.visa.nNote, note: c.visa.flagNote })} />
          </dd>
          <dt>내 일정 ({stayDays}일)</dt>
          <dd>
            {visa.text}
            {visa.feeLocal > 0 && <> · {fmt(visa.feeLocal)}{cur} ({won(visa.feeLocal)})</>}
            {(r.entryFees ?? []).map((x) => <p key={x.name} className="hint">+ {x.name} {fmt(x.fee)}{cur} ({won(x.fee)}) <Cite d={factDatum(x.src, x.date ?? null, { n: 1, url: x.url })} compact /></p>)}
            {visa.tier.avoidTip && <p className="warn">{visa.tier.avoidTip}</p>}
          </dd>
          <dt>사전 입국 신고</dt>
          <dd>
            <ExtLink href={c.arrivalForm.url} hint={`무료 · ${c.arrivalForm.when}`}>{c.arrivalForm.name} 공식 사이트</ExtLink>
            <p className="hint">{c.arrivalForm.note}</p>
            <Cite d={factDatum(c.arrivalForm.src, c.arrivalForm.srcDate ?? null, { n: 1 })} />
          </dd>
          <dt>확인할 곳</dt>
          <dd>{c.embassyCheck}</dd>
        </dl>
        <h3>입국 순서</h3>
        <ol className="steps">
          {c.steps.map((x: { t: string; d: string }) => <li key={x.t}><b>{x.t}</b> {x.d}</li>)}
        </ol>
        <h3>주의</h3>
        <ul className="notes">
          {c.cautions.map((x: { text: string; src: string }) => <li key={x.text}>{x.text} <Cite d={factDatum(x.src, null)} compact /></li>)}
        </ul>
        <details>
          <summary>한국 출국 절차</summary>
          <ol className="steps">{entry.departure.steps.map((x) => <li key={x.t}><b>{x.t}</b> {fill(x.d)}</li>)}</ol>
          <p className="hint">{entry.departure.note} <Cite d={factDatum(entry.departure.src, meta.collectedAt)} compact /></p>
        </details>
        <details>
          <summary>귀국 절차</summary>
          <ol className="steps">{entry.returnHome.steps.map((x) => <li key={x.t}><b>{x.t}</b> {x.d}</li>)}</ol>
        </details>
        <details>
          <summary>병역 관련 (남성)</summary>
          <ul className="notes">{entry.military.items.map((x) => <li key={x}>{x}</li>)}</ul>
          <p className="hint"><Cite d={factDatum(entry.military.src, meta.collectedAt, { n: 1 })} /></p>
        </details>
      </Section>

      <Section id="sec-check" title="준비물 체크리스트">
        <Checklist storageKey="handal-checklist" groups={entry.checklist.groups.map((x) => ({ title: x.title, items: x.items.map(fill) }))} />
        <p className="hint">{entry.checklist.note} <Cite d={factDatum(entry.checklist.src, meta.collectedAt)} compact /></p>
      </Section>

      <Section id="sec-after" title="도착 후 할 일">
        <Checklist storageKey={`handal-after-${r.id}`} groups={entry.afterArrival.groups} />
        <p className="hint">{entry.afterArrival.note} <Cite d={factDatum(entry.afterArrival.src, meta.collectedAt)} compact /></p>
        <div className="linkgrid">
          <ExtLink href={mapsSearchUrl(`supermarket in ${r.nameEn}`)} hint="구글 지도">마트 찾기</ExtLink>
          <ExtLink href={mapsSearchUrl(`hospital in ${r.nameEn}`)} hint="구글 지도">병원 찾기</ExtLink>
        </div>
      </Section>

    </div>
  );
}
