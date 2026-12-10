// 자동 갱신 파일 양식: fx.json(환율), climate.json(기후), safety.json(치안).
// 갱신 정보(출처·받은 날짜 등)는 읽기 전용으로 보여 주고, 숫자만 고칠 수 있게 합니다.
import { getIn, isObj, type J, type JObj } from "../json";
import { ScalarInput } from "../fields";
import { setIn } from "../json";
import { AutoNote, RegionSplit, regionKeys, useRefs } from "./common";

/** 표 안의 숫자 칸 하나 */
function Num({ doc, set, path }: { doc: J; set: (d: J) => void; path: (string | number)[] }) {
  const v = getIn(doc, path);
  return <ScalarInput kind="num" value={v ?? null} onChange={(x) => set(setIn(doc, path, x))} />;
}

export function FxForm({ doc, set }: { doc: J; set: (d: J) => void }) {
  if (!isObj(doc)) return <p className="ed-warn">fx.json 이 묶음(객체)이 아닙니다.</p>;
  const krw = isObj(doc.krwPer) ? (doc.krwPer as JObj) : {};
  const usd = isObj(doc.usd) ? (doc.usd as JObj) : {};
  const by = isObj(doc.rateDateBy) ? (doc.rateDateBy as JObj) : {};
  const codes = [...new Set([...Object.keys(krw), ...Object.keys(usd)])];
  return (
    <div className="ed-form">
      <AutoNote doc={doc} cmd="npm run data:fetch -- fx" meta={["source", "fetchedAt", "rateDate"]} />
      <fieldset>
        <legend>환율 · 앱 계산은 '1단위 = 원' 값(krwPer)만 씀</legend>
        <p className="ed-hint">USD 기준 값은 갱신 때 받은 원자료라 읽기 전용입니다. 원화 환산값을 고쳐도 USD 값은 바뀌지 않습니다. 나라를 새로 추가하면 그 통화 코드를 여기에 넣어야 점검을 통과합니다.</p>
        <table className="ed-table ed-num-table">
          <thead><tr><th>통화</th><th>1단위 = 원 (krwPer)</th><th>1달러 = (usd, 읽기 전용)</th><th>환율 날짜</th></tr></thead>
          <tbody>
            {codes.map((c) => (
              <tr key={c}>
                <td><b>{c}</b></td>
                <td>{c === "KRW" ? "1 (고정)" : <Num doc={doc} set={set} path={["krwPer", c]} />}</td>
                <td className="ed-ro">{usd[c] != null ? String(usd[c]) : "—"}</td>
                <td className="ed-ro">{String(by[c] ?? doc.rateDate ?? "")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </fieldset>
    </div>
  );
}

const CLIMATE_COLS: [string, string][] = [["tmax", "최고 기온(℃)"], ["tmin", "최저 기온(℃)"], ["rainDays", "비 온 날(일)"], ["precipMm", "강수량(mm)"], ["pm25", "PM2.5(㎍/㎥)"]];

export function ClimateForm({ doc, set }: { doc: J; set: (d: J) => void }) {
  const { regionNames } = useRefs();
  if (!isObj(doc)) return <p className="ed-warn">climate.json 이 묶음(객체)이 아닙니다.</p>;
  const keys = regionKeys(doc.regions, regionNames);
  return (
    <div className="ed-form">
      <AutoNote doc={doc} cmd="npm run data:fetch -- climate" meta={["source", "airSource", "fetchedAt", "period", "airPeriod"]} />
      <RegionSplit keys={keys}>
        {(id) => {
          const months = getIn(doc, ["regions", id]);
          const list = Array.isArray(months) ? months : [];
          return (
            <fieldset>
              <legend>{regionNames[id] ?? id} · 월별 평균 (12개월이 모두 있어야 점검 통과)</legend>
              <table className="ed-table ed-num-table">
                <thead><tr><th>월</th>{CLIMATE_COLS.map(([, l]) => <th key={l}>{l}</th>)}<th>표본 일수(읽기 전용)</th></tr></thead>
                <tbody>
                  {list.map((m, i) => (
                    <tr key={i}>
                      <td><b>{isObj(m) ? String(m.m) : i + 1}월</b></td>
                      {CLIMATE_COLS.map(([k]) => <td key={k}><Num doc={doc} set={set} path={["regions", id, i, k]} /></td>)}
                      <td className="ed-ro">{isObj(m) && m.days != null ? String(m.days) : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </fieldset>
          );
        }}
      </RegionSplit>
    </div>
  );
}

const SAFETY_COLS: [string, string][] = [["safetyIndex", "안전 지수"], ["crimeIndex", "범죄 지수"], ["safeDay", "낮에 혼자 걷기"], ["safeNight", "밤에 혼자 걷기"]];

export function SafetyForm({ doc, set }: { doc: J; set: (d: J) => void }) {
  const { regionNames } = useRefs();
  if (!isObj(doc)) return <p className="ed-warn">safety.json 이 묶음(객체)이 아닙니다.</p>;
  const keys = regionKeys(doc.regions, regionNames);
  const missing = Object.keys(regionNames).filter((k) => !keys.includes(k));
  return (
    <div className="ed-form">
      <AutoNote doc={doc} cmd="npm run data:fetch -- safety" meta={["source", "fetchedAt"]} />
      {missing.length > 0 && <div className="ed-box warn">치안 지수가 없는 지역: {missing.map((k) => regionNames[k] ?? k).join(", ")} — <code>npm run data:fetch -- safety --missing</code></div>}
      <fieldset>
        <legend>지역별 치안 지수 (Numbeo, 0~100) · 앱은 안전 지수로 점수를 매김</legend>
        <table className="ed-table ed-num-table">
          <thead><tr><th>지역</th>{SAFETY_COLS.map(([, l]) => <th key={l}>{l}</th>)}<th>Numbeo 주소</th></tr></thead>
          <tbody>
            {keys.map((id) => {
              const r = isObj(doc.regions) ? ((doc.regions as JObj)[id] as J) : null;
              const url = isObj(r) && typeof r.url === "string" ? r.url : "";
              return (
                <tr key={id}>
                  <td><b>{regionNames[id] ?? id}</b></td>
                  {SAFETY_COLS.map(([k]) => <td key={k}><Num doc={doc} set={set} path={["regions", id, k]} /></td>)}
                  <td className="ed-ro">{url ? <a href={url} target="_blank" rel="noreferrer noopener">열기 ↗</a> : "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </fieldset>
    </div>
  );
}
