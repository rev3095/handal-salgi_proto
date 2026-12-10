// entry.json: 나라별 입국 절차(비자·입국 신고·순서·주의·통신·교통)와 공통 준비 목록(병역·준비물·출국·도착 후·귀국).
import { useState } from "react";
import { getIn, isObj, setIn, type J, type JObj } from "../json";
import { Fld } from "../fields";
import { ObjList, Rest, Specs, StrList, type Spec } from "./common";

const FLAG = [{ value: "conflict", label: "자료끼리 어긋남" }, { value: "stale", label: "오래된 자료" }];
const STEP: Spec[] = [{ k: "t", name: "단계 이름", kind: "text" }, { k: "d", name: "설명", kind: "text", multiline: true }];
const COUNTRY_KNOWN = ["nameKo", "currency", "currencyKo", "embassyCheck", "visa", "arrivalForm", "steps", "cautions", "telecom", "transport"];

export function EntryForm({ doc, set }: { doc: J; set: (d: J) => void }) {
  const countries = isObj(doc) && isObj(doc.countries) ? (doc.countries as JObj) : {};
  const codes = Object.keys(countries);
  const [sel, setSel] = useState(codes[0] ?? "common");
  if (!isObj(doc)) return <p className="ed-warn">entry.json 이 묶음(객체)이 아닙니다.</p>;
  const c = sel !== "common" && isObj(countries[sel]) ? (countries[sel] as JObj) : null;
  const P = (...k: string[]) => ["countries", sel, ...k];
  return (
    <div className="ed-form">
      <div className="ed-tabs small">
        {codes.map((k) => (
          <button type="button" key={k} className={k === sel ? "on" : ""} onClick={() => setSel(k)}>
            {k} {isObj(countries[k]) ? String((countries[k] as JObj).nameKo ?? "") : ""}
          </button>
        ))}
        <button type="button" className={sel === "common" ? "on" : ""} onClick={() => setSel("common")}>공통 준비 목록</button>
      </div>
      <p className="ed-hint">나라를 새로 만들 때는 countries.json 에서 먼저 나라를 추가하고, 이 파일의 countries 에도 같은 코드로 입국 절차를 넣어야 점검을 통과합니다(트리 탭에서 다른 나라를 복사해 고치는 편이 쉽습니다).</p>
      {c && (
        <>
          <fieldset>
            <legend>기본</legend>
            <Specs doc={doc} set={set} base={P()} specs={[
              { k: "nameKo", kind: "text" }, { k: "currency", kind: "text" }, { k: "currencyKo", kind: "text" },
              { k: "embassyCheck", name: "공식 확인처(대사관·이민국)", kind: "text", wide: true },
            ]} />
          </fieldset>
          <fieldset>
            <legend>비자 · 앱의 '입국' 칸과 체류 일수 경고에 씀</legend>
            <Specs doc={doc} set={set} base={P("visa")} specs={[
              { k: "freeDays", name: "무비자 일수", kind: "num" }, { k: "freeLabel", name: "무비자 표시 문구", kind: "text" },
              { k: "status", name: "자료 상태(예: 공식 확인)", kind: "text" }, { k: "src", src: true }, { k: "date", kind: "text", hint: "YYYY-MM-DD" },
              { k: "n", kind: "num" }, { k: "nNote", kind: "text" },
              { k: "flag", name: "표시(어긋남 등)", options: FLAG }, { k: "flagNote", name: "표시 설명", kind: "text" },
              { k: "text", name: "설명", kind: "text", multiline: true },
            ]} />
            <Rest doc={doc} set={set} path={P("visa")} known={["freeDays", "freeLabel", "status", "src", "date", "n", "nNote", "flag", "flagNote", "text"]} />
          </fieldset>
          <fieldset>
            <legend>사전 입국 신고</legend>
            <Specs doc={doc} set={set} base={P("arrivalForm")} specs={[
              { k: "name", kind: "text" }, { k: "url", kind: "text", hint: "https:// 공식 주소" }, { k: "fee", kind: "num", hint: "현지 통화, 무료면 0" },
              { k: "when", name: "언제 등록", kind: "text" }, { k: "src", src: true }, { k: "srcDate", name: "출처 날짜", kind: "text" },
              { k: "officialSrc", name: "공식 출처 id", src: true }, { k: "note", kind: "text", multiline: true },
            ]} />
          </fieldset>
          <fieldset>
            <legend>입국 순서</legend>
            <ObjList doc={doc} set={set} path={P("steps")} specs={STEP} blank={{ t: "", d: "" }} title={(o) => String(o.t ?? "")} />
          </fieldset>
          <fieldset>
            <legend>주의할 점 (항목마다 출처 id)</legend>
            <ObjList doc={doc} set={set} path={P("cautions")} specs={[{ k: "text", name: "문장", kind: "text", multiline: true }, { k: "src", src: true }]} blank={{ text: "", src: "editorial" }} />
          </fieldset>
          <fieldset>
            <legend>통신 · 교통</legend>
            <Specs doc={doc} set={set} base={P("telecom")} specs={[{ k: "price", name: "통신 요금", kind: "num", hint: "모르면 비움" }, { k: "text", name: "통신 안내", kind: "text", multiline: true }]} />
            <Specs doc={doc} set={set} base={P("transport")} specs={[{ k: "price", name: "교통 요금", kind: "num", hint: "모르면 비움" }, { k: "text", name: "교통 안내", kind: "text", multiline: true }]} />
          </fieldset>
          <Rest doc={doc} set={set} path={P()} known={COUNTRY_KNOWN} />
        </>
      )}
      {sel === "common" && (
        <>
          <p className="ed-hint">문장 안의 <code>{"{arrivalForm}"}</code> 은 화면에서 그 나라 입국 신고 이름으로 바뀝니다.</p>
          <fieldset>
            <legend>병역·예비군</legend>
            <SrcLine doc={doc} set={set} base={["military"]} />
            <StrList doc={doc} set={set} path={["military", "items"]} />
          </fieldset>
          <Groups doc={doc} set={set} k="checklist" title="준비물 목록" />
          <Steps doc={doc} set={set} k="departure" title="출국 순서" />
          <Groups doc={doc} set={set} k="afterArrival" title="도착 후 할 일" />
          <Steps doc={doc} set={set} k="returnHome" title="귀국 준비" />
        </>
      )}
    </div>
  );
}

