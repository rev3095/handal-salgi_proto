import { describe, expect, it } from "vitest";
import { getIn, lintChanges, parseError, parseNum, setIn, type J } from "./json";

describe("편집기 JSON 도구", () => {
  it("setIn 은 원본을 바꾸지 않고 경로에 값을 넣거나 지운다", () => {
    const a: J = { r: [{ n: 1 }, { n: 2 }] };
    const b = setIn(a, ["r", 1, "n"], 5);
    expect(getIn(b, ["r", 1, "n"])).toBe(5);
    expect(getIn(a, ["r", 1, "n"])).toBe(2);
    expect(setIn(a, ["r", 0], undefined)).toEqual({ r: [{ n: 2 }] });
    expect(setIn({ x: 1, y: 2 }, ["x"], undefined)).toEqual({ y: 2 });
  });
  it("숫자 칸은 비우면 null(미확인)", () => {
    expect(parseNum("")).toBeNull();
    expect(parseNum(" 1,200 ")).toBe(1200);
    expect(parseNum("abc")).toBe("bad");
  });
  it("0 으로 바꾸기, 날짜 그대로, 출처 비움, 자리표시 변경을 경고한다", () => {
    const before: J = { numbeo: { date: "2026-01-01", meal: 70 }, gym: { monthly: 900, src: "x" }, t: "총 {count}곳" };
    const after: J = { numbeo: { date: "2026-01-01", meal: 0 }, gym: { monthly: 950, src: null }, t: "총 18곳" };
    const w = lintChanges(before, after).join("\n");
    expect(w).toContain("numbeo.meal: 0 으로");
    expect(w).toContain("numbeo.date: 숫자를 바꿨는데");
    expect(w).toContain("gym.src: 숫자가 있는데 출처가 비어");
    expect(w).toContain("t: 중괄호");
    expect(lintChanges(before, before)).toEqual([]);
  });
  it("문법 오류의 줄·칸을 찾는다", () => {
    const e = parseError('{\n  "a": 1,\n  "b": \n}');
    expect(e?.line).toBe(4);
    expect(parseError('{"a":1}')).toBeNull();
  });
});
