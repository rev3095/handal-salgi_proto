// 첫 화면: 비행기 창문 너머로 공항 → 이륙 → 구름 위로 올라가는 장면(파스텔 하늘색).
// 그림은 모두 이 파일의 SVG/CSS로 그립니다. 외부 이미지나 글꼴을 받지 않습니다.
import { useEffect, useRef } from "react";
import { ui, t } from "./copy";

const Cloud = ({ x, y, s = 1, o = 1 }: { x: number; y: number; s?: number; o?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} opacity={o}>
    <ellipse cx="0" cy="0" rx="46" ry="16" fill="#fff" />
    <circle cx="-18" cy="-10" r="16" fill="#fff" />
    <circle cx="8" cy="-16" r="20" fill="#fff" />
    <circle cx="30" cy="-6" r="13" fill="#fff" />
  </g>
);

/** 창문 안 풍경: 위쪽은 하늘과 구름, 아래쪽은 공항. 세로로 움직여 이륙을 표현합니다. */
function Panorama() {
  return (
    <svg className="pano" viewBox="0 0 400 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8fcdf0" />
          <stop offset=".45" stopColor="#bfe4f7" />
          <stop offset=".7" stopColor="#e3f3fb" />
          <stop offset="1" stopColor="#f6ead8" />
        </linearGradient>
        <linearGradient id="ground" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#cfe6c9" />
          <stop offset="1" stopColor="#b4d6ae" />
        </linearGradient>
        <linearGradient id="glass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#a9d7f2" />
          <stop offset="1" stopColor="#7fb9e0" />
        </linearGradient>
      </defs>
      <rect width="400" height="1000" fill="url(#sky)" />
      {/* 높은 하늘의 구름 */}
      <Cloud x={80} y={120} s={1.3} />
      <Cloud x={300} y={210} s={1.6} />
      <Cloud x={160} y={330} s={1.1} o={0.9} />
      <Cloud x={340} y={430} s={0.9} o={0.85} />
      <Cloud x={60} y={500} s={1.4} o={0.9} />
      {/* 구름 바다 */}
      <g fill="#fff">
        <ellipse cx="200" cy="610" rx="320" ry="40" opacity=".85" />
        <circle cx="40" cy="590" r="38" />
        <circle cx="120" cy="580" r="46" />
        <circle cx="220" cy="592" r="40" />
        <circle cx="310" cy="578" r="48" />
        <circle cx="390" cy="592" r="36" />
      </g>
      {/* 먼 도시 */}
      <g fill="#b9cfe0" opacity=".8">
        <rect x="10" y="760" width="22" height="40" />
        <rect x="36" y="745" width="16" height="55" />
        <rect x="56" y="770" width="26" height="30" />
        <rect x="300" y="752" width="18" height="48" />
        <rect x="322" y="768" width="30" height="32" />
        <rect x="356" y="740" width="14" height="60" />
      </g>
      {/* 땅 */}
      <rect y="800" width="400" height="200" fill="url(#ground)" />
      {/* 관제탑 */}
      <g>
        <rect x="320" y="720" width="12" height="82" fill="#e9eef3" />
        <path d="M308 712 h36 l-6 14 h-24 z" fill="#5d8fb8" />
        <rect x="312" y="704" width="28" height="8" rx="2" fill="#e9eef3" />
      </g>
      {/* 터미널 */}
      <g>
        <path d="M90 800 V770 Q200 735 300 770 V800 Z" fill="#f4f6f8" />
        <path d="M100 798 V776 Q200 746 290 776 V798 Z" fill="url(#glass)" />
        {Array.from({ length: 9 }, (_, i) => (
          <rect key={i} x={110 + i * 20} y="756" width="2" height="44" fill="#f4f6f8" opacity=".9" />
        ))}
      </g>
      {/* 활주로(원근) */}
      <path d="M150 1000 L188 806 H212 L250 1000 Z" fill="#8a96a3" />
      <path d="M199 812 h2 v14 h-2z M198.6 840 h2.8 v18 h-2.8z M198 876 h4 v24 h-4z M197 922 h6 v30 h-6z M196 972 h8 v28 h-8z" fill="#fff" />
      {/* 대기 중인 비행기 */}
      <g transform="translate(70 840)">
        <path d="M0 10 Q4 4 18 4 H70 Q80 4 86 10 Q80 16 70 16 H18 Q4 16 0 10 Z" fill="#fff" />
        <path d="M34 10 L54 -6 H60 L50 10 Z M34 10 L54 26 H60 L50 10 Z" fill="#e8eef4" />
        <path d="M76 6 L88 -8 H92 L86 8 Z" fill="#7fb9e0" />
        <rect x="16" y="8" width="44" height="2" rx="1" fill="#7fb9e0" />
      </g>
    </svg>
  );
}

/** 창밖으로 보이는 날개(풍경과 따로 고정) */
function Wing() {
  return (
    <svg className="wing" viewBox="0 0 400 200" preserveAspectRatio="xMinYMax meet" aria-hidden="true">
      <path d="M-10 200 L-10 150 Q120 120 330 96 L352 92 L346 104 Q200 150 60 200 Z" fill="#f3f6f9" />
      <path d="M-10 150 Q120 120 330 96 L352 92 L346 104 Q200 140 -10 176 Z" fill="#dfe7ee" />
      <path d="M340 92 L360 52 L370 54 L352 100 Z" fill="#9ccbe9" />
      <path d="M120 152 q30 -6 60 -12" stroke="#c9d6e1" strokeWidth="3" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export function Intro({ onDone }: { onDone: () => void }) {
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const id = setTimeout(() => btn.current?.focus({ preventScroll: true }), 2600);
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onDone(); };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      clearTimeout(id);
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onDone]);

  return (
    <div className="intro" role="dialog" aria-modal="true" aria-labelledby="intro-title">
      <div className="intro-sky" aria-hidden="true">
        <span className="intro-cloud c1" />
        <span className="intro-cloud c2" />
        <span className="intro-cloud c3" />
        <svg className="intro-plane" viewBox="0 0 64 64">
          <path d="M60 30c0-2-2-3-4-3H40L26 6h-6l8 21H16l-5-6H6l3 11-3 11h5l5-6h12l-8 21h6l14-21h16c2 0 4-1 4-3z" fill="currentColor" />
        </svg>
      </div>

      <button type="button" className="intro-skip" onClick={onDone}>{ui.intro.skip}</button>

      <div className="intro-stage">
        <div className="cabin">
          <div className="window">
            <div className="window-view">
              <div className="pano-move"><Panorama /></div>
              <Wing />
              <div className="window-glare" />
            </div>
            <div className="window-shade" />
          </div>
        </div>

        <div className="intro-copy">
          <p className="intro-kicker">{ui.intro.kicker}</p>
          <h1 id="intro-title" className="intro-title">{ui.intro.title}</h1>
          <p className="intro-sub">{t(ui.intro.subtitle)}</p>
          <div className="intro-ticket">
            <span><small>FLIGHT</small>{ui.brand.flightNo}</span>
            <span><small>ROUTE</small>{t(ui.intro.route)}</span>
            <span><small>GATE</small>01</span>
          </div>
          <button ref={btn} type="button" className="btn primary board-btn" onClick={onDone}>
            {ui.intro.cta}
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M21 12c0-.6-.5-1-1-1h-5L10 3H8l2.5 8H6L4.5 9H3l1 3-1 3h1.5L6 13h4.5L8 21h2l5-8h5c.5 0 1-.4 1-1z" fill="currentColor" /></svg>
          </button>
        </div>
      </div>
    </div>
  );
}
