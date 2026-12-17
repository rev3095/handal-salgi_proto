// 해외 커뮤니티(#/community): 나라별 현지 사이트·커뮤니티(한국 서비스 제외), 대한민국에서 접속되는지, 현지어 검색어·문의 문장, 자동 번역 연결.
// 자료: docs/research/community-2026.json. 앱은 입력한 글을 저장·전송하지 않고, 번역 버튼을 누를 때만 번역 사이트로 넘긴다.
import { useState } from "react";
import cm from "../docs/research/community-2026.json";
import localJson from "../data/local.json";
import extras from "../docs/research/living-extras-2026.json";
import { countryKo, regions } from "./data";

type Kr = "ok" | "check" | "blocked";
interface Site { name: string; url: string; kind: string; read: string; contact: string; kr: Kr }
interface Cc { lang: string; gt: string; papago: string; messenger: string; keywords: string[]; sites: Site[] }
const data = cm.countries as unknown as Record<string, Cc>;
const phrases = cm.phrases as unknown as ({ ko: string } & Record<string, string>)[];
const CODES = Object.keys(data);
type Ch = { kind: string; name: string; url: string | null; how?: string };
const localRegions = (localJson as unknown as { regions: Record<string, { channels?: Ch[] }> }).regions;
/** 나라의 지역별 현지 사이트(local.json channels 중 kind=local, 주소 있는 것) */
export function cityLinks(cc: string): { id: string; name: string; links: Ch[] }[] {
  return regions.filter((r) => r.country === cc).map((r) => ({
    id: r.id,
    name: r.nameKo,
    links: (localRegions[r.id]?.channels ?? []).filter((c) => c.kind === "local" && !!c.url && !/naver|daum|kakao/.test(c.url!)),
  })).filter((x) => x.links.length > 0);
}
const fromHash = () => { const m = location.hash.match(/^#\/community\/([A-Z]{2})/); return m && CODES.includes(m[1]) ? m[1] : null; };

export const KR_LABEL: Record<Kr, string> = { ok: "한국에서 열림", check: "보안 확인 후 열림", blocked: "한국 접속 차단" };
export const gtUrl = (tl: string, text: string, sl = "ko") => `https://translate.google.com/?sl=${sl}&tl=${encodeURIComponent(tl)}&text=${encodeURIComponent(text)}&op=translate`;
export const papagoUrl = (tk: string, text: string, sk = "ko") => `https://papago.naver.com/?sk=${sk}&tk=${encodeURIComponent(tk)}&st=${encodeURIComponent(text)}`;

function Copy({ text }: { text: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button type="button" className="cm-copy" onClick={() => navigator.clipboard?.writeText(text).then(() => { setOk(true); setTimeout(() => setOk(false), 1500); })}>
      {ok ? "복사됨" : "복사"}
    </button>
  );
}

export function Community() {
  const [cc, setCc] = useState<string>(fromHash() ?? (CODES.includes("TH") ? "TH" : CODES[0]));
  const [mine, setMine] = useState("");
  const c = data[cc];
  return (
    <div className="stack">
      <div className="hero">
        <p className="kicker">LOCAL COMMUNITY · 해외 커뮤니티</p>
        <h1>현지 사이트에서 직접 찾고, 현지어로 물어보기</h1>
        <p>한국 서비스가 아니라 그 나라 사람들이 쓰는 매물 사이트·게시판·메신저입니다. 한국에서 들어가지는지 직접 확인했고, 집주인에게 보낼 현지어 문장과 번역 연결을 붙였습니다.</p>
      </div>

      <div className="chips" role="tablist" aria-label="나라">
        {CODES.map((k) => (
          <button key={k} type="button" role="tab" aria-selected={k === cc} className={k === cc ? "on" : ""} onClick={() => setCc(k)}>{countryKo(k)}</button>
        ))}
      </div>

      <section className="card">
        <h2>{countryKo(cc)} 현지 사이트·커뮤니티</h2>
        <p className="sub">언어 {c.lang} · 집주인 연락은 주로 <b>{c.messenger}</b> · 한국 접속 확인 {cm.krCheck.date} ({cm.krCheck.how})</p>
        <div className="cm-sites">
          {c.sites.map((s) => (
            <article key={s.name} className={`cm-site kr-${s.kr}`}>
              <div className="cm-site-head">
                <a href={s.url} target="_blank" rel="noreferrer noopener"><b>{s.name}</b> ↗</a>
                <span className={`cm-kr kr-${s.kr}`}>{KR_LABEL[s.kr]}</span>
              </div>
              <p className="cm-kind">{s.kind}</p>
              <dl>
                <dt>열람</dt><dd>{s.read}</dd>
                <dt>연락</dt><dd>{s.contact}</dd>
              </dl>
            </article>
          ))}
        </div>
      </section>

      {cityLinks(cc).length > 0 && (
        <section className="card">
          <h2>도시별 현지 바로가기</h2>
          <p className="sub">조사 때 실제로 쓴 현지 사이트·게시판·매체를 도시별로 모았습니다. 링크는 그 도시 목록이나 글로 바로 갑니다.</p>
          <div className="cm-city">
            {cityLinks(cc).map((x) => (
              <details key={x.id}>
                <summary><b>{x.name}</b> · {x.links.length}곳</summary>
                <ul>
                  {x.links.map((l) => <li key={l.name}><a href={l.url!} target="_blank" rel="noreferrer noopener">{l.name} ↗</a>{l.how && <span className="fxa-how">{l.how}</span>}</li>)}
                </ul>
              </details>
            ))}
          </div>
        </section>
      )}

      {(extras.rows as Record<string, { city: string; item: string; value: string; src: string | null; conf: string | null; note: string }[]>)[cc] && (
        <section className="card">
          <h2>현지 헬스장·교통·현금</h2>
          <p className="sub">현지 공식·현지 매체 기준 · {extras.date} 확인. 신뢰도: 높음=공식 페이지 본문, 중간=공식·현지 언론 요약, 낮음=사용자 평균·홍보 페이지. 월 교통비는 하루 2회×30일로 계산한 값입니다.</p>
          <table className="fxa-t">
            <tbody>
              {(extras.rows as Record<string, { city: string; item: string; value: string; src: string | null; conf: string | null; note: string }[]>)[cc].map((r) => (
                <tr key={r.city + r.item}>
                  <td>{r.city} · {r.item}<span className="fxa-how">{r.note}{r.conf && ` · 신뢰도 ${({ high: "높음", mid: "중간", low: "낮음" } as Record<string, string>)[r.conf]}`}</span></td>
                  <td className="num">{r.src ? <a href={r.src} target="_blank" rel="noreferrer noopener">{r.value}</a> : r.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      <section className="card">
        <h2>현지어 검색어</h2>
        <p className="sub">사이트 검색창에 그대로 붙여 넣으세요. 한국어로 검색하면 거의 안 나옵니다.</p>
        <ul className="cm-kw">
          {c.keywords.map((k) => <li key={k}><span lang={c.gt}>{k}</span> <Copy text={k.replace(/\s*\(.*\)$/, "")} /></li>)}
        </ul>
      </section>

      <section className="card">
        <h2>집주인에게 보낼 문장</h2>
        <p className="sub">복사해서 {c.messenger}로 보내세요. 앱이 쓴 문장이라 원어민 검수 전입니다. 보내기 전에 '번역 확인'으로 뜻을 한 번 더 보세요.{cc === "TH" && " 태국어 문장 끝의 ครับ은 남성형입니다. 여성은 ค่ะ(물음은 คะ)로 바꾸세요."}</p>
        <ol className="cm-ph">
          {phrases.map((p) => {
            const t = p[cc];
            return (
              <li key={p.ko}>
                <p className="cm-ko">{p.ko}</p>
                <p className="cm-local" lang={c.gt}>{t}</p>
                <div className="cm-btns">
                  <Copy text={t} />
                  <a href={gtUrl("ko", t, c.gt)} target="_blank" rel="noreferrer noopener">번역 확인(구글) ↗</a>
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="card">
        <h2>내가 쓴 말을 {c.lang}로</h2>
        <p className="sub">한국어로 적고 버튼을 누르면 번역 사이트가 열립니다. 앱은 이 글을 저장하거나 보내지 않습니다. 개인정보(여권 번호·계좌)는 적지 마세요.</p>
        <textarea className="cm-in" rows={3} value={mine} onChange={(e) => setMine(e.target.value)} placeholder="예: 12월 1일에 입주하고 싶어요. 방 사진을 더 보내 주실 수 있나요?" />
        <div className="cm-btns">
          <a className={mine ? "btn" : "btn disabled"} aria-disabled={!mine} href={mine ? gtUrl(c.gt, mine) : undefined} target="_blank" rel="noreferrer noopener">구글 번역으로 ↗</a>
          <a className={mine ? "btn" : "btn disabled"} aria-disabled={!mine} href={mine ? papagoUrl(c.papago, mine) : undefined} target="_blank" rel="noreferrer noopener">파파고로 ↗</a>
        </div>
      </section>

      <section className="card">
        <h2>대한민국에서 들어가고 소통하는 법</h2>
        <ol className="cm-how">
          <li><b>사이트는 그냥 열립니다.</b> 위 표의 '한국에서 열림'은 {cm.krCheck.date}에 한국 IP로 직접 열어 본 결과입니다. 가입 없이 매물·글을 읽을 수 있는 곳이 대부분입니다.</li>
          <li><b>'보안 확인 후 열림'</b>은 Cloudflare 확인 화면이 먼저 뜨는 곳입니다. 화면 안내대로 사람임을 확인하면 들어가집니다.</li>
          <li><b>'한국 접속 차단'</b>(인도네시아 Lamudi)은 한국에서 열리지 않습니다. 같은 나라의 Mamikos·OLX처럼 열리는 사이트를 쓰세요.</li>
          <li><b>페이지 자동 번역:</b> PC 크롬·엣지에서 페이지 빈 곳을 오른쪽 클릭 → '한국어로 번역'. 휴대폰은 크롬 앱의 번역 메뉴나 구글 렌즈·파파고 이미지 번역으로 사진 속 글자도 읽을 수 있습니다.</li>
          <li><b>메신저:</b> {Object.entries(data).map(([k, v]) => `${countryKo(k)} ${v.messenger}`).join(" · ")}. 가입 조건(한국 번호 사용 가능 여부)은 서비스마다 다르니 앱 가입 화면에서 확인하세요. 베트남 Zalo의 한국 번호 가입은 미확인입니다.</li>
          <li><b>글쓰기·문의는 가입이 필요한 곳이 많습니다.</b> 일본 ジモティー는 회원 가입 뒤 메시지, 태국 Pantip은 회원 인증 뒤 글쓰기입니다. 현지 전화번호를 요구하면 도착해서 현지 SIM을 산 뒤 연락하세요.</li>
          <li><b>안전:</b> 방을 보기 전에 보증금을 보내지 마세요. 영상통화로 실물과 주소를 확인하고, 여권 사진은 계약 직전에만 보내세요.</li>
        </ol>
      </section>
    </div>
  );
}
