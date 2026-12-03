/* social-studies.js — sentence-by-sentence dictation of model essays (Ch 19–20 incidents + propaganda posters).
   Every word is a blank; names of people and places are given. Check Answer opens only when every blank
   is filled and at least 80% of the typed words are correct. Progress is saved in localStorage. */
(() => {
  'use strict';
  const D = window.SS_DATA;
  const PASS = 0.8;
  const KEY = 'ss-dictation-v1';
  const NAMES = new Set(D.names);
  const $ = (s, r = document) => r.querySelector(s);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const bold = s => esc(s).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
  let store = {};
  try { store = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { store = {}; }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch {} };

  // ---------- tokenising ----------
  const TOK = /([Ѐ-ӿ]+(?:\s[Ѐ-ӿ]+)*)|([A-Za-zÀ-ÿ0-9]+(?:,\d{3})*(?:['’.\-][A-Za-zÀ-ÿ0-9]+)*)/g;
  function tokens(sentence) {
    const text = sentence.replace(/\*\*/g, '');
    const out = []; let last = 0, m;
    TOK.lastIndex = 0;
    while ((m = TOK.exec(text))) {
      if (m.index > last) out.push({ fixed: text.slice(last, m.index) });
      const w = m[0];
      const base = w.replace(/['’]s$/, '');
      const given = !!m[1] || NAMES.has(w) || NAMES.has(base) || /^[^A-Za-z0-9]*$/.test(w) || /[À-ÿ]/.test(w) && NAMES.has(w);
      out.push(given ? { given: w } : { word: w });
      last = m.index + w.length;
    }
    if (last < text.length) out.push({ fixed: text.slice(last) });
    return out;
  }
  const norm = s => s.trim().toLowerCase().replace(/[’‘`]/g, "'").replace(/[.\-–]/g, '');

  // ---------- speech ----------
  let voice = null;
  function pickVoice() {
    const vs = speechSynthesis.getVoices().filter(v => /^en[-_]US/i.test(v.lang));
    voice = vs.find(v => /Google US English/i.test(v.name)) || vs.find(v => /Samantha|Aria|Jenny|Guy|Natural/i.test(v.name)) || vs[0] || null;
  }
  if ('speechSynthesis' in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
  function speak(sentence, factor = 1, queue = false) {
    if (!('speechSynthesis' in window)) { alert('This browser cannot play audio. 請改用 Chrome 或 Safari。'); return; }
    if (!queue) speechSynthesis.cancel();
    const t = sentence.replace(/\*\*/g, '').replace(/[Ѐ-ӿ]+(\s[Ѐ-ӿ]+)*/g, '').replace(/\(\s*\)/g, '').replace(/(\d)–(\d)/g, '$1 to $2').replace(/ – /g, ', ');
    const u = new SpeechSynthesisUtterance(t);
    u.lang = 'en-US'; if (voice) u.voice = voice;
    u.rate = parseFloat($('#rate').value) * factor;
    speechSynthesis.speak(u);
  }
  try { const r = localStorage.getItem('ss-rate'); if (r) $('#rate').value = r; } catch {}
  $('#rate').addEventListener('change', () => { try { localStorage.setItem('ss-rate', $('#rate').value); } catch {} });

  // ---------- sidebar ----------
  let unit = D.units[0], topic = null;
  const params = new URLSearchParams(location.search);
  if (params.get('unit')) unit = D.units.find(u => u.id === params.get('unit')) || unit;

  const sentKeys = t => t.rows.flatMap((r, ri) => r.sentences.map((_, si) => `${t.id}-${ri}-${si}`));
  function topicPct(t) { const k = sentKeys(t); const d = k.filter(x => store[x] && store[x].done).length; return [d, k.length]; }

  function renderUnits() {
    $('#units').innerHTML = D.units.map(u => `<button role="tab" data-u="${u.id}" aria-selected="${u === unit}">${esc(u.title)}</button>`).join('');
    $('#units').querySelectorAll('button').forEach(b => b.onclick = () => { unit = D.units.find(u => u.id === b.dataset.u); topic = null; renderUnits(); renderList(); showHelp(); setURL(); });
  }
  function renderList() {
    let html = '', g = '';
    unit.topics.forEach(t => {
      if (t.group !== g) { g = t.group; html += `<div class="ss-group">${esc(g)}</div>`; }
      const [d, n] = topicPct(t);
      html += `<button class="ss-topic" data-t="${t.id}" aria-current="${topic === t}">${esc(t.title.replace(/^Poster \d+: /, m => m))}<span class="pct ${d === n ? 'full' : ''}">${d}/${n}</span></button>`;
    });
    $('#topicList').innerHTML = html;
    $('#topicList').querySelectorAll('.ss-topic').forEach(b => b.onclick = () => openTopic(unit.topics.find(t => t.id === b.dataset.t)));
  }
  function setURL() {
    const p = new URLSearchParams({ unit: unit.id }); if (topic) p.set('topic', topic.id);
    history.replaceState(null, '', '?' + p.toString());
  }
  const helpHTML = $('#main').innerHTML;
  function showHelp() { $('#main').innerHTML = helpHTML; }

  // ---------- topic page ----------
  function openTopic(t) {
    topic = t; renderList(); setURL();
    speechSynthesis && speechSynthesis.cancel();
    const isPoster = !!t.img;
    let html = `<div class="ss-title"><div><h1>${esc(t.title)}</h1><div class="sub">${esc(t.group)}${t.date ? ` · <span class="date">${esc(t.date)}</span>` : ''}${t.groupSub ? `<br>${esc(t.groupSub)}` : ''}</div></div>
      <div class="ss-prog"><div id="prog"></div><button class="ss-reset" id="reset">Clear this topic 重新開始</button></div></div>`;
    if (isPoster) {
      html += `<div class="ss-poster"><div><img src="${t.img}" alt="${esc(t.title)}" id="pimg">${t.caption.map(c => `<p class="cap">${esc(c)}</p>`).join('')}</div>
        <div><b>Step 1 — Look closely</b><table class="ss-look">${t.look.map(r => `<tr><td>${esc(r[0])}</td><td>${bold(r[1])}</td></tr>`).join('')}</table></div></div>`;
    }
    html += `<table class="ss-grid"><colgroup>${isPoster ? '<col style="width:30%"><col>' : '<col style="width:150px"><col>'}</colgroup>
      <thead><tr><th>${isPoster ? 'Mind map: evidence + textbook link' : 'Part'}</th><th>Listen and type each sentence 逐句聽打</th></tr></thead><tbody>`;
    t.rows.forEach((r, ri) => {
      if (isPoster) html += `<tr class="rowhead ${/Intro|Concl/.test(r.label) ? 'g' : ''}"><td colspan="2">${esc(r.label)}: ${esc(r.theme)}</td></tr>`;
      const left = isPoster
        ? `<td class="mind"><h4>Visual + caption evidence</h4><ul>${r.evidence.map(e => `<li>${bold(e)}</li>`).join('')}</ul>${r.link.length ? `<h4 class="l">Textbook link (cause → process → result → effect)</h4><ul>${r.link.map(e => `<li>${bold(e)}</li>`).join('')}</ul>` : ''}</td>`
        : `<td class="lab">${esc(r.label)}</td>`;
      html += `<tr>${left}<td>${r.sentences.map((s, si) => `<div class="sent" data-k="${t.id}-${ri}-${si}" data-ri="${ri}" data-si="${si}"></div>`).join('')}</td></tr>`;
    });
    html += '</tbody></table>';
    $('#main').innerHTML = html;
    window.scrollTo(0, 0);
    $('#main').querySelectorAll('.sent').forEach(el => buildSentence(el, t.rows[+el.dataset.ri].sentences[+el.dataset.si], +el.dataset.si + 1));
    $('#reset').onclick = () => { if (!confirm('Clear all your typing for this topic? 確定清除這個主題的進度？')) return; sentKeys(t).forEach(k => delete store[k]); save(); openTopic(t); };
    const img = $('#pimg'); if (img) img.onclick = () => { const z = document.createElement('div'); z.className = 'zoom'; z.innerHTML = `<img src="${img.src}" alt="">`; z.onclick = () => z.remove(); document.body.appendChild(z); };
    updateProg();
  }
  function updateProg() { if (!topic) return; const [d, n] = topicPct(topic); const p = $('#prog'); if (p) p.innerHTML = `Sentences done 完成: <b>${d}</b> / ${n}`; renderListCounts(); }
  function renderListCounts() { $('#topicList').querySelectorAll('.ss-topic').forEach(b => { const t = unit.topics.find(x => x.id === b.dataset.t); const [d, n] = topicPct(t); const s = b.querySelector('.pct'); s.textContent = `${d}/${n}`; s.classList.toggle('full', d === n); }); }

  function buildSentence(el, sentence, no) {
    const key = el.dataset.k;
    const st = store[key] || { vals: [], done: false };
    const toks = tokens(sentence);
    const copy = unit.mode === 'copy';
    let html = `<div class="sent-top"><span class="sent-no">${no}.</span><button class="play" type="button">▶ Play</button><button class="play slow" type="button">🐢 Slow</button><span class="stat"></span></div>${copy ? `<div class="model" aria-label="sentence to type">${bold(sentence)}</div>` : ''}<div class="words">`;
    let wi = 0;
    toks.forEach(tk => {
      if (tk.fixed != null) html += `<span class="fx">${esc(tk.fixed)}</span>`;
      else if (tk.given != null) html += `<span class="given">${esc(tk.given)}</span>`;
      else { html += `<input class="w" data-i="${wi}" style="width:${Math.max(2.4, tk.word.length * 0.72 + 1.2)}em" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" inputmode="text" aria-label="word ${wi + 1}">`; wi++; }
    });
    html += copy ? `</div><div><button class="check" type="button" hidden></button><span class="why"></span></div><div class="ans" hidden></div>` : `</div><div><button class="check" type="button" disabled>Check Answer 看答案</button><span class="why"></span></div><div class="ans" hidden>${bold(sentence)}</div>`;
    el.innerHTML = html;
    const answers = toks.filter(t => t.word != null).map(t => t.word);
    const inputs = [...el.querySelectorAll('input.w')];
    const btn = el.querySelector('.check'), why = el.querySelector('.why'), stat = el.querySelector('.stat');
    el.querySelector('.play').onclick = () => speak(sentence);
    el.querySelector('.play.slow').onclick = () => speak(sentence, 0.7);

    const isOK = i => norm(inputs[i].value) === norm(answers[i]);
    function paint(i, final) {
      const inp = inputs[i], v = norm(inp.value);
      inp.classList.remove('ok', 'bad');
      if (!v) return;
      if (isOK(i)) inp.classList.add('ok');
      else if (final || !norm(answers[i]).startsWith(v)) inp.classList.add('bad');
    }
    function refresh() {
      const filled = inputs.filter(i => i.value.trim()).length;
      const correct = inputs.filter((_, i) => isOK(i)).length;
      const total = inputs.length || 1;
      const pct = Math.round(correct / total * 100);
      stat.textContent = st.done ? `✔ Done · ${pct}% correct` : `Filled 已填 ${filled}/${inputs.length} · Correct 正確 ${pct}%`;
      if (st.done) { btn.hidden = true; why.textContent = ''; return; }
      if (copy) {
        why.textContent = filled && correct < filled ? 'Fix the red words 修正紅色的字' : '';
        if (correct === inputs.length) finish();
        return;
      }
      const allFilled = filled === inputs.length;
      const enough = correct / total >= PASS;
      btn.disabled = !(allFilled && enough);
      why.textContent = !allFilled ? `Fill every box first 還有 ${inputs.length - filled} 格沒填` : !enough ? `Need 80% correct to check 正確率需達 80%（目前 ${pct}%）` : '';
    }
    inputs.forEach((inp, i) => {
      inp.value = st.vals[i] || '';
      paint(i, true);
      ['paste', 'drop'].forEach(ev => inp.addEventListener(ev, e => { e.preventDefault(); why.textContent = 'No pasting — please type. 請自己打字，不能貼上。'; }));
      inp.addEventListener('input', () => {
        if (/\s/.test(inp.value)) { inp.value = inp.value.replace(/\s+/g, ''); if (inputs[i + 1]) inputs[i + 1].focus(); }
        const was = inp.classList.contains('ok');
        paint(i, false); st.vals[i] = inp.value;
        if (copy && !was && isOK(i)) speak(answers[i]); store[key] = st; save(); refresh();
      });
      inp.addEventListener('blur', () => paint(i, true));
      inp.addEventListener('keydown', e => {
        if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); paint(i, true); if (inputs[i + 1]) inputs[i + 1].focus(); else if (!btn.disabled) btn.focus(); }
        else if (e.key === 'Backspace' && !inp.value && inputs[i - 1]) { e.preventDefault(); inputs[i - 1].focus(); }
      });
    });
    function finish() {
      if (st.done) return;
      st.done = true; store[key] = st; save();
      inputs.forEach((inp, i) => { inp.readOnly = true; paint(i, true); });
      el.classList.add('done');
      refresh(); updateProg();
      speak(sentence, 1, true);
      const nextInput = [...document.querySelectorAll('.sent:not(.done) input.w')].find(x => !x.value);
      if (nextInput) nextInput.focus();
    }
    btn.onclick = () => {
      if (btn.disabled) return;
      st.done = true; store[key] = st; save();
      inputs.forEach((inp, i) => { inp.readOnly = true; paint(i, true); });
      el.querySelector('.ans').hidden = false; el.classList.add('done');
      refresh(); updateProg();
      const nextInput = [...document.querySelectorAll('.sent:not(.done) input.w')].find(x => !x.value);
      if (nextInput) nextInput.focus({ preventScroll: false });
    };
    if (st.done) { inputs.forEach(inp => inp.readOnly = true); el.querySelector('.ans').hidden = copy; el.classList.add('done'); }
    refresh();
  }

  // no copying of the model sentences (mouse, keyboard or long-press)
  ['copy', 'cut', 'contextmenu', 'selectstart', 'dragstart'].forEach(ev => document.addEventListener(ev, e => {
    if (e.target.closest && e.target.closest('.model, .ans') || (ev === 'copy' || ev === 'cut') && !(e.target.matches && e.target.matches('input'))) e.preventDefault();
  }));
  renderUnits(); renderList();
  const tp = params.get('topic');
  if (tp) { const t = unit.topics.find(x => x.id === tp); if (t) openTopic(t); }
})();
