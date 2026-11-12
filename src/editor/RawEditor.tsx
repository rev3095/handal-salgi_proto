// JSON 원문 편집. 문법 오류가 있으면 그 줄을 빨갛게 표시하고 위치로 이동할 수 있습니다.
import { useRef } from "react";
import { parseError } from "./json";

export function RawEditor({ text, onChange }: { text: string; onChange: (t: string) => void }) {
  const ta = useRef<HTMLTextAreaElement>(null);
  const gutter = useRef<HTMLDivElement>(null);
  const err = parseError(text);
  const lines = text.split("\n").length;
  const jump = () => {
    if (!err || !ta.current) return;
    ta.current.focus();
    ta.current.setSelectionRange(err.pos, Math.min(text.length, err.pos + 1));
    const lh = parseFloat(getComputedStyle(ta.current).lineHeight) || 18;
    ta.current.scrollTop = Math.max(0, (err.line - 5) * lh);
  };
  return (
    <div className="ed-raw">
      {err ? (
        <div className="ed-box err">
          <b>JSON 문법 오류</b> · {err.line}번째 줄 {err.col}번째 칸 <button type="button" onClick={jump}>오류 위치로</button>
          <div className="ed-small">{err.message}</div>
          <div className="ed-small">고치기 전에는 양식 탭으로 옮기거나 저장할 수 없습니다. 흔한 원인: 마지막 항목 뒤 쉼표, 빠진 따옴표·쉼표, 짝이 안 맞는 괄호.</div>
        </div>
      ) : (
        <div className="ed-box ok">JSON 문법 이상 없음</div>
      )}
      <div className="ed-raw-wrap">
        <div className="ed-gutter" ref={gutter} aria-hidden>
          {Array.from({ length: lines }, (_, i) => (
            <div key={i} className={err && err.line === i + 1 ? "bad" : undefined}>{i + 1}</div>
          ))}
        </div>
        <textarea
          ref={ta}
          className="ed-raw-text"
          spellCheck={false}
          value={text}
          wrap="off"
          onChange={(e) => onChange(e.target.value)}
          onScroll={(e) => {
            if (gutter.current) gutter.current.scrollTop = e.currentTarget.scrollTop;
          }}
          onKeyDown={(e) => {
            if (e.key === "Tab") {
              e.preventDefault();
              const t = e.currentTarget;
              const s = t.selectionStart;
              onChange(text.slice(0, s) + "  " + text.slice(t.selectionEnd));
              requestAnimationFrame(() => t.setSelectionRange(s + 2, s + 2));
            }
          }}
        />
      </div>
    </div>
  );
}
