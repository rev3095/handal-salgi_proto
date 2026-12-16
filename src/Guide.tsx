// 계약·거래 가이드: 나라별로 가격이 어떤 기준인지, 매물이 '있다'는 게 무슨 뜻인지, 어떻게 연락·결제·계약하는지, 무엇을 준비할지.
// 숫자는 data/local.json(지역 terms·channels·listings·localRent)과 출처 키가 붙은 문장만 쓴다. 모르면 '미확인'.
import { useState } from "react";
import localJson from "../data/local.json";
import { regions, countryKo, curOf, krwPerEff, factDatum, type Country } from "./data";
import { Cite, fmt } from "./ui";

type Rent = { median: number | null; n?: number | null; date?: string; src?: string; note?: string; currency: string; check?: string };
type Reg = {
  terms?: { deposit?: string; minStay?: string; utilities?: string; src?: string };
  channels?: { kind: string; name: string; url: string; how?: string; src?: string }[];
  listings?: { monthly: number | null; date?: string; check?: string; src?: string }[];
  localRent?: { studio?: Rent; room?: Rent };
};
const local = localJson as unknown as { regions: Record<string, Reg> };

type Line = { text: string; src: string | null };
type CG = { basis: Line[]; steps: Line[]; pay: Line[]; prep: Line[]; warn: Line[] };

