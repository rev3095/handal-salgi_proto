// 신뢰도 등급 규칙. 문서: docs/데이터-출처와-신뢰도.md
import { meta, type Datum, type SourceType } from "./data";

export type Grade = "A" | "B" | "C" | "D" | "미확인";

export const TYPE_POINTS: Record<SourceType, number> = { official: 40, stat: 32, listing: 28, guide: 26, unofficial: 8 };
export const GRADE_CUTS = { A: 85, B: 72, C: 50 };

export function samplePoints(n: number | null | undefined, type: SourceType): number {
  if (n == null) return 8;
  if (n >= 100) return 35;
  if (n >= 30) return 26;
  if (n >= 10) return 14;
  if (n >= 2) return 10;
  return type === "official" ? 30 : 8; // 공식 요금표·공식 규정은 값 자체가 모집단
}
export function recencyPoints(date: string | null | undefined, today = new Date()): number {
  if (!date) return 0;
  const days = (today.getTime() - new Date(date + "T00:00:00").getTime()) / 86400000;
  if (days <= 30) return 25;
  if (days <= 90) return 20;
  if (days <= 180) return 15;
  if (days <= 365) return 10;
  if (days <= 1095) return 4;
  return 0;
}

export interface Confidence { grade: Grade; score: number; type: number; sample: number; recency: number; typeLabel: string; notes: string[] }

const ORDER: Grade[] = ["A", "B", "C", "D"];

export function confidence(d: Datum, today = new Date()): Confidence {
  const srcMeta = d.src ? meta.sources[d.src] : undefined;
  const unknown = (d.v == null && !d.known) || !srcMeta;
  if (unknown) return { grade: "미확인", score: 0, type: 0, sample: 0, recency: 0, typeLabel: "—", notes: ["값을 확인하지 못했습니다."] };
  const type = TYPE_POINTS[srcMeta.type];
  const sample = samplePoints(d.n, srcMeta.type);
  const recency = recencyPoints(d.date, today);
  const score = type + sample + recency;
  let grade: Grade = score >= GRADE_CUTS.A ? "A" : score >= GRADE_CUTS.B ? "B" : score >= GRADE_CUTS.C ? "C" : "D";
  const notes: string[] = [];
  if (d.flag === "conflict" || d.flag === "stale") {
    grade = ORDER[Math.min(3, ORDER.indexOf(grade) + 1)];
    notes.push(d.flag === "conflict" ? "출처끼리 값이 엇갈려 한 단계 낮춤" : "가격 변경이 예고돼 한 단계 낮춤");
  }
  if (d.flag === "imputed") {
    grade = "D";
    notes.push("확인된 값이 없어 같은 나라의 다른 지역 값으로 대입한 추정치");
  }
  return { grade, score, type, sample, recency, typeLabel: meta.types[srcMeta.type], notes };
}

export const GRADE_DESC: Record<Grade, string> = {
  A: "공식·대표본·최신",
  B: "믿을 만하지만 표본이나 날짜에 약점",
  C: "참고용, 현지 확인 권장",
  D: "근거 약함, 반드시 재확인",
  미확인: "확인하지 못한 값",
};