function SrcLine({ doc, set, base }: { doc: J; set: (d: J) => void; base: string[] }) {
  const hasNote = getIn(doc, [...base, "note"]) !== undefined;
  return <Specs doc={doc} set={set} base={base} specs={[{ k: "src", src: true }, ...(hasNote ? [{ k: "note", name: "설명", kind: "text" as const, multiline: true }] : [])]} />;
}

function Steps({ doc, set, k, title }: { doc: J; set: (d: J) => void; k: string; title: string }) {
  return (
    <fieldset>
      <legend>{title}</legend>
      <SrcLine doc={doc} set={set} base={[k]} />
      <ObjList doc={doc} set={set} path={[k, "steps"]} specs={STEP} blank={{ t: "", d: "" }} title={(o) => String(o.t ?? "")} />
    </fieldset>
  );
}

function Groups({ doc, set, k, title }: { doc: J; set: (d: J) => void; k: string; title: string }) {
  const groups = getIn(doc, [k, "groups"]);
  const list = Array.isArray(groups) ? groups : [];
  return (
    <fieldset>
      <legend>{title}</legend>
      <SrcLine doc={doc} set={set} base={[k]} />
      {list.map((_, i) => (
        <fieldset key={i}>
          <legend>묶음 {i + 1}</legend>
          <Fld doc={doc} set={set} path={[k, "groups", i, "title"]} name="묶음 제목" kind="text" />
          <StrList doc={doc} set={set} path={[k, "groups", i, "items"]} />
          <button type="button" className="danger" onClick={() => confirm(`묶음 ${i + 1}을(를) 지울까요?`) && set(setIn(doc, [k, "groups"], list.filter((_, j) => j !== i)))}>묶음 지우기</button>
        </fieldset>
      ))}
      <button type="button" className="ed-add" onClick={() => set(setIn(doc, [k, "groups"], [...list, { title: "새 묶음", items: [] }]))}>+ 묶음 추가</button>
    </fieldset>
  );
}
