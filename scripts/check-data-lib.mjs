// 데이터 점검 규칙. npm run check(check-data.mjs)와 편집기(editor-plugin.mjs)가 같은 규칙을 씁니다.
// 입력: { regions, sources, flights, gyms, entry, climate, safety, fx, countries } — 각 data/*.json 을 파싱한 값
// 출력: { errors: string[], warnings: string[], summary: string }
export const REQUIRED_FILES = ["regions", "sources", "flights", "gyms", "entry", "climate", "safety", "fx", "countries"];

export function checkData(d) {
  const errors = [];
  const warnings = [];
  const missing = REQUIRED_FILES.filter((f) => d[f] == null);
  if (missing.length) return { errors: missing.map((f) => `data/${f}.json 을 읽지 못함`), warnings, summary: "" };
  const { regions, sources, flights, gyms, entry, climate, safety, fx } = d;
  try {
    const countries = Object.fromEntries(Object.entries(d.countries).filter(([k]) => !k.startsWith("_")));
    const known = new Set(Object.keys(sources.sources ?? {}));
    const srcKeys = new Set(["src", "src2", "officialSrc", "source", "airSource"]);
    const walk = (node, where) => {
      if (Array.isArray(node)) return node.forEach((x, i) => walk(x, `${where}[${i}]`));
      if (node && typeof node === "object")
        for (const [k, v] of Object.entries(node)) {
          if (srcKeys.has(k) && typeof v === "string" && !known.has(v)) errors.push(`${where}.${k}: 등록되지 않은 출처 "${v}"`);
          if (srcKeys.has(k) && Array.isArray(v)) v.forEach((s) => known.has(s) || errors.push(`${where}.${k}: 등록되지 않은 출처 "${s}"`));
          if (k === "listSrc") (Array.isArray(v) ? v : []).forEach((s) => known.has(s) || errors.push(`${where}.listSrc: 등록되지 않은 출처 "${s}"`));
          walk(v, `${where}.${k}`);
        }
    };
    Object.entries({ regions, flights, gyms, entry, climate, safety, fx, countries }).forEach(([n, x]) => walk(x, n));
    // 나라 설정: 통화·환율·비자 단계·링크·입국 절차가 모두 있어야 계산과 화면이 돈다
    for (const [code, c] of Object.entries(countries)) {
      for (const k of ["nameKo", "currency", "currencyKo", "returnTicketNote", "gymSearchLocal"]) if (!c[k]) errors.push(`countries.${code}: ${k} 없음`);
      if (!(fx.krwPer?.[c.currency] > 0)) errors.push(`countries.${code}: fx.json 에 ${c.currency} 환율 없음 (npm run data:fetch fx)`);
      for (const k of ["esim", "rideHail"]) if (!/^https:\/\//.test(c.links?.[k]?.url ?? "")) errors.push(`countries.${code}: links.${k}.url 없음`);
      const tiers = c.visa?.tiers ?? [];
      if (!tiers.length) errors.push(`countries.${code}: visa.tiers 없음`);
      tiers.forEach((t, i) => {
        const last = i === tiers.length - 1;
        if (last !== (t.untilDay == null)) errors.push(`countries.${code}: visa.tiers[${i}] untilDay 는 마지막 단계만 null 이어야 함`);
        if (i > 0 && !last && !(t.untilDay > tiers[i - 1].untilDay)) errors.push(`countries.${code}: visa.tiers[${i}] untilDay 가 앞 단계보다 커야 함`);
        if (!(t.score >= 0 && t.score <= 100) || !(t.fee >= 0) || !t.text) errors.push(`countries.${code}: visa.tiers[${i}] score(0~100)·fee·text 확인`);
      });
      const ss = c.shortStay;
      if (ss) {
        if (!(ss.minNights === null || (Number.isInteger(ss.minNights) && ss.minNights > 0))) errors.push(`countries.${code}: shortStay.minNights 는 양의 정수이거나 null(안내만)`);
        if (!ss.text || !ss.advice) errors.push(`countries.${code}: shortStay.text·advice 없음`);
        if (!Array.isArray(ss.src) || !ss.src.length) errors.push(`countries.${code}: shortStay.src(출처 id 목록) 없음`);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(ss.date ?? "")) errors.push(`countries.${code}: shortStay.date 는 YYYY-MM-DD`);
      } else warnings.push(`countries.${code}: 단기 임대 규정(shortStay) 없음`);
      const e = entry.countries?.[code];
      if (!e) errors.push(`countries.${code}: entry.json 의 countries 에 입국 절차 없음`);
      else for (const k of ["visa", "arrivalForm", "steps", "cautions", "telecom", "transport", "embassyCheck"]) if (!e[k]) errors.push(`entry.countries.${code}: ${k} 없음`);
    }
    if (!Array.isArray(regions)) errors.push("regions.json: 지역 목록(배열)이 아님");
    else
      for (const r of regions) {
        if (countries[r.country] && !countries[r.country].zones?.[r.zone]) errors.push(`${r.id}: countries.json 의 ${r.country}.zones 에 없는 권역 "${r.zone}"`);
        if (!countries[r.country]) errors.push(`${r.id}: countries.json 에 없는 나라 "${r.country}"`);
        if (flights.routes?.[r.id]?.access === "separate" && !flights.routes[r.id].via) errors.push(`${r.id}: 별도 발권인데 flights.json 에 via(경유 공항) 없음`);
        if (!flights.routes?.[r.id]) errors.push(`${r.id}: flights.json 에 경로 없음`);
        if (!gyms.regions?.[r.id]) errors.push(`${r.id}: gyms.json 에 항목 없음`);
        if (climate.regions?.[r.id]?.length !== 12) errors.push(`${r.id}: climate.json 12개월 자료 없음`);
        if (!safety.regions?.[r.id]) warnings.push(`${r.id}: 치안 지수 없음(화면에 미확인, 계산은 중립 50) — npm run data:fetch -- safety --missing`);
        if (!(r.airbnb?.median > 0)) errors.push(`${r.id}: 에어비앤비 중앙값 없음`);
        if (!r.airbnb?.listings?.length) errors.push(`${r.id}: 저가 매물 없음`);
      }
    if (!(fx.krwPer?.THB > 0 && fx.krwPer?.PHP > 0)) errors.push("fx.json: 환율 없음");
    const summary = `나라 ${Object.keys(countries).length}곳, 지역 ${Array.isArray(regions) ? regions.length : 0}곳, 출처 ${known.size}개`;
    return { errors, warnings, summary };
  } catch (e) {
    errors.push(`점검 중 오류(구조가 예상과 다름): ${e.message}`);
    return { errors, warnings, summary: "" };
  }
}
