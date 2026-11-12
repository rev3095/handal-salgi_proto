import { useState, type ReactNode } from "react";
import { meta, type Datum } from "./data";
import { confidence, GRADE_DESC } from "./confidence";

export const fmt = (n: number, d = 0) => n.toLocaleString("ko-KR", { maximumFractionDigits: d, minimumFractionDigits: d });
export const man = (n: number) => `${fmt(Math.round(n))}만원`;

export function GradeBadge({ d }: { d: Datum }) {
  const c = confidence(d);
  return (
    <span className={`grade g-${c.grade === "미확인" ? "X" : c.grade}`} title={`신뢰도 ${c.grade}: ${GRADE_DESC[c.grade]}`}>
      {c.grade}
    </span>
  );
}

/** 수치 옆에 붙는 출처 표시: 등급 · 출처 링크 · 날짜 · 표본. 누르면 점수 내역이 펼쳐집니다. */
export function Cite({ d, compact }: { d: Datum; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const c = confidence(d);
  const s = d.src ? meta.sources[d.src] : undefined;
  const dateTxt = d.dateLabel ?? d.date ?? "날짜 미상";
  if (c.grade === "미확인")
    return (
      <span className="cite">
        <span className="grade g-X">미확인</span>
        {!compact && <span className="cite-txt">확인하지 못한 값</span>}
      </span>
    );
  return (
    <span className="cite">
      <button type="button" className={`grade g-${c.grade}`} onClick={() => setOpen(!open)} aria-expanded={open} title="신뢰도 점수 내역 보기">
        {c.grade}
      </button>
      <span className="cite-txt">
        {d.url ?? s?.url ? (
          <a href={(d.url ?? s?.url) as string} target="_blank" rel="noreferrer noopener">
            {s?.name}
          </a>
        ) : (
          s?.name
        )}
        {" · "}
        {dateTxt}
        {!compact && d.nNote ? ` · ${d.nNote}` : ""}
      </span>
      {open && (
        <span className="cite-pop">
          신뢰도 {c.grade} ({c.score}점) = 출처 유형 {c.type}({c.typeLabel}) + 표본 {c.sample}
          {d.nNote ? `(${d.nNote})` : ""} + 최신성 {c.recency}({dateTxt})
          {c.notes.map((n) => ` · ${n}`)}
          {d.note ? ` · ${d.note}` : ""}
        </span>
      )}
    </span>
  );
}

/** 값 + 출처 한 묶음 */
export function Val({ d, children, digits = 0 }: { d: Datum; children?: ReactNode; digits?: number }) {
  return (
    <span className="val">
      <span className="val-num">{children ?? (d.v == null ? "미확인" : `${fmt(d.v, digits)}${d.unit}`)}</span>
      <Cite d={d} />
    </span>
  );
}

export function ExtLink({ href, children, hint }: { href: string; children: ReactNode; hint?: string }) {
  return (
    <a className="ext" href={href} target="_blank" rel="noreferrer noopener">
      <span>{children} ↗</span>
      {hint && <small>{hint}</small>}
    </a>
  );
}

export function Section({ title, children, id, sub, className }: { title: string; children: ReactNode; id?: string; sub?: string; className?: string }) {
  return (
    <section className={className ? `card ${className}` : "card"} id={id}>
      <h2>{title}</h2>
      {sub && <p className="sub">{sub}</p>}
      {children}
    </section>
  );
}

export function Bar({ value, cls, label }: { value: number; cls: string; label: string }) {
  return (
    <div className="mini" title={`${label} ${Math.round(value)}점`}>
      <span className="mini-label">{label}</span>
      <span className="mini-track">
        <span className={`mini-fill ${cls}`} style={{ width: `${Math.max(1, Math.min(100, value))}%` }} />
      </span>
      <span className="mini-num">{Math.round(value)}</span>
    </div>
  );
}
