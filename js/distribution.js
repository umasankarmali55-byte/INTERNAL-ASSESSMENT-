'use strict';

/* ---- Automatic Mark Distribution (Master Entry) ---- */
const GK = 'ia_gen_v1';
const UK = 'ia_undo_v1';
const DEF_BIAS = [4, 0, 4, 0, 0, 4];
let GEN = { min: 45, max: 80, mode: 'empty', bias: DEF_BIAS.slice() };
let GP = null;
let UNDO = null;

try {
  const j = JSON.parse(localStorage.getItem(GK));
  if (j && j.max >= 0) {
    GEN = Object.assign(GEN, j);
    if (!Array.isArray(GEN.bias) || GEN.bias.length !== 6) GEN.bias = DEF_BIAS.slice();
  }
} catch (e) {}

try {
  UNDO = JSON.parse(localStorage.getItem(UK));
} catch (e) {}

const saveGEN = () => {
  try {
    localStorage.setItem(GK, JSON.stringify(GEN));
  } catch (e) {}
};

function genPanel() {
  const b = GEN.bias || DEF_BIAS;
  return `<div class="gen"><b>AUTOMATIC MARK DISTRIBUTION SETTINGS</b> <small>Optional. Every student has their own Minimum and Maximum in the table below (each cell is a total out of 80). Manual entry stays available.</small><div class="gf"><label>Minimum Marks (quick set)<input id="gMin" type="number" step="1" value="${GEN.min}"></label><label>Maximum Marks (quick set)<input id="gMax" type="number" step="1" value="${GEN.max}"></label><label>Mode<select id="gMode"><option value="empty"${GEN.mode === 'empty' ? ' selected' : ''}>Fill empty cells only</option><option value="all"${GEN.mode === 'all' ? ' selected' : ''}>Replace existing marks</option></select></label></div><div class="bias-box"><div class="bias-head"><b>Subject Relative Offset (+/− marks out of 80)</b> <small>Higher values give that subject relatively more marks within each student's Min–Max.</small></div><div class="bias-quick"><label>FLO, TLS/TLH &amp; SSC Boost: <input id="gBoost" type="number" step="1" min="-40" max="40" value="${b[0]}"></label><button type="button" onclick="setGroupBoost()">Apply to FLO, TLS/TLH &amp; SSC</button><button type="button" onclick="resetBias(0)">Equal (All 0)</button><button type="button" onclick="resetBias(1)">Default (+4 FLO/TLS/SSC)</button></div><div class="bias-grid">${SUBJ.map((x, s) => `<label>${x[0]}<input id="gb_${s}" type="number" step="1" min="-40" max="40" value="${b[s] ?? 0}" onchange="setBias(${s},this.value)"></label>`).join('')}</div></div><div class="gb"><button onclick="genApply()" title="Copy the quick-set Minimum/Maximum into every student's own fields">Apply to All Students</button><button class="pri" onclick="genPreview()">Auto Distribute Marks</button><button class="clr" onclick="genReset()">✖ CLEAR ALL GENERATED MARKS</button><button onclick="genUndo()"${UNDO ? '' : ' disabled'}>↶ Undo last change</button></div><div id="gStat"></div><div id="gMsg"></div></div>`;
}

function setBias(s, v) {
  let n = Math.round(+v || 0);
  n = Math.max(-40, Math.min(40, n));
  GEN.bias = GEN.bias || DEF_BIAS.slice();
  GEN.bias[s] = n;
  const el = document.getElementById('gb_' + s);
  if (el) el.value = n;
  saveGEN();
}

function setGroupBoost() {
  const el = document.getElementById('gBoost');
  let n = Math.round(+(el ? el.value : 4) || 0);
  n = Math.max(-40, Math.min(40, n));
  if (el) el.value = n;
  GEN.bias = [n, 0, n, 0, 0, n];
  GEN.bias.forEach((v, s) => {
    const inp = document.getElementById('gb_' + s);
    if (inp) inp.value = v;
  });
  saveGEN();
  gMsg(`Relative boost set: FLO, TLS/TLH, SSC = ${n >= 0 ? '+' : ''}${n}; SLE, MTH, GSC = 0.`, 1);
}

