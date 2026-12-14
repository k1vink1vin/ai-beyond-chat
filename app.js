const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };

/* ---------- 翻頁 ---------- */
const slides = $$('.slide'), jump = $('#jump'), panel = $('#notesPanel');
let cur = -1;
slides.forEach((s, i) => jump.append(el('option', { value: i, textContent: `${i + 1}/${slides.length} ${s.dataset.title}` })));
function go(i) {
  i = Math.max(0, Math.min(slides.length - 1, i));
  if (i === cur) return;
  cur = i;
  slides.forEach((s, n) => s.classList.toggle('active', n === i));
  slides[i].scrollTop = 0;
  jump.value = i;
  $('#prog').style.width = (i + 1) / slides.length * 100 + '%';
  $('#prev').disabled = i === 0; $('#next').disabled = i === slides.length - 1;
  panel.textContent = $('.notes', slides[i]).textContent;
  history.replaceState(null, '', '#' + (i + 1));
}
const fromHash = () => go((parseInt(location.hash.slice(1), 10) || 1) - 1);
$('#prev').onclick = () => go(cur - 1);
$('#next').onclick = () => go(cur + 1);
jump.onchange = () => { go(+jump.value); jump.blur(); };
addEventListener('hashchange', fromHash);
const toggleNotes = () => { panel.hidden = !panel.hidden; $('#notesBtn').setAttribute('aria-pressed', !panel.hidden); };
const toggleFs = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();
$('#notesBtn').onclick = toggleNotes; $('#fs').onclick = toggleFs;
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.target.matches('select')) return;
  if (e.key === ' ' && e.target.matches('button,summary,a')) return;
  const act = { ArrowRight: () => go(cur + 1), PageDown: () => go(cur + 1), ' ': () => go(cur + 1), ArrowLeft: () => go(cur - 1), PageUp: () => go(cur - 1),
    Home: () => go(0), End: () => go(slides.length - 1), n: toggleNotes, f: toggleFs }[e.key];
  if (act) { e.preventDefault(); act(); }
});
let t0 = null;
addEventListener('touchstart', e => { t0 = e.target.closest('.scroll,.bar') ? null : e.touches[0]; }, { passive: true });
addEventListener('touchend', e => {
  if (!t0) return;
  const dx = e.changedTouches[0].clientX - t0.clientX, dy = e.changedTouches[0].clientY - t0.clientY;
  if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 2) go(cur + (dx < 0 ? 1 : -1));
});

/* ---------- 三種 AI ---------- */
const SAME = {
  chat: ['第一天赤崁樓、第二天安平、第三天奇美博物館。需要我推薦餐廳嗎？', '它給你答案', '訂房、排表、查公休，都還是你來。'],
  do: ['行程表做好了。我查過營業時間，把公休的店換掉，預算也算在第二頁。', '它把事情做完', '你交代一次，它交出成品，然後收工。'],
  on: ['早安，你們出發那天的餐廳臨時公休。我找到兩家類似的，要換哪一家？', '它主動來找你', '你沒有問，它一直記得這趟旅行。']
};
$$('.tabs button').forEach(b => b.onclick = () => {
  $$('.tabs button').forEach(x => x.setAttribute('aria-selected', x === b));
  const [say, head, body] = SAME[b.dataset.k];
  const box = $('#sameTask'); box.className = 'answer ' + b.dataset.k;
  box.replaceChildren(el('p', { className: 'b', textContent: say }), el('div', {}, el('strong', { textContent: head }), el('p', { textContent: body })));
});
$('.tabs button').click();

/* ---------- Token ---------- */
const TOK = [
  ['今天晚餐吃什麼？', '今天|晚餐|吃|什麼|？'],
  ['Unbelievable!', 'Un|believ|able|!'],
  ['我想喝珍珠奶茶，少冰', '我|想|喝|珍|珠|奶茶|，|少|冰'],
  ['👍 OK 明天見', '👍| OK| 明天|見']
];
TOK.forEach(([label, parts], i) => {
  const b = el('button', { className: 'btn', textContent: label });
  b.onclick = () => {
    $$('#tokBtns button').forEach(x => x.setAttribute('aria-pressed', x === b));
    const p = parts.split('|');
    $('#tokText').replaceChildren(...p.map(x => el('span', { textContent: x.trim() })));
    $('#tokCount').replaceChildren('約 ', el('b', { textContent: p.length }), ' 個 token');
  };
  b.setAttribute('aria-pressed', false);
  $('#tokBtns').append(b);
  if (!i) b.click();
});

