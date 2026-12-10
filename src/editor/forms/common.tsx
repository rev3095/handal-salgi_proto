// 여러 양식이 같이 쓰는 부품: 지역·나라 고르기, 목록 편집, 출처 id 칸, 자동 갱신 안내, 나머지 항목.
import { createContext, useContext, useState, type ReactNode } from "react";
import { getIn, isObj, setIn, type J, type JObj, type Path } from "../json";
import { Fld, RangeFld, type Opt } from "../fields";
import { JsonTree } from "../JsonTree";
import { label } from "../labels";

/** 양식이 참고하는 다른 파일 값(지역 이름, 출처 id). App 이 채워 줍니다. */
export interface EdRefs { regionNames: Record<string, string>; regionCountry: Record<string, string>; sourceOpts: Opt[] }
export const RefsCtx = createContext<EdRefs>({ regionNames: {}, regionCountry: {}, sourceOpts: [] });
export const useRefs = () => useContext(RefsCtx);

export type Kind = "num" | "text" | "bool";
export interface Spec { k: string; kind?: Kind; name?: string; hint?: string; multiline?: boolean; options?: Opt[]; range?: boolean; src?: boolean; ids?: boolean; wide?: boolean }

/** 출처 id 하나를 sources.json 목록에서 고르는 칸 */
export function SrcFld({ doc, set, path, name, hint }: { doc: J; set: (d: J) => void; path: Path; name?: string; hint?: string }) {
  const { sourceOpts } = useRefs();
  return <Fld doc={doc} set={set} path={path} name={name} hint={hint} options={sourceOpts.length ? sourceOpts : undefined} kind={sourceOpts.length ? undefined : "text"} />;
}

/** 문자열 목록을 쉼표로 고치는 칸(예: listSrc). 칸을 벗어나면 반영 */
export function IdsFld({ doc, set, path, name, hint }: { doc: J; set: (d: J) => void; path: Path; name?: string; hint?: string }) {
  const v = getIn(doc, path);
  const text = Array.isArray(v) ? v.join(", ") : "";
  return (
    <label className="ed-fld">
      <span className="ed-lab">{name ?? label(path[path.length - 1])} (쉼표로 구분)</span>
      <input className="ed-in" key={`${path.join(".")}:${text}`} defaultValue={text}
        onBlur={(e) => set(setIn(doc, path, e.target.value.split(",").map((s) => s.trim()).filter(Boolean)))} />
      {hint && <small className="ed-hint">{hint}</small>}
    </label>
  );
}

/** Spec 하나를 알맞은 칸으로 그림 */
export function SpecFld({ doc, set, base, s }: { doc: J; set: (d: J) => void; base: Path; s: Spec }) {
  const path = [...base, s.k];
  if (s.range) return <RangeFld doc={doc} set={set} path={path} name={s.name} />;
  if (s.src) return <SrcFld doc={doc} set={set} path={path} name={s.name} hint={s.hint} />;
  if (s.ids) return <IdsFld doc={doc} set={set} path={path} name={s.name} hint={s.hint} />;
  return <Fld doc={doc} set={set} path={path} name={s.name} hint={s.hint} kind={s.kind} options={s.options} multiline={s.multiline} />;
}

/** 값이 있는 Spec 만 묶어 격자로 그림. wide/multiline 칸은 격자 아래 한 줄 */
export function Specs({ doc, set, base, specs }: { doc: J; set: (d: J) => void; base: Path; specs: Spec[] }) {
  const narrow = specs.filter((s) => !s.wide && !s.multiline);
  const wide = specs.filter((s) => s.wide || s.multiline);
  return (
    <>
      {narrow.length > 0 && <div className="ed-grid">{narrow.map((s) => <SpecFld key={s.k} doc={doc} set={set} base={base} s={s} />)}</div>}
      {wide.map((s) => <SpecFld key={s.k} doc={doc} set={set} base={base} s={s} />)}
    </>
  );
}