/** 나라별 고정 안내. 문장마다 출처 키(data/sources.json)를 붙인다. 출처가 없으면 src: null → '미확인' */
export const GUIDE: Record<string, CG> = {
  JP: {
    basis: [
      { text: "먼슬리 맨션 가격은 월세가 아니라 30일 총액(일수×(임대료+광열비) + 청소비 1회)이다", src: "goodmonthly-faq" },
      { text: "レオパレス21 マンスリー는 30일~1년, 일괄 선불, 중개수수료·광열비 없음", src: "leopalace" },
    ],
    steps: [
      { text: "업체 사이트 문의 양식·전화로 공실 확인 → 신청 → 사진 신분증(여권) 제출 → 일괄 선불 → 定期借家 계약 → 열쇠 수령", src: "livemax-faq" },
      { text: "취소료가 있다(예: 리브맥스 60일 전 25,000엔, 7일 전 80%)", src: "livemax-faq" },
    ],
    pay: [{ text: "계좌이체·카드·편의점 결제(리브맥스). 업체마다 다르니 신청 전 확인", src: "livemax-faq" }],
    prep: [{ text: "여권(사진 신분증). 셰어하우스는 재류카드를 요구하는 곳이 많아 '여권만' 받는 곳을 골라야 함", src: "hitsuji" }],
    warn: [{ text: "일반 임대(장기 계약)는 한두 달 체류에 맞지 않는다. 먼슬리·셰어로 찾을 것", src: "goodmonthly-faq" }],
  },
  TH: {
    basis: [{ text: "월세 아파트 광고는 방값만 적는 경우가 많고 전기·수도는 단위당 별도(건물 전기 5~9바트/หน่วย)", src: "renthub-th" }],
    steps: [
      { text: "광고 전화·LINE으로 문의 → 방 보기 → 보증금(보통 1개월)+선불 1개월 → 계약서 → 집주인이 24시간 안에 TM30 신고", src: "legardy-tm30" },
      { text: "3실 이상 임대 사업자는 보증금+선불 3개월 이하, 퇴거 후 7일 안에 보증금 반환(สคบ. 2568 고시)", src: "prachachat-lease-2568" },
    ],
    pay: [{ text: "현장 현금 또는 태국 계좌이체(PromptPay)가 대부분. 카드 결제 가능 여부는 미확인", src: null }],
    prep: [
      { text: "여권·비자 면 사본(TM30 신고용)", src: "legardy-tm30" },
      { text: "질문 문구: 'ค่าไฟหน่วยละเท่าไหร่ / มิเตอร์การไฟฟ้าไหม'(전기 단가는? 전력청 미터인가?)", src: "renthub-th" },
      { text: "관광객 SIM은 최대 60일, 더 오래면 여권으로 일반 선불 SIM 등록", src: "true-tourist-sim" },
    ],
    warn: [
      { text: "30일 미만 콘도 임대는 호텔법 위반 소지. 월 단위 이상 계약으로", src: "legardy-hotel-act" },
      { text: "3실 이상 사업자는 전기·수도를 PEA·PWA 단가보다 비싸게 받으면 위법(신고 1166)", src: "thaipbs-verify-ocpb" },
    ],
  },
  PH: {
    basis: [{ text: "현지 매물은 1년 계약 기준 월세가 기본. 한두 달이면 'monthly'·'all-in'·'short stay' 표기 매물을 찾거나 웃돈을 감수", src: "dotproperty-cebu" }],
    steps: [
      { text: "매물의 필리핀 휴대폰 번호로 전화·문자 → 방 보기 → 선불·보증금 → 계약서. 후일자 수표(PDC)를 요구하는 곳도 있음", src: "phrentals-iloilo" },
      { text: "월 1만 페소 이하 방은 선불 최대 1개월·보증금 최대 2개월(RA 9653), 보증금은 이자와 함께 반환", src: "ra9653-lawphil" },
    ],
    pay: [{ text: "현장 현금이 흔함. GCash·계좌이체 가능 여부는 매물마다 다르고 이번 조사에서는 미확인", src: null }],
    prep: [
      { text: "관광객 SIM 등록: 여권·필리핀 주소 증빙·출국 항공권, 30일 뒤 자동 정지", src: "globe-sim-reg" },
      { text: "용어: BH(하숙), bedspacer(침대 한 칸), own CR(개인 화장실), submeter(방별 계량기)", src: "phrentals-iloilo" },
    ],
    warn: [{ text: "서브미터로 전력회사 단가보다 비싸게 받으면 위법이라는 해설이 있다. 단가를 먼저 물을 것", src: "visayan-electric-oct-2026" }],
  },
  VN: {
    basis: [{ text: "방 광고는 월세만 적고 전기(집주인 단가 4,000~4,500동/kWh)·수도(1인당)·관리비는 별도", src: "pt123-mykhe-410" }],
    steps: [
      { text: "Zalo·전화로 집주인 연락(베트남어, 번역기) → 방 보기 → 보증금(보통 1개월) → 계약 → 체류 신고", src: "pt123-mykhe-410" },
      { text: "외국인 입주 12시간 안에 숙소 관리자가 tạm trú(임시 거주) 신고. 집주인이 안 사는 장기 임대는 계약서 명의자가 신고", src: "vn-tamtru-foreigner" },
    ],
    pay: [{ text: "현장 현금 또는 베트남 계좌이체가 흔한 것으로 보이나 이번 조사에서 미확인", src: null }],
    prep: [{ text: "여권(체류 신고용). 질문: 전기 단가가 EVN 요금표대로인지", src: "evn-2026-tariff" }],
    warn: [{ text: "가정용 전기는 1,901~3,844동/kWh. 집주인이 이보다 비싸게 받으면 벌금 대상(검색 요약)", src: "evn-2026-tariff" }],
  },
  ID: {
    basis: [{ text: "kos(하숙)는 월 단위 가격. 전기 포함 여부·욕실 위치(kamar mandi dalam/luar)를 확인", src: "mamikos-jogja-avg" }],
    steps: [
      { text: "Mamikos·Rukita는 앱으로 월 결제, Rumah123·Lamudi는 집주인 WhatsApp으로 직접 연락", src: "rukita-jakal" },
      { text: "숙소 운영자(kos 포함)는 외국인 투숙을 APOA 앱으로 이민국에 신고할 의무(UU 6/2011 Pasal 72)", src: "id-apoa-imigrasi" },
      { text: "Rumah Kos도 신고 대상이라고 지방 이민국이 공문으로 안내", src: "id-kos-imigrasi-ternate" },
    ],
    pay: [{ text: "Rukita는 앱 월 결제(12개월 선납 할인). 개인 kos의 현금·이체 여부는 미확인", src: "rukita-jakal" }],
    prep: [{ text: "여권(APOA 신고용)", src: "id-apoa-imigrasi" }],
    warn: [{ text: "보증금 표기가 없는 광고가 많다. 송금 전 방을 보고 보증금·전기를 문자로 받아 둘 것", src: "mamikos-canggu" }],
  },
  MY: {
    basis: [{ text: "방 임대는 공과금·와이파이 포함 광고가 많다", src: "ibilik-deposit" }],
    steps: [
      { text: "Mudah·iBilik 광고의 전화·WhatsApp으로 연락 → 방 보기 → 보증금 → 계약", src: "ibilik-deposit" },
      { text: "집 전체는 '2+1+½'(보증금 2개월·선불 1개월·공과금 보증금 반 달), 방은 더 유연", src: "ibilik-deposit" },
      { text: "방 임대계약도 인지세(duti setem) 대상. 인지가 없으면 분쟁 때 증거로 쓰기 어렵다(검색 요약)", src: "my-lhdn-stamp" },
    ],
    pay: [{ text: "현금·계좌이체 여부는 이번 조사에서 미확인", src: null }],
    prep: [{ text: "여권. 1개월 계약 가능 여부를 첫 메시지에서 물을 것(광고만으로는 미확인)", src: "ibilik-deposit" }],
    warn: [{ text: "Mudah 광고는 장기 기준이 대부분", src: "ibilik-deposit" }],
  },
  TW: {
    basis: [{ text: "591 월세는 매물마다 관리비·전기 포함 여부가 다르다. 전기는 고지서 평균 단가 이하로만 청구 가능", src: "ltn-rent-contract" }],
    steps: [
      { text: "591에서 '可短期租賃' 필터 → 屋主直租(중개수수료 없음) 연락 → 방 보기 → 보증금·첫 달 → 계약서", src: "591-tpe-suite-lease" },
      { text: "보증금은 2개월 월세 이하(租賃住宅市場發展及管理條例 제7조)", src: "tw-rent-act-art7" },
    ],
    pay: [{ text: "현금·계좌이체 여부는 이번 조사에서 미확인", src: null }],
    prep: [{ text: "여권. 질문: '電費一度多少? 依台電帳單平均單價嗎?'", src: "ltn-rent-contract" }],
    warn: [{ text: "일·주 단위 숙박을 허가 없이 제공하면 불법(발전관광조례), 최고 벌금 200만 대만달러", src: "udn-illegal-str-200" }],
  },
};
/** 가격 단위: 30일 총액인지 월세인지(매물 조건 문구로 판단, 없으면 월세 광고가) */
export const priceUnit = (x: { terms?: string }) => (/30일 총액|30日/.test(x.terms ?? "") ? "30일 총액" : /포함|included|all-in|all in/i.test(x.terms ?? "") ? "월세(공과금 일부 포함)" : "월세 광고가(공과금 별도일 수 있음)");

