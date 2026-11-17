// 예약 준비: 고른 지역 하나를 기준으로 항공·숙소·보험·입국 신고·통신·교통·헬스장·비자를
// 예약 순서대로 늘어놓고, 각 단계에서 조회·예약 사이트로 보냅니다. 결제는 전부 외부 사이트에서 합니다.
// 사용자는 단계마다 상태와 실제 결제 금액을 적고, 그 합계를 추정치·예산과 비교합니다.
import { useEffect, useMemo, useState } from "react";
import { countries, countryKo, entry, flights, gyms, toManwon, type Region } from "./data";
import { visaInfo, type Prefs, type RegionResult } from "./scoring";
import { esimLinks, flightLinks, gymLinks, insuranceLinks, lodgingLinks, transportLinks, type LinkItem } from "./links";
import { ExtLink, Section, fmt, man } from "./ui";
import { ui } from "./copy";

type Status = "todo" | "looked" | "booked" | "skip";
const STATUS_LABEL: Record<Status, string> = { todo: "할 일", looked: "조회함", booked: "예약 완료", skip: "필요 없음" };
const STATUS_ORDER: Status[] = ["todo", "looked", "booked", "skip"];

interface StepState { status: Status; paid: string; memo: string }
interface PlanStore { regionId: string | null; steps: Record<string, Record<string, StepState>> }

const KEY = "handal-plan-v1";
const EMPTY: StepState = { status: "todo", paid: "", memo: "" };

function loadStore(): PlanStore {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { regionId: null, steps: {}, ...JSON.parse(raw) };
  } catch { /* 저장소를 못 쓰면 빈 상태 */ }
  return { regionId: null, steps: {} };
}

const addDays = (iso: string, days: number) => {
  const [y, m, d] = iso.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + days));
  return t.toISOString().slice(0, 10);
};
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

interface Step {
  id: string;
  title: string;
  /** 언제 하면 좋은지(일반 관행). due 가 있으면 날짜로도 보여 줍니다 */
  when: string;
  due?: string;
  /** 추정 비용(만원). null 이면 미확인, 0 이면 무료 */
  estimate: number | null;
  estimateNote: string;
  info: string[];
  links: LinkItem[];
  /** 체류 조건상 필요 없는 단계 */
  notNeeded?: string;
}

