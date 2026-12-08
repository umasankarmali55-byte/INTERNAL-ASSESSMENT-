'use strict';

function needX(cb) {
  if (window.XLSX) return cb();
  const s = document.createElement('script');
  s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
  s.onload = cb;
  s.onerror = () => alert('SheetJS could not load. Connect to the internet once for import/export.');
  document.head.appendChild(s);
}

const dl = (n, b) => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(b);
  a.download = n;
  a.click();
};

function openSet() {
  const c = S.cfg;
  const f = [
    ['school', 'School Name'],
    ['udise', 'UDISE Code'],
    ['code', 'School Code'],
    ['mentor', 'Mentor School Code'],
    ['session', 'Academic Session'],
    ['att', 'Term 1 Attendance Period & Working Days Label'],
    ['att2', 'Term 2 Attendance Period & Working Days Label']
  ];
  $('#dlg').innerHTML = `<h3>School &amp; Session Settings</h3>` +
    f.map(([k, l]) => `<label>${l}<input data-cfg="${k}" value="${esc(c[k])}"></label>`).join('') +
    `<p><button onclick="addSt()">+ Add student</button> <label style="display:inline">Import .xlsx/.csv <input type="file" accept=".xlsx,.xls,.csv" onchange="imp(this.files[0])" style="width:auto"></label> <button onclick="resetSt()">Reset to Default 47 Students</button></p>` +
    `<p><button onclick="newSess(1)">Start New Session (keep roster, clear marks)</button> <button onclick="newSess(0)">Start New Session (clear everything)</button></p>` +
    `<p><button onclick="dl('IA_backup_'+S.cfg.session+'.json',new Blob([JSON.stringify(S)]))">Backup JSON</button> <label style="display:inline">Restore JSON <input type="file" accept=".json" onchange="rest(this.files[0])" style="width:auto"></label> <button onclick="expX()">Export 14-sheet .xlsx</button></p>` +
    `<h4>Students (<span id="cnt"></span>) — roster edits update all 14 sheets</h4><div class="sc" id="stl"></div><p><button class="pri" onclick="$('#dlg').close()">Done</button></p>`;
  stl();
  $('#dlg').showModal();
}

function stl() {
  $('#cnt').textContent = S.st.length;
  $('#stl').innerHTML = S.st.map((x, i) => `<div>${i + 1}. <input data-si="${i}" data-k="uin" value="${esc(x.uin)}" size="12"><input data-si="${i}" data-k="name" value="${esc(x.name)}" size="24"><select data-si="${i}" data-k="tl"><option${x.tl === 'TLH' ? ' selected' : ''}>TLH</option><option${x.tl === 'TLS' ? ' selected' : ''}>TLS</option></select><input data-si="${i}" data-k="att" value="${esc(x.att)}" size="4" placeholder="T1 att"><input data-si="${i}" data-k="att2" value="${esc(x.att2)}" size="4" placeholder="T2 att"><button onclick="delSt(${i})">✕</button></div>`).join('');
}

$('#dlg').addEventListener('input', e => {
  const d = e.target.dataset;
  if (d.cfg) {
    S.cfg[d.cfg] = e.target.value;
  } else if (d.si !== undefined) {
    const x = S.st[d.si];
    x[d.k] = d.k === 'att' ? e.target.value : d.k === 'name' ? e.target.value.toUpperCase() : e.target.value;
  }
  save();
});

$('#dlg').addEventListener('close', () => {
  buildTabs();
  render();
});

function nextUin() {
  const l = (S.st[S.st.length - 1] || {}).uin || '';
  const m = String(l).match(/^(.*?)(\d+)$/);
  return m ? m[1] + String(+m[2] + 1).padStart(m[2].length, '0') : '';
}

function openAdd() {
  $('#sdlg').innerHTML = `<h3>➕ Add Student</h3><form onsubmit="return false" onkeydown="if(event.key=='Enter'&&event.target.tagName=='INPUT'){event.preventDefault();saveSt(1)}"><div class="fg"><label>Student Name<input id="f_n" placeholder="FULL NAME"></label><label>UIN Number<input id="f_u" value="${esc(nextUin())}"></label><label>Third Language Taken<select id="f_t"><option>TLH</option><option>TLS</option></select></label><label>Term 1 Attendance (days)<input id="f_a" type="number" min="0"></label><label>Term 2 Attendance (days)<input id="f_b" type="number" min="0"></label></div><p class="cnt">Will be added as SL NO ${S.st.length + 1}</p><button type="button" class="pri" onclick="saveSt(1)">Save &amp; add another</button> <button type="button" class="pri" onclick="saveSt(0)">Save &amp; close</button> <button type="button" onclick="$('#sdlg').close()">Cancel</button></form>`;
  if (!$('#sdlg').open) $('#sdlg').showModal();
  $('#f_n').focus();
}

