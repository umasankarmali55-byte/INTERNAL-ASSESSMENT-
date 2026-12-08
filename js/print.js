'use strict';

let allMode = false;
let swapped = false;

/* ---- Custom Page Margins ---- */
const MK = 'ia_margins_v1';
const MD = () => ({ t: 0.6, b: 0.6, l: 0.6, r: 0.6 });
const PGW = { port: [210, 297], land: [297, 210] };
const PRE = { Narrow: 5, Moderate: 8, Normal: 12 };

let MG = { port: MD(), land: MD() };
try {
  const j = JSON.parse(localStorage.getItem(MK));
  if (j && j.port && j.land) MG = j;
} catch (e) {}

const saveMG = () => {
  try {
    localStorage.setItem(MK, JSON.stringify(MG));
  } catch (e) {}
};

const orient = t => (t.t === 'q' || t.t === 'mst' ? 'land' : 'port');

const pgRule = o => {
  const m = MG[o];
  return `size:A4 ${o === 'port' ? 'portrait' : 'landscape'};margin:${m.t}mm ${m.r}mm ${m.b}mm ${m.l}mm`;
};

function setPage(o) {
  document.documentElement.style.setProperty('--sig', (PS.__sig > 0 ? PS.__sig : 18) + 'mm');
  o = o || orient(TABS[cur]);
  $('#pg').textContent = `@page{${pgRule(o)}}@page portrait-report{${pgRule('port')}}@page landscape-report{${pgRule('land')}}`;
}

const presetOf = m => {
  for (const k in PRE) {
    if ('tblr'.split('').every(x => +m[x] === PRE[k])) return k;
  }
  return 'Custom';
};

function mgPrev(o) {
  const m = MG[o];
  const [pw, ph] = PGW[o];
  const sc = o === 'port' ? 120 : 170;
  const H = sc * ph / pw;
  const f = sc / pw;
  return `<div style="position:relative;width:${sc}px;height:${H}px;background:#fff;border:1px solid #333;box-shadow:2px 2px 6px #0004"><div style="position:absolute;left:${m.l * f}px;right:${m.r * f}px;top:${m.t * f}px;bottom:${m.b * f}px;border:1px dashed #15508c;background:#e4ecfb"></div></div><div style="font-size:12px;margin-top:4px"><b>Printable area: ${+(pw - m.l - m.r).toFixed(1)} × ${+(ph - m.t - m.b).toFixed(1)} mm</b></div>`;
}

function mgBlock(o) {
  const m = MG[o];
  return `<div class="mgb"><h4>${o === 'port' ? 'A4 PORTRAIT — Internal Assessment &amp; Aspirational Component' : 'A4 LANDSCAPE — all 12 subject sheets &amp; Master Entry'}</h4><label>Preset <select id="mgs_${o}" onchange="mgPre('${o}',this.value)">${['Narrow', 'Moderate', 'Normal', 'Custom'].map(k => `<option${presetOf(m) === k ? ' selected' : ''}>${k}${PRE[k] ? ' (' + PRE[k] + ' mm)' : ''}</option>`).join('')}</select></label><div class="mgf">${[['t', 'Top'], ['b', 'Bottom'], ['l', 'Left'], ['r', 'Right']].map(([k, l]) => `<label>${l} Margin (mm)<span class="ms"><button onclick="mgStep('${o}','${k}',-1)">−</button><input id="mg_${o}_${k}" type="number" step="0.1" min="0" max="50" value="${m[k]}" oninput="mgSet('${o}','${k}',this.value)"><button onclick="mgStep('${o}','${k}',1)">+</button></span></label>`).join('')}</div><div id="mgp_${o}" class="mgv">${mgPrev(o)}</div><p><button class="pri" onclick="mgApply('${o}')">${o === 'land' ? 'Apply to All 12 Subjects' : 'Apply Margins'}</button> <button onclick="mgReset('${o}')">Reset to Default (0.6 mm)</button></p></div>`;
}

function mgUI() {
  $('#mdlg').innerHTML = `<h3>PRINT MARGIN SETTINGS</h3><p style="margin:0 0 8px">Margins are saved automatically and used identically by the page preview, Print and Save as PDF. Portrait and Landscape have separate settings.</p><div class="mgg">${mgBlock('port')}${mgBlock('land')}</div><p><button onclick="$('#mdlg').close()">Close</button></p>`;
}

function openMG() {
  mgUI();
  if (!$('#mdlg').open) $('#mdlg').showModal();
}

