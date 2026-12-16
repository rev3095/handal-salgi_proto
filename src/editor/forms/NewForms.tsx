// 새 데이터 파일 양식: local.json, connectivity*.json, direct.json, compare-net-transport.json, fx-world.json(읽기 전용 안내).
import { useState, type ReactNode } from "react";
import { getIn, isObj, setIn, type J, type JObj } from "../json";
import { AutoNote, ObjList, Optional, RegionSplit, Rest, Specs, StrList, regionKeys, useRefs, type Spec } from "./common";

type P = { doc: J; set: (d: J) => void };
const CHECK = [{ value: "page", label: "원문 페이지에서 확인 (page)" }, { value: "summary", label: "검색 요약만 확인 (summary)" }];
const KIND = [{ value: "local", label: "현지 (local)" }, { value: "big", label: "큰 회사·한국 (big)" }];
const bad = (f: string) => <p className="ed-warn">{f} 의 모양이 예상과 달라 양식을 쓸 수 없습니다. 전체 항목·원문 탭에서 고치세요.</p>;
const Note = ({ doc, k = "_note" }: { doc: JObj; k?: string }) => (typeof doc[k] === "string" ? <p className="ed-hint">{String(doc[k])}</p> : null);

/* ---------------- local.json ---------------- */
const RENT: Spec[] = [
  { k: "low", name: "최저", kind: "num" }, { k: "median", name: "중앙값", kind: "num" }, { k: "high", name: "최고", kind: "num" },
  { k: "n", name: "표본 수", kind: "num" }, { k: "currency", name: "통화", kind: "text" }, { k: "src", src: true },
  { k: "date", name: "조사 날짜", kind: "text", hint: "YYYY-MM-DD" }, { k: "check", name: "확인 방법", options: CHECK }, { k: "note", name: "메모", kind: "text", multiline: true },
];
const BUDGET_ITEM: Spec[] = [{ k: "label", name: "항목", kind: "text", wide: true }, { k: "value", name: "금액", kind: "num" }, { k: "src", src: true }];

export function LocalForm({ doc, set }: P) {
  const { regionNames } = useRefs();
  const [part, setPart] = useState<"regions" | "countries">("regions");
  if (!isObj(doc)) return bad("local.json");
  const rKeys = regionKeys(doc.regions, regionNames);
  const cKeys = isObj(doc.countries) ? Object.keys(doc.countries) : [];
  return (
    <div className="ed-form">
      <Note doc={doc} />
      <div className="ed-tabs small">
        <button type="button" className={part === "regions" ? "on" : ""} onClick={() => setPart("regions")}>지역별 {rKeys.length}곳</button>
        <button type="button" className={part === "countries" ? "on" : ""} onClick={() => setPart("countries")}>나라별 {cKeys.length}곳</button>
      </div>
      {part === "regions" ? (
        <RegionSplit keys={rKeys}>{(id) => <LocalRegion doc={doc} set={set} id={id} />}</RegionSplit>
      ) : (
        <CodeSplit keys={cKeys}>{(c) => <LocalCountry doc={doc} set={set} c={c} />}</CodeSplit>
      )}
      <Rest doc={doc} set={set} path={[]} known={["_note", "regions", "countries"]} />
    </div>
  );
}