function buildSteps(r: Region, res: RegionResult, prefs: Prefs): Step[] {
  const c = entry.countries[r.country];
  const f = flights.routes[r.id];
  const g = gyms.regions[r.id];
  const cost = (k: string) => res.costs.find((x) => x.key === k);
  const flightCost = cost("flight");
  const lodging = cost("lodging");
  const gymCost = (cost("gym")?.manwon ?? 0) + (cost("pt")?.manwon ?? 0);
  const stayDays = res.nights + 1;
  const visa = visaInfo(r.country, stayDays);
  const capManwon = Math.max(30, Math.round((prefs.budget * 0.45) / (res.nights / 30) / 10) * 10);
  const officialGyms = g.gyms.filter((x): x is typeof x & { url: string } => !!x.url).map((x) => ({ name: x.name, url: x.url }));

  return [
    {
      id: "flight",
      title: "항공권",
      when: "출국 6~8주 전부터 가격 비교 (일반 관행)",
      due: addDays(prefs.checkin, -42),
      estimate: flightCost && !(flightCost.missing && flightCost.manwon === 0) ? flightCost.manwon : null,
      estimateNote: flightCost?.formula ?? "",
      info: [
        `최저가 경로: ${f.cheapest.route}`,
        ...(f.access === "separate" ? ["국제선·국내선을 따로 사야 하는 지역입니다. 연결 시간을 넉넉히 잡으세요."] : []),
        countries[r.country].returnTicketNote,
      ],
      links: flightLinks(r, prefs.origin, prefs.checkin, prefs.checkout),
    },
    {
      id: "lodging",
      title: "한 달 살 집",
      when: "항공권 확정 직후. 첫 1~2주만 예약하고 현지에서 보고 계약하는 방법도 있습니다",
      due: addDays(prefs.checkin, -30),
      estimate: lodging?.manwon ?? null,
      estimateNote: lodging?.formula ?? "",
      info: [
        "에어비앤비는 28박 이상이면 월 단위 할인이 붙는 매물이 많습니다. 공과금 포함 여부와 환불 규정을 확인하세요.",
        ...(() => {
          const ss = countries[r.country].shortStay;
          if (!ss) return [];
          if (ss.minNights == null) return [`숙소 주의: ${ss.advice}`];
          return res.nights < ss.minNights ? [`⚠ ${res.nights}박은 ${ss.minNights}박 미만입니다. ${ss.advice}`] : [];
        })(),
        ...r.localRent.slice(0, 1).map((x) => `현지 계약 시세: ${x.text}`),
      ],
      links: lodgingLinks(r, prefs.checkin, prefs.checkout, capManwon),
    },
    {
      id: "insurance",
      title: "여행자 보험·안전 신고",
      when: "출국 전 (보장 기간이 체류 전체를 덮는지 확인)",
      due: addDays(prefs.checkin, -7),
      estimate: null,
      estimateNote: "보험료는 나이·보장 내용에 따라 달라 추정하지 않았습니다",
      info: ["운동 중 부상이 보장되는지(일부 상품은 '위험한 운동' 제외) 약관을 확인하세요.", "외교부 해외안전여행에서 여행경보 단계를 확인하세요."],
      links: insuranceLinks(),
    },
    {
      id: "arrival",
      title: c.arrivalForm.name,
      when: c.arrivalForm.when,
      due: addDays(prefs.checkin, -3),
      estimate: 0,
      estimateNote: "무료. 대행 사이트에 수수료를 내지 마세요",
      info: [c.arrivalForm.note].filter(Boolean),
      links: [{ label: `${c.arrivalForm.name} 공식 사이트`, url: c.arrivalForm.url, hint: "무료 · 공식 주소인지 확인" }],
    },
    {
      id: "esim",
      title: "통신 (eSIM·유심)",
      when: "출국 1주 전 (eSIM은 휴대폰 지원 여부 확인)",
      due: addDays(prefs.checkin, -7),
      estimate: null,
      estimateNote: "요금 미확인",
      info: [c.telecom.text],
      links: esimLinks(r),
    },
    {
      id: "transport",
      title: "공항 이동·현지 교통",
      when: "출국 전 앱 설치·결제수단 등록",
      due: addDays(prefs.checkin, -1),
      estimate: f.ground ? 0 : null,
      estimateNote: f.ground ? "공항 버스 요금은 항공·이동 비용에 포함" : "요금 미확인",
      info: [...(f.ground ? [`${f.ground.label}: ${f.ground.note}`] : []), c.transport.text],
      links: transportLinks(r),
    },
    {
      id: "gym",
      title: "헬스장·PT",
      when: "도착 후 첫 주. 일일권으로 2~3곳 체험한 뒤 등록",
      due: addDays(prefs.checkin, 7),
      estimate: prefs.gym || prefs.ptPerWeek > 0 ? gymCost : 0,
      estimateNote: prefs.gym || prefs.ptPerWeek > 0 ? `헬스장 ${man(cost("gym")?.manwon ?? 0)} + PT ${man(cost("pt")?.manwon ?? 0)}` : "조건에서 헬스장을 쓰지 않음",
      info: g.notes.slice(0, 2),
      links: gymLinks(r, officialGyms),
      notNeeded: !prefs.gym && prefs.ptPerWeek === 0 ? "조건에서 헬스장·PT를 고르지 않았습니다." : undefined,
    },
    {
      id: "visa",
      title: "체류 연장 (비자)",
      when: stayDays <= 30 ? "필요 없음" : `무비자 기간이 끝나기 전 (입국 후 3~4주 차)`,
      due: stayDays <= 30 ? undefined : addDays(prefs.checkin, 21),
      estimate: toManwon(visa.feeLocal, r.country),
      estimateNote: visa.text,
      info: [c.visa?.text].filter(Boolean),
      links: [{ label: `${c.embassyCheck} 확인`, url: `https://www.google.com/search?q=${encodeURIComponent(c.embassyCheck + " 비자")}`, hint: "규정은 출국 전 공식 출처로 다시 확인" }],
      notNeeded: stayDays <= 30 ? "30일 이하 체류라 연장 절차가 없습니다." : undefined,
    },
  ];
}

