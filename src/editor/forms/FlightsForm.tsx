// flights.json: 조사 조건(날짜·출발 공항)과 지역별 항공 경로(최저가·대안·경유·지상 이동·팁).
import { isObj, type J, type JObj } from "../json";
import { ObjList, Optional, RegionSplit, Rest, Specs, StrList, regionKeys, useRefs } from "./common";

const ACCESS = [
  { value: "direct", label: "직항 (direct)" },
  { value: "connect", label: "연결 발권 (connect)" },
  { value: "separate", label: "별도 발권 (separate) · via 필요" },
  { value: "direct-bus", label: "직항 + 버스 (direct-bus)" },
];
const ROUTE_KNOWN = ["dest", "access", "cheapest", "alts", "ground", "tips", "via"];

export function FlightsForm({ doc, set }: { doc: J; set: (d: J) => void }) {
  const { regionNames } = useRefs();
  if (!isObj(doc)) return <p className="ed-warn">flights.json 이 묶음(객체)이 아닙니다.</p>;
  const keys = regionKeys(doc.routes, regionNames);
  return (
    <div className="ed-form">
      <fieldset>
        <legend>조사 조건 · 모든 요금은 이 날짜·조건으로 검색한 원화 왕복 최저가</legend>
        <Specs doc={doc} set={set} base={[]} specs={[
          { k: "source", src: true }, { k: "date", kind: "text", hint: "YYYY-MM-DD, 검색한 날" },
          { k: "origin", kind: "text" }, { k: "out", kind: "text", hint: "YYYY-MM-DD" }, { k: "back", kind: "text", hint: "YYYY-MM-DD" },
          { k: "note", kind: "text", multiline: true },
        ]} />
      </fieldset>
      <fieldset>
        <legend>출발 공항 목록 · 자료가 없는 공항은 화면에서 '미확인'</legend>
        <ObjList doc={doc} set={set} path={["origins"]} blank={{ code: "", name: "", hasData: false }} title={(o) => String(o.name ?? o.code ?? "")}
          specs={[{ k: "code", name: "공항 코드", kind: "text" }, { k: "name", kind: "text" }, { k: "hasData", name: "요금 자료 있음", kind: "bool" }]} />
      </fieldset>
      <h3>지역별 경로 {keys.length}곳</h3>
      <RegionSplit keys={keys}>
        {(id) => <Route doc={doc} set={set} id={id} />}
      </RegionSplit>
    </div>
  );
}

function Route({ doc, set, id }: { doc: J; set: (d: J) => void; id: string }) {
  const r = isObj(doc) && isObj(doc.routes) && isObj((doc.routes as JObj)[id]) ? ((doc.routes as JObj)[id] as JObj) : null;
  if (!r) return <p>경로가 없습니다.</p>;
  const P = (...k: (string | number)[]) => ["routes", id, ...k];
  return (
    <>
      <fieldset>
        <legend>경로 · 원화</legend>
        <Specs doc={doc} set={set} base={P()} specs={[{ k: "dest", kind: "text", hint: "도착 공항 코드" }, { k: "access", options: ACCESS }]} />
        <Specs doc={doc} set={set} base={P("cheapest")} specs={[{ k: "price", name: "최저가(원)", kind: "num" }, { k: "route", name: "최저가 경로", kind: "text", wide: true }]} />
      </fieldset>
      <fieldset>
        <legend>다른 선택지</legend>
        <ObjList doc={doc} set={set} path={P("alts")} blank={{ price: null, route: "" }} specs={[{ k: "price", name: "가격(원)", kind: "num" }, { k: "route", name: "경로", kind: "text", wide: true }]} />
      </fieldset>
      <Optional doc={doc} set={set} path={P("via")} blank={{ intl: "", domestic: "", domesticNote: "" }} title="경유 공항 (별도 발권일 때 필수)">
        <Specs doc={doc} set={set} base={P("via")} specs={[{ k: "intl", name: "국제선 도착 공항", kind: "text" }, { k: "domestic", name: "국내선 출발 공항", kind: "text" }, { k: "domesticNote", name: "국내선 안내", kind: "text" }]} />
      </Optional>
      <Optional doc={doc} set={set} path={P("ground")} blank={{ label: "", currency: "", oneWay: null, src: "search-summary", note: "" }} title="공항에서 지상 이동">
        <Specs doc={doc} set={set} base={P("ground")} specs={[
          { k: "label", name: "이동 방법", kind: "text" }, { k: "currency", kind: "text" }, { k: "oneWay", name: "편도 요금 범위", range: true },
          { k: "src", src: true }, { k: "note", kind: "text", multiline: true },
        ]} />
      </Optional>
      <fieldset>
        <legend>팁</legend>
        <StrList doc={doc} set={set} path={P("tips")} />
      </fieldset>
      <Rest doc={doc} set={set} path={P()} known={ROUTE_KNOWN} />
    </>
  );
}