function LocalRegion({ doc, set, id }: P & { id: string }) {
  const B = (...k: (string | number)[]) => ["regions", id, ...k];
  const rent = getIn(doc, B("localRent"));
  const rentKeys = isObj(rent) ? Object.keys(rent) : [];
  return (
    <>
      <fieldset>
        <legend>현지 월세 · 숫자마다 출처·날짜 · 모르면 비워 두기(미확인)</legend>
        {rentKeys.map((k) => (
          <div key={k}>
            <h4>{k === "studio" ? "원룸·스튜디오 (studio)" : k === "room" ? "방 한 칸·셰어 (room)" : k}</h4>
            <Specs doc={doc} set={set} base={B("localRent", k)} specs={RENT} />
          </div>
        ))}
        {!rentKeys.includes("room") && (
          <button type="button" className="ed-add" onClick={() => set(setIn(doc, B("localRent", "room"), { low: null, median: null, high: null, n: null, currency: "", src: "", date: null, check: "page", note: "" }))}>+ 방 한 칸(room) 추가</button>
        )}
      </fieldset>
      <Optional doc={doc} set={set} path={B("vsBig")} blank={{ text: "", src: "", check: "page" }} title="큰 플랫폼과 비교 (vsBig)">
        <Specs doc={doc} set={set} base={B("vsBig")} specs={[{ k: "text", name: "비교 문장", kind: "text", multiline: true }, { k: "src", src: true }, { k: "check", name: "확인 방법", options: CHECK }]} />
      </Optional>
      <Optional doc={doc} set={set} path={B("terms")} blank={{ deposit: "", minStay: "", utilities: "", src: "" }} title="계약 조건 (terms)">
        <Specs doc={doc} set={set} base={B("terms")} specs={[
          { k: "deposit", name: "보증금", kind: "text", wide: true }, { k: "minStay", name: "최소 기간", kind: "text", wide: true },
          { k: "utilities", name: "공과금", kind: "text", wide: true }, { k: "src", src: true },
        ]} />
      </Optional>
      <fieldset>
        <legend>찾는 곳 (channels)</legend>
        <ObjList doc={doc} set={set} path={B("channels")} blank={{ kind: "local", name: "", url: "", lang: "", how: "", src: "" }} title={(o) => String(o.name ?? "")}
          specs={[{ k: "kind", name: "종류", options: KIND }, { k: "name", name: "이름", kind: "text" }, { k: "lang", name: "언어", kind: "text" }, { k: "src", src: true },
            { k: "url", name: "주소", kind: "text", wide: true }, { k: "how", name: "쓰는 법", kind: "text", multiline: true }]} />
      </fieldset>
      <fieldset>
        <legend>동네 (areas)</legend>
        <ObjList doc={doc} set={set} path={B("areas")} blank={{ name: "", text: "", good: true, src: "" }} title={(o) => String(o.name ?? "")}
          specs={[{ k: "name", name: "동네", kind: "text" }, { k: "good", name: "추천", kind: "bool" }, { k: "src", src: true }, { k: "text", name: "설명", kind: "text", multiline: true }]} />
      </fieldset>
      <fieldset>
        <legend>요령 (tips)</legend>
        <ObjList doc={doc} set={set} path={B("tips")} blank={{ text: "", src: "" }} specs={[{ k: "text", name: "요령", kind: "text", multiline: true }, { k: "src", src: true }]} />
      </fieldset>
      <Optional doc={doc} set={set} path={B("budget")} blank={{ cheapest: { total: null, currency: "", items: [], note: "" }, value: { total: null, currency: "", items: [], note: "" }, picks: [] }} title="한 달 예산 (budget)">
        {(["cheapest", "value"] as const).map((k) => (
          <div key={k}>
            <h4>{k === "cheapest" ? "가장 싸게 (cheapest)" : "가성비 (value)"}</h4>
            <Specs doc={doc} set={set} base={B("budget", k)} specs={[{ k: "total", name: "합계", kind: "num" }, { k: "currency", name: "통화", kind: "text" }, { k: "note", name: "메모", kind: "text", multiline: true }]} />
            <ObjList doc={doc} set={set} path={B("budget", k, "items")} blank={{ label: "", value: null, src: "" }} specs={BUDGET_ITEM} />
          </div>
        ))}
        <h4>추천 매물 (picks)</h4>
        <ObjList doc={doc} set={set} path={B("budget", "picks")} blank={{ name: "", kind: "cheapest", monthly: null, url: "", how: "", src: "" }} title={(o) => String(o.name ?? "")}
          specs={[{ k: "name", name: "이름", kind: "text" }, { k: "kind", name: "종류", options: [{ value: "cheapest", label: "가장 싸게" }, { value: "value", label: "가성비" }] },
            { k: "monthly", name: "월 요금", kind: "num" }, { k: "src", src: true }, { k: "url", name: "주소", kind: "text", wide: true }, { k: "how", name: "설명", kind: "text", wide: true }]} />
      </Optional>
      <Rest doc={doc} set={set} path={B()} known={["localRent", "vsBig", "terms", "channels", "areas", "tips", "budget"]} />
    </>
  );
}

