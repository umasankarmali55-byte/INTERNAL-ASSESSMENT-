'use strict';

function tbl(t, plain, lo = 0, hi = 1e9) {
  const c = S.cfg;
  const codes = `UDISE CODE - ${esc(c.udise)} &nbsp;|&nbsp; SCHOOL CODE - ${esc(c.code)} &nbsp;|&nbsp; MENTOR SCHOOL CODE - ${esc(c.mentor)}`;
  const hd = (N, l) => l.map((x, i) => `<tr><th colspan="${N}" class="h1" style="${i ? '' : 'font-size:15px'}">${x}</th></tr>`).join('');
  const ftr = (N, two) => hi < S.st.length ? '' : two
    ? `<tr class="ft"><td colspan="${Math.ceil(N / 2)}" style="text-align:left"><span class="sg">SIGNATURE OF SUBJECT TEACHER</span></td><td colspan="${N - Math.ceil(N / 2)}" style="text-align:right"><span class="sg">SIGNATURE OF HEAD OF INSTITUTION</span></td></tr>`
    : `<tr class="ft"><td colspan="${N}" style="text-align:right"><span class="sg">Seal and Signature Of Headmaster</span></td></tr>`;

  const SN = SUBJ.map(x => x[0]);
  let h = '';

  if (t.t === 'asp') {
    const N = 10;
    h = hd(N, [`ASPIRATIONAL COMPONENT MARK FOLIO FOR CLASS X STUDENTS - ${esc(c.session)} (TERM ${S.term})`, esc(c.school), codes]) +
      `<tr><th>SL NO</th><th>UIN NUMBER</th><th>STUDENT NAME</th><th>3RD LANG (32)</th>${SN.map(x => `<th>${x} (20)</th>`).join('')}</tr>` +
      S.st.map((x, i) => (i < lo || i >= hi ? '' : `<tr data-u="${x.id}"><td>${i + 1}</td><td>${esc(x.uin)}</td><td class="l">${esc(x.name)}</td><td>${x.tl}</td>` +
        SN.map((_, j) => {
          const v = (AS()[x.id] || [])[j] ?? '';
          return `<td>${plain ? v : `<input class="as" data-r="${i}" data-c="${j}" value="${esc(v)}">`}</td>`;
        }).join('') + '</tr>')).join('') + ftr(N, 0);
  } else if (t.t === 'mst') {
    const N = 19;
    h = hd(N, [
      `MASTER MARK ENTRY - CLASS X - ${esc(c.session)} (TERM ${S.term})`,
      esc(c.school),
      `Type a total out of 80 (or ABS) in any cell: it is split automatically across all PT/MA cells of that subject quarter sheet`
    ]) +
      `<tr><th rowspan="2" class="sk1">SL NO</th><th rowspan="2" class="sk2">UIN NUMBER</th><th rowspan="2" class="sk3">STUDENT NAME</th><th rowspan="2">ATTENDANCE (TERM ${S.term})</th><th rowspan="2">MINIMUM MARKS</th><th rowspan="2">MAXIMUM MARKS</th>${SN.map(x => `<th colspan="2">${x}</th>`).join('')}${plain ? '' : '<th rowspan="2" class="np">ACTIONS</th>'}</tr>` +
      `<tr>${SN.map(() => `<th>Q${tq(1)} (80)</th><th>Q${tq(2)} (80)</th>`).join('')}</tr>` +
      (plain ? '' : adjRow()) +
      S.st.map((x, i) => (i < lo || i >= hi ? '' : `<tr data-u="${x.id}"><td class="sk1">${i + 1}</td><td class="sk2">${esc(x.uin)}</td><td class="l sk3">${esc(x.name)}</td><td>${plain ? ((S.term === 2 ? x.att2 : x.att) ?? '') : `<input class="at" data-att="1" data-r="${i}" data-c="0" value="${esc((S.term === 2 ? x.att2 : x.att) ?? '')}">`}</td><td>${plain ? (x.gmin ?? '') : `<input class="mm${gBad(x) ? ' bad' : ''}" data-mm="min" data-r="${i}" data-c="1" value="${esc(x.gmin ?? '')}">`}</td><td>${plain ? (x.gmax ?? '') : `<input class="mm${gBad(x) ? ' bad' : ''}" data-mm="max" data-r="${i}" data-c="2" value="${esc(x.gmax ?? '')}">`}</td>` +
        SUBJ.map((_, s) => [1, 2].map(q => {
          const v = vals(s, q, x.id).gt;
          return `<td>${plain ? v : `<input class="gt" data-s="${s}" data-q="${q}" data-r="${i}" data-c="${s * 2 + q + 2}" value="${esc(v)}">`}</td>`;
        }).join('')).join('') +
        (plain ? '' : `<td class="np" style="white-space:nowrap"><button class="gb1" onclick="genOne('${x.id}')" title="Generate marks for this student">⚡ Generate</button> <button class="clr" onclick="clrOne('${x.id}')" title="Clear generated marks of this student">✖ CLEAR</button></td>`) + '</tr>')).join('') + ftr(N, 0);
  } else if (t.t === 'ia') {
    const N = 11;
    h = hd(N, [`INTERNAL ASSESSMENT FOLIO FOR CLASS X STUDENTS - ${esc(c.session)} (TERM ${S.term})`, esc(c.school), codes]) +
      `<tr><th>SL NO</th><th>UIN NUMBER</th><th>STUDENT NAME</th><th>THIRD LANGUAGE TAKEN</th><th>${esc(S.term === 2 ? (c.att2 || '') : c.att)}</th>${SN.map(x => `<th>${x}</th>`).join('')}</tr>` +
      `<tr><th colspan="5">TOTAL MARKS</th>${SN.map(() => '<th>20</th>').join('')}</tr>` +
      `<tr>${[1, 2, 3, 32, 4, 5, 6, 7, 8, 9, 10].map(x => `<th>${x}</th>`).join('')}</tr>` +
      S.st.map((x, i) => (i < lo || i >= hi ? '' : `<tr class="sr"><td>${i + 1}</td><td>${esc(x.uin)}</td><td class="l">${esc(x.name)}</td><td>${x.tl}</td><td>${(S.term === 2 ? x.att2 : x.att) ?? ''}</td>` +
        SUBJ.map((_, s) => `<td>${vals(s, 2, x.id).tot}</td>`).join('') + '</tr>')).join('') + ftr(N, 0);
  } else {
    const s = t.s;
    const q = t.q;
    const tl = s === 2;
    const N = (q === 1 ? 16 : 18) + (tl ? 1 : 0);
    const tail = q === 1
      ? ['CONVERTED OUT OF 20 MARKS', 'Marks in IA converted out of 10 marks up to two decimal']
      : ['Marks in IA converted out of 10 marks up to two decimal', 'CONVERTED OUT OF 20 MARKS', `Q${tq(1)} and Q${tq(2)} Out of 20 Marks`, 'RANK'];
    h = hd(N, [
      `MARKS AWARDED IN THE INTERNAL ASSESSMENT OF ${esc(c.school)}`,
      `SUBJECT :- ${SUBJ[s][1]} &nbsp;|&nbsp; QUARTER :- ${['1ST', '2ND', '3RD', '4TH'][tq(q) - 1]} &nbsp;|&nbsp; EDUCATION SESSION - ${esc(c.session)}`
    ]) +
      `<tr><th rowspan="2">SL NO</th><th rowspan="2">UIN NUMBER</th><th rowspan="2">STUDENTS NAME</th>${tl ? '<th rowspan="2">THIRD LANGUAGE TAKEN</th>' : ''}${[1, 2, 3, 4].map(n => `<th colspan="2">CHAPTER :- ${n}</th>`).join('')}<th colspan="2">TOTAL</th><th rowspan="2">Grand Total Mark of PT and MA taken together out of 80 Marks</th>${tail.map(x => `<th rowspan="2">${x}</th>`).join('')}</tr>` +
      `<tr>${[1, 2, 3, 4].map(() => '<th>PT Out of 10 marks</th><th>MA Out of 10 marks</th>').join('')}<th>PT Out of 40 marks</th><th>MA Out of 40 marks</th></tr>` +
      S.st.map((x, i) => {
        if (i < lo || i >= hi) return '';
        const a = g(s, q, x.id);
        const v = vals(s, q, x.id);
        const f = k => `<td data-f="${k}">${v[k]}</td>`;
        return `<tr data-u="${x.id}"><td>${i + 1}</td><td>${esc(x.uin)}</td><td class="l">${esc(x.name)}</td>${tl ? `<td>${x.tl}</td>` : ''}` +
          a.map((m, j) => `<td>${plain ? m : `<input class="mk" data-r="${i}" data-c="${j}" value="${esc(m)}">`}</td>`).join('') +
          f('pt') + f('ma') +
          `<td>${plain ? v.gt : `<input class="gt" data-r="${i}" data-c="8" data-f="gt" value="${esc(v.gt)}">`}</td>` +
          (q === 1 ? f('c20') + f('c10') : f('c10') + f('c20') + f('tot') + f('rk')) + '</tr>';
      }).join('') + ftr(N, 1);
  }

  const cgf = w => `<colgroup>${w.map(x => `<col style="width:${x}%">`).join('')}</colgroup>`;
  const cg = t.t === 'ia'
    ? cgf([5, 14, 24, 8, 15, 5.66, 5.66, 5.66, 5.66, 5.66, 5.66])
    : t.t === 'asp'
      ? cgf([5, 15, 28, 8, 7.33, 7.33, 7.33, 7.33, 7.33, 7.34])
      : '';
  const ix = h.search(/<tr (data-u|class="sr")/);
  const hh = ix < 0 ? h : h.slice(0, ix);
  const bb = ix < 0 ? '' : h.slice(ix);
  return `<table class="${cg ? 'ia' : t.t === 'mst' ? 'mst' : ''}" data-rpp="${t.t === 'mst' ? 0 : getR(t)}">${cg}<thead>${hh}</thead><tbody>${bb}</tbody></table>`;
}

