// countries.json: 나라를 골라 그 나라 설정을 고칩니다(통화, 권역, 비자 단계, 링크).
import { useState } from "react";
import { isObj, setIn, type J, type JObj } from "../json";
import { Fld } from "../fields";
import { JsonTree } from "../JsonTree";

const KNOWN = new Set(["nameKo", "currency", "currencyKo", "zones", "visa", "returnTicketNote", "gymSearchLocal", "links"]);

export function CountriesForm({ doc, set }: { doc: J; set: (d: J) => void }) {
  const codes = isObj(doc) ? Object.keys(doc).filter((k) => !k.startsWith("_")) : [];
  const [code, setCode] = useState(codes[0] ?? "");
  if (!isObj(doc)) return <p className="ed-warn">countries.json 이 묶음(객체)이 아닙니다.</p>;
  const c = isObj(doc[code]) ? (doc[code] as JObj) : null;
  const add = () => {
    const k = prompt("새 나라 코드(영문 대문자 2자리, 예: KH)")?.trim().toUpperCase();
    if (!k) return;
    if (k in doc) return alert("이미 있는 코드입니다.");
    set({ ...doc, [k]: { nameKo: "", zones: {}, currency: "", currencyKo: "", visa: { tiers: [{ untilDay: null, score: null, fee: null, text: "" }] }, returnTicketNote: "", gymSearchLocal: "", links: { esim: { label: "", url: "" }, rideHail: { label: "", url: "" } } } });
    setCode(k);
    alert("빈 나라 설정을 추가했습니다. entry.json 의 countries 와 fx.json 환율도 있어야 점검을 통과합니다.");
  };
  const notes = Object.entries(doc).filter(([k]) => k.startsWith("_"));
  const p = (...k: string[]) => [code, ...k];
  const rest = c ? Object.fromEntries(Object.entries(c).filter(([k]) => !KNOWN.has(k))) : {};
  return (
    <div className="ed-form">
      {notes.map(([k, v]) => <p className="ed-hint" key={k}>{String(v)}</p>)}
      <div className="ed-tabs small">
        {codes.map((k) => (
          <button type="button" key={k} className={k === code ? "on" : ""} onClick={() => setCode(k)}>
            {k} {isObj(doc[k]) ? String((doc[k] as JObj).nameKo ?? "") : ""}
          </button>
        ))}
        <button type="button" className="ed-add" onClick={add}>+ 나라 추가</button>
      </div>
      {c && (
        <>
          <fieldset>
            <legend>기본</legend>
            <div className="ed-grid">
              <Fld doc={doc} set={set} path={p("nameKo")} kind="text" />
              <Fld doc={doc} set={set} path={p("currency")} kind="text" hint="fx.json 의 krwPer 에 같은 코드가 있어야 함" />
              <Fld doc={doc} set={set} path={p("currencyKo")} kind="text" />
              <Fld doc={doc} set={set} path={p("gymSearchLocal")} kind="text" />
            </div>
            <Fld doc={doc} set={set} path={p("returnTicketNote")} kind="text" multiline />
          </fieldset>
          <fieldset>
            <legend>권역 (id → 이름) · regions.json 의 zone 이 이 id 를 씁니다</legend>
            <JsonTree value={c.zones ?? {}} onChange={(v) => set(setIn(doc, p("zones"), v))} />
          </fieldset>
          <fieldset>
            <legend>비자 단계 · 체류일수가 untilDay 이하인 첫 단계를 씀, 마지막 단계는 untilDay 비움 · fee 는 현지 통화</legend>
            <JsonTree value={c.visa ?? {}} onChange={(v) => set(setIn(doc, p("visa"), v))} />
          </fieldset>
          <fieldset>
            <legend>링크</legend>
            <div className="ed-grid">
              {["esim", "rideHail"].map((k) => (
                <div key={k} className="ed-pair">
                  <Fld doc={doc} set={set} path={p("links", k, "label")} name={`${k === "esim" ? "eSIM" : "차량 호출"} 이름`} kind="text" />
                  <Fld doc={doc} set={set} path={p("links", k, "url")} name={`${k === "esim" ? "eSIM" : "차량 호출"} 주소`} kind="text" hint="https:// 로 시작" />
                </div>
              ))}
            </div>
          </fieldset>
          {Object.keys(rest).length > 0 && (
            <fieldset>
              <legend>나머지 항목</legend>
              <JsonTree value={rest} onChange={(v) => set(setIn(doc, [code], { ...c, ...(v as JObj) }))} />
            </fieldset>
          )}
        </>
      )}
    </div>
  );
}
