/* PET Speaking Part 3 — picture discussion. Picture + examiner task, plan, 2-minute recorder,
   phrase check, model conversation with listening and A/B role-play. Uses speaking-kit.js + mindmap-kit.js.
   Recording is always optional: every step also works by pressing Next or typing (many iPads cannot record). */
(() => {
const K = window.SpeakingKit;
const $ = id => document.getElementById(id);
const DRAFT = "pet-part3-draft-";
const GROUPS = ["Midterm topics 期中題", "Everyday topics 生活主題", "New trends 科技與社會趨勢"];
const TIMES = [120, 180, 240];
const cleanText = K.cleaner(K.properNouns(PET_PART3.flatMap(t => t.turns.map(x => x[1]))));
const box = $("transcriptBox");
K.overtimeBox(box);

let topic = PET_PART3[0], duration = 120, timer = null, endsAt = 0, overtime = false;
let rec = null, recording = false, base = "", segments = [], raw = null, mindMap = null;
let rows = [], lineRec = null, lineRow = null, play = null;

/* ---------- topics ---------- */
function renderList() {
  const term = $("searchInput").value.trim().toLowerCase();
  const list = PET_PART3.filter(t => !term || [t.label, t.title, t.situation, ...t.options].join(" ").toLowerCase().includes(term));
  $("countPill").textContent = list.length;
  const host = $("questionList"); host.innerHTML = "";
  let g = -1;
  list.forEach(t => {
    if (t.group !== g) { g = t.group; const h = document.createElement("div"); h.className = "sw-group"; h.textContent = GROUPS[g]; host.append(h); }
    const b = document.createElement("button");
    b.type = "button"; b.className = `question-item${t === topic ? " active" : ""}`;
    b.innerHTML = `<span class="question-id">${t.label}</span><span class="question-label">${K.escapeHtml(t.title)}</span>`;
    b.addEventListener("click", () => select(t));
    host.append(b);
  });
  if (!list.length) host.textContent = "No matching topic.";
}

function showBlock(id, button, show) {
  $(id).hidden = !show; $(button).textContent = show ? "Hide 收合" : "Show 打開"; $(button).setAttribute("aria-expanded", String(show));
}
function showNames(show) {
  $("pictureNames").hidden = !show; $("namesButton").setAttribute("aria-expanded", String(show));
  $("namesButton").textContent = show ? "Hide picture words" : "Show picture words 看單字";
}

function select(t) {
  stopAll();
  topic = t; raw = null; segments = [];
  $("topicNumber").textContent = t.group ? `Practice Topic ${t.label}` : `Midterm Topic ${t.label.slice(1)}`;
  $("questionText").textContent = t.title;
  $("situation").textContent = t.situation; $("here").textContent = t.here; $("task").textContent = t.task;
  $("pictureImg").src = t.img; $("pictureImg").alt = `Five pictures: ${t.options.join(", ")}`;
  $("pictureNames").textContent = t.options.join(" · "); showNames(false);
  showBlock("modelBlock", "toggleModelButton", false);
  $("roleStatus").textContent = "Role-play: the computer reads your partner's lines. Say yours, then press Next.";
  $("phraseResult").hidden = true; $("restoreButton").hidden = true;
  box.value = K.store.get(DRAFT + t.id, ""); count(); resetTimer();
  $("statusLine").textContent = K.SR ? "Talk about all five pictures with a partner, then decide together."
    : "This browser cannot type your speech. Use the timer and talk, or type your ideas.";
  mindMap = MindMap.mount($("mindMap"), { key: `pet-part3-${t.id}`, center: t.title,
    branches: t.options.map((o, i) => ({ label: `Picture ${i + 1} 圖${"一二三四五"[i]}`, hint: "good point / problem / reason" })).concat({ label: "Our decision 我們的決定", hint: "we both think … because …" }) });
  renderTurns(); renderList();
  try { history.replaceState(null, "", `#${t.id}`); } catch {}
}

/* ---------- recorder ---------- */
const save = () => { K.store.set(DRAFT + topic.id, box.value); count(); };
const count = () => { $("wordCount").textContent = `${(K.stripOT(box.value).match(/\b[\w’'-]+\b/g) || []).length} words`; };
function renderTimes() {
  $("timerControls").innerHTML = "";
  TIMES.forEach(s => {
    const b = document.createElement("button"); b.type = "button"; b.className = `time-choice${s === duration ? " active" : ""}`;
    b.textContent = `${s / 60} min`; b.addEventListener("click", () => { stopRecording(); duration = s; renderTimes(); resetTimer(); });
    $("timerControls").append(b);
  });
}
function resetTimer() { clearInterval(timer); timer = null; $("timerDisplay").textContent = duration; $("timerDisplay").classList.remove("warning"); }
function tick() {
  const left = Math.ceil((endsAt - Date.now()) / 1000);
  $("timerDisplay").classList.toggle("warning", left <= 10);
  if (left > 0) { $("timerDisplay").textContent = left; return; }
  if (!overtime) { overtime = true; K.beep(); if (rec) rec.markOvertime(); $("statusLine").textContent = rec ? K.OVERTIME_MSG : "⏰ Time's up! Press Stop."; }
  $("timerDisplay").textContent = `+${-left}`;
}
function startRecording() {
  stopPlay(); stopLine(); stopRecording();
  base = box.value.trim(); segments = base ? [base] : []; raw = null; $("restoreButton").hidden = true;
  recording = true; overtime = false; endsAt = Date.now() + duration * 1000;
  $("recordButton").classList.add("recording"); $("recordButton").innerHTML = '<span class="record-dot"></span>Stop';
  timer = setInterval(tick, 250); tick();
  rec = K.recognizer({
    onUpdate(finals, interim) { segments = (base ? [base] : []).concat(finals); box.value = `${segments.join(" ")} ${interim}`.trim(); save(); },
    onBlocked(msg) { rec = null; $("statusLine").textContent = `${msg} The timer is still running, so keep talking.`; }
  });
  $("statusLine").textContent = rec ? "Recording in English… talk with your partner." : "The timer is running. Talk with your partner.";
  if (rec && !rec.start()) $("statusLine").textContent = "The microphone is busy. The timer is still running.";
}
function stopRecording() {
  clearInterval(timer); timer = null;
  if (rec) { rec.stop(); rec = null; box.value = segments.join(" ") || box.value; save(); }
  recording = false;
  $("recordButton").classList.remove("recording"); $("recordButton").innerHTML = '<span class="record-dot"></span>Start Recording';
}
function clean() {
  const t = box.value.trim(); if (!t) { $("statusLine").textContent = "Record or type something first."; return false; }
  raw = t; box.value = cleanText(t, segments); $("restoreButton").hidden = false; save();
  $("statusLine").textContent = "Cleaned. Read it once and correct any wrong words.";
  return true;
}

/* ---------- phrase check ---------- */
const norm = s => ` ${K.normParts(s).join(" ")} `;
function checkPhrases() {
  const out = $("phraseResult"); out.hidden = false;
  if (!box.value.trim()) { out.textContent = "Record or type something first."; return; }
  const said = norm(K.stripOT(box.value));
  const hit = [], miss = [];
  PET_PART3_PHRASES.forEach(c => {
    const found = c.phrases.flatMap(p => p.split(" / ")).filter(p => {
      const parts = p.split("…").map(norm).filter(x => x.trim());
      const long = parts.join(" ").trim().split(/\s+/).length > 1;
      let at = 0;
      return long && parts.every(x => { const i = said.indexOf(x, at); if (i < 0) return false; at = i + x.length - 1; return true; });
    });
    (found.length ? hit : miss).push({ c, found });
  });
  const e = K.escapeHtml;
  out.innerHTML = `<span class="ok">✓ ${hit.length} of ${PET_PART3_PHRASES.length} skills from the phrase bank</span>`
    + hit.map(h => `<div><b>${e(h.c.en)}:</b> ${h.found.map(e).join(" · ")}</div>`).join("")
    + (miss.length ? `<div>Try next: ${miss.slice(0, 3).map(m => `<b>${e(m.c.en)}</b> “${e(m.c.phrases[0])}”`).join("; ")}</div>` : "")
    + `<div>This only looks for phrases in the bank. Other good phrases count in the exam, too.</div>`;
}

/* ---------- model conversation ---------- */
function renderTurns() {
  const host = $("turns"); host.innerHTML = "";
  rows = topic.turns.map(([skill, text], i) => {
    const who = i % 2 ? "B" : "A";
    const el = document.createElement("div"); el.className = `p3-turn ${who.toLowerCase()}`;
    el.innerHTML = `<span class="p3-who" title="Student ${who}">${who}</span><div><p class="p3-line"></p><span class="p3-skill">${K.escapeHtml(skill)}</span><span class="p3-acc" hidden></span></div>
      <span class="p3-btns"><button type="button" aria-label="Listen to this line" title="Listen">&#128264;</button><button type="button" aria-label="Read this line aloud and check" title="Read aloud check">&#127908;</button></span>`;
    const [listen, mic] = el.querySelectorAll("button");
    const row = { el, who, i, plain: text.replace(/\*\*/g, ""), spans: [], acc: el.querySelector(".p3-acc"), mic, spoken: "" };
    K.wordSpans(el.querySelector(".p3-line"), text, row.spans);
    listen.addEventListener("click", () => { stopAll(); mark(row); say(row, () => mark(null)); });
    mic.addEventListener("click", () => { if (lineRow === row) stopLine(); else { stopAll(); startLine(row); } });
    host.append(el);
    return row;
  });
}
const mark = row => rows.forEach(r => r.el.classList.toggle("now", r === row));
let sayId = 0;
function say(row, done) {
  const id = ++sayId;
  if (!("speechSynthesis" in window)) { $("roleStatus").textContent = "This browser cannot read aloud. Please read the lines yourself."; return; }
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(row.plain), v = K.pickVoice();
  if (v) u.voice = v;
  u.lang = v ? v.lang : "en-GB"; u.rate = 0.92; u.pitch = row.who === "A" ? 1.15 : 0.8;
  u.onend = () => { if (id === sayId) done(); };
  say.u = u; // keep a reference: some browsers drop onend when the utterance is garbage-collected
  speechSynthesis.speak(u);
}
function startLine(row, onGood) {
  row.acc.hidden = false;
  if (!K.SR) { row.acc.textContent = "Speech check needs Chrome or Edge. You can still read it aloud."; return; }
  row.spans.forEach(w => w.el.classList.remove("ok", "miss")); row.spoken = "";
  lineRec = K.recognizer({
    onUpdate(f, interim) {
      row.spoken = `${f.join(" ")} ${interim}`;
      const r = K.align(row.spans, row.spoken); row.acc.innerHTML = K.accuracySummary(r, false, "line").msg;
      if (r.total && r.ok === r.total) setTimeout(() => { if (lineRow === row) { stopLine(); if (onGood) onGood(); } }, 400);
    },
    onBlocked(msg) { stopLine(); row.acc.hidden = false; row.acc.textContent = msg; }
  });
  lineRow = row; row.mic.classList.add("live"); row.mic.innerHTML = "&#9632;";
  row.acc.textContent = "🎙 Listening… say this line.";
  if (!lineRec.start()) { stopLine(); row.acc.hidden = false; row.acc.textContent = "Could not start the microphone. Try again."; }
}
function stopLine() {
  const row = lineRow; if (lineRec) { const r = lineRec; lineRec = null; r.stop(); }
  lineRow = null; if (!row) return;
  row.mic.classList.remove("live"); row.mic.innerHTML = "&#127908;";
  if (row.spoken.trim()) row.acc.innerHTML = K.accuracySummary(K.align(row.spans, row.spoken), true, "line").msg; else row.acc.hidden = true;
}

/* listen to all (role = null) or role-play (role = "A" / "B") */
const roleButtons = { all: ["listenAllButton", "🔈 Listen to all"], A: ["roleAButton", "🎭 I am Student A"], B: ["roleBButton", "🎭 I am Student B"] };
function startPlay(mode) {
  if (play && play.mode === mode) { stopPlay(); return; }
  stopAll();
  play = { mode }; const b = $(roleButtons[mode][0]); b.textContent = "■ Stop"; b.classList.add("live");
  maskMine(); step(0);
}
function maskMine() { rows.forEach(r => r.el.classList.toggle("masked", !!play && play.mode === r.who && $("hideMine").checked)); }
function step(i) {
  const me = play; if (!me) return;
  if (i >= rows.length) { stopPlay(); $("roleStatus").textContent = me.mode === "all" ? "Finished. Now choose a role and try it." : "Well done! Now change roles, or hide your lines and use your own words."; return; }
  const row = rows[i]; mark(row); row.el.scrollIntoView({ block: "center", behavior: "smooth" });
  const next = () => { if (play === me) step(i + 1); };
  if (me.mode !== row.who) { $("roleStatus").textContent = `Listen to Student ${row.who}…`; say(row, next); return; }
  $("roleStatus").textContent = `Your turn, Student ${row.who}. Say your line, then press Next.`;
  const n = document.createElement("button"); n.type = "button"; n.className = "small-button primary-action p3-next"; n.textContent = "Next ▶";
  const go = () => { stopLine(); n.remove(); row.el.classList.remove("masked"); next(); };
  n.addEventListener("click", go); row.el.append(n); n.focus({ preventScroll: true });
}
function stopPlay() {
  sayId++; K.stopSpeech(); play = null; mark(null);
  document.querySelectorAll(".p3-next").forEach(n => n.remove());
  Object.values(roleButtons).forEach(([id, label]) => { $(id).textContent = label; $(id).classList.remove("live"); });
  maskMine();
}
function stopAll() { stopRecording(); stopLine(); stopPlay(); }

/* ---------- phrase bank ---------- */
PET_PART3_PHRASES.forEach(c => {
  const s = document.createElement("section"); s.innerHTML = `<h3>${K.escapeHtml(c.en)} ${c.zh}</h3>`;
  c.phrases.forEach(p => { const b = document.createElement("button"); b.type = "button"; b.textContent = p; b.title = "Listen"; b.addEventListener("click", () => { stopAll(); K.speak(p.replace(/…/g, ","), 0.9); }); s.append(b); });
  $("phraseBank").append(s);
});

/* ---------- events ---------- */
$("searchInput").addEventListener("input", renderList);
$("randomButton").addEventListener("click", () => { const pool = PET_PART3.filter(t => t !== topic); select(pool[Math.floor(Math.random() * pool.length)]); });
$("readTaskButton").addEventListener("click", () => { stopAll(); K.speak(`${topic.situation} ${topic.here} ${topic.task}`, 0.92); });
$("namesButton").addEventListener("click", () => showNames($("pictureNames").hidden));
$("recordButton").addEventListener("click", () => { if (recording) { stopRecording(); $("statusLine").textContent = "Stopped. Clean your transcription, then check your phrases."; } else startRecording(); });
$("resetButton").addEventListener("click", () => { stopAll(); segments = []; raw = null; box.value = ""; save(); resetTimer(); $("phraseResult").hidden = true; $("restoreButton").hidden = true; $("statusLine").textContent = "Ready for a new discussion."; });
box.addEventListener("input", save);
$("cleanButton").addEventListener("click", () => { stopRecording(); clean(); });
$("restoreButton").addEventListener("click", () => { if (raw == null) return; box.value = raw; raw = null; $("restoreButton").hidden = true; save(); });
$("phraseCheckButton").addEventListener("click", () => { stopRecording(); checkPhrases(); });
$("copyTranscriptButton").addEventListener("click", async () => {
  if (!box.value.trim()) { $("statusLine").textContent = "Nothing to copy yet."; return; }
  $("statusLine").textContent = (await K.copyText(box.value.trim())) ? "Copied." : "Copying was blocked. Select the text and copy it.";
});
$("aiFeedbackButton").addEventListener("click", async () => {
  stopRecording();
  if (!box.value.trim()) { $("statusLine").textContent = "Record or type something first."; return; }
  if (raw == null) clean();
  const prompt = K.feedbackPrompt({ test: "PET (B1 Preliminary) Speaking Part 3 discussion", level: "CEFR B1", question: `${topic.situation} ${topic.here} ${topic.task}`,
    context: [`The five pictures: ${topic.options.join(", ")}`, "This is a discussion, so please also comment on interaction: answering a partner, asking for opinions, agreeing or disagreeing politely, and deciding together."],
    mindmap: mindMap ? mindMap.entries() : [], transcript: box.value.trim(), seconds: duration });
  $("statusLine").textContent = (await K.copyText(prompt)) ? "Copied. Paste it into Claude or ChatGPT." : "Copying was blocked. Copy your answer yourself.";
});
$("toggleModelButton").addEventListener("click", () => { const show = $("modelBlock").hidden; if (!show) { stopLine(); stopPlay(); } showBlock("modelBlock", "toggleModelButton", show); });
$("togglePhrasesButton").addEventListener("click", () => showBlock("phraseBank", "togglePhrasesButton", $("phraseBank").hidden));
$("listenAllButton").addEventListener("click", () => startPlay("all"));
$("roleAButton").addEventListener("click", () => startPlay("A"));
$("roleBButton").addEventListener("click", () => startPlay("B"));
$("hideMine").addEventListener("change", maskMine);
window.addEventListener("pagehide", stopAll);

renderTimes();
select(PET_PART3.find(t => t.id === location.hash.slice(1)) || PET_PART3[0]);
})();
