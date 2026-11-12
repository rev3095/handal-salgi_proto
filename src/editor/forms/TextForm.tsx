// 글자만 모아 보기: 파일 안의 모든 문장을 경로와 함께 나열(ui.json 화면 문구 등). 숫자는 건드리지 않습니다.
import { useMemo, useState } from "react";
import { getIn, isObj, pathLabel, setIn, type J, type Path } from "../json";
import { ScalarInput } from "../fields";

function strings(v: J, p: Path = [], out: Path[] = []): Path[] {
  if (typeof v === "string") out.push(p);
  else if (Array.isArray(v)) v.forEach((x, i) => strings(x, [...p, i], out));
  else if (isObj(v)) for (const [k, x] of Object.entries(v)) strings(x, [...p, k], out);
  return out;
}
const PLACEHOLDER = /(\{[a-zA-Z0-9_]+\})/g;

export function TextForm({ doc, set }: { doc: J; set: (d: J) => void }) {
  const [q, setQ] = useState("");
  const paths = useMemo(() => strings(doc), [doc]);
  const groups = new Map<string, Path[]>();
  for (const p of paths) {
    const v = String(getIn(doc, p));
    if (q && !`${pathLabel(p)} ${v}`.toLowerCase().includes(q.toLowerCase())) continue;
    const g = p.length > 1 ? String(p[0]) : "(맨 위)";
    groups.set(g, [...(groups.get(g) ?? []), p]);
  }
  return (
    <div className="ed-form">
      <p className="ed-hint">이 파일의 글자 {paths.length}칸입니다. {"{count}"}처럼 중괄호로 된 부분은 앱이 실제 값으로 바꾸는 자리라 그대로 두세요. 줄 바꿈은 Enter 로 넣을 수 있습니다.</p>
      <input className="ed-in" placeholder="문구나 키로 찾기" value={q} onChange={(e) => setQ(e.target.value)} />
      {[...groups].map(([g, ps]) => (
        <fieldset key={g}>
          <legend>{g}</legend>
          {ps.map((p) => {
            const v = String(getIn(doc, p));
            const isNote = p.some((k) => typeof k === "string" && k.startsWith("_"));
            const ph = v.match(PLACEHOLDER);
            return (
              <label className={`ed-fld text${isNote ? " note" : ""}`} key={pathLabel(p)}>
                <span className="ed-lab">
                  <code>{pathLabel(p.length > 1 ? p.slice(1) : p)}</code>
                  {isNote && <em>설명</em>}
                  {ph && <span className="ed-ph">자리표시 {ph.join(" ")}</span>}
                </span>
                <ScalarInput kind="text" value={v} onChange={(x) => set(setIn(doc, p, x))} multiline={v.length > 50} />
              </label>
            );
          })}
        </fieldset>
      ))}
    </div>
  );
}
