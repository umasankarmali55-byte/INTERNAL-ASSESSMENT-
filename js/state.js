'use strict';

const $ = s => document.querySelector(s);
const K = 'ia_folio_v1';

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;'
}[c]));

const SUBJ = [
  ['FLO', 'FIRST LANGUAGE - ODIA'],
  ['SLE', 'SECOND LANGUAGE - ENGLISH'],
  ['TLS/TLH', 'THIRD LANGUAGE - SANSKRIT / HINDI'],
  ['MTH', 'MATHEMATICS'],
  ['GSC', 'GENERAL SCIENCE'],
  ['SSC', 'SOCIAL SCIENCE']
];

const RAW = "BANAMALI MALI|H|89;DEBENDRA MALI|H|90;UMASANKAR MALI|S|86;MADHURI HARIJAN|H|78;BALAKRUSHNA MALI|S|80;RANJITA AMANATYA|H|46;BHUBANA BHATRA|H|79;PRIYA BHATARA|S|79;RANI KUMARI HARIJAN|H|84;MANIRAM BHUMIA|S|42;NABINA HARIJAN|S|65;BABITA PAIK|H|83;DAIMOTI BHATRA|H|68;PHULAMATI BHATRA|H|76;HEMANTA MALI|H|85;TRIPATI MALI|H|91;LACHAMAN NAYAK|S|63;HEMANTA BHATRA|H|66;CHANDRAKALA MALI|H|88;BILASWARI MALI|H|85;BABITA MALI|H|86;RANJIT MALI|S|49;BALADEB BHATRA|S|58;DASUDA NAYAK|H|80;LAXMIKANTA MALI|S|84;RANJITA MALI|H|73;NAGESWARI MALI|H|81;CHANDRAKANTI MALI|H|85;RADHAMANI MALI|S|88;DILESWARI HARIJAN|H|53;NABINA BHATRA|S|75;LATA MALI|S|76;SABITRI PAIK|S|84;LILY GOUDA|H|85;DHANMATI MALI|S|85;ANJALI PAIK|H|43;BILESWARI MALI|S|90;TRIPATI PAIK|S|63;SUSILA BHATRA|S|75;SRIMATI MALI|S|76;KHIRAMANI HARIJAN|H|59;RITA BHATRA|S|68;BALESWARI BHATRA|S|75;MAMATA GOUDA|H|81;SURENDRA HARIJAN|S|44;JITU HARIJAN|S|50;RUPA HARIJAN|S|50";

const defSt = () => RAW.split(';').map((s, i) => {
  const [n, t, a] = s.split('|');
  return {
    id: 's' + i,
    uin: '27216FA' + String(i + 1).padStart(4, '0'),
    name: n,
    tl: t === 'H' ? 'TLH' : 'TLS',
    att: +a
  };
});

const defCfg = () => ({
  school: 'GOVT. U.G. HIGH SCHOOL, MALDA',
  udise: '21290310201',
  code: '216FA',
  mentor: '174FA',
  session: '2026-27',
  att: 'ATTENDANCE FROM 01-04-2026 TO 30-09-2026 (93 working days)',
  att2: 'ATTENDANCE FROM 01-10-2026 TO 31-03-2027 (__ working days)'
});

let S;
try {
  S = JSON.parse(localStorage.getItem(K));
} catch (e) {}

if (!S || !S.st) {
  S = { cfg: defCfg(), st: defSt(), m: {}, a: {} };
}
S.term = S.term || 1;
S.ad = S.ad || {};
S.adjA = S.adjA || {};
S.adjIn = S.adjIn || {};
S.cfg.att2 = S.cfg.att2 || defCfg().att2;

const save = () => {
  try {
    localStorage.setItem(K, JSON.stringify(S));
  } catch (e) {}
};

const TABS = [
  { n: 'ASPIRATIONAL COMPONENT', t: 'asp', gr: 0 },
  { n: 'INTERNAL ASSESSMENT', t: 'ia', gr: 0 },
  { n: 'MASTER ENTRY', t: 'mst', gr: 0 }
];
SUBJ.forEach((x, i) => [1, 2].forEach(q => TABS.push({ n: x[0] + ' - Q' + q, t: 'q', s: i, q, gr: 1 })));

let cur = 0;

const tq = q => q + ((S.term || 1) - 1) * 2;
const AS = () => (S.term === 2 ? (S.a2 = S.a2 || {}) : S.a);
const tname = t => (t.t === 'q' ? SUBJ[t.s][0] + ' - Q' + tq(t.q) : t.n);
const gkey = (s, q) => SUBJ[s][0] + tq(q);

const g = (s, q, u) => (S.m[gkey(s, q)] || {})[u] || Array(8).fill('');

const setm = (s, q, u, a) => {
  const k = gkey(s, q);
  (S.m[k] = S.m[k] || {})[u] = a;
  if (S.ad && S.ad[k]) delete S.ad[k][u];
};

const fm = x => String(+x.toFixed(2));

function nv(v, max) {
  v = String(v).trim().toUpperCase();
  if (v === 'ABS' || v === 'A') return 'ABS';
  if (v === '' || isNaN(v)) return '';
  return String(Math.max(0, Math.min(max, Math.round(+v))));
}

function calc(a) {
  if (a.includes('ABS')) return { abs: 1 };
  if (a.every(v => v === '')) return null;
  let pt = 0, ma = 0;
  a.forEach((v, i) => {
    const n = +v || 0;
    if (i % 2) ma += n;
    else pt += n;
  });
  const gt = pt + ma;
  return { pt, ma, gt, c20: gt / 4, c10: Math.round(gt * 12.5) / 100 };
}

function tn(s, u) {
  const a = calc(g(s, 1, u));
  const b = calc(g(s, 2, u));
  if ((a && a.abs) || (b && b.abs)) return 'ABS';
  if (!a && !b) return null;
  return Math.round(((a ? a.c10 : 0) + (b ? b.c10 : 0)) * 100) / 100;
}

function vals(s, q, u) {
  const c = calc(g(s, q, u));
  const o = {};
  ['pt', 'ma', 'gt', 'c20', 'c10'].forEach(k => {
    o[k] = !c ? '' : c.abs ? 'ABS' : fm(c[k]);
  });
  if (q === 2) {
    const t = tn(s, u);
    o.tot = t === null ? '' : t === 'ABS' ? 'ABS' : fm(t);
    o.rk = typeof t === 'number'
      ? 1 + S.st.filter(x => {
          const y = tn(s, x.id);
          return typeof y === 'number' && y > t + 1e-9;
        }).length
      : t === 'ABS' ? 'ABS' : '';
  }
  return o;
}

function dist(T) {
  const a = Array(8).fill(Math.floor(T / 8));
  let r = T - a.reduce((x, y) => x + y, 0);
  while (r > 0) {
    const i = (Math.random() * 8) | 0;
    if (a[i] < 10) {
      a[i]++;
      r--;
    }
  }
  for (let k = 0; k < 24; k++) {
    const i = (Math.random() * 8) | 0;
    const j = (Math.random() * 8) | 0;
    if (i !== j && a[i] > 0 && a[j] < 10 && Math.random() < 0.6) {
      a[i]--;
      a[j]++;
    }
  }
  return a;
}