function upd() {
  const t = TABS[cur];
  if (t.t !== 'q') return;
  document.querySelectorAll('#sheet tr[data-u]').forEach(tr => {
    const v = vals(t.s, t.q, tr.dataset.u);
    tr.querySelectorAll('[data-f]').forEach(el => {
      const x = v[el.dataset.f];
      if (el.tagName === 'INPUT') {
        if (document.activeElement !== el) el.value = x;
      } else {
        el.textContent = x;
      }
    });
  });
}

function tools0(t) {
  let b = '';
  if (t.t === 'mst') {
    b = '<button onclick="mstFill()">Fill blank cells (random 55–78 of 80)</button> <span class="tool-hint">Arrow keys / Enter move between cells.</span>' + genPanel() + adjPanel();
  }
  if (t.t === 'asp') {
    b = '<button onclick="quickFill()">Quick Fill (19/20)</button>';
  }
  if (t.t === 'q') {
    b = `<button onclick="autoFill()">Auto-Fill empty rows (random 55–78 of 80)</button>`;
    if (t.q === 2) {
      b += ` <button onclick="genQ2()">Generate Q${tq(2)} from Q${tq(1)} (+1/+2)</button>`;
    }
    b += ` <span class="tool-hint">Type ABS or any total 0–80 in the blue Grand Total cell to auto-split it across the 8 marks.</span>`;
  }
  return b;
}