interface Props { prefs: Prefs; results: RegionResult[]; regionId?: string; go: (hash: string) => void }

export function Plan({ prefs, results, regionId, go }: Props) {
  const [store, setStore] = useState<PlanStore>(loadStore);
  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { /* 무시 */ }
  }, [store]);

  const pool = results.filter((r) => !r.excluded);
  const fallback = pool[0] ?? results[0];
  const res = results.find((x) => x.region.id === (regionId ?? store.regionId)) ?? fallback;
  const r = res.region;

  // 주소로 들어온 지역을 마지막 선택으로 기억
  useEffect(() => {
    if (store.regionId !== r.id) setStore((s) => ({ ...s, regionId: r.id }));
  }, [r.id, store.regionId]);

  const steps = useMemo(() => buildSteps(r, res, prefs), [r, res, prefs]);
  const saved = store.steps[r.id] ?? {};
  const stateOf = (id: string, notNeeded?: string): StepState => saved[id] ?? (notNeeded ? { ...EMPTY, status: "skip" } : EMPTY);
  const update = (id: string, patch: Partial<StepState>, notNeeded?: string) =>
    setStore((s) => ({ ...s, steps: { ...s.steps, [r.id]: { ...(s.steps[r.id] ?? {}), [id]: { ...stateOf(id, notNeeded), ...patch } } } }));

  // 합계: 예약 완료 + 금액 입력 → 실제 금액, 그 외 → 추정치. 식비는 예약 대상이 아니라 추정치로 더함
  const food = res.costs.find((x) => x.key === "food")?.manwon ?? 0;
  let paidSum = 0;
  let estSum = 0;
  let unknown = 0;
  let doneCount = 0;
  let needCount = 0;
  for (const st of steps) {
    const s = stateOf(st.id, st.notNeeded);
    if (s.status === "skip") continue;
    needCount += 1;
    const paid = parseFloat(s.paid);
    if (s.status === "booked") doneCount += 1;
    if (s.status === "booked" && Number.isFinite(paid)) paidSum += paid;
    else if (st.estimate == null) unknown += 1;
    else estSum += st.estimate;
  }
  const projected = paidSum + estSum + food;
  const diff = prefs.budget - projected;
  const now = today();

  return (
    <div className="stack">
      <div className="hero">
        <p className="kicker">{ui.pages.plan.kicker}</p>
        <h1>{ui.pages.plan.title}</h1>
        <p>
          한 지역을 정해 예약 순서대로 조회하고, 예약을 마치면 실제 결제 금액을 적어 두세요. 결제는 각 사이트에서 하며, 이 앱은 아무것도 결제하거나 전송하지 않습니다.
        </p>
      </div>

      <section className="card pick">
        <label className="plan-pick">
          <span className="stat-l">준비할 지역</span>
          <select value={r.id} onChange={(e) => go(`#/plan/${e.target.value}`)}>
            {results.map((x) => (
              <option key={x.region.id} value={x.region.id}>
                {x.excluded ? "제외 · " : `${x.rank}위 · `}
                {x.region.nameKo} ({countryKo(x.region.country)}) · {man(x.total)}
              </option>
            ))}
          </select>
        </label>
        <p className="hint">
          {prefs.checkin} ~ {prefs.checkout} ({res.nights}박) · {prefs.origin} 출발 · 예산 {fmt(prefs.budget)}만원 ·{" "}
          <a href={`#/region/${r.id}`}>{r.nameKo} 상세 정보</a>
        </p>
        <div className="stats">
          <div>
            <span className="stat-l">예약 진행</span>
            <span className="stat-v">
              {doneCount}/{needCount}
            </span>
            <span className="stat-s">단계 예약 완료</span>
          </div>
          <div>
            <span className="stat-l">예상 총액</span>
            <span className="stat-v">{man(projected)}</span>
            <span className={diff < 0 ? "stat-s warn" : "stat-s"}>{diff < 0 ? `예산보다 ${man(-diff)} 많음` : `예산보다 ${man(diff)} 적음`}</span>
          </div>
        </div>
        <div className="plan-bar" role="img" aria-label={`실제 결제 ${Math.round(paidSum)}만원, 추정 ${Math.round(estSum + food)}만원, 예산 ${prefs.budget}만원`}>
          <span className="plan-paid" style={{ width: `${Math.min(100, (paidSum / Math.max(projected, prefs.budget)) * 100)}%` }} />
          <span className="plan-est" style={{ width: `${Math.min(100, ((estSum + food) / Math.max(projected, prefs.budget)) * 100)}%` }} />
          <span className="plan-budget" style={{ left: `${Math.min(100, (prefs.budget / Math.max(projected, prefs.budget)) * 100)}%` }} />
        </div>
        <div className="legend plan-legend">
          <span><i className="sw plan-paid" />실제 결제 {man(paidSum)}</span>
          <span><i className="sw plan-est" />추정 {man(estSum + food)} (식비 {man(food)} 포함)</span>
          <span><i className="sw budget" />예산 {fmt(prefs.budget)}만원</span>
        </div>
        {unknown > 0 && <p className="hint">금액을 확인하지 못한 단계 {unknown}곳(보험·통신 등)은 합계에 들어 있지 않습니다. 예약 후 실제 금액을 적으면 반영됩니다.</p>}
      </section>

      {steps.map((st, i) => {
        const s = stateOf(st.id, st.notNeeded);
        const overdue = st.due && s.status !== "booked" && s.status !== "skip" && st.due < now;
        return (
          <Section key={st.id} id={`step-${st.id}`} title={`${i + 1}. ${st.title}`} className={`plan-card s-${s.status}`}>
            <div className={`plan-step s-${s.status}`}>
              <p className="sub">
                {st.when}
                {st.due && (
                  <>
                    {" · "}
                    <span className={overdue ? "warn" : undefined}>
                      {overdue ? "권장 시점 지남 " : "권장 "}~{st.due}
                    </span>
                  </>
                )}
              </p>
              {st.notNeeded && <p className="hint">{st.notNeeded}</p>}
              <p className="plan-est-line">
                <b>{st.estimate == null ? "추정 금액 미확인" : st.estimate === 0 ? "추정 0원" : `추정 ${man(st.estimate)}`}</b>
                {st.estimateNote && <span className="hint"> · {st.estimateNote}</span>}
              </p>
              {st.info.length > 0 && (
                <ul className="plan-info">
                  {st.info.map((t) => <li key={t}>{t}</li>)}
                </ul>
              )}
              <div className="linkrow">
                {st.links.map((l) => (
                  <ExtLink key={l.url + l.label} href={l.url} hint={l.hint}>
                    {l.label}
                  </ExtLink>
                ))}
              </div>
              <div className="plan-status" role="group" aria-label={`${st.title} 진행 상태`}>
                {STATUS_ORDER.map((k) => (
                  <button key={k} type="button" aria-pressed={s.status === k} onClick={() => update(st.id, { status: k }, st.notNeeded)}>
                    {STATUS_LABEL[k]}
                  </button>
                ))}
              </div>
              {s.status === "booked" && (
                <div className="plan-fields">
                  <label>
                    <span>실제 결제 금액 (만원)</span>
                    <input inputMode="decimal" value={s.paid} placeholder={st.estimate != null ? String(Math.round(st.estimate)) : ""} onChange={(e) => update(st.id, { paid: e.target.value.replace(/[^0-9.]/g, "") }, st.notNeeded)} />
                  </label>
                  <label>
                    <span>메모 (예약번호·체크인 방법 등)</span>
                    <input value={s.memo} maxLength={200} onChange={(e) => update(st.id, { memo: e.target.value }, st.notNeeded)} />
                  </label>
                </div>
              )}
            </div>
          </Section>
        );
      })}

      <div className="linkrow">
        <a className="btn" href={`#/region/${r.id}`}>{r.nameKo} 상세 · 준비물 체크리스트</a>
        <button
          type="button"
          className="btn ghost"
          onClick={() => {
            if (confirm(`${r.nameKo}의 예약 상태와 메모를 모두 지울까요?`)) setStore((s) => ({ ...s, steps: { ...s.steps, [r.id]: {} } }));
          }}
        >
          이 지역 진행 상태 초기화
        </button>
      </div>
      <p className="hint">상태와 메모는 이 브라우저에만 저장됩니다. 권장 시점은 일반적인 준비 관행으로 잡은 기준이며 규정이 아닙니다.</p>
    </div>
  );
}
