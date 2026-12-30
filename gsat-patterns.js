/* 學測英文作文句型總整理 — 199 patterns in 24 batches.
   Data: window.GSAT_PATTERNS = { batches: [{ id, title, patterns: [{ no, pattern, zh, ex, exZh,
         tr: [[type, zh, hint, answer] x3], kwt: [[original, KEY, before, after, answer] x3] }] }] } */
(function () {
  const DATA = window.GSAT_PATTERNS || { batches: [] };
  const STORE = 'gsat-patterns-progress';
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const bold = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b class="p4-hl">$1</b>');
  const norm = s => String(s || '').toLowerCase().replace(/[’‘]/g, "'").replace(/[.,!?;:"]/g, ' ')
    .replace(/\bdon't\b/g, 'do not').replace(/\bdoesn't\b/g, 'does not').replace(/\bdidn't\b/g, 'did not')
    .replace(/\bisn't\b/g, 'is not').replace(/\baren't\b/g, 'are not').replace(/\bwasn't\b/g, 'was not').replace(/\bweren't\b/g, 'were not')
    .replace(/\bhaven't\b/g, 'have not').replace(/\bhasn't\b/g, 'has not').replace(/\bhadn't\b/g, 'had not')
    .replace(/\bcan't\b/g, 'cannot').replace(/\bcouldn't\b/g, 'could not').replace(/\bwouldn't\b/g, 'would not')
    .replace(/\bshouldn't\b/g, 'should not').replace(/\bwon't\b/g, 'will not').replace(/\bmustn't\b/g, 'must not')
    .replace(/\bi'm\b/g, 'i am').replace(/\bit's\b/g, 'it is').replace(/\bthey're\b/g, 'they are').replace(/\bwe're\b/g, 'we are')
    .replace(/\byou're\b/g, 'you are').replace(/\bhe's\b/g, 'he is').replace(/\bshe's\b/g, 'she is').replace(/\bi've\b/g, 'i have')
    .replace(/\bi'd\b/g, 'i would').replace(/\s+/g, ' ').trim();
  // expand "a (b) c / d" into every accepted string
  function variants(ans) {
    const out = new Set();
    String(ans || '').split(/\s+\/\s+|\s*;\s*/).forEach(alt => {
      let list = [''];
      alt.split(/(\([^)]*\))/).forEach(part => {
        if (/^\(.*\)$/.test(part)) { const o = part.slice(1, -1); list = list.flatMap(x => [x, /\S$/.test(x) ? x + o : x + ' ' + o + ' ']); }
        else list = list.map(x => x + part);
      });
      list.forEach(x => out.add(norm(x)));
    });
    return [...out].filter(Boolean);
  }


  const TYPE = { complex: '複雜句 Complex', compound: '合句 Compound', relative: '關係子句 Relative' };
  const cats = DATA.batches.flatMap(b => b.patterns.map(p => ({ ...p, id: String(p.no), group: b.id + ' ' + b.title })));
  let progress = {};
  try { progress = JSON.parse(localStorage.getItem(STORE) || '{}'); } catch { progress = {}; }
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify(progress)); } catch {} };
  let cur = Math.max(0, cats.findIndex(c => c.id === new URLSearchParams(location.search).get('p')));
  const total = c => c.tr.length + c.kwt.length;
  const doneN = c => c.tr.filter((_, k) => progress['t' + c.no + '-' + k]).length + c.kwt.filter((_, k) => progress['k' + c.no + '-' + k]).length;

  const openGroups = new Set();
  function sidebar() {
    const term = $('#searchInput').value.trim().toLowerCase();
    const host = $('#catList');
    host.innerHTML = '';
    const curG = cats[cur] && cats[cur].group;
    const groups = [];
    cats.forEach((c, i) => {
      const text = (c.group + ' ' + c.pattern + ' ' + c.zh + ' ' + c.ex).toLowerCase();
      if (term && !text.includes(term)) return;
      let g = groups[groups.length - 1];
      if (!g || g.name !== c.group) groups.push(g = { name: c.group, items: [] });
      g.items.push([c, i]);
    });
    let activeBtn = null;
    groups.forEach(g => {
      const open = term || g.name === curG || openGroups.has(g.name);
      const done = g.items.filter(([c]) => doneN(c) === total(c)).length;
      const h = document.createElement('button');
      h.type = 'button';
      h.className = 'p4-group' + (open ? ' open' : '');
      h.setAttribute('aria-expanded', open ? 'true' : 'false');
      h.innerHTML = `<span>${esc(g.name)}</span><span class="gc">${done}/${g.items.length}</span>`;
      h.addEventListener('click', () => {
        if (term) return;
        if (open) { openGroups.delete(g.name); if (g.name === curG) openGroups.add('!' + g.name); }
        else { openGroups.add(g.name); openGroups.delete('!' + g.name); }
        sidebar();
      });
      if (!term && g.name === curG && openGroups.has('!' + g.name)) { h.classList.remove('open'); h.setAttribute('aria-expanded', 'false'); host.appendChild(h); return; }
      host.appendChild(h);
      if (!open) return;
      g.items.forEach(([c, i]) => {
        const d = doneN(c);
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'p4-cat' + (i === cur ? ' active' : '');
        b.innerHTML = `<span><b>${c.no}.</b> ${esc(c.pattern)}<em>${esc(c.zh)}</em></span><small class="${d === total(c) ? 'done' : ''}">${d}/${total(c)}</small>`;
        b.addEventListener('click', () => { cur = i; openGroups.delete('!' + c.group); render(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
        if (i === cur) activeBtn = b;
        host.appendChild(b);
      });
    });
    $('#countPill').textContent = cats.length;
    return activeBtn;
  }

  // English phrases under the Chinese sentence (verbs in base form; students add the pattern)
  function phrases(no, k) {
    const rows = ((window.GSAT_PHRASES || {})[no] || [])[k];
    if (!rows) return '';
    return `<div class="tr-ph" lang="en"><span class="tr-ph-h">Phrases 英文提示</span>${rows.map(r => `<div class="tr-ph-row">${r.map(x => /^\(.*\)$/.test(x) ? `<i>${esc(x)}</i>` : `<span>${esc(x)}</span>`).join('')}</div>`).join('')}</div>`;
  }

  function render() {
    const c = cats[cur];
    const act = sidebar();
    if (act) { const list = $('#catList'); const top = act.offsetTop - list.offsetTop; if (top < list.scrollTop || top + act.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = Math.max(0, top - 60); }
    if (!c) return;
    $('#catMeta').textContent = `學測作文句型 · ${c.group}`;
    $('#catTitle').textContent = `句型 ${c.no}`;
    $('#catZh').textContent = c.zh;
    $('#patCard').innerHTML = `<div class="pt">${esc(c.pattern)}</div><div class="ex">${esc(c.ex)}</div><div class="exzh">${esc(c.exZh)}</div>`;
    $('#trCount').textContent = `中翻英 Translation (${c.tr.length})`;
    $('#translate').innerHTML = c.tr.map((t, k) => `<div class="tr-q"><div class="tr-zh"><b>${k + 1}</b><span class="tr-type">${esc(TYPE[t[0]] || t[0])}</span>${esc(t[1])}</div>
        ${phrases(c.no, k)}
        <div class="tr-hint" id="th-${k}" hidden>💡 ${esc(t[2])}</div>
        <textarea class="tr-input" id="ti-${k}" rows="2" autocomplete="off" spellcheck="false" aria-label="Translation ${k + 1}"></textarea>
        <div class="p4-actions"><button class="small-button" type="button" data-hint="${k}">Hint 提示</button>
        <button class="small-button" type="button" data-model="${k}">Model 看範例</button></div>
        <div class="p4-result" id="tr-${k}" hidden></div></div>`).join('');
    document.querySelectorAll('[data-hint]').forEach(b => b.addEventListener('click', () => { const h = document.getElementById('th-' + b.dataset.hint); h.hidden = !h.hidden; }));
    document.querySelectorAll('[data-model]').forEach(b => b.addEventListener('click', () => showModel(c, +b.dataset.model)));
    $('#qCount').textContent = `Key Word Transformation 關鍵字改寫 (${c.kwt.length})`;
    $('#questions').innerHTML = c.kwt.map((q, k) => {
      const input = `<input class="p4-input" id="in-${k}" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Answer ${k + 1}">`;
      return `<div class="p4-q"><div class="p4-first"><b>${k + 1}</b> ${esc(q[0])}</div>
        <div class="p4-key">${esc(q[1])}</div>
        <div class="p4-second">${esc(q[2])} ${input} ${esc(q[3])}</div>
        <div class="p4-actions"><button class="small-button" type="button" data-check="${k}">Check 對答案</button>
        <button class="small-button" type="button" data-show="${k}">Answer 看解答</button><span class="p4-count" id="wc-${k}"></span></div>
        <div class="p4-result" id="res-${k}" hidden></div></div>`;
    }).join('');
    c.kwt.forEach((q, k) => {
      const el = document.getElementById('in-' + k);
      el.addEventListener('input', () => { const n = el.value.trim() ? el.value.trim().split(/\s+/).length : 0; document.getElementById('wc-' + k).textContent = n ? `${n} word${n > 1 ? 's' : ''}` : ''; });
      el.addEventListener('keydown', e => { if (e.key === 'Enter') check(c, k, false); });
    });
    document.querySelectorAll('[data-check]').forEach(b => b.addEventListener('click', () => check(c, +b.dataset.check, false)));
    document.querySelectorAll('[data-show]').forEach(b => b.addEventListener('click', () => check(c, +b.dataset.show, true)));
    $('#prevButton').disabled = cur === 0;
    $('#nextButton').disabled = cur === cats.length - 1;
    const url = new URL(location.href); url.searchParams.set('p', c.id); history.replaceState(null, '', url);
  }

  function showModel(c, k) {
    const t = c.tr[k];
    const mine = norm(document.getElementById('ti-' + k).value).split(' ').filter(Boolean);
    const model = norm(t[3]).split(' ').filter(Boolean);
    const res = document.getElementById('tr-' + k);
    let pct = '';
    if (mine.length) {
      const pool = [...mine]; let hit = 0;
      model.forEach(w => { const i = pool.indexOf(w); if (i >= 0) { hit++; pool.splice(i, 1); } });
      const p = Math.round(100 * hit / model.length);
      pct = `<b class="v">${p >= 90 ? '✓' : ''} ${p}%</b> 與範例相同的字 words in common<br>`;
      res.className = 'p4-result ' + (p >= 90 ? 'ok' : 'shown');
    } else res.className = 'p4-result shown';
    res.hidden = false;
    res.innerHTML = `${pct}<span class="tr-model">Model: <b>${esc(t[3])}</b></span><br><small>💡 ${esc(t[2])}</small>`;
    if (mine.length) { progress['t' + c.no + '-' + k] = 1; save(); sidebar(); }
  }

  function check(c, k, reveal) {
    const q = c.kwt[k];
    const el = document.getElementById('in-' + k);
    const res = document.getElementById('res-' + k);
    const v = norm(el.value);
    const ok = !!v && variants(q[4]).includes(v);
    const words = el.value.trim() ? el.value.trim().split(/\s+/).length : 0;
    const keyUsed = v.split(' ').includes(norm(q[1]));
    let tip = '';
    if (!reveal && !ok && v) {
      if (!keyUsed) tip = `Use the key word <b>${esc(q[1])}</b> without changing it. 必須使用關鍵字且不可變形。`;
      else if (words < 2 || words > 5) tip = 'Use 2–5 words, including the key word. 須填 2–5 個字（含關鍵字）。';
      else tip = 'Not quite — compare with the model answer. 再比較一下參考答案。';
    }
    el.classList.toggle('ok', ok); el.classList.toggle('bad', !ok && !reveal && !!v);
    res.hidden = false;
    res.className = 'p4-result ' + (ok ? 'ok' : reveal ? 'shown' : 'bad');
    res.innerHTML = `${ok ? '<b class="v">✓ Correct!</b> ' : reveal ? '' : '<b class="v">✗</b> '}${tip ? tip + '<br>' : ''}<span>Answer: <b>${esc(q[4])}</b></span>`;
    if (ok) { progress['k' + c.no + '-' + k] = 1; save(); sidebar(); }
  }

  $('#searchInput').addEventListener('input', sidebar);
  $('#prevButton').addEventListener('click', () => { if (cur > 0) { cur--; render(); window.scrollTo({ top: 0 }); } });
  $('#nextButton').addEventListener('click', () => { if (cur < cats.length - 1) { cur++; render(); window.scrollTo({ top: 0 }); } });
  render();
})();
