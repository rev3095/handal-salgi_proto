// regions.json: 지역 목록 → 지역별 양식. 양식에 없는 키는 아래 '나머지 항목'에서 트리로 고칩니다.
import { useMemo, useState } from "react";
import { blankLike, isObj, setIn, type J, type JObj } from "../json";
import { Fld, RangeFld, type Opt } from "../fields";
import { JsonTree } from "../JsonTree";

const KNOWN = new Set(["id", "zone", "nameKo", "nameEn", "country", "area", "lat", "lon", "numbeoSlug", "airport", "airbnbPlace", "cityClass", "beachLevel", "localListing", "numbeo", "airbnb", "lodging", "summary", "pros", "cons", "localRent", "entryFees"]);

export function RegionsForm({ doc, set, countries }: { doc: J; set: (d: J) => void; countries: JObj | null }) {
  const list = Array.isArray(doc) ? doc : [];
  const [sel, setSel] = useState(0);
  const [q, setQ] = useState("");
  const i = Math.min(sel, list.length - 1);
  const r = list[i];
  const countryOpts: Opt[] = useMemo(
    () => (countries ? Object.entries(countries).filter(([k]) => !k.startsWith("_")).map(([k, c]) => ({ value: k, label: `${k} ${isObj(c) ? c.nameKo ?? "" : ""}` })) : []),
    [countries],
  );
  if (!Array.isArray(doc)) return <p className="ed-warn">regions.json 이 목록(배열)이 아니라 양식을 쓸 수 없습니다. 원문 탭에서 고치세요.</p>;

  const add = () => {
    const id = prompt("새 지역 id (영문 소문자-하이픈, 예: hoi-an)");
    if (!id) return;
    if (list.some((x) => isObj(x) && x.id === id)) return alert("이미 있는 id 입니다.");
    const blank = blankLike(list[list.length - 1]) as JObj;
    const fresh: JObj = { ...blank, id, airbnb: { ...(blank.airbnb as JObj), listings: [] }, pros: [], cons: [], localRent: [] };
    set([...list, fresh]);
    setSel(list.length);
    alert("빈 지역을 추가했습니다. 숫자 칸은 모두 미확인(null)입니다.\nflights.json, gyms.json, climate.json 에도 같은 id 항목이 있어야 점검을 통과합니다.");
  };
  const remove = () => {
    if (!isObj(r)) return;
    if (!confirm(`'${r.nameKo ?? r.id}' 지역을 목록에서 지울까요? (저장해야 반영되고, 저장 전 백업이 남습니다)`)) return;
    set(list.filter((_, j) => j !== i));
    setSel(Math.max(0, i - 1));
  };

  const p = (...k: (string | number)[]) => [i, ...k];
  const country = isObj(r) ? String(r.country ?? "") : "";
  const zones = countries && isObj(countries[country]) && isObj((countries[country] as JObj).zones) ? ((countries[country] as JObj).zones as JObj) : {};
  const zoneOpts: Opt[] = Object.entries(zones).map(([k, v]) => ({ value: k, label: `${String(v)} (${k})` }));
  const rest = isObj(r) ? Object.fromEntries(Object.entries(r).filter(([k]) => !KNOWN.has(k))) : {};

  return (
    <div className="ed-split">
      <aside className="ed-pick">
        <input className="ed-in" placeholder="지역 찾기" value={q} onChange={(e) => setQ(e.target.value)} />
        <ul>
          {list.map((x, j) => {
            const o = isObj(x) ? x : {};
            const t = `${o.nameKo ?? ""} ${o.nameEn ?? ""} ${o.id ?? ""} ${o.country ?? ""}`;
            if (q && !t.toLowerCase().includes(q.toLowerCase())) return null;
            return (
              <li key={j}>
                <button type="button" className={j === i ? "on" : ""} onClick={() => setSel(j)}>
                  {String(o.nameKo ?? o.id ?? `${j + 1}번`)} <small>{String(o.country ?? "")}</small>
                </button>
              </li>
            );
          })}
        </ul>
        <button type="button" className="ed-add" onClick={add}>+ 지역 추가</button>
      </aside>
      {isObj(r) ? (
        <div className="ed-form">
          <div className="ed-form-head">
            <h2>{String(r.nameKo ?? r.id)}</h2>
            <button type="button" className="danger" onClick={remove}>이 지역 지우기</button>
          </div>
          <fieldset>
            <legend>기본</legend>
            <div className="ed-grid">
              <Fld doc={doc} set={set} path={p("id")} kind="text" hint="다른 파일(flights·gyms·climate·safety)이 이 id 로 연결됩니다" />
              <Fld doc={doc} set={set} path={p("nameKo")} kind="text" />
              <Fld doc={doc} set={set} path={p("nameEn")} kind="text" />
              <Fld doc={doc} set={set} path={p("country")} options={countryOpts} />
              <Fld doc={doc} set={set} path={p("zone")} options={zoneOpts} hint="countries.json 의 권역" />
              <Fld doc={doc} set={set} path={p("area")} kind="text" />
              <Fld doc={doc} set={set} path={p("lat")} kind="num" />
              <Fld doc={doc} set={set} path={p("lon")} kind="num" />
              <Fld doc={doc} set={set} path={p("airport")} kind="text" />
              <Fld doc={doc} set={set} path={p("cityClass")} options={[{ value: "big", label: "대도시" }, { value: "mid", label: "중간" }, { value: "small", label: "소도시" }]} />
              <Fld doc={doc} set={set} path={p("beachLevel")} options={[{ value: 0, label: "0 해변 없음" }, { value: 1, label: "1 가까움" }, { value: 2, label: "2 해변 도시" }]} />
              <Fld doc={doc} set={set} path={p("numbeoSlug")} kind="text" />
              <Fld doc={doc} set={set} path={p("airbnbPlace")} kind="text" />
              <Fld doc={doc} set={set} path={p("localListing", "site")} name="현지 매물 사이트 이름" kind="text" />
              <Fld doc={doc} set={set} path={p("localListing", "url")} name="현지 매물 사이트 주소" kind="text" />
            </div>
          </fieldset>
          <fieldset>
            <legend>물가 · 출처 Numbeo(numbeo-col) · 현지 통화</legend>
            <p className="ed-hint">숫자를 새로 옮겼다면 조사 날짜와 표본 수도 같이 고치세요. 모르는 값은 비워 두면 미확인(null)입니다. 0 을 넣지 마세요.</p>
            <div className="ed-grid">
              <Fld doc={doc} set={set} path={p("numbeo", "date")} kind="text" hint="YYYY-MM-DD" />
              <Fld doc={doc} set={set} path={p("numbeo", "n")} kind="num" />
              <Fld doc={doc} set={set} path={p("numbeo", "nNote")} kind="text" />
              <Fld doc={doc} set={set} path={p("numbeo", "rentCenter")} kind="num" />
              <Fld doc={doc} set={set} path={p("numbeo", "rentOutside")} kind="num" />
              <Fld doc={doc} set={set} path={p("numbeo", "meal")} kind="num" />
              <Fld doc={doc} set={set} path={p("numbeo", "gym")} kind="num" />
              <RangeFld doc={doc} set={set} path={p("numbeo", "gymRange")} />
              <Fld doc={doc} set={set} path={p("numbeo", "chickenKrw")} kind="num" />
            </div>
          </fieldset>
          <fieldset>
            <legend>숙소 · 출처 에어비앤비 검색(airbnb-search) · 만원/월</legend>
            <p className="ed-hint">조사 날짜는 sources.json 의 collectedAt 을 씁니다.</p>
            <div className="ed-grid">
              <Fld doc={doc} set={set} path={p("airbnb", "low")} kind="num" />
              <Fld doc={doc} set={set} path={p("airbnb", "median")} kind="num" hint="필수(점검 대상)" />
              <Fld doc={doc} set={set} path={p("airbnb", "high")} kind="num" />
              <Fld doc={doc} set={set} path={p("airbnb", "n")} kind="num" />
              <Fld doc={doc} set={set} path={p("airbnb", "nNote")} kind="text" />
              <Fld doc={doc} set={set} path={p("lodging", "reviewedBudget")} kind="bool" />
              <Fld doc={doc} set={set} path={p("lodging", "monthlyDirect")} kind="bool" />
              <Fld doc={doc} set={set} path={p("lodging", "supplyHigh")} kind="bool" />
            </div>
            <JsonTree value={(r.airbnb as JObj)?.listings ?? []} name="listings" depth={2} onChange={(v) => set(setIn(doc, p("airbnb", "listings"), v))} />
          </fieldset>
          <fieldset>
            <legend>소개 문구</legend>
            <Fld doc={doc} set={set} path={p("summary")} kind="text" multiline />
            <JsonTree value={r.pros ?? []} name="pros" depth={2} onChange={(v) => set(setIn(doc, p("pros"), v))} />
            <JsonTree value={r.cons ?? []} name="cons" depth={2} onChange={(v) => set(setIn(doc, p("cons"), v))} />
          </fieldset>
          <fieldset>
            <legend>현지 월세 정보 · 입국 비용 (항목마다 출처 id·날짜)</legend>
            <JsonTree value={r.localRent ?? []} name="localRent" depth={2} onChange={(v) => set(setIn(doc, p("localRent"), v))} />
            <JsonTree value={r.entryFees ?? []} name="entryFees" depth={2} onChange={(v) => set(setIn(doc, p("entryFees"), Array.isArray(v) && v.length ? v : undefined))} />
          </fieldset>
          {Object.keys(rest).length > 0 && (
            <fieldset>
              <legend>나머지 항목</legend>
              <JsonTree value={rest} onChange={(v) => set(setIn(doc, [i], { ...r, ...(v as JObj) }))} />
            </fieldset>
          )}
        </div>
      ) : (
        <p>지역이 없습니다.</p>
      )}
    </div>
  );
}
