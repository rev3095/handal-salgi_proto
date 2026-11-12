// 편집기 공용: JSON 값 타입, 경로로 읽기/고치기, 저장 전 규칙 점검(미확인=null, 숫자의 출처·날짜), 문법 오류 위치.
export type J = null | boolean | number | string | J[] | { [k: string]: J };
export type JObj = { [k: string]: J };
export type Path = (string | number)[];

export const isObj = (v: unknown): v is JObj => !!v && typeof v === "object" && !Array.isArray(v);

export function getIn(v: J, p: Path): J | undefined {
  let cur: J | undefined = v;
  for (const k of p) {
    if (Array.isArray(cur) && typeof k === "number") cur = cur[k];
    else if (isObj(cur) && typeof k === "string") cur = cur[k];
    else return undefined;
  }
  return cur;
}

/** p 위치에 value 를 넣은 새 값(원본은 그대로). value 가 undefined 면 그 키/항목을 지움 */
export function setIn(v: J, p: Path, value: J | undefined): J {
  if (!p.length) return value === undefined ? null : value;
  const [k, ...rest] = p;
  if (Array.isArray(v) && typeof k === "number") {
    const next = v.slice();
    if (!rest.length && value === undefined) next.splice(k, 1);
    else next[k] = setIn(v[k] ?? null, rest, value);
    return next;
  }
  const base: JObj = isObj(v) ? v : {};
  const key = String(k);
  if (!rest.length && value === undefined) {
    const { [key]: _drop, ...others } = base;
    return others;
  }
  return { ...base, [key]: setIn(base[key] ?? null, rest, value) };
}

/** 객체 키 이름 바꾸기(순서 유지) */
export function renameKey(o: JObj, from: string, to: string): JObj {
  return Object.fromEntries(Object.entries(o).map(([k, v]) => [k === from ? to : k, v]));
}

export const pathLabel = (p: Path) => p.reduce<string>((s, k) => (typeof k === "number" ? `${s}[${k}]` : s ? `${s}.${k}` : k), "");
export const same = (a: J | undefined, b: J | undefined) => JSON.stringify(a) === JSON.stringify(b);

/** 숫자 칸 입력 → 값. 비우면 null(미확인) */
export function parseNum(s: string): number | null | "bad" {
  const t = s.trim().replace(/,/g, "");
  if (t === "") return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : "bad";
}

const placeholders = (s: string) => (s.match(/\{[a-zA-Z0-9_]+\}/g) ?? []).sort().join(" ");
const SRC_KEYS = ["src", "source", "officialSrc"];

/**
 * 원본과 고친 값을 비교해 데이터 규칙 경고를 만듭니다(바뀐 곳만).
 * - 숫자를 0 으로 바꿈 → 미확인이면 비워야 함
 * - 숫자가 바뀌었는데 같은 묶음의 date 가 그대로
 * - 숫자가 있는데 같은 묶음의 출처(src)가 비어 있음
 * - 문구의 {중괄호} 자리표시가 사라지거나 바뀜
 */