function LocalCountry({ doc, set, c }: P & { c: string }) {
  const B = (...k: string[]) => ["countries", c, ...k];
  return (
    <>
      <fieldset>
        <legend>나라 공통 요령 (tips)</legend>
        <ObjList doc={doc} set={set} path={B("tips")} blank={{ text: "", src: "" }} specs={[{ k: "text", name: "요령", kind: "text", multiline: true }, { k: "src", src: true }]} />
      </fieldset>
      <fieldset>
        <legend>나라 공통 비용 (costs) · 금액마다 출처·날짜</legend>
        <ObjList doc={doc} set={set} path={B("costs")} blank={{ label: "", value: null, unit: "", src: "", date: null, check: "page" }} title={(o) => String(o.label ?? "")}
          specs={[{ k: "label", name: "항목", kind: "text", wide: true }, { k: "value", name: "금액", kind: "num" }, { k: "unit", name: "단위·통화", kind: "text" },
            { k: "src", src: true }, { k: "date", name: "조사 날짜", kind: "text" }, { k: "check", name: "확인 방법", options: CHECK }]} />
      </fieldset>
      <Rest doc={doc} set={set} path={B()} known={["tips", "costs"]} />
    </>
  );
}

/** 나라 코드 고르기(왼쪽 버튼) */
function CodeSplit({ keys, children }: { keys: string[]; children: (k: string) => ReactNode }) {
  const [sel, setSel] = useState(keys[0] ?? "");
  const k = keys.includes(sel) ? sel : keys[0] ?? "";
  return (
    <>
      <div className="ed-tabs small">{keys.map((x) => <button type="button" key={x} className={x === k ? "on" : ""} onClick={() => setSel(x)}>{x}</button>)}</div>
      {k ? children(k) : <p>항목이 없습니다.</p>}
    </>
  );
}

/* ---------------- connectivity*.json ---------------- */
const PLAN: Spec[] = [
  { k: "brand", name: "브랜드", kind: "text" }, { k: "name", name: "요금제", kind: "text" }, { k: "price", name: "가격", kind: "num" }, { k: "cur", name: "통화", kind: "text" },
  { k: "days", name: "일수", kind: "num" }, { k: "data", name: "데이터", kind: "text" }, { k: "perDay", name: "하루당", kind: "num" }, { k: "unknown", name: "값 미확인", kind: "bool" },
  { k: "date", name: "조사 날짜", kind: "text" }, { k: "check", name: "확인 방법", options: CHECK },
  { k: "after", name: "소진 후", kind: "text", wide: true }, { k: "src", name: "출처(주소 또는 id)", kind: "text", wide: true }, { k: "note", name: "메모", kind: "text", wide: true },
];

