'use strict';
(function () {
const VERSION = '1.9';
const T0 = performance.now();

/* ================= utilidades ================= */
const $ = (s, r = document) => r.querySelector(s);
function el(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  if (attrs) for (const k in attrs) {
    const v = attrs[k];
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'style') e.style.cssText = v;
    else if (k === 'html') e.innerHTML = v;
    else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(Infinity)) {
    if (c == null || c === false) continue;
    e.append(c.nodeType ? c : document.createTextNode(String(c)));
  }
  return e;
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ANDROID = !!(window.Android && typeof window.Android.beginFile === 'function');
function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
const canvasBlob = (c, type = 'image/png', q) => new Promise((res, rej) => c.toBlob(b => b ? res(b) : rej(new Error('toBlob')), type, q));
function hexToRgb(h) { h = String(h).replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); const n = parseInt(h, 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function rgbToHex(r, g, b) { return '#' + [r, g, b].map(v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join(''); }
function hsvToRgb(h, s, v) { const f = n => { const k = (n + h / 60) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); }; return [f(5) * 255, f(3) * 255, f(1) * 255]; }
function rgbToHsv(r, g, b) { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let h = 0; if (d) { if (mx === r) h = ((g - b) / d) % 6; else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4; h *= 60; if (h < 0) h += 360; } return [h, mx ? d / mx : 0, mx]; }
function safeName(s) { return (String(s || 'animacion').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-') || 'animacion').slice(0, 40); }
function today() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }

/* ================= íconos ================= */
const ICONS = {
  back: '<path d="M15 5l-7 7 7 7"/>',
  undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 010 11H11"/>',
  redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 000 11H13"/>',
  more: '<circle cx="5" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="19" cy="12" r="1.6" fill="currentColor"/>',
  pen: '<path d="M4 20l1.2-4.4L16.5 4.3a2 2 0 012.8 0l.4.4a2 2 0 010 2.8L8.4 18.8z"/><path d="M14.5 6.3l3.2 3.2"/>',
  eraser: '<path d="M7.5 19.5L3.8 15.8a2 2 0 010-2.8l9-9a2 2 0 012.8 0l4.4 4.4a2 2 0 010 2.8l-8.3 8.3z"/><path d="M9 9.5l5.5 5.5"/><path d="M11 19.5h9"/>',
  fill: '<path d="M4.5 11.5L11 5l7 7-6.5 6.5a2 2 0 01-2.8 0l-4.2-4.2a2 2 0 010-2.8z"/><path d="M4.6 12.5h13"/><path d="M8.5 2.5L11 5"/><path d="M20 15.5s1.8 2.3 1.8 3.6a1.8 1.8 0 01-3.6 0c0-1.3 1.8-3.6 1.8-3.6z"/>',
  lasso: '<ellipse cx="12" cy="9.5" rx="8.5" ry="5.5" stroke-dasharray="3.2 2.6"/><path d="M8 14.2c-1.6 1.4-1.4 3.6.4 4.4 1.2.5 2.2-.2 2.2-1.3"/>',
  picker: '<path d="M14.5 5.5l4 4"/><path d="M16 4l1.6-1.6a2 2 0 012.9 2.9L19 7"/><path d="M17 8L8 17l-3.5 1 1-3.5 9-9"/><path d="M3 21l1.5-2.5"/>',
  hand: '<path d="M8 12.5V6a1.5 1.5 0 013 0v5.5"/><path d="M11 11V4.5a1.5 1.5 0 013 0V11"/><path d="M14 11V6a1.5 1.5 0 013 0v6"/><path d="M17 9.5a1.5 1.5 0 013 0V15a6 6 0 01-6 6h-1.2a6 6 0 01-4.6-2.2L4.6 14.3a1.6 1.6 0 012.3-2.2L8 13.2"/>',
  layers: '<path d="M12 3.5l8.5 4.5L12 12.5 3.5 8z"/><path d="M3.5 12L12 16.5l8.5-4.5"/><path d="M3.5 16L12 20.5l8.5-4.5"/>',
  onion: '<circle cx="9" cy="12" r="6"/><circle cx="15" cy="12" r="6" stroke-dasharray="2.4 2.4"/>',
  play: '<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>',
  pause: '<rect x="6.5" y="5" width="3.8" height="14" rx="1" fill="currentColor"/><rect x="13.7" y="5" width="3.8" height="14" rx="1" fill="currentColor"/>',
  prev: '<path d="M15 6l-6 6 6 6"/>',
  next: '<path d="M9 6l6 6-6 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  dup: '<rect x="8.5" y="8.5" width="11.5" height="11.5" rx="2.2"/><path d="M15.5 8.5V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7.5a2 2 0 002 2h2.5"/>',
  trash: '<path d="M4 7h16"/><path d="M10 11v6M14 11v6"/><path d="M6 7l1 12.2a1.8 1.8 0 001.8 1.8h6.4a1.8 1.8 0 001.8-1.8L18 7"/><path d="M9 7V4.5h6V7"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  shape: '<rect x="3.5" y="11.5" width="9" height="9" rx="1.6"/><circle cx="15.5" cy="8.5" r="5"/>',
  text: '<path d="M5 7V4.5h14V7"/><path d="M12 4.5v15"/><path d="M9 19.5h6"/>',
  music: '<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21"/>',
  image: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="9" cy="10" r="1.8"/><path d="M4 17l5-4.5 3.5 3L16 12l4 4"/>',
  folder: '<path d="M3.5 7.5a2 2 0 012-2h4l2 2.5h7a2 2 0 012 2V17a2 2 0 01-2 2h-13a2 2 0 01-2-2z"/>',
  persp: '<path d="M7 5h10l3.5 14h-17z"/><circle cx="7" cy="5" r="1.3" fill="currentColor"/><circle cx="17" cy="5" r="1.3" fill="currentColor"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.2"/><path d="M8 10.5V8a4 4 0 018 0v2.5"/>',
  unlock: '<rect x="5" y="10.5" width="14" height="10" rx="2.2"/><path d="M8 10.5V8a4 4 0 017.4-2"/>',
  merge: '<path d="M6 3.5l6 6 6-6"/><path d="M6 10.5l6 6 6-6"/><path d="M4.5 21h15"/>',
  grid: '<rect x="3.5" y="3.5" width="17" height="17" rx="2"/><path d="M9.2 3.5v17M14.8 3.5v17M3.5 9.2h17M3.5 14.8h17"/>',
  frames: '<rect x="3.5" y="3.5" width="7.5" height="7.5" rx="1.6"/><rect x="13" y="3.5" width="7.5" height="7.5" rx="1.6"/><rect x="3.5" y="13" width="7.5" height="7.5" rx="1.6"/><rect x="13" y="13" width="7.5" height="7.5" rx="1.6"/>',
  timer: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4.2l2.6 1.6"/><path d="M9.5 3h5"/>',
  eyeoff: '<path d="M10.6 5.1A10.8 10.8 0 0112 5c6.4 0 10 7 10 7a17 17 0 01-3 3.9M6.6 6.6C3.8 8.4 2 12 2 12s3.6 7 10 7a9.8 9.8 0 005.4-1.6"/><path d="M3 3l18 18"/><path d="M9.9 9.9a3 3 0 004.2 4.2"/>',
  export: '<path d="M12 15V3"/><path d="M7.5 7.5L12 3l4.5 4.5"/><path d="M5 13v5.5A2.5 2.5 0 007.5 21h9a2.5 2.5 0 002.5-2.5V13"/>',
  save: '<path d="M12 3v12"/><path d="M7.5 10.5L12 15l4.5-4.5"/><path d="M5 20h14"/>',
  share: '<circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="M8.2 10.8l7.6-4M8.2 13.2l7.6 4"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/>',
  film: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M7.5 4v16M16.5 4v16M3 9h4.5M3 15h4.5M16.5 9H21M16.5 15H21"/>',
  flip: '<path d="M12 3v18"/><path d="M8.5 7L3.5 17h5z"/><path d="M15.5 7l5 10h-5z"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  copy: '<rect x="8.5" y="8.5" width="11.5" height="11.5" rx="2.2"/><path d="M15.5 8.5V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7.5a2 2 0 002 2h2.5"/>',
  paste: '<rect x="5.5" y="4.5" width="13" height="16.5" rx="2.2"/><path d="M9 4.5V3.5h6v1"/><path d="M9 11h6M9 15h4"/>',
  stamp: '<path d="M9.5 12.5V9.3a2.5 2.5 0 115 0v3.2"/><path d="M5 12.5h14v3.5H5z"/><path d="M6 19.5h12"/>',
  selall: '<rect x="4" y="4" width="16" height="16" rx="1.5" stroke-dasharray="3 2.6"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
  open: '<path d="M3.5 7.5A2 2 0 015.5 5.5h4l2 2h7a2 2 0 012 2v8a2 2 0 01-2 2h-13a2 2 0 01-2-2z"/>',
  up: '<path d="M12 19V5"/><path d="M6.5 10.5L12 5l5.5 5.5"/>',
  down: '<path d="M12 5v14"/><path d="M6.5 13.5L12 19l5.5-5.5"/>',
  left: '<path d="M19 12H5"/><path d="M10.5 6.5L5 12l5.5 5.5"/>',
  right: '<path d="M5 12h14"/><path d="M13.5 6.5L19 12l-5.5 5.5"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><circle cx="12" cy="7.6" r=".9" fill="currentColor"/>',
  image: '<rect x="3" y="4.5" width="18" height="15" rx="2.5"/><circle cx="8.5" cy="9.5" r="1.8"/><path d="M21 15.5l-5-5-9.5 9"/>',
  speed: '<path d="M12 13l4-4"/><path d="M4.5 18a9 9 0 1115 0"/>',
  sliders: '<path d="M5 6h14M5 12h14M5 18h14"/><circle cx="9" cy="6" r="2" fill="var(--surf)"/><circle cx="15" cy="12" r="2" fill="var(--surf)"/><circle cx="8" cy="18" r="2" fill="var(--surf)"/>',
  merge: '<path d="M7 4v5a5 5 0 005 5 5 5 0 015 5v1"/><path d="M17 4v5a5 5 0 01-3 4.6"/><path d="M14 17l3 3 3-3"/>',
  clear: '<path d="M4 20h16"/><path d="M6.5 15.5l9-9 3 3-9 9h-3z"/>',
};
const ic = name => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ''}</svg>`;

/* ================= gatito ================= */
let catN = 0;
function catSVG(anim, bg) {
  const id = 'c' + (++catN);
  const ol = '#3a2a3f';
  return `<svg class="cat${anim ? '' : ' static'}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
<defs><clipPath id="${id}"><path d="M100 46C146 46 162 72 162 102C162 134 136 150 100 150C64 150 38 134 38 102C38 72 54 46 100 46Z"/><path d="M44 84L50 24Q52 19 57 22L95 52Z"/><path d="M156 84L150 24Q148 19 143 22L105 52Z"/></clipPath></defs>
${bg ? `<rect width="200" height="200" rx="44" fill="${bg}"/>` : ''}
<g stroke="${ol}" stroke-width="9" stroke-linejoin="round"><path d="M44 84L50 24Q52 19 57 22L95 52Z"/><g class="earR"><path d="M156 84L150 24Q148 19 143 22L105 52Z"/></g><path d="M100 46C146 46 162 72 162 102C162 134 136 150 100 150C64 150 38 134 38 102C38 72 54 46 100 46Z"/></g>
<g fill="#FBEFDF"><path d="M44 84L50 24Q52 19 57 22L95 52Z"/><g class="earR"><path d="M156 84L150 24Q148 19 143 22L105 52Z"/></g><path d="M100 46C146 46 162 72 162 102C162 134 136 150 100 150C64 150 38 134 38 102C38 72 54 46 100 46Z"/></g>
<g clip-path="url(#${id})">
 <path fill="#2b2230" d="M20 10L102 10C99 34 88 50 74 58C60 66 46 66 20 86Z"/>
 <g class="earR"><path fill="#F29A3E" d="M180 10L110 10C110 30 118 46 132 53C148 60 164 56 180 66Z"/></g>
 <path fill="#F29A3E" d="M36 112C44 104 56 106 60 116C64 128 54 140 38 138Z"/>
 <path fill="#2b2230" d="M164 110C156 108 148 114 150 124C152 134 162 138 166 134Z"/>
 <path fill="#2b2230" d="M110 50C118 48 126 52 124 60C118 64 110 62 110 50Z"/>
</g>
<path fill="#FFB3C6" d="M56 36L59 62L80 52Z"/>
<g class="earR"><path fill="#FFB3C6" d="M144 36L141 62L120 52Z"/></g>
<g class="eyes">
 <ellipse cx="77" cy="100" rx="12" ry="14" fill="#F6C343" stroke="${ol}" stroke-width="3"/>
 <ellipse cx="123" cy="100" rx="12" ry="14" fill="#F6C343" stroke="${ol}" stroke-width="3"/>
 <ellipse cx="78" cy="101" rx="5.5" ry="10" fill="#2b1f2e"/><ellipse cx="122" cy="101" rx="5.5" ry="10" fill="#2b1f2e"/>
 <circle cx="74" cy="94" r="3.6" fill="#fff"/><circle cx="118" cy="94" r="3.6" fill="#fff"/>
</g>
<ellipse cx="62" cy="121" rx="11" ry="7" fill="#FF9DB8" opacity=".85"/><ellipse cx="138" cy="121" rx="11" ry="7" fill="#FF9DB8" opacity=".85"/>
<path d="M95 113H105L100 119Z" fill="#F27BA0" stroke="#F27BA0" stroke-width="2" stroke-linejoin="round"/>
<path d="M90 122Q95 128 100 122Q105 128 110 122" fill="none" stroke="${ol}" stroke-width="3" stroke-linecap="round"/>
<g stroke="${ol}" stroke-width="2.5" stroke-linecap="round" opacity=".55"><path d="M48 110L30 106M48 116L30 119M152 110L170 106M152 116L170 119"/></g>
<rect x="18" y="146" width="164" height="46" rx="7" fill="#2B2142"/>
<clipPath id="${id}s"><rect x="18" y="146" width="164" height="46" rx="7"/></clipPath>
<g clip-path="url(#${id}s)"><g class="holes" fill="#EDE7FA">${Array.from({ length: 14 }, (_, i) => `<rect x="${22 + i * 14}" y="149.5" width="7" height="5" rx="1.5"/><rect x="${22 + i * 14}" y="183.5" width="7" height="5" rx="1.5"/>`).join('')}</g></g>
<rect x="30" y="158" width="42" height="22" rx="3" fill="#fff"/><rect x="79" y="158" width="42" height="22" rx="3" fill="#fff"/><rect x="128" y="158" width="42" height="22" rx="3" fill="#fff"/>
<circle cx="45" cy="164" r="4.5" fill="#9B6FE3"/><g class="ball"><circle cx="100" cy="172" r="4.5" fill="#9B6FE3"/></g><circle cx="155" cy="165" r="4.5" fill="#9B6FE3"/>
<g fill="#FBEFDF" stroke="${ol}" stroke-width="3.5"><ellipse cx="72" cy="149" rx="15" ry="10"/><ellipse cx="128" cy="149" rx="15" ry="10"/></g>
<g stroke="${ol}" stroke-width="2.2" stroke-linecap="round"><path d="M67 153v-4M77 153v-4M123 153v-4M133 153v-4"/></g>
</svg>`;
}

/* ================= ajustes ================= */
const LS = {
  get(k, d) { try { const v = localStorage.getItem('mc.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('mc.' + k, JSON.stringify(v)); } catch (e) { } }
};
const DEF = {
  theme: 'auto', penOnly: false, fingerUndo: true, color: '#1d1a24',
  recent: ['#1d1a24', '#3b6fe0', '#8358dd'],
  pen: { size: 6, opacity: 1, smooth: 30 }, eraser: { size: 28, opacity: 1 }, fill: { tol: 40, all: true },
  onion: { on: true, prev: 1, next: 1, opacity: 35 },
  grid: { on: false, size: 64 },
  sym: { mode: 'off', n: 6 }, brush: 'pen', shape: { kind: 'line', fill: false, prop: false }, text: { font: 'sans', bold: false, italic: false },
};
const ST = (() => { const s = LS.get('settings', {}); const o = JSON.parse(JSON.stringify(DEF)); for (const k in s) { if (o[k] && typeof o[k] === 'object' && !Array.isArray(o[k])) Object.assign(o[k], s[k]); else o[k] = s[k]; } return o; })();
const saveST = () => LS.set('settings', ST);
const darkMQ = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : null;
function applyTheme() {
  const dark = ST.theme === 'dark' || (ST.theme === 'auto' && darkMQ && darkMQ.matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  render();
}
if (darkMQ && darkMQ.addEventListener) darkMQ.addEventListener('change', applyTheme);
window.__setInsets = (t, r, b, l) => {
  const s = document.documentElement.style;
  s.setProperty('--sat', t + 'px'); s.setProperty('--sar', r + 'px'); s.setProperty('--sab', b + 'px'); s.setProperty('--sal', l + 'px');
};

/* ================= almacenamiento (IndexedDB) ================= */
const DB = (() => {
  let db = null, mem = null;
  const range = p => IDBKeyRange.bound(p, p + '￿');
  function useMem() { mem = { projects: new Map(), blobs: new Map() }; }
  function open() {
    return new Promise(res => {
      try {
        const r = indexedDB.open('michiclip', 1);
        r.onupgradeneeded = () => { const d = r.result; if (!d.objectStoreNames.contains('projects')) d.createObjectStore('projects', { keyPath: 'id' }); if (!d.objectStoreNames.contains('blobs')) d.createObjectStore('blobs'); };
        r.onsuccess = () => { db = r.result; res(); };
        r.onerror = () => { useMem(); res(); };
        r.onblocked = () => { useMem(); res(); };
      } catch (e) { useMem(); res(); }
    });
  }
  function tx(store, mode, fn) {
    return new Promise((res, rej) => {
      let out;
      const t = db.transaction(store, mode); const s = t.objectStore(store);
      const r = fn(s); if (r) r.onsuccess = () => { out = r.result; };
      t.oncomplete = () => res(out); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
    });
  }
  const pref = (m, p) => [...m.keys()].filter(k => k.startsWith(p));
  return {
    open, get memory() { return !!mem; },
    allProjects() { return mem ? Promise.resolve([...mem.projects.values()].map(p => JSON.parse(JSON.stringify(p)))) : tx('projects', 'readonly', s => s.getAll()); },
    putProject(p) { if (mem) { mem.projects.set(p.id, JSON.parse(JSON.stringify(p))); return Promise.resolve(); } return tx('projects', 'readwrite', s => s.put(p)); },
    delProject(id) { if (mem) { mem.projects.delete(id); return Promise.resolve(); } return tx('projects', 'readwrite', s => s.delete(id)); },
    getBlob(k) { if (mem) return Promise.resolve(mem.blobs.get(k) || null); return tx('blobs', 'readonly', s => s.get(k)).then(v => v || null); },
    putBlob(k, b) { if (mem) { mem.blobs.set(k, b); return Promise.resolve(); } return tx('blobs', 'readwrite', s => s.put(b, k)); },
    keys(p) { if (mem) return Promise.resolve(pref(mem.blobs, p)); return tx('blobs', 'readonly', s => s.getAllKeys(range(p))); },
    delKeys(keys) { if (mem) { keys.forEach(k => mem.blobs.delete(k)); return Promise.resolve(); } return tx('blobs', 'readwrite', s => { keys.forEach(k => s.delete(k)); }); },
    delPrefix(p) { if (mem) { pref(mem.blobs, p).forEach(k => mem.blobs.delete(k)); return Promise.resolve(); } return tx('blobs', 'readwrite', s => s.delete(range(p))); },
  };
})();
const bkey = (pid, fid, lid) => `${pid}/${fid}/${lid}`;
const tkey = (pid, fid) => `${pid}/${fid}/t`;

/* ================= estado ================= */
let projects = [];
const pendingDelete = new Set();
let screen = 'home';
let P = null;              // proyecto abierto
let cur = 0;               // cuadro actual
let activeLayer = null;
let tool = 'pen', prevTool = 'pen', lastDraw = 'pen'; // lastDraw: lápiz o balde, la última herramienta de pintar
let playing = false;
const E = { layers: {}, ctx: {}, dirty: new Set(), frameId: null, tok: 0, loading: false };
let strokeC, strokeCtx, snapC, snapCtx, refC, refCtx, px1;
let flushT = null, metaT = null;
const pendingSaves = new Set();
const undoS = [], redoS = [];
const V = { s: 1, x: 0, y: 0, cw: 0, ch: 0, dpr: 1, fitted: false };

/* elementos */
let view, vctx, stage, toolsEl, sideEl, stripEl, colorBtn, recWrap, sizeBtn, layersBtn, onionBtn;

const layerOf = id => P.layers.find(l => l.id === id);
const holdOf = f => f.hold || 1;
const totalTicks = () => P.frames.reduce((a, f) => a + holdOf(f), 0);
const curFrame = () => P.frames[cur];

/* ================= caché de imágenes ================= */
const BC = new Map();
// cuántas imágenes de capas se guardan en memoria: pocas si el lienzo es grande (así el teléfono no se queda sin memoria)
const bcMax = () => P ? Math.max(8, Math.min(28, Math.floor(100e6 / (P.w * P.h * 4)))) : 28;
function bcPut(key, pr) {
  const old = BC.get(key);
  if (old) { BC.delete(key); old.then(b => { if (b) setTimeout(() => b.close(), 2500); }).catch(() => { }); }
  BC.set(key, pr);
  while (BC.size > bcMax()) {
    const k = BC.keys().next().value; const p = BC.get(k); BC.delete(k);
    p.then(b => { if (b) setTimeout(() => b.close(), 2500); }).catch(() => { });
  }
}
function bcClear() { for (const p of BC.values()) p.then(b => { if (b) setTimeout(() => b.close(), 2500); }).catch(() => { }); BC.clear(); }
function layerBitmap(f, lid) {
  if (!f.has[lid]) return Promise.resolve(null);
  const key = bkey(P.id, f.id, lid);
  let pr = BC.get(key);
  if (pr) { BC.delete(key); BC.set(key, pr); return pr; }
  pr = DB.getBlob(key).then(b => b ? createImageBitmap(b) : null).catch(() => null);
  bcPut(key, pr);
  return pr;
}
async function freshBitmap(f, lid) {
  const b = await DB.getBlob(bkey(P.id, f.id, lid));
  return b ? createImageBitmap(b) : null;
}
// ---- modos de mezcla, recorte y pintor único de capas ----
const BLENDS = [['source-over', 'Normal'], ['multiply', 'Multiplicar'], ['screen', 'Pantalla'], ['overlay', 'Superponer'], ['darken', 'Oscurecer'], ['lighten', 'Aclarar'], ['color-dodge', 'Sobreexponer'], ['difference', 'Diferencia']];
const blendOf = l => l.blend || 'source-over';
let scrC = null;
function scratch(w, h) { if (!scrC) scrC = document.createElement('canvas'); if (scrC.width !== w || scrC.height !== h) { scrC.width = w; scrC.height = h; } else scrC.getContext('2d').clearRect(0, 0, w, h); return scrC; }
// src(l) devuelve lo que se dibuja de la capa l (canvas o bitmap). ov = trazo en curso {lid, c, alpha, atop}. rect = [sx,sy,sw,sh] para leer solo una parte
function paintLayers(ctx, w, h, src, ov, rect) {
  const L = P.layers;
  const di = (c, s) => rect ? c.drawImage(s, rect[0], rect[1], rect[2], rect[3], 0, 0, w, h) : c.drawImage(s, 0, 0, w, h);
  for (let i = 0; i < L.length; i++) {
    const l = L[i]; if (!l.visible) continue;
    const s = src(l); if (!s) continue;
    const live = ov && ov.lid === l.id ? ov : null, blend = blendOf(l);
    let base = null;
    if (l.clip && i > 0) { let j = i - 1; while (j > 0 && L[j].clip) j--; if (!L[j].clip) { base = src(L[j]); if (!base) continue; } }
    if (!base && blend === 'source-over' && !(live && live.atop)) {
      ctx.globalAlpha = l.opacity; di(ctx, s);
      if (live) { ctx.globalAlpha = l.opacity * live.alpha; di(ctx, live.c); }
      continue;
    }
    const t = scratch(w, h), tx = t.getContext('2d');
    di(tx, s);
    if (live) { tx.globalCompositeOperation = live.atop ? 'source-atop' : 'source-over'; tx.globalAlpha = live.alpha; di(tx, live.c); tx.globalAlpha = 1; }
    if (base) { tx.globalCompositeOperation = 'destination-in'; di(tx, base); }
    tx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = l.opacity; ctx.globalCompositeOperation = blend; ctx.drawImage(t, 0, 0, w, h); ctx.globalCompositeOperation = 'source-over';
  }
  ctx.globalAlpha = 1;
}
// lo que hay que dibujar de una capa de cualquier cuadro (el cuadro actual sale de la memoria viva)
async function getDrawable(f, lid, fresh) {
  if (f.id === E.frameId && E.layers[lid]) return E.layers[lid];
  if (!f.has[lid]) return null;
  let b = await layerBitmap(f, lid);
  if (b && !b.width) { b = await freshBitmap(f, lid); if (b) fresh.push(b); }
  return b || null;
}
async function layersTo(ctx, f, w, h) {
  const needAll = P.layers.some(l => l.clip), m = new Map(), fresh = [];
  await Promise.all(P.layers.map(async l => { if (l.visible || needAll) { const s = await getDrawable(f, l.id, fresh); if (s) m.set(l.id, s); } }));
  try { paintLayers(ctx, w, h, l => m.get(l.id)); }
  catch (e) { /* un bitmap se cerró justo ahora: se reintenta con copias nuevas */
    const m2 = new Map(); for (const l of P.layers) { const b = await freshBitmap(f, l.id); if (b) { m2.set(l.id, b); fresh.push(b); } }
    paintLayers(ctx, w, h, l => m2.get(l.id));
  }
  fresh.forEach(b => b.close());
}
// opt: { transparent } sin fondo; { tw, th } el lienzo de salida es tw×th y la animación (w×h) va centrada
async function composeFrame(f, ctx, w, h, opt) {
  const o = opt || {}, tw = o.tw || w, th = o.th || h;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  if (o.transparent) ctx.clearRect(0, 0, tw, th); else { ctx.fillStyle = P.bg; ctx.fillRect(0, 0, tw, th); }
  if (o.tw) ctx.translate(Math.round((tw - w) / 2), Math.round((th - h) / 2));
  await layersTo(ctx, f, w, h);
  ctx.globalAlpha = 1; ctx.setTransform(1, 0, 0, 1, 0, 0);
}
// empieza a leer y decodificar las capas de un cuadro para que estén listas cuando se necesiten
function warmFrame(f) { if (f.id === E.frameId) return; for (const l of P.layers) if (l.visible && f.has[l.id]) layerBitmap(f, l.id); }
function fitG(TW, TH) { const k = Math.min(TW / P.w, TH / P.h); return { tw: TW, th: TH, w: Math.max(1, Math.round(P.w * k)), h: Math.max(1, Math.round(P.h * k)), k }; }
const EXP_PRESETS = { yt: ['YouTube · 1920×1080', 1920, 1080], tk: ['TikTok / Reels · 1080×1920', 1080, 1920], ig: ['Instagram cuadrado · 1080×1080', 1080, 1080], ig4: ['Instagram vertical · 1080×1350', 1080, 1350] };

/* ================= papel cebolla ================= */
const ONION = { prev: '#d63f97', next: '#1f9d6b' };
const onionCache = new Map();
function getOnion(f, kind) {
  const key = f.id + ':' + kind;
  const e = onionCache.get(key);
  if (e) return e.c;
  if (!P.layers.some(l => l.visible && f.has[l.id])) { onionCache.set(key, { c: null }); return null; }
  const entry = { c: null }; onionCache.set(key, entry);
  (async () => {
    const w = Math.round(P.w / 2), h = Math.round(P.h / 2);
    const c = mkCanvas(w, h), x = c.getContext('2d');
    await layersTo(x, f, w, h);
    x.globalAlpha = 1; x.globalCompositeOperation = 'source-in'; x.fillStyle = ONION[kind]; x.fillRect(0, 0, w, h);
    if (onionCache.get(key) === entry) { entry.c = c; render(); }
  })().catch(() => { });
  return null;
}
function invalidateOnion(fid) { for (const k of [...onionCache.keys()]) if (k.startsWith(fid + ':')) onionCache.delete(k); }
function pruneOnion() {
  const keep = new Set();
  for (let k = -3; k <= 3; k++) { const f = P.frames[cur + k]; if (f) keep.add(f.id); }
  for (const k of [...onionCache.keys()]) if (!keep.has(k.split(':')[0])) onionCache.delete(k);
}

/* ================= miniaturas ================= */
const thumbURL = new Map();
const TH_H = 132;
function setThumb(fid, blob) {
  const old = thumbURL.get(fid); if (old) URL.revokeObjectURL(old);
  const u = URL.createObjectURL(blob); thumbURL.set(fid, u);
  const img = stripEl && stripEl.querySelector(`.fr[data-f="${fid}"] img`); if (img) img.src = u;
  const vi = document.querySelector(`.fc[data-f="${fid}"] img`); if (vi) vi.src = u;
}
function regenThumb(f) {
  const h = TH_H, w = Math.max(1, Math.round(TH_H * P.w / P.h));
  const c = mkCanvas(w, h), x = c.getContext('2d');
  const pid = P.id;
  let job;
  if (f.id === E.frameId) {
    // dibujo sincrónico: se toma la foto antes de cambiar de cuadro
    x.fillStyle = P.bg; x.fillRect(0, 0, w, h); x.imageSmoothingQuality = 'high';
    paintLayers(x, w, h, l => E.layers[l.id]);
    job = Promise.resolve();
  } else job = composeFrame(f, x, w, h);
  return job.then(() => canvasBlob(c, 'image/jpeg', 0.82)).then(b => { if (P && P.id === pid) setThumb(f.id, b); return DB.putBlob(tkey(pid, f.id), b); }).catch(() => { });
}
async function loadThumbs() {
  const p = P;
  for (const f of p.frames) {
    if (P !== p) return;
    if (thumbURL.has(f.id)) continue;
    const b = await DB.getBlob(tkey(p.id, f.id));
    if (P !== p) return;
    if (b) setThumb(f.id, b);
    else if (Object.keys(f.has).length) await regenThumb(f);
  }
}
async function regenAllThumbs() { const p = P; for (const f of p.frames) { if (P !== p) return; await regenThumb(f); } }
function clearThumbs() { for (const u of thumbURL.values()) URL.revokeObjectURL(u); thumbURL.clear(); }

/* ================= guardado ================= */
function saveMeta() { if (!P) return Promise.resolve(); P.updated = Date.now(); return DB.putProject(P).catch(() => toast('No se pudo guardar')); }
function saveMetaSoon() { clearTimeout(metaT); metaT = setTimeout(saveMeta, 500); }
function markDirty(lid) { E.dirty.add(lid); clearTimeout(flushT); flushT = setTimeout(flush, 800); }
function flush() {
  clearTimeout(flushT);
  if (!P || !E.dirty.size || !E.frameId) return Promise.resolve();
  const f = P.frames.find(x => x.id === E.frameId);
  if (!f) { E.dirty.clear(); return Promise.resolve(); }
  const pid = P.id, jobs = [];
  for (const lid of E.dirty) {
    const c = E.layers[lid]; if (!c) continue;
    f.has[lid] = true;
    const key = bkey(pid, f.id, lid);
    jobs.push(canvasBlob(c).then(b => DB.putBlob(key, b)));
    bcPut(key, createImageBitmap(c).catch(() => null));
  }
  E.dirty.clear();
  invalidateOnion(f.id);
  jobs.push(regenThumb(f));
  jobs.push(saveMeta());
  const pr = Promise.all(jobs).catch(err => { console.error(err); toast('No se pudo guardar el dibujo'); });
  pendingSaves.add(pr); pr.finally(() => pendingSaves.delete(pr));
  return pr;
}
window.michiFlush = () => { if (P) { commitFloat(); flush(); } };
document.addEventListener('visibilitychange', () => { if (document.hidden && P) { flush(); saveMeta(); } });
window.addEventListener('pagehide', () => { if (P) flush(); });

/* ================= deshacer ================= */
function pushUndo(e) {
  undoS.push(e); redoS.length = 0;
  let total = undoS.reduce((a, b) => a + (b.bytes || 0), 0);
  while ((undoS.length > 80 || total > 140e6) && undoS.length > 1) { total -= undoS[0].bytes || 0; undoS.shift(); }
  updUndo();
}
function updUndo() { $('#bUndo').disabled = !undoS.length && LZ.phase !== 'float'; $('#bRedo').disabled = !redoS.length; }
async function applyEntry(e, which) {
  if (e.t === 'pix') {
    const i = P.frames.findIndex(f => f.id === e.f); if (i < 0) return;
    if (P.frames[i].id !== E.frameId) await loadFrame(i);
    const x = E.ctx[e.l]; if (!x) return;
    x.putImageData(e[which], e.x, e.y); markDirty(e.l); render();
  } else if (e.t === 'struct') {
    await flush();
    const s = e[which];
    const hasNow = new Map(P.frames.map(f => [f.id, f.has]));
    P.frames = s.frames.map(f => { const o = { id: f.id, has: Object.assign({}, f.has, hasNow.get(f.id) || {}) }; if (f.hold > 1) o.hold = f.hold; return o; });
    P.layers = s.layers.map(l => ({ ...l }));
    activeLayer = P.layers.some(l => l.id === s.active) ? s.active : P.layers[P.layers.length - 1].id;
    ensureCanvases(); onionCache.clear(); buildStrip(); updSide();
    await loadFrame(clamp(s.cur, 0, P.frames.length - 1), true);
    saveMetaSoon(); loadThumbs();
  }
}
let undoBusy = false;
async function undo() {
  if (undoBusy || !P || playing) return;
  if (LZ.phase === 'float') { cancelFloat(); return; }
  if (SK.active) return;
  const e = undoS.pop(); if (!e) return;
  undoBusy = true; try { await applyEntry(e, 'before'); redoS.push(e); } finally { undoBusy = false; updUndo(); }
}
async function redo() {
  if (undoBusy || !P || playing) return;
  commitFloat();
  const e = redoS.pop(); if (!e) return;
  undoBusy = true; try { await applyEntry(e, 'after'); undoS.push(e); } finally { undoBusy = false; updUndo(); }
}
function snapStruct() { return { frames: P.frames.map(f => ({ id: f.id, has: { ...f.has }, hold: f.hold })), layers: P.layers.map(l => ({ ...l })), cur, active: activeLayer }; }
async function structOp(fn) {
  if (playing) stopPlay();
  commitFloat();
  await flush();
  const before = snapStruct();
  const r = await fn();
  if (r === false) return;
  ensureCanvases();
  pushUndo({ t: 'struct', before, after: snapStruct() });
  onionCache.clear(); buildStrip(); updSide();
  await loadFrame(cur, true);
  saveMetaSoon();
}

/* ================= vista ================= */
function ensureCanvases() {
  for (const l of P.layers) if (!E.layers[l.id]) { const c = mkCanvas(P.w, P.h); E.layers[l.id] = c; E.ctx[l.id] = c.getContext('2d'); }
}
function fitView() {
  if (!P) return;
  const l = toolsEl.offsetWidth + 16, r = sideEl.offsetWidth + 16;
  let aw = V.cw - l - r, ah = V.ch - 16, ox = l;
  if (aw < V.cw * 0.45) { aw = V.cw - 16; ox = 8; }
  const s = Math.min(aw / P.w, ah / P.h);
  V.s = s; V.x = ox + (aw - P.w * s) / 2; V.y = 8 + (ah - P.h * s) / 2; V.fitted = true; V.fitS = s;
  updZoom();
}
function resizeView() {
  if (!stage || screen !== 'editor') return;
  const r = stage.getBoundingClientRect();
  V.dpr = Math.min(window.devicePixelRatio || 1, 3); V.cw = r.width; V.ch = r.height;
  view.width = Math.max(1, Math.round(r.width * V.dpr)); view.height = Math.max(1, Math.round(r.height * V.dpr));
  if (V.fitted || !V.s) fitView();
  render();
}
function updZoom() { const z = $('#zoomPill'); z.textContent = Math.round(V.s * 100) + '% · Ajustar'; z.classList.toggle('hidden', V.fitted); }

let renderQ = false;
function render() { if (renderQ || !vctx) return; renderQ = true; requestAnimationFrame(() => { renderQ = false; draw(); }); }
function pathTo(c, pts) { c.beginPath(); c.moveTo(pts[0].x, pts[0].y); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i].x, pts[i].y); c.closePath(); }
function draw() {
  const c = vctx;
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, view.width, view.height);
  if (!P || screen !== 'editor') return;
  const d = V.dpr;
  c.setTransform(d * V.s, 0, 0, d * V.s, d * V.x, d * V.y);
  c.save(); c.shadowColor = 'rgba(30,10,60,.28)'; c.shadowBlur = 14 * d; c.fillStyle = P.bg; c.fillRect(0, 0, P.w, P.h); c.restore();
  c.imageSmoothingEnabled = V.s * d < 3; c.imageSmoothingQuality = 'high';
  if (playing) { const b = PL.bmp[PL.idx]; if (b) c.drawImage(b, 0, 0, P.w, P.h); return; }
  if (ST.onion.on) {
    const o = ST.onion, n = P.frames.length, a = o.opacity / 100;
    for (let k = o.next; k >= 1; k--) { const j = cur + k; if (j >= n) continue; const oc = getOnion(P.frames[j], 'next'); if (oc) { c.globalAlpha = a * (1 - (k - 1) * 0.3); c.drawImage(oc, 0, 0, P.w, P.h); } }
    for (let k = o.prev; k >= 1; k--) { const j = cur - k; if (j < 0) continue; const oc = getOnion(P.frames[j], 'prev'); if (oc) { c.globalAlpha = a * (1 - (k - 1) * 0.3); c.drawImage(oc, 0, 0, P.w, P.h); } }
    c.globalAlpha = 1;
  }
  const al = layerOf(activeLayer);
  paintLayers(c, P.w, P.h, l => E.layers[l.id], (SK.active && !SK.erase && al) ? { lid: activeLayer, c: strokeC, alpha: ST.pen.opacity * (SK.amul || 1), atop: !!al.alock } : null);
  c.globalAlpha = 1;
  if (ST.grid.on && ST.grid.size * V.s >= 7) {
    const g = ST.grid.size;
    c.save(); c.lineWidth = 1 / V.s; c.strokeStyle = 'rgba(110,110,140,.6)'; c.beginPath();
    for (let x = g; x < P.w; x += g) { c.moveTo(x, 0); c.lineTo(x, P.h); }
    for (let y = g; y < P.h; y += g) { c.moveTo(0, y); c.lineTo(P.w, y); }
    c.stroke(); c.restore();
  }
  if (tool === 'pen' || tool === 'eraser' || tool === 'shape') {
    const m = ST.sym.mode;
    if (m !== 'off') {
      c.save(); c.lineWidth = 1.4 / V.s; c.setLineDash([7 / V.s, 5 / V.s]); c.strokeStyle = 'rgba(131,88,221,.85)'; c.beginPath();
      if (m === 'v' || m === 'vh') { c.moveTo(P.w / 2, 0); c.lineTo(P.w / 2, P.h); }
      if (m === 'h' || m === 'vh') { c.moveTo(0, P.h / 2); c.lineTo(P.w, P.h / 2); }
      if (m === 'rad') { const n = clamp(ST.sym.n | 0, 2, 12), R = Math.hypot(P.w, P.h); for (let k = 0; k < n; k++) { const a = k * 2 * Math.PI / n - Math.PI / 2; c.moveTo(P.w / 2, P.h / 2); c.lineTo(P.w / 2 + Math.cos(a) * R, P.h / 2 + Math.sin(a) * R); } }
      c.stroke(); c.restore();
    }
    if (RU.on) {
      const dx = RU.b.x - RU.a.x, dy = RU.b.y - RU.a.y, L = Math.hypot(dx, dy) || 1, R = 9 / V.s, mx = (RU.a.x + RU.b.x) / 2, my = (RU.a.y + RU.b.y) / 2;
      c.save(); c.lineCap = 'round';
      c.lineWidth = 6 / V.s; c.strokeStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.moveTo(RU.a.x, RU.a.y); c.lineTo(RU.b.x, RU.b.y); c.stroke();
      c.lineWidth = 3 / V.s; c.strokeStyle = '#8358DD'; c.stroke();
      c.lineWidth = 1.4 / V.s;
      for (const q of [RU.a, RU.b, { x: mx, y: my }]) { c.beginPath(); c.arc(q.x, q.y, R, 0, Math.PI * 2); c.fillStyle = '#8358DD'; c.fill(); c.strokeStyle = '#fff'; c.stroke(); }
      c.restore();
    }
  }
  if (tool === 'eraser' && CUR.show) {
    const rr = Math.max(0.5, ST.eraser.size / 2);
    c.save(); c.beginPath(); c.arc(CUR.x, CUR.y, rr, 0, Math.PI * 2);
    c.lineWidth = 3.5 / V.s; c.strokeStyle = 'rgba(255,255,255,.95)'; c.stroke();
    c.lineWidth = 1.6 / V.s; c.strokeStyle = 'rgba(30,20,50,.95)'; c.stroke(); c.restore();
  }
  const acc = '#8358DD';
  if (LZ.phase === 'path' && LZ.path.length > 1) {
    c.save(); c.lineWidth = 2 / V.s; c.strokeStyle = '#fff'; pathTo(c, LZ.path); c.stroke();
    c.setLineDash([6 / V.s, 4 / V.s]); c.strokeStyle = acc; c.stroke(); c.restore();
  }
  if (LZ.phase === 'float') {
    const k = V.s * LZ.s;
    c.save(); c.translate(LZ.cx, LZ.cy); c.rotate(LZ.r); c.scale(LZ.s, LZ.s);
    if (LZ.q) {
      c.save(); c.translate(-LZ.bw / 2, -LZ.bh / 2);
      const qq = LZ.q.map(a => [a[0] + LZ.bw / 2, a[1] + LZ.bh / 2]); drawWarp(c, LZ.float, qq, LZ.bw, LZ.bh, 8); c.restore();
      c.beginPath(); LZ.q.forEach((a, i) => i ? c.lineTo(a[0], a[1]) : c.moveTo(a[0], a[1])); c.closePath();
      c.lineWidth = 2 / k; c.strokeStyle = '#fff'; c.stroke(); c.setLineDash([6 / k, 4 / k]); c.strokeStyle = acc; c.stroke(); c.setLineDash([]);
      for (const a of LZ.q) { c.beginPath(); c.arc(a[0], a[1], 11 / k, 0, Math.PI * 2); c.fillStyle = acc; c.fill(); c.lineWidth = 3 / k; c.strokeStyle = '#fff'; c.stroke(); }
    } else {
    c.save(); if (LZ.flip) c.scale(-1, 1); c.drawImage(LZ.float, -LZ.bw / 2, -LZ.bh / 2); c.restore();
    c.lineWidth = 2 / k; c.strokeStyle = '#fff'; c.strokeRect(-LZ.bw / 2, -LZ.bh / 2, LZ.bw, LZ.bh);
    c.setLineDash([6 / k, 4 / k]); c.strokeStyle = acc; c.strokeRect(-LZ.bw / 2, -LZ.bh / 2, LZ.bw, LZ.bh); c.setLineDash([]);
    c.beginPath(); c.arc(LZ.bw / 2, LZ.bh / 2, 12 / k, 0, Math.PI * 2); c.fillStyle = acc; c.fill(); c.lineWidth = 3 / k; c.strokeStyle = '#fff'; c.stroke();
    c.beginPath(); c.arc(LZ.bw / 2, LZ.bh / 2, 5 / k, -0.3, Math.PI * 1.3); c.lineWidth = 1.8 / k; c.stroke();
    }
    c.restore();
  }
}

/* ================= cuadros ================= */
async function loadFrame(i, force) {
  i = clamp(i, 0, P.frames.length - 1);
  const f = P.frames[i];
  if (!force && f.id === E.frameId) { cur = i; updStripCur(); updCount(); return; }
  flush();
  const tok = ++E.tok; E.loading = true;
  const bm = await Promise.all(P.layers.map(l => layerBitmap(f, l.id)));
  if (tok !== E.tok) return;
  for (let k = 0; k < bm.length; k++) if (bm[k] && !bm[k].width) bm[k] = await freshBitmap(f, P.layers[k].id);
  if (tok !== E.tok) return;
  ensureCanvases();
  P.layers.forEach((l, k) => { const x = E.ctx[l.id]; x.clearRect(0, 0, P.w, P.h); if (bm[k]) { try { x.drawImage(bm[k], 0, 0); } catch (e) { } } });
  E.frameId = f.id; cur = i; E.loading = false;
  pruneOnion(); updStripCur(); updCount(); render();
}
async function goFrame(i) {
  if (!P || i < 0 || i >= P.frames.length) return;
  if (playing) stopPlay();
  commitFloat();
  await loadFrame(i);
}
const addFrame = (at = cur + 1) => structOp(() => { P.frames.splice(at, 0, { id: uid(), has: {} }); cur = at; });
const dupFrame = () => structOp(async () => {
  const src = P.frames[cur]; const nf = { id: uid(), has: { ...src.has } };
  for (const lid of Object.keys(src.has)) { const b = await DB.getBlob(bkey(P.id, src.id, lid)); if (b) await DB.putBlob(bkey(P.id, nf.id, lid), b); }
  const t = await DB.getBlob(tkey(P.id, src.id)); if (t) { await DB.putBlob(tkey(P.id, nf.id), t); setThumb(nf.id, t); }
  P.frames.splice(cur + 1, 0, nf); cur = cur + 1;
});
const delFrame = () => {
  if (P.frames.length <= 1) { toast('Es el único cuadro. Puedes limpiarlo.'); return; }
  return structOp(() => { P.frames.splice(cur, 1); cur = Math.min(cur, P.frames.length - 1); });
};
const moveFrame = d => structOp(() => {
  const j = cur + d; if (j < 0 || j >= P.frames.length) return false;
  const t = P.frames[cur]; P.frames[cur] = P.frames[j]; P.frames[j] = t; cur = j;
});
/* ================= visor de cuadros: selección múltiple, copiar/pegar en grupo, duración ================= */
let FCLIP = null; // portapapeles de cuadros: sirve también para pegar en otra animación
async function readFrames(ids) {
  await flush(); await Promise.all([...pendingSaves]);
  const out = [];
  for (const f of P.frames) {
    if (!ids.has(f.id)) continue;
    const layers = [];
    for (const l of P.layers) layers.push(f.has[l.id] ? await DB.getBlob(bkey(P.id, f.id, l.id)) : null);
    out.push({ hold: holdOf(f), layers });
  }
  return { w: P.w, h: P.h, frames: out };
}
// mete los cuadros copiados en la animación (si el tamaño o las capas no coinciden, se ajustan)
async function insertFrames(clip, at) {
  const same = clip.w === P.w && clip.h === P.h, nl = P.layers.length, nfs = [];
  const sc = Math.min(P.w / clip.w, P.h / clip.h), dw = clip.w * sc, dh = clip.h * sc, ox = (P.w - dw) / 2, oy = (P.h - dh) / 2;
  for (const cf of clip.frames) {
    const nf = { id: uid(), has: {} }; if (cf.hold > 1) nf.hold = cf.hold;
    if (same && cf.layers.length <= nl) {
      for (let i = 0; i < cf.layers.length; i++) if (cf.layers[i]) { await DB.putBlob(bkey(P.id, nf.id, P.layers[i].id), cf.layers[i]); nf.has[P.layers[i].id] = true; }
    } else {
      const cvs = new Map();
      for (let i = 0; i < cf.layers.length; i++) {
        if (!cf.layers[i]) continue;
        const t = Math.min(i, nl - 1); let cv = cvs.get(t); if (!cv) { cv = mkCanvas(P.w, P.h); cvs.set(t, cv); }
        const bm = await createImageBitmap(cf.layers[i]); cv.getContext('2d').drawImage(bm, ox, oy, dw, dh); bm.close();
      }
      for (const [t, cv] of cvs) { await DB.putBlob(bkey(P.id, nf.id, P.layers[t].id), await canvasBlob(cv)); nf.has[P.layers[t].id] = true; }
    }
    nfs.push(nf);
  }
  P.frames.splice(at, 0, ...nfs);
  return nfs;
}
const idxOfIds = ids => P.frames.map((f, i) => ids.has(f.id) ? i : -1).filter(i => i >= 0);
function keepCur(curId, oldCur) { const i = P.frames.findIndex(f => f.id === curId); cur = i >= 0 ? i : clamp(oldCur, 0, P.frames.length - 1); }
async function groupPaste(clip, ids) {
  const ix = idxOfIds(ids), at = ix.length ? ix[ix.length - 1] + 1 : cur + 1;
  let made = [];
  await structOp(async () => { made = await insertFrames(clip, at); cur = at; });
  loadThumbs();
  return made;
}
const groupDelete = ids => structOp(() => {
  if (ids.size >= P.frames.length) { toast('Tiene que quedar al menos un cuadro'); return false; }
  const cid = P.frames[cur].id, oc = cur; P.frames = P.frames.filter(f => !ids.has(f.id)); keepCur(cid, oc);
});
const groupMove = (ids, d) => structOp(() => {
  const cid = P.frames[cur].id, oc = cur, F = P.frames, n = F.length; let moved = false;
  if (d < 0) { for (let i = 1; i < n; i++) if (ids.has(F[i].id) && !ids.has(F[i - 1].id)) { [F[i - 1], F[i]] = [F[i], F[i - 1]]; moved = true; } }
  else { for (let i = n - 2; i >= 0; i--) if (ids.has(F[i].id) && !ids.has(F[i + 1].id)) { [F[i + 1], F[i]] = [F[i], F[i + 1]]; moved = true; } }
  if (!moved) return false;
  keepCur(cid, oc);
});
const groupHold = (ids, h) => structOp(() => { for (const f of P.frames) if (ids.has(f.id)) { if (h > 1) f.hold = h; else delete f.hold; } });
function holdBox(ids, done) {
  const first = P.frames.find(f => ids.has(f.id)), h0 = first ? holdOf(first) : 1;
  const box = el('div', { class: 'topt', style: 'width:auto' }, el('div', { class: 'ptitle' }, ids.size > 1 ? `Duración de ${ids.size} cuadros` : 'Duración del cuadro'));
  const info = el('p', { class: 'help' });
  const txt = h => { info.textContent = h === 1 ? `Dura un tiempo (${(1 / P.fps * 1000).toFixed(0)} ms a ${P.fps} fps).` : `Se queda ${h} tiempos: ${(h / P.fps).toFixed(2)} s a ${P.fps} fps.`; };
  let cur_h = h0;
  const sl = slider('Tiempos que dura', 1, 24, h0, v => '×' + v, v => { cur_h = v; txt(v); });
  const row = el('div', { class: 'chips', style: 'margin-top:8px;gap:6px;flex-wrap:wrap' }, [1, 2, 3, 4, 6, 8, 12].map(v => { const c = el('button', { class: 'chip', style: 'padding:8px 11px' }, '×' + v); c.onclick = async () => { await groupHold(ids, v); done(); }; return c; }));
  const ok = el('button', { class: 'btn pri', style: 'width:100%;justify-content:center;margin-top:10px', onclick: async () => { await groupHold(ids, cur_h); done(); } }, 'Aplicar');
  txt(h0);
  box.append(sl, row, info, ok);
  return box;
}
function holdPopover(anchor, ids) { const box = holdBox(ids, () => closeOverlays()); box.style.width = '250px'; popover(anchor, box, 'top'); }
function framesViewer() {
  commitFloat();
  const sel = new Set();
  const grid = el('div', { class: 'fgrid' }), bar = el('div', { class: 'lbtns fbar' }), info = el('p', { class: 'ptext', style: 'margin:0 0 8px' });
  let sh = null, busy = false;
  const holdPanel = el('div', { class: 'hidden', style: 'margin-top:10px;padding:10px;border-radius:14px;background:var(--surf2)' });
  const btn = (icon, label, fn, dis) => el('button', { html: ic(icon) + `<span>${label}</span>`, disabled: !!dis || busy, onclick: async e => { if (busy) return; busy = true; const a = e.currentTarget; try { await fn(a); } finally { busy = false; if (sh && sh.sh.isConnected) draw(); } } });
  const draw = () => {
    for (const id of [...sel]) if (!P.frames.some(f => f.id === id)) sel.delete(id);
    grid.innerHTML = '';
    P.frames.forEach((f, i) => {
      const img = el('img', { alt: '' }); if (thumbURL.has(f.id)) img.src = thumbURL.get(f.id);
      const c = el('div', { class: 'fc' + (sel.has(f.id) ? ' sel' : '') + (i === cur ? ' cur' : ''), 'data-f': f.id, style: `aspect-ratio:${P.w}/${P.h};background:${P.bg}` }, img, el('span', { class: 'n' }, i + 1), holdOf(f) > 1 ? el('span', { class: 'hold' }, '×' + holdOf(f)) : null, el('span', { class: 'ck', html: ic('check') }));
      c.onclick = () => { if (busy) return; sel.has(f.id) ? sel.delete(f.id) : sel.add(f.id); draw(); };
      grid.append(c);
    });
    const k = sel.size, n = P.frames.length;
    info.textContent = (k ? `${k} ${k === 1 ? 'cuadro elegido' : 'cuadros elegidos'} de ${n}` : `${n} ${n === 1 ? 'cuadro' : 'cuadros'}. Toca los que quieras elegir.`) + (FCLIP ? ` · Copiados: ${FCLIP.frames.length}` : '');
    bar.innerHTML = '';
    const all = k === n;
    bar.append(
      btn('selall', all ? 'Ninguno' : 'Todos', () => { if (all) sel.clear(); else P.frames.forEach(f => sel.add(f.id)); }),
      btn('copy', 'Copiar', async () => { FCLIP = await readFrames(sel); toast(`${FCLIP.frames.length} ${FCLIP.frames.length === 1 ? 'cuadro copiado' : 'cuadros copiados'}`); }, !k),
      btn('clear', 'Cortar', async () => { if (sel.size >= P.frames.length) { toast('Tiene que quedar al menos un cuadro'); return; } FCLIP = await readFrames(sel); await groupDelete(sel); sel.clear(); toast(`${FCLIP.frames.length} cortados`); }, !k),
      btn('paste', 'Pegar', async () => { const made = await groupPaste(FCLIP, sel); sel.clear(); made.forEach(f => sel.add(f.id)); }, !FCLIP),
      btn('dup', 'Duplicar', async () => { const clip = await readFrames(sel); const made = await groupPaste(clip, sel); sel.clear(); made.forEach(f => sel.add(f.id)); }, !k),
      btn('left', 'Mover ◀', () => groupMove(sel, -1), !k),
      btn('right', 'Mover ▶', () => groupMove(sel, 1), !k),
      btn('timer', 'Duración', () => { holdPanel.innerHTML = ''; holdPanel.append(holdBox(new Set(sel), () => { holdPanel.classList.add('hidden'); draw(); })); holdPanel.classList.toggle('hidden'); }, !k),
      btn('open', 'Ir al cuadro', async () => { const i = idxOfIds(sel)[0]; sh.close(); await goFrame(i); }, k !== 1),
      btn('trash', 'Borrar', async () => { await groupDelete(sel); sel.clear(); }, !k));
  };
  sh = sheet('Visor de cuadros', el('div', null, info, grid, bar, holdPanel), { onClose: () => { buildStrip(); } });
  draw();
}
function clearLayer() {
  commitFloat();
  if (hiddenCheck()) return;
  if (layerOf(activeLayer).alock) { toast('Esta capa tiene el bloqueo de transparencia'); return; }
  const x = E.ctx[activeLayer];
  takeSnap(); x.clearRect(0, 0, P.w, P.h);
  recordPix(activeLayer, [0, 0, P.w, P.h]); markDirty(activeLayer); render();
}
function updCount() { if (P) $('#fcount').textContent = `${(playing ? PL.idx : cur) + 1} / ${P.frames.length}`; }
function thumbW() { return clamp(Math.round(62 * P.w / P.h), 36, 112); }
function buildStrip() {
  stripEl.innerHTML = '';
  const w = thumbW();
  P.frames.forEach((f, i) => {
    const img = el('img', { alt: '' }); if (thumbURL.has(f.id)) img.src = thumbURL.get(f.id);
    const d = el('div', { class: 'fr' + (i === cur ? ' cur' : ''), 'data-i': i, 'data-f': f.id, style: `width:${w}px;background:${P.bg}` }, img, el('span', { class: 'n' }, i + 1), holdOf(f) > 1 ? el('span', { class: 'hold' }, '×' + holdOf(f)) : null);
    stripEl.append(d);
  });
  stripEl.append(el('button', { class: 'fr add', html: ic('plus'), 'aria-label': 'Agregar cuadro' }));
  updCount(); scrollStrip(cur);
}
function updStripCur() {
  if (!stripEl) return;
  stripEl.querySelectorAll('.fr.cur').forEach(x => x.classList.remove('cur'));
  const it = stripEl.children[cur]; if (it) it.classList.add('cur');
  scrollStrip(cur);
}
function scrollStrip(i) {
  const it = stripEl.children[i]; if (!it) return;
  const l = it.offsetLeft, r = l + it.offsetWidth, sl = stripEl.scrollLeft, w = stripEl.clientWidth;
  if (l < sl + 8 || r > sl + w - 8) stripEl.scrollLeft = l - w / 2 + it.offsetWidth / 2;
}

/* ================= herramientas: trazo ================= */
// círculo que muestra el tamaño del borrador
const CUR = { x: 0, y: 0, show: false, t: null };
function curAt(ev) { const r = stage.getBoundingClientRect(); CUR.x = (ev.clientX - r.left - V.x) / V.s; CUR.y = (ev.clientY - r.top - V.y) / V.s; CUR.show = true; clearTimeout(CUR.t); }
function curHideSoon(ms) { clearTimeout(CUR.t); CUR.t = setTimeout(() => { CUR.show = false; render(); }, ms); }
function previewEraser() { const rr = ST.eraser.size / 2; CUR.x = (V.cw / 2 - V.x) / V.s; CUR.y = (Math.min(V.ch * 0.5, 36 + rr * V.s) - V.y) / V.s; CUR.show = true; render(); curHideSoon(1500); }
let SR = null;
function toP(ev) {
  const pen = ev.pointerType === 'pen';
  return { x: (ev.clientX - SR.left - V.x) / V.s, y: (ev.clientY - SR.top - V.y) / V.s, p: pen ? (ev.pressure > 0 ? ev.pressure : 0.5) : 1, pen };
}
function takeSnap() { snapCtx.globalCompositeOperation = 'copy'; snapCtx.drawImage(E.layers[activeLayer], 0, 0); snapCtx.globalCompositeOperation = 'source-over'; }
function boxR(bb) {
  const x0 = clamp(Math.floor(bb[0]), 0, P.w), y0 = clamp(Math.floor(bb[1]), 0, P.h);
  const x1 = clamp(Math.ceil(bb[2]), 0, P.w), y1 = clamp(Math.ceil(bb[3]), 0, P.h);
  return [x0, y0, Math.max(0, x1 - x0), Math.max(0, y1 - y0)];
}
function recordPix(lid, bb) {
  const [x, y, w, h] = boxR(bb); if (!w || !h) return;
  const before = snapCtx.getImageData(x, y, w, h);
  const after = E.ctx[lid].getImageData(x, y, w, h);
  pushUndo({ t: 'pix', f: E.frameId, l: lid, x, y, before, after, bytes: w * h * 8 });
}
function restoreFromSnap(lid, bb) {
  const [x, y, w, h] = boxR(bb); if (!w || !h) return;
  const c = E.ctx[lid]; c.clearRect(x, y, w, h); c.drawImage(snapC, x, y, w, h, x, y, w, h);
}
function hiddenCheck() {
  const l = layerOf(activeLayer);
  if (!l.visible) { toast('Esta capa está oculta'); return true; }
  if (l.locked) { toast('Esta capa está bloqueada'); return true; }
  return false;
}
/* ---- pinceles, simetría y trazos ---- */
const BRUSHES = [['pen', 'Tinta'], ['marker', 'Marcador'], ['brush', 'Pincel'], ['pencil', 'Grafito'], ['crayon', 'Crayón'], ['air', 'Aerógrafo'], ['water', 'Acuarela']];
const STAMPED = new Set(['pencil', 'crayon', 'air', 'water']);
const SPACING = { pencil: 0.14, crayon: 0.2, air: 0.14, water: 0.12 };
let rseed = 12345;
const rnd = () => { rseed = (rseed + 0x6D2B79F5) | 0; let t = Math.imul(rseed ^ (rseed >>> 15), 1 | rseed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
let spriteC = null, spriteKey = '';
function sprite(color, kind) {
  const key = color + kind; if (spriteC && spriteKey === key) return spriteC;
  const c = mkCanvas(64, 64), x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  const [r, gg, b] = hexToRgb(color), rgba = a => `rgba(${r},${gg},${b},${a})`;
  if (kind === 'water') { g.addColorStop(0, rgba(0.55)); g.addColorStop(0.75, rgba(0.65)); g.addColorStop(0.93, rgba(0.85)); g.addColorStop(1, rgba(0)); }
  else { g.addColorStop(0, rgba(1)); g.addColorStop(0.35, rgba(0.55)); g.addColorStop(1, rgba(0)); }
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); spriteC = c; spriteKey = key; return c;
}
// un sello del pincel (grafito y crayón = puntitos al azar; aerógrafo y acuarela = manchas suaves)
function stamp(c, brush, x, y, w) {
  const r = w / 2;
  if (brush === 'air' || brush === 'water') { c.save(); c.globalAlpha = brush === 'air' ? 0.16 : 0.05; c.drawImage(sprite(ST.color, brush), x - r, y - r, w, w); c.restore(); return; }
  const pencil = brush === 'pencil', n = pencil ? Math.ceil(r * 1.5) + 3 : Math.ceil(r * 1.8) + 3, dm = pencil ? 1.3 : 2.4;
  c.save(); c.fillStyle = ST.color;
  for (let i = 0; i < n; i++) {
    if (!pencil && rnd() < 0.3) continue;
    const a = rnd() * 6.2832, d = Math.sqrt(rnd()) * r, s = dm * (0.5 + rnd());
    c.globalAlpha = pencil ? 0.3 + rnd() * 0.6 : 0.45 + rnd() * 0.55;
    c.fillRect(x + Math.cos(a) * d - s / 2, y + Math.sin(a) * d - s / 2, s, s);
  }
  c.restore();
}
function symXf() {
  const m = ST.sym.mode, W = P.w, H = P.h, out = [];
  if (m === 'v' || m === 'vh') out.push([-1, 0, 0, 1, W, 0]);
  if (m === 'h' || m === 'vh') out.push([1, 0, 0, -1, 0, H]);
  if (m === 'vh') out.push([-1, 0, 0, -1, W, H]);
  if (m === 'rad') { const n = clamp(ST.sym.n | 0, 2, 12), cx = W / 2, cy = H / 2; for (let k = 1; k < n; k++) { const a = k * 2 * Math.PI / n, c = Math.cos(a), s = Math.sin(a); out.push([c, s, -s, c, cx - c * cx + s * cy, cy - s * cx - c * cy]); } }
  return out;
}
const SK = { active: false, xf: [] };
function symDraw(c, fn) { fn(); for (const m of SK.xf) { c.save(); c.transform(m[0], m[1], m[2], m[3], m[4], m[5]); fn(); c.restore(); } }
const sw = pr => {
  if (SK.erase) return SK.size;
  if (SK.brush === 'marker') return SK.size;
  if (SK.brush === 'brush') return Math.max(0.6, SK.size * (0.05 + 0.95 * Math.pow(pr, 1.4)));
  if (SK.stamped) return Math.max(1, SK.pen ? SK.size * (0.35 + 0.65 * pr) : SK.size);
  return SK.pen ? Math.max(0.6, SK.size * (0.15 + 0.85 * pr)) : SK.size;
};
function bb1(x, y, w) {
  const r = w / 2 + 2, b = SK.bb;
  if (x - r < b[0]) b[0] = x - r; if (y - r < b[1]) b[1] = y - r; if (x + r > b[2]) b[2] = x + r; if (y + r > b[3]) b[3] = y + r;
  if (SK.soft) { const d = SK.dr; if (!d) SK.dr = [x - r, y - r, x + r, y + r]; else { if (x - r < d[0]) d[0] = x - r; if (y - r < d[1]) d[1] = y - r; if (x + r > d[2]) d[2] = x + r; if (y + r > d[3]) d[3] = y + r; } }
}
function bbAdd(x, y, w) { bb1(x, y, w); for (const m of SK.xf) bb1(m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5], w); }
// borrador con opacidad: el trazo se dibuja aparte y se aplica de una vez (sin sumar al cruzarse)
function applySoft() {
  if (!SK.soft || !SK.dr) return;
  const [x, y, w, h] = boxR(SK.dr); SK.dr = null;
  if (!w || !h) return;
  const lc = E.ctx[activeLayer];
  lc.save(); lc.clearRect(x, y, w, h); lc.drawImage(snapC, x, y, w, h, x, y, w, h);
  lc.globalCompositeOperation = 'destination-out'; lc.globalAlpha = ST.eraser.opacity;
  lc.drawImage(strokeC, x, y, w, h, x, y, w, h); lc.restore();
}
function stampLine(c, A, B, w) {
  const d = Math.hypot(B.x - A.x, B.y - A.y), sp = Math.max(0.8, w * SPACING[SK.brush]);
  let t = SK.carry;
  while (t <= d) { const k = d ? t / d : 0, x = A.x + (B.x - A.x) * k, y = A.y + (B.y - A.y) * k; symDraw(c, () => stamp(c, SK.brush, x, y, w)); t += sp; }
  SK.carry = t - d;
}
function strokeStart(p) {
  if (hiddenCheck()) return false;
  if (tool === 'eraser' && layerOf(activeLayer).alock) { toast('El borrador no funciona con el bloqueo de transparencia'); return false; }
  takeSnap();
  if (tool === 'pen' && ST.brush === 'brush' && !p.pen) p = { ...p, p: 0.55 };
  SK.active = true; SK.erase = tool === 'eraser'; SK.shape = null;
  SK.brush = SK.erase ? 'pen' : ST.brush; SK.stamped = STAMPED.has(SK.brush); SK.amul = SK.brush === 'marker' ? 0.8 : 1;
  SK.size = SK.erase ? ST.eraser.size : ST.pen.size; SK.pen = p.pen; SK.xf = symXf();
  SK.k = SK.erase ? 1 : 1 - (ST.pen.smooth / 100) * 0.82;
  SK.sm = { ...p }; SK.prev = { ...p }; SK.mid = { x: p.x, y: p.y }; SK.raw = p; SK.rawPrev = p; SK.len = 0; SK.bb = [p.x, p.y, p.x, p.y];
  SK.soft = SK.erase && ST.eraser.opacity < 0.999; SK.dr = null;
  const c = SK.ctx = (SK.erase && !SK.soft) ? E.ctx[activeLayer] : strokeCtx;
  if (c === strokeCtx) strokeCtx.clearRect(0, 0, P.w, P.h);
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  c.strokeStyle = c.fillStyle = SK.erase ? '#000' : ST.color;
  if (SK.erase && !SK.soft) c.globalCompositeOperation = 'destination-out';
  const w = sw(p.p);
  SK.carry = Math.max(0.8, w * (SPACING[SK.brush] || 1));
  if (SK.stamped) symDraw(c, () => stamp(c, SK.brush, p.x, p.y, w));
  else symDraw(c, () => { c.beginPath(); c.arc(p.x, p.y, w / 2, 0, Math.PI * 2); c.fill(); });
  bbAdd(p.x, p.y, w); applySoft();
  render(); return true;
}
function seg(a, b) {
  const c = SK.ctx, mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, w = sw((a.p + b.p) / 2);
  if (SK.stamped) stampLine(c, SK.mid, mid, w);
  else symDraw(c, () => { c.lineWidth = w; c.beginPath(); c.moveTo(SK.mid.x, SK.mid.y); c.quadraticCurveTo(a.x, a.y, mid.x, mid.y); c.stroke(); });
  bbAdd(a.x, a.y, w); bbAdd(mid.x, mid.y, w); SK.mid = mid;
}
function strokeAdd(p) {
  const prevRaw = SK.raw; SK.raw = p;
  if (SK.brush === 'brush' && !SK.pen) { const sp = Math.hypot(p.x - prevRaw.x, p.y - prevRaw.y); p = { ...p, p: clamp(1.05 - sp * 0.045, 0.22, 1) }; }
  const k = SK.k;
  const s = { x: SK.sm.x + (p.x - SK.sm.x) * k, y: SK.sm.y + (p.y - SK.sm.y) * k, p: SK.sm.p + (p.p - SK.sm.p) * 0.6 };
  SK.sm = s;
  const d = Math.hypot(s.x - SK.prev.x, s.y - SK.prev.y);
  if (d < 0.35) return;
  seg(SK.prev, s); SK.prev = s; SK.len += d;
}
// pega el trazo (o la forma) que se dibujó aparte sobre la capa
function commitStroke() {
  const lc = E.ctx[activeLayer]; lc.save(); lc.globalAlpha = ST.pen.opacity * (SK.amul || 1);
  if (layerOf(activeLayer).alock) lc.globalCompositeOperation = 'source-atop';
  lc.drawImage(strokeC, 0, 0); lc.restore();
  strokeCtx.clearRect(0, 0, P.w, P.h); pushRecent(ST.color, true);
}
function strokeEnd(p) {
  if (!SK.active) return;
  const c = SK.ctx, t = p || SK.raw;
  if (t && SK.len > 0) {
    const w = sw(SK.prev.p);
    if (SK.stamped) stampLine(c, SK.mid, t, w);
    else symDraw(c, () => { c.lineWidth = w; c.beginPath(); c.moveTo(SK.mid.x, SK.mid.y); c.quadraticCurveTo(SK.prev.x, SK.prev.y, t.x, t.y); c.stroke(); });
    bbAdd(t.x, t.y, w);
  }
  c.restore(); SK.active = false;
  if (SK.soft) { applySoft(); strokeCtx.clearRect(0, 0, P.w, P.h); }
  if (!SK.erase) commitStroke();
  recordPix(activeLayer, SK.bb); markDirty(activeLayer); render();
}
function strokeCancel() {
  if (!SK.active) return;
  if (SK.shape) { shapeCancel(); return; }
  SK.ctx.restore(); SK.active = false;
  if (SK.erase) restoreFromSnap(activeLayer, SK.bb);
  if (!SK.erase || SK.soft) strokeCtx.clearRect(0, 0, P.w, P.h);
  render();
}
/* ---- formas ---- */
function shapeDraw(c, kind, a, b, fill, size, prop) {
  let bx = b.x, by = b.y;
  if (prop) {
    if (kind === 'line' || kind === 'arrow') { const ang = Math.atan2(by - a.y, bx - a.x), q = Math.round(ang / (Math.PI / 12)) * (Math.PI / 12), d = Math.hypot(bx - a.x, by - a.y); bx = a.x + Math.cos(q) * d; by = a.y + Math.sin(q) * d; }
    else { const m = Math.max(Math.abs(bx - a.x), Math.abs(by - a.y)); bx = a.x + (bx >= a.x ? 1 : -1) * m; by = a.y + (by >= a.y ? 1 : -1) * m; }
  }
  c.beginPath();
  if (kind === 'line' || kind === 'arrow') {
    c.moveTo(a.x, a.y); c.lineTo(bx, by);
    if (kind === 'arrow') { const ang = Math.atan2(by - a.y, bx - a.x), L = Math.max(12, size * 3.2); for (const s of [-1, 1]) { c.moveTo(bx, by); c.lineTo(bx - Math.cos(ang + s * 0.5) * L, by - Math.sin(ang + s * 0.5) * L); } }
    c.stroke(); return [bx, by];
  }
  if (kind === 'rect') c.rect(Math.min(a.x, bx), Math.min(a.y, by), Math.abs(bx - a.x), Math.abs(by - a.y));
  else if (kind === 'ellipse') c.ellipse((a.x + bx) / 2, (a.y + by) / 2, Math.abs(bx - a.x) / 2 + 0.01, Math.abs(by - a.y) / 2 + 0.01, 0, 0, Math.PI * 2);
  else if (kind === 'triangle') { c.moveTo((a.x + bx) / 2, a.y); c.lineTo(bx, by); c.lineTo(a.x, by); c.closePath(); }
  if (fill) c.fill(); else c.stroke();
  return [bx, by];
}
function shapeRedraw() {
  const c = strokeCtx, a = SK.shape.a; c.clearRect(0, 0, P.w, P.h);
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = SK.size; c.strokeStyle = c.fillStyle = ST.color;
  let e = [a.x, a.y]; symDraw(c, () => { e = shapeDraw(c, ST.shape.kind, a, SK.shape.b, ST.shape.fill, SK.size, ST.shape.prop); });
  c.restore();
  SK.bb = [a.x, a.y, a.x, a.y];
  const pad = SK.size + (ST.shape.kind === 'arrow' ? Math.max(24, SK.size * 6.4) : 0);
  for (const q of [[a.x, a.y], [e[0], e[1]], [a.x, e[1]], [e[0], a.y]]) bbAdd(q[0], q[1], pad);
}
function shapeStart(p) {
  if (hiddenCheck()) return false;
  takeSnap();
  Object.assign(SK, { active: true, erase: false, soft: false, dr: null, brush: 'pen', stamped: false, amul: 1, size: ST.pen.size, pen: p.pen, xf: symXf(), shape: { a: p, b: p }, len: 0, bb: [p.x, p.y, p.x, p.y] });
  SK.ctx = strokeCtx; shapeRedraw(); render(); return true;
}
function shapeMove(p) { if (!SK.active || !SK.shape) return; SK.shape.b = p; shapeRedraw(); render(); }
function shapeEnd(p) {
  if (!SK.active || !SK.shape) return;
  if (p) SK.shape.b = p;
  if (Math.hypot(SK.shape.b.x - SK.shape.a.x, SK.shape.b.y - SK.shape.a.y) * V.s < 4) { shapeCancel(); return; }
  shapeRedraw(); SK.active = false; SK.shape = null;
  commitStroke(); recordPix(activeLayer, SK.bb); markDirty(activeLayer); render();
}
function shapeCancel() { SK.active = false; SK.shape = null; strokeCtx.clearRect(0, 0, P.w, P.h); render(); }
/* ---- regla ---- */
const RU = { on: false, a: { x: 0, y: 0 }, b: { x: 0, y: 0 }, op: null };
function ruInit() { RU.a = { x: P.w * 0.15, y: P.h * 0.5 }; RU.b = { x: P.w * 0.85, y: P.h * 0.5 }; RU.op = null; }
function ruHit(p) {
  if (!RU.on) return null;
  const s = V.s, m = { x: (RU.a.x + RU.b.x) / 2, y: (RU.a.y + RU.b.y) / 2 };
  if (Math.hypot(p.x - RU.a.x, p.y - RU.a.y) * s < 26) return 'a';
  if (Math.hypot(p.x - RU.b.x, p.y - RU.b.y) * s < 26) return 'b';
  if (Math.hypot(p.x - m.x, p.y - m.y) * s < 26) return 'm';
  const dx = RU.b.x - RU.a.x, dy = RU.b.y - RU.a.y, L2 = dx * dx + dy * dy || 1, t = ((p.x - RU.a.x) * dx + (p.y - RU.a.y) * dy) / L2;
  if (t < -0.02 || t > 1.02) return null;
  return Math.hypot(p.x - (RU.a.x + t * dx), p.y - (RU.a.y + t * dy)) * s < 26 ? 'line' : null;
}
function ruProj(p) {
  const dx = RU.b.x - RU.a.x, dy = RU.b.y - RU.a.y, L2 = dx * dx + dy * dy || 1, t = clamp(((p.x - RU.a.x) * dx + (p.y - RU.a.y) * dy) / L2, -0.02, 1.02);
  return { ...p, x: RU.a.x + t * dx, y: RU.a.y + t * dy };
}
function ruMove(p) {
  const o = RU.op; if (!o) return;
  if (o.t === 'a') RU.a = { x: p.x, y: p.y }; else if (o.t === 'b') RU.b = { x: p.x, y: p.y };
  else { const dx = p.x - o.p0.x, dy = p.y - o.p0.y; RU.a = { x: o.a0.x + dx, y: o.a0.y + dy }; RU.b = { x: o.b0.x + dx, y: o.b0.y + dy }; }
  render();
}
/* ---- texto ---- */
const FONTS = { sans: 'system-ui,"Segoe UI",Roboto,sans-serif', serif: 'Georgia,"Times New Roman",serif', mono: 'ui-monospace,Menlo,Consolas,monospace', hand: '"Comic Sans MS","Marker Felt","Segoe Print",cursive', black: 'Impact,"Arial Black",sans-serif' };

/* ================= relleno ================= */
function floodMask(d32, W, H, sx, sy, tol) {
  const t = d32[sy * W + sx];
  const tr = t & 255, tg = (t >>> 8) & 255, tb = (t >>> 16) & 255, ta = t >>> 24;
  const clear = ta < 10;
  const same = c => {
    const a = c >>> 24;
    if (clear) return a <= tol;
    return Math.abs((c & 255) - tr) <= tol && Math.abs(((c >>> 8) & 255) - tg) <= tol && Math.abs(((c >>> 16) & 255) - tb) <= tol && Math.abs(a - ta) <= tol;
  };
  const m = new Uint8Array(W * H);
  const st = [sx, sy];
  let minx = sx, maxx = sx, miny = sy, maxy = sy;
  while (st.length) {
    const y = st.pop(), x = st.pop();
    const row = y * W;
    if (m[row + x] || !same(d32[row + x])) continue;
    let l = x, r = x;
    while (l > 0 && !m[row + l - 1] && same(d32[row + l - 1])) l--;
    while (r < W - 1 && !m[row + r + 1] && same(d32[row + r + 1])) r++;
    for (let k = l; k <= r; k++) m[row + k] = 1;
    if (l < minx) minx = l; if (r > maxx) maxx = r; if (y < miny) miny = y; if (y > maxy) maxy = y;
    for (const ny of [y - 1, y + 1]) {
      if (ny < 0 || ny >= H) continue;
      const nr = ny * W; let inSpan = false;
      for (let k = l; k <= r; k++) {
        const ok = !m[nr + k] && same(d32[nr + k]);
        if (ok && !inSpan) { st.push(k, ny); inSpan = true; } else if (!ok) inSpan = false;
      }
    }
  }
  return { m, bb: [minx, miny, maxx, maxy] };
}
function doFill(p) {
  if (hiddenCheck()) return;
  const W = P.w, H = P.h, x = Math.floor(p.x), y = Math.floor(p.y);
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const lx = E.ctx[activeLayer];
  let ref;
  if (ST.fill.all) {
    if (!refC) { refC = mkCanvas(W, H); refCtx = refC.getContext('2d', { willReadFrequently: true }); }
    refCtx.clearRect(0, 0, W, H);
    paintLayers(refCtx, W, H, l => E.layers[l.id]);
    ref = refCtx.getImageData(0, 0, W, H).data;
  } else ref = lx.getImageData(0, 0, W, H).data;
  const [fr, fg, fb] = hexToRgb(ST.color), alock = !!layerOf(activeLayer).alock;
  const { m, bb } = floodMask(new Uint32Array(ref.buffer), W, H, x, y, ST.fill.tol);
  const R = 2;
  const bx0 = Math.max(0, bb[0] - R), by0 = Math.max(0, bb[1] - R), bx1 = Math.min(W - 1, bb[2] + R), by1 = Math.min(H - 1, bb[3] + R);
  for (let pass = 0; pass < R; pass++) {
    const mark = 2 + pass;
    for (let yy = by0; yy <= by1; yy++) for (let xx = bx0; xx <= bx1; xx++) {
      const i = yy * W + xx; if (m[i]) continue;
      let v;
      if ((xx > 0 && (v = m[i - 1]) && v < mark) || (xx < W - 1 && (v = m[i + 1]) && v < mark) || (yy > 0 && (v = m[i - W]) && v < mark) || (yy < H - 1 && (v = m[i + W]) && v < mark)) m[i] = mark;
    }
  }
  takeSnap();
  const bw = bx1 - bx0 + 1, bh = by1 - by0 + 1;
  const img = lx.getImageData(bx0, by0, bw, bh), d = img.data;
  for (let yy = 0; yy < bh; yy++) for (let xx = 0; xx < bw; xx++) {
    const v = m[(by0 + yy) * W + bx0 + xx]; if (!v) continue;
    const o = (yy * bw + xx) * 4;
    if (alock && d[o + 3] === 0) continue;
    if (v === 1) { d[o] = fr; d[o + 1] = fg; d[o + 2] = fb; if (!alock) d[o + 3] = 255; }
    else { const ea = d[o + 3] / 255; d[o] = d[o] * ea + fr * (1 - ea); d[o + 1] = d[o + 1] * ea + fg * (1 - ea); d[o + 2] = d[o + 2] * ea + fb * (1 - ea); if (!alock) d[o + 3] = 255; }
  }
  lx.putImageData(img, bx0, by0);
  recordPix(activeLayer, [bx0, by0, bx1 + 1, by1 + 1]); markDirty(activeLayer); pushRecent(ST.color, true); render();
}

/* ================= cuentagotas ================= */
let pickPrev = null;
function sampleAt(p) {
  const x = clamp(Math.floor(p.x), 0, P.w - 1), y = clamp(Math.floor(p.y), 0, P.h - 1);
  if (!px1) px1 = mkCanvas(1, 1).getContext('2d', { willReadFrequently: true });
  const c = px1; c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.fillStyle = P.bg; c.fillRect(0, 0, 1, 1);
  paintLayers(c, 1, 1, l => E.layers[l.id], null, [x, y, 1, 1]);
  const d = c.getImageData(0, 0, 1, 1).data; return rgbToHex(d[0], d[1], d[2]);
}
function pickLive(p) { if (pickPrev == null) pickPrev = ST.color; ST.color = sampleAt(p); updSide(); }
function pickDone() { if (pickPrev == null) return; pickPrev = null; pushRecent(ST.color); setTool(prevTool === 'pen' || prevTool === 'fill' ? prevTool : lastDraw); }
function pickCancel() { if (pickPrev != null) { ST.color = pickPrev; pickPrev = null; updSide(); } }

/* ================= lazo ================= */
const LZ = { phase: null, path: [], float: null, op: null, clip: null };
function polyArea(pts) { let a = 0; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) a += (pts[j].x + pts[i].x) * (pts[j].y - pts[i].y); return Math.abs(a / 2); }
function floatHandle() { const hx = LZ.bw / 2 * LZ.s, hy = LZ.bh / 2 * LZ.s, cs = Math.cos(LZ.r), sn = Math.sin(LZ.r); return { x: LZ.cx + hx * cs - hy * sn, y: LZ.cy + hx * sn + hy * cs }; }
function hitFloat(p) {
  if (LZ.q) { if (qHit(p) >= 0) return 'q'; }
  const h = LZ.q ? { x: 1e9, y: 1e9 } : floatHandle(); if (Math.hypot(p.x - h.x, p.y - h.y) * V.s < 30) return 'handle';
  const dx = p.x - LZ.cx, dy = p.y - LZ.cy, cs = Math.cos(-LZ.r), sn = Math.sin(-LZ.r);
  const lx = (dx * cs - dy * sn) / LZ.s, ly = (dx * sn + dy * cs) / LZ.s, pad = 16 / (V.s * LZ.s);
  return (Math.abs(lx) <= LZ.bw / 2 + pad && Math.abs(ly) <= LZ.bh / 2 + pad) ? 'in' : null;
}
function floatBox() {
  const cs = Math.cos(LZ.r), sn = Math.sin(LZ.r), hw = LZ.bw / 2 * LZ.s, hh = LZ.bh / 2 * LZ.s;
  const xs = [], ys = [];
  if (LZ.q) { for (let i = 0; i < 4; i++) { const w = qWorld(i); xs.push(w.x); ys.push(w.y); } return [Math.min(...xs) - 2, Math.min(...ys) - 2, Math.max(...xs) + 2, Math.max(...ys) + 2]; }
  for (const [a, b] of [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]]) { xs.push(LZ.cx + a * cs - b * sn); ys.push(LZ.cy + a * sn + b * cs); }
  return [Math.min(...xs) - 2, Math.min(...ys) - 2, Math.max(...xs) + 2, Math.max(...ys) + 2];
}
function union(a, b) { if (!a) return b; if (!b) return a; return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]; }
function lift(path) {
  if (hiddenCheck()) return;
  if (layerOf(activeLayer).alock) { toast('Esta capa tiene el bloqueo de transparencia'); return; }
  const xs = path.map(q => q.x), ys = path.map(q => q.y);
  const [bx, by, bw, bh] = boxR([Math.min(...xs) - 1, Math.min(...ys) - 1, Math.max(...xs) + 1, Math.max(...ys) + 1]);
  if (bw < 2 || bh < 2) return;
  takeSnap();
  const f = mkCanvas(bw, bh), fx = f.getContext('2d');
  fx.save(); fx.translate(-bx, -by); pathTo(fx, path); fx.clip(); fx.drawImage(E.layers[activeLayer], 0, 0); fx.restore();
  const lc = E.ctx[activeLayer]; lc.save(); pathTo(lc, path); lc.globalCompositeOperation = 'destination-out'; lc.fill(); lc.restore();
  Object.assign(LZ, { phase: 'float', float: f, bw, bh, cx: bx + bw / 2, cy: by + bh / 2, s: 1, r: 0, flip: false, box: [bx, by, bx + bw, by + bh], layer: activeLayer, frame: E.frameId, path: [] });
  updSelBar(); updUndo(); render();
}
function stampFloat() {
  const c = E.ctx[LZ.layer];
  c.save(); if (layerOf(LZ.layer) && layerOf(LZ.layer).alock) c.globalCompositeOperation = 'source-atop';
  c.translate(LZ.cx, LZ.cy); c.rotate(LZ.r); c.scale(LZ.s * (LZ.flip ? -1 : 1), LZ.s);
  c.drawImage(LZ.float, -LZ.bw / 2, -LZ.bh / 2); c.restore();
}
function commitFloat() {
  if (LZ.phase === 'path') { LZ.phase = null; LZ.path = []; render(); }
  if (LZ.phase !== 'float') return;
  bakePersp();
  if (LZ.frame === E.frameId && E.ctx[LZ.layer]) {
    stampFloat();
    recordPix(LZ.layer, union(LZ.box, floatBox())); markDirty(LZ.layer);
  }
  LZ.phase = null; LZ.float = null; LZ.op = null;
  updSelBar(); updUndo(); render();
}
function cancelFloat() {
  if (LZ.phase !== 'float') return;
  LZ.q = null;
  if (LZ.box && LZ.frame === E.frameId) restoreFromSnap(LZ.layer, LZ.box);
  LZ.phase = null; LZ.float = null; LZ.op = null;
  updSelBar(); updUndo(); render();
}
function bakedFloat() { const c = mkCanvas(LZ.bw, LZ.bh), x = c.getContext('2d'); if (LZ.flip) { x.translate(LZ.bw, 0); x.scale(-1, 1); } x.drawImage(LZ.float, 0, 0); return c; }
function copySel() { if (LZ.phase !== 'float') return; bakePersp(); LZ.clip = { c: bakedFloat(), bw: LZ.bw, bh: LZ.bh, cx: LZ.cx, cy: LZ.cy, s: LZ.s, r: LZ.r }; toast('Copiado. Ve a otro cuadro y toca «Pegar»'); updSelBar(); }
function stampSel() {
  if (LZ.phase !== 'float') return;
  bakePersp(); updSelBar();
  stampFloat(); recordPix(LZ.layer, union(LZ.box, floatBox())); markDirty(LZ.layer);
  takeSnap(); LZ.box = null; LZ.cx += 24 / V.s; LZ.cy += 24 / V.s; render();
}
function flipSel() { if (LZ.phase === 'float') { bakePersp(); updSelBar(); LZ.flip = !LZ.flip; render(); } }
function deleteSel() {
  if (LZ.phase !== 'float') return;
  LZ.q = null;
  if (LZ.box) { recordPix(LZ.layer, LZ.box); markDirty(LZ.layer); }
  LZ.phase = null; LZ.float = null; updSelBar(); updUndo(); render();
}
function promptMulti(title, ok = 'Añadir') {
  return new Promise(res => {
    let done = false, s;
    const ta = el('textarea', { class: 'field ta', rows: 4, maxlength: 300, placeholder: 'Escribe aquí…' });
    const fin = v => { if (done) return; done = true; s.close(); res(v); };
    s = sheet(title, el('div', null, ta, el('div', { class: 'btns' }, el('button', { class: 'btn', onclick: () => fin(null) }, 'Cancelar'), el('button', { class: 'btn pri', onclick: () => fin(ta.value.replace(/\s+$/, '') || null) }, ok))),
      { onClose: () => { if (!done) { done = true; res(null); } } });
    setTimeout(() => ta.focus(), 60);
  });
}
function makeTextFloat(txt, p) {
  const T = ST.text, fs = 96, lh = Math.round(fs * 1.2), lines = txt.split('\n');
  const font = `${T.italic ? 'italic ' : ''}${T.bold ? 'bold ' : ''}${fs}px ${FONTS[T.font] || FONTS.sans}`;
  const m = mkCanvas(1, 1).getContext('2d'); m.font = font;
  const w = Math.min(4000, Math.ceil(Math.max(...lines.map(l => m.measureText(l).width))) + 24), h = lh * lines.length + 16;
  const c = mkCanvas(w, h), x = c.getContext('2d'); x.font = font; x.fillStyle = ST.color; x.textBaseline = 'middle'; x.textAlign = 'left';
  lines.forEach((l, i) => x.fillText(l, 12, 8 + lh * (i + 0.5)));
  const sc = Math.min(P.h * 0.07 / lh, P.w * 0.95 / w);
  takeSnap();
  Object.assign(LZ, { phase: 'float', float: c, bw: w, bh: h, cx: p.x, cy: p.y, s: sc, r: 0, flip: false, box: null, layer: activeLayer, frame: E.frameId });
  updSelBar(); updUndo(); render();
}
async function textAt(p) {
  commitFloat(); if (hiddenCheck()) return;
  const t = await promptMulti('Texto');
  if (!t || !P) return;
  makeTextFloat(t, p);
}
/* ---- perspectiva de la selección ---- */
function sqToQuad(q) {
  const [x0, y0] = q[0], [x1, y1] = q[1], [x2, y2] = q[2], [x3, y3] = q[3];
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
  let g = 0, h = 0;
  if (Math.abs(dx3) > 1e-9 || Math.abs(dy3) > 1e-9) { const den = dx1 * dy2 - dx2 * dy1 || 1e-9; g = (dx3 * dy2 - dx2 * dy3) / den; h = (dx1 * dy3 - dx3 * dy1) / den; }
  const a = x1 - x0 + g * x1, b = x3 - x0 + h * x3, d = y1 - y0 + g * y1, e = y3 - y0 + h * y3;
  return (u, v) => { const w = g * u + h * v + 1; return [(a * u + b * v + x0) / w, (d * u + e * v + y0) / w]; };
}
function drawTri(c, img, s0, s1, s2, d0, d1, d2) {
  const det = (s1[0] - s0[0]) * (s2[1] - s0[1]) - (s2[0] - s0[0]) * (s1[1] - s0[1]); if (Math.abs(det) < 1e-9) return;
  const A = ((d1[0] - d0[0]) * (s2[1] - s0[1]) - (d2[0] - d0[0]) * (s1[1] - s0[1])) / det;
  const C = ((d2[0] - d0[0]) * (s1[0] - s0[0]) - (d1[0] - d0[0]) * (s2[0] - s0[0])) / det;
  const B = ((d1[1] - d0[1]) * (s2[1] - s0[1]) - (d2[1] - d0[1]) * (s1[1] - s0[1])) / det;
  const D = ((d2[1] - d0[1]) * (s1[0] - s0[0]) - (d1[1] - d0[1]) * (s2[0] - s0[0])) / det;
  const E_ = d0[0] - A * s0[0] - C * s0[1], F = d0[1] - B * s0[0] - D * s0[1];
  const cx = (d0[0] + d1[0] + d2[0]) / 3, cy = (d0[1] + d1[1] + d2[1]) / 3;
  c.save(); c.beginPath();
  [d0, d1, d2].forEach((q, i) => { const l = Math.hypot(q[0] - cx, q[1] - cy) || 1, x = q[0] + (q[0] - cx) / l * 0.7, y = q[1] + (q[1] - cy) / l * 0.7; i ? c.lineTo(x, y) : c.moveTo(x, y); });
  c.closePath(); c.clip(); c.transform(A, B, C, D, E_, F); c.drawImage(img, 0, 0); c.restore();
}
// dibuja la imagen deformada para que sus 4 esquinas queden en q (coordenadas del mismo sistema que el contexto)
function drawWarp(c, img, q, bw, bh, N = 10) {
  const f = sqToQuad(q), P_ = [];
  for (let j = 0; j <= N; j++) { P_[j] = []; for (let i = 0; i <= N; i++) P_[j][i] = f(i / N, j / N); }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const s00 = [i / N * bw, j / N * bh], s10 = [(i + 1) / N * bw, j / N * bh], s11 = [(i + 1) / N * bw, (j + 1) / N * bh], s01 = [i / N * bw, (j + 1) / N * bh];
    drawTri(c, img, s00, s10, s11, P_[j][i], P_[j][i + 1], P_[j + 1][i + 1]);
    drawTri(c, img, s00, s11, s01, P_[j][i], P_[j + 1][i + 1], P_[j + 1][i]);
  }
}
function bakePersp() {
  if (LZ.phase !== 'float' || !LZ.q) return;
  const q = LZ.q, xs = q.map(a => a[0]), ys = q.map(a => a[1]);
  const x0 = Math.min(...xs), y0 = Math.min(...ys), x1 = Math.max(...xs), y1 = Math.max(...ys);
  let w = Math.max(2, Math.ceil(x1 - x0)), h = Math.max(2, Math.ceil(y1 - y0));
  const k = Math.min(1, 4096 / Math.max(w, h)); w = Math.max(2, Math.round(w * k)); h = Math.max(2, Math.round(h * k));
  const c = mkCanvas(w, h), x = c.getContext('2d'); x.scale(k, k); x.translate(-x0, -y0);
  drawWarp(x, LZ.float, q, LZ.bw, LZ.bh, 14);
  const lx = (x0 + x1) / 2, ly = (y0 + y1) / 2, cs = Math.cos(LZ.r), sn = Math.sin(LZ.r);
  LZ.cx += LZ.s * (cs * lx - sn * ly); LZ.cy += LZ.s * (sn * lx + cs * ly);
  LZ.s /= k; LZ.float = c; LZ.bw = w; LZ.bh = h; LZ.q = null;
}
function togglePersp() {
  if (LZ.phase !== 'float') return;
  if (LZ.q) { bakePersp(); }
  else {
    if (LZ.flip) { LZ.float = bakedFloat(); LZ.flip = false; }
    const hw = LZ.bw / 2, hh = LZ.bh / 2; LZ.q = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]];
    toast('Arrastra las 4 esquinas. Toca «Fijar» cuando termines.');
  }
  updSelBar(); render();
}
function qWorld(i) { const a = LZ.q[i], cs = Math.cos(LZ.r), sn = Math.sin(LZ.r); return { x: LZ.cx + LZ.s * (a[0] * cs - a[1] * sn), y: LZ.cy + LZ.s * (a[0] * sn + a[1] * cs) }; }
function qHit(p) { if (!LZ.q) return -1; let b = -1, bd = 30 / V.s; for (let i = 0; i < 4; i++) { const w = qWorld(i), d = Math.hypot(p.x - w.x, p.y - w.y); if (d < bd) { bd = d; b = i; } } return b; }
function qSet(i, p) { const dx = p.x - LZ.cx, dy = p.y - LZ.cy, cs = Math.cos(-LZ.r), sn = Math.sin(-LZ.r); LZ.q[i] = [(dx * cs - dy * sn) / LZ.s, (dx * sn + dy * cs) / LZ.s]; }
function pasteSel() {
  if (!LZ.clip) return;
  commitFloat(); if (hiddenCheck()) return;
  if (tool !== 'lasso') setTool('lasso');
  takeSnap();
  const k = LZ.clip, c = mkCanvas(k.bw, k.bh); c.getContext('2d').drawImage(k.c, 0, 0);
  Object.assign(LZ, { phase: 'float', float: c, bw: k.bw, bh: k.bh, cx: k.cx, cy: k.cy, s: k.s, r: k.r, flip: false, box: null, layer: activeLayer, frame: E.frameId });
  updSelBar(); updUndo(); render();
}
function selectAll() { commitFloat(); lift([{ x: 0, y: 0 }, { x: P.w, y: 0 }, { x: P.w, y: P.h }, { x: 0, y: P.h }]); }
function lassoDown(p) {
  if (LZ.phase === 'float') {
    const h = hitFloat(p);
    if (h === 'q') { LZ.op = { t: 'q', i: qHit(p) }; return; }
    if (h === 'handle') { LZ.op = { t: 'x', v0: { x: p.x - LZ.cx, y: p.y - LZ.cy }, s0: LZ.s, r0: LZ.r }; return; }
    if (h === 'in') { LZ.op = { t: 'm', p0: p, c0: { x: LZ.cx, y: LZ.cy } }; return; }
    commitFloat();
  }
  LZ.op = null; LZ.phase = 'path'; LZ.path = [{ x: p.x, y: p.y }]; render();
}
function lassoMove(p) {
  if (LZ.op) {
    if (LZ.op.t === 'q') { qSet(LZ.op.i, p); }
    else if (LZ.op.t === 'm') { LZ.cx = LZ.op.c0.x + p.x - LZ.op.p0.x; LZ.cy = LZ.op.c0.y + p.y - LZ.op.p0.y; }
    else {
      const v = { x: p.x - LZ.cx, y: p.y - LZ.cy }, d0 = Math.hypot(LZ.op.v0.x, LZ.op.v0.y) || 1;
      LZ.s = clamp(LZ.op.s0 * Math.hypot(v.x, v.y) / d0, 0.05, 20);
      let r = LZ.op.r0 + Math.atan2(v.y, v.x) - Math.atan2(LZ.op.v0.y, LZ.op.v0.x);
      const q = Math.round(r / (Math.PI / 2)) * (Math.PI / 2); if (Math.abs(r - q) < 0.06) r = q;
      LZ.r = r;
    }
    render(); return;
  }
  if (LZ.phase === 'path') { const q = LZ.path[LZ.path.length - 1]; if (Math.hypot(p.x - q.x, p.y - q.y) * V.s > 3) { LZ.path.push({ x: p.x, y: p.y }); render(); } }
}
function lassoUp() {
  if (LZ.op) { LZ.op = null; return; }
  if (LZ.phase === 'path') {
    const path = LZ.path; LZ.path = []; LZ.phase = null;
    if (path.length < 3 || polyArea(path) * V.s * V.s < 150) {
      // doble toque con el lazo = seleccionar todo
      const now = performance.now(), q = path[0], lt = LZ.lastTap;
      if (lt && now - lt.t < 450 && Math.hypot(q.x - lt.x, q.y - lt.y) * V.s < 30) { LZ.lastTap = null; render(); selectAll(); return; }
      LZ.lastTap = { t: now, x: q.x, y: q.y };
      render(); return;
    }
    lift(path);
  }
}
function lassoAbort() { if (LZ.op) LZ.op = null; else if (LZ.phase === 'path') { LZ.phase = null; LZ.path = []; render(); } }
function updSelBar() {
  const b = $('#selbar'); if (!b) return;
  b.innerHTML = '';
  if (!P || (tool !== 'lasso' && LZ.phase !== 'float')) { b.classList.add('hidden'); return; }
  const items = LZ.phase === 'float'
    ? [['copy', 'Copiar', copySel], ['stamp', 'Estampar', stampSel], ['flip', 'Voltear', flipSel], ['persp', LZ.q ? 'Fijar' : 'Perspect.', togglePersp], ['trash', 'Borrar', deleteSel], ['check', 'Listo', commitFloat]]
    : [['selall', 'Todo', selectAll]].concat(LZ.clip ? [['paste', 'Pegar', pasteSel]] : []);
  for (const [i, label, fn] of items) b.append(el('button', { html: ic(i) + `<span>${label}</span>`, onclick: fn }));
  b.classList.remove('hidden');
}

/* ================= entrada táctil ================= */
const ptrs = new Map();
let gmode = null, drawId = null, gest = null, downT = 0, multiMax = 0, tapOK = false;
function toolDown(e) {
  const p = toP(e);
  switch (tool) {
    case 'pen': case 'eraser': case 'shape': {
      if (tool === 'eraser') curAt(e);
      const rh = RU.on ? ruHit(p) : null;
      if (rh && rh !== 'line') { RU.op = rh === 'm' ? { t: 'm', p0: p, a0: { ...RU.a }, b0: { ...RU.b } } : { t: rh }; break; }
      SK.ruler = rh === 'line' && tool !== 'shape';
      const q = SK.ruler ? ruProj(p) : p;
      if (!(tool === 'shape' ? shapeStart(q) : strokeStart(q))) gmode = 'none';
      break;
    }
    case 'text': {
      if (LZ.phase === 'float') { const h = hitFloat(p); if (h) { lassoDown(p); break; } }
      SK.tap = { x: e.clientX, y: e.clientY, p, text: true }; break;
    }
    case 'fill': SK.tap = { x: e.clientX, y: e.clientY, p }; break;
    case 'picker': pickLive(p); break;
    case 'lasso': lassoDown(p); break;
  }
}
function toolMove(e) {
  switch (tool) {
    case 'pen': case 'eraser':
      if (tool === 'eraser') curAt(e);
      if (RU.op) { ruMove(toP(e)); break; }
      if (SK.active) { const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : []; for (const ev of (evs.length ? evs : [e])) { const q = toP(ev); strokeAdd(SK.ruler ? ruProj(q) : q); } applySoft(); render(); }
      break;
    case 'shape': if (RU.op) ruMove(toP(e)); else shapeMove(toP(e)); break;
    case 'text': if (LZ.op) lassoMove(toP(e)); else if (SK.tap && Math.hypot(e.clientX - SK.tap.x, e.clientY - SK.tap.y) > 14) SK.tap = null; break;
    case 'picker': pickLive(toP(e)); break;
    case 'lasso': lassoMove(toP(e)); break;
    case 'fill': if (SK.tap && Math.hypot(e.clientX - SK.tap.x, e.clientY - SK.tap.y) > 14) SK.tap = null; break;
  }
}
function toolUp(e) {
  switch (tool) {
    case 'pen': case 'eraser': if (RU.op) { RU.op = null; break; } if (SK.active) { const q = toP(e); strokeEnd(SK.ruler ? ruProj(q) : q); } if (tool === 'eraser') { curAt(e); curHideSoon(700); render(); } break;
    case 'shape': if (RU.op) { RU.op = null; break; } if (SK.active) shapeEnd(toP(e)); break;
    case 'text': if (LZ.op) { lassoUp(); break; } if (SK.tap) { const p = SK.tap.p; SK.tap = null; textAt(p); } break;
    case 'fill': if (SK.tap) { const p = SK.tap.p; SK.tap = null; doFill(p); } break;
    case 'picker': pickDone(); break;
    case 'lasso': lassoUp(); break;
  }
}
function toolAbort(age) {
  switch (tool) {
    case 'pen': case 'eraser': RU.op = null; if (tool === 'eraser') { CUR.show = false; render(); } if (SK.active) { if (age < 350 || SK.len * V.s < 14) strokeCancel(); else strokeEnd(null); } break;
    case 'shape': RU.op = null; if (SK.active) shapeCancel(); break;
    case 'text': SK.tap = null; lassoAbort(); break;
    case 'fill': SK.tap = null; break;
    case 'picker': pickCancel(); break;
    case 'lasso': lassoAbort(); break;
  }
}
function startGesture() {
  const [a, b] = [...ptrs.values()];
  gest = { t: 'pinch', d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, m0: { x: (a.x + b.x) / 2 - SR.left, y: (a.y + b.y) / 2 - SR.top }, s0: V.s, x0: V.x, y0: V.y };
}
function onDown(e) {
  if (!P || E.loading || screen !== 'editor') return;
  if (e.target !== view) return;
  e.preventDefault();
  if (playing) { stopPlay(); return; }
  const drawingPen = drawId != null && ptrs.get(drawId) && ptrs.get(drawId).type === 'pen';
  if (drawingPen && e.pointerType === 'touch') return; // palma
  try { view.setPointerCapture(e.pointerId); } catch (er) { }
  SR = stage.getBoundingClientRect();
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, type: e.pointerType });
  if (ptrs.size === 1) {
    multiMax = 1; downT = performance.now(); tapOK = false;
    if (e.button === 1 || tool === 'hand' || (ST.penOnly && e.pointerType === 'touch')) { gmode = 'pan'; gest = { t: 'pan', x: e.clientX, y: e.clientY, vx: V.x, vy: V.y }; return; }
    gmode = 'tool'; drawId = e.pointerId; toolDown(e);
  } else if (ptrs.size === 2) {
    if (drawingPen) { ptrs.delete(e.pointerId); return; }
    multiMax = 2;
    if (gmode === 'tool') toolAbort(performance.now() - downT);
    drawId = null; tapOK = performance.now() - downT < 250; gest = null;
    gmode = 'gesture'; startGesture(); gest.tStart = performance.now();
  } else { multiMax = Math.max(multiMax, ptrs.size); }
}
function onMove(e) {
  const pt = ptrs.get(e.pointerId); if (!pt) return;
  pt.x = e.clientX; pt.y = e.clientY;
  if (gmode === 'tool' && e.pointerId === drawId) { toolMove(e); return; }
  if (gmode === 'pan' && gest) {
    const dx = e.clientX - gest.x, dy = e.clientY - gest.y;
    if (Math.abs(dx) + Math.abs(dy) > 10) tapOK = false;
    if (Math.abs(dx) + Math.abs(dy) > 2) { V.x = gest.vx + dx; V.y = gest.vy + dy; V.fitted = false; updZoom(); render(); }
    return;
  }
  if (gmode === 'gesture' && gest && ptrs.size >= 2) {
    const [a, b] = [...ptrs.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y), m = { x: (a.x + b.x) / 2 - SR.left, y: (a.y + b.y) / 2 - SR.top };
    if (Math.abs(d - gest.d0) > 10 || Math.hypot(m.x - gest.m0.x, m.y - gest.m0.y) > 10) tapOK = false;
    const s = clamp(gest.s0 * d / gest.d0, (V.fitS || 0.1) * 0.35, 16);
    const px = (gest.m0.x - gest.x0) / gest.s0, py = (gest.m0.y - gest.y0) / gest.s0;
    V.s = s; V.x = m.x - px * s; V.y = m.y - py * s; V.fitted = false; updZoom(); render();
  }
}
function onUp(e) {
  if (!ptrs.has(e.pointerId)) return;
  ptrs.delete(e.pointerId);
  if (gmode === 'tool' && e.pointerId === drawId) {
    if (e.type === 'pointercancel') toolAbort(0); else toolUp(e);
    drawId = null; gmode = null; return;
  }
  if (gmode === 'gesture' && ptrs.size === 2) { startGesture(); return; }
  if (gmode === 'gesture' && ptrs.size === 1) {
    // sigue moviendo con el dedo que quedó
    const [p] = [...ptrs.values()]; gmode = 'pan'; gest = { t: 'pan', x: p.x, y: p.y, vx: V.x, vy: V.y }; return;
  }
  if (ptrs.size === 0) {
    if (multiMax >= 2 && tapOK && ST.fingerUndo && performance.now() - downT < 400) { if (multiMax === 2) undo(); else redo(); }
    gmode = null; gest = null; drawId = null;
  }
}

/* ================= audio ================= */
const AU = { ctx: null, bufs: new Map(), peaks: new Map(), src: [], rec: null, muteNext: false };
const MAX_TRACKS = 6;
function audioCtx() {
  if (!AU.ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; try { AU.ctx = new C(); } catch (e) { return null; } }
  if (AU.ctx.state === 'suspended') AU.ctx.resume().catch(() => { });
  return AU.ctx;
}
async function trackBuf(t) {
  const key = P.id + t.id; let b = AU.bufs.get(key); if (b) return b;
  const blob = await DB.getBlob(P.id + '/audio/' + t.id); if (!blob) return null;
  const ctx = audioCtx(); if (!ctx) return null;
  b = await ctx.decodeAudioData(await blob.arrayBuffer());
  AU.bufs.set(key, b); return b;
}
async function loadAllBufs() {
  const o = [];
  for (const t of P.audio || []) { try { const b = await trackBuf(t); if (b) o.push([t, b]); } catch (e) { console.error(e); } }
  return o;
}
function frameSec(i) { let t = 0; for (let k = 0; k < i && k < P.frames.length; k++) t += holdOf(P.frames[k]); return t / P.fps; }
function frameAt(sec) { let t = 0; for (let i = 0; i < P.frames.length; i++) { t += holdOf(P.frames[i]) / P.fps; if (sec < t - 1e-6) return i; } return P.frames.length - 1; }
// programa las pistas desde el segundo `from` de la animación; `extra` retrasa todo (en segundos)
function playTracks(list, from, ctx, dest, extra = 0) {
  const out = [], now = ctx.currentTime + 0.06 + extra;
  for (const [t, b] of list) {
    const pos = from - (t.off || 0); let when = now, offset = 0;
    if (pos >= 0) { if (pos >= b.duration) continue; offset = pos; } else when = now - pos;
    const sr = ctx.createBufferSource(); sr.buffer = b;
    const g = ctx.createGain(); g.gain.value = t.vol == null ? 1 : t.vol;
    sr.connect(g); g.connect(dest || ctx.destination); sr.start(when, offset); out.push(sr);
  }
  return out;
}
function stopAudio() { for (const sr of AU.src) { try { sr.stop(); sr.disconnect(); } catch (e) { } } AU.src = []; }
async function addAudioBlob(blob, name) {
  const ctx = audioCtx(); if (!ctx) throw new Error('sin audio');
  const ab = await blob.arrayBuffer(), buf = await ctx.decodeAudioData(ab.slice(0));
  if (buf.duration > 600) throw new Error('largo');
  if (buf.duration < 0.2) throw new Error('corto');
  const id = uid();
  await DB.putBlob(`${P.id}/audio/${id}`, blob.type ? blob : new Blob([ab], { type: 'audio/mpeg' }));
  AU.bufs.set(P.id + id, buf);
  const t = { id, name: (name || 'Audio').replace(/\.[^.]+$/, '').slice(0, 40) || 'Audio', off: 0, vol: 1, dur: buf.duration };
  (P.audio = P.audio || []).push(t); await saveMeta(); return t;
}
async function importAudio(done) {
  if ((P.audio || []).length >= MAX_TRACKS) { toast(`Máximo ${MAX_TRACKS} pistas`); return; }
  const f = await pickFile('audio/*'); if (!f) return;
  if (f.size > 30e6) { toast('Ese audio pesa más de 30 MB'); return; }
  try { toast('Cargando audio…'); await addAudioBlob(f, f.name); toast('Audio agregado'); if (done) done(); }
  catch (e) { console.error(e); toast(e.message === 'largo' ? 'El audio dura más de 10 minutos' : 'No se pudo leer ese audio'); }
}
function peaksOf(t, b) {
  const key = P.id + t.id; let pk = AU.peaks.get(key); if (pk) return pk;
  const d = b.getChannelData(0), n = 160, step = Math.max(1, Math.floor(d.length / n)); pk = [];
  for (let i = 0; i < n; i++) { let m = 0; for (let j = i * step, e = Math.min(d.length, j + step); j < e; j += 7) { const v = Math.abs(d[j]); if (v > m) m = v; } pk.push(m); }
  AU.peaks.set(key, pk); return pk;
}
function waveCanvas(t) {
  const c = mkCanvas(320, 56); c.className = 'wave';
  trackBuf(t).then(b => {
    if (!b) return;
    const pk = peaksOf(t, b), x = c.getContext('2d'), mx = Math.max(0.05, ...pk);
    x.fillStyle = '#8358DD'; const w = c.width / pk.length;
    pk.forEach((v, i) => { const h = Math.max(2, v / mx * 50); x.fillRect(i * w + 0.5, 28 - h / 2, Math.max(1, w - 1.5), h); });
  }).catch(() => { });
  return c;
}
function micOK() { return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder); }
let recBar = null, recTimer = null;
async function recordVoice() {
  if (AU.rec) return;
  if ((P.audio || []).length >= MAX_TRACKS) { toast(`Máximo ${MAX_TRACKS} pistas`); return; }
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
  catch (e) { toast('No hay permiso para el micrófono. Actívalo en los ajustes del teléfono.'); return; }
  closeOverlays(); commitFloat();
  const mt = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm'].find(m => { try { return MediaRecorder.isTypeSupported(m); } catch (e) { return false; } });
  const rec = new MediaRecorder(stream, mt ? { mimeType: mt } : undefined), chunks = [];
  rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
  AU.rec = { rec, stream, chunks, off: frameSec(cur), t0: performance.now(), pid: P.id };
  rec.start(500);
  const tm = el('b', null, '0:00');
  recBar = el('div', { id: 'recbar' }, el('i'), tm, el('button', { onclick: () => { if (playing) stopPlay(); else finishRecording(); } }, 'Detener'));
  document.body.append(recBar);
  recTimer = setInterval(() => { const s = Math.floor((performance.now() - AU.rec.t0) / 1000); tm.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); if (s >= 180) finishRecording(); }, 250);
  AU.muteNext = true; startPlay();
  toast('Grabando: la animación se reproduce sin sonido para que la sigas con la voz');
}
async function finishRecording() {
  const r = AU.rec; if (!r) return; AU.rec = null;
  clearInterval(recTimer); if (recBar) { recBar.remove(); recBar = null; }
  if (playing) stopPlay();
  const stopped = new Promise(res => { r.rec.onstop = res; });
  try { r.rec.stop(); } catch (e) { }
  await stopped; r.stream.getTracks().forEach(t => t.stop());
  if (!P || P.id !== r.pid) return;
  try {
    const blob = new Blob(r.chunks, { type: (r.rec.mimeType || 'audio/webm').split(';')[0] });
    let k = 1; while ((P.audio || []).some(a => a.name === 'Voz ' + k)) k++;
    const t = await addAudioBlob(blob, 'Voz ' + k); t.off = Math.round(r.off * 100) / 100; await saveMeta();
    toast('Voz guardada en «Audio»', { label: 'Ver', run: audioSheet });
  } catch (e) { console.error(e); toast(e.message === 'corto' ? 'La grabación fue muy corta' : 'No se pudo guardar la grabación'); }
}
function audioSheet() {
  if (playing) stopPlay(); commitFloat();
  const body = el('div'); let s;
  const redraw = () => {
    body.innerHTML = '';
    const list = P.audio || [], total = Math.max(0.5, totalTicks() / P.fps);
    if (!list.length) body.append(el('p', { class: 'ptext', style: 'margin-top:4px' }, 'Aún no hay audio. Importa una canción o graba tu voz para dar vida a la animación. Se oye al reproducir y va dentro del video MP4 al exportar (el GIF no lleva sonido).'));
    for (const t of list) {
      const del = el('button', { class: 'ib sm', html: ic('trash'), 'aria-label': 'Quitar' });
      del.onclick = () => {
        P.audio = P.audio.filter(x => x !== t); saveMetaSoon(); redraw();
        toast('Pista quitada', { label: 'Deshacer', run: () => { P.audio.push(t); saveMetaSoon(); if (s.sh.isConnected) redraw(); } });
      };
      const ren = el('button', { class: 'ib sm', html: ic('edit'), 'aria-label': 'Nombre' });
      ren.onclick = async () => { const v = await promptText('Nombre de la pista', t.name); if (v) { t.name = v; saveMetaSoon(); } if (s.sh.isConnected) redraw(); };
      body.append(el('div', { class: 'atrack' },
        el('div', { class: 'ah' }, el('b', null, t.name), el('small', null, t.dur.toFixed(1) + ' s'), ren, del),
        waveCanvas(t),
        slider('Empieza en', 0, Math.max(total, t.dur), Math.min(t.off || 0, Math.max(total, t.dur)), v => v.toFixed(2) + ' s · cuadro ' + (frameAt(v) + 1), v => { t.off = v; saveMetaSoon(); }, 0.05),
        slider('Volumen', 0, 100, Math.round((t.vol == null ? 1 : t.vol) * 100), v => v + '%', v => { t.vol = v / 100; saveMetaSoon(); })));
    }
    const n = list.length;
    body.append(el('div', { class: 'btns', style: 'flex-wrap:wrap' },
      el('button', { class: 'btn wide', disabled: n >= MAX_TRACKS, html: ic('music') + '<span>Importar audio</span>', onclick: () => importAudio(() => { if (s.sh.isConnected) redraw(); }) }),
      micOK() ? el('button', { class: 'btn wide', disabled: n >= MAX_TRACKS, html: ic('mic') + '<span>Grabar voz</span>', onclick: recordVoice }) : null),
      el('div', { class: 'btns' }, el('button', { class: 'btn pri wide', html: ic('play') + '<span>Probar con la animación</span>', onclick: () => { s.close(); startPlay(); } })));
  };
  s = sheet('Audio', body, { onClose: saveMetaSoon });
  redraw();
}

/* ================= reproducción ================= */
const PL = { bmp: [], idx: 0, tok: 0, start: 0 };
async function startPlay() {
  if (playing) { stopPlay(); return; }
  if (!P) return;
  commitFloat(); closeOverlays(); await flush();
  playing = true; document.body.classList.add('playing'); updPlayBtn();
  const tok = ++PL.tok, n = P.frames.length;
  PL.bmp = new Array(n).fill(null); PL.idx = cur; PL.start = cur;
  let sc = Math.min(1, V.s * V.dpr);
  // con muchos cuadros se baja un poco la calidad de la vista previa para no pasarse de ~160 MB de memoria
  const pb = n * P.w * P.h * 4 * sc * sc; if (pb > 160e6) sc *= Math.sqrt(160e6 / pb);
  sc = Math.max(0.2, sc);
  const pw = Math.max(1, Math.round(P.w * sc)), ph = Math.max(1, Math.round(P.h * sc));
  const c = mkCanvas(pw, ph), x = c.getContext('2d');
  const build = async i => { await composeFrame(P.frames[i], x, pw, ph); if (tok !== PL.tok) return; PL.bmp[i] = await createImageBitmap(c); };
  await build(cur); if (tok !== PL.tok) return;
  render();
  (async () => { for (let k = 1; k < n; k++) { if (tok !== PL.tok) return; const i = (cur + k) % n; await build(i); } })().catch(() => { });
  const mute = AU.muteNext; AU.muteNext = false; PL.abuf = null; let lag = 0;
  if ((P.audio || []).length && !mute) {
    PL.abuf = await loadAllBufs(); if (tok !== PL.tok) return;
    const ac = audioCtx(); if (ac && PL.abuf.length) { AU.src = playTracks(PL.abuf, frameSec(cur), ac); lag = 60; }
  }
  let next = performance.now() + lag + holdOf(P.frames[cur]) * 1000 / P.fps;
  let lastScroll = 0;
  const tick = now => {
    if (tok !== PL.tok) return;
    if (now >= next - 3) {
      const ni = (PL.idx + 1) % n;
      if (PL.bmp[ni]) {
        if (ni === 0 && PL.abuf && PL.abuf.length) { stopAudio(); const ac = audioCtx(); if (ac) AU.src = playTracks(PL.abuf, 0, ac); }
        PL.idx = ni; const hd = holdOf(P.frames[ni]) * 1000 / P.fps; next += hd; if (now - next > 200) next = now + hd;
        render(); updCount();
        stripEl.querySelectorAll('.fr.pl').forEach(z => z.classList.remove('pl'));
        const it = stripEl.children[ni]; if (it) it.classList.add('pl');
        if (now - lastScroll > 250) { lastScroll = now; scrollStrip(ni); }
      }
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
function stopPlay() {
  if (!playing) return;
  playing = false; PL.tok++; stopAudio(); if (AU.rec) finishRecording();
  const old = PL.bmp; PL.bmp = []; old.forEach(b => b && b.close && b.close());
  document.body.classList.remove('playing');
  if (stripEl) stripEl.querySelectorAll('.fr.pl').forEach(z => z.classList.remove('pl'));
  updPlayBtn(); updCount(); scrollStrip(cur); render();
}
function updPlayBtn() { const b = $('#bPlay'); b.innerHTML = ic(playing ? 'pause' : 'play'); b.setAttribute('aria-label', playing ? 'Pausa' : 'Reproducir'); }
function updFps() { $('#bFps').textContent = P.fps + ' fps'; }

/* ================= exportar ================= */
class ByteW {
  constructor() { this.b = new Uint8Array(1 << 16); this.n = 0; }
  ensure(k) { if (this.n + k > this.b.length) { let L = this.b.length * 2; while (L < this.n + k) L *= 2; const nb = new Uint8Array(L); nb.set(this.b.subarray(0, this.n)); this.b = nb; } }
  byte(v) { this.ensure(1); this.b[this.n++] = v; }
  u16(v) { this.byte(v & 255); this.byte((v >> 8) & 255); }
  str(s) { for (let i = 0; i < s.length; i++) this.byte(s.charCodeAt(i)); }
  bytes(a) { this.ensure(a.length); this.b.set(a, this.n); this.n += a.length; }
  out() { return this.b.subarray(0, this.n); }
}
function quantize(d, x0, y0, w, h, W, trans) {
  const lim = trans ? 255 : 256;
  const hist = new Uint32Array(32768), sr = new Uint32Array(32768), sg = new Uint32Array(32768), sb = new Uint32Array(32768);
  for (let y = y0; y < y0 + h; y++) { let p = (y * W + x0) * 4; for (let x = 0; x < w; x++, p += 4) { if (trans && d[p + 3] < 128) continue; const r = d[p], g = d[p + 1], b = d[p + 2]; const k = (r >> 3) << 10 | (g >> 3) << 5 | (b >> 3); hist[k]++; sr[k] += r; sg[k] += g; sb[k] += b; } }
  const bins = []; for (let k = 0; k < 32768; k++) if (hist[k]) bins.push(k);
  const lut = new Uint8Array(32768); const pal = [];
  const avg = (arr, s, e) => { let n = 0, r = 0, g = 0, b = 0; for (let i = s; i < e; i++) { const k = arr[i]; n += hist[k]; r += sr[k]; g += sg[k]; b += sb[k]; } return [Math.round(r / n), Math.round(g / n), Math.round(b / n)]; };
  const arr = Int32Array.from(bins);
  if (bins.length <= lim) { for (let i = 0; i < arr.length; i++) { lut[arr[i]] = i; pal.push(avg(arr, i, i + 1)); } return { pal, lut }; }
  const ch = [k => (k >> 10) & 31, k => (k >> 5) & 31, k => k & 31];
  const boxes = [{ s: 0, e: arr.length }];
  const stat = bx => { let n = 0; const mn = [31, 31, 31], mx = [0, 0, 0]; for (let i = bx.s; i < bx.e; i++) { const k = arr[i]; n += hist[k]; for (let c = 0; c < 3; c++) { const v = ch[c](k); if (v < mn[c]) mn[c] = v; if (v > mx[c]) mx[c] = v; } } const rg = [mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]]; const c = rg[0] >= rg[1] && rg[0] >= rg[2] ? 0 : rg[1] >= rg[2] ? 1 : 2; bx.n = n; bx.c = c; bx.score = rg[c] * Math.sqrt(n); };
  stat(boxes[0]);
  while (boxes.length < lim) {
    let bi = -1, best = 0;
    for (let i = 0; i < boxes.length; i++) if (boxes[i].e - boxes[i].s > 1 && boxes[i].score > best) { best = boxes[i].score; bi = i; }
    if (bi < 0) break;
    const bx = boxes[bi], f = ch[bx.c];
    arr.subarray(bx.s, bx.e).sort((a, b) => f(a) - f(b));
    let acc = 0, half = bx.n / 2, m = bx.s + 1;
    for (let i = bx.s; i < bx.e - 1; i++) { acc += hist[arr[i]]; if (acc >= half) { m = i + 1; break; } m = i + 1; }
    const a = { s: bx.s, e: m }, b = { s: m, e: bx.e }; stat(a); stat(b);
    boxes.splice(bi, 1, a, b);
  }
  boxes.forEach((bx, i) => { pal.push(avg(arr, bx.s, bx.e)); for (let j = bx.s; j < bx.e; j++) lut[arr[j]] = i; });
  return { pal, lut };
}
function lzw(idx, minCode) {
  const out = new ByteW(), clear = 1 << minCode, eoi = clear + 1;
  let next = eoi + 1, size = minCode + 1, cur = 0, shift = 0;
  const emit = c => { cur |= c << shift; shift += size; while (shift >= 8) { out.byte(cur & 255); cur >>>= 8; shift -= 8; } };
  const HM = 8191, hk = new Int32Array(HM + 1).fill(-1), hv = new Int32Array(HM + 1);
  emit(clear);
  let pre = idx[0];
  for (let i = 1; i < idx.length; i++) {
    const k = idx[i], key = (pre << 8) | k;
    let h = Math.imul(key, 40503) & HM, c = -1;
    while (hk[h] !== -1) { if (hk[h] === key) { c = hv[h]; break; } h = (h + 1) & HM; }
    if (c !== -1) { pre = c; continue; }
    emit(pre);
    if (next === 4096) { emit(clear); next = eoi + 1; size = minCode + 1; hk.fill(-1); }
    else { if (next >= (1 << size)) size++; hk[h] = key; hv[h] = next++; }
    pre = k;
  }
  emit(pre); emit(eoi); if (shift > 0) out.byte(cur & 255);
  return out.out().slice();
}
async function makeGif(scale, prog, opt = {}) {
  const trans = !!opt.transparent, gopt = { transparent: trans };
  const W = Math.max(2, Math.round(P.w * scale)), H = Math.max(2, Math.round(P.h * scale));
  const c = mkCanvas(W, H), x = c.getContext('2d', { willReadFrequently: true });
  const step = P.fps > 50 ? 2 : 1, gfps = P.fps / step;
  const seq = []; { let t = 0; P.frames.forEach((f, i) => { const hd = holdOf(f); for (let k = 0; k < hd; k++, t++) if (t % step === 0) seq.push(i); }); }
  const runs = []; for (const i of seq) { const R = runs[runs.length - 1]; if (R && R.i === i) R.c++; else runs.push({ i, c: 1 }); }
  const idxs = runs.map(r => r.i);
  const n = runs.length, recs = []; let prev = null, acc = 0;
  const cs = k => Math.round(k * 100 / gfps);
  let lastYield = performance.now();
  for (let i = 0; i < n; i++) {
    if (i + 1 < n) warmFrame(P.frames[idxs[i + 1]]);
    await composeFrame(P.frames[idxs[i]], x, W, H, gopt);
    const d = x.getImageData(0, 0, W, H).data, delay = cs(acc + runs[i].c) - cs(acc); acc += runs[i].c;
    let bx = 0, by = 0, bw = W, bh = H;
    if (prev && !trans) {
      const a = new Uint32Array(d.buffer), b = new Uint32Array(prev.buffer);
      let minx = W, miny = H, maxx = -1, maxy = -1;
      for (let yy = 0; yy < H; yy++) { const o = yy * W; for (let xx = 0; xx < W; xx++) if (a[o + xx] !== b[o + xx]) { if (xx < minx) minx = xx; if (xx > maxx) maxx = xx; if (yy < miny) miny = yy; maxy = yy; } }
      if (maxx < 0) { recs[recs.length - 1].delay += delay; prev = d; prog((i + 1) / n); continue; }
      bx = minx; by = miny; bw = maxx - minx + 1; bh = maxy - miny + 1;
    }
    const q = quantize(d, bx, by, bw, bh, W, trans);
    const idx = new Uint8Array(bw * bh); let j = 0;
    if (trans) {
      for (let yy = by; yy < by + bh; yy++) { let p = (yy * W + bx) * 4; for (let xx = 0; xx < bw; xx++, p += 4) idx[j++] = d[p + 3] < 128 ? 0 : q.lut[(d[p] >> 3) << 10 | (d[p + 1] >> 3) << 5 | (d[p + 2] >> 3)] + 1; }
    } else {
      for (let yy = by; yy < by + bh; yy++) { let p = (yy * W + bx) * 4; for (let xx = 0; xx < bw; xx++, p += 4) idx[j++] = q.lut[(d[p] >> 3) << 10 | (d[p + 1] >> 3) << 5 | (d[p + 2] >> 3)]; }
    }
    const pal = trans ? [[0, 0, 0]].concat(q.pal) : q.pal;
    const bits = Math.max(1, Math.ceil(Math.log2(Math.max(2, pal.length)))), minCode = Math.max(2, bits);
    recs.push({ x: bx, y: by, w: bw, h: bh, pal, bits, minCode, data: lzw(idx, minCode), delay });
    prev = d; prog((i + 1) / n);
    if (performance.now() - lastYield > 40) { await sleep(0); lastYield = performance.now(); }
  }
  const o = new ByteW();
  o.str('GIF89a'); o.u16(W); o.u16(H); o.byte(0); o.byte(0); o.byte(0);
  o.byte(0x21); o.byte(0xFF); o.byte(11); o.str('NETSCAPE2.0'); o.byte(3); o.byte(1); o.u16(0); o.byte(0);
  for (const r of recs) {
    o.byte(0x21); o.byte(0xF9); o.byte(4); o.byte(trans ? 0x09 : 0x04); o.u16(Math.max(2, r.delay)); o.byte(0); o.byte(0);
    o.byte(0x2C); o.u16(r.x); o.u16(r.y); o.u16(r.w); o.u16(r.h); o.byte(0x80 | (r.bits - 1));
    for (let k = 0; k < (1 << r.bits); k++) { const c3 = r.pal[k] || [0, 0, 0]; o.byte(c3[0]); o.byte(c3[1]); o.byte(c3[2]); }
    o.byte(r.minCode);
    for (let p = 0; p < r.data.length; p += 255) { const len = Math.min(255, r.data.length - p); o.byte(len); o.bytes(r.data.subarray(p, p + len)); }
    o.byte(0);
  }
  o.byte(0x3B);
  return new Blob([o.out()], { type: 'image/gif' });
}
function videoMime(aud) {
  if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) return null;
  for (const m of [...(aud ? ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a.40.2', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus'] : []), 'video/mp4;codecs=avc1.42E01F', 'video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm']) {
    try { if (MediaRecorder.isTypeSupported(m)) return m; } catch (e) { }
  }
  return null;
}
async function waitUntil(t) { for (; ;) { const r = t - performance.now(); if (r <= 1) return; await sleep(Math.min(r - 1, 12)); } }
async function makeVideo(scale, reps, prog, opt = {}) {
  const atr = (P.audio || []).length ? await loadAllBufs() : [];
  const mime = videoMime(atr.length > 0); if (!mime) throw new Error('sin video');
  let W = Math.round(P.w * scale / 2) * 2, H = Math.round(P.h * scale / 2) * 2;
  if (opt.target) { W = Math.round(opt.target[0] / 2) * 2; H = Math.round(opt.target[1] / 2) * 2; }
  const n = P.frames.length;
  const bytes = n * W * H * 4;
  if (bytes > 420e6) { const k = Math.sqrt(420e6 / bytes); W = Math.round(W * k / 2) * 2; H = Math.round(H * k / 2) * 2; }
  const tmp = mkCanvas(W, H), tx = tmp.getContext('2d');
  const bm = [], fg = opt.target ? fitG(W, H) : null;
  for (let i = 0; i < n; i++) { await composeFrame(P.frames[i], tx, fg ? fg.w : W, fg ? fg.h : H, fg || undefined); bm.push(await createImageBitmap(tmp)); prog(0.3 * (i + 1) / n); }
  const c = mkCanvas(W, H), x = c.getContext('2d');
  x.drawImage(bm[0], 0, 0);
  const stream = c.captureStream(0), track = stream.getVideoTracks()[0];
  let asrc = [];
  const actx = atr.length ? audioCtx() : null, adest = actx ? actx.createMediaStreamDestination() : null;
  if (adest) stream.addTrack(adest.stream.getAudioTracks()[0]);
  const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: Math.round(Math.min(12e6, Math.max(2.5e6, W * H * 6))) });
  const chunks = []; rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
  const stopped = new Promise(r => rec.onstop = r);
  rec.start(250);
  const dur = 1000 / P.fps, t0 = performance.now() + 80; let k = 0;
  const ticks = []; P.frames.forEach((f, i) => { for (let q = 0; q < holdOf(f); q++) ticks.push(i); });
  if (adest) for (let r = 0; r < reps; r++) asrc.push(...playTracks(atr, 0, actx, adest, r * ticks.length / P.fps));
  const total = ticks.length * reps;
  for (let r = 0; r < reps; r++) for (let ti = 0; ti < ticks.length; ti++) {
    await waitUntil(t0 + k * dur);
    x.drawImage(bm[ticks[ti]], 0, 0); if (track.requestFrame) track.requestFrame();
    k++; prog(0.3 + 0.7 * k / total);
  }
  await waitUntil(t0 + k * dur);
  x.drawImage(bm[n - 1], 0, 0); if (track.requestFrame) track.requestFrame();
  await sleep(40);
  asrc.forEach(sr => { try { sr.stop(); sr.disconnect(); } catch (e) { } });
  rec.stop(); await stopped;
  track.stop(); bm.forEach(b => b.close());
  return new Blob(chunks, { type: mime.split(';')[0] });
}
function b64(u8) { let s = ''; const C = 0x8000; for (let i = 0; i < u8.length; i += C) s += String.fromCharCode.apply(null, u8.subarray(i, i + C)); return btoa(s); }
async function deliver(blob, name, action) {
  if (ANDROID) {
    try {
      const id = window.Android.beginFile(name, blob.type || 'application/octet-stream');
      const buf = new Uint8Array(await blob.arrayBuffer()); const CH = 3 * 128 * 1024;
      for (let o = 0; o < buf.length; o += CH) { window.Android.appendChunk(id, b64(buf.subarray(o, o + CH))); if ((o / CH) % 8 === 7) await sleep(0); }
      const r = String(window.Android.finishFile(id, action));
      if (r === 'perm') toast('Permite guardar archivos y vuelve a tocar «Guardar»');
      else if (r.startsWith('ok')) { if (action === 'save') toast('Guardado en Descargas › MichiClip'); }
      else toast('No se pudo: ' + r);
    } catch (e) { console.error(e); toast('No se pudo guardar el archivo'); }
    return;
  }
  let framed = false; try { framed = window.self !== window.top; } catch (e) { framed = true; }
  if (framed) { toast('En esta vista previa no se puede guardar ni compartir. Usa la app de Android.'); return; }
  let file = null; try { file = new File([blob], name, { type: blob.type }); } catch (e) { }
  if (action === 'share' && file && navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: name }); } catch (e) { } return; }
  try {
    const u = URL.createObjectURL(blob); const a = el('a', { href: u, download: name }); document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 60000);
    toast(action === 'share' ? 'Aquí no se puede compartir: se descargó el archivo' : 'Descargando ' + name);
  } catch (e) { toast('Aquí no se puede descargar'); }
}

/* ================= copias de seguridad ================= */
const blobToDataURL = b => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(b); });
async function dataURLToBlob(u) { const r = await fetch(u); return r.blob(); }
async function backupBlob(p) {
  if (P && P.id === p.id) { commitFloat(); await flush(); await Promise.all([...pendingSaves]); }
  const keys = await DB.keys(p.id + '/'); const blobs = {};
  for (const k of keys) { const b = await DB.getBlob(k); if (b) blobs[k.slice(p.id.length + 1)] = await blobToDataURL(b); }
  return new Blob([JSON.stringify({ format: 'michiclip', v: 1, app: VERSION, project: p, blobs })], { type: 'application/octet-stream' });
}
async function saveBackup(p) {
  toast('Preparando copia…');
  try { const b = await backupBlob(p); await deliver(b, `${safeName(p.name)}-${today()}.michiclip`, 'save'); } catch (e) { console.error(e); toast('No se pudo crear la copia'); }
}
function pickFile(accept) { return new Promise(res => { const i = el('input', { type: 'file', accept, style: 'display:none' }); i.onchange = () => { res(i.files[0] || null); i.remove(); }; document.body.append(i); i.click(); }); }
async function importBackup() {
  const f = await pickFile(ANDROID ? '' : '.michiclip,application/json,application/octet-stream'); if (!f) return;
  try {
    const d = JSON.parse(await f.text());
    if (d.format !== 'michiclip' || !d.project) throw new Error('formato');
    const p = d.project, nid = uid();
    p.id = nid; p.updated = Date.now();
    if (projects.some(x => x.name === p.name)) p.name += ' (copia)';
    for (const k in d.blobs) await DB.putBlob(nid + '/' + k, await dataURLToBlob(d.blobs[k]));
    await DB.putProject(p); await loadProjects(); toast('Copia abierta: ' + p.name);
  } catch (e) { console.error(e); toast('Ese archivo no es una copia de MichiClip'); }
}

/* ================= importar, tamaño del lienzo, zip y carpetas ================= */
function drawFit(c, src, sw, sh, W, H, bg) {
  if (bg) { c.fillStyle = bg; c.fillRect(0, 0, W, H); }
  const k = Math.min(W / sw, H / sh), dw = sw * k, dh = sh * k; c.drawImage(src, (W - dw) / 2, (H - dh) / 2, dw, dh);
}
// imagen -> capa nueva al fondo, igual en todos los cuadros
async function importImageLayer(file, name, opacity) {
  let bm; try { bm = await createImageBitmap(file); } catch (e) { toast('No se pudo leer esa imagen'); return false; }
  const c = mkCanvas(P.w, P.h); drawFit(c.getContext('2d'), bm, bm.width, bm.height, P.w, P.h, P.bg); bm.close();
  const blob = await canvasBlob(c, 'image/jpeg', 0.9);
  let ok = true;
  await structOp(async () => {
    if (P.layers.length >= 6) { toast('Ya hay 6 capas: borra una primero'); ok = false; return false; }
    const l = { id: uid(), name, visible: true, opacity }; P.layers.unshift(l);
    for (const f of P.frames) { await DB.putBlob(bkey(P.id, f.id, l.id), blob); f.has[l.id] = true; }
  });
  if (ok) { regenAllThumbs(); toast(name + ' agregada abajo de todo'); }
  return ok;
}
// imagen -> selección flotante en la capa actual
async function importImageFloat(file) {
  if (hiddenCheck()) return;
  let bm; try { bm = await createImageBitmap(file); } catch (e) { toast('No se pudo leer esa imagen'); return; }
  const k0 = Math.min(1, 2048 / Math.max(bm.width, bm.height)), w = Math.max(1, Math.round(bm.width * k0)), h = Math.max(1, Math.round(bm.height * k0));
  const c = mkCanvas(w, h); c.getContext('2d').drawImage(bm, 0, 0, w, h); bm.close();
  commitFloat(); if (tool !== 'lasso') setTool('lasso');
  takeSnap();
  Object.assign(LZ, { phase: 'float', float: c, bw: w, bh: h, cx: P.w / 2, cy: P.h / 2, s: Math.min(P.w * 0.9 / w, P.h * 0.9 / h), r: 0, flip: false, box: null, layer: activeLayer, frame: E.frameId, q: null });
  updSelBar(); updUndo(); render();
}
async function openVideo(file) {
  const url = URL.createObjectURL(file), v = el('video', { muted: true, playsinline: true, preload: 'auto' }); v.muted = true; v.src = url;
  await new Promise((res, rej) => { v.onloadedmetadata = res; v.onerror = () => rej(new Error('video')); setTimeout(() => rej(new Error('tiempo')), 10000); });
  await new Promise(r => { if (v.readyState >= 2) r(); else { v.onloadeddata = r; setTimeout(r, 3000); } });
  if (!isFinite(v.duration)) { v.currentTime = 1e7; await new Promise(r => { v.ontimeupdate = r; setTimeout(r, 2500); }); v.ontimeupdate = null; }
  return { v, url, dur: v.duration };
}
const seekVideo = (v, t) => new Promise(res => {
  let done = false; const f = () => { if (done) return; done = true; v.removeEventListener('seeked', f); res(); };
  v.addEventListener('seeked', f); v.currentTime = t; setTimeout(f, 3000);
});
// video -> capa «Video» abajo de todo, un cuadro por muestra, desde el cuadro actual
async function videoToFrames(vd, fps, secs, prog, flag) {
  const n = Math.max(1, Math.min(200, Math.floor(secs * fps + 1e-6))); let made = 0;
  const c = mkCanvas(P.w, P.h), x = c.getContext('2d');
  await structOp(async () => {
    if (P.layers.length >= 6) { toast('Ya hay 6 capas: borra una primero'); return false; }
    const l = { id: uid(), name: 'Video', visible: true, opacity: 0.6 }; P.layers.unshift(l);
    for (let i = 0; i < n; i++) {
      if (flag && flag.cancel) break;
      let f = P.frames[cur + i]; if (!f) { f = { id: uid(), has: {} }; P.frames.push(f); }
      await seekVideo(vd.v, Math.min(i / fps + 0.001, Math.max(0, vd.dur - 0.01)));
      drawFit(x, vd.v, vd.v.videoWidth || P.w, vd.v.videoHeight || P.h, P.w, P.h, P.bg);
      await DB.putBlob(bkey(P.id, f.id, l.id), await canvasBlob(c, 'image/jpeg', 0.85)); f.has[l.id] = true; made++;
      if (prog) prog((i + 1) / n);
    }
    if (!made) return false;
  });
  return made;
}
function videoSheet(file) {
  let vd = null, fps = Math.min(P.fps, 24), secs = 1, busy = false; const flag = { cancel: false };
  const body = el('div'), info = el('p', { class: 'ptext' }), bar = el('i'), prog = el('div', { class: 'prog hidden' }, bar), go = el('button', { class: 'btn pri wide', html: ic('plus') + '<span>Crear cuadros</span>' });
  const sl = el('div'), fc = el('div');
  const s = sheet('Video a cuadros', body, { onClose: () => { flag.cancel = true; if (vd) URL.revokeObjectURL(vd.url); } });
  body.append(el('p', { class: 'ptext' }, 'Leyendo el video…'));
  openVideo(file).then(o => {
    vd = o; if (!s.sh.isConnected) { URL.revokeObjectURL(o.url); return; }
    const max = () => Math.min(o.dur, 200 / fps);
    const upd = () => { secs = Math.min(secs, max()); const n = Math.max(1, Math.floor(secs * fps + 1e-6)); info.textContent = `El video dura ${o.dur.toFixed(1)} s. Se crean ${n} cuadros (cada uno con una foto del video) en una capa «Video» abajo de todo, a partir del cuadro ${cur + 1}. Dibuja encima en las demás capas.`; };
    const drawS = () => { sl.innerHTML = ''; secs = Math.min(Math.max(secs, 0.1), max()); sl.append(slider('Cuánto del video', 0.1, Math.max(0.2, max()), secs, v => v.toFixed(1) + ' s', v => { secs = v; upd(); }, 0.1)); upd(); };
    secs = Math.min(o.dur, 4);
    fc.append(chips([[6, '6 fps'], [8, '8 fps'], [12, '12 fps'], [15, '15 fps'], [24, '24 fps']], fps, v => { fps = v; drawS(); }));
    body.innerHTML = ''; body.append(info, el('div', { class: 'lbl' }, 'Cuadros por segundo del video'), fc, sl, el('div', { class: 'btns' }, go), prog);
    drawS();
  }).catch(e => { console.error(e); body.innerHTML = ''; body.append(el('p', { class: 'ptext' }, 'Ese video no se puede leer en este teléfono.'), el('div', { class: 'btns' }, el('button', { class: 'btn pri', onclick: () => s.close() }, 'Cerrar'))); });
  go.onclick = async () => {
    if (busy || !vd) return; busy = true; go.disabled = true; prog.classList.remove('hidden');
    try { const n = await videoToFrames(vd, fps, secs, k => { bar.style.width = Math.round(k * 100) + '%'; }, flag); if (n) { regenAllThumbs(); toast(`${n} cuadros creados`); } }
    catch (e) { console.error(e); toast('No se pudo importar el video'); }
    s.close();
  };
}
async function importSheet() {
  if (playing) stopPlay(); commitFloat();
  const H = {};
  H.s = sheet('Importar', el('div', null,
    el('p', { class: 'ptext', style: 'margin-top:4px' }, 'Trae una foto o un video para calcarlo, usarlo de fondo o dibujar encima.'),
    el('div', { class: 'imps' },
      impBtn('image', 'Imagen de fondo', 'Capa nueva abajo, en todos los cuadros', async () => { const f = await pickFile('image/*'); if (f) await importImageLayer(f, 'Fondo', 1); }, H),
      impBtn('image', 'Imagen de referencia', 'Semitransparente, para calcar', async () => { const f = await pickFile('image/*'); if (f) await importImageLayer(f, 'Referencia', 0.4); }, H),
      impBtn('lasso', 'Imagen suelta', 'Se pega en la capa actual como selección', async () => { const f = await pickFile('image/*'); if (f) await importImageFloat(f); }, H),
      impBtn('film', 'Video a cuadros', 'Convierte un video en cuadros para calcarlo', async () => { const f = await pickFile('video/*'); if (f) videoSheet(f); }, H))));
}
function impBtn(icon, t, sub, fn, sh) { return el('button', { class: 'imp', html: ic(icon) + `<span><b>${t}</b><small>${sub}</small></span>`, onclick: () => { sh.s.close(); fn(); } }); }

/* ---- cambiar el tamaño del lienzo ---- */
async function resizeProject(w, h, mode, prog) {
  commitFloat(); await flush(); await Promise.all([...pendingSaves]);
  const ow = P.w, oh = P.h; let dw = w, dh = h, dx = 0, dy = 0;
  if (mode === 'fit') { const k = Math.min(w / ow, h / oh); dw = ow * k; dh = oh * k; dx = (w - dw) / 2; dy = (h - dh) / 2; }
  else if (mode === 'crop') { dw = ow; dh = oh; dx = (w - ow) / 2; dy = (h - oh) / 2; }
  const pid = P.id, jobs = []; let done = 0; const tot = P.frames.reduce((a, f) => a + Object.keys(f.has).length, 0) || 1;
  for (const f of P.frames) for (const lid of Object.keys(f.has)) {
    const b = await DB.getBlob(bkey(pid, f.id, lid)); if (!b) { delete f.has[lid]; continue; }
    const bm = await createImageBitmap(b), c = mkCanvas(w, h), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(bm, dx, dy, dw, dh); bm.close();
    await DB.putBlob(bkey(pid, f.id, lid), await canvasBlob(c)); done++; if (prog) prog(done / tot);
  }
  await DB.delKeys(P.frames.map(f => tkey(pid, f.id)));
  P.w = w; P.h = h; await saveMeta();
  await openProject(pid); regenAllThumbs();
}
function resizeSheet() {
  commitFloat();
  const MINS = 64, MAXS = 2000, MAXPX = 3200000;
  let mode = 'fit', backup = true, busy = false;
  const wIn = el('input', { class: 'field', type: 'number', inputmode: 'numeric', value: P.w }), hIn = el('input', { class: 'field', type: 'number', inputmode: 'numeric', value: P.h });
  const note = el('p', { class: 'help' }), bar = el('i'), prog = el('div', { class: 'prog hidden' }, bar), go = el('button', { class: 'btn pri wide', html: ic('film') + '<span>Cambiar tamaño</span>' });
  const size = () => {
    let w = clamp(Math.round(+wIn.value) || P.w, MINS, MAXS), h = clamp(Math.round(+hIn.value) || P.h, MINS, MAXS);
    if (w * h > MAXPX) { const q = Math.sqrt(MAXPX / (w * h)); w = Math.max(MINS, Math.floor(w * q)); h = Math.max(MINS, Math.floor(h * q)); }
    return [w, h];
  };
  const upd = () => { const [w, h] = size(); note.textContent = `Pasará de ${P.w} × ${P.h} a ${w} × ${h} px (entre ${MINS} y ${MAXS} por lado).`; };
  [wIn, hIn].forEach(i => i.addEventListener('input', upd)); upd();
  const s = sheet('Tamaño del lienzo', el('div', null,
    el('div', { class: 'row', style: 'gap:8px' }, el('div', { class: 'grow' }, el('div', { class: 'lbl', style: 'margin:6px 2px' }, 'Ancho (px)'), wIn), el('div', { class: 'grow' }, el('div', { class: 'lbl', style: 'margin:6px 2px' }, 'Alto (px)'), hIn)),
    note,
    el('div', { class: 'lbl' }, 'Qué pasa con el dibujo'),
    chips([['fit', 'Ajustar (cabe entero)'], ['crop', 'Mantener tamaño (recorta o agranda la hoja)'], ['stretch', 'Estirar']], mode, v => { mode = v; }),
    switchRow('Guardar antes una copia', 'Recomendado: queda en tu lista de animaciones', backup, v => { backup = v; }),
    el('div', { class: 'btns' }, go), prog));
  go.onclick = async () => {
    if (busy) return; const [w, h] = size(); if (w === P.w && h === P.h) { toast('Ese ya es el tamaño actual'); return; }
    busy = true; go.disabled = true; prog.classList.remove('hidden');
    try {
      if (backup) { await flush(); await Promise.all([...pendingSaves]); const old = P.name; await duplicateProject(P, old + ' (antes de cambiar tamaño)'); }
      await resizeProject(w, h, mode, k => { bar.style.width = Math.round(k * 100) + '%'; });
      toast(`Lienzo de ${w} × ${h} px`);
    } catch (e) { console.error(e); toast('No se pudo cambiar el tamaño'); }
    s.close();
  };
}

/* ---- zip de imágenes PNG ---- */
const CRCT = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(u8) { let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = CRCT[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
async function makeZip(files, prog) {
  const parts = [], cd = [], enc = new TextEncoder(); let off = 0;
  const d = new Date(), dt = ((d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1)) & 0xFFFF, dd = (((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()) & 0xFFFF;
  for (let i = 0; i < files.length; i++) {
    const { name, blob } = files[i], data = new Uint8Array(await blob.arrayBuffer()), crc = crc32(data), nb = enc.encode(name);
    const lh = new DataView(new ArrayBuffer(30));
    lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, 0, true); lh.setUint16(10, dt, true); lh.setUint16(12, dd, true);
    lh.setUint32(14, crc, true); lh.setUint32(18, data.length, true); lh.setUint32(22, data.length, true); lh.setUint16(26, nb.length, true); lh.setUint16(28, 0, true);
    parts.push(lh.buffer, nb, data);
    const ch = new DataView(new ArrayBuffer(46));
    ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(10, 0, true); ch.setUint16(12, dt, true); ch.setUint16(14, dd, true);
    ch.setUint32(16, crc, true); ch.setUint32(20, data.length, true); ch.setUint32(24, data.length, true); ch.setUint16(28, nb.length, true);
    ch.setUint32(42, off, true); cd.push(ch.buffer, nb);
    off += 30 + nb.length + data.length; if (prog) prog((i + 1) / files.length);
  }
  const cdSize = cd.reduce((a, b) => a + (b.byteLength !== undefined ? b.byteLength : b.length), 0);
  const end = new DataView(new ArrayBuffer(22)); end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, cdSize, true); end.setUint32(16, off, true);
  return new Blob([...parts, ...cd, end.buffer], { type: 'application/zip' });
}
async function makePngZip(scale, prog, opt = {}) {
  const W = Math.max(2, Math.round(P.w * scale)), H = Math.max(2, Math.round(P.h * scale)), files = [], base = safeName(P.name);
  const c = mkCanvas(W, H), x = c.getContext('2d');
  for (let i = 0; i < P.frames.length; i++) {
    x.clearRect(0, 0, W, H); await composeFrame(P.frames[i], x, W, H, { transparent: !!opt.transparent });
    files.push({ name: `${base}_${String(i + 1).padStart(4, '0')}.png`, blob: await canvasBlob(c) }); prog(0.8 * (i + 1) / P.frames.length);
  }
  return makeZip(files, k => prog(0.8 + 0.2 * k));
}

/* ---- carpetas ---- */
let curFolder = LS.get('folder', null);
const folderList = () => { const f = new Set(LS.get('folders', [])); projects.forEach(p => { if (p.folder) f.add(p.folder); }); return [...f].sort((a, b) => a.localeCompare(b)); };
function renderFolders() {
  const box = $('#folders'); if (!box) return; box.innerHTML = '';
  const fl = folderList();
  if (curFolder && !fl.includes(curFolder)) curFolder = null;
  if (!fl.length) { box.classList.add('hidden'); curFolder = null; return; }
  box.classList.remove('hidden');
  const mk = (v, label, icon) => {
    const b = el('button', { class: 'fchip' + (curFolder === v ? ' on' : ''), html: (icon ? ic('folder') : '') }); b.append(el('span', null, label));
    b.onclick = () => { if (curFolder === v && v) { folderMenu(v, b); return; } curFolder = v; LS.set('folder', v); renderHome(); };
    box.append(b);
  };
  mk(null, 'Todas'); mk('', 'Sin carpeta'); fl.forEach(f => mk(f, f, true));
  box.append(el('button', { class: 'fchip add', html: ic('plus'), 'aria-label': 'Nueva carpeta', onclick: newFolder }));
}
async function newFolder() {
  const v = await promptText('Nombre de la carpeta', ''); if (!v) return;
  const fl = LS.get('folders', []); if (!fl.includes(v)) { fl.push(v); LS.set('folders', fl); }
  curFolder = v; LS.set('folder', v); renderHome();
}
function folderMenu(name, anchor) {
  menuPop(anchor, [
    ['edit', 'Cambiar nombre', async () => {
      const v = await promptText('Nombre de la carpeta', name); if (!v || v === name) return;
      LS.set('folders', LS.get('folders', []).filter(x => x !== name).concat(v));
      for (const p of projects) if (p.folder === name) { p.folder = v; await DB.putProject(p); }
      if (curFolder === name) { curFolder = v; LS.set('folder', v); } renderHome();
    }],
    ['trash', 'Borrar carpeta (las animaciones se quedan)', async () => {
      LS.set('folders', LS.get('folders', []).filter(x => x !== name));
      for (const p of projects) if (p.folder === name) { delete p.folder; await DB.putProject(p); }
      curFolder = null; LS.set('folder', null); renderHome();
    }, false, true],
  ], 'bottom');
}
function moveSheet(p) {
  const fl = folderList();
  const s = sheet('Mover a carpeta', el('div', null,
    chips([['', 'Sin carpeta'], ...fl.map(f => [f, f])], p.folder || '', async v => { if (v) p.folder = v; else delete p.folder; await DB.putProject(p); s.close(); renderHome(); }),
    el('div', { class: 'btns' }, el('button', { class: 'btn', html: ic('plus') + '<span>Carpeta nueva…</span>', onclick: async () => { s.close(); const v = await promptText('Nombre de la carpeta', ''); if (!v) return; const l = LS.get('folders', []); if (!l.includes(v)) { l.push(v); LS.set('folders', l); } p.folder = v; await DB.putProject(p); renderHome(); } }))));
}

/* ================= superposiciones ================= */
const overlays = [];
function closeOverlays() { while (overlays.length) overlays[overlays.length - 1](); }
function closeTop() { const c = overlays[overlays.length - 1]; if (c) { c(); return true; } return false; }
function place(pop, anchor, side) {
  const r = anchor.getBoundingClientRect(), pw = pop.offsetWidth, ph = pop.offsetHeight, vw = innerWidth, vh = innerHeight, m = 8;
  let x, y;
  if (side === 'left') { x = r.left - pw - 8; y = r.top; }
  else if (side === 'right') { x = r.right + 8; y = r.top; }
  else if (side === 'top') { x = r.left + r.width / 2 - pw / 2; y = r.top - ph - 8; }
  else { x = r.right - pw; y = r.bottom + 6; }
  pop.style.left = clamp(x, m, Math.max(m, vw - pw - m)) + 'px'; pop.style.top = clamp(y, m, Math.max(m, vh - ph - m)) + 'px';
}
function popover(anchor, content, side) {
  closeOverlays();
  const scrim = el('div', { id: 'scrim' }), pop = el('div', { class: 'pop' }, content);
  document.body.append(scrim, pop);
  const close = () => { scrim.remove(); pop.remove(); const k = overlays.indexOf(close); if (k >= 0) overlays.splice(k, 1); };
  scrim.addEventListener('pointerdown', e => { e.preventDefault(); close(); });
  overlays.push(close); place(pop, anchor, side);
  return { close, replace: () => place(pop, anchor, side) };
}
function menuPop(anchor, items, side) {
  const m = el('div', { class: 'menu' });
  let close;
  for (const it of items) {
    if (!it) continue;
    const [icon, label, fn, disabled, danger] = it;
    m.append(el('button', { class: danger ? 'danger' : '', disabled: !!disabled, html: ic(icon) + `<span>${label}</span>`, onclick: () => { close(); fn(); } }));
  }
  m.style.padding = '0'; close = popover(anchor, m, side).close;
}
function sheet(title, content, opts = {}) {
  closeOverlays();
  const wrap = el('div', { class: 'sheet-wrap' });
  let close;
  const sh = el('div', { class: 'sheet' }, el('div', { class: 'sh-h' }, el('div', { class: 'sh-t' }, title), el('button', { class: 'ib sm', html: ic('x'), 'aria-label': 'Cerrar', onclick: () => close() })), content);
  wrap.append(sh);
  wrap.addEventListener('pointerdown', e => { if (e.target === wrap) close(); });
  document.body.append(wrap);
  close = () => { if (!wrap.isConnected) return; wrap.remove(); const k = overlays.indexOf(close); if (k >= 0) overlays.splice(k, 1); if (opts.onClose) opts.onClose(); };
  overlays.push(close);
  return { close, sh };
}
function ask(title, text, ok = 'Aceptar', danger = false) {
  return new Promise(res => {
    let done = false, s;
    const fin = v => { if (done) return; done = true; s.close(); res(v); };
    s = sheet(title, el('div', null, text ? el('p', { class: 'ptext' }, text) : null,
      el('div', { class: 'btns' }, el('button', { class: 'btn', onclick: () => fin(false) }, 'Cancelar'), el('button', { class: 'btn ' + (danger ? 'danger' : 'pri'), onclick: () => fin(true) }, ok))),
      { onClose: () => { if (!done) { done = true; res(false); } } });
  });
}
function promptText(title, value, ok = 'Guardar') {
  return new Promise(res => {
    let done = false, s;
    const inp = el('input', { class: 'field', value: value || '', maxlength: 60 });
    const fin = v => { if (done) return; done = true; s.close(); res(v); };
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') fin(inp.value.trim() || null); });
    s = sheet(title, el('div', null, inp, el('div', { class: 'btns' }, el('button', { class: 'btn', onclick: () => fin(null) }, 'Cancelar'), el('button', { class: 'btn pri', onclick: () => fin(inp.value.trim() || null) }, ok))),
      { onClose: () => { if (!done) { done = true; res(null); } } });
    setTimeout(() => { inp.focus(); inp.select(); }, 60);
  });
}
let toastT = null, toastHide = null;
function hideToast() { const t = $('#toast'); if (!t.classList.contains('show')) return; t.classList.remove('show'); clearTimeout(toastT); const h = toastHide; toastHide = null; if (h) h(); }
function toast(msg, action, onHide) {
  hideToast();
  const t = $('#toast'); t.innerHTML = ''; t.append(el('span', null, msg));
  if (action) { const b = el('button', { class: 'tact' }, action.label); b.addEventListener('pointerdown', e => { e.stopPropagation(); }); b.onclick = () => { toastHide = null; hideToast(); action.run(); }; t.append(b); }
  toastHide = onHide || null;
  t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(hideToast, action ? 5000 : 2600);
}
document.addEventListener('pointerdown', e => { if (!e.target.closest || !e.target.closest('#toast')) hideToast(); }, true);
function slider(label, min, max, value, fmt, onInput, step = 1) {
  const b = el('b', null, fmt(value));
  const r = el('input', { type: 'range', min, max, step, value });
  r.addEventListener('input', () => { b.textContent = fmt(+r.value); onInput(+r.value); });
  return el('div', { class: 'slider' }, el('div', { class: 'row' }, el('span', { class: 'grow muted' }, label), b), r);
}
function switchRow(text, sub, on, onChange) {
  const b = el('button', { class: 'switch' + (on ? ' on' : '') }, el('span', { class: 'tx' }, text, sub ? el('small', null, sub) : null), el('span', { class: 'tg' }));
  b.onclick = () => { on = !on; b.classList.toggle('on', on); onChange(on); };
  return b;
}
function chips(opts, val, onPick) {
  const w = el('div', { class: 'chips' });
  for (const [v, label] of opts) {
    const c = el('button', { class: 'chip' + (v === val ? ' on' : '') }, label);
    c.onclick = () => { w.querySelectorAll('.chip').forEach(x => x.classList.remove('on')); c.classList.add('on'); onPick(v); };
    w.append(c);
  }
  return w;
}

/* ================= colores ================= */
const PALETTE = ['#1d1a24', '#4a4458', '#8a849a', '#c9c4d6', '#ffffff', '#7a4a2a',
  '#e53950', '#f2843a', '#f7c843', '#9bd34a', '#2fae5a', '#1aa39a',
  '#3cc3e8', '#3b6fe0', '#4b3fc0', '#8358dd', '#c25bd8', '#f06aa8',
  '#ffd9c2', '#e8b38f', '#b57b52', '#ffe9a8', '#c8f0d8', '#d5e4ff'];
function pushRecent(c, quiet) {
  c = c.toLowerCase();
  if (ST.recent[0] === c) return;
  ST.recent = [c, ...ST.recent.filter(x => x !== c)].slice(0, 8); saveST();
  if (!quiet || sideEl) updSide();
}
function setColor(c) {
  ST.color = c.toLowerCase(); pushRecent(ST.color); saveST(); updSide();
  if (P && tool !== 'pen' && tool !== 'fill') setTool(lastDraw); // el borrador, la mano o el lazo no usan color
}
function hsvPicker(initial, onPick) {
  let [h, s, v] = rgbToHsv(...hexToRgb(initial));
  const sv = el('div', { class: 'sv' }), svk = el('div', { class: 'knob' }), hue = el('div', { class: 'hue' }), hk = el('div', { class: 'knob' });
  sv.append(svk); hue.append(hk);
  const now = el('span', { class: 'swb' }), code = el('code');
  const use = el('button', { class: 'btn pri', style: 'height:38px;padding:0 14px' }, 'Usar');
  const hex = () => rgbToHex(...hsvToRgb(h, s, v));
  const upd = () => { sv.style.background = `hsl(${h},100%,50%)`; svk.style.left = (s * 100) + '%'; svk.style.top = ((1 - v) * 100) + '%'; hk.style.left = (h / 360 * 100) + '%'; now.style.background = hex(); code.textContent = hex(); };
  const drag = (elm, fn) => {
    const go = e => { const r = elm.getBoundingClientRect(); fn(clamp((e.clientX - r.left) / r.width, 0, 1), clamp((e.clientY - r.top) / r.height, 0, 1)); upd(); };
    elm.addEventListener('pointerdown', e => { elm.setPointerCapture(e.pointerId); go(e); const mv = ev => go(ev); const up = () => { elm.removeEventListener('pointermove', mv); elm.removeEventListener('pointerup', up); elm.removeEventListener('pointercancel', up); }; elm.addEventListener('pointermove', mv); elm.addEventListener('pointerup', up); elm.addEventListener('pointercancel', up); });
  };
  drag(sv, (x, y) => { s = x; v = 1 - y; });
  drag(hue, x => { h = x * 359.9; if (s < 0.05) s = 0.8; if (v < 0.05) v = 0.8; });
  use.onclick = () => onPick(hex());
  upd();
  return el('div', null, sv, hue, el('div', { class: 'cnow' }, now, code, use));
}
function colorPopover(anchor) {
  const box = el('div', { class: 'cpop' });
  let pop;
  const swb = c => { const b = el('button', { class: 'csw' + (c.toLowerCase() === ST.color.toLowerCase() ? ' on' : ''), style: `background:${c}`, 'aria-label': c }); b.onclick = () => { setColor(c); pop.close(); }; return b; };
  box.append(el('div', { class: 'ptitle' }, 'Color'));
  if (ST.recent.length) box.append(el('div', { class: 'lbl', style: 'margin-top:4px' }, 'Recientes'), el('div', { class: 'cgrid' }, ST.recent.slice(0, 6).map(swb)));
  box.append(el('div', { class: 'lbl' }, 'Paleta'), el('div', { class: 'cgrid' }, PALETTE.map(swb)));
  box.append(el('div', { class: 'lbl' }, 'Elegir otro color'), hsvPicker(ST.color, c => { setColor(c); pop.close(); }));
  pop = popover(anchor, box, 'left');
}

/* ================= paneles del editor ================= */
const TOOLS = [['pen', 'Lápiz'], ['eraser', 'Borrador'], ['fill', 'Relleno'], ['shape', 'Formas'], ['text', 'Texto'], ['lasso', 'Lazo'], ['picker', 'Cuentagotas'], ['hand', 'Mano']];
function buildTools() {
  toolsEl.innerHTML = '';
  for (const [t, name] of TOOLS) {
    const b = el('button', { class: 'tb' + (t === tool ? ' on' : ''), 'data-t': t, html: ic(t), 'aria-label': name, title: name });
    b.onclick = () => { if (tool === t) toolOptions(b); else setTool(t); };
    toolsEl.append(b);
  }
}
function setTool(t) {
  if (t !== tool) { if (LZ.phase) commitFloat(); if (t === 'picker') prevTool = tool; }
  tool = t; CUR.show = false; if (t === 'pen' || t === 'fill') lastDraw = t;
  toolsEl.querySelectorAll('.tb').forEach(b => b.classList.toggle('on', b.dataset.t === t));
  updSelBar(); updSide();
}
function longPress(elm, fn) {
  let t = null, fired = false;
  elm.addEventListener('pointerdown', () => { fired = false; t = setTimeout(() => { fired = true; fn(); }, 480); });
  const cancel = () => clearTimeout(t);
  elm.addEventListener('pointerup', cancel); elm.addEventListener('pointerleave', cancel); elm.addEventListener('pointercancel', cancel);
  elm.addEventListener('click', e => { if (fired) { e.stopImmediatePropagation(); e.preventDefault(); fired = false; } }, true);
}
function buildSide() {
  sideEl.innerHTML = '';
  colorBtn = el('button', { class: 'tb', 'aria-label': 'Color', title: 'Color' }, el('span', { class: 'swb' }));
  colorBtn.onclick = () => colorPopover(colorBtn);
  recWrap = el('div', { class: 'recs' });
  sizeBtn = el('button', { class: 'tb', 'aria-label': 'Grosor y opciones', title: 'Grosor y opciones' });
  sizeBtn.onclick = () => toolOptions(sizeBtn);
  layersBtn = el('button', { class: 'tb', 'aria-label': 'Capas', title: 'Capas', html: ic('layers') + '<b class="badge"></b>' });
  layersBtn.onclick = () => layersPopover(layersBtn);
  onionBtn = el('button', { class: 'tb', 'aria-label': 'Papel cebolla', title: 'Papel cebolla (mantén presionado para opciones)', html: ic('onion') });
  onionBtn.onclick = () => { ST.onion.on = !ST.onion.on; saveST(); updSide(); render(); };
  longPress(onionBtn, () => onionPopover(onionBtn));
  sideEl.append(colorBtn, recWrap, el('div', { class: 'sep' }), sizeBtn, el('div', { class: 'sep' }), layersBtn, onionBtn);
  updSide();
}
function updSide() {
  if (!colorBtn || !P) return;
  colorBtn.firstChild.style.background = ST.color;
  recWrap.innerHTML = '';
  ST.recent.filter(c => c !== ST.color.toLowerCase()).slice(0, 3).forEach(c => { const b = el('button', { style: `background:${c}`, 'aria-label': c }); b.onclick = () => setColor(c); recWrap.append(b); });
  if (tool === 'pen' || tool === 'eraser' || tool === 'shape') {
    const sz = tool !== 'eraser' ? ST.pen.size : ST.eraser.size, d = clamp(Math.round(4 + Math.sqrt(sz) * 2.6), 4, 30);
    sizeBtn.innerHTML = `<span class="dot" style="width:${d}px;height:${d}px;${tool === 'eraser' ? 'background:transparent;box-shadow:inset 0 0 0 2px var(--text)' : `background:${ST.color};opacity:${ST.pen.opacity}`}"></span>`;
  } else sizeBtn.innerHTML = ic('sliders');
  const li = P.layers.findIndex(l => l.id === activeLayer);
  layersBtn.querySelector('.badge').textContent = li + 1;
  onionBtn.classList.toggle('on', ST.onion.on);
}
function strokePreview(kind) {
  const c = el('canvas', { class: 'prev' });
  const drawIt = () => {
    const r = c.getBoundingClientRect(); if (!r.width) return;
    const d = Math.min(devicePixelRatio || 1, 3); c.width = r.width * d; c.height = r.height * d;
    const x = c.getContext('2d'); x.scale(d, d); x.lineCap = 'round'; x.lineJoin = 'round';
    const w = Math.min(kind === 'pen' ? ST.pen.size : ST.eraser.size, 40) * Math.min(1.4, Math.max(0.6, V.s || 1));
    const ptAt = i => [16 + i / 40 * (r.width - 32), r.height / 2 + Math.sin(i / 40 * Math.PI * 2) * (r.height / 2 - Math.max(6, w / 2)) * 0.7];
    if (kind === 'pen' && STAMPED.has(ST.brush)) {
      rseed = 777; let carry = 0, prev = ptAt(0);
      for (let i = 1; i <= 160; i++) { const q = ptAt(i / 4), d = Math.hypot(q[0] - prev[0], q[1] - prev[1]), sp = Math.max(0.8, w * SPACING[ST.brush]); let t = carry; while (t <= d) { const k = d ? t / d : 0; stamp(x, ST.brush, prev[0] + (q[0] - prev[0]) * k, prev[1] + (q[1] - prev[1]) * k, w); t += sp; } carry = t - d; prev = q; }
      return;
    }
    if (kind === 'pen' && ST.brush === 'brush') {
      x.fillStyle = ST.color; x.globalAlpha = ST.pen.opacity;
      for (let i = 0; i <= 160; i++) { const q = ptAt(i / 4), pr = Math.sin(Math.PI * i / 160); x.beginPath(); x.arc(q[0], q[1], Math.max(0.4, w * (0.05 + 0.95 * Math.pow(pr, 1.4)) / 2), 0, 7); x.fill(); }
      return;
    }
    if (kind === 'pen') { x.globalAlpha = ST.pen.opacity * (ST.brush === 'marker' ? 0.8 : 1); x.strokeStyle = ST.color; }
    else { x.strokeStyle = 'rgba(128,120,150,.55)'; x.setLineDash([2, 3]); x.lineWidth = 1.5; }
    x.beginPath(); for (let i = 0; i <= 40; i++) { const px = 16 + i / 40 * (r.width - 32), py = r.height / 2 + Math.sin(i / 40 * Math.PI * 2) * (r.height / 2 - Math.max(6, w / 2)) * 0.7; i ? x.lineTo(px, py) : x.moveTo(px, py); }
    if (kind === 'pen') { x.lineWidth = w; x.stroke(); } else { x.stroke(); x.setLineDash([]); x.beginPath(); x.arc(r.width / 2, r.height / 2, Math.max(2, w / 2), 0, Math.PI * 2); x.stroke(); }
  };
  requestAnimationFrame(drawIt);
  return { c, redraw: drawIt };
}
function symBlock() {
  const rad = chips([3, 4, 5, 6, 8, 12].map(n => [n, String(n)]), ST.sym.n, v => { ST.sym.n = v; saveST(); render(); });
  rad.classList.toggle('hidden', ST.sym.mode !== 'rad');
  return el('div', { class: 'symb' },
    el('div', { class: 'lbl' }, 'Simetría'),
    chips([['off', 'Apagada'], ['v', 'Espejo ◀▶'], ['h', 'Espejo ▲▼'], ['vh', '4 partes'], ['rad', 'Radial']], ST.sym.mode, v => { ST.sym.mode = v; saveST(); rad.classList.toggle('hidden', v !== 'rad'); render(); }),
    rad,
    switchRow('Regla', 'Arrastra los puntos para moverla; los trazos junto a ella se pegan a la línea', RU.on, v => { RU.on = v; render(); }));
}
function toolOptions(anchor) {
  const side = anchor.closest('#tools') ? 'right' : 'left';
  const box = el('div', { class: 'topt' });
  const pct = v => Math.round(v) + '%', px = v => v + ' px';
  if (tool === 'pen') {
    const pv = strokePreview('pen');
    box.append(el('div', { class: 'ptitle' }, 'Lápiz'), pv.c,
      el('div', { class: 'lbl' }, 'Pincel'), chips(BRUSHES, ST.brush, v => { ST.brush = v; saveST(); pv.redraw(); }),
      slider('Grosor', 1, 100, ST.pen.size, px, v => { ST.pen.size = v; saveST(); updSide(); pv.redraw(); }),
      slider('Opacidad', 5, 100, Math.round(ST.pen.opacity * 100), pct, v => { ST.pen.opacity = v / 100; saveST(); updSide(); pv.redraw(); }),
      slider('Suavizado', 0, 100, ST.pen.smooth, pct, v => { ST.pen.smooth = v; saveST(); }),
      el('p', { class: 'help' }, 'Con lápiz óptico el trazo cambia según la presión.'), symBlock());
  } else if (tool === 'shape') {
    box.append(el('div', { class: 'ptitle' }, 'Formas'),
      chips([['line', 'Línea'], ['rect', 'Rectángulo'], ['ellipse', 'Elipse'], ['triangle', 'Triángulo'], ['arrow', 'Flecha']], ST.shape.kind, v => { ST.shape.kind = v; saveST(); }),
      chips([[false, 'Contorno'], [true, 'Relleno']], ST.shape.fill, v => { ST.shape.fill = v; saveST(); }),
      switchRow('Proporcional', 'Cuadrado, círculo o líneas a 15°', ST.shape.prop, v => { ST.shape.prop = v; saveST(); }),
      slider('Grosor', 1, 100, ST.pen.size, px, v => { ST.pen.size = v; saveST(); updSide(); }),
      slider('Opacidad', 5, 100, Math.round(ST.pen.opacity * 100), pct, v => { ST.pen.opacity = v / 100; saveST(); updSide(); }),
      symBlock());
  } else if (tool === 'text') {
    box.append(el('div', { class: 'ptitle' }, 'Texto'),
      el('div', { class: 'lbl' }, 'Letra'), chips([['sans', 'Normal'], ['serif', 'Con serif'], ['mono', 'Máquina'], ['hand', 'Manuscrita'], ['black', 'Gruesa']], ST.text.font, v => { ST.text.font = v; saveST(); }),
      switchRow('Negrita', '', ST.text.bold, v => { ST.text.bold = v; saveST(); }),
      switchRow('Cursiva', '', ST.text.italic, v => { ST.text.italic = v; saveST(); }),
      el('p', { class: 'help' }, 'Toca el dibujo para escribir. Luego muévelo, agrándalo o gíralo como una selección y toca «Listo». Usa el color actual.'));
  } else if (tool === 'eraser') {
    const pv = strokePreview('eraser');
    box.append(el('div', { class: 'ptitle' }, 'Borrador'), pv.c,
      slider('Grosor', 2, 200, ST.eraser.size, px, v => { ST.eraser.size = v; saveST(); updSide(); pv.redraw(); previewEraser(); }),
      slider('Opacidad', 5, 100, Math.round(ST.eraser.opacity * 100), pct, v => { ST.eraser.opacity = v / 100; saveST(); previewEraser(); }),
      el('p', { class: 'help' }, 'Con opacidad baja el borrador solo aclara el dibujo, sin borrarlo del todo.'),
      symBlock(),
      el('button', { class: 'btn', style: 'width:100%;justify-content:center;margin-top:6px', html: ic('clear') + `<span>Limpiar «${layerOf(activeLayer).name}» en este cuadro</span>`, onclick: () => { closeOverlays(); clearLayer(); } }));
  } else if (tool === 'fill') {
    box.append(el('div', { class: 'ptitle' }, 'Relleno'),
      slider('Tolerancia', 0, 160, ST.fill.tol, v => String(v), v => { ST.fill.tol = v; saveST(); }),
      el('div', { class: 'lbl' }, 'Detectar bordes en'),
      chips([[true, 'Todas las capas'], [false, 'Solo esta capa']], ST.fill.all, v => { ST.fill.all = v; saveST(); }),
      el('p', { class: 'help', style: 'margin-top:10px' }, 'Con «Todas las capas» puedes tener las líneas en una capa y pintar en otra de abajo.'));
  } else if (tool === 'lasso') {
    box.append(el('div', { class: 'ptitle' }, 'Lazo'), el('p', { class: 'help' }, 'Dibuja alrededor de lo que quieras mover. Arrástralo con el dedo; el círculo de la esquina lo agranda y lo gira. «Copiar» y luego «Pegar» lo lleva a otro cuadro.'));
  } else if (tool === 'picker') {
    box.append(el('div', { class: 'ptitle' }, 'Cuentagotas'), el('p', { class: 'help' }, 'Toca o arrastra sobre el dibujo para tomar ese color. Al soltar vuelves a la herramienta anterior.'));
  } else {
    box.append(el('div', { class: 'ptitle' }, 'Mano'), el('p', { class: 'help' }, 'Con un dedo mueves la hoja sin rayar. Con dos dedos acercas, alejas y mueves en cualquier herramienta.'));
  }
  popover(anchor, box, side);
}
function layerPreview(l) {
  const w = 40, h = clamp(Math.round(40 * P.h / P.w), 24, 60);
  const c = mkCanvas(w * 2, h * 2); c.style.width = w + 'px'; c.style.height = h + 'px';
  const x = c.getContext('2d'); x.fillStyle = P.bg; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(E.layers[l.id], 0, 0, c.width, c.height);
  return c;
}
function layersPopover(anchor) {
  commitFloat();
  const box = el('div', { class: 'layers' });
  let pop;
  const redraw = () => {
    box.innerHTML = '';
    box.append(el('div', { class: 'ptitle' }, 'Capas'));
    for (const l of [...P.layers].reverse()) {
      const eye = el('button', { class: 'eye', html: ic(l.visible ? 'eye' : 'eyeoff'), 'aria-label': l.visible ? 'Ocultar' : 'Mostrar' });
      const lk = el('button', { class: 'lock' + (l.locked ? ' on' : ''), html: ic(l.locked ? 'lock' : 'unlock'), 'aria-label': l.locked ? 'Desbloquear' : 'Bloquear' });
      const meta = [blendOf(l) !== 'source-over' ? BLENDS.find(b => b[0] === blendOf(l))[1] : null, l.clip ? 'Recortada' : null, l.alock ? 'Transp. bloqueada' : null].filter(Boolean).join(' · ');
      const row = el('div', { class: 'lrow' + (l.id === activeLayer ? ' on' : '') + (l.visible ? '' : ' off') }, eye, layerPreview(l), el('div', { class: 'lname' }, l.name, meta ? el('small', null, meta) : null), lk);
      row.onclick = e => {
        if (e.target.closest('.lock')) { l.locked = !l.locked; saveMetaSoon(); redraw(); return; }
        if (e.target.closest('.eye')) { l.visible = !l.visible; onionCache.clear(); saveMetaSoon(); render(); regenThumbSoon(); redraw(); return; }
        activeLayer = l.id; updSide(); redraw();
      };
      box.append(row);
    }
    const act = layerOf(activeLayer);
    box.append(slider(`Opacidad de «${act.name}»`, 0, 100, Math.round(act.opacity * 100), v => v + '%', v => { act.opacity = v / 100; onionCache.clear(); render(); saveMetaSoon(); regenThumbSoon(); }));
    const bsel = el('select', { class: 'field', style: 'width:100%;margin:2px 0 4px' }, BLENDS.map(([v, t]) => el('option', { value: v, selected: v === blendOf(act) }, t)));
    bsel.onchange = () => { if (bsel.value === 'source-over') delete act.blend; else act.blend = bsel.value; onionCache.clear(); saveMetaSoon(); render(); regenThumbSoon(); redraw(); };
    box.append(el('div', { class: 'lbl' }, 'Modo de mezcla'), bsel,
      switchRow('Bloquear transparencia', 'Solo pinta donde ya hay dibujo', !!act.alock, v => { if (v) act.alock = true; else delete act.alock; saveMetaSoon(); redraw(); }),
      switchRow('Recortar con la de abajo', 'Solo se ve sobre su dibujo', !!act.clip, v => { if (v) act.clip = true; else delete act.clip; onionCache.clear(); saveMetaSoon(); render(); regenThumbSoon(); redraw(); }));
    const n = P.layers.length, i = P.layers.indexOf(act);
    const btn = (icon, label, fn, dis) => el('button', { html: ic(icon) + `<span>${label}</span>`, disabled: !!dis, onclick: async () => { await fn(); redraw(); pop.replace(); } });
    box.append(el('div', { class: 'lbtns' },
      btn('plus', 'Nueva', addLayer, n >= 6),
      btn('dup', 'Duplicar', dupLayer, n >= 6),
      btn('up', 'Subir', () => moveLayer(1), i >= n - 1),
      btn('down', 'Bajar', () => moveLayer(-1), i <= 0),
      btn('edit', 'Nombre', renameLayer),
      btn('merge', 'Fusionar', mergeDown, i <= 0),
      btn(act.locked ? 'unlock' : 'lock', act.locked ? 'Liberar' : 'Bloquear', () => { act.locked = !act.locked; saveMetaSoon(); }),
      btn('trash', 'Borrar', deleteLayer, n <= 1)));
  };
  redraw();
  pop = popover(anchor, box, 'left');
}
let thumbSoonT = null;
function regenThumbSoon() { clearTimeout(thumbSoonT); thumbSoonT = setTimeout(() => { if (P) regenAllThumbs(); }, 900); }
const addLayer = () => structOp(() => {
  if (P.layers.length >= 6) return false;
  let k = P.layers.length + 1; while (P.layers.some(l => l.name === 'Capa ' + k)) k++;
  const l = { id: uid(), name: 'Capa ' + k, visible: true, opacity: 1 };
  P.layers.splice(P.layers.findIndex(x => x.id === activeLayer) + 1, 0, l); activeLayer = l.id;
});
const dupLayer = () => structOp(async () => {
  if (P.layers.length >= 6) return false;
  const src = layerOf(activeLayer);
  const nl = { id: uid(), name: ('Copia de ' + src.name).slice(0, 30), visible: src.visible, opacity: src.opacity };
  if (src.blend) nl.blend = src.blend; if (src.alock) nl.alock = true; if (src.clip) nl.clip = true;
  for (const f of P.frames) {
    if (!f.has[src.id]) continue;
    const b = await DB.getBlob(bkey(P.id, f.id, src.id));
    if (b) { await DB.putBlob(bkey(P.id, f.id, nl.id), b); f.has[nl.id] = true; }
  }
  P.layers.splice(P.layers.findIndex(x => x.id === src.id) + 1, 0, nl); activeLayer = nl.id;
}).then(regenThumbSoon);
// fusiona la capa actual con la de abajo en TODOS los cuadros; crea una capa nueva (así «Deshacer» devuelve las dos)
const mergeDown = () => structOp(async () => {
  const i = P.layers.findIndex(x => x.id === activeLayer);
  if (i <= 0) return false;
  const up = P.layers[i], lo = P.layers[i - 1];
  if (up.locked || lo.locked) { toast('Libera el candado de las dos capas para fusionarlas'); return false; }
  if (!up.visible || !lo.visible) { toast('Las dos capas tienen que estar visibles para fusionarlas'); return false; }
  const nl = { id: uid(), name: lo.name, visible: true, opacity: 1 };
  if (lo.blend) nl.blend = lo.blend; if (lo.alock) nl.alock = true; if (lo.clip) nl.clip = true;
  const c = mkCanvas(P.w, P.h), x = c.getContext('2d');
  for (const f of P.frames) {
    if (!f.has[lo.id] && !f.has[up.id]) continue;
    x.clearRect(0, 0, P.w, P.h);
    for (const L of [lo, up]) {
      if (!f.has[L.id]) continue;
      const b = await DB.getBlob(bkey(P.id, f.id, L.id)); if (!b) continue;
      const bm = await createImageBitmap(b);
      if (L === up && (up.clip || blendOf(up) !== 'source-over')) {
        // la de arriba se hornea con su recorte y su modo de mezcla
        const t = scratch(P.w, P.h), tx = t.getContext('2d'); tx.drawImage(bm, 0, 0);
        if (up.clip) { const lb = await DB.getBlob(bkey(P.id, f.id, lo.id)); if (lb) { const lbm = await createImageBitmap(lb); tx.globalCompositeOperation = 'destination-in'; tx.drawImage(lbm, 0, 0); tx.globalCompositeOperation = 'source-over'; lbm.close(); } else tx.clearRect(0, 0, P.w, P.h); }
        x.globalAlpha = L.opacity; x.globalCompositeOperation = blendOf(up); x.drawImage(t, 0, 0); x.globalCompositeOperation = 'source-over';
      } else { x.globalAlpha = L.opacity; x.drawImage(bm, 0, 0); }
      bm.close();
    }
    x.globalAlpha = 1;
    await DB.putBlob(bkey(P.id, f.id, nl.id), await canvasBlob(c)); f.has[nl.id] = true;
  }
  P.layers.splice(i - 1, 2, nl); activeLayer = nl.id;
  toast('Capas fusionadas');
}).then(regenThumbSoon);
const deleteLayer = () => structOp(() => {
  if (P.layers.length <= 1) return false;
  const i = P.layers.findIndex(x => x.id === activeLayer); P.layers.splice(i, 1); activeLayer = P.layers[Math.max(0, i - 1)].id;
}).then(regenThumbSoon);
const moveLayer = d => structOp(() => {
  const i = P.layers.findIndex(x => x.id === activeLayer), j = i + d;
  if (j < 0 || j >= P.layers.length) return false;
  const t = P.layers[i]; P.layers[i] = P.layers[j]; P.layers[j] = t;
}).then(regenThumbSoon);
async function renameLayer() {
  const l = layerOf(activeLayer);
  const v = await promptText('Nombre de la capa', l.name);
  if (v) { l.name = v; saveMetaSoon(); }
}
function onionPopover(anchor) {
  const o = ST.onion;
  const box = el('div', { class: 'topt' },
    el('div', { class: 'ptitle' }, 'Papel cebolla'),
    switchRow('Mostrar cuadros vecinos', null, o.on, v => { o.on = v; saveST(); updSide(); render(); }),
    el('div', { class: 'lbl' }, 'Cuadros anteriores (rosa)'),
    chips([[0, '0'], [1, '1'], [2, '2'], [3, '3']], o.prev, v => { o.prev = v; saveST(); render(); }),
    el('div', { class: 'lbl' }, 'Cuadros siguientes (verde)'),
    chips([[0, '0'], [1, '1'], [2, '2'], [3, '3']], o.next, v => { o.next = v; saveST(); render(); }),
    el('div', { style: 'height:8px' }),
    slider('Opacidad', 10, 80, o.opacity, v => v + '%', v => { o.opacity = v; saveST(); render(); }));
  popover(anchor, box, anchor.closest('#side') ? 'left' : 'bottom');
}
function gridPopover(anchor) {
  const g = ST.grid;
  const box = el('div', { class: 'topt' },
    el('div', { class: 'ptitle' }, 'Cuadrícula'),
    switchRow('Mostrar cuadrícula', 'Solo es una guía: no sale en el video, el GIF ni las imágenes', g.on, v => { g.on = v; saveST(); render(); }),
    el('div', { style: 'height:6px' }),
    slider('Tamaño de cada cuadro', 16, 256, g.size, v => v + ' px', v => { g.size = v; saveST(); render(); }, 8),
    el('div', { class: 'chips', style: 'margin-top:8px;gap:6px;flex-wrap:nowrap' }, [32, 64, 128, 256].map(v => { const c = el('button', { class: 'chip' + (v === g.size ? ' on' : ''), style: 'padding:8px 11px' }, String(v)); c.onclick = () => { g.size = v; saveST(); render(); closeOverlays(); gridPopover(anchor); }; return c; })));
  popover(anchor, box, 'bottom');
}
function fpsPopover(anchor) {
  const box = el('div', { class: 'topt' },
    el('div', { class: 'ptitle' }, 'Velocidad'),
    slider('Cuadros por segundo', 1, 60, P.fps, v => v + ' fps', v => { P.fps = v; updFps(); saveMetaSoon(); }),
    el('div', { class: 'chips', style: 'margin-top:8px;gap:6px;flex-wrap:nowrap' }, [6, 12, 24, 30, 60].map(v => { const c = el('button', { class: 'chip' + (v === P.fps ? ' on' : ''), style: 'padding:8px 11px' }, String(v)); c.onclick = () => { P.fps = v; updFps(); saveMetaSoon(); closeOverlays(); fpsPopover(anchor); }; return c; })),
    el('p', { class: 'help' }, `Duración: ${(totalTicks() / P.fps).toFixed(1)} s con ${P.frames.length} ${P.frames.length === 1 ? 'cuadro' : 'cuadros'}. Lo común es 8 a 12 fps; 24 o más se ve muy fluido.`));
  popover(anchor, box, 'top');
}
function frameMenu(anchor) {
  const n = P.frames.length, ln = layerOf(activeLayer).name;
  menuPop(anchor, [
    ['frames', 'Visor de cuadros…', framesViewer],
    ['timer', 'Duración de este cuadro…', () => holdPopover(anchor, new Set([curFrame().id]))],
    ['dup', 'Duplicar cuadro', dupFrame],
    ['plus', 'Cuadro vacío antes', () => addFrame(cur)],
    ['plus', 'Cuadro vacío después', () => addFrame(cur + 1)],
    ['left', 'Mover a la izquierda', () => moveFrame(-1), cur === 0],
    ['right', 'Mover a la derecha', () => moveFrame(1), cur === n - 1],
    ['clear', `Limpiar «${ln}» en este cuadro`, clearLayer],
    ['trash', 'Borrar cuadro', delFrame, n <= 1, true],
  ], 'top');
}
function editorMenu(anchor) {
  menuPop(anchor, [
    ['export', 'Exportar video o GIF', exportSheet],
    ['frames', 'Visor de cuadros', framesViewer],
    ['music', 'Audio y voz', audioSheet],
    ['image', 'Importar imagen o video', importSheet],
    ['onion', 'Papel cebolla…', () => onionPopover(anchor)],
    ['grid', 'Cuadrícula…', () => gridPopover(anchor)],
    ['film', 'Proyecto: nombre, velocidad y fondo', projectSheet],
    ['save', 'Guardar copia del proyecto', () => saveBackup(P)],
    ['gear', 'Ajustes', settingsSheet],
  ], 'bottom');
}
const BGS = ['#ffffff', '#fff8ec', '#f1f1f1', '#fdeef4', '#e9f2ff', '#eaf7ee', '#2a2630', '#000000'];
function projectSheet() {
  commitFloat();
  const name = el('input', { class: 'field', value: P.name, maxlength: 60 });
  name.addEventListener('change', () => { const v = name.value.trim(); if (v) { P.name = v; $('#ename').textContent = v; saveMetaSoon(); } });
  const bgs = el('div', { class: 'bgs' });
  const setBg = c => { P.bg = c; bgs.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.c === c)); saveMetaSoon(); render(); stripEl.querySelectorAll('.fr:not(.add)').forEach(f => f.style.background = c); regenThumbSoon(); };
  BGS.forEach(c => { const b = el('button', { style: `background:${c}`, 'data-c': c, class: c === P.bg ? 'on' : '' }); b.onclick = () => setBg(c); bgs.append(b); });
  const s = sheet('Proyecto', el('div', null,
    el('div', { class: 'lbl', style: 'margin-top:4px' }, 'Nombre'), name,
    el('div', { class: 'lbl' }, 'Velocidad'),
    slider('Cuadros por segundo', 1, 60, P.fps, v => v + ' fps', v => { P.fps = v; updFps(); saveMetaSoon(); }),
    el('div', { class: 'lbl' }, 'Color de la hoja'), bgs,
    el('button', { class: 'btn', style: 'width:100%;margin-top:12px;justify-content:center', html: ic('film') + '<span>Cambiar tamaño del lienzo…</span>', onclick: () => { s.close(); resizeSheet(); } }),
    el('p', { class: 'ptext', style: 'margin-top:14px' }, `Tamaño: ${P.w} × ${P.h} px · ${P.frames.length} ${P.frames.length === 1 ? 'cuadro' : 'cuadros'} · ${P.layers.length} ${P.layers.length === 1 ? 'capa' : 'capas'}`),
    el('div', { class: 'btns' }, el('button', { class: 'btn pri', onclick: () => s.close() }, 'Listo'))),
    { onClose: () => { const v = name.value.trim(); if (v && v !== P.name) { P.name = v; $('#ename').textContent = v; saveMetaSoon(); } } });
}
function settingsSheet() {
  const s = sheet('Ajustes', el('div', null,
    el('div', { class: 'lbl', style: 'margin-top:4px' }, 'Apariencia'),
    chips([['auto', 'Automático'], ['light', 'Claro'], ['dark', 'Oscuro']], ST.theme, v => { ST.theme = v; saveST(); applyTheme(); }),
    el('div', { class: 'lbl' }, 'Dibujo'),
    switchRow('Dibujar solo con lápiz óptico', 'El dedo solo mueve y hace zoom', ST.penOnly, v => { ST.penOnly = v; saveST(); }),
    switchRow('Tocar con dos dedos para deshacer', 'Con tres dedos se rehace', ST.fingerUndo, v => { ST.fingerUndo = v; saveST(); }),
    el('p', { class: 'ptext', style: 'margin-top:16px' }, `MichiClip ${VERSION}. Tus animaciones se guardan solo en este teléfono: usa «Guardar copia» de vez en cuando.` + (DB.memory ? ' (Aquí no se puede guardar: los cambios se pierden al cerrar.)' : '')),
    el('div', { class: 'btns' }, el('button', { class: 'btn pri', onclick: () => s.close() }, 'Listo'))));
}
function exportSheet() {
  if (playing) stopPlay();
  commitFloat();
  const vm = videoMime();
  let fmt = LS.get('expFmt', vm ? 'video' : 'gif'); if (fmt === 'video' && !vm) fmt = 'gif';
  let size = 1, reps = LS.get('expReps', 1);
  const sizeFor = f => f === 'gif' ? 0.5 : 1;
  size = sizeFor(fmt);
  const body = el('div');
  let transparent = false;
  const sizeWrap = el('div'), repWrap = el('div'), transWrap = el('div'), info = el('p', { class: 'ptext', style: 'margin:12px 0 0' });
  const bar = el('i'), prog = el('div', { class: 'prog hidden' }, bar), stat = el('div', { class: 'pstat' }), result = el('div', { class: 'result' });
  const go = el('button', { class: 'btn pri wide', html: ic('export') + '<span>Crear</span>' });
  const dims = k => `${Math.round(P.w * k / 2) * 2} × ${Math.round(P.h * k / 2) * 2}`;
  const updInfo = () => {
    const secs = totalTicks() / P.fps;
    let extra = '';
    if (typeof size === 'string') {
      const pr = EXP_PRESETS[size], g = fitG(pr[1], pr[2]);
      extra = ` La animación se ve a ${g.w} × ${g.h} dentro de ${pr[1]} × ${pr[2]}` + ((g.w !== pr[1] || g.h !== pr[2]) ? ', con barras del color de la hoja' : '') + (g.k > 1.02 ? '; como se agranda, se verá menos nítida' : '') + '.';
    }
    const aN = (P.audio || []).length;
    if (fmt === 'zip') { info.textContent = `${P.frames.length} imágenes PNG numeradas (una por cuadro, sin repetir los cuadros que duran más) dentro de un .zip` + (transparent ? ', con fondo transparente.' : '.'); return; }
    info.textContent = (fmt === 'png' ? `Se guarda el cuadro ${cur + 1} como imagen` + (transparent ? ' con fondo transparente.' : '.') : `${P.frames.length} ${P.frames.length === 1 ? 'cuadro' : 'cuadros'} a ${P.fps} fps = ${secs.toFixed(1)} s` + (fmt === 'video' ? ` × ${reps} = ${(secs * reps).toFixed(1)} s. El video tarda en crearse lo mismo que dura.` : (P.fps > 50 ? '. El GIF no puede ir más rápido que 50 fps: usa la mitad de los cuadros a la misma velocidad.' : '. El GIF se repite solo.') + (transparent ? ' El GIF solo permite transparencia total: los bordes suaves quedan un poco dentados.' : '')) + extra) + (aN ? (fmt === 'video' ? ` Incluye ${aN === 1 ? 'la pista de audio' : 'las ' + aN + ' pistas de audio'}.` : fmt === 'gif' ? ' El GIF no puede llevar sonido.' : '') : '');
  };
  const drawOpts = () => {
    sizeWrap.innerHTML = ''; repWrap.innerHTML = ''; transWrap.innerHTML = '';
    if (fmt !== 'png') {
      const so = [[1, 'Completo · ' + dims(1)], [0.5, 'Mitad · ' + dims(0.5)]];
      if (fmt === 'video') for (const k in EXP_PRESETS) so.push([k, EXP_PRESETS[k][0]]);
      sizeWrap.append(el('div', { class: 'lbl' }, fmt === 'video' ? 'Tamaño o ajuste para redes' : 'Tamaño'), chips(so, size, v => { size = v; updInfo(); }));
    }
    if (fmt !== 'video') transWrap.append(switchRow('Fondo transparente', 'Sin el color de la hoja (para pegar la animación sobre otra cosa)', transparent, v => { transparent = v; updInfo(); }));
    if (fmt === 'video') repWrap.append(el('div', { class: 'lbl' }, 'Repetir la animación'), chips([[1, '1 vez'], [2, '2'], [3, '3'], [5, '5'], [10, '10']], reps, v => { reps = v; LS.set('expReps', v); updInfo(); }));
    updInfo();
  };
  const fmts = [['video', vm && vm.startsWith('video/mp4') ? 'Video MP4' : 'Video'], ['gif', 'GIF animado'], ['png', 'Imagen del cuadro'], ['zip', 'Secuencia PNG (.zip)']].filter(f => f[0] !== 'video' || vm);
  body.append(el('div', { class: 'lbl', style: 'margin-top:4px' }, 'Formato'), chips(fmts, fmt, v => { fmt = v; size = sizeFor(v); LS.set('expFmt', v); drawOpts(); }), sizeWrap, repWrap, transWrap, info,
    el('div', { class: 'btns' }, go), prog, stat, result);
  drawOpts();
  let busy = false;
  const s = sheet('Exportar', body, { onClose: () => { busy = false; } });
  go.onclick = async () => {
    if (busy) return; busy = true; go.disabled = true; result.innerHTML = ''; prog.classList.remove('hidden'); bar.style.width = '0%';
    const setP = k => { bar.style.width = Math.round(k * 100) + '%'; };
    try {
      await flush(); await Promise.all([...pendingSaves]);
      let blob, name, mediaEl;
      const base = safeName(P.name) + '-' + today();
      if (fmt === 'gif') { stat.textContent = 'Creando GIF…'; blob = await makeGif(size, setP, { transparent }); name = base + '.gif'; mediaEl = el('img', { src: URL.createObjectURL(blob) }); }
      else if (fmt === 'video') { stat.textContent = 'Grabando video… no cierres esta ventana'; blob = typeof size === 'string' ? await makeVideo(1, reps, setP, { target: [EXP_PRESETS[size][1], EXP_PRESETS[size][2]] }) : await makeVideo(size, reps, setP); name = base + (blob.type === 'video/mp4' ? '.mp4' : '.webm'); mediaEl = el('video', { src: URL.createObjectURL(blob), controls: true, loop: true, autoplay: true, muted: true, playsinline: true }); }
      else if (fmt === 'zip') { stat.textContent = 'Creando imágenes…'; blob = await makePngZip(size, setP, { transparent }); name = base + '-png.zip'; mediaEl = el('p', { class: 'ptext' }, `${P.frames.length} imágenes PNG`); }
      else { const c = mkCanvas(P.w, P.h); await composeFrame(curFrame(), c.getContext('2d'), P.w, P.h, { transparent }); blob = await canvasBlob(c); name = `${base}-cuadro${cur + 1}.png`; mediaEl = el('img', { src: URL.createObjectURL(blob) }); setP(1); }
      if (!s.sh.isConnected) return;
      stat.textContent = `Listo · ${name} · ${(blob.size / 1048576).toFixed(blob.size > 1048576 ? 1 : 2)} MB`;
      result.append(mediaEl, el('div', { class: 'btns', style: 'margin-top:4px;width:100%' },
        el('button', { class: 'btn wide', html: ic('save') + '<span>Guardar</span>', onclick: () => deliver(blob, name, 'save') }),
        el('button', { class: 'btn pri wide', html: ic('share') + '<span>Compartir</span>', onclick: () => deliver(blob, name, 'share') })));
    } catch (e) { console.error(e); stat.textContent = 'No se pudo crear: ' + (e && e.message || e); }
    finally { busy = false; go.disabled = false; }
  };
}

/* ================= pantalla de inicio ================= */
let homeURLs = [];
async function loadProjects() {
  projects = (await DB.allProjects()) || [];
  projects.sort((a, b) => b.updated - a.updated);
  renderHome();
}
function renderHome() {
  homeURLs.forEach(u => URL.revokeObjectURL(u)); homeURLs = [];
  const plist = $('#plist'); plist.innerHTML = '';
  const all = projects.filter(p => !pendingDelete.has(p.id));
  renderFolders();
  const list = all.filter(p => curFolder === null || (curFolder === '' ? !p.folder : p.folder === curFolder));
  $('#empty').classList.toggle('hidden', all.length > 0);
  if (all.length && !list.length) plist.append(el('p', { class: 'help', style: 'grid-column:1/-1;text-align:center;padding:24px' }, 'No hay animaciones aquí. Usa «Mover a carpeta» en el menú de una animación.'));
  for (const p of list) {
    const img = el('img', { alt: '' });
    const paper = el('div', { class: 'paper', style: `aspect-ratio:${p.w}/${p.h};background:${p.bg}` }, img);
    if (p.w > p.h) { paper.style.height = 'auto'; paper.style.width = '86%'; }
    const more = el('button', { class: 'more', html: ic('more'), 'aria-label': 'Opciones' });
    const n = p.frames.length;
    const card = el('div', { class: 'card' }, el('div', { class: 'th' }, paper), more,
      el('div', { class: 'info' }, el('div', { class: 'nm' }, p.name), el('div', { class: 'meta' }, `${n} ${n === 1 ? 'cuadro' : 'cuadros'} · ${p.fps} fps`)));
    card.addEventListener('click', e => { if (e.target.closest('.more')) projectMenu(p, more); else openProject(p.id); });
    plist.append(card);
    DB.getBlob(tkey(p.id, p.frames[0].id)).then(b => { if (b) { const u = URL.createObjectURL(b); homeURLs.push(u); img.src = u; } else img.remove(); });
  }
}
function projectMenu(p, anchor) {
  menuPop(anchor, [
    ['film', 'Abrir', () => openProject(p.id)],
    ['edit', 'Cambiar nombre', async () => { const v = await promptText('Nombre de la animación', p.name); if (v) { p.name = v; await DB.putProject(p); renderHome(); } }],
    ['dup', 'Duplicar', () => duplicateProject(p)],
    ['folder', 'Mover a carpeta…', () => moveSheet(p)],
    ['save', 'Guardar copia (.michiclip)', () => saveBackup(p)],
    ['trash', 'Borrar', () => deleteProject(p), false, true],
  ], 'bottom');
}
async function duplicateProject(p, nm) {
  const np = JSON.parse(JSON.stringify(p)); np.id = uid(); np.name = nm || (p.name + ' (copia)'); np.created = np.updated = Date.now();
  const keys = await DB.keys(p.id + '/');
  for (const k of keys) { const b = await DB.getBlob(k); if (b) await DB.putBlob(np.id + k.slice(p.id.length), b); }
  await DB.putProject(np); await loadProjects(); toast('Animación duplicada');
}
function deleteProject(p) {
  pendingDelete.add(p.id); renderHome();
  toast(`«${p.name}» borrada`, { label: 'Deshacer', run: () => { pendingDelete.delete(p.id); renderHome(); } },
    () => { if (pendingDelete.has(p.id)) { pendingDelete.delete(p.id); projects = projects.filter(x => x.id !== p.id); DB.delProject(p.id); DB.delPrefix(p.id + '/'); } });
}
const FORMATS = [['v', 'Vertical', '9:16', 720, 1280], ['h', 'Horizontal', '16:9', 1280, 720], ['s', 'Cuadrado', '1:1', 960, 960]];
function newSheet() {
  let fmt = LS.get('newFmt', 'v'), fps = LS.get('newFps', 12), bg = '#ffffff';
  let k = projects.length + 1; while (projects.some(p => p.name === 'Animación ' + k)) k++;
  const name = el('input', { class: 'field', value: 'Animación ' + k, maxlength: 60 });
  const fw = el('div', { class: 'fmts' });
  for (const [id, label, ratio, w, h] of FORMATS) {
    const sc = 46 / Math.max(w, h);
    const b = el('button', { class: 'fmt' + (id === fmt ? ' on' : '') }, el('div', { style: 'height:50px;display:grid;place-items:center' }, el('div', { class: 'shape', style: `width:${Math.round(w * sc)}px;height:${Math.round(h * sc)}px` })), el('b', null, label), el('small', null, ratio));
    b.onclick = () => { fmt = id; fw.querySelectorAll('.fmt').forEach(x => x.classList.remove('on')); b.classList.add('on'); customBox.classList.add('hidden'); };
    fw.append(b);
  }
  // ---- tamaño personalizado ----
  const MINS = 64, MAXS = 2000, MAXPX = 3200000;
  const wIn = el('input', { class: 'field', type: 'number', inputmode: 'numeric', min: MINS, max: MAXS, value: LS.get('newCW', 1080) });
  const hIn = el('input', { class: 'field', type: 'number', inputmode: 'numeric', min: MINS, max: MAXS, value: LS.get('newCH', 1080) });
  const customInfo = el('p', { class: 'help' });
  const cShape = el('div', { class: 'shape' }), cSmall = el('small');
  const fitSize = () => {
    let w = clamp(Math.round(+wIn.value) || 1080, MINS, MAXS), h = clamp(Math.round(+hIn.value) || 1080, MINS, MAXS);
    if (w * h > MAXPX) { const q = Math.sqrt(MAXPX / (w * h)); w = Math.max(MINS, Math.floor(w * q)); h = Math.max(MINS, Math.floor(h * q)); }
    return [w, h];
  };
  const updCustom = () => {
    const [w, h] = fitSize(), sc = 30 / Math.max(w, h);
    cShape.style.width = Math.max(4, Math.round(w * sc)) + 'px'; cShape.style.height = Math.max(4, Math.round(h * sc)) + 'px';
    cSmall.textContent = `${w} × ${h} px`;
    const raw = [Math.round(+wIn.value) || 0, Math.round(+hIn.value) || 0];
    customInfo.textContent = (raw[0] !== w || raw[1] !== h) ? `Se ajustará a ${w} × ${h} px (entre ${MINS} y ${MAXS} px por lado, y no más de ${(MAXPX / 1e6).toFixed(1)} millones de píxeles en total).` : `Entre ${MINS} y ${MAXS} px por lado. Más grande = más detalle, pero la app va más lenta con muchas capas y cuadros.`;
  };
  const setSize = (w, h) => { wIn.value = w; hIn.value = h; updCustom(); };
  [wIn, hIn].forEach(i => { i.addEventListener('input', updCustom); i.addEventListener('change', () => { const [w, h] = fitSize(); setSize(w, h); }); });
  const swap = el('button', { class: 'ib', style: 'margin-top:20px', html: ic('flip'), 'aria-label': 'Intercambiar ancho y alto', onclick: () => { const [w, h] = fitSize(); setSize(h, w); } });
  const quick = chips([['512,512', '512 × 512'], ['1080,1080', '1080 × 1080'], ['1080,1350', '1080 × 1350'], ['1920,1080', '1920 × 1080'], ['1080,1920', '1080 × 1920']], '', v => { const [w, h] = v.split(',').map(Number); setSize(w, h); quick.querySelectorAll('.chip').forEach(x => x.classList.remove('on')); });
  const customBox = el('div', { class: fmt === 'c' ? '' : 'hidden' },
    el('div', { class: 'row', style: 'align-items:flex-start;gap:8px' },
      el('div', { class: 'grow' }, el('div', { class: 'lbl', style: 'margin:10px 2px 6px' }, 'Ancho (px)'), wIn),
      swap,
      el('div', { class: 'grow' }, el('div', { class: 'lbl', style: 'margin:10px 2px 6px' }, 'Alto (px)'), hIn)),
    el('div', { style: 'height:6px' }), quick, customInfo);
  const cTile = el('button', { class: 'fmt wide' + (fmt === 'c' ? ' on' : '') }, el('div', { style: 'width:34px;height:34px;display:grid;place-items:center' }, cShape), el('b', null, 'Personalizado'), cSmall);
  cTile.onclick = () => { fmt = 'c'; fw.querySelectorAll('.fmt').forEach(x => x.classList.remove('on')); cTile.classList.add('on'); customBox.classList.remove('hidden'); updCustom(); };
  fw.append(cTile);
  updCustom();
  const bgs = el('div', { class: 'bgs' });
  BGS.forEach(c => { const b = el('button', { style: `background:${c}`, class: c === bg ? 'on' : '' }); b.onclick = () => { bg = c; bgs.querySelectorAll('button').forEach(x => x.classList.remove('on')); b.classList.add('on'); }; bgs.append(b); });
  const create = el('button', { class: 'btn pri wide', html: ic('plus') + '<span>Crear animación</span>' });
  const s = sheet('Nueva animación', el('div', null,
    el('div', { class: 'lbl', style: 'margin-top:4px' }, 'Nombre'), name,
    el('div', { class: 'lbl' }, 'Formato'), fw, customBox,
    el('div', { class: 'lbl' }, 'Velocidad'), chips([[6, '6 fps'], [8, '8 fps'], [12, '12 fps'], [24, '24 fps'], [30, '30 fps'], [60, '60 fps']], fps, v => { fps = v; }),
    el('div', { class: 'lbl' }, 'Color de la hoja'), bgs,
    el('div', { class: 'btns' }, create)));
  create.onclick = async () => {
    let w, h;
    if (fmt === 'c') { [w, h] = fitSize(); LS.set('newCW', w); LS.set('newCH', h); }
    else { const f = FORMATS.find(x => x[0] === fmt) || FORMATS[0]; w = f[3]; h = f[4]; }
    LS.set('newFmt', fmt); LS.set('newFps', fps);
    const p = { id: uid(), name: name.value.trim() || ('Animación ' + k), w, h, fps, bg, layers: [{ id: uid(), name: 'Capa 1', visible: true, opacity: 1 }], frames: [{ id: uid(), has: {} }], created: Date.now(), updated: Date.now(), v: 1 };
    if (curFolder) p.folder = curFolder;
    await DB.putProject(p); projects.unshift(p); s.close(); openProject(p.id);
  };
}
function homeMenu(anchor) {
  menuPop(anchor, [
    ['open', 'Abrir copia (.michiclip)', importBackup],
    ['folder', 'Nueva carpeta…', newFolder],
    ['gear', 'Ajustes', settingsSheet],
    ['info', 'Acerca de MichiClip', () => { const s = sheet('MichiClip ' + VERSION, el('div', null, el('div', { html: catSVG(true), style: 'width:130px;height:130px;margin:0 auto' }), el('p', { class: 'ptext' }, 'App para animar cuadro por cuadro, hecha para tu teléfono. Hermana de MichiBook.'), el('p', { class: 'ptext' }, 'Consejos: dos dedos para acercar y mover la hoja; tocar con dos dedos deshace. Mantén presionado un cuadro de abajo para ver sus opciones.'), el('div', { class: 'btns' }, el('button', { class: 'btn pri', onclick: () => s.close() }, 'Listo')))); }],
  ], 'bottom');
}

/* ================= abrir / cerrar editor ================= */
async function gcProject(p) {
  const keys = await DB.keys(p.id + '/');
  const fids = new Set(p.frames.map(f => f.id)), lids = new Set(p.layers.map(l => l.id));
  const aids = new Set((p.audio || []).map(a => a.id));
  const del = keys.filter(k => { const [, fid, lid] = k.split('/'); if (fid === 'audio') return !aids.has(lid); return !fids.has(fid) || (lid !== 't' && !lids.has(lid)); });
  if (del.length) await DB.delKeys(del);
}
async function openProject(id) {
  const p = projects.find(x => x.id === id); if (!p) return;
  closeOverlays();
  await gcProject(p).catch(() => { });
  P = p; cur = 0; E.frameId = null; E.layers = {}; E.ctx = {}; E.dirty.clear(); E.tok++; E.loading = false;
  undoS.length = 0; redoS.length = 0; bcClear(); onionCache.clear(); clearThumbs();
  Object.assign(LZ, { phase: null, path: [], float: null, op: null, q: null });
  SK.active = false; SK.shape = null; ptrs.clear(); gmode = null;
  activeLayer = P.layers[P.layers.length - 1].id;
  strokeC = mkCanvas(P.w, P.h); strokeCtx = strokeC.getContext('2d');
  snapC = mkCanvas(P.w, P.h); snapCtx = snapC.getContext('2d', { willReadFrequently: true });
  refC = null; ruInit(); AU.bufs.clear(); AU.peaks.clear(); stopAudio();
  ensureCanvases();
  $('#home').classList.add('hidden'); $('#editor').classList.remove('hidden'); screen = 'editor';
  $('#ename').textContent = P.name; updFps(); updPlayBtn();
  buildTools(); buildSide(); updSelBar();
  V.fitted = true; V.s = 0;
  resizeView();
  buildStrip(); updUndo();
  await loadFrame(0, true);
  loadThumbs();
  if (!ANDROID) { try { history.pushState({ mc: 'editor' }, ''); } catch (e) { } }
}
async function closeEditor(fromPop) {
  if (screen !== 'editor') return;
  if (playing) stopPlay();
  commitFloat(); closeOverlays();
  await flush(); await Promise.all([...pendingSaves]); clearTimeout(metaT); await saveMeta();
  screen = 'home';
  $('#editor').classList.add('hidden'); $('#home').classList.remove('hidden');
  E.layers = {}; E.ctx = {}; E.frameId = null; bcClear(); onionCache.clear(); clearThumbs();
  undoS.length = 0; redoS.length = 0;
  P = null;
  await loadProjects();
  if (!ANDROID && !fromPop) { try { history.back(); } catch (e) { } }
}
window.michiBack = () => {
  if (closeTop()) return true;
  if (playing) { stopPlay(); return true; }
  if (LZ.phase === 'float') { commitFloat(); return true; }
  if (screen === 'editor') { closeEditor(); return true; }
  return false;
};
window.addEventListener('popstate', () => {
  if (screen !== 'editor') return;
  if (closeTop()) { try { history.pushState({ mc: 'editor' }, ''); } catch (e) { } return; }
  closeEditor(true);
});

/* ================= inicio ================= */
function bindStatic() {
  view = $('#view'); vctx = view.getContext('2d'); stage = $('#stage'); toolsEl = $('#tools'); sideEl = $('#side'); stripEl = $('#strip');
  $('#splashCat').innerHTML = catSVG(true); $('#splashCat').firstChild.style.cssText = 'width:190px;height:190px';
  $('#homeLogo').innerHTML = catSVG(false); $('#emptyCat').innerHTML = catSVG(true);
  $('#hMore').innerHTML = ic('more'); $('#hNew').innerHTML = ic('plus');
  $('#hMore').onclick = e => homeMenu(e.currentTarget); $('#hNew').onclick = newSheet;
  $('#bBack').innerHTML = ic('back'); $('#bUndo').innerHTML = ic('undo'); $('#bRedo').innerHTML = ic('redo'); $('#bMore').innerHTML = ic('more');
  $('#bPrev').innerHTML = ic('prev'); $('#bNext').innerHTML = ic('next'); $('#bDup').innerHTML = ic('dup'); $('#bAdd').innerHTML = ic('plus');
  $('#bBack').onclick = () => closeEditor();
  $('#bUndo').onclick = undo; $('#bRedo').onclick = redo;
  $('#bMore').onclick = e => editorMenu(e.currentTarget);
  $('#ename').onclick = async () => { const v = await promptText('Nombre de la animación', P.name); if (v) { P.name = v; $('#ename').textContent = v; saveMetaSoon(); } };
  $('#bPrev').onclick = () => goFrame(cur - 1); $('#bNext').onclick = () => goFrame(cur + 1);
  $('#bPlay').onclick = startPlay; $('#bFps').onclick = e => fpsPopover(e.currentTarget);
  $('#bDup').onclick = dupFrame; $('#bAdd').onclick = () => addFrame(cur + 1);
  $('#zoomPill').onclick = () => { fitView(); render(); };
  view.addEventListener('pointerdown', onDown);
  view.addEventListener('pointermove', onMove);
  view.addEventListener('pointerup', onUp);
  view.addEventListener('pointermove', e => { if (tool === 'eraser' && P && screen === 'editor' && !ptrs.size && e.pointerType !== 'touch') { curAt(e); render(); } });
  view.addEventListener('pointerleave', e => { if (!ptrs.size && CUR.show) { CUR.show = false; render(); } });
  view.addEventListener('pointercancel', onUp);
  view.addEventListener('lostpointercapture', e => { if (ptrs.has(e.pointerId)) onUp(e); });
  view.addEventListener('wheel', e => {
    e.preventDefault(); if (!P) return;
    const r = stage.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top;
    if (e.ctrlKey || !e.shiftKey) {
      const k = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0018)), s = clamp(V.s * k, (V.fitS || 0.1) * 0.35, 16);
      const px = (mx - V.x) / V.s, py = (my - V.y) / V.s; V.s = s; V.x = mx - px * s; V.y = my - py * s;
    } else { V.x -= e.deltaY; }
    V.fitted = false; updZoom(); render();
  }, { passive: false });
  // tira de cuadros
  let lp = null;
  stripEl.addEventListener('pointerdown', e => {
    const fr = e.target.closest('.fr'); if (!fr || fr.classList.contains('add')) return;
    lp = { x: e.clientX, y: e.clientY, fired: false, t: setTimeout(async () => { lp.fired = true; const i = +fr.dataset.i; if (i !== cur) await goFrame(i); frameMenu(stripEl.children[cur] || fr); }, 480) };
  });
  stripEl.addEventListener('pointermove', e => { if (lp && !lp.fired && Math.hypot(e.clientX - lp.x, e.clientY - lp.y) > 10) { clearTimeout(lp.t); lp = null; } });
  const endLp = () => { if (lp) clearTimeout(lp.t); };
  stripEl.addEventListener('pointerup', endLp); stripEl.addEventListener('pointercancel', () => { endLp(); lp = null; });
  stripEl.addEventListener('click', e => {
    const fr = e.target.closest('.fr'); if (!fr) return;
    if (lp && lp.fired) { lp = null; return; } lp = null;
    if (fr.classList.contains('add')) { addFrame(P.frames.length); return; }
    const i = +fr.dataset.i;
    if (playing) stopPlay();
    if (i === cur) frameMenu(fr); else goFrame(i);
  });
  new ResizeObserver(() => resizeView()).observe(stage);
  document.addEventListener('contextmenu', e => { if (!e.target.closest('input')) e.preventDefault(); });
  document.addEventListener('keydown', e => {
    if (screen !== 'editor' || e.target.closest('input') || overlays.length) return;
    const k = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); }
    else if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); redo(); }
    else if (k === 'arrowleft' || k === ',') goFrame(cur - 1);
    else if (k === 'arrowright' || k === '.') goFrame(cur + 1);
    else if (k === ' ') { e.preventDefault(); startPlay(); }
    else if (k === 'arrowup' || k === 'arrowdown') {
      e.preventDefault();
      const i = P.layers.findIndex(l => l.id === activeLayer) + (k === 'arrowup' ? 1 : -1);
      if (i >= 0 && i < P.layers.length) { commitFloat(); activeLayer = P.layers[i].id; updSide(); toast(P.layers[i].name); }
    }
    else if (k === 'o') { ST.onion.on = !ST.onion.on; saveST(); updSide(); render(); }
    else if (k === 'b' || k === 'p') setTool('pen'); else if (k === 'e') setTool('eraser'); else if (k === 'g') setTool('fill'); else if (k === 'l') setTool('lasso'); else if (k === 's') setTool('shape'); else if (k === 't') setTool('text'); else if (k === 'r') { RU.on = !RU.on; toast(RU.on ? 'Regla activada' : 'Regla apagada'); render(); } else if (k === 'i') setTool('picker'); else if (k === 'h') setTool('hand');
  });
}
async function init() {
  applyTheme();
  bindStatic();
  await DB.open();
  await loadProjects();
  if (DB.memory) setTimeout(() => toast('Vista previa: lo que dibujes no se guarda al cerrar.'), 1400);
  const wait = 800 - (performance.now() - T0); if (wait > 0) await sleep(wait);
  const sp = $('#splash'); sp.classList.add('out'); setTimeout(() => sp.remove(), 500);
  if (!ANDROID && 'serviceWorker' in navigator && location.protocol === 'https:' && !/claude|anthropic|usercontent/.test(location.hostname)) {
    navigator.serviceWorker.register('sw.js').catch(() => { });
  }
}
// para pruebas
window.__mc = { importImageLayer, importImageFloat, openVideo, videoToFrames, resizeProject, makeZip, makePngZip, crc32, togglePersp, drawWarp, bakePersp, qWorld, get projects() { return projects; }, get curFolder() { return curFolder; }, AU, addAudioBlob, loadAllBufs, frameSec, frameAt, playTracks, finishRecording, PL, BC, bcMax, startPlay, composeFrame, paintLayers, framesViewer, groupHold, FC: () => FCLIP, get P() { return P; }, get E() { return E; }, get cur() { return cur; }, ST, undoS, redoS, makeGif, makeVideo, videoMime, flush, goFrame, setTool, get tool() { return tool; }, LZ, get V() { return V; }, SK, RU, symXf, BRUSHES, makeTextFloat, ruProj, get activeLayer() { return activeLayer; } };
init();
})();