function saveSt(more) {
  const n = $('#f_n').value.trim().toUpperCase();
  if (!n) {
    $('#f_n').focus();
    return;
  }
  S.st.push({
    id: 's' + Date.now(),
    uin: $('#f_u').value.trim(),
    name: n,
    tl: $('#f_t').value,
    att: $('#f_a').value,
    att2: $('#f_b').value
  });
  save();
  render();
  if (more) openAdd();
  else $('#sdlg').close();
}

function addSt() {
  S.st.push({ id: 's' + Date.now(), uin: '', name: '', tl: 'TLH', att: '' });
  save();
  stl();
}

function delSt(i) {
  if (!confirm('Delete this student and their marks?')) return;
  const id = S.st[i].id;
  S.st.splice(i, 1);
  delete S.a[id];
  if (S.a2) delete S.a2[id];
  Object.values(S.m).forEach(o => delete o[id]);
  save();
  stl();
}

function resetSt() {
  if (!confirm('Replace the roster with the default 47 students? Marks are cleared.')) return;
  S.st = defSt();
  S.m = {};
  S.a = {};
  S.a2 = {};
  S.gen = {};
  S.ad = {};
  S.adjA = {};
  S.adjIn = {};
  save();
  stl();
}

function newSess(keep) {
  if (!confirm(keep ? 'Clear ALL marks and keep the roster?' : 'Clear ALL marks AND the roster?')) return;
  const p = prompt('New academic session label (e.g. 2027-28)', S.cfg.session);
  if (!p) return;
  S.cfg.session = p;
  S.term = 1;
  S.m = {};
  S.a = {};
  S.a2 = {};
  S.gen = {};
  S.ad = {};
  S.adjA = {};
  S.adjIn = {};
  if (!keep) S.st = [];
  save();
  openSet();
}

function rest(f) {
  if (!f) return;
  const r = new FileReader();
  r.onload = e => {
    try {
      const j = JSON.parse(e.target.result);
      if (!j.st || !j.cfg) throw 0;
      S = j;
      save();
      openSet();
    } catch (x) {
      alert('Not a valid backup file');
    }
  };
  r.readAsText(f);
}

function imp(f) {
  if (!f) return;
  needX(() => {
    const r = new FileReader();
    r.onload = e => {
      const wb = XLSX.read(e.target.result, { type: 'array' });
      const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: '' });
      const hi = rows.findIndex(r => r.some(c => /NAME/i.test(c)));
      if (hi < 0) return alert('No column containing NAME found in the first sheet.');
      const h = rows[hi].map(x => String(x).toUpperCase());
      const ix = re => h.findIndex(x => re.test(x));
      const iu = ix(/UIN/);
      const inm = ix(/NAME/);
      const it = ix(/THIRD|TLS|TLH|3RD/);
      const ia = ix(/ATT/);
      const list = rows.slice(hi + 1).filter(r => String(r[inm]).trim()).map((r, i) => ({
        id: 's' + Date.now() + i,
        uin: iu >= 0 ? String(r[iu]).trim() : '',
        name: String(r[inm]).trim().toUpperCase(),
        tl: /S/i.test(String(r[it])) ? 'TLS' : 'TLH',
        att: ia >= 0 ? r[ia] : ''
      }));
      if (confirm(`Import ${list.length} students and replace the current roster (marks will be cleared)?`)) {
        S.st = list;
        S.m = {};
        S.a = {};
        S.a2 = {};
        S.gen = {};
        S.ad = {};
        S.adjA = {};
        S.adjIn = {};
        save();
        stl();
      }
    };
    r.readAsArrayBuffer(f);
  });
}

function expX() {
  needX(() => {
    const wb = XLSX.utils.book_new();
    TABS.filter(t => t.t !== 'mst').forEach(t => {
      const d = document.createElement('div');
      d.innerHTML = tbl(t, true);
      XLSX.utils.book_append_sheet(wb, XLSX.utils.table_to_sheet(d.firstChild), tname(t).replace('/', '-'));
    });
    XLSX.writeFile(wb, `Class_X_Internal_Assessment_${S.cfg.session}_Term${S.term}.xlsx`);
  });
}
