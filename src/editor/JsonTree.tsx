// 아무 JSON 이나 고칠 수 있는 트리 편집기. 새 파일(예: ui.json)도 이걸로 다룹니다.
import { blankLike, isObj, renameKey, type J } from "./json";
import { label } from "./labels";
import { ScalarInput } from "./fields";

export function JsonTree({ value, onChange, name, depth = 0 }: { value: J; onChange: (v: J) => void; name?: string | number; depth?: number }) {
  if (Array.isArray(value)) {
    const add = () => onChange([...value, value.length ? blankLike(value[value.length - 1]) : ""]);
    const move = (i: number, d: number) => {
      const n = value.slice();
      const [x] = n.splice(i, 1);
      n.splice(i + d, 0, x);
      onChange(n);
    };
    const put = (i: number, v: J) => onChange(value.map((y, j) => (j === i ? v : y)));
    const list = (
      <div className="ed-list">
        {value.map((x, i) => (
          <div className="ed-item" key={i}>
            <div className="ed-item-tools">
              <span className="ed-idx">{i + 1}</span>
              <button type="button" disabled={i === 0} onClick={() => move(i, -1)} title="위로">↑</button>
              <button type="button" disabled={i === value.length - 1} onClick={() => move(i, 1)} title="아래로">↓</button>
              <button type="button" className="danger" onClick={() => confirm(`${i + 1}번 항목을 지울까요?`) && onChange(value.filter((_, j) => j !== i))} title="지우기">✕</button>
            </div>
            <div className="ed-item-body">
              {x !== null && typeof x === "object" ? <JsonTree value={x} depth={depth + 1} onChange={(v) => put(i, v)} /> : <ScalarInput value={x} onChange={(v) => put(i, v)} />}
            </div>
          </div>
        ))}
        <button type="button" className="ed-add" onClick={add}>+ 항목 추가</button>
      </div>
    );
    if (name === undefined) return list;
    return (
      <details className="ed-node" open={depth < 2}>
        <summary>{label(name)} {typeof name === "string" && label(name) !== name && <code>{name}</code>} <span className="ed-count">{value.length}개</span></summary>
        {list}
      </details>
    );
  }
  if (isObj(value)) {
    const entries = Object.entries(value);
    const addKey = () => {
      const k = prompt("새 키 이름(영문 권장)");
      if (!k) return;
      if (k in value) return alert("이미 있는 키입니다.");
      const kind = prompt("값 종류: 1 글자, 2 숫자(미확인으로 시작), 3 묶음(객체), 4 목록(배열)", "1");
      const v: J = kind === "2" ? null : kind === "3" ? {} : kind === "4" ? [] : "";
      onChange({ ...value, [k]: v });
    };
    const body = (
      <div className="ed-obj">
        {entries.map(([k, x]) => {
          const set = (v: J) => onChange({ ...value, [k]: v });
          const tools = (
            <span className="ed-key-tools">
              <button type="button" onClick={(e) => {
                e.preventDefault();
                const n = prompt(`'${k}' 의 새 이름`, k);
                if (n && n !== k) n in value ? alert("이미 있는 키입니다.") : onChange(renameKey(value, k, n));
              }} title="키 이름 바꾸기">이름</button>
              <button type="button" className="danger" onClick={(e) => {
                e.preventDefault();
                if (confirm(`'${k}' 항목을 지울까요?`)) onChange(Object.fromEntries(entries.filter(([y]) => y !== k)));
              }} title="지우기">✕</button>
            </span>
          );
          if (k.startsWith("_"))
            return (
              <div className="ed-note" key={k}>
                <span className="ed-lab">설명 <code>{k}</code> {tools}</span>
                <ScalarInput value={x} onChange={set} multiline />
              </div>
            );
          return x !== null && typeof x === "object" ? (
            <div className="ed-sub" key={k}>
              <div className="ed-sub-tools">{tools}</div>
              <JsonTree value={x} name={k} depth={depth + 1} onChange={set} />
            </div>
          ) : (
            <div className="ed-fld row" key={k}>
              <span className="ed-lab" title={k}>
                {label(k)}
                {label(k) !== k && <code>{k}</code>}
                {x === null && <em className="ed-unk">미확인</em>} {tools}
              </span>
              <ScalarInput value={x} onChange={set} />
            </div>
          );
        })}
        <button type="button" className="ed-add" onClick={addKey}>+ 키 추가</button>
      </div>
    );
    if (name === undefined) return body;
    return (
      <details className="ed-node" open={depth < 2}>
        <summary>{label(name)} {typeof name === "string" && label(name) !== name && <code>{name}</code>} <span className="ed-count">{entries.length}칸</span></summary>
        {body}
      </details>
    );
  }
  return <ScalarInput value={value} onChange={onChange} />;
}