export function lintChanges(before: J, after: J, file = ""): string[] {
  const out: string[] = [];
  // 목록 항목에 id 가 있으면 경로에 같이 보여 줌: [0].numbeo → [0 chiang-mai].numbeo
  const pathLabel = (p: Path) => {
    let s = "";
    let cur: J | undefined = after;
    for (const k of p) {
      cur = getIn(cur ?? null, [k]);
      const id = typeof k === "number" && isObj(cur) && typeof cur.id === "string" ? ` ${cur.id}` : "";
      s = typeof k === "number" ? `${s}[${k}${id}]` : s ? `${s}.${k}` : k;
    }
    return s;
  };
  const walk = (a: J | undefined, b: J, p: Path) => {
    if (same(a, b)) return;
    if (typeof b === "number" && b === 0 && a !== 0) out.push(`${pathLabel(p)}: 0 으로 바꿨습니다. 확인하지 못한 값이면 0 대신 비워 두세요(미확인).`);
    if (typeof b === "string" && typeof a === "string" && placeholders(a) !== placeholders(b))
      out.push(`${pathLabel(p)}: 중괄호 자리표시가 바뀌었습니다(전: ${placeholders(a) || "없음"} → 후: ${placeholders(b) || "없음"}). 앱이 값을 못 채울 수 있습니다.`);
    if (Array.isArray(b)) return b.forEach((x, i) => walk(Array.isArray(a) ? a[i] : undefined, x, [...p, i]));
    if (!isObj(b)) return;
    const ao = isObj(a) ? a : undefined;
    const numChanged = Object.entries(b).some(([k, v]) => (typeof v === "number" || (Array.isArray(v) && v.some((x) => typeof x === "number"))) && !same(ao?.[k], v));
    if (numChanged && ao && "date" in b && same(ao.date, b.date)) out.push(`${pathLabel([...p, "date"])}: 숫자를 바꿨는데 조사 날짜(date)는 그대로입니다. 새로 확인했다면 날짜도 고치세요.`);
    const srcKey = SRC_KEYS.find((k) => k in b);
    if (numChanged && srcKey && (b[srcKey] == null || b[srcKey] === "")) {
      const hasNum = Object.values(b).some((v) => typeof v === "number");
      if (hasNum) out.push(`${pathLabel([...p, srcKey])}: 숫자가 있는데 출처가 비어 있습니다. 출처 id 를 적어 주세요.`);
    }
    for (const [k, v] of Object.entries(b)) walk(ao?.[k], v, [...p, k]);
  };
  walk(before, after, []);
  if (file === "regions.json" && Array.isArray(before) && Array.isArray(after)) {
    const airbnbChanged = after.some((r, i) => isObj(r) && !same(r.airbnb, isObj(before[i]) ? (before[i] as JObj).airbnb : undefined));
    if (airbnbChanged) out.push("에어비앤비 값을 바꿨습니다. 에어비앤비 숫자는 sources.json 의 collectedAt 을 조사 날짜로 씁니다. 새로 조사했다면 그 날짜도 고치세요.");
  }
  return out;
}

/** JSON.parse 오류 메시지에서 줄·칸 찾기 */
export function parseError(text: string): { message: string; line: number; col: number; pos: number } | null {
  try {
    JSON.parse(text);
    return null;
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    const lc = msg.match(/line (\d+) column (\d+)/);
    const pm = msg.match(/position (\d+)/);
    let pos = pm ? Number(pm[1]) : -1;
    let line: number, col: number;
    if (lc) {
      line = Number(lc[1]);
      col = Number(lc[2]);
      if (pos < 0) pos = text.split("\n").slice(0, line - 1).reduce((s, l) => s + l.length + 1, 0) + col - 1;
    } else {
      if (pos < 0) pos = text.length;
      const before = text.slice(0, pos).split("\n");
      line = before.length;
      col = before[before.length - 1].length + 1;
    }
    return { message: msg, line, col, pos };
  }
}

export const pretty = (v: J) => JSON.stringify(v, null, 2) + "\n";

/** 바뀐 값의 경로 목록(끝 값 기준) */
export function changedPaths(a: J | undefined, b: J | undefined, p: Path = [], out: string[] = []): string[] {
  if (same(a, b)) return out;
  if (Array.isArray(b) && Array.isArray(a)) {
    for (let i = 0; i < Math.max(a.length, b.length); i++) changedPaths(a[i], b[i], [...p, i], out);
  } else if (isObj(a) && isObj(b)) {
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) changedPaths(a[k], b[k], [...p, k], out);
  } else out.push(`${pathLabel(p) || "(전체)"}: ${short(a)} → ${short(b)}`);
  return out;
}
const short = (v: J | undefined) => {
  if (v === undefined) return "(없음)";
  if (v === null) return "미확인";
  const s = typeof v === "string" ? `"${v}"` : JSON.stringify(v);
  return s.length > 60 ? s.slice(0, 57) + "…" : s;
};

/** 배열에 새 항목을 넣을 때 쓸 빈 틀: 마지막 항목 모양을 따르되 숫자는 null(미확인), 글자는 "" */
export function blankLike(v: J | undefined): J {
  if (Array.isArray(v)) return [];
  if (isObj(v)) return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, blankLike(x)]));
  if (typeof v === "string") return "";
  if (typeof v === "boolean") return false;
  return null;
}
