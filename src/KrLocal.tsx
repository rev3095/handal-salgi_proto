// 국내 한달살기(#/korea): 제주 vs 수도권 로컬 vs 비수도권 로컬 vs 비수도권 신도시. 자료: docs/research/kr-local-2026.json
// 4주(28일) 기준. 합계=방+식비(헬스장은 따로 표시). 방값=삼삼엠투 방 1개 단기임대 (주 임대료+관리비)×4 중앙값, 식비=참가격 김치찌개 백반×2끼×28일, 헬스=공공 체육센터 월 요금(모르면 미확인).
import { useMemo, useState } from "react";
import kr from "../docs/research/kr-local-2026.json";
import { fmt } from "./ui";

interface Area { id: string; group: string; name: string; province: string; rent: { low: number; p25?: number; median: number; p75?: number; high: number; n: number; prices?: number[]; discount?: { share: number; medianPer: number; medianAfter: number } }; shared?: Record<string, { low?: number; median?: number; high?: number; n: number }>; gym: number | null; gymSrc?: { url: string; note: string; date: string }; access: string; towns: string; infra: string; nature: number; seoul: number; infraScore: number; lat: number; lon: number }
export const krTransportCap = (province: string): number => (["서울", "인천", "경기"].includes(province) ? kr.sources.transport.capByZone.capital : kr.sources.transport.capByZone.nonCapital);
const SITES = [
  { name: "삼삼엠투", url: "https://web.33m2.co.kr/guest/search", how: "주 단위 단기임대 전문. 1주~ 계약, 보증금 있음. 이 앱 시세의 출처" },
  { name: "리브애니웨어", url: "https://www.liveanywhere.me/", how: "한달살기 전용. 지방·제주 숙소형 매물" },
  { name: "고방", url: "https://www.gobang.kr/", how: "원룸텔·고시원·쉐어하우스 비교(1인 주거, 월 단위)" },
  { name: "우주(WOOZOO)", url: "https://woozoo.kr/", how: "쉐어하우스·코리빙. 서울 위주라 지방 매물은 적음" },
  { name: "피터팬의 좋은방 구하기", url: "https://www.peterpanz.com/onetworoom", how: "직거래 원룸. '단기' 검색어로 찾기" },
  { name: "다방", url: "https://www.dabangapp.com/map/onetwo", how: "원룸·투룸 지도. 단기 매물은 적음" },
  { name: "직방", url: "https://www.zigbang.com/", how: "원룸 지도. 단기 매물은 적음" },
  { name: "네이버페이 부동산", url: "https://new.land.naver.com/rooms", how: "중개사 매물. 단기 계약은 중개사에게 문의" },
];
/** 예산(원) 이하인 4주 매물 수 */
export const krUnder = (a: { rent: { prices?: number[] } }, budget: number): number => (a.rent.prices ?? []).filter((p) => p <= budget).length;
export const krAreas = kr.areas as unknown as Area[];
const areas = krAreas;
export const krGroups = kr.groups;
const food = kr.foodByProvince as Record<string, number | null>;

/** 국내에서 nights박 지낼 때 방+식비(원). 방은 4주 값을 일할, 식비는 하루 2끼 외식. 식비 미확인이면 null */
export function krStayTotal(a: Area, nights: number): number | null {
  const p = food[a.province];
  return p ? (a.rent.median * nights) / 28 + p * 2 * nights : null;
}
/** 비교군별로 nights박 방+식비가 가장 싼 지역 */
export function krCheapestByGroup(nights: number) {
  return kr.groups.map((g) => {
    const xs = areas.filter((a) => a.group === g.id).map((a) => ({ a, total: krStayTotal(a, nights) })).filter((x) => x.total != null) as { a: Area; total: number }[];
    xs.sort((x, y) => x.total - y.total);
    return { g, best: xs[0] };
  }).filter((x) => x.best);
}