/* ---------- 桌面（context window） ---------- */
const TALK = ['你：我對花生過敏，請記住', 'AI：好的，我會避開花生', '你：推薦週末的餐廳', 'AI：這三家評價不錯⋯⋯', '你：第二家停車方便嗎？', 'AI：走路三分鐘有停車場', '你：那附近有什麼好逛的？', 'AI：有老街和河岸步道', '你：幫我推薦伴手禮'];
const CAP = 6; let said;
function drawDesk() {
  $('#desk').replaceChildren(...TALK.slice(Math.max(0, said - CAP), said).map(t => el('p', { textContent: t, className: t === TALK[0] ? 'key' : '' })));
  $('#deskMsg').textContent = said <= CAP ? (said === CAP ? '桌面滿了，再聊下去會怎樣？' : `桌面用了 ${said}/${CAP} 格`) :
    said === TALK.length ? '你請它推薦伴手禮，它卻可能推薦花生糖，因為過敏那句已經不在桌上。' : '最早那句「對花生過敏」被擠掉了。';
  $('#deskAdd').disabled = said === TALK.length;
}
$('#deskAdd').onclick = () => { said++; drawDesk(); };
$('#deskReset').onclick = () => { said = 1; drawDesk(); };
$('#deskReset').click();

/* ---------- 文字接龍 ---------- */
const NEXT = { '': [['很熱', 46], ['很好', 31], ['怪怪的', 8]], '很熱': [['，想吃冰', 52], ['，別出門', 27], ['，開冷氣', 14]], '很好': [['，去爬山', 44], ['，來曬棉被', 30], ['，心情也好', 17]], '怪怪的': [['，好像要下雨', 58], ['，忽冷忽熱', 25], ['，有颱風嗎', 9]] };
function drawNext(path) {
  const t = $('#nextText'); t.replaceChildren('今天天氣', ...path.map(p => el('i', { textContent: p })), path.length < 2 ? ' ▁' : '。');
  const opts = path.length < 2 ? NEXT[path[0] || ''] : [];
  $('#nextOpts').replaceChildren(...opts.map(([w, p]) => {
    const bar = el('i'); bar.style.width = p * 1.6 + '%';
    const b = el('button', {}, el('span', { textContent: w.replace('，', '') }), bar, el('span', { textContent: p + '%' }));
    b.onclick = () => drawNext([...path, w]); return b;
  }));
  if (!opts.length) $('#nextOpts').append(el('p', { textContent: '一句話就這樣接出來了。換一個選項，就會變成另一句，所以同一題問兩次，答案可能不同。' }));
}
$('#nextReset').onclick = () => drawNext([]); drawNext([]);

/* ---------- Agent 迴圈 ---------- */
const steps = $$('#loop li'); let s = 0;
const light = () => { steps.forEach((x, i) => x.classList.toggle('lit', i === s)); s = (s + 1) % steps.length; };
light();
if (!matchMedia('(prefers-reduced-motion:reduce)').matches) setInterval(() => { if (slides[cur].contains(steps[0])) light(); }, 1600);

/* ---------- 該找誰 ---------- */
const WHO = {
  chat: ['chat', '你要的是答案，聊天就夠了', ['Gemini「對話」', 'Claude 對話', 'ChatGPT「Chat」']],
  task: ['do', '你要它做完，交辦出去', ['Gemini「任務」', 'Claude 對話（直接交辦）', 'ChatGPT「Work」']],
  code: ['do', '要動電腦檔案或做網站，用工作台', ['Antigravity', 'Claude Code', 'Codex']],
  on: ['on', '你要它一直顧著，找管家', ['Muse', 'Claude Duet', 'dot（ChatGPT）', 'Gemini「任務」加排程']]
};
[['看不懂保單條款，想找人解釋', 'chat'], ['從信箱找出所有訂閱，列成一張表', 'task'], ['把電腦裡兩千張照片分類改名', 'code'], ['幫我的小店做一個網頁', 'code'], ['以後每天早上提醒我今天的重點', 'on'], ['想一句生日卡片的祝福', 'chat']].forEach(([q, k], i) => {
  const b = el('button', { textContent: q });
  b.onclick = () => {
    $$('#pickBtns button').forEach(x => x.setAttribute('aria-pressed', x === b));
    const [c, head, list] = WHO[k], o = $('#pickOut'); o.className = 'pick-out ' + c;
    o.replaceChildren(el('strong', { textContent: head }), el('ul', {}, ...list.map(x => el('li', { textContent: x }))));
  };
  $('#pickBtns').append(b); if (!i) b.click();
});

/* ---------- 複製 ---------- */
[['chat', '聊天', '我是完全的新手。請用生活例子解釋「複利」，然後出一題考我。'],
 ['do', '交辦', '幫我規劃兩天一夜的宜蘭行程，查好營業時間，做成一份可以列印的表格檔案。'],
 ['on', '常駐', '每週日晚上，幫我看下週的行事曆，提醒我撞期和需要提早準備的事。']].forEach(([c, name, txt]) => {
  const b = el('button', { className: 'btn', textContent: '複製' });
  b.onclick = async () => {
    try { await navigator.clipboard.writeText(txt); b.textContent = '已複製'; } catch { b.textContent = '請手動選取'; }
    setTimeout(() => b.textContent = '複製', 1800);
  };
  $('#copyList').append(el('div', { className: c }, el('p', {}, el('b', { textContent: name + '　' }), txt), b));
});

fromHash();
