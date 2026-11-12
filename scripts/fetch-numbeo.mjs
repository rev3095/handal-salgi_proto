// Numbeo 생활비 페이지에서 지역 추가에 필요한 값을 읽어 JSON으로 출력합니다(파일은 고치지 않음).
// 실행: node scripts/fetch-numbeo.mjs Da-Nang:VND Nha-Trang:VND
// 출력의 rentCenter·rentOutside·gym·meal 을 data/regions.json 의 numbeo 에 옮겨 적습니다.
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130 Safari/537.36";
const num = (s) => (s == null ? null : Number(s.replace(/,/g, "")));

async function one(arg) {
  const [slug, cur] = arg.split(":");
  const url = `https://www.numbeo.com/cost-of-living/in/${slug}?displayCurrency=${cur}`;
  const res = await fetch(url, { headers: { "user-agent": UA } });
  const html = await res.text();
  const text = html.replace(/<script[\s\S]*?<\/script>/g, " ").replace(/<[^>]+>/g, " ").replace(/&#?\w+;/g, " ").replace(/\s+/g, " ");
  // "항목 이름  12,345.67 통화  10,000.00 - 20,000.00" 형태에서 평균과 범위를 뽑는다
  const row = (label) => {
    const i = text.indexOf(label);
    if (i < 0) return { v: null, range: null };
    const seg = text.slice(i + label.length, i + label.length + 120);
    const m = seg.match(/([\d,]+(?:\.\d+)?)/);
    const r = seg.match(/([\d,]+(?:\.\d+)?)\s*-\s*([\d,]+(?:\.\d+)?)/);
    return { v: m ? num(m[1]) : null, range: r ? [num(r[1]), num(r[2])] : null };
  };
  const entries = text.match(/([\d,]+) entries in the past (\d+) months by ([\d,]+) different contributors/);
  const few = text.match(/had ([\d,]+) different contributors in the past \d+ months/);
  const upd = text.match(/Last update:\s*([A-Za-z]+ \d{4})/);
  const title = (html.match(/<title>([^<]*)<\/title>/) || [])[1];
  const meal = row("Meal at an Inexpensive Restaurant");
  const gym = row("Monthly Fitness Club Membership");
  return {
    slug, cur, url, status: res.status, title,
    meal: meal.v, mealRange: meal.range,
    gym: gym.v, gymRange: gym.range,
    rentCenter: row("1 Bedroom Apartment in City Centre").v,
    rentOutside: row("1 Bedroom Apartment Outside of City Centre").v,
    chickenKg: row("Chicken Fillets (1 kg)").v,
    entries: entries ? num(entries[1]) : null,
    contributors: entries ? num(entries[3]) : few ? num(few[1]) : null,
    estimated: /Some data are estimated/.test(text),
    // 정확한 갱신일은 페이지에 없을 수 있어, 제목의 "Nov 2026" 같은 달을 함께 남긴다
    lastUpdate: upd ? upd[1] : null,
    titleMonth: (title?.match(/\. ([A-Z][a-z]{2} \d{4})\./) || [])[1] ?? null,
  };
}

const args = process.argv.slice(2);
if (!args.length) {
  console.error("사용법: node scripts/fetch-numbeo.mjs <Numbeo도시이름>:<통화코드> ...");
  process.exit(1);
}
const out = [];
for (const a of args) {
  try {
    out.push(await one(a));
  } catch (e) {
    out.push({ slug: a, error: e.message });
  }
}
console.log(JSON.stringify(out, null, 1));
