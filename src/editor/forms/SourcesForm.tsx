// sources.json: 출처 표(id, 이름, 유형, 주소) + 조사 날짜·조건
import { useState } from "react";
import { isObj, renameKey, setIn, type J, type JObj } from "../json";
import { Fld, ScalarInput } from "../fields";
import { JsonTree } from "../JsonTree";

export function SourcesForm({ doc, set }: { doc: J; set: (d: J) => void }) {
  const [q, setQ] = useState("");
  if (!isObj(doc) || !isObj(doc.sources)) return <p className="ed-warn">sources.json 에 sources 묶음이 없어 표를 쓸 수 없습니다.</p>;
  const sources = doc.sources as JObj;
  const types = isObj(doc.types) ? (doc.types as JObj) : {};
  const typeOpts = Object.entries(types).map(([k, v]) => ({ value: k, label: `${String(v)} (${k})` }));
  const put = (s: JObj) => set({ ...doc, sources: s });
  const add = () => {
    const id = prompt("새 출처 id (영문 소문자-하이픈, 예: official-vn-visa)");
    if (!id) return;
    if (id in sources) return alert("이미 있는 id 입니다.");
    put({ ...sources, [id]: { name: "", type: "official", url: null } });
    setQ(id);
  };
  const rest = Object.fromEntries(Object.entries(doc).filter(([k]) => !["sources", "types", "collectedAt", "researchWindow"].includes(k)));

  return (
    <div className="ed-form">
      <fieldset>
        <legend>조사 날짜와 조건</legend>
        <div className="ed-grid">
          <Fld doc={doc} set={set} path={["collectedAt"]} kind="text" hint="YYYY-MM-DD · 에어비앤비 숫자의 조사 날짜" />
          {isObj(doc.researchWindow) && Object.keys(doc.researchWindow).map((k) => <Fld key={k} doc={doc} set={set} path={["researchWindow", k]} kind="text" />)}
        </div>
      </fieldset>
      <fieldset>
        <legend>출처 {Object.keys(sources).length}개</legend>
        <p className="ed-hint">id 를 바꾸면 그 id 를 쓰던 값이 '등록되지 않은 출처' 오류가 납니다. 점검 결과에서 확인하세요.</p>
        <input className="ed-in" placeholder="id·이름·주소로 찾기" value={q} onChange={(e) => setQ(e.target.value)} />
        <table className="ed-table">
          <thead>
            <tr><th>id</th><th>이름</th><th>유형</th><th>주소</th><th /></tr>
          </thead>
          <tbody>
            {Object.entries(sources).map(([id, s]) => {
              const o = isObj(s) ? s : {};
              if (q && !`${id} ${o.name ?? ""} ${o.url ?? ""}`.toLowerCase().includes(q.toLowerCase())) return null;
              const field = (k: string) => (v: J) => put({ ...sources, [id]: { ...o, [k]: k === "url" && v === "" ? null : v } });
              return (
                <tr key={id}>
                  <td>
                    <input className="ed-in" defaultValue={id} onBlur={(e) => {
                      const n = e.target.value.trim();
                      if (!n || n === id) return void (e.target.value = id);
                      if (n in sources) return alert("이미 있는 id 입니다."), void (e.target.value = id);
                      put(renameKey(sources, id, n));
                    }} />
                  </td>
                  <td><ScalarInput kind="text" value={o.name ?? ""} onChange={field("name")} /></td>
                  <td><ScalarInput value={o.type ?? null} options={typeOpts} onChange={field("type")} /></td>
                  <td>
                    <div className="ed-url">
                      <ScalarInput kind="text" value={o.url ?? ""} onChange={field("url")} />
                      {typeof o.url === "string" && /^https?:\/\//.test(o.url) && <a href={o.url} target="_blank" rel="noreferrer noopener" title="새 탭에서 열기">↗</a>}
                    </div>
                  </td>
                  <td>
                    <button type="button" className="danger" onClick={() => {
                      if (!confirm(`출처 '${id}' 를 지울까요?`)) return;
                      const { [id]: _drop, ...others } = sources;
                      put(others);
                    }}>✕</button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <button type="button" className="ed-add" onClick={add}>+ 출처 추가</button>
      </fieldset>
      <fieldset>
        <legend>출처 유형 이름</legend>
        <JsonTree value={types} onChange={(v) => set(setIn(doc, ["types"], v))} />
      </fieldset>
      {Object.keys(rest).length > 0 && (
        <fieldset>
          <legend>나머지 항목</legend>
          <JsonTree value={rest} onChange={(v) => set({ ...doc, ...(v as JObj) })} />
        </fieldset>
      )}
    </div>
  );
}
