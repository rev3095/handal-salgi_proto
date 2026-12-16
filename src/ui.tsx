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
/** 조사일로부터 지난 개월 수(날짜 형식이 아니면 null) */
export const monthsAgo = (date?: string | null, now = new Date()): number | null => {
  const m = date?.match(/^(\d{4})-(\d{2})/);
  if (!m) return null;
  return (now.getFullYear() - Number(m[1])) * 12 + (now.getMonth() + 1 - Number(m[2]));
};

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
        {(() => { const m = monthsAgo(d.date); return m != null && m >= 6 ? <em className="stale"> · {m >= 12 ? `${Math.floor(m / 12)}년` : `${m}개월`} 지난 값</em> : null; })()}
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

/** 링크를 group 별로 묶어 보여 줍니다. group 이 없으면 한 묶음으로 둡니다. */
export function LinkGroups({ items }: { items: { label: string; url: string; hint?: string; group?: string }[] }) {
  const groups: { name: string; list: typeof items }[] = [];
  for (const it of items) {
    const name = it.group ?? "";
    let g = groups.find((x) => x.name === name);
    if (!g) groups.push((g = { name, list: [] }));
    g.list.push(it);
  }
  return (
    <>
      {groups.map((g) => (
        <div key={g.name} className="linkgroup">
          {g.name && <p className="linkgroup-title">{g.name} <small>{g.list.length}곳</small></p>}
          <div className="linkgrid">
            {g.list.map((l) => <ExtLink key={l.label} href={l.url} hint={l.hint}>{l.label}</ExtLink>)}
          </div>
        </div>
      ))}
    </>
  );
}

/** 단기 임대 법적 제한 안내(조사한 나라만). nights 가 기준 미만이면 경고로 강조합니다. */
export function ShortStayNote({ rule, nights }: { rule: { minNights: number | null; text: string; advice: string; src: string[]; date: string }; nights: number }) {
  const short = rule.minNights != null && nights < rule.minNights;
  return (
    <div className={short ? "staynote warn-box" : "staynote"}>
      <p>
        <b>{short ? `⚠ ${nights}박은 ${rule.minNights}박 미만입니다. ` : rule.minNights != null ? `${rule.minNights}박 미만 임대 주의: ` : "단기 임대 주의: "}</b>
        {rule.text} {(short || rule.minNights == null) && rule.advice}
      </p>
      <p className="hint">
        출처(법률 해설, 조사 {rule.date}):{" "}
        {rule.src.map((s, i) => (
          <span key={s}>
            {i > 0 && " · "}
            <a href={meta.sources[s]?.url ?? undefined} target="_blank" rel="noreferrer noopener">{meta.sources[s]?.name ?? s}</a>
          </span>
        ))}
        {" "}· 법률 자문이 아니며 규정은 바뀔 수 있습니다.
      </p>
    </div>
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