function resetBias(def) {
  GEN.bias = def ? DEF_BIAS.slice() : [0, 0, 0, 0, 0, 0];
  GEN.bias.forEach((v, s) => {
    const inp = document.getElementById('gb_' + s);
    if (inp) inp.value = v;
  });
  const boost = document.getElementById('gBoost');
  if (boost) boost.value = GEN.bias[0];
  saveGEN();
  gMsg(def ? 'Reset subject offsets to default (+4 for FLO, TLS/TLH, SSC).' : 'All subject offsets set to 0 (equal distribution).', 1);
}

function gBad(x) {
  const a = x.gmin;
  const b = x.gmax;
  if (a === '' || a == null || b === '' || b == null) return 'missing Minimum/Maximum';
  if (a < 0) return 'Minimum below 0';
  if (b > 80) return 'Maximum above 80';
  if (b < a) return 'Maximum below Minimum';
  return '';
}

function gStat() {
  const e = document.getElementById('gStat');
  if (!e) return;
  const bad = S.st.map((x, i) => [i, x, gBad(x)]).filter(a => a[2]);
  e.innerHTML = bad.length
    ? `<span class="gerr">⚠ ${bad.length} student${bad.length > 1 ? 's have' : ' has'} a missing/invalid range and will be skipped: ${bad.slice(0, 6).map(a => `SL ${a[0] + 1} ${esc(a[1].name)} (${a[2]})`).join('; ')}${bad.length > 6 ? ' …' : ''}</span>`
    : `<span class="gok">All ${S.st.length} students have a valid Minimum/Maximum.</span>`;
}

function gMsg(t, ok) {
  const e = document.getElementById('gMsg');
  if (e) {
    e.textContent = t;
    e.className = ok ? 'gok' : 'gerr';
  }
}

function genRead() {
  const a = document.getElementById('gMin').value.trim();
  const b = document.getElementById('gMax').value.trim();
  if (a === '' || b === '') return gMsg('Enter both Minimum and Maximum marks.');
  const mn = +a;
  const mx = +b;
  if (isNaN(mn) || isNaN(mx)) return gMsg('Marks must be numbers.');
  if (!Number.isInteger(mn) || !Number.isInteger(mx)) return gMsg('Marks must be whole numbers.');
  if (mn < 0) return gMsg('Minimum Marks cannot be negative.');
  if (mx > 80) return gMsg('Maximum Marks cannot exceed 80 (every subject-quarter total is out of 80).');
  if (mx < mn) return gMsg('Maximum Marks must be greater than or equal to Minimum Marks.');
  GEN = Object.assign({}, GEN, { min: mn, max: mx, mode: document.getElementById('gMode').value });
  saveGEN();
  return GEN;
}

function genApply() {
  if (!genRead()) return;
  const had = S.st.filter(x => !gBad(x) && (x.gmin != GEN.min || x.gmax != GEN.max)).length;
  if (had && !confirm(`${had} students already have their own Minimum/Maximum. Replace them with ${GEN.min}–${GEN.max}? (Marks are not changed.)`)) return;
  S.st.forEach(x => {
    x.gmin = GEN.min;
    x.gmax = GEN.max;
  });
  save();
  render();
  gMsg(`Minimum ${GEN.min} / Maximum ${GEN.max} copied to all ${S.st.length} students. You can now edit each student's range.`, 1);
}