/** 객체 목록(예: 단계, 매물, 헬스장). 항목마다 정해진 칸 + 순서 바꾸기·지우기·추가 */
export function ObjList({ doc, set, path, specs, blank, title }: { doc: J; set: (d: J) => void; path: Path; specs: Spec[]; blank: JObj; title?: (o: JObj, i: number) => string }) {
  const v = getIn(doc, path);
  const list = Array.isArray(v) ? v : [];
  const put = (n: J[]) => set(setIn(doc, path, n));
  const move = (i: number, d: number) => {
    const n = list.slice();
    const [x] = n.splice(i, 1);
    n.splice(i + d, 0, x);
    put(n);
  };
  return (
    <div className="ed-list">
      {list.map((x, i) => {
        const o = isObj(x) ? x : {};
        const known = new Set(specs.map((s) => s.k));
        const extra = Object.fromEntries(Object.entries(o).filter(([k]) => !known.has(k)));
        return (
          <div className="ed-item" key={i}>
            <div className="ed-item-tools">
              <span className="ed-idx">{i + 1}</span>
              <button type="button" title="위로" disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
              <button type="button" title="아래로" disabled={i === list.length - 1} onClick={() => move(i, 1)}>↓</button>
              <button type="button" className="danger" title="지우기" onClick={() => confirm(`${title ? title(o, i) : `${i + 1}번`} 항목을 지울까요?`) && put(list.filter((_, j) => j !== i))}>✕</button>
            </div>
            <div className="ed-item-body">
              <Specs doc={doc} set={set} base={[...path, i]} specs={specs} />
              {Object.keys(extra).length > 0 && (
                <JsonTree value={extra} name="나머지" depth={2} onChange={(e) => set(setIn(doc, [...path, i], { ...Object.fromEntries(Object.entries(o).filter(([k]) => known.has(k))), ...(e as JObj) }))} />
              )}
            </div>
          </div>
        );
      })}
      <button type="button" className="ed-add" onClick={() => put([...list, { ...blank }])}>+ 항목 추가</button>
    </div>
  );
}

/** 글자 목록(예: 팁, 메모) */
export function StrList({ doc, set, path, multiline = true }: { doc: J; set: (d: J) => void; path: Path; multiline?: boolean }) {
  const v = getIn(doc, path);
  const list = Array.isArray(v) ? v : [];
  const put = (n: J[]) => set(setIn(doc, path, n));
  return (
    <div className="ed-list">
      {list.map((_, i) => (
        <div className="ed-item" key={i}>
          <div className="ed-item-tools">
            <span className="ed-idx">{i + 1}</span>
            <button type="button" title="위로" disabled={i === 0} onClick={() => { const n = list.slice(); [n[i - 1], n[i]] = [n[i], n[i - 1]]; put(n); }}>↑</button>
            <button type="button" className="danger" title="지우기" onClick={() => put(list.filter((_, j) => j !== i))}>✕</button>
          </div>
          <div className="ed-item-body"><Fld doc={doc} set={set} path={[...path, i]} name=" " kind="text" multiline={multiline} /></div>
        </div>
      ))}
      <button type="button" className="ed-add" onClick={() => put([...list, ""])}>+ 줄 추가</button>
    </div>
  );
}

/** 있으면 칸을, 없으면 '추가' 버튼을 보여 주는 선택 항목(예: 항공 via, ground) */
export function Optional({ doc, set, path, blank, title, children }: { doc: J; set: (d: J) => void; path: Path; blank: JObj; title: string; children: ReactNode }) {
  const v = getIn(doc, path);
  const parent = getIn(doc, path.slice(0, -1));
  const drop = () => {
    if (!isObj(parent) || !confirm(`${title} 항목을 지울까요?`)) return;
    const key = String(path[path.length - 1]);
    set(setIn(doc, path.slice(0, -1), Object.fromEntries(Object.entries(parent).filter(([k]) => k !== key))));
  };
  return (
    <fieldset>
      <legend>{title}</legend>
      {v == null ? (
        <button type="button" className="ed-add" onClick={() => set(setIn(doc, path, { ...blank }))}>+ {title} 추가</button>
      ) : (
        <>
          {children}
          <button type="button" className="danger" onClick={drop}>{title} 지우기</button>
        </>
      )}
    </fieldset>
  );
}