export function ConnectivityForm({ doc, set }: P) {
  const [g, setG] = useState(0);
  if (!isObj(doc) || !Array.isArray(doc.groups)) return bad("통신 파일");
  const groups = doc.groups;
  const i = Math.min(g, groups.length - 1);
  return (
    <div className="ed-form">
      <Note doc={doc} />
      <fieldset>
        <legend>조사 조건</legend>
        <Specs doc={doc} set={set} base={[]} specs={[{ k: "researchedAt", name: "조사 날짜", kind: "text" }, { k: "country", name: "나라 코드", kind: "text" }, { k: "days", name: "체류 일수 기준", kind: "num" }]} />
      </fieldset>
      {isObj(doc.fx) && (
        <fieldset>
          <legend>환산 환율 (fx)</legend>
          <Specs doc={doc} set={set} base={["fx"]} specs={[{ k: "cur", name: "통화", kind: "text" }, { k: "krwPer", name: "1단위당 원", kind: "num" }, { k: "date", name: "날짜", kind: "text" },
            { k: "src", name: "출처", kind: "text", wide: true }, { k: "note", name: "메모", kind: "text", wide: true }]} />
        </fieldset>
      )}
      <fieldset>
        <legend>요금제 묶음 {groups.length}개</legend>
        <div className="ed-tabs small">
          {groups.map((x, j) => <button type="button" key={j} className={j === i ? "on" : ""} onClick={() => setG(j)}>{isObj(x) ? String(x.title ?? x.id ?? j + 1) : j + 1}</button>)}
          <button type="button" className="ed-add" onClick={() => { set(setIn(doc, ["groups", groups.length], { id: "", kind: "local", title: "", sub: "", plans: [] })); setG(groups.length); }}>+ 묶음 추가</button>
        </div>
        {i >= 0 && (
          <>
            <Specs doc={doc} set={set} base={["groups", i]} specs={[{ k: "id", name: "id", kind: "text" }, { k: "kind", name: "종류", options: KIND }, { k: "title", name: "제목", kind: "text" }, { k: "sub", name: "설명", kind: "text", multiline: true }]} />
            <button type="button" className="danger" onClick={() => { if (confirm("이 묶음을 지울까요?")) { set(setIn(doc, ["groups"], groups.filter((_, j) => j !== i))); setG(0); } }}>이 묶음 지우기</button>
            <h4>요금제</h4>
            <ObjList doc={doc} set={set} path={["groups", i, "plans"]} specs={PLAN} title={(o) => `${o.brand ?? ""} ${o.name ?? ""}`}
              blank={{ brand: "", name: "", price: null, cur: "", days: null, data: "", after: "", src: "", check: "page", date: null }} />
          </>
        )}
      </fieldset>
      <fieldset>
        <legend>요령 (tips)</legend>
        <StrList doc={doc} set={set} path={["tips"]} />
      </fieldset>
      <Rest doc={doc} set={set} path={[]} known={["_note", "researchedAt", "country", "days", "fx", "groups", "tips"]} />
    </div>
  );
}

/* ---------------- direct.json ---------------- */
export function DirectForm({ doc, set }: P) {
  const { regionNames } = useRefs();
  if (!isObj(doc)) return bad("direct.json");
  const keys = regionKeys(doc.regions, regionNames);
  return (
    <div className="ed-form">
      <fieldset>
        <legend>출처와 설명</legend>
        <Specs doc={doc} set={set} base={["source"]} specs={[{ k: "name", name: "사이트 이름", kind: "text" }, { k: "url", name: "주소", kind: "text" }, { k: "checked", name: "확인 날짜", kind: "text" }]} />
        <Specs doc={doc} set={set} base={[]} specs={[{ k: "note", name: "설명", kind: "text", multiline: true }]} />
      </fieldset>
      <RegionSplit keys={keys}>
        {(id) => (
          <>
            <fieldset>
              <legend>검색 주소</legend>
              <Specs doc={doc} set={set} base={["regions", id]} specs={[{ k: "searchUrl", name: "검색 주소", kind: "text", wide: true }]} />
            </fieldset>
            <fieldset>
              <legend>직거래 매물 · 현지 통화</legend>
              <ObjList doc={doc} set={set} path={["regions", id, "listings"]} title={(o) => String(o.name ?? "")}
                blank={{ name: "", area: "", type: "room", price: null, terms: "", date: null, url: "" }}
                specs={[{ k: "name", name: "이름", kind: "text" }, { k: "area", name: "동네", kind: "text" },
                  { k: "type", name: "종류", options: [{ value: "room", label: "방 (room)" }, { value: "studio", label: "스튜디오 (studio)" }, { value: "1br", label: "1베드 (1br)" }, { value: "house", label: "집 (house)" }] },
                  { k: "price", name: "월 가격", kind: "num" }, { k: "date", name: "올린 날짜", kind: "text" },
                  { k: "terms", name: "조건", kind: "text", wide: true }, { k: "url", name: "주소", kind: "text", wide: true }]} />
            </fieldset>
            <Rest doc={doc} set={set} path={["regions", id]} known={["searchUrl", "listings"]} />
          </>
        )}
      </RegionSplit>
      <Rest doc={doc} set={set} path={[]} known={["note", "source", "regions"]} />
    </div>
  );
}

