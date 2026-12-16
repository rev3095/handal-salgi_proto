// 실제 지도(OpenStreetMap 타일 + Leaflet) 위에 지역을 핀으로 보여 줍니다.
// 지도 타일은 OpenStreetMap 서버에서 받아 옵니다. 입력한 조건은 보내지 않습니다.
import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

export interface Pin {
  id: string;
  lat: number;
  lon: number;
  /** 핀 안에 들어가는 짧은 글자(순위 등) */
  label: string;
  title: string;
  lines: string[];
  /** 팝업의 버튼들 */
  actions?: { label: string; href: string; external?: boolean }[];
  tone?: "top" | "normal" | "dim";
  /** 가격처럼 긴 글자를 넣는 알약 모양 핀 */
  wide?: boolean;
}

interface Props { pins: Pin[]; height?: number; singleZoom?: number; ariaLabel: string }

const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" })[c] as string);

function popupNode(p: Pin) {
  const el = document.createElement("div");
  el.className = "map-pop";
  const h = document.createElement("b");
  h.textContent = p.title;
  el.appendChild(h);
  for (const line of p.lines) {
    const d = document.createElement("div");
    d.textContent = line;
    el.appendChild(d);
  }
  if (p.actions?.length) {
    const row = document.createElement("div");
    row.className = "map-pop-actions";
    for (const a of p.actions) {
      const link = document.createElement("a");
      link.textContent = a.label + (a.external ? " ↗" : "");
      link.href = a.href;
      if (a.external) {
        link.target = "_blank";
        link.rel = "noreferrer noopener";
      }
      row.appendChild(link);
    }
    el.appendChild(row);
  }
  return el;
}

export function MapView({ pins, height = 380, singleZoom = 11, ariaLabel }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!box.current || map.current) return;
    const m = L.map(box.current, { scrollWheelZoom: false, zoomControl: true, attributionControl: true });
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 18,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer noopener">OpenStreetMap</a> 기여자',
    }).addTo(m);
    layer.current = L.layerGroup().addTo(m);
    map.current = m;
    // 지도를 눌러야 휠 확대가 켜지게 해서, 페이지를 스크롤하다 지도에 걸리지 않게 한다
    m.on("click", () => m.scrollWheelZoom.enable());
    m.on("mouseout", () => m.scrollWheelZoom.disable());
    return () => {
      m.remove();
      map.current = null;
      layer.current = null;
    };
  }, []);

  const key = pins.map((p) => `${p.id}:${p.label}:${p.tone}`).join("|");
  useEffect(() => {
    const m = map.current;
    const g = layer.current;
    if (!m || !g) return;
    g.clearLayers();
    // 1순위 핀이 다른 핀에 가리지 않도록 마지막에 그린다
    const ordered = [...pins].sort((a, b) => Number(a.tone === "top") - Number(b.tone === "top"));
    for (const p of ordered) {
      const icon = p.wide
        ? L.divIcon({ className: "", html: `<span class="pin-price pin-${p.tone ?? "normal"}">${esc(p.label)}</span>`, iconSize: [84, 30], iconAnchor: [42, 15], popupAnchor: [0, -14] })
        : L.divIcon({ className: "", html: `<span class="pin pin-${p.tone ?? "normal"}">${esc(p.label)}</span>`, iconSize: [30, 30], iconAnchor: [15, 15], popupAnchor: [0, -14] });
      const mk = L.marker([p.lat, p.lon], { icon, title: p.title, alt: p.title, keyboard: true, zIndexOffset: p.tone === "top" ? 1000 : 0 });
      mk.bindPopup(() => popupNode(p), { maxWidth: 240 });
      mk.addTo(g);
    }
    if (pins.length === 1) m.setView([pins[0].lat, pins[0].lon], singleZoom);
    else if (pins.length > 1) m.fitBounds(L.latLngBounds(pins.map((p) => [p.lat, p.lon] as [number, number])), { padding: [36, 36], maxZoom: 9 });
    // 접힌 상태에서 그려졌을 때 크기를 다시 잰다
    const t = setTimeout(() => {
      if (map.current === m) m.invalidateSize();
    }, 0);
    return () => clearTimeout(t);
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  return <div ref={box} className="map" style={{ height }} role="region" aria-label={ariaLabel} />;
}
