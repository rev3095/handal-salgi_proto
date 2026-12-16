// 데이터 편집기 화면: 파일 고르기 → 양식/트리/글자/원문 탭에서 고치기 → 점검 → 저장(백업 후).
import { useCallback, useEffect, useMemo, useState } from "react";
import { checkFile, listFiles, loadFile, saveFile, type CheckResult } from "./api";
import { changedPaths, isObj, lintChanges, parseError, pretty, same, type J, type JObj } from "./json";
import { JsonTree } from "./JsonTree";
import { RawEditor } from "./RawEditor";
import { RegionsForm } from "./forms/RegionsForm";
import { SourcesForm } from "./forms/SourcesForm";
import { CountriesForm } from "./forms/CountriesForm";
import { TextForm } from "./forms/TextForm";
import { EntryForm } from "./forms/EntryForm";
import { FlightsForm } from "./forms/FlightsForm";
import { GymsForm } from "./forms/GymsForm";
import { ClimateForm, FxForm, SafetyForm } from "./forms/AutoForms";
import { RefsCtx, type EdRefs } from "./forms/common";
import { CompareForm, ConnectivityForm, DirectForm, FxWorldForm, LocalForm } from "./forms/NewForms";

type Tab = "form" | "text" | "tree" | "raw";
const FILE_INFO: Record<string, string> = {
  "regions.json": "지역 목록(물가·숙소·소개)",
  "countries.json": "나라 설정(통화·권역·비자·링크·단기 임대)",
  "sources.json": "출처 목록",
  "entry.json": "입국 절차·준비 목록",
  "flights.json": "항공권",
  "gyms.json": "헬스장·PT",
  "fx.json": "환율(자동 갱신)",
  "climate.json": "기후(자동 갱신)",
  "safety.json": "치안(자동 갱신)",
  "ui.json": "화면 문구",
  "local.json": "로컬 정보(현지 월세·커뮤니티·요령)",
  "connectivity.json": "통신 요금제(태국)",
  "connectivity-ph.json": "통신 요금제(필리핀)",
  "connectivity-jp.json": "통신 요금제(일본)",
  "direct.json": "직거래 매물",
  "compare-net-transport.json": "통신·공항 교통 비교",
  "fx-world.json": "세계 환율(자동 생성, 읽기 전용)",
};
const FORM_FILES = new Set(["regions.json", "countries.json", "sources.json", "entry.json", "flights.json", "gyms.json", "fx.json", "climate.json", "safety.json", "local.json", "connectivity.json", "connectivity-ph.json", "connectivity-jp.json", "direct.json", "compare-net-transport.json", "fx-world.json"]);
const defaultTab = (f: string): Tab => (FORM_FILES.has(f) ? "form" : f === "ui.json" ? "text" : "tree");

interface Report { check?: CheckResult; lints: string[]; changes: string[]; saved?: string; error?: string }

