import { describe, it, expect } from "vitest";
import cm from "../docs/research/community-2026.json";
import { gtUrl, papagoUrl } from "./Community";
import { countryCodes } from "./data";

const data = cm.countries as unknown as Record<string, { sites: { url: string; kr: string }[]; keywords: string[] }>;

describe("해외 커뮤니티", () => {
  it("앱의 모든 나라에 현지 사이트가 있고 한국 서비스는 없다", () => {
    for (const cc of countryCodes) {
      expect(data[cc]?.sites.length, cc).toBeGreaterThan(0);
      for (const s of data[cc].sites) {
        expect(s.url).not.toMatch(/naver|daum|kakao|\.kr\//);
        expect(["ok", "check", "blocked"]).toContain(s.kr);
      }
    }
  });
  it("문의 문장이 모든 나라 언어로 있다", () => {
    for (const p of cm.phrases as unknown as Record<string, string>[]) for (const cc of countryCodes) expect(p[cc], `${cc}: ${p.ko}`).toBeTruthy();
  });
  it("번역 링크는 글을 URL 인코딩해서 넘긴다", () => {
    expect(gtUrl("th", "방 있나요?")).toContain("tl=th&text=%EB%B0%A9");
    expect(papagoUrl("vi", "a&b")).toContain("st=a%26b");
  });
});

import { cityLinks } from "./Community";
describe("도시별 현지 바로가기", () => {
  it("태국·베트남은 도시별 현지 링크가 있고 한국 서비스는 없다", () => {
    for (const cc of ["TH", "VN"]) {
      const c = cityLinks(cc);
      expect(c.length, cc).toBeGreaterThan(0);
      for (const x of c) for (const l of x.links) expect(l.url).not.toMatch(/naver|daum|kakao/);
    }
  });
});
