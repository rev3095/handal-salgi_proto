// 화면 문구는 data/ui.json 에서 읽습니다(편집기에서 고칠 수 있게).
import uiJson from "../data/ui.json";
import { regions, countryNames, meta } from "./data";

export const ui = uiJson;

/** 문구 안의 {countries} {count} {date} 와 추가 값을 실제 값으로 바꿉니다. */
export function t(s: string, vars: Record<string, string | number> = {}): string {
  const all: Record<string, string | number> = { countries: countryNames(), count: regions.length, date: meta.collectedAt, ...vars };
  return s.replace(/\{(\w+)\}/g, (m, k) => (k in all ? String(all[k]) : m));
}