function tools(t) {
  let b = tools0(t);
  if (t.t !== 'mst') {
    b += ` <button onclick="prev=!prev;render()">${prev ? '◼ Exit page preview' : '👁 Page preview (' + getR(t) + ' rows/page)'}</button> <button onclick="openPS()">⚙ Rows per page…</button>`;
  }
  return b;
}

function render() {
  const t = TABS[cur];
  $('#sheet').innerHTML = prev && t.t !== 'mst' ? paged(t) : tbl(t, false);
  $('#sheet').classList.toggle('prevm', prev && t.t !== 'mst');
  if (prev && t.t !== 'mst') {
    fitPages(orient(t) === 'land', [...document.querySelectorAll('#sheet table')]);
  }
  $('#tools').innerHTML = tools(t);
  gStat();
  setPage();
  const c = $('#sheet').classList;
  c.toggle('internal-assessment-print', t.t === 'ia');
  c.toggle('aspirational-components-print', t.t === 'asp');
  c.toggle('subject-landscape-print', t.t === 'q' || t.t === 'mst');
  document.querySelectorAll('#tabs button').forEach((b, i) => b.classList.toggle('on', i === cur));
  $('#sheet').classList.toggle('pt', t.t === 'asp' || t.t === 'ia');
  document.title = tname(t) + ' - ' + S.cfg.session;
}

function setTerm(n) {
  S.term = n;
  save();
  buildTabs();
  render();
}

function buildTabs() {
  $('#terms').innerHTML = [1, 2].map(n => `<button class="${S.term === n ? 'on' : ''}" onclick="setTerm(${n})">TERM ${n} (Q${2 * n - 1} &amp; Q${2 * n})</button>`).join('');
  $('#tabs').innerHTML = ['SUMMARY FOLIOS', 'SUBJECT QUARTER SHEETS'].map((l, gi) =>
    `<div class="grp"><i>${l}</i><div class="grp-btns">${TABS.map((t, i) => (t.gr === gi ? `<button onclick="cur=${i};render()">${tname(t)}</button>` : '')).join('')}</div></div>`
  ).join('');
}

function quickFill() {
  if (!confirm('Fill ALL aspirational marks with random 19 or 20?')) return;
  S.st.forEach(x => (AS()[x.id] = SUBJ.map(() => (Math.random() < 0.5 ? '19' : '20'))));
  save();
  render();
}

function autoFill() {
  const t = TABS[cur];
  S.st.forEach(x => {
    if (g(t.s, t.q, x.id).every(v => v === '')) setm(t.s, t.q, x.id, dist(55 + ((Math.random() * 24) | 0)));
  });
  save();
  render();
}