export function App() {
  const [files, setFiles] = useState<string[]>([]);
  const [file, setFile] = useState("");
  const [original, setOriginal] = useState<J>(null);
  const [doc, setDoc] = useState<J>(null);
  const [raw, setRaw] = useState<string | null>(null); // 원문 탭에서 고치는 중인 글
  const [tab, setTab] = useState<Tab>("tree");
  const [countries, setCountries] = useState<JObj | null>(null);
  const [refs, setRefs] = useState<EdRefs>({ regionNames: {}, regionCountry: {}, sourceOpts: [] });
  const [report, setReport] = useState<Report | null>(null);
  const [busy, setBusy] = useState(false);
  const [force, setForce] = useState(false);
  const [loadErr, setLoadErr] = useState("");

  const rawErr = raw !== null ? parseError(raw) : null;
  const current: J = raw !== null && !rawErr ? (JSON.parse(raw) as J) : doc;
  const dirty = !same(current, original) || (raw !== null && !!rawErr);

  useEffect(() => {
    listFiles().then(setFiles).catch((e) => setLoadErr(`파일 목록을 못 읽었습니다: ${e.message}. npm run editor(개발 서버)로 열었는지 확인하세요.`));
  }, []);
  useEffect(() => {
    const h = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault();
    };
    addEventListener("beforeunload", h);
    return () => removeEventListener("beforeunload", h);
  }, [dirty]);

  const open = useCallback(async (f: string) => {
    if (dirty && !confirm("저장하지 않은 변경이 있습니다. 버리고 다른 파일을 열까요?")) return;
    setLoadErr("");
    try {
      const text = await loadFile(f);
      const v = JSON.parse(text) as J;
      setFile(f);
      setOriginal(v);
      setDoc(v);
      setRaw(null);
      setTab(defaultTab(f));
      setReport(null);
      setForce(false);
      history.replaceState(null, "", `#${f}`);
      // 다른 파일을 참고하는 양식용: 지역 이름과 출처 id 목록(열 때마다 새로 읽음)
      Promise.all([loadFile("regions.json"), loadFile("sources.json")]).then(([rt, st]) => {
        const rs = JSON.parse(rt) as J;
        const ss = JSON.parse(st) as J;
        const list = Array.isArray(rs) ? rs.filter(isObj) : [];
        const src = isObj(ss) && isObj(ss.sources) ? (ss.sources as JObj) : {};
        setRefs({
          regionNames: Object.fromEntries(list.map((r) => [String(r.id), String(r.nameKo ?? r.id)])),
          regionCountry: Object.fromEntries(list.map((r) => [String(r.id), String(r.country ?? "")])),
          sourceOpts: Object.entries(src).map(([k, v]) => ({ value: k, label: `${k} · ${isObj(v) ? String(v.name ?? "") : ""}` })),
        });
      }).catch(() => undefined);
      if (f === "regions.json") loadFile("countries.json").then((t) => setCountries(JSON.parse(t))).catch(() => setCountries(null));
    } catch (e) {
      setLoadErr(`${f} 를 열지 못했습니다: ${e instanceof Error ? e.message : e}. 원문이 깨졌다면 텍스트 편집기로 고치세요.`);
    }
  }, [dirty]);

  useEffect(() => {
    if (!files.length || file) return;
    const want = decodeURIComponent(location.hash.slice(1));
    open(files.includes(want) ? want : files.includes("regions.json") ? "regions.json" : files[0]);
  }, [files]); // eslint-disable-line react-hooks/exhaustive-deps

  const switchTab = (t: Tab) => {
    if (t === tab) return;
    if (tab === "raw") {
      if (rawErr) return alert("원문에 JSON 문법 오류가 있습니다. 먼저 고치세요.");
      setDoc(current);
      setRaw(null);
    }
    if (t === "raw") setRaw(pretty(doc));
    setTab(t);
  };
  const setFromForm = (d: J) => {
    setDoc(d);
    setReport(null);
  };

  const review = useMemo(() => (file ? { lints: lintChanges(original, current, file), changes: changedPaths(original, current) } : { lints: [], changes: [] }), [original, current, file]);

  const runCheck = async () => {
    if (rawErr) return setReport({ ...review, error: "JSON 문법 오류가 있어 점검할 수 없습니다." });
    setBusy(true);
    try {
      setReport({ ...review, check: await checkFile(file, pretty(current)) });
    } catch (e) {
      setReport({ ...review, error: e instanceof Error ? e.message : String(e) });
    } finally {
      setBusy(false);
    }
  };
  const save = async () => {
    if (rawErr) return setReport({ ...review, error: "JSON 문법 오류가 있어 저장할 수 없습니다." });
    if (review.lints.length && !confirm(`규칙 경고 ${review.lints.length}건이 있습니다(아래 목록). 그래도 저장할까요?`)) return runCheck();
    setBusy(true);
    try {
      const r = await saveFile(file, pretty(current), force);
      if (r.ok) {
        setOriginal(current);
        setDoc(current);
        if (raw !== null) setRaw(pretty(current));
        setReport({ lints: [], changes: [], check: r.check, saved: r.backup });
        setForce(false);
      } else setReport({ ...review, check: r.check, error: r.error });
    } catch (e) {
      setReport({ ...review, error: e instanceof Error ? e.message : String(e) });
    } finally {
      setBusy(false);
    }
  };
  const revert = () => {
    if (!confirm("이 파일의 변경을 모두 버리고 저장된 상태로 되돌릴까요?")) return;
    setDoc(original);
    setRaw(tab === "raw" ? pretty(original) : null);
    setReport(null);
  };

  const tabs: [Tab, string][] = [
    ...(FORM_FILES.has(file) ? ([["form", "양식"]] as [Tab, string][]) : []),
    ["text", "글자만"],
    ["tree", "전체 항목"],
    ["raw", "JSON 원문"],
  ];

  return (
    <div className="ed">
      <header className="ed-top">
        <div>
          <h1>한달살기 데이터 편집기</h1>
          <p>data 폴더의 JSON 을 고칩니다. 저장하면 앱(<a href="/" target="_blank" rel="noreferrer">새 탭에서 열기</a>)에 바로 반영됩니다. 개발 서버에서만 열립니다.</p>
        </div>
        <ul className="ed-rules">
          <li>모르는 값은 비워 두세요 → <b>미확인(null)</b>. 0 을 넣지 마세요.</li>
          <li>숫자를 고치면 그 값의 <b>출처 id·조사 날짜</b>도 맞춰 주세요.</li>
          <li>저장 전에 <b>npm run check</b> 와 같은 점검을 돌리고, 덮어쓰기 전 data/.backup 에 백업을 남깁니다.</li>
        </ul>
      </header>
      <div className="ed-body">
        <nav className="ed-files">
          <h3>파일</h3>
          {files.map((f) => (
            <button type="button" key={f} className={f === file ? "on" : ""} onClick={() => f !== file && open(f)}>
              <b>{f}</b>
              <small>{FILE_INFO[f] ?? "새 파일"}</small>
            </button>
          ))}
        </nav>
        <main className="ed-main">
          {loadErr && <div className="ed-box err">{loadErr}</div>}
          {file && (
            <>
              <div className="ed-bar">
                <div className="ed-tabs">
                  {tabs.map(([t, l]) => (
                    <button type="button" key={t} className={t === tab ? "on" : ""} onClick={() => switchTab(t)}>{l}</button>
                  ))}
                </div>
                <div className="ed-actions">
                  <span className={dirty ? "ed-dirty" : "ed-clean"}>{dirty ? `고친 곳 ${review.changes.length}개` : "저장된 상태"}</span>
                  <button type="button" onClick={revert} disabled={!dirty || busy}>되돌리기</button>
                  <button type="button" onClick={runCheck} disabled={busy}>점검</button>
                  <button type="button" className="primary" onClick={save} disabled={!dirty || busy || !!rawErr}>{busy ? "처리 중…" : "점검 후 저장"}</button>
                </div>
              </div>
              {report && <ReportBox report={report} force={force} setForce={setForce} />}
              <div className="ed-content">
                {tab === "raw" && raw !== null && <RawEditor text={raw} onChange={(t) => { setRaw(t); setReport(null); }} />}
                {tab === "form" && file === "regions.json" && <RegionsForm doc={doc} set={setFromForm} countries={countries} />}
                {tab === "form" && file === "sources.json" && <SourcesForm doc={doc} set={setFromForm} />}
                {tab === "form" && file === "countries.json" && <CountriesForm doc={doc} set={setFromForm} />}
                <RefsCtx.Provider value={refs}>
                  {tab === "form" && file === "entry.json" && <EntryForm doc={doc} set={setFromForm} />}
                  {tab === "form" && file === "flights.json" && <FlightsForm doc={doc} set={setFromForm} />}
                  {tab === "form" && file === "gyms.json" && <GymsForm doc={doc} set={setFromForm} />}
                  {tab === "form" && file === "fx.json" && <FxForm doc={doc} set={setFromForm} />}
                  {tab === "form" && file === "climate.json" && <ClimateForm doc={doc} set={setFromForm} />}
                  {tab === "form" && file === "safety.json" && <SafetyForm doc={doc} set={setFromForm} />}
                  {tab === "form" && file === "local.json" && <LocalForm doc={doc} set={setFromForm} />}
                  {tab === "form" && /^connectivity(-[a-z]+)?\.json$/.test(file) && <ConnectivityForm doc={doc} set={setFromForm} />}
                  {tab === "form" && file === "direct.json" && <DirectForm doc={doc} set={setFromForm} />}
                  {tab === "form" && file === "compare-net-transport.json" && <CompareForm doc={doc} set={setFromForm} />}
                  {tab === "form" && file === "fx-world.json" && <FxWorldForm doc={doc} set={setFromForm} />}
                </RefsCtx.Provider>
                {tab === "text" && <TextForm doc={doc} set={setFromForm} />}
                {tab === "tree" && (isObj(doc) || Array.isArray(doc) ? <JsonTree value={doc} onChange={setFromForm} /> : <p>값이 비어 있습니다.</p>)}
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}

function ReportBox({ report, force, setForce }: { report: Report; force: boolean; setForce: (b: boolean) => void }) {
  const c = report.check;
  return (
    <div className="ed-report">
      {report.saved && <div className="ed-box ok">저장했습니다. 이전 파일은 <code>{report.saved}</code> 에 백업했습니다. 앱 탭을 새로고침하면 반영된 값을 볼 수 있습니다.</div>}
      {report.error && <div className="ed-box err">{report.error}</div>}
      {c && c.errors.length > 0 && (
        <div className="ed-box err">
          <b>점검 오류 {c.errors.length}건</b> — 이대로 두면 npm run verify(배포 전 검사)가 실패합니다.
          <ul>{c.errors.map((e, i) => <li key={i}>{e}</li>)}</ul>
          {!report.saved && (
            <label className="ed-force"><input type="checkbox" checked={force} onChange={(e) => setForce(e.target.checked)} /> 오류가 있어도 저장(다른 파일을 이어서 고칠 때만)</label>
          )}
        </div>
      )}
      {c && c.errors.length === 0 && !report.saved && <div className="ed-box ok">점검 통과: {c.summary || "오류 없음"}{c.note ? ` · ${c.note}` : ""}</div>}
      {report.lints.length > 0 && (
        <div className="ed-box warn">
          <b>데이터 규칙 경고 {report.lints.length}건</b> (고친 곳만 봄)
          <ul>{report.lints.map((e, i) => <li key={i}>{e}</li>)}</ul>
        </div>
      )}
      {c && c.warnings.length > 0 && (
        <details className="ed-box warn">
          <summary>점검 경고 {c.warnings.length}건(저장은 됨)</summary>
          <ul>{c.warnings.map((e, i) => <li key={i}>{e}</li>)}</ul>
        </details>
      )}
      {report.changes.length > 0 && (
        <details className="ed-box">
          <summary>고친 곳 {report.changes.length}개 보기</summary>
          <ul className="ed-changes">{report.changes.slice(0, 200).map((e, i) => <li key={i}><code>{e}</code></li>)}</ul>
        </details>
      )}
    </div>
  );
}