/* ---------------- compare-net-transport.json ---------------- */
export function CompareForm({ doc, set }: P) {
  if (!isObj(doc)) return bad("compare-net-transport.json");
  return (
    <div className="ed-form">
      <fieldset>
        <legend>조사 날짜</legend>
        <Specs doc={doc} set={set} base={[]} specs={[{ k: "researchedAt", name: "조사 날짜", kind: "text" }]} />
      </fieldset>
      <fieldset>
        <legend>통신 비교 (net) · 원화</legend>
        <ObjList doc={doc} set={set} path={["net"]} title={(o) => `${o.country ?? ""} ${o.brand ?? ""} ${o.name ?? ""}`}
          blank={{ country: "", kind: "big", brand: "", name: "", krw: null, days: null, data: "", after: "", src: "", check: "page" }}
          specs={[{ k: "country", name: "나라", kind: "text" }, { k: "kind", name: "종류", options: KIND }, { k: "brand", name: "브랜드", kind: "text" }, { k: "name", name: "요금제", kind: "text" },
            { k: "krw", name: "가격(원)", kind: "num" }, { k: "days", name: "일수", kind: "num" }, { k: "perDay", name: "하루당(원)", kind: "num" }, { k: "data", name: "데이터", kind: "text" },
            { k: "check", name: "확인 방법", options: CHECK }, { k: "after", name: "소진 후", kind: "text", wide: true }, { k: "src", name: "출처", kind: "text", wide: true }, { k: "note", name: "메모", kind: "text", wide: true }]} />
      </fieldset>
      <fieldset>
        <legend>공항 교통 비교 (transport)</legend>
        <ObjList doc={doc} set={set} path={["transport"]} title={(o) => `${o.country ?? ""} ${o.city ?? ""}`}
          blank={{ country: "", city: "", big: "", local: "", src: "" }}
          specs={[{ k: "country", name: "나라", kind: "text" }, { k: "city", name: "도시", kind: "text" },
            { k: "big", name: "큰 회사·빠른 길", kind: "text", wide: true }, { k: "local", name: "현지·싼 길", kind: "text", wide: true }, { k: "src", name: "출처", kind: "text", wide: true }]} />
      </fieldset>
      <Rest doc={doc} set={set} path={[]} known={["researchedAt", "net", "transport"]} />
    </div>
  );
}

/* ---------------- fx-world.json (읽기 전용 안내) ---------------- */
export function FxWorldForm({ doc }: P) {
  const o = isObj(doc) ? doc : {};
  const latest = isObj(o.latest) ? o.latest : {};
  const hist = isObj(o.history) ? o.history : {};
  const nCur = isObj(latest.krwPer) ? Object.keys(latest.krwPer).length : 0;
  const nHist = isObj(hist.byCur) ? Object.keys(hist.byCur).length : 0;
  return (
    <div className="ed-form">
      <AutoNote doc={doc} cmd="npm run fx:world" meta={["fetchedAt"]} />
      <fieldset>
        <legend>요약 (읽기 전용)</legend>
        <ul>
          <li>최신 환율: {String(latest.source ?? "미확인")} · 기준일 {String(latest.rateDate ?? "미확인")} · 통화 {nCur}개</li>
          <li>추이: {String(hist.source ?? "미확인")} · {String(hist.from ?? "?")} ~ {String(hist.to ?? "?")} · 통화 {nHist}개</li>
        </ul>
        <p className="ed-hint">이 파일은 스크립트가 통째로 다시 씁니다. 값을 손으로 고치지 말고 <code>npm run fx:world</code> 를 다시 실행하세요. 꼭 봐야 하면 전체 항목·원문 탭에서 볼 수 있습니다.</p>
      </fieldset>
    </div>
  );
}
