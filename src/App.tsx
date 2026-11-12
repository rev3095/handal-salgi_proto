import { useEffect, useMemo, useState } from "react";
import { regions, regionById, countryKo, countryNames, meta } from "./data";
import { DEFAULT_PREFS, computeAll, type Prefs } from "./scoring";
import { InputForm } from "./InputForm";
import { Result } from "./Result";
import { Detail } from "./Detail";
import { Method } from "./Method";
import { Plan } from "./Plan";
import { Bar, Section, man } from "./ui";

const KEY = "handal-prefs-v1";

function loadPrefs(): Prefs {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const p = JSON.parse(raw);
      return { ...DEFAULT_PREFS, ...p, weights: { ...DEFAULT_PREFS.weights, ...(p.weights ?? {}) } };
    }
  } catch { /* 저장소를 못 쓰는 환경에서는 기본값 */ }
  return DEFAULT_PREFS;
}

const useHash = () => {
  const [hash, setHash] = useState(() => window.location.hash || "#/");
  useEffect(() => {
    const on = () => {
      setHash(window.location.hash || "#/");
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  return hash;
};

export default function App() {
  const hash = useHash();
  const [prefs, setPrefs] = useState<Prefs>(loadPrefs);
  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch { /* 무시 */ }
  }, [prefs]);
  const results = useMemo(() => computeAll(prefs), [prefs]);
  const go = (h: string) => { window.location.hash = h; };

  const [, route, id] = hash.split("/");
  let page;
  if (route === "result") page = <Result prefs={prefs} results={results} go={go} />;
  else if (route === "region" && id && regionById(id)) {
    const r = regionById(id)!;
    page = <Detail key={id} region={r} result={results.find((x) => x.region.id === id)!} prefs={prefs} total={results.filter((x) => !x.excluded).length} />;
  } else if (route === "regions")
    page = (
      <div className="stack">
        <div className="hero">
          <h1>지역 {regions.length}곳</h1>
          <p>현재 조건으로 계산한 종합 점수 순입니다. 조사일 {meta.collectedAt}.</p>
        </div>
        <Section title="전체 지역">
          <div className="ranklist">
            {results.map((r) => (
              <a className={`rank${r.excluded ? " dim" : ""}`} key={r.region.id} href={`#/region/${r.region.id}`}>
                <span className="rank-n">{r.excluded ? "제외" : r.rank}</span>
                <span className="rank-main">
                  <b>{r.region.nameKo}</b> <small>{countryKo(r.region.country)} · {man(r.total)}</small>
                  <span className="hint">{r.region.summary}</span>
                  <Bar value={r.gaseongbi} cls="f-val" label="가성비" />
                  <Bar value={r.gasimbi} cls="f-sat" label="가심비" />
                </span>
                <span className="rank-score">{r.excluded ? "—" : r.final.toFixed(1)}</span>
              </a>
            ))}
          </div>
        </Section>
      </div>
    );
  else if (route === "method") page = <Method prefs={prefs} />;
  else if (route === "plan") page = <Plan prefs={prefs} results={results} regionId={id && regionById(id) ? id : undefined} go={go} />;
  else page = <InputForm prefs={prefs} onChange={setPrefs} onSubmit={() => go("#/result")} />;

  const nav: [string, string, boolean][] = [
    ["#/", "조건", !route],
    ["#/result", "추천", route === "result"],
    ["#/regions", "지역", route === "regions" || route === "region"],
    ["#/plan", "예약", route === "plan"],
    ["#/method", "계산식", route === "method"],
  ];

  return (
    <>
      <header className="top">
        <a className="brand" href="#/">한달살기</a>
        <nav aria-label="주 메뉴">
          {nav.map(([h, l, on]) => (
            <a key={h} href={h} className={on ? "on" : ""} aria-current={on ? "page" : undefined}>{l}</a>
          ))}
        </nav>
      </header>
      <main>{page}</main>
      <footer>
        <p>{countryNames()} {regions.length}개 지역 · 조사일 {meta.collectedAt} · 결제·로그인·개인정보 수집 없음. 예약과 결제는 외부 사이트에서 이뤄집니다.</p>
        <p>가격은 조회 시점의 값이며 수시로 바뀝니다. 비자·입국 규정은 출국 전에 대사관과 공식 사이트에서 다시 확인하세요.</p>
      </footer>
    </>
  );
}