function mstFill() {
  S.st.forEach(x => SUBJ.forEach((_, s) => [1, 2].forEach(q => {
    if (g(s, q, x.id).every(v => v === '')) setm(s, q, x.id, dist(55 + ((Math.random() * 24) | 0)));
  })));
  save();
  render();
}

function genQ2() {
  const t = TABS[cur];
  if (!confirm('Overwrite Q2 marks of this subject using Q1 +1/+2 per cell?')) return;
  S.st.forEach(x => {
    const a = g(t.s, 1, x.id);
    if (a.every(v => v === '')) return;
    setm(t.s, 2, x.id, a.map(v => (v === 'ABS' ? 'ABS' : String(Math.min(10, +v + 1 + (Math.random() < 0.5 ? 1 : 0))))));
  });
  save();
  render();
}

$('#sheet').addEventListener('change', e => {
  const el = e.target;
  const tr = el.closest('tr');
  const t = TABS[cur];

  if (el.classList && el.classList.contains('adj')) {
    const k = el.dataset.k;
    let n = el.value.trim() === '' ? 0 : +el.value;
    let msg = '';
    if (isNaN(n)) n = 0;
    if (!Number.isInteger(n)) {
      n = Math.round(n);
      msg = 'Whole numbers only — rounded.';
    }
    n = Math.max(-80, Math.min(80, n));
    S.adjIn = S.adjIn || {};
    if (n) S.adjIn[k] = n;
    else delete S.adjIn[k];
    el.value = n;
    el.classList.toggle('pend', n !== ((S.adjA || {})[k] || 0));
    save();
    if (msg) aMsg(msg);
    return;
  }

  if (!tr || !tr.dataset.u || el.tagName !== 'INPUT') return;
  const u = tr.dataset.u;

  if (t.t === 'mst' && el.dataset.mm) {
    const x = S.st.find(z => z.id === u);
    const n = el.value.trim() === '' || isNaN(+el.value) ? '' : Math.round(+el.value);
    x[el.dataset.mm === 'min' ? 'gmin' : 'gmax'] = n;
    el.value = n;
    tr.querySelectorAll('.mm').forEach(i => i.classList.toggle('bad', !!gBad(x)));
    gStat();
  } else if (t.t === 'mst' && el.dataset.att) {
    const x = S.st.find(z => z.id === u);
    x[S.term === 2 ? 'att2' : 'att'] = el.value.trim();
  } else if (t.t === 'mst') {
    const s = +el.dataset.s;
    const q = +el.dataset.q;
    const v = el.value.trim().toUpperCase();
    const a = (v === 'ABS' || v === 'A')
      ? Array(8).fill('ABS')
      : (v === '' || isNaN(v)) ? Array(8).fill('') : dist(Math.max(0, Math.min(80, Math.round(+v))));
    setm(s, q, u, a);
    markEdit(s, q, u);
    el.value = vals(s, q, u).gt;
  } else if (t.t === 'asp') {
    const v = nv(el.value, 20);
    el.value = v;
    (AS()[u] = AS()[u] || Array(6).fill(''))[el.dataset.c] = v;
  } else if (el.classList.contains('gt')) {
    const v = el.value.trim().toUpperCase();
    const a = (v === 'ABS' || v === 'A')
      ? Array(8).fill('ABS')
      : (v === '' || isNaN(v)) ? Array(8).fill('') : dist(Math.max(0, Math.min(80, Math.round(+v))));
    setm(t.s, t.q, u, a);
    markEdit(t.s, t.q, u);
    tr.querySelectorAll('.mk').forEach((x, j) => (x.value = a[j]));
  } else {
    const a = g(t.s, t.q, u).slice();
    const v = nv(el.value, 10);
    el.value = v;
    a[el.dataset.c] = v;
    setm(t.s, t.q, u, a);
    markEdit(t.s, t.q, u);
  }
  save();
  upd();
});

$('#sheet').addEventListener('keydown', e => {
  const el = e.target;
  if (el.tagName !== 'INPUT') return;
  const k = e.key;
  const d = k === 'Enter' || k === 'ArrowDown'
    ? [1, 0]
    : k === 'ArrowUp'
      ? [-1, 0]
      : k === 'ArrowRight'
        ? [0, 1]
        : k === 'ArrowLeft'
          ? [0, -1]
          : null;
  if (!d) return;
  const n = $(`#sheet [data-r="${+el.dataset.r + d[0]}"][data-c="${+el.dataset.c + d[1]}"]`);
  if (n) {
    e.preventDefault();
    n.focus();
    n.select();
  }
});

buildTabs();
render();