function gauss() {
  let u = 0, v = 0;
  while (!u) u = Math.random();
  while (!v) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

function genVec(x) {
  const min = +x.gmin;
  const max = +x.gmax;
  const R = max - min;
  const base = min + R * (0.3 + 0.4 * Math.random());
  const sd = Math.max(1, R / 7);
  const bias = GEN.bias || DEF_BIAS;
  const v = Array.from({ length: 12 }, (_, c) => {
    const s = c >> 1;
    const off = +bias[s] || 0;
    return Math.max(min, Math.min(max, Math.round(base + off + gauss() * sd)));
  });
  if (R > 0 && v.every(n => n === v[0])) {
    const i = (Math.random() * 12) | 0;
    v[i] = v[i] < max ? v[i] + 1 : v[i] - 1;
  }
  return v;
}

function genCompute() {
  const seen = new Set();
  const out = {};
  S.st.forEach(x => {
    if (gBad(x)) return;
    let v, t = 0;
    do {
      v = genVec(x);
      t++;
    } while (+x.gmax > +x.gmin && seen.has(x.gmin + '-' + x.gmax + ':' + v.join()) && t < 30);
    seen.add(x.gmin + '-' + x.gmax + ':' + v.join());
    out[x.id] = v;
  });
  return out;
}

function genPreview() {
  if (!S.st.length) return gMsg('There are no students.');
  GEN.mode = document.getElementById('gMode').value;
  try {
    localStorage.setItem(GK, JSON.stringify(GEN));
  } catch (e) {}
  GP = { vals: genCompute() };
  if (!Object.keys(GP.vals).length) {
    return gMsg("No student has a valid Minimum/Maximum. Enter each student's range in the table, or use Apply to All Students.");
  }
  showPrev();
}

function showPrev() {
  const m = GEN.mode;
  let gen = 0, rep = 0, keep = 0, skip = 0;
  const head = Array.from({ length: 12 }, (_, c) => `<th>${SUBJ[c >> 1][0]} Q${tq((c & 1) + 1)}</th>`).join('');
  const rows = S.st.map((x, i) => {
    const hd = `<tr><td>${i + 1}</td><td>${esc(x.uin)}</td><td class="l">${esc(x.name)}</td>`;
    if (!GP.vals[x.id]) {
      skip++;
      return hd + `<td>${x.gmin ?? ''}–${x.gmax ?? ''}</td><td colspan="12" class="gerr" style="text-align:left">Skipped — ${gBad(x)}</td></tr>`;
    }
    return hd + `<td><b>${x.gmin}–${x.gmax}</b></td>` + Array.from({ length: 12 }, (_, c) => {
      const s = c >> 1;
      const q = (c & 1) + 1;
      const has = g(s, q, x.id).some(v => v !== '');
      const nval = GP.vals[x.id][c];
      const old = vals(s, q, x.id).gt;
      if (has && m === 'empty') {
        keep++;
        return `<td class="gk" title="existing mark kept">${old}</td>`;
      }
      if (has) {
        rep++;
        return `<td class="gr" title="existing mark replaced">${old}→${nval}</td>`;
      }
      gen++;
      return `<td class="gn">${nval}</td>`;
    }).join('') + '</tr>';
  }).join('');

  GP.rep = rep;
  GP.gen = gen;
  $('#gdlg').innerHTML = `<h3>PREVIEW — AUTOMATIC MARK DISTRIBUTION (TERM ${S.term})</h3><p style="margin:0 0 6px">Each student uses their <b>own</b> Minimum–Maximum · Mode: ${m === 'empty' ? 'Fill empty cells only' : 'Replace existing marks'}<br><span class="gn">${gen} new marks</span> · <span class="gk">${keep} existing kept</span> · <span class="gr">${rep} existing replaced</span>${skip ? ` · <span class="gerr">${skip} students skipped (invalid range)</span>` : ''}</p>${rep ? `<p class="gerr">⚠ ${rep} existing marks will be replaced. A backup is kept so you can undo.</p>` : ''}${gen + rep ? '' : '<p class="gerr">Nothing to generate: every cell already has marks. Choose "Replace existing marks" to regenerate.</p>'}<div class="sc" style="max-height:52vh"><table class="pst"><tr><th>SL</th><th>UIN</th><th>STUDENT NAME</th><th>RANGE</th>${head}</tr>${rows}</table></div><p><button class="pri"${gen + rep ? '' : ' disabled'} onclick="genConfirm()">Confirm and Apply Marks</button> <button onclick="genAgain()">Generate Again</button> <button onclick="$('#gdlg').close()">Cancel</button></p>`;
  if (!$('#gdlg').open) $('#gdlg').showModal();
}

function genAgain() {
  GP = { vals: genCompute() };
  showPrev();
}

function snap() {
  UNDO = {
    m: JSON.parse(JSON.stringify(S.m)),
    gen: JSON.parse(JSON.stringify(S.gen || {})),
    ad: JSON.parse(JSON.stringify(S.ad || {})),
    adjA: JSON.parse(JSON.stringify(S.adjA || {}))
  };
  try {
    localStorage.setItem(UK, JSON.stringify(UNDO));
  } catch (e) {}
}

function genConfirm() {
  const m = GEN.mode;
  if (GP.rep > 0 && !confirm(`${GP.rep} existing marks will be REPLACED. A backup is kept so you can undo. Continue?`)) return;
  snap();
  S.gen = S.gen || {};
  let n = 0;
  const cells = [];
  S.st.forEach(x => {
    if (!GP.vals[x.id]) return;
    for (let c = 0; c < 12; c++) {
      const s = c >> 1;
      const q = (c & 1) + 1;
      if (g(s, q, x.id).some(v => v !== '') && m === 'empty') continue;
      const a = dist(GP.vals[x.id][c]).map(String);
      setm(s, q, x.id, a);
      markEdit(s, q, x.id);
      (S.gen[gkey(s, q)] = S.gen[gkey(s, q)] || {})[x.id] = JSON.stringify(a);
      cells.push([x, c]);
      n++;
    }
  });
  const bl = adjAuto(cells);
  save();
  $('#gdlg').close();
  render();
  gMsg(`${n} marks generated, each student within their own Minimum–Maximum.${bl ? ` ${bl} could not take the current subject adjustment without leaving the student's range and were kept as generated.` : ''} Use "Undo" to go back.`, 1);
}

function genOne(id) {
  const x = S.st.find(z => z.id === id);
  const r = gBad(x);
  if (r) return gMsg(`${x.name}: ${r}. Enter a valid Minimum and Maximum first.`);
  const m = document.getElementById('gMode').value;
  const has = c => g(c >> 1, (c & 1) + 1, id).some(v => v !== '');
  const ex = Array.from({ length: 12 }, (_, c) => c).filter(has).length;
  if (m === 'all' && ex && !confirm(`${x.name} already has ${ex} marks. Replace them? A backup is kept for Undo.`)) return;
  const v = genVec(x);
  snap();
  S.gen = S.gen || {};
  let n = 0;
  const cells = [];
  for (let c = 0; c < 12; c++) {
    if (m === 'empty' && has(c)) continue;
    const s = c >> 1;
    const q = (c & 1) + 1;
    const a = dist(v[c]).map(String);
    setm(s, q, id, a);
    markEdit(s, q, id);
    (S.gen[gkey(s, q)] = S.gen[gkey(s, q)] || {})[id] = JSON.stringify(a);
    cells.push([x, c]);
    n++;
  }
  adjAuto(cells);
  save();
  render();
  gMsg(n ? `${n} marks generated for ${x.name} between ${x.gmin} and ${x.gmax}.` : `${x.name} already has all marks (mode: fill empty only).`, 1);
}

function genCells(id) {
  const G = S.gen || {};
  const o = [];
  for (let c = 0; c < 12; c++) {
    const k = gkey(c >> 1, (c & 1) + 1);
    if (G[k] && G[k][id] && JSON.stringify((S.m[k] || {})[id]) === G[k][id]) o.push(k);
  }
  return o;
}

function clrOne(id) {
  const x = S.st.find(z => z.id === id);
  const cells = genCells(id);
  if (cells.length && !confirm(`Are you sure you want to clear the generated marks of ${x.name}? Student information and minimum/maximum settings will remain unchanged.`)) return;
  snap();
  cells.forEach(k => {
    delete S.m[k][id];
    delete S.gen[k][id];
  });
  const left = Array.from({ length: 12 }, (_, c) => c).filter(c => g(c >> 1, (c & 1) + 1, id).some(v => v !== '')).length;
  let extra = 0;
  if (left && confirm(`${x.name} still has ${left} manually entered marks. Clear them as well? (Cancel keeps them.)`)) {
    for (let c = 0; c < 12; c++) delete (S.m[gkey(c >> 1, (c & 1) + 1)] || {})[id];
    extra = left;
  }
  if (!cells.length && !extra) {
    UNDO = null;
    return gMsg(`${x.name} has no generated marks to clear (manual marks are protected).`);
  }
  save();
  render();
  gMsg(`${x.name}: ${cells.length} generated${extra ? ` and ${extra} manual` : ''} marks cleared. Name, Minimum and Maximum are unchanged.`, 1);
}

function genReset() {
  const G = S.gen || {};
  let n = 0;
  Object.keys(G).forEach(k => Object.keys(G[k]).forEach(id => {
    if (JSON.stringify((S.m[k] || {})[id]) === G[k][id]) n++;
  }));
  if (n && !confirm(`Are you sure you want to clear the generated marks (${n} cells)? Student information and minimum/maximum settings will remain unchanged. Manually entered marks are kept.`)) return;
  snap();
  Object.keys(G).forEach(k => Object.keys(G[k]).forEach(id => {
    if (JSON.stringify((S.m[k] || {})[id]) === G[k][id]) delete S.m[k][id];
  }));
  S.gen = {};
  let man = 0;
  S.st.forEach(x => {
    for (let c = 0; c < 12; c++) if (g(c >> 1, (c & 1) + 1, x.id).some(v => v !== '')) man++;
  });
  let extra = 0;
  if (man && confirm(`${man} manually entered marks remain. Also clear them for ALL students? (Cancel keeps them.)`)) {
    S.m = {};
    extra = man;
  }
  if (!n && !extra) {
    UNDO = null;
    return gMsg('No generated marks to clear (manual marks are protected).');
  }
  save();
  render();
  gMsg(`${n} generated${extra ? ` and ${extra} manual` : ''} marks cleared. Students, Minimum and Maximum are unchanged.`, 1);
}

/* ---- Subject-Wise Marks Adjustment (Final = Base + Adjustment) ---- */
let ADJCAP = false;
let ADP = null;

const adjV = k => Math.round(+((S.adjIn || {})[k] || 0)) || 0;

function markEdit(s, q, u) {
  const k = gkey(s, q);
  if (S.ad && S.ad[k]) delete S.ad[k][u];
}

function aMsg(t, ok) {
  const e = document.getElementById('aMsg');
  if (e) {
    e.textContent = t;
    e.className = ok ? 'gok' : 'gerr';
  }
}

function adjRow() {
  return `<tr class="adjr np"><th class="sk1"></th><th class="sk2"></th><th class="sk3">ADJUSTMENT (+/−)</th><th colspan="3" class="adjl">added to every student in that column</th>` + Array.from({ length: 12 }, (_, c) => {
    const k = gkey(c >> 1, (c & 1) + 1);
    const v = adjV(k);
    return `<th class="adjc"><input class="adj${v !== ((S.adjA || {})[k] || 0) ? ' pend' : ''}" type="number" step="1" min="-80" max="80" data-k="${k}" data-r="-1" data-c="${c + 3}" value="${v}"></th>`;
  }).join('') + '<th class="np"></th></tr>';
}

function adjPanel() {
  return `<div class="gen adjp"><b>SUBJECT-WISE MARKS ADJUSTMENT</b> <small>Type +/− marks in the yellow ADJUSTMENT row above each subject column. Final mark = Base mark + Adjustment, so applying the same value twice never adds twice.</small><div class="gb"><button onclick="adjPreview()">Preview Adjusted Marks</button><button class="pri" onclick="adjPreview()">APPLY SUBJECT-WISE ADJUSTMENT</button><button class="clr" onclick="adjReset()">Reset Adjustment Values</button><button onclick="genUndo()"${UNDO ? '' : ' disabled'}>↶ Undo Last Adjustment</button></div><label style="font-weight:700;font-size:12px"><input type="checkbox" id="adjCap" onchange="ADJCAP=this.checked"${ADJCAP ? ' checked' : ''}> Cap marks to each student's Minimum/Maximum instead of blocking them</label><div id="aMsg"></div></div>`;
}

function calculateAdjustedMark(baseMark, adjustment, minMark, maxMark, subjectMaxMark) {
  if (baseMark === null || baseMark === undefined || baseMark === '') return null;
  const base = Number(baseMark);
  const change = Number(adjustment) || 0;
  const fin = base + change;
  const lo = Math.max(0, Number(minMark) || 0);
  const hi = Math.min(maxMark === '' || maxMark == null || isNaN(Number(maxMark)) ? subjectMaxMark : Number(maxMark), Number(subjectMaxMark));
  if (fin < lo || fin > hi) {
    return {
      valid: false,
      originalMark: base,
      adjustment: change,
      attemptedMark: fin,
      lo,
      hi,
      message: `${base} ${change < 0 ? '−' : '+'} ${Math.abs(change)} = ${fin} is ${fin < lo ? 'below the minimum' : 'above the maximum'} (${fin < lo ? lo : hi})`
    };
  }
  return { valid: true, originalMark: base, adjustment: change, finalMark: fin };
}

function adjCompute() {
  const out = [];
  S.st.forEach(x => {
    const row = [];
    for (let c = 0; c < 12; c++) {
      const s = c >> 1;
      const q = (c & 1) + 1;
      const k = gkey(s, q);
      const A = adjV(k);
      const a = g(s, q, x.id);
      if (a.every(v => v === '') || a.includes('ABS')) {
        row.push({ st: 'none' });
        continue;
      }
      const tot = a.reduce((n, v) => n + (+v), 0);
      const d0 = ((S.ad || {})[k] || {})[x.id] || 0;
      const base = tot - d0;
      if (base + A === tot) {
        row.push({ st: 'same', tot, base, A });
        continue;
      }
      const bad = gBad(x);
      const res = calculateAdjustedMark(base, A, bad ? 0 : x.gmin, bad ? 80 : x.gmax, 80);
      if (res.valid) {
        row.push({ st: 'chg', tot, base, A, fin: res.finalMark });
        continue;
      }
      if (ADJCAP) {
        const fin = Math.max(res.lo, Math.min(res.hi, res.attemptedMark));
        row.push(fin === tot ? { st: 'same', tot, base, A } : { st: 'cap', tot, base, A, fin, why: res.message });
        continue;
      }
      row.push({ st: 'bad', tot, base, A, tgt: res.attemptedMark, why: res.message });
    }
    out.push(row);
  });
  return out;
}

function adjAuto(cells) {
  let bl = 0;
  S.ad = S.ad || {};
  S.gen = S.gen || {};
  cells.forEach(([x, c]) => {
    const s = c >> 1;
    const q = (c & 1) + 1;
    const k = gkey(s, q);
    const A = (S.adjA || {})[k] || 0;
    if (!A) return;
    const a = g(s, q, x.id);
    const tot = a.reduce((n, v) => n + (+v), 0);
    const bad = gBad(x);
    const res = calculateAdjustedMark(tot, A, bad ? 0 : x.gmin, bad ? 80 : x.gmax, 80);
    if (!res.valid) {
      bl++;
      return;
    }
    const na = dist(res.finalMark).map(String);
    setm(s, q, x.id, na);
    (S.ad[k] = S.ad[k] || {})[x.id] = A;
    if (S.gen[k]) S.gen[k][x.id] = JSON.stringify(na);
  });
  return bl;
}

function adjPreview() {
  if (!S.st.length) return aMsg('There are no students.');
  ADP = adjCompute();
  showAdj();
}

function showAdj() {
  const hs = Array.from({ length: 12 }, (_, c) => {
    const k = gkey(c >> 1, (c & 1) + 1);
    const v = adjV(k);
    return `<th>${SUBJ[c >> 1][0]} Q${tq((c & 1) + 1)}<br><span class="adjv">${v > 0 ? '+' : ''}${v}</span></th>`;
  }).join('');

  let chg = 0, same = 0, bad = 0, cap = 0;
  const list = [];
  const rows = S.st.map((x, i) => `<tr><td>${i + 1}</td><td class="l">${esc(x.name)}</td><td>${gBad(x) ? '—' : x.gmin + '–' + x.gmax}</td>` + ADP[i].map((r, c) => {
    if (r.st === 'none') return '<td class="gk"></td>';
    if (r.st === 'same') {
      same++;
      return `<td class="gk">${r.tot}</td>`;
    }
    if (r.st === 'chg') {
      chg++;
      return `<td class="gn">${r.tot}→${r.fin}</td>`;
    }
    if (r.st === 'cap') {
      cap++;
      return `<td class="gr" title="${esc(r.why)}">${r.tot}→${r.fin} (capped)</td>`;
    }
    bad++;
    list.push(`SL ${i + 1} ${x.name} — ${SUBJ[c >> 1][0]} Q${tq((c & 1) + 1)}: ${r.why}`);
    return `<td class="gbad" title="${esc(r.why)}">${r.tot} ✖</td>`;
  }).join('') + '</tr>').join('');

  $('#adlg').innerHTML = `<h3>PREVIEW — SUBJECT-WISE ADJUSTMENT (TERM ${S.term})</h3><p style="margin:0 0 6px"><span class="gn">${chg + cap} marks will change</span> · <span class="gk">${same} unchanged</span>${cap ? ` · <span class="gr">${cap} capped to the student's range</span>` : ''}${bad ? ` · <span class="gerr">${bad} blocked</span>` : ''}</p>${bad ? `<p class="gerr">⚠ ${bad} adjusted marks would go outside the student's Minimum/Maximum (or 0–80). They are NOT changed:<br>${list.slice(0, 8).map(esc).join('<br>')}${list.length > 8 ? '<br>…' : ''}</p>` : ''}${chg + cap ? '' : '<p class="gerr">Nothing to change with the current adjustment values.</p>'}<div class="sc" style="max-height:50vh"><table class="pst"><tr><th>SL</th><th>STUDENT NAME</th><th>RANGE</th>${hs}</tr>${rows}</table></div><p><button class="pri"${chg + cap ? '' : ' disabled'} onclick="adjConfirm()">Apply Adjustment</button> <button onclick="$('#adlg').close()">Cancel</button> <button class="clr" onclick="$('#adlg').close();adjReset()">Reset Adjustment Values</button></p>`;
  if (!$('#adlg').open) $('#adlg').showModal();
}

function adjConfirm() {
  snap();
  S.ad = S.ad || {};
  S.adjA = S.adjA || {};
  S.gen = S.gen || {};
  let n = 0;
  S.st.forEach((x, i) => ADP[i].forEach((r, c) => {
    if (r.st !== 'chg' && r.st !== 'cap') return;
    const s = c >> 1;
    const q = (c & 1) + 1;
    const k = gkey(s, q);
    const old = JSON.stringify(g(s, q, x.id));
    const a = dist(r.fin).map(String);
    setm(s, q, x.id, a);
    (S.ad[k] = S.ad[k] || {})[x.id] = r.fin - r.base;
    if (S.gen[k] && S.gen[k][x.id] === old) S.gen[k][x.id] = JSON.stringify(a);
    n++;
  }));
  for (let c = 0; c < 12; c++) {
    const k = gkey(c >> 1, (c & 1) + 1);
    S.adjA[k] = adjV(k);
  }
  save();
  $('#adlg').close();
  render();
  aMsg(`${n} marks adjusted. Applying the same values again will not change them. Use "Undo Last Adjustment" to go back.`, 1);
}

function adjReset() {
  S.adjIn = {};
  save();
  render();
  aMsg('Adjustment values reset to 0. Marks that were already adjusted keep their adjustment — apply 0 to take it back off.', 1);
}

function genUndo() {
  if (!UNDO) return;
  if (!confirm('Restore the marks as they were before the last distribution/reset?')) return;
  S.m = UNDO.m;
  S.gen = UNDO.gen;
  S.ad = UNDO.ad || {};
  S.adjA = UNDO.adjA || {};
  UNDO = null;
  try {
    localStorage.removeItem(UK);
  } catch (e) {}
  save();
  render();
  gMsg('Previous marks restored.', 1);
}
