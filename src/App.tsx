import { useCallback, useEffect, useMemo, useState } from "react";
import { Browse } from "./Browse";
import { regionById } from "./data";
import { ui, t } from "./copy";
import { Intro } from "./Intro";
import { DEFAULT_PREFS, computeAll, type Prefs } from "./scoring";
import { InputForm } from "./InputForm";
import { Result } from "./Result";
import { Detail } from "./Detail";
import { Method } from "./Method";
import { Plan } from "./Plan";
import { Regions } from "./Regions";
import { Connect } from "./Connect";
import { Compare } from "./Compare";
import { Fx } from "./Fx";
import { Guide } from "./Guide";
import { Community } from "./Community";
import { KrLocal } from "./KrLocal";

const KEY = "handal-prefs-v2";
const OLD_KEY = "handal-prefs-v1"; // v1 → v2: 숙소 기준 기본값이 '현지 월세'로 바뀌어 한 번만 옮겨 담는다

function loadPrefs(): Prefs {
  try {
    const raw = localStorage.getItem(KEY);
    const old = raw ? null : localStorage.getItem(OLD_KEY);
    if (raw || old) {
      const p = JSON.parse((raw ?? old)!);
      if (old) p.lodgingBasis = "local";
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
  // 첫 화면(#/)으로 들어오면 인트로를 보여 준다. 다른 주소로 바로 들어온 경우는 건너뛴다.
  const [intro, setIntro] = useState(() => ui.intro.enabled && (window.location.hash || "#/") === "#/");
  const closeIntro = useCallback(() => setIntro(false), []);
  const results = useMemo(() => computeAll(prefs), [prefs]);
  const go = (h: string) => { window.location.hash = h; };

  const [, route, id] = hash.split("/");
  let page;
  if (route === "result") page = <Result prefs={prefs} results={results} go={go} />;
  else if (route === "region" && id && regionById(id)) {
    const r = regionById(id)!;
    page = <Detail key={id} region={r} result={results.find((x) => x.region.id === id)!} prefs={prefs} total={results.filter((x) => !x.excluded).length} />;
  } else if (route === "regions") page = <Regions results={results} />;
  else if (route === "net") page = <Connect />;
  else if (route === "compare") page = <Compare />;
  else if (route === "fx") page = <Fx />;
  else if (route === "guide") page = <Guide key={id ?? ""} />;
  else if (route === "community") page = <Community key={id ?? ""} />;
  else if (route === "korea") page = <KrLocal />;
  else if (route === "method") page = <Method prefs={prefs} />;
  else if (route === "plan") page = <Plan prefs={prefs} results={results} regionId={id && regionById(id) ? id : undefined} go={go} />;
  else if (route === "input") page = <InputForm prefs={prefs} onChange={setPrefs} onSubmit={() => go("#/result")} />;
  else page = <Browse go={go} />;

  const nav: [string, { ko: string; en: string }, boolean][] = [
    ["#/", { ko: "매물 보기", en: "Listings" }, !route],
    ["#/input", ui.nav.input, route === "input"],
    ["#/result", ui.nav.result, route === "result"],
    ["#/regions", ui.nav.regions, route === "regions" || route === "region"],
    ["#/plan", ui.nav.plan, route === "plan"],
    ["#/net", { ko: "통신", en: "Connect" }, route === "net"],
    ["#/compare", { ko: "일·태 비교", en: "Compare" }, route === "compare"],
    ["#/guide", { ko: "계약 가이드", en: "Guide" }, route === "guide"],
    ["#/community", { ko: "해외 커뮤니티", en: "Local" }, route === "community"],
    ["#/korea", { ko: "국내 한달살기", en: "Korea" }, route === "korea"],
    ["#/fx", { ko: "환율", en: "FX" }, route === "fx"],
    ["#/method", ui.nav.method, route === "method"],
  ];

  return (
    <>
      {intro && <Intro onDone={closeIntro} />}
      <header className="top">
        <a className="brand" href="#/">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M21 12c0-.6-.5-1-1-1h-5L10 3H8l2.5 8H6L4.5 9H3l1 3-1 3h1.5L6 13h4.5L8 21h2l5-8h5c.5 0 1-.4 1-1z" fill="currentColor" /></svg>
          <span>{ui.brand.name}</span>
        </a>
        <nav aria-label="주 메뉴">
          {nav.map(([h, l, on]) => (
            <a key={h} href={h} className={on ? "on" : ""} aria-current={on ? "page" : undefined}>
              <span className="nav-ko">{l.ko}</span>
              <span className="nav-en" aria-hidden="true">{l.en}</span>
            </a>
          ))}
        </nav>
      </header>
      <main>{page}</main>
      <footer>
        {ui.footer.map((line) => <p key={line}>{t(line)}</p>)}
        {ui.intro.enabled && (
          <p>
            <button type="button" className="linkbtn" onClick={() => { window.scrollTo(0, 0); setIntro(true); }}>인트로 다시 보기</button>
          </p>
        )}
      </footer>
    </>
  );
}