function mgSet(o, k, v) {
  v = +v;
  if (!(v >= 0)) return;
  MG[o][k] = Math.min(50, Math.round(v * 100) / 100);
  if (PGW[o][0] - MG[o].l - MG[o].r < 60 || PGW[o][1] - MG[o].t - MG[o].b < 60) {
    MG[o][k] = 0.6;
  }
  saveMG();
  document.getElementById('mgp_' + o).innerHTML = mgPrev(o);
  document.getElementById('mgs_' + o).selectedIndex = ['Narrow', 'Moderate', 'Normal', 'Custom'].indexOf(presetOf(MG[o]));
  setPage();
  render();
}

function mgPre(o, v) {
  v = v.split(' ')[0];
  if (PRE[v]) MG[o] = { t: PRE[v], b: PRE[v], l: PRE[v], r: PRE[v] };
  saveMG();
  mgUI();
  setPage();
  render();
}

function mgStep(o, k, d) {
  const v = Math.max(0, Math.round((+MG[o][k] + d) * 100) / 100);
  document.getElementById('mg_' + o + '_' + k).value = v;
  mgSet(o, k, v);
}

function mgApply(o) {
  saveMG();
  setPage();
  render();
}

function mgReset(o) {
  MG[o] = MD();
  saveMG();
  mgUI();
  setPage();
  render();
}

/* ---- Rows-Per-Page Print Settings ---- */
const PK = 'ia_print_v1';
let PS = {};
let prev = false;
let D = {};

try {
  PS = JSON.parse(localStorage.getItem(PK)) || {};
} catch (e) {}

const savePS = () => {
  try {
    localStorage.setItem(PK, JSON.stringify(PS));
  } catch (e) {}
};

const pkey = t => (t.t === 'q' ? SUBJ[t.s][0].replace('/', '_') + 'Q' + t.q : t.t);
const defR = t => (t.t === 'q' ? (t.s === 2 ? 47 : t.q === 1 ? 50 : 48) : 52);
const getR = t => {
  if (t.t === 'q' && PS.__uni > 0) return PS.__uni;
  const v = Math.floor(+PS[pkey(t)]);
  return v > 0 ? v : defR(t);
};

const SECT = () => [TABS[1], TABS[0], ...TABS.filter(t => t.t === 'q')];

function paged(t) {
  const n = S.st.length;
  const r = getR(t);
  const od = orient(t);
  const m = MG[od];
  const pw = od === 'land' ? 297 : 210;
  const ph = od === 'land' ? 210 : 297;
  if (!n) return tbl(t, false);
  const P = Math.ceil(n / r);
  let o = '';
  for (let k = 0; k < P; k++) {
    const lo = k * r;
    const hi = Math.min(n, lo + r);
    o += `<div class="pgl np">Page ${k + 1} of ${P} · SL NO ${lo + 1}–${hi}</div><div class="pbk paper" style="width:${pw}mm;height:${ph}mm;padding:${m.t}mm ${m.r}mm ${m.b}mm ${m.l}mm"><div class="pin">${tbl(t, false, lo, hi)}</div></div>`;
  }
  return o;
}

const psName = t => (t.t === 'ia' ? 'INTERNAL ASSESSMENT' : t.t === 'asp' ? 'ASPIRATIONAL COMPONENT' : SUBJ[t.s][1] + ' — QUARTER ' + tq(t.q));

function psPrev(k) {
  const n = S.st.length;
  const r = eff(k);
  const P = Math.max(1, Math.ceil(n / r));
  const pg = [];
  for (let i = 0; i < P; i++) {
    const lo = i * r;
    const hi = Math.min(n, lo + r);
    pg.push([i + 1, lo + 1, hi, (S.st[lo] || {}).name, (S.st[hi - 1] || {}).name]);
  }
  const sh = P > 6 ? [...pg.slice(0, 3), null, ...pg.slice(-2)] : pg;
  return `<b>${n} students · ${P} page${P > 1 ? 's' : ''}</b> · ` + sh.map(x => (x ? `<span title="${esc(x[3] + ' → ' + x[4])}">P${x[0]}: ${x[1]}–${x[2]}</span>` : '…')).join(' | ');
}

function psLoad() {
  D = {};
  SECT().forEach(t => {
    const k = pkey(t);
    const v = Math.floor(+PS[k]);
    D[k] = v > 0 ? v : defR(t);
  });
  D.__uni = PS.__uni > 0 ? PS.__uni : 0;
  D.__sig = PS.__sig > 0 ? PS.__sig : 0;
}

const eff = k => {
  const t = SECT().find(t => pkey(t) === k);
  return t.t === 'q' && D.__uni > 0 ? D.__uni : D[k];
};

function openPS() {
  psLoad();
  psUI();
  if (!$('#pdlg').open) $('#pdlg').showModal();
}

function sigSet(v, d) {
  const e = document.getElementById('sigN');
  v = Math.max(5, Math.min(60, (d ? +e.value + d : +v) || 18));
  e.value = v;
  PS.__sig = v;
  D.__sig = v;
  savePS();
  render();
}