export const GUIDE_COUNTRIES = ["JP", "TH", "PH", "VN", "ID", "MY", "TW"];

const L = ({ l }: { l: Line }) => (
  <li>{l.text} <Cite d={factDatum(l.src)} compact /></li>
);

export function Guide() {
  const [c, setC] = useState<string>(() => (window.location.hash.split("/")[2] ?? "").toUpperCase() || "JP");
  const g = GUIDE[c] ?? GUIDE.JP;
  const rs = regions.filter((r) => r.country === c);
  const cur = curOf(c as Country);
  const k = krwPerEff(c);
  return (
    <div className="stack">
      <section className="card">
        <h1>계약·거래 가이드</h1>
        <p>앱의 가격이 어떻게 나왔는지, 어떻게 연락·결제·계약하는지, 무엇을 준비할지 나라별로 정리했습니다. 문장마다 출처가 붙고, 확인 못 한 것은 '미확인'입니다. 현지 사이트 바로가기와 집주인에게 보낼 현지어 문장은 <a href={`#/community/${c}`}>해외 커뮤니티</a>에 있습니다.</p>
        <div className="chips" role="group" aria-label="나라 선택">
          {GUIDE_COUNTRIES.map((x) => <button key={x} type="button" className={c === x ? "on" : ""} onClick={() => setC(x)}>{countryKo(x)}</button>)}
        </div>
      </section>

      <section className="card">
        <h2>"매물이 있다"는 뜻</h2>
        <ul>
          <li>현지 사이트·커뮤니티에 올라온 <b>공개 광고</b>를 모은 것입니다. 예약이 아니고, 앱이 방을 잡아 두지 않습니다.</li>
          <li>가격은 <b>게시일(또는 조사일) 기준</b>이며, 이미 나갔거나 값이 바뀌었을 수 있습니다.</li>
          <li><b>페이지 확인</b>: 매물 페이지를 직접 열어 값을 읽은 것. <b>검색 요약</b>: 검색 결과 요약으로만 본 것(덜 확실).</li>
          <li>실매물 여부(사진·주소가 진짜인지)는 앱이 검수하지 않습니다. 방을 직접 보기 전에는 송금하지 마세요.</li>
        </ul>
      </section>

      <section className="card">
        <h2>가격 기준</h2>
        <ul>{g.basis.map((l) => <L key={l.text} l={l} />)}</ul>
        <h3>지역별 표본</h3>
        <ul>
          {rs.map((r) => {
            const lr = local.regions[r.id]?.localRent;
            const s = lr?.studio?.median != null ? lr.studio : lr?.room;
            return (
              <li key={r.id}>
                <b>{r.nameKo}</b>:{" "}
                {s && s.median != null ? (
                  <>중앙값 {fmt(s.median)} {s.currency}(약 {fmt(Math.round((s.median * k) / 10000))}만원) · {s.n ?? "?"}건 · {s.date ?? "날짜 미상"} · {s.check === "summary" ? "검색 요약" : "페이지 확인"}{s.note ? ` · ${s.note}` : ""} <Cite d={factDatum(s.src ?? null, s.date ?? null)} compact /></>
                ) : "중앙값 미확인(매물 목록 참고)"}
              </li>
            );
          })}
        </ul>
      </section>

      <section className="card">
        <h2>최소 기간·바로 계약 가능 여부</h2>
        <ul>
          {rs.map((r) => {
            const t = local.regions[r.id]?.terms;
            return <li key={r.id}><b>{r.nameKo}</b>: {t?.minStay ?? "미확인"}{t?.deposit ? ` · 보증금: ${t.deposit}` : ""} <Cite d={factDatum(t?.src ?? null)} compact /></li>;
          })}
        </ul>
      </section>

      <section className="card">
        <h2>거래 시스템(연락·결제)</h2>
        <ul>{g.pay.map((l) => <L key={l.text} l={l} />)}</ul>
        <h3>채널별 방식</h3>
        <ul>
          {rs.flatMap((r) => (local.regions[r.id]?.channels ?? []).filter((x) => x.kind !== "big" && x.how).slice(0, 3).map((x) => (
            <li key={r.id + x.url}><b>{r.nameKo} · <a href={x.url} target="_blank" rel="noreferrer noopener">{x.name}</a></b>: {x.how}</li>
          )))}
        </ul>
      </section>

      <section className="card">
        <h2>계약 절차</h2>
        <ol>{g.steps.map((l) => <L key={l.text} l={l} />)}</ol>
      </section>

      <section className="card">
        <h2>준비물</h2>
        <ul>
          {g.prep.map((l) => <L key={l.text} l={l} />)}
          <li>보증금+선불 현금: 지역 월세 중앙값 1개월분이 아래와 같습니다. 위 '보증금' 조건의 개월 수만큼 곱해 준비하세요(원화는 현지 환전 후 기준).
            <ul>
              {rs.map((r) => {
                const lr = local.regions[r.id]?.localRent;
                const s = lr?.studio?.median != null ? lr.studio : lr?.room;
                return <li key={r.id}>{r.nameKo}: {s?.median != null ? `${fmt(s.median)} ${cur} ≈ ${fmt(Math.round((s.median * k) / 10000))}만원` : "미확인"}</li>;
              })}
            </ul>
          </li>
          <li>현지 SIM과 현지 메신저 앱(LINE·Zalo·WhatsApp 등, 위 채널 방식 참고)</li>
        </ul>
      </section>

      <section className="card">
        <h2>주의</h2>
        <ul>
          {g.warn.map((l) => <L key={l.text} l={l} />)}
          <li>사기 방지: 방을 직접 보고 계약서를 받기 전에는 송금하지 마세요.</li>
        </ul>
      </section>
    </div>
  );
}
