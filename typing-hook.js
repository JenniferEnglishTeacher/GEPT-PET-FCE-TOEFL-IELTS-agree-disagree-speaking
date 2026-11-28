/* typing-hook.js — adds a "⌨️ 打字練習" button next to every model email / essay / story on the writing pages.
   Students retype the whole model; finishing unlocks a 1-minute reward game (typing-trainer.js + reward-games.js). */
(() => {
  'use strict';
  window.RewardGamesConfig = Object.assign({ quietBadge: true }, window.RewardGamesConfig || {});
  // anchor: where the button goes · show: button that reveals/fills the model · host: element holding the model text
  const SPOTS = [
    { anchor: '#essayButton', show: '#essayButton', host: '#essayHost, #essayText', title: 'Model' },
    { anchor: '#esListen', show: '#esShow', host: '#esSample', title: 'Sample Essay' },
    { anchor: '[data-listen="agree"]', show: '#advShow-agree', host: '#advEssay-agree', title: 'Model Essay A' },
    { anchor: '[data-listen="disagree"]', show: '#advShow-disagree', host: '#advEssay-disagree', title: 'Model Essay B' },
    { anchor: '#listenBtn', show: '#modelBtn', host: '#modelBox', title: 'Model' },
  ];
  const isHidden = el => { for (let e = el; e && e !== document.body; e = e.parentElement) if (e.hidden) return true; return false; };
  const words = el => ((el && el.textContent) || '').match(/[A-Za-z]+/g) || [];

  async function getText(spot) {
    let host = document.querySelector(spot.host);
    const showBtn = document.querySelector(spot.show);
    let clicked = false;
    if ((!host || words(host).length < 15 || isHidden(host)) && showBtn) { showBtn.click(); clicked = true; await new Promise(r => setTimeout(r, 200)); host = document.querySelector(spot.host); }
    let text = '';
    if (host) {
      const clone = host.cloneNode(true);
      clone.querySelectorAll('button, .em-note, script, style, [data-tt-skip]').forEach(n => n.remove());
      clone.querySelectorAll('p, div, li, br, h1, h2, h3, h4').forEach(n => n.insertAdjacentText(n.tagName === 'BR' ? 'beforebegin' : 'afterend', '\n'));
      text = clone.textContent;
    }
    if (clicked && showBtn && host && !isHidden(host)) showBtn.click();   // put the page back the way it was
    return text;
  }

  function add() {
    SPOTS.forEach(spot => {
      document.querySelectorAll(spot.anchor).forEach(a => {
        if (a.dataset.ttHooked) return; a.dataset.ttHooked = '1';
        const b = document.createElement('button');
        b.type = 'button'; b.className = (a.className || 'small-button') + ' tt-hook'; b.dataset.ttSkip = '1';
        b.style.cssText = 'background:#dcfce7;color:#15803d;border-color:#86efac;margin-left:4px';
        b.textContent = '⌨️ 打字練習'; b.title = '把整篇範文打完，就能玩 1 分鐘小遊戲';
        b.addEventListener('click', async e => {
          e.preventDefault(); e.stopPropagation();
          const text = await getText(spot);
          if (!window.TypingTrainer) return alert('打字練習載入中，請稍後再試。');
          const h = document.querySelector('h2, h1');
          window.TypingTrainer.open(text, { title: (h && h.textContent.trim().slice(0, 60)) || spot.title });
        });
        a.insertAdjacentElement('afterend', b);
      });
    });
  }
  // static pages: tables with a "Sample 範文" column (toefl-master) — one button per table
  function addTables() {
    document.querySelectorAll('table').forEach(tb => {
      if (tb.dataset.ttHooked) return;
      const head = tb.querySelector('tr'); if (!head) return;
      const cells = [...head.children]; const col = cells.findIndex(c => /sample|範文|model/i.test(c.textContent));
      if (col < 0) return; tb.dataset.ttHooked = '1';
      const b = document.createElement('button'); b.type = 'button'; b.dataset.ttSkip = '1';
      b.style.cssText = 'margin:6px 0;padding:8px 14px;border-radius:10px;border:2px solid #86efac;background:#dcfce7;color:#15803d;font-weight:800;cursor:pointer';
      b.textContent = '⌨️ 打字練習：把這篇範文打完，玩 1 分鐘小遊戲';
      b.addEventListener('click', () => {
        const cellText = c => { const k = c.cloneNode(true); k.querySelectorAll('br, p, div, li').forEach(n => n.insertAdjacentText(n.tagName === 'BR' ? 'beforebegin' : 'afterend', '\n')); return k.textContent; };
        const text = [...tb.querySelectorAll('tr')].slice(1).map(r => r.children[col] ? cellText(r.children[col]) : '').filter(t => t.trim()).join('\n');
        let h = tb.previousElementSibling; while (h && !/^H[1-4]$/.test(h.tagName)) h = h.previousElementSibling;
        if (!window.TypingTrainer) return alert('打字練習載入中，請稍後再試。');
        window.TypingTrainer.open(text, { title: h ? h.textContent.trim().slice(0, 60) : 'Sample' });
      });
      tb.insertAdjacentElement('beforebegin', b);
    });
  }
  const start = () => { addTables(); add(); new MutationObserver(add).observe(document.body, { childList: true, subtree: true }); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