/** 양식이 다루지 않는 키를 트리로 보여 줌 */
export function Rest({ doc, set, path, known }: { doc: J; set: (d: J) => void; path: Path; known: string[] }) {
  const v = getIn(doc, path);
  if (!isObj(v)) return null;
  const rest = Object.fromEntries(Object.entries(v).filter(([k]) => !known.includes(k)));
  if (!Object.keys(rest).length) return null;
  return (
    <fieldset>
      <legend>나머지 항목</legend>
      <JsonTree value={rest} onChange={(r) => set(setIn(doc, path, { ...Object.fromEntries(Object.entries(v).filter(([k]) => known.includes(k))), ...(r as JObj) }))} />
    </fieldset>
  );
}

/** 지역 id 를 키로 쓰는 묶음(flights.routes, gyms.regions 등)에서 하나 고르기. 왼쪽 목록 + 오른쪽 양식 */
export function RegionSplit({ keys, children }: { keys: string[]; children: (id: string) => ReactNode }) {
  const { regionNames, regionCountry } = useRefs();
  const [sel, setSel] = useState(keys[0] ?? "");
  const [q, setQ] = useState("");
  const id = keys.includes(sel) ? sel : keys[0] ?? "";
  return (
    <div className="ed-split">
      <aside className="ed-pick">
        <input className="ed-in" placeholder="지역 찾기" value={q} onChange={(e) => setQ(e.target.value)} />
        <ul>
          {keys.map((k) => {
            const t = `${regionNames[k] ?? ""} ${k} ${regionCountry[k] ?? ""}`;
            if (q && !t.toLowerCase().includes(q.toLowerCase())) return null;
            return (
              <li key={k}>
                <button type="button" className={k === id ? "on" : ""} onClick={() => setSel(k)}>
                  {regionNames[k] ?? k} <small>{regionCountry[k] ?? (regionNames[k] ? "" : "regions 에 없음")}</small>
                </button>
              </li>
            );
          })}
        </ul>
      </aside>
      <div className="ed-form">{id ? children(id) : <p>항목이 없습니다.</p>}</div>
    </div>
  );
}

/** 자동 갱신 파일 안내 + 갱신 정보(읽기 전용) */
export function AutoNote({ doc, cmd, meta }: { doc: J; cmd: string; meta: string[] }) {
  const o = isObj(doc) ? doc : {};
  return (
    <div className="ed-box warn">
      <b>자동 갱신 파일입니다.</b> <code>{cmd}</code> 를 실행하면 이 파일을 새로 받아 덮어쓰므로, 여기서 손으로 고친 값은 다음 갱신 때 사라집니다.
      숫자가 틀렸다면 손으로 고치기보다 갱신을 다시 돌리거나, 고친 이유를 남겨 두세요.
      <dl className="ed-meta">
        {meta.filter((k) => o[k] != null).map((k) => (
          <div key={k}><dt>{label(k)}</dt><dd>{typeof o[k] === "object" ? JSON.stringify(o[k]) : String(o[k])}</dd></div>
        ))}
      </dl>
      <small className="ed-small">위 갱신 정보는 읽기 전용입니다(갱신 스크립트가 씀).</small>
    </div>
  );
}

/** 지역 id 를 키로 쓰는 묶음에 있는 키 목록(regions.json 순서 우선) */
export function regionKeys(obj: J, regionNames: Record<string, string>): string[] {
  if (!isObj(obj)) return [];
  const order = Object.keys(regionNames);
  return Object.keys(obj).sort((a, b) => (order.indexOf(a) + 1 || 999) - (order.indexOf(b) + 1 || 999));
}
