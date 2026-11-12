// 입력 칸 부품: 글자·숫자·참거짓·미확인(null)을 한 칸에서 다룹니다.
import { useEffect, useState } from "react";
import { getIn, parseNum, setIn, type J, type Path } from "./json";
import { label } from "./labels";

export type Opt = { value: string | number; label: string };

/** 값 하나 입력. 숫자 칸은 비우면 null(미확인). null 칸에 숫자를 쓰면 숫자, 아니면 글자로 들어갑니다. */
export function ScalarInput({ value, onChange, kind, options, multiline }: {
  value: J; onChange: (v: J) => void; kind?: "num" | "text" | "bool"; options?: Opt[]; multiline?: boolean;
}) {
  const k = kind ?? (typeof value === "number" ? "num" : typeof value === "boolean" ? "bool" : typeof value === "string" ? "text" : undefined);
  const shown = value == null ? "" : typeof value === "object" ? JSON.stringify(value) : String(value);
  const [draft, setDraft] = useState(shown);
  useEffect(() => {
    // 밖에서 값이 바뀌었을 때만 칸을 맞춘다(입력 중인 "1." 같은 글자를 지우지 않도록)
    setDraft((d) => (k === "num" && parseNum(d) === value ? d : shown));
  }, [shown]); // eslint-disable-line react-hooks/exhaustive-deps
  const bad = k === "num" && parseNum(draft) === "bad";

  if (k === "bool")
    return (
      <select className="ed-in" value={value === null ? "" : String(value)} onChange={(e) => onChange(e.target.value === "" ? null : e.target.value === "true")}>
        <option value="">미확인</option>
        <option value="true">예</option>
        <option value="false">아니오</option>
      </select>
    );
  if (options)
    return (
      <select className="ed-in" value={value == null ? "" : String(value)} onChange={(e) => {
        const o = options.find((x) => String(x.value) === e.target.value);
        onChange(o ? o.value : null);
      }}>
        <option value="">(선택 안 함)</option>
        {value != null && !options.some((o) => String(o.value) === String(value)) && <option value={String(value)}>{String(value)} (목록에 없음)</option>}
        {options.map((o) => <option key={String(o.value)} value={String(o.value)}>{o.label}</option>)}
      </select>
    );
  const commit = (s: string) => {
    setDraft(s);
    if (k === "num") {
      const n = parseNum(s);
      if (n !== "bad") onChange(n);
    } else if (k === "text") onChange(s);
    else {
      const n = parseNum(s);
      onChange(s === "" ? null : n === "bad" || n === null ? s : n);
    }
  };
  const ph = value === null || k === "num" ? "미확인 (비워 두면 null)" : "";
  const cls = `ed-in${bad ? " bad" : ""}${value === null ? " unknown" : ""}`;
  const long = multiline || (typeof value === "string" && (value.length > 70 || value.includes("\n")));
  return long ? (
    <textarea className={cls} rows={Math.min(8, Math.max(2, Math.ceil(draft.length / 70)))} value={draft} placeholder={ph} onChange={(e) => commit(e.target.value)} />
  ) : (
    <input className={cls} inputMode={k === "num" ? "decimal" : undefined} value={draft} placeholder={ph} onChange={(e) => commit(e.target.value)} title={bad ? "숫자가 아닙니다" : undefined} />
  );
}

/** doc 안의 path 값을 고치는 칸 + 이름표 */
export function Fld({ doc, set, path, name, hint, ...rest }: {
  doc: J; set: (d: J) => void; path: Path; name?: string; hint?: string;
  kind?: "num" | "text" | "bool"; options?: Opt[]; multiline?: boolean;
}) {
  const v = getIn(doc, path);
  return (
    <label className="ed-fld">
      <span className="ed-lab">{name ?? label(path[path.length - 1])}{v === null && <em className="ed-unk">미확인</em>}</span>
      <ScalarInput value={v ?? null} onChange={(x) => set(setIn(doc, path, x))} {...rest} />
      {hint && <small className="ed-hint">{hint}</small>}
    </label>
  );
}

/** 숫자 두 개 범위 [최소, 최대] 또는 null */
export function RangeFld({ doc, set, path, name }: { doc: J; set: (d: J) => void; path: Path; name?: string }) {
  const v = getIn(doc, path);
  const arr = Array.isArray(v) ? v : null;
  const put = (i: number, x: J) => {
    const n: J[] = arr ? arr.slice() : [null, null];
    n[i] = x;
    set(setIn(doc, path, n.every((y) => y === null) ? null : n));
  };
  return (
    <div className="ed-fld">
      <span className="ed-lab">{name ?? label(path[path.length - 1])}{v === null && <em className="ed-unk">미확인</em>}</span>
      <div className="ed-range">
        <ScalarInput kind="num" value={arr?.[0] ?? null} onChange={(x) => put(0, x)} />
        <span>~</span>
        <ScalarInput kind="num" value={arr?.[1] ?? null} onChange={(x) => put(1, x)} />
      </div>
    </div>
  );
}