function psUI() {
  const U = D.__uni > 0;
  $('#pdlg').innerHTML = `<h3>PRINT LAYOUT &amp; ROW SETTINGS</h3><div class="uni" style="background:#fff8e1;border-color:#e0a800"><b>SIGNATURE SPACE</b> (above "Signature of Subject Teacher" / "Head of Institution" / "Headmaster" on every sheet): <span style="white-space:nowrap"><button onclick="sigSet(0,-2)">−</button><input id="sigN" type="number" min="5" max="60" value="${PS.__sig > 0 ? PS.__sig : 18}" style="width:64px;text-align:center" oninput="sigSet(this.value)"> mm <button onclick="sigSet(0,2)">+</button></span></div><div class="uni"><b>COMMON SETTINGS FOR ALL 12 SUBJECTS</b> — A4 Landscape · 0.6 mm margins · fit to one page width · automatic row height<br><span style="white-space:nowrap">Rows per page: <button onclick="uniAdj(-1)">−</button><input id="uniN" type="number" min="1" max="500" value="${U ? D.__uni : 48}" style="width:64px;text-align:center" oninput="uniAdj(0)"><button onclick="uniAdj(1)">+</button></span> <button class="pri big" onclick="uniApply()">APPLY UNIFORM SETTINGS TO ALL 12 SUBJECTS</button>${U ? ` <button onclick="uniOff()">Use individual settings</button><br><span class="cnt">UNIFORM MODE ON — all 12 subjects print ${D.__uni} rows per page with identical layout</span>` : ''}</div><p style="margin:0 0 6px">Number of student rows on each printed A4 page. Headings repeat on every page. Hover a page range to see its first and last student.</p><div class="sc" style="max-height:62vh"><table class="pst"><tr><th>Section</th><th>Orientation</th><th>Rows per page</th><th>Default</th><th>Pages preview</th></tr>` + SECT().map(t => {
    const k = pkey(t);
    return `<tr><td class="l">${esc(psName(t))}</td><td>${t.t === 'q' ? 'Landscape' : 'Portrait'}</td><td style="white-space:nowrap"><button onclick="psAdj('${k}',-1)" ${U && t.t === 'q' ? 'disabled' : ''}>−</button><input id="pi_${k}" type="number" min="1" max="500" ${U && t.t === 'q' ? 'disabled' : ''} value="${eff(k)}" oninput="psSet('${k}',this.value)" style="width:58px;text-align:center"><button onclick="psAdj('${k}',1)" ${U && t.t === 'q' ? 'disabled' : ''}>+</button></td><td><button onclick="psDef('${k}')">${defR(t)}</button></td><td class="l" id="pv_${k}" style="font-weight:400">${psPrev(k)}</td></tr>`;
  }).join('') + `</table></div><p><button class="pri" onclick="psApply()">Apply Settings</button> <button onclick="psReset()">Reset Settings</button> <button onclick="$('#pdlg').close()">Close</button></p>`;
}

function uniAdj(d) {
  const e = document.getElementById('uniN');
  const v = Math.max(1, Math.min(500, Math.floor(+e.value || 48) + d));
  e.value = v;
  if (D.__uni > 0) {
    D.__uni = v;
    psUI();
  }
}

function uniApply() {
  const v = Math.max(1, Math.min(500, Math.floor(+document.getElementById('uniN').value) || 48));
  D.__uni = v;
  PS = Object.assign({}, D);
  savePS();
  psUI();
  render();
}

function uniOff() {
  D.__uni = 0;
  PS = Object.assign({}, D);
  savePS();
  psUI();
  render();
}

function psRef(k) {
  document.getElementById('pi_' + k).value = D[k];
  document.getElementById('pv_' + k).innerHTML = psPrev(k);
}

function psSet(k, v) {
  v = Math.floor(+v);
  if (!(v > 0)) return;
  D[k] = Math.min(500, v);
  document.getElementById('pv_' + k).innerHTML = psPrev(k);
}

function psAdj(k, d) {
  D[k] = Math.max(1, Math.min(500, D[k] + d));
  psRef(k);
}

function psDef(k) {
  D[k] = defR(SECT().find(t => pkey(t) === k));
  psRef(k);
}

function psApply() {
  PS = Object.assign({}, D);
  savePS();
  $('#pdlg').close();
  render();
}

function psReset() {
  PS = {};
  savePS();
  psLoad();
  psUI();
  render();
}

