/* lit-essay.js — Literature Analysis Essays (poems), T-PEAL + SALES, about 800 words.
   Data: lit-essay-data.js (LIT_POEMS, LIT_CLUSTERS) built from the Unseen Poetry Essay Bank.
   Per poem: link to the teacher's analysis Google Doc, poem + translation, an essay plan (mind map) taken from the
   sample essay, and a 3-column grid: mind map / ✎ idea | sample sentence (bold = pattern, red = theme word) | my writing.
   Drafts are saved on this device. */
(() => {
const W = window.WritingKit;
const POEMS = window.LIT_POEMS || [], CL = window.LIT_CLUSTERS || {};
const ROWKEY = "lit-essay-rows-", DRAFT = "lit-essay-draft-";
const $ = id => document.getElementById(id);
const esc = W.esc;
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, typeof v === "string" ? v : JSON.stringify(v)); } catch {} };
const plain = s => String(s || "").replace(/\^\^|!!|\*\*|\*|==/g, "").replace(/\[\[[^\]]*\]\]/g, "").replace(/\s+([,.;:])/g, "$1").replace(/\s{2,}/g, " ").trim();
const rich = s => esc(String(s || "")).replace(/\^\^(.+?)\^\^/g, "<strong>$1</strong>").replace(/!!(.+?)!!/g, '<span class="th">$1</span>').replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/\*(.+?)\*/g, "<i>$1</i>");
const docUrl = id => `https://docs.google.com/document/d/${id}/edit`;
const quotes = s => (plain(s).match(/“[^”]{3,}”(?:\s*\((?:lines?|l\.)[^)]*\))?/g) || []);
const themes = s => [...String(s || "").matchAll(/!!(.+?)!!/g)].map(m => m[1]);
const STOP = new Set("a an the this that these those it its he she they his her their them we our us you your i my me of to in on at by for with and or but as is are was were be been being not no so than then there here which who whom what when where how why also very more most such each every one".split(" "));
// English key words = the content words of the sample sentence (everything outside the ^^sentence patterns^^)
function keyWords(en, kind) {
  if (kind === "evidence") { const q = quotes(en)[0]; if (q) return q; }
  const chunks = String(en || "").split(/\^\^.*?\^\^/).map(c => plain(c).replace(/“[^”]*”/g, m => m.length > 40 ? "" : m)
    .replace(/^[\s,.;:!?()—–-]+|[\s,.;:!?()—–-]+$/g, "").replace(/^(the|a|an|that|this|these|their|his|her|its)\s+/i, "").trim())
    .filter(c => c && !c.split(/\s+/).every(w => STOP.has(w.toLowerCase().replace(/[^a-z’']/g, ""))));
  return [...new Set(chunks)].join(" · ");
}
const cleanHead = h => String(h).replace(/^Body\s*\d+\s*[—-]\s*/, "");
let poem = POEMS[0], spans = [], stopListen = null, timerApi = null;

const rowsOf = p => p.paras.flatMap(pa => pa.rows);
function essayText(p) { return p.paras.map(pa => pa.rows.map(r => plain(r[2])).join(" ")).join("\n\n"); }

/* ---------- sidebar ---------- */
const sel = $("themeSelect");
Object.keys(CL).forEach(k => { if (POEMS.some(p => p.cluster === k)) sel.insertAdjacentHTML("beforeend", `<option value="${k}">${esc(CL[k])}</option>`); });
function list() {
  const term = $("searchInput").value.trim().toLowerCase(), th = sel.value;
  const box = $("topicList"); box.innerHTML = ""; let n = 0;
  Object.keys(CL).forEach(k => {
    if (th && th !== k) return;
    const items = POEMS.filter(p => (p.cluster === k || (th && (p.also || []).includes(k))) &&
      (!term || `${p.title} ${p.poet} ${CL[p.cluster]} ${p.q} ${p.tw}`.toLowerCase().includes(term)));
    if (!items.length) return;
    box.insertAdjacentHTML("beforeend", `<div class="le-group">${esc(CL[k])} (${items.length})</div>`);
    items.forEach(p => {
      n++;
      const total = rowsOf(p).length, done = load(ROWKEY + p.id, []).filter(t => t && t.trim()).length;
      const b = document.createElement("button"); b.type = "button";
      b.className = `question-item${p.id === poem.id ? " active" : ""}`;
      b.innerHTML = `<span class="question-id">${p.doc ? "📄" : "·"}</span><span class="question-label">${esc(p.title)}<br><small style="color:var(--muted)">${esc(p.poet)}${done ? ` · ✎ ${done}/${total}` : ""}</small></span>`;
      b.addEventListener("click", () => select(p.id));
      box.appendChild(b);
    });
  });
  $("countPill").textContent = n;
}

function stopAudio() { if (stopListen) { stopListen(); stopListen = null; } $("listenButton").innerHTML = "&#128264; Listen"; }

/* ---------- one poem ---------- */
function select(id) {
  stopAudio();
  poem = POEMS.find(p => p.id === id) || POEMS[0];
  const p = poem;
  $("topicMeta").textContent = `${CL[p.cluster] || ""}${(p.also || []).length ? " · also fits: " + p.also.map(a => (CL[a] || a).split(" ").slice(0, 3).join(" ")).join(" / ") : ""} · about 800 words`;
  $("topicTitle").textContent = `“${p.title}” — ${p.poet}`;
  $("docHost").innerHTML = p.doc
    ? `<a class="le-doc main" href="${docUrl(p.doc)}" target="_blank" rel="noopener">📄 Teacher's analysis doc 教師原始版 <small>poem · 翻譯 · annotations · essays</small></a>` +
      (p.cyn ? `<a class="le-doc" href="${docUrl(p.cyn)}" target="_blank" rel="noopener">📘 Student copy 學生版</a>` : "")
    : `<span class="le-nodoc">The teacher's analysis doc for this poem is not online yet — use the poem and sample below.</span>`;
  $("topicPrompt").innerHTML = `<b>Essay question:</b> ${esc(p.q)}<small>${esc(p.qz)}</small>`;
  $("themeWords").textContent = p.tw ? `Theme words 主題字: ${p.tw}` : "";

  // poem
  $("poemHost").innerHTML = `<div class="le-poem">${p.lines.map(l => l.s
    ? `<p class="sec">${esc(l.s)}</p>`
    : `<p><span class="n">${esc(l[0])}</span>${esc(l[1]).replace(/\[\[([^\]]*)\]\]/g, '<span class="gl">($1)</span>')}<span class="zh">${esc(l[2])}</span></p>`).join("")}</div>` +
    (p.bg.length ? `<div style="margin-top:12px;font-size:14px;color:#444">${p.bg.map(b => `<p style="margin:0 0 6px">${esc(b[0])}<br><span style="color:#888">${esc(b[1])}</span></p>`).join("")}</div>` : "");
  $("poemHost").hidden = true; $("poemButton").textContent = "Show";

  // essay plan (mind map)
  $("plan").querySelector("tbody").innerHTML = p.paras.map(pa => {
    const topic = pa.rows.find(r => r[0] === "topic" || r[0] === "thesis" || r[0] === "restate");
    const ev = pa.rows.filter(r => r[0] === "evidence").flatMap(r => quotes(r[2]).slice(0, 1));
    const tw = [...new Set(pa.rows.flatMap(r => themes(r[2])))];
    const name = pa.h.split(/\s[—-]\s/)[0].replace(/\s*[一-鿿].*$/, "");
    return `<tr><td>${esc(name)}</td><td>${esc(cleanHead(pa.h))}</td><td>${topic ? esc(plain(topic[2])) : ""}</td><td>${ev.map(esc).join("<br>")}</td><td>${tw.map(esc).join(" · ")}</td></tr>`;
  }).join("");

  // writing grid
  const mine = load(ROWKEY + p.id, []); let i = 0;
  $("grid").querySelector("tbody").innerHTML = p.paras.map(pa => {
    const tw = [...new Set(pa.rows.flatMap(r => themes(r[2])))];
    const ev = pa.rows.filter(r => r[0] === "evidence").flatMap(r => quotes(r[2]).slice(0, 1));
    const head = `<tr class="le-para"><td colspan="3"><div class="le-para-h">${esc(pa.h)}</div><div class="le-mm">${ev.map(q => `<span class="q">${esc(q)}</span>`).join("")}${tw.map(t => `<span class="t">${esc(t)}</span>`).join("")}</div></td></tr>`;
    return head + pa.rows.map(r => {
      const parts = r[1].split(/\s(?=[一-鿿])/), en = parts[0], zh = parts.slice(1).join(" ");
      const q = r[0] === "evidence" ? quotes(r[2])[0] : "";
      const idea = q ? `${q}  ·  ${r[3]}` : r[3];
      const k = i++;
      const kw = keyWords(r[2], r[0]);
      return `<tr><td><b>${esc(en)}</b><small>${esc(zh)}</small>${kw && kw !== q ? `<span class="kw">${esc(kw)}</span>` : ""}<i>${esc(idea)}</i></td>
        <td>${rich(r[2])}<span class="zh">${esc(r[3])}</span></td>
        <td><textarea data-row="${k}" aria-label="${esc(en)} — my sentence" placeholder="Your ${esc(en.replace(/^[A-Z] – /, "").toLowerCase())}…">${esc(mine[k] || "")}</textarea></td></tr>`;
    }).join("");
  }).join("");
  $("grid").querySelectorAll("textarea").forEach(t => t.addEventListener("input", () => {
    save(ROWKEY + p.id, [...$("grid").querySelectorAll("textarea")].map(x => x.value)); list();
  }));

  // sample essay
  const host = $("essayHost"); host.innerHTML = ""; spans = [];
  if (p.et) host.insertAdjacentHTML("beforeend", `<p style="font-weight:800;color:#6d2e5a">${esc(plain(p.et))}</p>`);
  p.paras.forEach(pa => {
    const el = document.createElement("p"); el.className = "sw-essay";
    SpeakingKit.wordSpans(el, pa.rows.map(r => plain(r[2])).join(" "), spans);
    host.appendChild(el);
  });
  host.hidden = true; $("essayButton").textContent = "Show";
  $("essayWords").textContent = `(${W.wordCount(essayText(p))} words)`;

  if (timerApi) timerApi.stop();
  timerApi = W.timer($("timerHost"), { minutes: [40, 50, 60], start: 50, onEnd: () => { $("saveStatus").textContent = "⏰ Time is up! Finish your sentence and check your writing."; } });
  $("writeBox").value = localStorage.getItem(DRAFT + p.id) || "";
  count(); $("feedback").hidden = true;
  list();
  try { history.replaceState(null, "", `#${p.id}`); } catch {}
  window.scrollTo({ top: 0 });
}
function count() { $("wordCount").textContent = `${W.wordCount($("writeBox").value)} words`; }

/* ---------- buttons ---------- */
$("buildButton").addEventListener("click", () => {
  const vals = [...$("grid").querySelectorAll("textarea")].map(t => t.value.trim()); let k = 0;
  const text = poem.paras.map(pa => pa.rows.map(() => vals[k++]).filter(Boolean).join(" ")).filter(Boolean).join("\n\n");
  if (!text) { $("saveStatus").textContent = "Write some sentences in column 3 first. 請先在第三欄寫句子。"; return; }
  if ($("writeBox").value.trim() && !confirm("Replace the essay below with your grid sentences?")) return;
  $("writeBox").value = text; save(DRAFT + poem.id, text); count();
  $("saveStatus").textContent = `Joined ${vals.filter(Boolean).length}/${vals.length} rows into paragraphs. Now polish it below.`;
  $("writeBox").scrollIntoView({ behavior: "smooth", block: "center" });
});
$("writeBox").addEventListener("input", () => { save(DRAFT + poem.id, $("writeBox").value); count(); });
$("reviewButton").addEventListener("click", () => W.renderReview($("feedback"), W.review($("writeBox").value, essayText(poem), "essay", 600)));
const toggle = (btn, cls, on, off) => $(btn).addEventListener("click", () => {
  const g = $("grid"); g.classList.toggle(cls); $(btn).textContent = g.classList.contains(cls) ? on : off;
});
toggle("hideHints", "hide-hints", "Show 🔑 ✎ hints", "Hide 🔑 ✎ hints");
toggle("hideZh", "hide-zh", "Show 中文", "Hide 中文");  // starts hidden: column 1 already gives the Chinese idea
toggle("hideCol2", "hide-col2", "Show sample 顯示範文", "Hide sample 隱藏範文");
$("poemButton").addEventListener("click", () => { const h = $("poemHost"); h.hidden = !h.hidden; $("poemButton").textContent = h.hidden ? "Show" : "Hide"; });
$("essayButton").addEventListener("click", () => { const h = $("essayHost"); h.hidden = !h.hidden; $("essayButton").textContent = h.hidden ? "Show" : "Hide"; });
$("listenButton").addEventListener("click", () => {
  if (stopListen) { stopAudio(); return; }
  $("essayHost").hidden = false; $("essayButton").textContent = "Hide"; $("listenButton").textContent = "■ Stop";
  stopListen = SpeakingKit.listenAlong(spans, 0.9, () => { stopListen = null; $("listenButton").innerHTML = "&#128264; Listen"; });
});
$("clearButton").addEventListener("click", () => {
  if (!confirm("Clear this essay AND your grid sentences for this poem?")) return;
  $("writeBox").value = ""; try { localStorage.removeItem(DRAFT + poem.id); localStorage.removeItem(ROWKEY + poem.id); } catch {}
  $("grid").querySelectorAll("textarea").forEach(t => { t.value = ""; });
  count(); $("feedback").hidden = true; list();
});
$("aiButton").addEventListener("click", async () => {
  const t = $("writeBox").value.trim();
  if (!t) { $("saveStatus").textContent = "Write your essay first."; return; }
  const prompt = `Please check my literature analysis essay (IB MYP Grade 9 / GCSE level, I am an EFL student at about B1).\n\nPoem: "${poem.title}" by ${poem.poet}\nQuestion: ${poem.q}\nStructure: introduction with a thesis, 4 body paragraphs (T-PEAL + SALES: topic sentence, point, evidence with line numbers, language, effect, significance, author's purpose, suggestion, link), conclusion.\n\nMy essay (${W.wordCount(t)} words):\n${t}\n\nPlease give me:\n1. Spelling, grammar and punctuation corrections with short explanations in Traditional Chinese.\n2. Sentences that are too general or vague — show me how to make each one specific: name the exact word or device, explain the effect on the reader, and link it to the theme or context.\n3. Is my thesis clear? Does every body paragraph have a topic sentence, quotations with line numbers and analysis?\n4. More precise academic verbs and sentence patterns I could use.\n5. A score estimate for IB MYP Criterion A (analysing), B (organising) and D (using language), 0–8 each.`;
  $("saveStatus").textContent = (await SpeakingKit.copyText(prompt)) ? "Copied with the task. Paste it to Claude or ChatGPT." : "Clipboard was blocked — copy your essay manually.";
});
$("searchInput").addEventListener("input", list);
sel.addEventListener("change", list);

select(location.hash.slice(1) || (POEMS[0] && POEMS[0].id));
})();