/** 단기임대 매물 수 → 선택지 점수(1~5) */
export const choiceScore = (n: number) => (n >= 100 ? 5 : n >= 70 ? 4 : n >= 40 ? 3 : n >= 20 ? 2 : 1);
export const foodMonth = (province: string) => { const p = food[province]; return p ? p * 2 * 28 : null; };

export interface KrRow { a: Area; foodM: number | null; total: number; gyeongbi: number; simbi: number; incomplete: boolean }
export function krRows(): KrRow[] {
  const base = areas.map((a) => {
    const foodM = foodMonth(a.province);
    const total = a.rent.median + (foodM ?? 0); // 헬스장은 확인된 곳이 적어 비교 합계에서 뺌
    const simbi = ((a.nature + a.seoul + choiceScore(a.rent.n) + a.infraScore) / 4) * 20;
    return { a, foodM, total, simbi, incomplete: foodM == null };
  });
  const min = Math.min(...base.filter((b) => !b.incomplete).map((b) => b.total));
  return base.map((b) => ({ ...b, gyeongbi: Math.round((100 * min) / b.total) }));
}
const median = (xs: number[]) => { const s = [...xs].sort((x, y) => x - y); const m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const man = (won: number) => `${fmt(Math.round(won / 10000))}만원`;

export function KrLocal() {
  const rows = useMemo(krRows, []);
  const groups = kr.groups.map((g) => {
    const rs = rows.filter((r) => r.a.group === g.id).sort((x, y) => Number(x.incomplete) - Number(y.incomplete) || x.total - y.total);
    return {
      g, rs,
      rentMed: median(rs.map((r) => r.a.rent.median)),
      totalMed: median(rs.filter((r) => !r.incomplete).map((r) => r.total)),
      simbi: Math.round(rs.reduce((s, r) => s + r.simbi, 0) / rs.length),
      supply: rs.reduce((s, r) => s + r.a.rent.n, 0),
      cheapest: rs[0],
    };
  });
  const byId = Object.fromEntries(groups.map((x) => [x.g.id, x]));
  const sortedG = [...groups].sort((x, y) => x.totalMed - y.totalMed);
  const cheapestG = sortedG[0];
  const tied = sortedG.filter((x) => Math.round(x.totalMed / 10000) === Math.round(cheapestG.totalMed / 10000));
  const [budget, setBudget] = useState(80);
  const [bg, setBg] = useState("all");
  const found = areas.filter((a) => bg === "all" || a.group === bg).map((a) => ({ a, k: krUnder(a, budget * 10000) })).sort((x, y) => y.k - x.k || x.a.rent.median - y.a.rent.median);
  const best = [...rows].filter((r) => !r.incomplete).sort((x, y) => y.gyeongbi + y.simbi - (x.gyeongbi + x.simbi))[0];

  return (
    <div className="stack">
      <div className="hero">
        <p className="kicker">KOREA · 국내 한달살기</p>
        <h1>제주 vs 수도권 로컬 vs 지방 로컬 vs 지방 신도시</h1>
        <p>비싼 서울 중심가·수도권 신도시는 빼고, 한 달(4주) 동안 실제로 드는 방값·식비·헬스장 값을 지역별로 비교했습니다. 방값은 <b>한 달 살 자취방(주거용 건물)</b>만 셌고 호텔·모텔·펜션·게스트하우스는 뺐습니다. 쉐어하우스·고시원은 따로 적었습니다.</p>
      </div>

      <section className="card">
        <h2>네 가지 비교군 한눈에 (4주 기준)</h2>
        <div className="table-wrap">
          <table className="fxa-t wide">
            <thead><tr><th>비교군</th><th>방값 중앙값<br />(단기임대 4주)</th><th>4주 생활비<br />(방+식비)</th><th>가심비</th><th>단기 매물 수</th><th>가장 싼 곳</th></tr></thead>
            <tbody>
              {groups.map((x) => (
                <tr key={x.g.id} className={tied.includes(x) ? "best" : ""}>
                  <td><b>{x.g.name}</b><span className="fxa-how">{x.g.desc}</span></td>
                  <td className="num">{man(x.rentMed)}</td>
                  <td className="num"><b>{man(x.totalMed)}</b></td>
                  <td className="num">{x.simbi}점</td>
                  <td className="num">{fmt(x.supply)}건</td>
                  <td>{x.cheapest.a.name} {man(x.cheapest.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ul className="fxa-facts">
          <li><b>가장 싼 비교군: {tied.map((x) => x.g.name).join("·")}</b>{tied.length > 1 ? "이 비슷합니다" : "입니다"}(4주 생활비 중앙값 {tied.map((x) => man(x.totalMed)).join("·")}). 제주보다 약 {man(byId.jeju.totalMed - cheapestG.totalMed)} 쌉니다.</li>
          <li><b>지방 신도시는 지방 로컬보다 비쌉니다.</b> 방값 중앙값이 지방 로컬보다 {man(byId.newtown.rentMed - byId.local.rentMed)} 높고({man(byId.newtown.rentMed)} 대 {man(byId.local.rentMed)}), 단기 매물이 {fmt(byId.newtown.supply)}건뿐이라 고를 수 있는 방이 적습니다.</li>
          <li><b>수도권 로컬</b>은 인천 주안·의정부처럼 전철역 구도심이면 지방 로컬과 비슷한 값입니다. 평택처럼 매물이 적은 곳은 오히려 비쌉니다.</li>
          <li><b>제주</b>는 방값 중앙값이 신도시와 함께 가장 높지만({man(byId.jeju.rentMed)}) 단기 매물이 많고, 바다·자연 점수가 가장 높습니다. 서귀포 시내는 제주시보다 방값이 싸고 상권이 작습니다.</li>
          {best && <li><b>가성비+가심비 합이 가장 높은 곳: {best.a.name}</b> (4주 {man(best.total)}, 가성비 {best.gyeongbi}·가심비 {Math.round(best.simbi)}).</li>}
        </ul>
      </section>


      <section className="card">
        <h2>예산으로 찾기 (4주 방값)</h2>
        <p className="sub">방 1개 자취방 4주 값(임대료+관리비, 할인 전) 기준. 지역별로 예산 안에 드는 매물이 몇 건인지 셉니다.</p>
        <div className="kr-search" style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", alignItems: "center" }}>
          <label>예산 <input type="range" min={40} max={160} step={5} value={budget} onChange={(e) => setBudget(Number(e.target.value))} aria-label="4주 방값 예산(만원)" /> <b>{budget}만원 이하</b></label>
          <label>비교군 <select value={bg} onChange={(e) => setBg(e.target.value)}><option value="all">전체</option>{kr.groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select></label>
        </div>
        <table className="fxa-t">
          <thead><tr><th>지역</th><th className="num">예산 안 매물</th><th className="num">전체</th></tr></thead>
          <tbody>
            {found.map(({ a, k }) => (
              <tr key={a.id} className={k > 0 ? "" : "muted"}><td>{a.name}<span className="fxa-how">적정 범위 {a.rent.p25 != null ? `${man(a.rent.p25)}~${man(a.rent.p75!)}` : "미확인"} · 중앙값 {man(a.rent.median)}</span></td><td className="num"><b>{k}건</b>{a.rent.n ? ` (${Math.round((k / a.rent.n) * 100)}%)` : ""}</td><td className="num">{a.rent.n}건</td></tr>
            ))}
          </tbody>
        </table>
        <p className="fxa-how">실제 매물은 아래 '매물 사이트 바로가기'에서 같은 동 이름으로 찾으세요. 시세는 매주 자동으로 바뀝니다({kr.sources.rent.date} 기준).</p>
      </section>

      <section className="card">
        <h2>가격 보는 법·조정 추천</h2>
        <ul className="fxa-facts">
          <li><b>적정 범위</b>는 그 지역 자취방 4주 값의 하위 25%~상위 25% 사이입니다. 이 범위 위쪽이면 비싸게 나온 매물입니다.</li>
          <li><b>장기 계약 할인:</b> 삼삼엠투는 호스트가 '4주 이상 계약 시 몇 % 할인'을 걸어 둡니다(임대료에만 적용, 관리비 제외). 지역마다 매물 대부분이 할인을 걸어 두었으니 4주 이상으로 계약하세요. 할인율은 계약 기간 구간별로 다를 수 있어 표의 값은 '최대' 기준입니다.</li>
          <li><b>조정 목표:</b> 할인 적용 후 값이 적정 범위 아래쪽(하위 25%)에 가까우면 좋은 가격입니다. 위쪽이면 같은 동의 다른 매물과 비교해 호스트에게 장기 할인 추가·청소비 면제를 문의해 보세요(삼삼엠투 채팅은 로그인 필요).</li>
          <li><b>따로 드는 돈:</b> 청소비(보통 1회 4~6만원)와 보증금(퇴실 후 반환)은 4주 값에 없습니다.</li>
          <li><b>쉐어하우스·고시원</b>은 방을 같이 쓰거나 공용 욕실이라 더 싸지만 매물이 적습니다. 지역 카드에 있는 곳만 적었습니다.</li>
        </ul>
      </section>

      <section className="card">
        <h2>지역별 실제 가격·의식주·인프라</h2>
        <p className="sub">방값은 방 1개 단기임대 매물의 4주 값(임대료+관리비, 공과금 대부분 포함). 청소비(보통 4~6만원)와 보증금(퇴실 후 반환)은 뺐습니다.</p>
        {groups.map((x) => (
          <div key={x.g.id}>
            <h3>{x.g.name}</h3>
            <div className="fxa-grid">
              {x.rs.map((r) => (
                <article key={r.a.id} className="fxa-card">
                  <h4>{r.a.name}</h4>
                  <table className="fxa-t">
                    <tbody>
                      <tr><td>방(4주) 중앙값<span className="fxa-how">{man(r.a.rent.low)}~{man(r.a.rent.high)} · 매물 {r.a.rent.n}건 · {r.a.towns}</span></td><td className="num"><b>{man(r.a.rent.median)}</b></td></tr>
                      {r.a.rent.p25 != null && <tr><td>적정 범위(하위~상위 25%)<span className="fxa-how">이 범위 아래쪽이면 좋은 가격</span></td><td className="num">{man(r.a.rent.p25)}~{man(r.a.rent.p75!)}</td></tr>}
                      {r.a.rent.discount && r.a.rent.discount.share > 0 && <tr><td>4주 이상 장기 할인 적용 시<span className="fxa-how">매물 {r.a.rent.discount.share}%가 할인, 보통 최대 {r.a.rent.discount.medianPer}% (임대료에만)</span></td><td className="num">{man(r.a.rent.discount.medianAfter)}</td></tr>}
                      {Object.entries(r.a.shared ?? {}).filter(([, x]) => x.n > 0).map(([k, x]) => <tr key={k}><td>{k === "share" ? "쉐어하우스" : "고시원"} 4주<span className="fxa-how">{x.n}건 · {man(x.low!)}~{man(x.high!)}</span></td><td className="num">{man(x.median!)}</td></tr>)}
                      <tr><td>식비(하루 2끼 외식)<span className="fxa-how">{r.a.province} 김치찌개 백반 {food[r.a.province] ? `${fmt(food[r.a.province]!)}원` : "미확인"} × 2 × 28일</span></td><td className="num">{r.foodM != null ? man(r.foodM) : "미확인"}</td></tr>
                      <tr><td>헬스장(공공 체육센터 월){r.a.gymSrc && <span className="fxa-how"><a href={r.a.gymSrc.url} target="_blank" rel="noreferrer noopener">{r.a.gymSrc.note}</a> · {r.a.gymSrc.date}</span>}</td><td className="num">{r.a.gym != null ? man(r.a.gym) : "미확인"}</td></tr>
                      <tr><td>교통(모두의카드 월 상한)<span className="fxa-how">버스·지하철을 많이 타도 이 금액을 넘는 만큼 환급</span></td><td className="num">{man(krTransportCap(r.a.province))}</td></tr>
                      <tr className="best"><td><b>4주 합계(방+식비)</b>{r.incomplete && <span className="fxa-how">식비 미확인이라 방값만</span>}</td><td className="num"><b>{man(r.total)}</b></td></tr>
                    </tbody>
                  </table>
                  <p className="fxa-how">이동: {r.a.access}</p>
                  <p className="fxa-how">상권·인프라: {r.a.infra}</p>
                  <p className="fxa-how">가성비 {r.gyeongbi} · 가심비 {Math.round(r.simbi)} (자연 {r.a.nature} · 서울 접근 {r.a.seoul} · 선택지 {choiceScore(r.a.rent.n)} · 인프라 {r.a.infraScore})</p>
                </article>
              ))}
            </div>
          </div>
        ))}
      </section>


      <section className="card">
        <h2>매물 사이트 바로가기</h2>
        <p className="sub">이 앱은 삼삼엠투 공개 지도 API로 시세 통계만 매주 자동 갱신합니다. 다른 사이트는 수집을 금지하거나(직방·다방 robots.txt) 봇 확인이 있어 링크만 둡니다. 사이트 지도에서 아래 동 이름을 검색하세요.</p>
        <ul className="fxa-facts">
          {SITES.map((x) => <li key={x.name}><a href={x.url} target="_blank" rel="noreferrer noopener">{x.name} ↗</a> <span className="fxa-how">{x.how}</span></li>)}
        </ul>
        <p className="fxa-how">지역별 검색어: {areas.map((a) => `${a.name} ${a.towns.split("·")[0]}`).join(" · ")}</p>
      </section>

      <section className="card">
        <h2>기준과 출처</h2>
        <ul className="fxa-facts">
          <li>방값: <a href={kr.sources.rent.url} target="_blank" rel="noreferrer noopener">{kr.sources.rent.name}</a> · {kr.sources.rent.date} · 지역 카드에 적힌 동(洞)에 있는 방 1개 매물 전체의 4주 값(최저·중앙값·최고). 매주 자동으로 다시 계산합니다(공개 지도 API, 통계만 저장).</li>
          <li>식비: <a href={kr.sources.food.url} target="_blank" rel="noreferrer noopener">{kr.sources.food.name}</a>. {kr.sources.food.note}. 세종은 표에 없어 미확인.</li>
          <li>헬스장: 원주·춘천·충주는 {kr.sources.gym.name}, 세종·군산은 시청 요금표({kr.sources.gym.date}). 확인된 곳: {krAreas.filter((a) => a.gym != null).map((a) => a.name).join(", ")}. 나머지는 미확인.</li>
          <li>비교 합계는 방+식비입니다. 헬스장은 일부 지역만 확인돼 합계에서 빼고 따로 적었습니다.</li>
          <li>가성비: 4주 합계가 가장 싼 곳을 100점으로 한 비율. 가심비: {kr.scoreNote}</li>
          <li>교통: <a href={kr.sources.transport.url} target="_blank" rel="noreferrer noopener">{kr.sources.transport.name}</a> · {kr.sources.transport.date}. {kr.sources.transport.note}. 수도권 {fmt(kr.sources.transport.capByZone.capital)}원, 비수도권 {fmt(kr.sources.transport.capByZone.nonCapital)}원으로 적었습니다.</li>
          <li>4주 합계에는 교통비·통신비·공과금을 넣지 않았습니다(교통은 위 상한을 따로 표시). 성수기(제주·강릉 여름)에는 단기임대 값이 오릅니다.</li>
        </ul>
      </section>
    </div>
  );
}
