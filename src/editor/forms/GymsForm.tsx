// gyms.json: PT 찾는 법(공통)과 지역별 헬스장 목록·PT 요금. 금액은 그 나라 통화.
import { isObj, type J, type JObj } from "../json";
import { Fld } from "../fields";
import { ObjList, RegionSplit, Rest, Specs, StrList, regionKeys, useRefs, type Spec } from "./common";

const FLAG = [{ value: "conflict", label: "자료끼리 어긋남" }, { value: "stale", label: "오래된 자료" }];
const PT_STATUS = [
  { value: "official", label: "공식 요금표 (official)" },
  { value: "guide", label: "안내 자료 (guide)" },
  { value: "included", label: "회비에 코칭 포함 (included)" },
  { value: "onsite", label: "현장 확인 필요 (onsite)" },
  { value: "unknown", label: "모름 (unknown)" },
];
const GYM: Spec[] = [
  { k: "name", kind: "text" }, { k: "area", name: "위치", kind: "text" },
  { k: "monthly", name: "월 회비", kind: "num" }, { k: "monthlyRange", name: "월 회비 범위", range: true }, { k: "dayPass", name: "일일권(범위)", range: true },
  { k: "heavy", name: "중량 기구 충분", kind: "bool" }, { k: "src", src: true }, { k: "date", kind: "text" }, { k: "n", kind: "num" },
  { k: "flag", options: FLAG }, { k: "url", kind: "text" }, { k: "equip", name: "기구·특징", kind: "text", wide: true },
];
const REGION_KNOWN = ["listSrc", "listDate", "listDateLabel", "listN", "listNote", "gyms", "pt", "notes"];
const PT_KNOWN = ["status", "perSession", "est", "estNote", "includedMonthly", "packs", "src", "src2", "date", "dateLabel", "n", "flag", "flagNote", "url"];

export function GymsForm({ doc, set }: { doc: J; set: (d: J) => void }) {
  const { regionNames } = useRefs();
  if (!isObj(doc)) return <p className="ed-warn">gyms.json 이 묶음(객체)이 아닙니다.</p>;
  const keys = regionKeys(doc.regions, regionNames);
  return (
    <div className="ed-form">
      <fieldset>
        <legend>공통</legend>
        <Fld doc={doc} set={set} path={["note"]} name="파일 설명" kind="text" multiline />
        <h4>PT 찾는 법 (화면에 순서대로 나옴)</h4>
        <StrList doc={doc} set={set} path={["howToFindPt"]} />
      </fieldset>
      <h3>지역별 헬스장 {keys.length}곳</h3>
      <RegionSplit keys={keys}>
        {(id) => <Region doc={doc} set={set} id={id} />}
      </RegionSplit>
    </div>
  );
}

function Region({ doc, set, id }: { doc: J; set: (d: J) => void; id: string }) {
  const r = isObj(doc) && isObj(doc.regions) && isObj((doc.regions as JObj)[id]) ? ((doc.regions as JObj)[id] as JObj) : null;
  if (!r) return <p>항목이 없습니다.</p>;
  const P = (...k: (string | number)[]) => ["regions", id, ...k];
  return (
    <>
      <fieldset>
        <legend>목록 출처</legend>
        <Specs doc={doc} set={set} base={P()} specs={[
          { k: "listSrc", name: "목록 출처 id", ids: true }, { k: "listDate", name: "목록 조사 날짜", kind: "text" }, { k: "listDateLabel", name: "날짜 표시 문구", kind: "text" },
          { k: "listN", name: "목록 표본 수", kind: "num" }, { k: "listNote", name: "목록 설명", kind: "text", multiline: true },
        ]} />
      </fieldset>
      <fieldset>
        <legend>헬스장 · 금액은 현지 통화, 모르면 비움</legend>
        <ObjList doc={doc} set={set} path={P("gyms")} specs={GYM} title={(o) => String(o.name ?? "")}
          blank={{ name: "", area: "", dayPass: null, monthly: null, equip: "", heavy: false }} />
      </fieldset>
      <fieldset>
        <legend>PT 요금 · 계산에 쓰는 값은 est(1회 추정가)</legend>
        <Specs doc={doc} set={set} base={P("pt")} specs={[
          { k: "status", name: "자료 상태", options: PT_STATUS }, { k: "perSession", name: "1회 요금 범위", range: true }, { k: "est", name: "1회 추정가", kind: "num" },
          { k: "includedMonthly", name: "코칭 포함 월 회비", kind: "num" }, { k: "src", src: true }, { k: "src2", name: "출처 id 2", src: true },
          { k: "date", kind: "text" }, { k: "dateLabel", name: "날짜 표시 문구", kind: "text" }, { k: "n", kind: "num" },
          { k: "flag", options: FLAG }, { k: "url", kind: "text" }, { k: "flagNote", name: "표시 설명", kind: "text" },
          { k: "estNote", name: "추정 근거", kind: "text", multiline: true }, { k: "packs", name: "회수권 정보", kind: "text", multiline: true },
        ]} />
        <Rest doc={doc} set={set} path={P("pt")} known={PT_KNOWN} />
      </fieldset>
      <fieldset>
        <legend>메모</legend>
        <StrList doc={doc} set={set} path={P("notes")} />
      </fieldset>
      <Rest doc={doc} set={set} path={P()} known={REGION_KNOWN} />
    </>
  );
}