/* ---- Fit Pages to A4 ---- */
function fitPages(L, T) {
  const mg = MG[L ? 'land' : 'port'];
  const pw = L ? 297 : 210;
  const ph = L ? 210 : 297;
  const w = (pw - mg.l - mg.r) * 96 / 25.4 - 12;
  const h = (ph - mg.t - mg.b) * 96 / 25.4 - 14;

  T.forEach(tb => {
    tb.style.zoom = 1;
    tb.querySelectorAll('tr,td').forEach(r => (r.style.height = ''));
    tb.querySelectorAll('input').forEach(i => (i.style.height = ''));
    const dw = tb.classList.contains('ia') ? w : 1140;
    tb.style.width = dw + 'px';
    tb._W = Math.max(tb.offsetWidth, dw);
  });

  let z = Math.min(1, ...T.map(tb => w / tb._W));
  T.forEach(tb => {
    tb.style.width = (w / z) + 'px';
    tb._th = tb.offsetHeight;
  });
  T.forEach(tb => {
    const f = (h / tb._th) * 0.985;
    if (tb._th * z > h && f >= 0.62) z = Math.min(z, f);
  });
  window._z = z;
  T.forEach(tb => (tb.style.width = (w / z) + 'px'));

  const I = T.map(tb => {
    const rows = [...tb.querySelectorAll('tbody tr[data-u],tbody tr.sr')];
    const ft = tb.querySelector('tr.ft');
    return {
      rows,
      rpp: +tb.dataset.rpp || 0,
      hd: tb.tHead.offsetHeight,
      ft: ft ? ft.offsetHeight : 0,
      nat: rows.length ? rows.reduce((a, r) => a + r.offsetHeight, 0) / rows.length : 0
    };
  });

  const A = I.filter(x => x.rpp && x.rows.length);
  let msg = '';
  if (A.length) {
    let R = [];
    if (L) {
      const bx = document.createElement('div');
      bx.className = 'paper';
      bx.style.cssText = 'position:absolute;left:-99999px;top:0;visibility:hidden';
      bx.innerHTML = SECT().filter(t => t.t === 'q').map(t => `<div class="pin">${tbl(t, false)}</div>`).join('');
      document.body.appendChild(bx);
      R = [...bx.querySelectorAll('table')].map(tb => {
        tb.style.width = (w / z) + 'px';
        const rows = [...tb.querySelectorAll('tbody tr[data-u]')];
        const ft = tb.querySelector('tr.ft');
        return {
          rows,
          rpp: +tb.dataset.rpp || 0,
          hd: tb.tHead.offsetHeight,
          ft: ft ? ft.offsetHeight : 0,
          nat: rows.length ? rows.reduce((a, r) => a + r.offsetHeight, 0) / rows.length : 0
        };
      }).filter(x => x.rpp && x.rows.length);
      bx.remove();
    }

    const AA = A.concat(R);
    const FT = Math.max(0, ...I.concat(R).map(x => x.ft));
    const S0 = Math.min(...AA.map(x => (h / z - x.hd - FT) / x.rpp)) * 0.985;
    const nat = Math.max(...AA.map(x => x.nat));
    const rh = Math.max(S0, nat);

    if (AA.some(x => x.hd + Math.min(x.rpp, x.rows.length) * rh + FT > h / z + 1)) {
      msg = `⚠ Rows per page is too high for this layout: each row needs about ${Math.ceil(nat * z)} px but only ${Math.floor(S0 * z)} px is available with the current margins. Reduce Rows per page or the margins (rows are kept at the minimum readable height and the page may overflow).`;
    }
    A.forEach(x => x.rows.forEach(r => {
      r.style.height = rh + 'px';
      r.querySelectorAll('td').forEach(c => (c.style.height = rh + 'px'));
      r.querySelectorAll('input').forEach(i => (i.style.height = Math.max(13, rh - 6) + 'px'));
    }));
  }

  const wn = document.getElementById('warn');
  if (wn) {
    wn.textContent = msg;
    wn.style.display = msg ? 'block' : 'none';
  }
  T.forEach(tb => (tb.style.zoom = z));
}

addEventListener('beforeprint', () => {
  if (!allMode && TABS[cur].t !== 'mst') {
    $('#sheet').innerHTML = paged(TABS[cur]);
    swapped = true;
  }
  fitPages(allMode || orient(TABS[cur]) === 'land', [...document.querySelectorAll('#sheet table')]);
});

addEventListener('afterprint', () => {
  document.querySelectorAll('#sheet table').forEach(tb => {
    tb.style.zoom = '';
    tb.style.width = '';
  });
  if (allMode || swapped) {
    allMode = false;
    swapped = false;
    render();
  }
});

function printTab(i) {
  cur = i;
  render();
  setTimeout(() => window.print(), 80);
}

function printAll() {
  allMode = true;
  $('#sheet').innerHTML = TABS.filter(t => t.t === 'q').map(t => paged(t)).join('');
  $('#tools').innerHTML = '';
  setPage('land');
  $('#sheet').className = 'subject-landscape-print';
  setTimeout(() => window.print(), 80);
}
