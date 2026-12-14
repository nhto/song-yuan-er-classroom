/* ============ 基礎工具 ============ */
const $ = (s, p = document) => p.querySelector(s);
const $all = (s, p = document) => Array.from(p.querySelectorAll(s));
const toast = (() => {
  let t = null;
  return (msg) => {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(t);
    t = setTimeout(() => el.classList.remove('show'), 1900);
  };
})();
window.toast = toast;

/* ============ 全局狀態 ============ */
const state = {
  panel: 0,
  score: 0,
  visited: new Set([0]),
  wall: [],
  matched: {},
  pickedScene: null,
  quizIdx: 0,
  gateIdx: 0,
  quizDone: new Set(),
  quizWrong: [],
  quizPick: new Map(),
  wordPick: null,
  wordView: new Set(),
  quizStage: false,
  imgStep: 1,
  teachOpen: new Set(),
  moodOpen: new Set(),
  cupStep: 0,
  structOpen: new Set(),
  cardMade: false,
  cardOriginal: '',
  giftSubmitted: false,
  giftStep: 1,
  itemPick: null,
  itemChosen: null,
  itemCustomName: '',
  itemDisplayName: '',
  giftMatchNote: '',
  giftMatchKind: '',
  customArt: '',
  artUrl: '',
  giftArtLoading: false,
  poem: null,
  poemAI: null,
  poemKeys: [],
  mapOpen: new Set(),
  mapLeaves: new Set(),
  mapBase: 0,
  mapSel: null,
  tbYuan: false,
  tbAnxi: false,
  tbPlace: null
};

/* ============ 語音（普通話） ============ */
let zhVoice = null;
function pickVoice() {
  if (!('speechSynthesis' in window)) return null;
  const vs = speechSynthesis.getVoices();
  zhVoice = vs.find(v => /zh-CN|zh_CN|Chinese|Huihui|Yaoyao|Kangkang/i.test(v.lang + ' ' + v.name)) || vs.find(v => /zh/i.test(v.lang)) || null;
  return zhVoice;
}
if ('speechSynthesis' in window) {
  speechSynthesis.onvoiceschanged = () => pickVoice();
  pickVoice();
}
function stopSpeak() { if ('speechSynthesis' in window) speechSynthesis.cancel(); }
function speak(text, rate) {
  if (!('speechSynthesis' in window)) { toast('此裝置暫不支援語音朗讀，請跟隨文字朗讀'); return; }
  stopSpeak();
  const u = new SpeechSynthesisUtterance(text.replace(/\//g, '，').replace(/·/g, '，'));
  u.lang = 'zh-CN';
  u.rate = rate || 0.82;
  u.pitch = 1;
  const v = pickVoice();
  if (v) u.voice = v;
  speechSynthesis.speak(u);
}

/* ============ 積分與進度 ============ */
function addScore(n, why) {
  state.score += n;
  renderScore();
  if (why) toast(why);
  if (window.__CLASSROOM_ROLE__ === 'student' && n) classroomEmitScoreDelta(n);
}
function classroomEmitScoreDelta(delta) {
  const bridge = window.__classroomBridge;
  if (!bridge || typeof bridge.onScoreDelta !== 'function') return;
  bridge.onScoreDelta(delta);
}
function classroomApplyServerScore(total) {
  if (typeof total !== 'number' || Number.isNaN(total)) return;
  state.score = Math.max(0, total);
  renderScore();
}
window.classroomApplyServerScore = classroomApplyServerScore;
function renderScore() {
  $('#scoreBig').innerHTML = state.score + ' <span class="text-[21px] font-normal">★</span>';
  $('#scoreBig2').textContent = state.score + ' ★';
}
function renderProgress() {
  const cur = state.panel;
  $('#progFill').style.width = Math.round(((cur + 1) / 8) * 100) + '%';
  $('#progText').textContent = '第 ' + (cur + 1) + ' / 8 關';
}

/* ============ 關卡切換（單一 render） ============ */
function goPanel(i, opts) {
  opts = opts || {};
  const panelChanged = state.panel !== i;
  state.panel = i;
  state.visited.add(i);
  $all('.panel').forEach((p, k) => p.classList.toggle('hidden', k !== i));
  $all('[data-tab]').forEach(b => b.setAttribute('aria-selected', String(Number(b.dataset.tab) === i)));
  $all('.panel').forEach(p => p.classList.remove('panel-in'));
  const target = $('#panel-' + i);
  void target.offsetWidth;
  target.classList.add('panel-in');
  renderProgress();
  stopSpeak();
  if (typeof dmStop === 'function') dmStop(true);
  if (typeof handleBgm === 'function') handleBgm(i);
  if (i === 7) $('.panel-in', target).classList.add('stagger');
  if (i === 2) vrPreloadImages();
  if (i === 5) {
    bindImageryIntroResize();
    requestAnimationFrame(() => {
      fitImageryIntroDiagram();
      requestAnimationFrame(fitImageryIntroDiagram);
    });
  }
  if (i === 6 && typeof showGiftStep === 'function') showGiftStep(state.giftStep || 1);
  if (!opts.fromSync && window.__CLASSROOM_ROLE__ === 'teacher' && window.__classroomBridge && typeof window.__classroomBridge.onPanelChange === 'function') {
    window.__classroomBridge.onPanelChange(i);
  }
  window.__classroomStatePanel = i;
  if (typeof syncTeacherNextStepButton === 'function') syncTeacherNextStepButton();
  if (typeof syncTeacherStartQuizButton === 'function') syncTeacherStartQuizButton();
  if (typeof syncTeacherGiftAdvanceButton === 'function') syncTeacherGiftAdvanceButton();
  if (typeof syncTeacherEndLessonButton === 'function') syncTeacherEndLessonButton();
  if (typeof renderWall === 'function') renderWall();
  if (typeof syncWallScopeCopy === 'function') syncWallScopeCopy();
  if (opts.fromSync && panelChanged) window.scrollTo({ top: 0, behavior: 'smooth' });
}
window.__classroomGoPanel = goPanel;

function classroomGoNextStep() {
  if (window.__CLASSROOM_ROLE__ !== 'teacher') return;
  const next = Math.min(7, state.panel + 1);
  if (next === state.panel) {
    toast('已經是最後一關');
    return;
  }
  goPanel(next);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
window.classroomGoNextStep = classroomGoNextStep;

function syncTeacherNextStepButton() {
  const btn = $('#btnNextStep');
  if (!btn || window.__CLASSROOM_ROLE__ !== 'teacher') return;
  const atEnd = state.panel >= 7;
  btn.disabled = atEnd;
  btn.textContent = atEnd ? '最後一關' : '下一關 →';
}
window.syncTeacherNextStepButton = syncTeacherNextStepButton;

function syncTeacherEndLessonButton() {
  const wrap = $('#lessonEndWrap');
  if (!wrap || window.__CLASSROOM_ROLE__ !== 'teacher') return;
  const synced = document.body.classList.contains('classroom-synced');
  const onSummary = state.panel === 7;
  wrap.classList.toggle('lesson-end-visible', synced && onSummary);
}
window.syncTeacherEndLessonButton = syncTeacherEndLessonButton;

function lessonDialogOpen(id) {
  const dlg = document.getElementById(id);
  if (!dlg) return;
  dlg.classList.remove('hidden');
  dlg.setAttribute('aria-hidden', 'false');
}
function lessonDialogClose(id) {
  const dlg = document.getElementById(id);
  if (!dlg) return;
  dlg.classList.add('hidden');
  dlg.setAttribute('aria-hidden', 'true');
}
function bindEndLessonUi() {
  const btn = $('#btnEndLesson');
  if (!btn || btn.dataset.bound) return;
  btn.dataset.bound = '1';
  btn.addEventListener('click', () => {
    if (window.__CLASSROOM_ROLE__ !== 'teacher') return;
    if (document.body.classList.contains('lesson-ended')) return;
    lessonDialogOpen('dialogEndLessonConfirm');
  });
  const cancel = $('#btnEndLessonCancel');
  if (cancel) {
    cancel.addEventListener('click', () => lessonDialogClose('dialogEndLessonConfirm'));
  }
  const yes = $('#btnEndLessonYes');
  if (yes) {
    yes.addEventListener('click', () => {
      lessonDialogClose('dialogEndLessonConfirm');
      const fn = window.__classroomBridge && window.__classroomBridge.onEndLesson;
      if (typeof fn === 'function') fn();
      else toast('課堂尚未連線，無法結束');
    });
  }
  const ok = $('#btnLessonCompleteOk');
  if (ok && !ok.dataset.bound) {
    ok.dataset.bound = '1';
    ok.addEventListener('click', () => {
      lessonDialogClose('dialogLessonComplete');
      window.dispatchEvent(new CustomEvent('classroom:lesson_complete_ack'));
    });
  }
}
window.classroomOnLessonEnded = function (payload) {
  if (window.__CLASSROOM_ROLE__ === 'teacher') {
    document.body.classList.add('lesson-ended');
    syncTeacherEndLessonButton();
    toast('課堂已結束，學生已登出');
    return;
  }
  if (window.__CLASSROOM_ROLE__ !== 'student') return;
  const body = $('#dialogLessonCompleteBody');
  if (body && payload && payload.message) body.textContent = String(payload.message);
  lessonDialogOpen('dialogLessonComplete');
};
window.classroomMarkLessonEnded = function () {
  document.body.classList.add('lesson-ended');
  syncTeacherEndLessonButton();
};

function classroomRequireGate(type, msg) {
  if (window.__CLASSROOM_ROLE__ !== 'student') return true;
  const bridge = window.__classroomBridge;
  const g = bridge && bridge.interactionGates;
  if (!g || !g[type]) {
    toast(msg || '老師尚未開放這個互動，請稍候');
    return false;
  }
  if (type === 'ask' && (!bridge || !bridge.askReleased)) {
    toast(msg || '請等老師在大屏介紹後按下「開放學生作答」');
    return false;
  }
  return true;
}
function classroomEmitResponse(type, payload, panel) {
  const bridge = window.__classroomBridge;
  if (window.__CLASSROOM_ROLE__ !== 'student' || !bridge || typeof bridge.onSubmitResponse !== 'function') return;
  bridge.onSubmitResponse({
    type,
    panel: typeof panel === 'number' ? panel : state.panel,
    payload: payload || {},
  });
}

/* ---------- P2：同源 Express 代理 → Cloudflare Workers AI / 贈言 ---------- */
function classroomSessionAuth() {
  try {
    const sessionId = sessionStorage.getItem('classroom.sessionId');
    const studentToken = sessionStorage.getItem('classroom.studentToken');
    const teacherToken = sessionStorage.getItem('classroom.teacherToken');
    const token = studentToken || teacherToken;
    if (!sessionId || !token) return null;
    return {
      sessionId,
      token,
      role: studentToken ? 'student' : 'teacher',
      displayId: sessionStorage.getItem('classroom.displayId') || '',
    };
  } catch (_) {
    return null;
  }
}

async function classroomFetchJson(path, opts) {
  opts = opts || {};
  const auth = classroomSessionAuth();
  const headers = Object.assign({ 'Content-Type': 'application/json' }, opts.headers || {});
  if (auth) headers.Authorization = 'Bearer ' + auth.token;
  const controller = opts.timeoutMs ? new AbortController() : null;
  const timer = controller ? setTimeout(function () { controller.abort(); }, opts.timeoutMs) : null;
  try {
    const res = await fetch(path, {
      method: opts.method || 'GET',
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      signal: controller ? controller.signal : undefined,
    });
    let data = null;
    try { data = await res.json(); } catch (_) { data = {}; }
    return { ok: res.ok, status: res.status, data };
  } catch (err) {
    if (err && err.name === 'AbortError') {
      return { ok: false, status: 504, data: { error: 'ai_timeout', fallback: true } };
    }
    throw err;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function giftFormLocked() {
  return !!state.giftSubmitted;
}

function setGiftFormLocked(locked) {
  state.giftSubmitted = !!locked;
  ['cardTo', 'cardFrom', 'cardText', 'itemCustom', 'btnItemCustom', 'btnPolish', 'btnPoem', 'btnPoemAgain', 'btnCardMake', 'btnCardPost',
    'btnGiftStepNext1', 'btnGiftStepBack2', 'btnGiftStepNext2', 'btnGiftStepBack3', 'btnGiftStepNext3', 'btnGiftStepBack4']
    .forEach(id => {
      const el = $('#' + id);
      if (el) el.disabled = !!locked;
    });
  $all('#itemPick .gift-item').forEach(b => {
    if (locked) b.setAttribute('aria-disabled', 'true');
    else b.removeAttribute('aria-disabled');
  });
}

window.classroomUnlockGiftAfterRevoke = function (displayIds) {
  const id = window.__CLASSROOM_DISPLAY_ID__;
  if (!id || !displayIds || !displayIds.includes(id)) return;
  setGiftFormLocked(false);
  toast('老師已刪除你的贈言記錄，可以重新提交');
};

function classroomAiAuth() {
  const auth = classroomSessionAuth();
  if (!auth) return null;
  if (auth.role === 'student' || auth.role === 'teacher') return auth;
  return null;
}

function setGiftIllustrationLoading(on, labels) {
  labels = labels || {};
  state.giftArtLoading = !!on;
  document.body.classList.toggle('gift-art-loading', state.giftArtLoading);
  const customBtn = $('#btnItemCustom');
  if (customBtn) {
    customBtn.disabled = state.giftArtLoading || giftFormLocked();
    customBtn.setAttribute('aria-busy', state.giftArtLoading ? 'true' : 'false');
  }
  const itemInput = $('#itemCustom');
  if (itemInput) itemInput.disabled = state.giftArtLoading || giftFormLocked();
  const n2 = $('#btnGiftStepNext2');
  if (n2 && state.giftArtLoading) n2.disabled = true;
  const step2 = $('#giftStep2');
  if (step2) step2.setAttribute('aria-busy', state.giftArtLoading ? 'true' : 'false');
  const overlay = $('#giftArtLoadingOverlay');
  if (overlay) overlay.classList.toggle('hidden', !state.giftArtLoading);
  const titleEl = $('#giftArtLoadingTitle');
  const subEl = $('#giftArtLoadingSub');
  if (titleEl && labels.title) titleEl.textContent = labels.title;
  if (subEl && labels.sub) subEl.textContent = labels.sub;
}

function preloadGiftImage(src, timeoutMs) {
  return new Promise(resolve => {
    if (!src) { resolve(false); return; }
    const img = new Image();
    let settled = false;
    const done = ok => { if (settled) return; settled = true; resolve(ok); };
    const timer = setTimeout(() => done(false), timeoutMs || 90000);
    img.onload = () => { clearTimeout(timer); done(true); };
    img.onerror = () => { clearTimeout(timer); done(false); };
    img.src = src;
  });
}

async function resolveGiftArtUrl(remoteUrl, itemName) {
  const fallback = makeCustomArt(itemName);
  if (!remoteUrl) return fallback;
  // Keep preload short: if /uploads is slow or returns HTML, fall back instead of spinning.
  const ok = await preloadGiftImage(remoteUrl, 45000);
  return ok ? remoteUrl : fallback;
}

function giftArtImgTag(src, alt, fallbackName) {
  const fb = makeCustomArt(fallbackName || alt || '信物');
  const primary = src || fb;
  return '<img src="' + primary + '" alt="' + esc(alt) + '" loading="lazy" ' +
    'data-fallback="' + fb.replace(/"/g, '&quot;') + '" ' +
    'onerror="if(this.dataset.fallback){this.onerror=null;this.src=this.dataset.fallback;}">';
}

/**
 * 學生輸入信物：從課堂／預製插圖庫配對（不呼叫 OpenRouter 生圖）。
 * 1) 命中預製古風水彩（100 + 40 cartoon/IP）→ 用該圖
 * 2) 命中課堂六種信物／別名 → 用 gift-default 插圖
 * 3) 其餘 → 六張獨立預設插圖（gift-default）中隨機一張（非上方六種課堂信物）
 * @param {string} itemName
 */
async function confirmStudentGiftItem(itemName) {
  const name = String(itemName || '').trim();
  if (!name) return { ok: false };
  setGiftIllustrationLoading(true, {
    title: '正在搜尋預製古風插圖…',
    sub: '從預製圖庫中為「' + name + '」配對最合適的一張',
  });
  const resolved = await resolveGiftItemFromInput(name);
  if (!resolved) {
    setGiftIllustrationLoading(false);
    return { ok: false };
  }
  const loading =
    resolved.matched === 'preset100_agent'
      ? { title: 'AI 配對完成', sub: '「' + resolved.displayName + '」' }
      : resolved.matched === 'preset100' || resolved.matched === 'preset100_search'
        ? { title: '正在載入預製古風水彩插圖…', sub: '已配對「' + resolved.displayName + '」' }
        : resolved.matched === 'preset'
          ? { title: '正在載入課堂古風插圖…', sub: '已認得這件課堂信物，馬上就好' }
          : { title: '正在載入課堂預設插圖…', sub: '使用預設插圖' };
  setGiftIllustrationLoading(true, loading);
  state.itemCustomName = resolved.userLabel;
  state.itemDisplayName = resolved.displayName;
  state.giftMatchNote = resolved.note || '';
  state.giftMatchKind = resolved.matched || '';
  state.itemPick = resolved.itemKey === 'custom' ? 'custom' : resolved.itemKey;
  state.itemChosen = resolved.itemKey;
  state.artUrl = resolved.art;
  state.customArt = resolved.art;
  await preloadGiftImage(resolved.art, 8000);
  setGiftIllustrationLoading(false);
  renderItems();
  renderItemInfo();
  syncGiftStepNav();
  return { ok: true, art: resolved.art, matched: resolved.matched, note: resolved.note };
}

/** 呼叫 AI 插圖；失敗或 feature flag 關閉時回傳 null（呼叫端用 makeCustomArt） */
async function requestItemIllustration(itemName) {
  const auth = classroomAiAuth();
  if (!auth) return null;
  try {
    // Must outlive server OpenRouter timeout (~55s) + persist download, but never hang forever.
    const { ok, status, data } = await classroomFetchJson('/api/ai/item-illustration', {
      method: 'POST',
      timeoutMs: 75000,
      body: {
        sessionId: auth.sessionId,
        studentId: auth.displayId,
        itemName,
        style: 'guofeng_watercolor_picturebook',
      },
    });
    if (status === 429) {
      toast('本堂課插圖生成次數已用完，改用課堂插圖');
      return null;
    }
    if (status === 504 || data.error === 'ai_timeout') return null;
    if (status === 403 || status === 401) return null;
    if (!ok || data.fallback || !data.imageUrl) return null;
    return data.imageUrl;
  } catch (_) {
    return null;
  }
}

/** 呼叫 AI 七言；失敗時回傳 null（呼叫端用 genPoemLines） */
async function requestQuatrainLines() {
  const auth = classroomAiAuth();
  if (!auth) return null;
  const item = chosenItem();
  const message = (state.cardOriginal || ($('#cardText') && $('#cardText').value) || '').trim();
  const itemName = item && item.name ? item.name : (state.itemCustomName || '');
  if (!message || !itemName) return null;
  try {
    const { ok, status, data } = await classroomFetchJson('/api/ai/quatrain', {
      method: 'POST',
      body: {
        message,
        itemName,
        toName: ($('#cardTo') && $('#cardTo').value) || '',
        reference: '送元二使安西',
      },
    });
    if (status === 429) {
      toast('本堂課詩句生成次數已用完，改用模板詩');
      return null;
    }
    if (!ok || data.fallback || !Array.isArray(data.lines) || data.lines.length < 4) return null;
    if (Array.isArray(data.keywords)) state.poemKeys = data.keywords;
    return data.lines.slice(0, 4);
  } catch (_) {
    return null;
  }
}

async function submitGiftCardToServer(payload) {
  const auth = classroomSessionAuth();
  if (!auth || auth.role !== 'student') return { skipped: true };
  const { ok, status, data } = await classroomFetchJson(
    '/api/sessions/' + encodeURIComponent(auth.sessionId) + '/gift-cards',
    { method: 'POST', body: payload },
  );
  return { ok, status, data };
}

$all('[data-tab]').forEach(b => b.addEventListener('click', () => {
  if (window.__CLASSROOM_ROLE__ === 'student') return;
  goPanel(Number(b.dataset.tab));
  window.scrollTo({ top: 0, behavior: 'smooth' });
}));

/* ============ 贈言關背景音樂 ·《陽關三疊》古琴曲 ============ */
(function () {
  const aud = document.getElementById('bgmAud');
  const btn = document.getElementById('bgmBtn');
  const icon = document.getElementById('bgmIcon');
  const vol = document.getElementById('bgmVol');
  if (!aud || !btn) return;

  aud.volume = Math.min(1, Math.max(0, Number(vol.value) / 100));

  function setUI(playing) {
    btn.textContent = playing ? '⏸ 暫停' : '▶ 播放';
    btn.setAttribute('aria-pressed', String(playing));
    icon.classList.toggle('playing', playing);
    icon.textContent = playing ? '🎶' : '🎵';
  }
  function playBgm() {
    const p = aud.play();
    if (p && typeof p.then === 'function') {
      p.then(() => setUI(true)).catch(() => {
        /* 瀏覽器自動播放策略阻擋時，記住意願，等使用者首次操作頁面再補播 */
        setUI(false);
        aud._wantPlay = true;
      });
    } else { setUI(true); }
  }
  function pauseBgm() { aud.pause(); aud._wantPlay = false; setUI(false); }

  /* 進入第 7 關（索引 6＝贈言創作）才播放；離開即暫停（同步課堂學生裝置不播） */
  window.handleBgm = function (panelIndex) {
    if (window.__CLASSROOM_ROLE__ === 'student') {
      aud._wantPlay = false;
      pauseBgm();
      return;
    }
    if (panelIndex === 6) {
      aud._wantPlay = true;
      playBgm();
    } else {
      pauseBgm();
    }
  };

  btn.addEventListener('click', () => {
    if (aud.paused) { aud._wantPlay = true; playBgm(); }
    else { pauseBgm(); }
  });
  aud.addEventListener('play', () => setUI(true));
  aud.addEventListener('pause', () => setUI(false));
  aud.addEventListener('ended', () => setUI(false));
  vol.addEventListener('input', () => {
    aud.volume = Math.min(1, Math.max(0, Number(vol.value) / 100));
  });

  /* 首次互動後，若仍在贈言關且之前想播而被瀏覽器擋下，補一次播放 */
  ['pointerdown', 'keydown', 'touchstart'].forEach(ev =>
    document.addEventListener(ev, function once() {
      if (window.__CLASSROOM_ROLE__ === 'student') return;
      if (aud._wantPlay && aud.paused && state && state.panel === 6) playBgm();
    }, { once: true })
  );
})();

/* ============ 共享牆 ============ */
/** 關卡一（panel 0）只顯示想一想；關卡七贈言（panel 6）只顯示贈言卡；其餘關卡顯示全部 */
function wallFilterTypeForPanel(panel) {
  if (panel === 0) return 'ask';
  if (panel === 6) return 'card';
  return null;
}
function wallItemsForCurrentPanel() {
  const filter = wallFilterTypeForPanel(state.panel);
  if (!filter) return state.wall.slice();
  return state.wall.filter(it => it.type === filter);
}
function syncWallScopeCopy() {
  const el = $('#wallHint');
  if (!el) return;
  if (state.panel === 0) {
    el.textContent = '本關只顯示「想一想」：同學的心情分享會貼在這裡。';
  } else if (state.panel === 6) {
    el.textContent = '本關只顯示「贈言卡」：同學提交的離別贈言會貼在這裡。';
  } else {
    el.textContent = '同學的提問與贈言卡都會貼在這裡，互相點讚、留言。';
  }
}
function renderWall() {
  const box = $('#wallBox');
  if (!box) return;
  box.innerHTML = '';
  const items = wallItemsForCurrentPanel();
  const countEl = $('#wallCount');
  if (countEl) countEl.textContent = '共 ' + items.length + ' 則';
  const wallEmpty = $('#wallEmpty');
  if (wallEmpty) wallEmpty.classList.toggle('hidden', items.length > 0);
  items.slice().reverse().forEach((it, idx) => {
    const d = document.createElement('div');
    d.className = 'wall-item p-4 wall-item-' + (idx === 0 ? 'new' : 'old');
    if (idx === 0) d.classList.add('new-in');
    const head = it.type === 'ask'
      ? '<span class="chip px-2.5 py-0.5 text-[16px] chip-sel">想一想</span>'
      : '<span class="chip px-2.5 py-0.5 text-[16px] chip-sel">贈言卡</span>';
  const likeRow = wallLikeRowHtml(it);
    d.innerHTML =
      '<div class="flex items-center justify-between gap-2">' + head +
      '<span class="text-[16px] text-[#8a7a62]">' + it.time + '</span></div>' +
      '<div class="mt-2.5">' + it.html + '</div>' +
      likeRow;
    box.appendChild(d);
  });
}
function canStudentLikeWallEntry(it) {
  if (!it || !it.responseId) return false;
  if (window.__CLASSROOM_ROLE__ !== 'student') return false;
  if (!document.body.classList.contains('classroom-synced')) return false;
  const me = window.__CLASSROOM_DISPLAY_ID__;
  if (!me || !it.displayId || it.displayId === me) return false;
  return true;
}
function wallLikeRowHtml(it) {
  if (!it.responseId) return '';
  const count = Number(it.likeCount) || 0;
  const canLike = canStudentLikeWallEntry(it);
  const onClass = it.likedByMe ? ' wall-like-on' : '';
  const label = it.likedByMe ? '已讚' : '點讚';
  if (canLike) {
    return '<div class="mt-3 flex items-center gap-2">' +
      '<button type="button" class="wall-like-btn' + onClass + '" data-wall-like="' + esc(it.responseId) + '" aria-pressed="' + (it.likedByMe ? 'true' : 'false') + '">' +
        '<span class="wall-like-icon" aria-hidden="true">♥</span> ' + label +
        ' <span class="wall-like-count">' + count + '</span>' +
      '</button></div>';
  }
  const hot = count > 0 ? ' wall-like-readonly-hot' : '';
  return '<div class="mt-3 flex items-center gap-2">' +
    '<span class="wall-like-readonly' + hot + '" title="點讚數">' +
      '<span class="wall-like-icon" aria-hidden="true">♥</span> ' + count +
    '</span></div>';
}
function addWallEntry(entry) {
  state.wall.push({
    type: entry.type,
    html: entry.html,
    time: entry.time,
    responseId: entry.responseId || '',
    displayId: entry.displayId || '',
    likeCount: Number(entry.likeCount) || 0,
    likedByMe: !!entry.likedByMe,
  });
  renderWall();
}
function wallHtmlBody(innerHtml, displayId) {
  if (displayId) {
    return '<span class="wall-student-id font-bold text-[#b3402f]">[' + esc(displayId) + ']</span> ' + innerHtml;
  }
  return innerHtml;
}
function classroomWallLike(responseId) {
  const bridge = window.__classroomBridge;
  if (!bridge || typeof bridge.onWallLike !== 'function') return;
  const entry = state.wall.find((w) => w.responseId === responseId);
  if (entry && canStudentLikeWallEntry(entry)) {
    const wasLiked = !!entry.likedByMe;
    entry.likedByMe = !wasLiked;
    entry.likeCount = Math.max(0, (Number(entry.likeCount) || 0) + (entry.likedByMe ? 1 : -1));
    renderWall();
  }
  bridge.onWallLike(responseId);
}
window.classroomApplyWallLikeUpdate = function (payload) {
  if (!payload || !payload.responseId) return;
  const me = window.__CLASSROOM_DISPLAY_ID__;
  let touched = false;
  for (const w of state.wall) {
    if (w.responseId !== payload.responseId) continue;
    w.likeCount = Number(payload.likeCount) || 0;
    if (me && payload.actorDisplayId === me && typeof payload.likedByMe === 'boolean') {
      w.likedByMe = payload.likedByMe;
    }
    touched = true;
  }
  if (touched) renderWall();
};
function formatWallTime(createdAtIso) {
  const d = createdAtIso ? new Date(createdAtIso) : new Date();
  if (Number.isNaN(d.getTime())) {
    const now = new Date();
    return String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
  }
  return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
}

function pushWallRemote(type, html, displayId, createdAtIso, meta) {
  meta = meta || {};
  addWallEntry({
    type,
    html: wallHtmlBody(html, displayId),
    time: formatWallTime(createdAtIso),
    responseId: meta.responseId || '',
    displayId: displayId || '',
    likeCount: meta.likeCount || 0,
    likedByMe: !!meta.likedByMe,
  });
}

function pushWall(type, html) {
  const sid = window.__CLASSROOM_DISPLAY_ID__;
  pushWallRemote(type, html, sid || '', null, {});
}

const wallSeenResponseIds = new Set();

function classroomAppendResponseToWall(item) {
  if (!item || !item.id || wallSeenResponseIds.has(item.id)) return;
  const p = item.payload || {};
  let html = '';
  let wallType = '';
  if (item.type === 'ask') {
    const v = String(p.moodText || p.text || '').trim();
    if (!v) return;
    html = '<p class="text-[22px] leading-relaxed">我的心情：' + esc(v) + '</p>';
    wallType = 'ask';
  } else if (item.type === 'gift_card') {
    wallType = 'card';
    html = p.htmlSnapshot
      ? String(p.htmlSnapshot)
      : '<p class="text-[22px] leading-relaxed">' + esc(String(p.message || p.toName || '贈言卡')) + '</p>';
  } else {
    return;
  }
  wallSeenResponseIds.add(item.id);
  pushWallRemote(wallType, html, item.displayId || '', item.createdAt, {
    responseId: item.id,
    likeCount: item.likeCount,
    likedByMe: item.likedByMe,
  });
  if (window.__CLASSROOM_ROLE__ === 'teacher' && item.type === 'ask') {
    const wall = document.getElementById('classroom-wall');
    if (wall) wall.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
}

window.classroomAppendResponseToWall = classroomAppendResponseToWall;
window.classroomSyncResponsesToWall = function (list) {
  wallSeenResponseIds.clear();
  state.wall = [];
  renderWall();
  (list || []).forEach((item) => classroomAppendResponseToWall(item));
};
$('#btnWallClear').addEventListener('click', () => {
  if (!state.wall.length) { toast('共享牆已經是空的'); return; }
  state.wall = [];
  wallSeenResponseIds.clear();
  renderWall();
  toast('共享牆已清空');
});
const wallBoxEl = $('#wallBox');
if (wallBoxEl && !window.__wallLikeBound) {
  window.__wallLikeBound = true;
  wallBoxEl.addEventListener('click', (ev) => {
    const btn = ev.target && ev.target.closest ? ev.target.closest('[data-wall-like]') : null;
    if (!btn) return;
    ev.preventDefault();
    const id = btn.getAttribute('data-wall-like');
    if (!id) return;
    const entry = state.wall.find(w => w.responseId === id);
    if (!entry || !canStudentLikeWallEntry(entry)) return;
    classroomWallLike(id);
  });
}

/* ============================================================
   關卡一 · 數字人
============================================================ */
const AVATAR_LINES = [
  '同學們，你們好！我是王維。',
  '一千多年前的一個清晨，雨後的渭城，我要送摯友元二遠赴安西。',
  '那一別，山長水遠，不知何年再見……',
  '你想聽聽我們的故事嗎？'
];
const AVATAR_ASK = '在聽我們的故事之前，我想先問問你——你有沒有送過親人、朋友離開？當時你的心情是怎樣的？請用一個情緒詞形容你當時的心情。';
const AVATAR_CURSOR = '<span class="text-[#b3402f]">▏</span>';
const AVATAR_TYPE_MS = 62;

let avatarLines = [];        // 已完成的台詞（HTML 片段）
let avatarTyping = null;     // 正在逐字顯示的台詞
let avatarRunId = 0;         // 播放序號，重播時作廢舊流程
let avatarRunning = false;   // 是否正在播放
let avatarAskShown = false;

const AVATAR_BTNS = ['btnAvatarTalk', 'btnAvatarReplay', 'btnAvatarStory'];
const avatarSleep = ms => new Promise(r => setTimeout(r, ms));

function avatarRender() {
  const el = $('#avatarSay');
  if (!el) return;
  let h = avatarLines.join('<br>');
  if (avatarTyping) {
    const part = avatarTyping.text.slice(0, avatarTyping.ci);
    h += (h ? '<br>' : '') + part + AVATAR_CURSOR;
  }
  el.innerHTML = h;
}
function avatarIdle() {
  const el = $('#avatarSay');
  if (el && !avatarLines.length && !avatarTyping) {
    el.innerHTML = '<span class="text-[#8a7a62]">點擊「▶ 聆聽王維講述」，聽王維從渭城雨後說起……</span>';
  }
}
function avatarSetBusy(on) {
  avatarRunning = on;
  AVATAR_BTNS.forEach(id => { const b = $('#' + id); if (b) b.disabled = on; });
}
function avatarShowStoryBtn() { const w = $('#avatarStoryWrap'); if (w) w.classList.remove('hidden'); }
function avatarHideStoryBtn() { const w = $('#avatarStoryWrap'); if (w) w.classList.add('hidden'); }
function avatarHideTalkBtn() {
  const b = $('#btnAvatarTalk');
  if (b) b.classList.add('hidden');
}
function avatarShowTalkBtn() {
  const b = $('#btnAvatarTalk');
  if (b) b.classList.remove('hidden');
}
function avatarStopVideos() {
  ['avatarVideo', 'avatarVideo2'].forEach(id => {
    const v = $('#' + id);
    if (v) { try { v.pause(); v.currentTime = 0; } catch (e) {} }
  });
}
/* 兩段影像共用同一個頭像框：seg=1 顯示第一段、seg=2 顯示第二段（人物表情動作） */
function avatarShowSegment(seg) {
  const v1 = $('#avatarVideo'), v2 = $('#avatarVideo2');
  if (!v1 || !v2) return;
  if (seg === 2) {
    v1.style.opacity = '0';
    v2.style.opacity = '1';
  } else {
    v1.style.opacity = '1';
    v2.style.opacity = '0';
  }
}
function avatarPlayVideo(id) {
  const v = $('#' + id);
  if (!v) return null;
  try { v.currentTime = 0; v.muted = false; v.volume = 1; } catch (e) {}
  const p = v.play();
  if (p && p.catch) p.catch(() => { toast('若影片未出聲，請再點一次或檢查裝置音量'); });
  return v;
}
function avatarTypeLine(text, runId, cls) {
  return new Promise(resolve => {
    avatarTyping = { text: text, ci: 0 };
    avatarRender();
    const step = () => {
      if (runId !== avatarRunId) return;
      avatarTyping.ci++;
      avatarRender();
      if (avatarTyping.ci <= text.length) {
        setTimeout(step, AVATAR_TYPE_MS);
      } else {
        avatarLines.push(cls ? '<span class="' + cls + '">' + text + '</span>' : text);
        avatarTyping = null;
        avatarRender();
        resolve();
      }
    };
    setTimeout(step, AVATAR_TYPE_MS);
  });
}
async function avatarTypeLines(texts, runId) {
  for (let i = 0; i < texts.length; i++) {
    await avatarTypeLine(texts[i], runId, null);
    if (runId !== avatarRunId) return;
    await avatarSleep(340);
    if (runId !== avatarRunId) return;
  }
}
function avatarWaitVideoEnd(v, runId, maxMs) {
  return new Promise(resolve => {
    if (!v) { resolve(); return; }
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      clearTimeout(guard);
      v.removeEventListener('ended', finish);
      resolve();
    };
    v.addEventListener('ended', finish);
    const guard = setTimeout(finish, maxMs || 20000);
  });
}
/* 第二段：提問（沿用同一對話框） */
async function avatarRunAsk(runId) {
  avatarShowSegment(2);
  const v2 = avatarPlayVideo('avatarVideo2');
  await avatarTypeLines([AVATAR_ASK], runId);
  avatarAskShown = true;
  if (runId !== avatarRunId) return;
  await avatarWaitVideoEnd(v2, runId);
}
/* 第一段：原聲影片 + 逐句顯示；播完浮現「想聽聽你們的故事」按鈕 */
async function avatarPlayAll() {
  if (avatarRunning) { toast('王維正在講述，請稍候……'); return; }
  const runId = ++avatarRunId;
  avatarSetBusy(true);
  avatarLines = []; avatarTyping = null;
  avatarAskShown = false;
  avatarHideStoryBtn();
  avatarStopVideos();
  avatarShowSegment(1);
  avatarRender();
  try {
    // ① 第一段：逐句顯示，同時播放第一段數字人影片（原聲）
    const v1 = avatarPlayVideo('avatarVideo');
    await avatarTypeLines(AVATAR_LINES, runId);
    if (runId !== avatarRunId) return;
    await avatarWaitVideoEnd(v1, runId);
    if (runId !== avatarRunId) return;
    // ② 第一段播完，浮現「想聽聽你們的故事」按鈕（按了才說第二段）
    avatarShowStoryBtn();
    avatarHideTalkBtn();
    addScore(2, '情境投入 +2 ★');
  } finally {
    if (runId === avatarRunId) { avatarStopVideos(); avatarSetBusy(false); }
  }
}
const btnNextStep = $('#btnNextStep');
if (btnNextStep) btnNextStep.addEventListener('click', classroomGoNextStep);
const btnAvatarTalk = $('#btnAvatarTalk');
if (btnAvatarTalk) btnAvatarTalk.addEventListener('click', avatarPlayAll);
$('#btnAvatarReplay').addEventListener('click', () => { toast('王維重新登場'); avatarPlayAll(); });
const btnAvatarVoice = $('#btnAvatarVoice');
if (btnAvatarVoice) {
  btnAvatarVoice.addEventListener('click', () => {
    if (avatarRunning) { toast('王維正在講述，請稍候……'); return; }
    ++avatarRunId;
    avatarStopVideos();
    avatarTyping = null;
    avatarAskShown = true;
    avatarLines = AVATAR_LINES.concat([AVATAR_ASK]);
    avatarRender();
    toast('已顯示兩段全段台詞');
  });
}
const btnAvatarStory = $('#btnAvatarStory');
if (btnAvatarStory) {
  btnAvatarStory.addEventListener('click', async () => {
    if (avatarRunning) { toast('王維正在講述，請稍候……'); return; }
    const runId = ++avatarRunId;
    avatarSetBusy(true);
    try {
      if (avatarAskShown) {
        avatarShowSegment(2);
        const v2 = avatarPlayVideo('avatarVideo2');
        toast('王維再問你一次');
        await avatarWaitVideoEnd(v2, runId);
      } else {
        await avatarRunAsk(runId);
      }
      if (runId === avatarRunId) avatarHideStoryBtn();
    } finally {
      if (runId === avatarRunId) { avatarStopVideos(); avatarSetBusy(false); }
    }
  });
}

const btnTeacherReleaseAsk = $('#btnTeacherReleaseAsk');
if (btnTeacherReleaseAsk) {
  btnTeacherReleaseAsk.addEventListener('click', () => {
    if (window.__CLASSROOM_ROLE__ !== 'teacher') return;
    const bridge = window.__classroomBridge;
    if (!bridge || typeof bridge.onReleaseAsk !== 'function') return;
    if (bridge.askReleased) {
      toast('已開放學生作答');
      return;
    }
    bridge.onReleaseAsk();
    toast('已開放學生作答，學生 iPad 可填寫並提交');
  });
}

$('#btnAsk').addEventListener('click', () => {
  if (!classroomRequireGate('ask')) return;
  const el = $('#askInput');
  const v = el.value.trim();
  if (!v) { toast('請先寫下你當時的心情或經歷'); el.focus(); return; }
  if (window.__CLASSROOM_ROLE__ !== 'student') {
    pushWall('ask', '<p class="text-[22px] leading-relaxed">我的心情：' + esc(v) + '</p>');
  }
  classroomEmitResponse('ask', { moodText: v }, 0);
  el.value = '';
  addScore(1, '說出心情！+1 ★');
});
$('#askInput').addEventListener('keydown', e => { if (e.key === 'Enter') $('#btnAsk').click(); });
function esc(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/* ============================================================
   關卡二 · 朗讀
============================================================ */
const POEM_LINES = ['渭城朝雨裛輕塵', '客舍青青柳色新', '勸君更盡一杯酒', '西出陽關無故人'];
const POEM_SPEAK = ['渭城朝雨意輕塵', '客舍青青柳色新', '勸君更盡一杯酒', '西出陽關無故人'];
function clearSpeaking() { $all('.poem-line').forEach(p => p.classList.remove('is-speaking')); }
/* ===== AI 數字人 · 王維逐句朗讀 ===== */
const DM_SRC = [
  '/legacy/assets/js-001-cf4a037c1f1a.mp4',
  '/legacy/assets/js-002-c0f44baaf01f.mp4',
  '/legacy/assets/js-003-ae6136531433.mp4',
  '/legacy/assets/js-004-30e7aaf184ba.mp4'
];
let dmSeq = false, dmIdx = -1;
function dmVideoEl() { return document.getElementById('dmVideo'); }
function dmSetIdle(txt) { const el = document.getElementById('dmIdle'); if (el) el.textContent = txt; }
function classroomStudentReciteLocked() {
  return window.__CLASSROOM_ROLE__ === 'student' && document.body.classList.contains('classroom-synced');
}
function dmStop(all) {
  const v = dmVideoEl();
  dmSeq = false;
  if (v) {
    try { v.pause(); } catch (e) {}
    if (all) { v.removeAttribute('src'); try { v.load(); } catch (e) {} }
  }
  clearSpeaking();
  const st = document.getElementById('dmStage'); if (st) st.classList.remove('talking');
  const now = document.getElementById('dmNow'); if (now) now.textContent = '按右邊的詩句，聽王維為你讀那一句';
  dmSetIdle('AI 數字人 · 王維');
  stopSpeak();
}
function dmPlay(i, seq) {
  if (classroomStudentReciteLocked()) {
    toast('全詩朗讀由老師示範，請看大屏幕跟隨課堂');
    return;
  }
  clearSpeaking();
  const line = document.querySelector('.poem-line[data-line="' + i + '"]');
  if (line) line.classList.add('is-speaking');
  dmIdx = i; dmSeq = !!seq;
  const st = document.getElementById('dmStage'); if (st) st.classList.add('talking');
  const now = document.getElementById('dmNow'); if (now) now.textContent = '正在朗讀：' + POEM_LINES[i];
  dmSetIdle('朗讀中…');
  const v = dmVideoEl();
  if (!v) { speak(POEM_SPEAK[i]); return; }
  try {
    v.src = DM_SRC[i];
    v.currentTime = 0;
    v.muted = false;
    const pr = v.play();
    if (pr && pr.catch) pr.catch(() => { speak(POEM_SPEAK[i]); });
  } catch (e) { speak(POEM_SPEAK[i]); }
}
(function () {
  const v = dmVideoEl();
  if (!v) return;
  v.addEventListener('ended', () => {
    if (dmSeq && dmIdx < 3) { dmPlay(dmIdx + 1, true); return; }
    dmStop(false);
  });
})();
$all('.poem-line').forEach(p => p.addEventListener('click', () => { dmPlay(Number(p.dataset.line), false); }));
if ($('#btnReadAll')) {
  $('#btnReadAll').addEventListener('click', () => {
    if (classroomStudentReciteLocked()) {
      toast('全詩朗讀由老師示範，請看大屏幕跟隨課堂');
      return;
    }
    addScore(1, '全詩範讀 +1 ★');
    dmPlay(0, true);
  });
}
if ($('#btnStopRead')) {
  $('#btnStopRead').addEventListener('click', () => {
    if (classroomStudentReciteLocked()) return;
    dmStop(true);
    toast('已停止朗讀');
  });
}

/* ============================================================
   關卡三 · 看圖配詩
============================================================ */
const LINE_META = [
  { text: '渭城朝雨裛輕塵', mean: '清晨的雨，潤濕了渭城的飛塵。' },
  { text: '客舍青青柳色新', mean: '客舍旁青青柳色，格外清新。' },
  { text: '勸君更盡一杯酒', mean: '勸你再喝完這最後一杯酒。' },
  { text: '西出陽關無故人', mean: '向西出了陽關，就再沒有老朋友了。' }
];
const SCENES = [
  { id: 2, name: '舉杯勸酒', img: 'https://gips1.baidu.com/it/u=497563624,1938710013&fm=3174&app=3174&f=JPEG&wm=1,baiduai3,0,0,13,9&wmo=5,5?w=1280&h=720', vid: 'https://skillagent.bj.bcebos.com/sandbox_exports/20261209/4214345_287479803_video_1796812749851.mp4' },
  { id: 0, name: '渭城朝雨', img: 'https://gips1.baidu.com/it/u=1972746175,2206686811&fm=3174&app=3174&f=JPEG&wm=1,baiduai3,0,0,13,9&wmo=5,5?w=1280&h=720', vid: 'https://skillagent.bj.bcebos.com/sandbox_exports/20261209/5911906_287479801_video_1796812749664.mp4' },
  { id: 3, name: '西出陽關', img: 'https://gips0.baidu.com/it/u=1990468569,1006742390&fm=3174&app=3174&f=JPEG&wm=1,baiduai3,0,0,13,9&wmo=5,5?w=1280&h=720', vid: 'https://skillagent.bj.bcebos.com/sandbox_exports/20261209/a810ca3_287479800_video_1796812749621.mp4' },
  { id: 1, name: '客舍柳色', img: 'https://gips2.baidu.com/it/u=1742995282,1533200180&fm=3174&app=3174&f=JPEG&wm=1,baiduai3,0,0,13,9&wmo=5,5?w=1280&h=720', vid: 'https://skillagent.bj.bcebos.com/sandbox_exports/20261209/48afc95_287479802_video_1796812754911.mp4' }
];
/* 看圖配詩 */
function updateSceneBadges() {
  const g = $('#sceneGrid');
  SCENES.forEach((s, idx) => {
    const btn = g.children[idx];
    if (!btn) return;
    const box = btn.firstElementChild;
    if (!box) return;
    const used = Object.values(state.matched).includes(s.id);
    let badge = box.querySelector('.scene-tick');
    if (used && !badge) {
      badge = document.createElement('span');
      badge.className = 'scene-tick absolute top-2 right-2 w-8 h-8 rounded-full bg-[#3f7a63] text-white flex items-center justify-center text-[20px] font-bold';
      badge.textContent = '✓';
      box.appendChild(badge);
    } else if (!used && badge) {
      badge.remove();
    }
  });
}
function renderScenes() {
  const g = $('#sceneGrid');
  if (g.children.length !== SCENES.length) {
    g.innerHTML = '';
    SCENES.forEach(s => {
      const d = document.createElement('button');
      d.className = 'opt p-2.5 overflow-hidden';
      const media = s.vid
        ? '<video src="' + s.vid + '" poster="' + s.img + '" autoplay loop muted playsinline preload="metadata" class="w-full h-auto max-h-[280px] object-contain"></video>'
        : '<img src="' + s.img + '" alt="' + s.name + '" class="w-full h-auto max-h-[280px] object-contain">';
      d.innerHTML = '<div class="relative rounded-lg overflow-hidden bg-[#f4eee1]">' + media + '</div>';
      d.addEventListener('click', () => {
        if (!classroomRequireGate('match')) return;
        state.pickedScene = s.id;
        toast('已選定一幅畫面，請點選對應的詩句');
        $all('#matchLines button').forEach(b => b.classList.remove('is-picked'));
      });
      g.appendChild(d);
    });
  }
  updateSceneBadges();
}
function renderMatchLines() {
  const box = $('#matchLines');
  box.innerHTML = '';
  LINE_META.forEach((l, i) => {
    const d = document.createElement('button');
    const m = state.matched[i];
    const ok = m === i;
    d.className = 'opt px-4 py-3 flex items-center justify-between gap-3' + (m !== undefined ? (ok ? ' correct' : ' wrong') : '');
    d.innerHTML =
      '<span class="display text-[25px] tracking-[.06em]">' + l.text + '</span>' +
      '<span class="text-[18px] shrink-0 ' + (m === undefined ? 'text-[#8a7a62]' : ok ? 'text-[#3f7a63]' : 'text-[#b3402f]') + '">' +
      (m === undefined ? '待配對' : (ok ? '✓ ' + SCENES[m].name : '再想想')) + '</span>';
    d.addEventListener('click', () => {
      if (!classroomRequireGate('match')) return;
      if (state.pickedScene === null) { toast('請先點選上方一個畫面'); return; }
      state.matched[i] = state.pickedScene;
      state.pickedScene = null;
      renderScenes(); renderMatchLines(); tallyMatch();
    });
    box.appendChild(d);
  });
}
let matchResponseSent = false;
function tallyMatch() {
  const done = Object.keys(state.matched).length;
  $('#matchHint').textContent = '配對 ' + done + ' / 4';
  if (done < 4) return;
  const right = LINE_META.filter((_, i) => state.matched[i] === i).length;
  if (!matchResponseSent && right >= 0) {
    matchResponseSent = true;
    classroomEmitResponse('match', { correctCount: right, complete: right === 4 }, 4);
  }
  const fb = $('#matchFb');
  fb.classList.remove('hidden');
  if (right === 4) {
    fb.innerHTML = '<p class="font-bold text-[#3f7a63]">四幅畫面全部配對正確！</p>' +
      '<p class="mt-2">雨後渭城的柳色 → 「渭城朝雨」；旅舍旁的柳樹 → 「客舍青青」；舉杯相勸 → 「勸君更盡」；關外遠行 → 「西出陽關」。</p>';
    addScore(4, '看圖配詩過關 +4 ★');
  } else {
    fb.innerHTML = '<p class="font-bold text-[#b3402f]">配對了 ' + right + ' / 4 組。</p>' +
      '<p class="mt-2">紅色標示的是需要再想一想的組合，可對照詩句中的關鍵詞（雨／柳／酒／關）重配一次。</p>';
  }
  fb.classList.remove('hidden');
  renderComic();
}
/* 看圖配詩完成後 · 四格漫畫（2×2 田字格：四幅畫面依詩句順序 + 圖下對句） */
function renderComic() {
  const wrap = $('#comicWrap'), g = $('#comicGrid');
  if (!wrap || !g) return;
  g.innerHTML = '';
  LINE_META.forEach((l, i) => {
    const s = SCENES.find(x => x.id === i) || {};
    const cell = document.createElement('div');
    cell.className = 'comic-cell';
    cell.innerHTML =
      '<span class="comic-no">' + (i + 1) + '</span>' +
      '<div class="comic-pic">' + (s.img ? '<img src="' + s.img + '" alt="' + esc(l.text) + '">' : '') + '</div>' +
      '<div class="comic-cap">' +
        '<p class="comic-verse">' + l.text + '</p>' +
        '<p class="comic-mean">' + l.mean + '</p>' +
      '</div>';
    g.appendChild(cell);
  });
  wrap.classList.remove('hidden');
}
/* ============================================================
   關卡四 · 字詞闖關
============================================================ */
/* 詩句內可點擊的字詞（依原詩順序排列） */
const POEM_TOKENS = [
  [{ k: 'weicheng' }, { k: 'zhaoyu' }, { k: 'yiqingchen' }, { s: '，' }],
  [{ k: 'keshe' }, { k: 'qingqing' }, { k: 'liuse' }, { s: '。' }],
  [{ k: 'quanjun' }, { k: 'gengjin' }, { k: 'yibei' }, { s: '，' }],
  [{ s: '西' }, { s: '出' }, { k: 'yangguan' }, { s: '無' }, { k: 'guren' }, { s: '。' }]
];
const WORD_INFO = {
  weicheng: { w: '渭城', py: 'wèi chéng', m: '渭水北岸的城，是唐人送別西行者的地方。', img: 'https://gips1.baidu.com/it/u=1311030874,1319562394&fm=3174&app=3174&f=JPEG&wm=1,baiduai3,0,0,13,9&wmo=5,5?w=1024&h=1024' },
  zhaoyu: { w: '朝雨', py: 'zhāo yǔ', m: '早晨下的雨；「朝」讀 zhāo，指早晨。', img: 'https://gips0.baidu.com/it/u=380536067,741652579&fm=3174&app=3174&f=JPEG&wm=1,baiduai3,0,0,13,9&wmo=5,5?w=1024&h=1024' },
  yiqingchen: { w: '裛輕塵', py: 'yì qīng chén', m: '朝雨沾濕了路上的輕塵；「裛」通「浥」，沾濕、潤濕。', img: 'https://gips3.baidu.com/it/u=1935094492,3636308016&fm=3174&app=3174&f=JPEG&wm=1,baiduai3,0,0,13,9&wmo=5,5?w=1024&h=1024', compare: [{ img: 'https://gips3.baidu.com/it/u=2630195990,1847627260&fm=3174&app=3174&f=JPEG&wm=1,baiduai3,0,0,13,9&wmo=5,5?w=1024&h=1024', cap: '輕塵 · 未下雨，細塵飛揚' }, { img: 'https://gips3.baidu.com/it/u=1935094492,3636308016&fm=3174&app=3174&f=JPEG&wm=1,baiduai3,0,0,13,9&wmo=5,5?w=1024&h=1024', cap: '裛輕塵 · 朝雨過後，塵土伏貼' }] },
  keshe: { w: '客舍', py: 'kè shè', m: '供旅客投宿的地方，即客棧；「舍」讀 shè。', img: 'https://gips2.baidu.com/it/u=3290674347,2136703468&fm=3174&app=3174&f=JPEG&wm=1,baiduai3,0,0,13,9&wmo=5,5?w=1024&h=1024' },
  qingqing: { w: '青青', py: 'qīng qīng', m: '形容雨後草木、柳色翠綠茂盛。', img: 'https://gips0.baidu.com/it/u=283762587,1903362958&fm=3174&app=3174&f=JPEG&wm=1,baiduai3,0,0,13,9&wmo=5,5?w=1024&h=1024' },
  liuse: { w: '柳色新', py: 'liǔ sè xīn', m: '柳葉經朝雨洗刷後翠綠清新。', img: 'https://gips0.baidu.com/it/u=172067773,444112341&fm=3174&app=3174&f=JPEG&wm=1,baiduai3,0,0,13,9&wmo=5,5?w=1024&h=1024', compare: [{ img: 'https://gips3.baidu.com/it/u=3593801994,479651935&fm=3174&app=3174&f=JPEG&wm=1,baiduai3,0,0,13,9&wmo=5,5?w=1024&h=1024', cap: '下雨前 · 柳葉蒙塵暗淡' }, { img: 'https://gips0.baidu.com/it/u=172067773,444112341&fm=3174&app=3174&f=JPEG&wm=1,baiduai3,0,0,13,9&wmo=5,5?w=1024&h=1024', cap: '下雨後 · 柳色青青' }] },
  quanjun: { w: '勸君', py: 'quàn jūn', m: '勸您；「君」是對友人的敬稱。', img: 'https://gips2.baidu.com/it/u=3332615044,1666796408&fm=3174&app=3174&f=JPEG&wm=1,baiduai3,0,0,13,9&wmo=5,5?w=1024&h=1024' },
  gengjin: { w: '更盡', py: 'gèng jìn', m: '再喝完；「更」是再，「盡」是喝完。', img: 'https://gips2.baidu.com/it/u=3332615044,1666796408&fm=3174&app=3174&f=JPEG&wm=1,baiduai3,0,0,13,9&wmo=5,5?w=1024&h=1024' },
  yibei: { w: '一杯酒', py: 'yì bēi jiǔ', m: '臨別敬的一杯酒，寄託依依不捨之情；「一」此處讀 yì。', img: 'https://gips3.baidu.com/it/u=3126944281,2918423672&fm=3174&app=3174&f=JPEG&wm=1,baiduai3,0,0,13,9&wmo=5,5?w=1024&h=1024' },
  yangguan: { w: '陽關', py: 'yáng guān', m: '今甘肅敦煌西南，古代出塞的要道。', img: 'https://gips1.baidu.com/it/u=2190372180,2554769677&fm=3174&app=3174&f=JPEG&wm=1,baiduai3,0,0,13,9&wmo=5,5?w=1024&h=1024' },
  guren: { w: '故人', py: 'gù rén', m: '老朋友，指元二在關外的舊交。', img: 'https://gips0.baidu.com/it/u=2871778979,75672375&fm=3174&app=3174&f=JPEG&wm=1,baiduai3,0,0,13,9&wmo=5,5?w=1024&h=1024' }
};
const QUIZ = [
  /* 字詞理解 */
  { g: 0, tip: '字詞理解', q: '「渭城朝雨裛輕塵」中，「裛」是甚麼意思？', opts: ['吹起、飛揚', '遮蓋、隱藏', '沾濕、潤濕（通「浥」）', '沖刷、清洗'], a: 2 },
  { g: 0, tip: '字詞理解', q: '「勸君更盡一杯酒」中，「更」是甚麼意思？', opts: ['再', '更加', '更換', '半夜'], a: 0 },
  { g: 0, tip: '字詞理解', q: '「勸君更盡一杯酒」中，「盡」是甚麼意思？', opts: ['窮盡', '停止', '缺少', '喝完'], a: 3 },
  { g: 0, tip: '字詞理解', q: '「西出陽關無故人」中，「故人」指誰？', opts: ['已去世的人', '老朋友', '同鄉的人', '過路的旅客'], a: 1 },
  { g: 0, tip: '字詞理解', q: '「渭城朝雨裛輕塵」中，「輕塵」指甚麼？', opts: ['細小的雨點', '天空的雲霧', '路上飛揚的塵土', '吹起的柳絮'], a: 2 },
];
function renderWords() {
  const box = $('#poemWords');
  if (!box) return;
  box.innerHTML = '';
  POEM_TOKENS.forEach(line => {
    const row = document.createElement('div');
    row.className = 'pw-line';
    line.forEach(u => {
      const s = document.createElement('span');
      if (u.k && WORD_INFO[u.k]) {
        const info = WORD_INFO[u.k];
        s.className = 'pw-unit pw-word' + (state.wordPick === u.k ? ' on' : '');
        s.textContent = info.w;
        s.addEventListener('click', () => pickWord(u.k));
      } else {
        s.className = 'pw-unit pw-plain';
        s.textContent = u.s;
      }
      row.appendChild(s);
    });
    box.appendChild(row);
  });
  updateWordTally();
}
function pickWord(k) {
  const info = WORD_INFO[k];
  if (!info) return;
  if (!state.wordView.has(k)) {
    state.wordView.add(k);
    if (state.wordView.size === Object.keys(WORD_INFO).length) addScore(2, '字詞全部看完 +2 ★');
  }
  state.wordPick = k;
  renderWords();
  renderWordCard(k);
  updateQuizLock();
}
function renderWordCard(k) {
  const info = WORD_INFO[k];
  const card = $('#wordCard');
  if (!card || !info) return;
  card.classList.remove('hidden');
  const ph = $('#wordPlaceholder'); if (ph) ph.classList.add('hidden');
  card.innerHTML =
    (info.compare
      ? '<div class="word-compare">' + info.compare.map(c => '<div class="wc-item"><img src="' + c.img + '" alt="' + c.cap + '"><span class="wc-cap">' + c.cap + '</span></div>').join('<div class="wc-arrow">→</div>') + '</div>'
      : '<div class="word-card-img"><img src="' + info.img + '" alt="' + info.w + ' 圖解"></div>') +
    '<div class="flex flex-wrap items-baseline gap-2 mt-3.5">' +
      '<span class="display text-[30px] font-bold">' + info.w + '</span>' +
      '<span class="text-[19px] text-[#8a7a62]">' + info.py + '</span>' +
      '<span class="chip px-2.5 py-0.5 text-[16px] ml-auto">重點字詞</span>' +
    '</div>' +
    '<p class="text-[22px] leading-relaxed mt-2 text-[#3a352d]">' + info.m + '</p>';
}
function updateWordTally() {
  const el = $('#wordTally');
  if (el) el.textContent = '已查看 ' + state.wordView.size + ' / ' + Object.keys(WORD_INFO).length + ' 個字詞';
}
/* 看完 11 個字詞解釋，才可進入問答界面 */
function isSyncedStudentSession() {
  return window.__CLASSROOM_ROLE__ === 'student' && document.body.classList.contains('classroom-synced');
}
function updateQuizLock() {
  const total = Object.keys(WORD_INFO).length;
  const viewed = state.wordView.size;
  const ready = viewed >= total;
  const btn = $('#btnGoQuiz');
  if (btn) {
    const waitTeacher = isSyncedStudentSession();
    btn.disabled = waitTeacher ? true : !ready;
    btn.textContent = waitTeacher
      ? '請等老師開始字詞問答'
      : '看完全部字詞，進入字詞問答 →';
  }
  const fill = $('#lockFill');
  if (fill) fill.style.width = Math.round(viewed / total * 100) + '%';
  const lt = $('#lockText');
  if (lt) lt.textContent = viewed + ' / ' + total;
  if (ready && !state.quizUnlocked) {
    state.quizUnlocked = true;
    toast('11 個字詞都看完了，可以進入字詞問答！');
  }
}
/* 字詞解釋 ↔ 字詞問答：兩個獨立界面分步顯示 */
function setStage(toQuiz, opts) {
  opts = opts || {};
  state.quizStage = !!toQuiz;
  $('#wordStage').classList.toggle('hidden', state.quizStage);
  $('#quizStage').classList.toggle('hidden', !state.quizStage);
  const pw = $('#stepWordPill'), pq = $('#stepQuizPill');
  const active = 'bg-[rgb(var(--brand-rgb))] text-white border-[rgb(var(--brand-rgb))] shadow-md';
  const idle = 'bg-white text-[#8a7a62] border-[rgba(120,96,60,.3)]';
  if (pw) { pw.className = 'px-5 py-2 rounded-full text-[22px] font-bold border transition ' + (state.quizStage ? idle : active); }
  if (pq) { pq.className = 'px-5 py-2 rounded-full text-[22px] font-bold border transition ' + (state.quizStage ? active : idle); }
  if (state.quizStage) {
    if (state.quizIdx == null) state.quizIdx = 0;
    renderQuiz();
    renderQuizSummary();
  }
  if (!opts.fromSync && window.__CLASSROOM_ROLE__ === 'teacher' && window.__classroomBridge && typeof window.__classroomBridge.onQuizStageChange === 'function') {
    window.__classroomBridge.onQuizStageChange(!!toQuiz);
  }
  if (typeof syncTeacherStartQuizButton === 'function') syncTeacherStartQuizButton();
}
function classroomStartQuizStage() {
  if (window.__CLASSROOM_ROLE__ === 'student' && isSyncedStudentSession()) {
    toast('請等老師在大屏按下「開始字詞問答」');
    return;
  }
  if (window.__CLASSROOM_ROLE__ !== 'teacher' && state.wordView.size < Object.keys(WORD_INFO).length) return;
  setStage(true);
  if (window.__CLASSROOM_ROLE__ === 'teacher') toast('已開始字詞問答，學生畫面將同步進入問答');
}
window.__classroomApplyQuizStage = function (on) {
  setStage(!!on, { fromSync: true });
  if (on && window.__CLASSROOM_ROLE__ === 'student') toast('老師已開始字詞問答');
};
function syncTeacherStartQuizButton() {
  const btn = $('#btnTeacherStartQuiz');
  if (!btn || window.__CLASSROOM_ROLE__ !== 'teacher') return;
  const onP3 = state.panel === 3;
  const started = !!state.quizStage;
  btn.toggleAttribute('disabled', !onP3 || started);
  btn.textContent = started ? '已開始字詞問答' : '開始字詞問答（同步全班）';
}
window.syncTeacherStartQuizButton = syncTeacherStartQuizButton;
$('#btnGoQuiz').addEventListener('click', () => classroomStartQuizStage());
const btnTeacherStartQuiz = $('#btnTeacherStartQuiz');
if (btnTeacherStartQuiz) {
  btnTeacherStartQuiz.addEventListener('click', () => {
    if (window.__CLASSROOM_ROLE__ !== 'teacher') return;
    if (state.panel !== 3) {
      toast('請先切到「字詞·詩句」關卡');
      return;
    }
    classroomStartQuizStage();
  });
}
$('#btnBackWords').addEventListener('click', () => {
  if (window.__CLASSROOM_ROLE__ === 'student' && isSyncedStudentSession()) {
    toast('請跟隨老師畫面');
    return;
  }
  setStage(false);
});
function renderGateTabs() {
  const box = $('#gateTabs');
  const names = ['字詞理解'];
  box.innerHTML = '';
  names.forEach((n, i) => {
    const b = document.createElement('button');
    b.className = 'nav-btn px-3 py-1.5 text-[18px]';
    b.setAttribute('aria-selected', String(i === state.gateIdx));
    b.textContent = n;
    b.addEventListener('click', () => {
      state.gateIdx = i;
      const first = QUIZ.findIndex(q => q.g === i && !state.quizDone.has(QUIZ.indexOf(q)));
      const anyIdx = QUIZ.findIndex(q => q.g === i);
      state.quizIdx = first >= 0 ? first : anyIdx;
      renderQuiz();
    });
    box.appendChild(b);
  });
}
function renderQuiz() {
  const q = QUIZ[state.quizIdx];
  state.gateIdx = q.g;
  renderGateTabs();
  $('#quizTotal').textContent = QUIZ.length;
  $('#quizTip').textContent = q.tip + '　（共 ' + QUIZ.filter(x => x.g === q.g).length + ' 題）';
  $('#quizQ').textContent = q.q;
  $('#quizStep').textContent = '第 ' + (state.quizIdx + 1) + ' / ' + QUIZ.length + ' 題';
  const box = $('#quizOpts');
  box.innerHTML = '';
  const allFinished = state.quizDone.size >= QUIZ.length;
  const letters = ['A', 'B', 'C', 'D'];
  q.opts.forEach((o, i) => {
    const b = document.createElement('button');
    b.className = 'opt px-4 py-3 flex items-center gap-3';
    if (allFinished) b.disabled = true;
    b.innerHTML = '<span class="seal serif text-[16px] w-[24px] h-[24px] shrink-0">' + letters[i] + '</span><span class="text-[22px]">' + o + '</span>';
    b.addEventListener('click', () => {
      if (b.disabled) return;
      if (!classroomRequireGate('quiz')) return;
      const done = state.quizDone.has(state.quizIdx);
      $all('#quizOpts .opt').forEach((x, k) => {
        x.disabled = true;
        if (k === q.a) x.classList.add('correct');
        if (k === i && i !== q.a) x.classList.add('wrong');
      });
      if (!done) {
        state.quizDone.add(state.quizIdx);
        if (i === q.a) { addScore(1, '答對啦！+1 ★'); }
        else { state.quizWrong.push(state.quizIdx); toast('答錯了，看看正確答案是哪個'); }
        classroomEmitResponse('quiz', {
          questionIndex: state.quizIdx,
          choiceIndex: i,
          correct: i === q.a,
          choiceLabel: q.opts[i],
          question: q.q,
        }, 3);
      }
      state.quizPick.set(state.quizIdx, i);
      $('#quizScore').textContent = state.quizDone.size;
      const fb = $('#quizFb');
      fb.classList.remove('hidden');
      fb.className = 'mt-4 px-4 py-3.5 rounded-xl text-[21px] leading-relaxed ' + (i === q.a ? 'bg-[rgba(63,122,99,.12)] text-[#22523f]' : 'bg-[rgba(179,64,47,.1)] text-[#7f2a20]');
      fb.textContent = (i === q.a ? '✓ 正確。' : '✗ 正確答案是「' + q.opts[q.a] + '」。') + (EXPL[q.q] || '');
      renderQuizSummary();
      updateQuizNavLock();
    });
    box.appendChild(b);
  });
  $('#quizFb').classList.add('hidden');
  if (QUIZ[state.quizIdx] && state.quizDone.has(state.quizIdx)) {
    $all('#quizOpts .opt').forEach((x, k) => {
      x.disabled = true;
      if (k === QUIZ[state.quizIdx].a) x.classList.add('correct');
      const pick = state.quizPick.get(state.quizIdx);
      if (k === pick && pick !== QUIZ[state.quizIdx].a) x.classList.add('wrong');
    });
    const qd = QUIZ[state.quizIdx];
    const pickD = state.quizPick.get(state.quizIdx);
    const fb = $('#quizFb');
    fb.classList.remove('hidden');
    fb.className = 'mt-4 px-4 py-3.5 rounded-xl text-[21px] leading-relaxed ' + (pickD === qd.a ? 'bg-[rgba(63,122,99,.12)] text-[#22523f]' : 'bg-[rgba(179,64,47,.1)] text-[#7f2a20]');
    fb.textContent = (pickD === qd.a ? '✓ 正確。' : '✗ 正確答案是「' + qd.opts[qd.a] + '」。') + (EXPL[qd.q] || '');
  }
  updateQuizNavLock();
}

/* 全卷答完後鎖住「下一題 / 錯題重做」，學生不能再作答 */
function updateQuizNavLock() {
  const finished = state.quizDone.size >= QUIZ.length;
  const next = $('#btnQuizNext'), retry = $('#btnQuizRetry'), lockTip = $('#quizLockTip');
  if (next) next.disabled = finished;
  if (retry) {
    retry.disabled = finished;
    retry.style.display = finished ? 'none' : '';
  }
  if (lockTip) {
    if (finished) {
      lockTip.textContent = '🔒 五題都已作答完成，答案已鎖定，不能再修改。';
      lockTip.classList.remove('hidden');
    } else {
      lockTip.textContent = '';
      lockTip.classList.add('hidden');
    }
  }
}

/* 全部答完後：顯示「完成」與題目／正確答案圖表 */
function renderQuizSummary() {
  const box = $('#quizSummary');
  if (!box) return;
  if (state.quizDone.size < QUIZ.length) {
    box.classList.add('hidden');
    box.innerHTML = '';
    return;
  }
  let right = 0;
  let rows = '';
  QUIZ.forEach((q, i) => {
    const pick = state.quizPick.has(i) ? state.quizPick.get(i) : null;
    const ok = pick === q.a;
    if (ok) right++;
    const your = (pick === null) ? '未作答' : q.opts[pick];
    rows += '<tr>' +
      '<td class="qd-i">' + (i + 1) + '</td>' +
      '<td>' + q.q + '</td>' +
      '<td class="qd-a">' + q.opts[q.a] + '</td>' +
      '<td>' + your + '</td>' +
      '<td class="' + (ok ? 'qd-ok' : 'qd-no') + '">' + (ok ? '✓ 答對' : '✗ 答錯') + '</td>' +
      '</tr>';
  });
  box.innerHTML =
    '<div class="quiz-done">' +
      '<h4>✓ 已完成 · 字詞問答 · 闖關競答</h4>' +
      '<p style="margin-top:7px;font-size:19px;color:#3a352d;line-height:1.65;">' +
        '五題全部作答完畢，答對 <b style="color:#22523f;">' + right + '</b> / ' + QUIZ.length + ' 題' +
        (right === QUIZ.length ? '，全部答對，很不錯！' : '。以下是全部題目與正確答案，可再核對一次。') +
      '</p>' +
      '<div class="qd-wrap"><table class="qd-table">' +
        '<thead><tr><th>題號</th><th>題目</th><th>正確答案</th><th>你選擇的</th><th>結果</th></tr></thead>' +
        '<tbody>' + rows + '</tbody>' +
      '</table></div>' +
    '</div>';
  box.classList.remove('hidden');
}

const EXPL = {
  '「渭城朝雨裛輕塵」中，「裛」是甚麼意思？': '　裛通「浥」，指沾濕、潤濕。',
  '「勸君更盡一杯酒」中，「更」是甚麼意思？': '　「更」在此解「再」。',
  '「勸君更盡一杯酒」中，「盡」是甚麼意思？': '　「盡」是喝完。',
  '「西出陽關無故人」中，「故人」指誰？': '　故人即老朋友，指元二在關外的舊交。',
  '「渭城朝雨裛輕塵」中，「輕塵」指甚麼？': '　輕塵即路上飛揚的塵土，被朝雨沾濕而不再揚起。',
};
$('#btnQuizNext').addEventListener('click', () => {
  let n = state.quizIdx + 1;
  while (n < QUIZ.length && QUIZ[n].g !== state.gateIdx) n++;
  if (n >= QUIZ.length) { n = QUIZ.findIndex(q => q.g === state.gateIdx); }
  state.quizIdx = n;
  renderQuiz();
});
$('#btnQuizRetry').addEventListener('click', () => {
  if (!state.quizWrong.length) { toast('目前沒有錯題，很不錯！'); return; }
  state.quizIdx = state.quizWrong[0];
  renderQuiz();
  toast('已跳到第一道錯題，重做一次吧');
});

/* ============================================================
   關卡五 · 意象探秘（教學 → 遊戲 → 品析）
============================================================ */
function analysisUiSnapshot() {
  return {
    teachOpen: Array.from(state.teachOpen),
    moodOpen: Array.from(state.moodOpen),
    cupStep: state.cupStep,
    structOpen: Array.from(state.structOpen),
  };
}
function syncClassroomAnalysis() {
  if (window.__CLASSROOM_ROLE__ !== 'teacher') return;
  const bridge = window.__classroomBridge;
  if (!bridge || typeof bridge.onAnalysisPatch !== 'function') return;
  bridge.onAnalysisPatch({ imgStep: state.imgStep, analysisUi: analysisUiSnapshot() });
}
function refreshImgStageViews() {
  if (state.imgStep === 1) renderTeachMap();
  else if (state.imgStep === 2) renderMood();
  else if (state.imgStep === 3) renderCup();
  else if (state.imgStep === 4) renderStruct();
}
window.__classroomApplyAnalysisUi = function (ui) {
  if (!ui || typeof ui !== 'object') return;
  state.teachOpen = new Set(Array.isArray(ui.teachOpen) ? ui.teachOpen : []);
  state.moodOpen = new Set(Array.isArray(ui.moodOpen) ? ui.moodOpen : []);
  state.cupStep = typeof ui.cupStep === 'number'
    ? Math.max(0, Math.min(4, Math.floor(ui.cupStep)))
    : 0;
  state.structOpen = new Set(Array.isArray(ui.structOpen) ? ui.structOpen : []);
  refreshImgStageViews();
};
/* ---------- 第一步 · 認識意象示意圖（HTML 大字精簡版縮放） ---------- */
const IMAGERY_INTRO_BASE_W = 1700;
const IMAGERY_INTRO_BASE_H = 1120;
let imageryIntroResizeBound = false;
function fitImageryIntroDiagram() {
  const host = $('#imageryIntroStage');
  const page = $('#imageryIntroPage');
  if (!host || !page) return;
  const w = host.clientWidth;
  if (!w) return;
  const s = Math.min(w / IMAGERY_INTRO_BASE_W, 1);
  page.style.transform = 'scale(' + s + ')';
  host.style.height = Math.ceil(IMAGERY_INTRO_BASE_H * s) + 'px';
}
function bindImageryIntroResize() {
  if (imageryIntroResizeBound) return;
  imageryIntroResizeBound = true;
  window.addEventListener('resize', () => {
    if (state.panel === 5) fitImageryIntroDiagram();
  });
}

/* ---------- 第一步 · 認識意象：柳與酒（按一下展開） ---------- */
const IMG_MAP = [
  {
    k: 'liu', name: '柳', act: '折柳相送', tone: '留', color: '#3f7a63',
    kind: 'homophone',
    img: 'https://gips3.baidu.com/it/u=67971035,1649113856&fm=3174&app=3174&f=JPEG&wm=1,baiduai3,0,0,13,9&wmo=5,5?w=1024&h=1024',
    say: '請你留下來，別走！', poem: '客舍青青柳色新'
  },
  {
    k: 'jiu', name: '酒', act: '把酒餞行', tone: '送', color: '#9c6a24',
    kind: 'farewell',
    img: 'https://gips1.baidu.com/it/u=2761145764,3588974019&fm=3174&app=3174&f=JPEG&wm=1,baiduai3,0,0,13,9&wmo=5,5?w=1024&h=1024',
    say: '一路平安，前程珍重！', poem: '勸君更盡一杯酒',
    note: '古人在送別路上設酒，為遠行的人餞行；這杯酒是不捨，更是祝福。'
  }
];
function renderTeachMap() {
  const box = $('#teachMap');
  if (!box) return;
  let html = '<div class="im-core"><b>離別之情</b><span>捨不得朋友走</span></div><div class="im-chain">';
  IMG_MAP.forEach((m, i) => {
    const open = state.teachOpen.has(m.k);
    html += '<div class="im-line' + (open ? ' open' : '') + '" style="--c:' + m.color + '" data-i="' + i + '" role="button" aria-expanded="' + open + '">' +
      '<div class="im-fig"><img src="' + m.img + '" alt="' + m.name + '意象插圖"></div>' +
      '<div class="im-name">' + m.name + '<em>' + m.act + '</em></div>';
    if (open) {
      if (m.kind === 'homophone') {
        html += '<div class="im-more">' +
          '<span class="im-arrow">諧音</span><div class="im-tone">' + m.tone + '</div>' +
          '<span class="im-arrow">就是說</span>' +
          '<div class="im-say">' + m.say + '<i>「' + m.poem + '」</i></div>' +
        '</div>';
      } else {
        html += '<div class="im-more">' +
          '<span class="im-arrow">古代餞行</span><div class="im-tone">' + m.tone + '</div>' +
          '<span class="im-arrow">寄託</span>' +
          '<div class="im-say">' + m.say + '<i>「' + m.poem + '」</i><i>' + m.note + '</i></div>' +
        '</div>';
      }
    } else {
      html += '<span class="im-go">按一下，看後面藏着的心意</span>';
    }
    html += '<span class="im-done">✓</span></div>';
  });
  html += '</div>';
  box.innerHTML = html;
  box.querySelectorAll('.im-line').forEach(line => {
    line.addEventListener('click', () => {
      const m = IMG_MAP[Number(line.dataset.i)];
      if (!m || state.teachOpen.has(m.k)) return;
      const before = state.teachOpen.size;
      state.teachOpen.add(m.k);
      renderTeachMap();
      syncClassroomAnalysis();
      if (before < IMG_MAP.length && state.teachOpen.size === IMG_MAP.length) {
        addScore(1, '柳與酒都看懂了 +1 ★');
      }
    });
  });
  const got = state.teachOpen.size, total = IMG_MAP.length;
  const tally = $('#teachTally'); if (tally) tally.textContent = got + ' / ' + total;
  const go = $('#btnGoGame');
  if (go) {
    go.disabled = got !== total;
    go.textContent = got === total ? '柳和酒都看完，進入第二步 · 景與情 →'
      : '按開柳和酒（' + got + ' / ' + total + '），才能進第二步';
  }
}
/* ---------- 第二步 · 景與情：點景卡，看藏着的心情 ---------- */
const MOOD_CARDS = [
  { k: 'l1', cls: 'k1', tone: '#eef4f7', hint: '第一句 · 寫景',
    verse: '渭城朝雨裛輕塵', words: ['朝雨', '裛輕塵'],
    mood: '不捨' },
  { k: 'l2', cls: 'k2', tone: '#eef5ee', hint: '第二句 · 寫景',
    verse: '客舍青青柳色新', words: ['青青', '柳色新'],
    mood: '挽留' }
];
/* 水彩繪本共用 defs：宣紙肌理、多層暈染、手繪毛邊 */
function wcDefs(sfx, seed) {
  return '<defs>' +
    '<linearGradient id="wcSky' + sfx + '" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#fbf6ea"/>' +
      '<stop offset=".58" stop-color="#f3ecda"/>' +
      '<stop offset="1" stop-color="#e9e1cc"/>' +
    '</linearGradient>' +
    '<filter id="wcGrain' + sfx + '" x="0" y="0" width="100%" height="100%">' +
      '<feTurbulence type="fractalNoise" baseFrequency=".78" numOctaves="3" seed="' + seed + '"/>' +
      '<feColorMatrix type="saturate" values="0"/>' +
    '</filter>' +
    '<filter id="wcWash' + sfx + '" x="-18%" y="-18%" width="136%" height="136%">' +
      '<feGaussianBlur stdDeviation="2.6"/>' +
    '</filter>' +
    '<filter id="wcSoft' + sfx + '" x="-14%" y="-14%" width="128%" height="128%">' +
      '<feGaussianBlur stdDeviation=".9"/>' +
    '</filter>' +
    '<filter id="wcEdge' + sfx + '" x="-14%" y="-14%" width="128%" height="128%">' +
      '<feTurbulence type="fractalNoise" baseFrequency=".026" numOctaves="3" seed="' + (seed + 4) + '" result="e' + sfx + '"/>' +
      '<feDisplacementMap in="SourceGraphic" in2="e' + sfx + '" scale="7" xChannelSelector="R" yChannelSelector="G"/>' +
      '<feGaussianBlur stdDeviation=".6"/>' +
    '</filter>' +
  '</defs>';
}
/* 第一句動畫：渭城朝雨裛輕塵 —— 古風水彩繪本 */
function rainAnimRaw() {
  let drops = '';
  for (let i = 0; i < 26; i++) {
    const x = 12 + (i % 13) * 36 + (i % 4) * 5;
    const y = 2 + Math.floor(i / 13) * 38;
    const far = i % 3;
    const d = (0.9 + far * 0.16).toFixed(2);
    const delay = (-((i * 0.21) % 1.2)).toFixed(2);
    const len = 15 + far * 5;
    const w = (1.4 + far * 0.8).toFixed(1);
    const stroke = ['#9db9c6', '#8aa8b8', '#7c9cad'][far];
    drops += '<line class="rain-drop" x1="' + x + '" y1="' + y + '" x2="' + (x - 7) + '" y2="' + (y + len) +
      '" style="stroke:' + stroke + ';stroke-width:' + w + 'px;animation-duration:' + d + 's;animation-delay:' + delay + 's"/>';
  }
  return '<svg class="anim-svg" viewBox="0 0 460 158" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">' +
    wcDefs('R', 7) +
    '<rect width="460" height="158" fill="url(#wcSkyR)"/>' +
    /* 遠山：水彩多層暈染、邊緣帶毛 */
    '<g filter="url(#wcEdgeR)">' +
      '<path class="wc-wash" d="M0 92 Q74 62 166 88 T460 80 V158 H0 Z" fill="#c2cfc7" opacity=".4"/>' +
      '<path class="wc-wash" d="M0 112 Q118 82 238 104 T460 98 V158 H0 Z" fill="#adc0b6" opacity=".46"/>' +
    '</g>' +
    /* 水氣裡若隱若現的渭城城樓 */
    '<g class="wc-drift d2" filter="url(#wcWashR)" opacity=".55">' +
      '<rect x="316" y="104" width="104" height="20" fill="#a3b0a7"/>' +
      '<path d="M310 104 h116 l-9 -9 h-98 z" fill="#95a39a"/>' +
      '<rect x="344" y="86" width="52" height="18" fill="#a3b0a7"/>' +
      '<path d="M338 86 h64 l-7 -8 h-50 z" fill="#95a39a"/>' +
    '</g>' +
    /* 被朝雨潤濕的土路（赭石暈開） */
    '<g filter="url(#wcEdgeR)">' +
      '<path d="M0 126 Q140 116 300 124 T460 122 V158 H0 Z" fill="#d6ccb2" opacity=".85"/>' +
      '<path d="M0 138 Q150 130 322 136 T460 134 V158 H0 Z" fill="#c6b99c" opacity=".6"/>' +
    '</g>' +
    '<path d="M0 150 Q160 144 320 149 T460 147 V158 H0 Z" fill="#b6a88a" opacity=".5"/>' +
    /* 濕地積水與雨後漣漪 */
    '<ellipse cx="92" cy="147" rx="36" ry="7.5" fill="#b7c6c6" opacity=".5" filter="url(#wcWashR)"/>' +
    '<ellipse cx="306" cy="151" rx="44" ry="8" fill="#b7c6c6" opacity=".45" filter="url(#wcWashR)"/>' +
    '<ellipse class="wc-ripple" cx="92" cy="147" rx="16" ry="4.6" fill="none" stroke="#7fa6b4" stroke-width="1.5"/>' +
    '<ellipse class="wc-ripple r2" cx="150" cy="150" rx="12" ry="3.6" fill="none" stroke="#7fa6b4" stroke-width="1.4"/>' +
    '<ellipse class="wc-ripple r3" cx="306" cy="151" rx="19" ry="5" fill="none" stroke="#7fa6b4" stroke-width="1.5"/>' +
    /* 低垂的雨雲 */
    '<g class="wc-drift" filter="url(#wcWashR)" opacity=".9">' +
      '<ellipse cx="112" cy="38" rx="76" ry="21" fill="#e0e4dc"/>' +
      '<ellipse cx="172" cy="30" rx="58" ry="17" fill="#d5dcd5"/>' +
      '<ellipse cx="64" cy="46" rx="44" ry="15" fill="#e7eadf"/>' +
    '</g>' +
    '<g class="wc-drift d2" filter="url(#wcWashR)" opacity=".62">' +
      '<ellipse cx="326" cy="24" rx="60" ry="15" fill="#e4e7de"/>' +
      '<ellipse cx="374" cy="20" rx="42" ry="12" fill="#dde2d8"/>' +
    '</g>' +
    /* 一點歸鳥 */
    '<g class="wc-bird" fill="none" stroke="#7c8d88" stroke-width="1.7" stroke-linecap="round" opacity=".8">' +
      '<path d="M286 56 q7 -7 14 0 q7 -7 14 0"/>' +
      '<path d="M330 44 q5 -5 10 0 q5 -5 10 0"/>' +
    '</g>' +
    '<rect width="460" height="158" fill="none" filter="url(#wcGrainR)" opacity=".16"/>' +
    drops +
    '</svg>';
}
/* 第二句動畫：客舍青青柳色新 —— 古風水彩繪本 */
function willowAnimRaw() {
  /* 一枝垂柳：枝條＋沿枝長出的水彩葉簇 */
  const strand = (cls, x0, len, tone) => {
    const x1 = x0 - 15, y1 = len * 0.42, x2 = x0 - 32, y2 = len;
    let g = '<g class="willow-sway ' + cls + '" filter="url(#wcSoftW)">';
    g += '<path d="M' + x0 + ' 0 Q' + x1 + ' ' + y1 + ' ' + x2 + ' ' + y2 +
      '" stroke="' + tone + '" stroke-width="3.2" fill="none" stroke-linecap="round" opacity=".92"/>';
    const n = 7;
    for (let i = 1; i <= n; i++) {
      const t = i / (n + 0.6), mt = 1 - t;
      const px = mt * mt * x0 + 2 * mt * t * x1 + t * t * x2;
      const py = 2 * mt * t * y1 + t * t * y2;
      const sz = 1.05 - t * 0.35;
      const ax = px + 9 * sz, ay = py + 3;
      const bx = px - 7 * sz, by = py + 11;
      g += '<ellipse cx="' + ax.toFixed(1) + '" cy="' + ay.toFixed(1) +
        '" rx="' + (5.6 * sz).toFixed(1) + '" ry="' + (2.7 * sz).toFixed(1) +
        '" fill="#7fae88" opacity=".8" transform="rotate(26 ' + ax.toFixed(1) + ' ' + ay.toFixed(1) + ')"/>' +
        '<ellipse cx="' + bx.toFixed(1) + '" cy="' + by.toFixed(1) +
        '" rx="' + (5.1 * sz).toFixed(1) + '" ry="' + (2.5 * sz).toFixed(1) +
        '" fill="#a3c9a7" opacity=".72" transform="rotate(-22 ' + bx.toFixed(1) + ' ' + by.toFixed(1) + ')"/>';
    }
    return g + '</g>';
  };
  const catkin = (cls, x, delay) =>
    '<ellipse class="wc-leaf ' + cls + '" style="animation-delay:' + delay + 's" cx="' + x + '" cy="6" rx="3.2" ry="1.8" fill="#bcd6b1" opacity=".9"/>';
  return '<svg class="anim-svg" viewBox="0 0 460 158" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">' +
    wcDefs('W', 21) +
    '<rect width="460" height="158" fill="url(#wcSkyW)"/>' +
    /* 遠山 */
    '<path class="wc-wash" d="M0 116 Q92 86 194 108 T460 102 V158 H0 Z" fill="#c3d4c3" opacity=".42" filter="url(#wcEdgeW)"/>' +
    /* 客舍：白牆黛瓦，邊緣水彩毛邊 */
    '<g filter="url(#wcEdgeW)" opacity=".97">' +
      '<path d="M140 80 L226 40 L312 80 Q226 64 140 80 Z" fill="#8fa091" stroke="#7b8c7c" stroke-width="1.6"/>' +
      '<path d="M150 74 L226 48 L302 74 Z" fill="#9fb09b" opacity=".6"/>' +
      '<rect x="150" y="76" width="152" height="60" rx="3" fill="#f2ebd8"/>' +
      '<rect x="150" y="76" width="152" height="60" rx="3" fill="none" stroke="#cabf9c" stroke-width="1.6"/>' +
      '<rect x="206" y="100" width="36" height="36" rx="2" fill="#b09a72"/>' +
      '<rect x="166" y="92" width="27" height="22" rx="2" fill="#e2e9dd" stroke="#a9bdac" stroke-width="1.4"/>' +
      '<rect x="259" y="92" width="27" height="22" rx="2" fill="#e2e9dd" stroke="#a9bdac" stroke-width="1.4"/>' +
      '<line x1="179.5" y1="92" x2="179.5" y2="114" stroke="#a9bdac" stroke-width="1.2"/>' +
      '<line x1="272.5" y1="92" x2="272.5" y2="114" stroke="#a9bdac" stroke-width="1.2"/>' +
    '</g>' +
    /* 青苔地面 */
    '<ellipse cx="230" cy="146" rx="250" ry="14" fill="#c6dac4" opacity=".6" filter="url(#wcWashW)"/>' +
    '<ellipse cx="230" cy="152" rx="250" ry="10" fill="#b4cdb2" opacity=".45" filter="url(#wcWashW)"/>' +
    strand('', 46, 126, '#7ba883') + strand('g2', 200, 118, '#86b18c') +
    catkin('', 40, '0s') + catkin('f2', 150, '-1.6s') + catkin('f3', 262, '-3.1s') +
    '<g class="wc-bird" fill="none" stroke="#84998c" stroke-width="1.7" stroke-linecap="round" opacity=".75">' +
      '<path d="M352 38 q6 -6 12 0 q6 -6 12 0"/>' +
      '<path d="M390 26 q5 -5 10 0 q5 -5 10 0"/>' +
    '</g>' +
    '<rect width="460" height="158" fill="none" filter="url(#wcGrainW)" opacity=".16"/>' +
    '</svg>';
}
/* 第二步 · 景與情：兩張「古風水彩繪本」動圖
   —— 畫面與「看圖配詩」的兩幅圖一一對應（渭城朝雨 / 客舍青青柳色新），
      以古風水彩動畫影片循環播放；影片讀不到時退回同款、同樣會動的水彩 SVG 動畫 */
const MOOD_VID = {
  rain:   'https://skillagent.bj.bcebos.com/sandbox_exports/20261210/5297aef_287967820_video_1796914010716.mp4',
  willow: 'https://skillagent.bj.bcebos.com/sandbox_exports/20261210/83271a6_287967821_video_1796914010677.mp4'
};
function rainAnim() { return rainAnimRaw(); }
function willowAnim() { return willowAnimRaw(); }
/* 影片 + 同款 SVG 動畫備援 */
function moodMedia(idx) {
  const svg = idx === 0 ? rainAnimRaw() : willowAnimRaw();
  const poster = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  const vid = idx === 0 ? MOOD_VID.rain : MOOD_VID.willow;
  return '<video class="mood-vid" src="' + vid + '" poster="' + poster +
    '" autoplay loop muted playsinline preload="metadata"></video>' +
    '<div class="mood-fallback hidden">' + svg + '</div>';
}
/* 影片載入失敗（無網絡等）時，改用會動的水彩 SVG，畫面依然在動 */
function bindMoodFallback(card) {
  const v = card.querySelector('video.mood-vid');
  if (!v) return;
  const show = () => {
    v.style.display = 'none';
    const fb = card.querySelector('.mood-fallback');
    if (fb) fb.classList.remove('hidden');
  };
  v.addEventListener('error', show);
  v.addEventListener('stalled', () => { if (v.readyState === 0) show(); });
}
function renderMood() {
  const grid = $('#moodGrid');
  if (!grid) return;
  /* 只建立一次：點卡展開時不重建，動圖得以連續播放，不會每次重頭載入 */
  if (grid.children.length !== MOOD_CARDS.length) {
    grid.innerHTML = '';
    MOOD_CARDS.forEach((m, idx) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'mood-card ' + m.cls;
      b.dataset.k = m.k;
      const words = m.words.map(w => '<span class="mk mk-scene">' + w + '</span>').join('');
      b.innerHTML =
        '<div class="mood-anim">' + moodMedia(idx) +
          '<span class="hint-char">' + m.hint + '</span></div>' +
        '<div class="mood-body">' +
          '<p class="mood-verse">' +
            m.words.reduce((s, w) => s.replace(w, '<span class="vw">' + w + '</span>'), m.verse) +
          '</p>' +
          '<span class="mood-tip">點一下，看看景裡藏着的心情</span>' +
          '<div class="mood-keyrow">' +
            words + '<span class="mk-arrow">→</span>' +
            '<span class="mk mk-mood">' + m.mood + '</span>' +
          '</div>' +
        '</div>';
      b.addEventListener('click', () => {
        const before = state.moodOpen.size;
        state.moodOpen.add(m.k);
        renderMood();
        syncClassroomAnalysis();
        if (before < MOOD_CARDS.length && state.moodOpen.size === MOOD_CARDS.length) {
          addScore(1, '景情分析完成 +1 ★');
        }
      });
      grid.appendChild(b);
      bindMoodFallback(b);
    });
  }
  $all('.mood-card', grid).forEach(b => b.classList.toggle('opened', state.moodOpen.has(b.dataset.k)));
  const total = MOOD_CARDS.length, got = state.moodOpen.size;
  const line = $('#moodTipLine');
  if (line) line.textContent = '點一張詩句卡，看看景裡藏着的心情（' + got + ' / ' + total + '）。';
  $('#moodSum').classList.toggle('show', got === total);
  const go = $('#btnGoMood');
  if (go) {
    go.disabled = got !== total;
    go.textContent = got === total ? '兩張詩句卡看完，進入第三步 →'
      : '看完 ' + got + ' / ' + total + ' 張詩句卡，才能進第三步';
  }
}

/* ---------- 第三步 · 那一杯酒：逐層分析「勸君更盡一杯酒」 ---------- */
const CUP_LAYERS = [
  { cup: '1', name: '第一層 · 表面', mean: '再喝一杯吧', c: '#8a7a62',
    why: '酒只剩最後一杯了。喝完這一杯，你就要上路。' },
  { cup: '2', name: '第二層 · 這杯酒的含義', mean: '多留一刻', c: '#9c6a24',
    why: '喝得慢一點，我和你在一起的時間就長一點。' },
  { cup: '3', name: '第三層 · 背後的原因', mean: '西出陽關無故人', c: '#b3402f',
    why: '出了陽關，就再沒有老朋友陪你喝酒、陪你說話了。' },
  { cup: '4', name: '第四層 · 藏着的心情', mean: '不捨 + 祝福', c: '#3f7a63',
    why: '捨不得你走，又願你一路平安。這份心意，都放進這杯酒裡。' }
];
function renderCup() {
  const box = $('#cupStack');
  if (!box) return;
  const n = state.cupStep;
  let html = '';
  for (let i = 0; i < n; i++) {
    const L = CUP_LAYERS[i];
    html += '<div class="cup-layer" style="--cc:' + L.c + '" data-cup="' + L.cup + '">' +
      '<p class="cup-name">' + L.name + '</p>' +
      '<p class="cup-mean">' + L.mean + '</p>' +
      '<p class="cup-why">' + L.why + '</p>' +
      '</div>';
  }
  if (!n) html = '<div class="cup-empty">先按下面的按鈕，倒出第一杯酒。</div>';
  box.innerHTML = html;
  const total = CUP_LAYERS.length;
  const line = $('#cupTipLine');
  if (line) line.textContent = '看「勸君更盡一杯酒」，一層一層往下看（' + n + ' / ' + total + '）。';
  $('#cupSum').classList.toggle('show', n === total);
  const next = $('#btnCupNext'), goS = $('#btnGoStruct');
  if (next) {
    next.classList.toggle('hidden', n >= total);
    next.textContent = n === 0 ? '倒第一杯 · 看第一層 →' : '再喝一杯 · 看第 ' + (n + 1) + ' 層 →';
  }
  if (goS) goS.classList.toggle('hidden', n < total);
}

/* ---------- 第四步 · 詩情結構圖：三層詩句，匯成一個「情」 ---------- */
const STRUCT_NODES = [
  { k: 's1', role: '景', color: '#2f6f8f',
    verses: ['渭城朝雨裛輕塵', '客舍青青柳色新'],
    why: '景越清新，越襯出捨不得。' },
  { k: 's2', role: '行為', color: '#9c6a24',
    verses: ['勸君更盡一杯酒'],
    why: '一個「勸」字，把挽留變成行動。' },
  { k: 's3', role: '原因', color: '#3f7a63',
    verses: ['西出陽關無故人'],
    why: '出陽關再無故人，酒才這樣重。' }
];
function renderStruct() {
  const box = $('#structWrap');
  if (!box) return;
  const total = STRUCT_NODES.length, got = state.structOpen.size, done = got === total;
  let html = '<div class="sm-grid">';
  STRUCT_NODES.forEach((n, i) => {
    const o = state.structOpen.has(n.k);
    html += '<button type="button" class="sm-node' + (o ? ' open' : '') + '" data-i="' + i + '" style="--c:' + n.color + '">' +
      '<span class="sm-check">✓</span>' +
      '<span class="sm-role">' + (o ? n.role : '？') + '</span>' +
      '<span class="sm-verse">' + n.verses.map(v => '<i>' + v + '</i>').join('') + '</span>' +
      (o ? '<span class="sm-more">' + n.why + '</span>'
         : '<span class="sm-tip">點一下，看這一層是甚麼</span>') +
      '</button>';
  });
  html += '</div>';
  html += '<svg class="sm-fork" viewBox="0 0 300 56" preserveAspectRatio="none" aria-hidden="true">' +
    '<path d="M50 0 V16 Q50 28 62 28 H138 Q150 28 150 40 V56"/>' +
    '<path d="M150 0 V56"/>' +
    '<path d="M250 0 V16 Q250 28 238 28 H162 Q150 28 150 40 V56"/>' +
    '<path class="sm-fork-live" d="M50 0 V16 Q50 28 62 28 H138 Q150 28 150 40 V56"/>' +
    '<path class="sm-fork-live" d="M150 0 V56"/>' +
    '<path class="sm-fork-live" d="M250 0 V16 Q250 28 238 28 H162 Q150 28 150 40 V56"/>' +
    '</svg>';
  html += '<div class="sm-core"><b>情 · 不捨之情</b>' +
    '<span>寫景、勸酒、說「無故人」，都是一份捨不得你走的心意。</span></div>';
  box.innerHTML = html;
  box.classList.toggle('done', done);
  $all('.sm-node', box).forEach(btn => {
    btn.addEventListener('click', () => {
      const n = STRUCT_NODES[Number(btn.dataset.i)];
      if (!n || state.structOpen.has(n.k)) return;
      const before = state.structOpen.size;
      state.structOpen.add(n.k);
      renderStruct();
      syncClassroomAnalysis();
      if (before < total && state.structOpen.size === total) {
        addScore(1, '詩情結構圖拼好了 +1 ★');
      }
    });
  });
  const line = $('#structTipLine');
  if (line) line.textContent = done
    ? '三層都點亮了：景 → 行為 → 原因，最後一同匯成一個「情」。'
    : '把整首詩拆成三層，逐層看看它們指向哪裡（' + got + ' / ' + total + '）。';
  const go = $('#btnGoNext');
  if (go) {
    go.disabled = !done;
    go.textContent = done ? '品析詩情完成 · 進入下一關 · 贈言創作 →'
      : '把三層都點亮（' + got + ' / ' + total + '），才能進下一關';
  }
}

/* ---------- 分步顯示 ---------- */
function imgStepOn(el, now, done) {
  if (!el) return;
  el.className = 'px-4 py-2 rounded-full text-[20px] font-bold border transition ' +
    (now ? 'bg-[rgba(179,64,47,.12)] border-[rgba(179,64,47,.6)] text-[#b3402f]'
      : done ? 'bg-[rgba(63,122,99,.12)] border-[rgba(63,122,99,.5)] text-[#22523f]'
        : 'border-[rgba(120,96,60,.28)] text-[#8a7a62]');
}
function renderImgSteps() {
  const s = state.imgStep;
  imgStepOn($('#imgStep1Pill'), s === 1, s > 1);
  imgStepOn($('#imgStep2Pill'), s === 2, s > 2);
  imgStepOn($('#imgStep3Pill'), s === 3, s > 3);
  imgStepOn($('#imgStep4Pill'), s === 4, s > 4);
}
function showImgStage(s, opts) {
  opts = opts || {};
  state.imgStep = s;
  const stages = { 1: $('#imgTeachStage'), 2: $('#imgMoodStage'), 3: $('#imgCupStage'), 4: $('#imgStructStage') };
  Object.keys(stages).forEach(k => {
    const el = stages[k];
    if (el) el.classList.toggle('hidden', Number(k) !== s);
  });
  renderImgSteps();
}
window.__classroomApplyImgStep = function (step) {
  const s = Number(step);
  if (!Number.isFinite(s) || s < 1 || s > 4) return;
  showImgStage(s, { fromSync: true });
  refreshImgStageViews();
};
if ($('#btnGoGame')) $('#btnGoGame').addEventListener('click', () => {
  showImgStage(2);
  syncClassroomAnalysis();
  toast('第二步 · 景與情：看景，猜心情');
});
if ($('#btnGoMood')) $('#btnGoMood').addEventListener('click', () => {
  showImgStage(3);
  if (state.cupStep === 0) { state.cupStep = 1; renderCup(); }
  syncClassroomAnalysis();
  toast('第三步 · 那一杯酒：含義與背後原因');
});
if ($('#btnCupNext')) $('#btnCupNext').addEventListener('click', () => {
  if (state.cupStep < CUP_LAYERS.length) {
    state.cupStep++;
    renderCup();
    syncClassroomAnalysis();
    if (state.cupStep === CUP_LAYERS.length) addScore(1, '讀懂那一杯酒 +1 ★');
  }
});
if ($('#btnGoStruct')) $('#btnGoStruct').addEventListener('click', () => {
  showImgStage(4);
  syncClassroomAnalysis();
  toast('第四步 · 詩情結構圖：三層詩句，匯成一個「情」');
});
if ($('#btnGoNext')) $('#btnGoNext').addEventListener('click', () => {
  goPanel(6);
  window.scrollTo({ top: 0, behavior: 'smooth' });
  toast('品析詩情完成，進入下一關 · 贈言創作');
});
/* ============================================================
   關卡六 · 贈言卡
============================================================ */
const GIFT_STEP_TIPS = {
  1: '第一步：寫下送給誰、署名，以及一至兩句贈言。',
  2: '第二步：點選六種課堂信物，或輸入名稱；系統會搜尋預製插圖配對，否則用課堂預設插圖。',
  3: '第三步：可請 AI 起草七言絕句，或直接下一步（生成時會自動起草）。',
  4: '第四步：生成預覽，滿意後貼上共享牆提交。',
};
const GIFT_STEP_ADVANCE_LABELS = {
  1: '進入第二步 · 選信物 →',
  2: '進入第三步 · 七言絕句 →',
  3: '進入第四步 · 生成預覽 →',
};
function renderGiftSteps() {
  const s = state.giftStep || 1;
  imgStepOn($('#giftStep1Pill'), s === 1, s > 1);
  imgStepOn($('#giftStep2Pill'), s === 2, s > 2);
  imgStepOn($('#giftStep3Pill'), s === 3, s > 3);
  imgStepOn($('#giftStep4Pill'), s === 4, s > 4);
}
function giftItemReadyForNext() {
  return !!state.itemChosen && !!(state.artUrl || state.customArt);
}
function syncGiftStepNav() {
  if (giftFormLocked()) return;
  const raw = ($('#cardText') && $('#cardText').value || '').trim();
  const n1 = $('#btnGiftStepNext1');
  if (n1) n1.disabled = !raw;
  const n2 = $('#btnGiftStepNext2');
  if (n2) n2.disabled = !giftItemReadyForNext();
}
function showGiftStep(s, opts) {
  opts = opts || {};
  state.giftStep = Math.max(1, Math.min(4, s));
  [1, 2, 3, 4].forEach(n => {
    const el = $('#giftStep' + n);
    if (el) el.classList.toggle('hidden', state.giftStep !== n);
  });
  const tip = $('#giftStepTip');
  if (tip) tip.textContent = GIFT_STEP_TIPS[state.giftStep] || '';
  renderGiftSteps();
  syncGiftStepNav();
  if (typeof syncTeacherGiftAdvanceButton === 'function') syncTeacherGiftAdvanceButton();
}
function classroomAdvanceGiftStep() {
  if (window.__CLASSROOM_ROLE__ !== 'teacher') return;
  if (state.panel !== 6) {
    toast('請先切到「贈言創作」關卡');
    return;
  }
  const cur = state.giftStep || 1;
  if (cur >= 4) {
    toast('已在贈言卡最後一步');
    return;
  }
  const next = cur + 1;
  showGiftStep(next);
  const msg = { 2: '第二步 · 選信物', 3: '第三步 · 七言絕句', 4: '第四步 · 生成預覽' };
  toast('已進入' + (msg[next] || '下一步'));
}
function syncTeacherGiftAdvanceButton() {
  const btn = $('#btnTeacherGiftAdvance');
  const wrap = btn && btn.closest('[data-teacher-only="gift-advance"]');
  if (!btn || window.__CLASSROOM_ROLE__ !== 'teacher') return;
  const show = state.panel === 6 && (state.giftStep || 1) < 4;
  if (wrap) wrap.classList.toggle('hidden', !show);
  else btn.classList.toggle('hidden', !show);
  if (show) {
    const step = state.giftStep || 1;
    btn.textContent = GIFT_STEP_ADVANCE_LABELS[step] || '進入下一步 →';
  }
}
window.syncTeacherGiftAdvanceButton = syncTeacherGiftAdvanceButton;
const btnTeacherGiftAdvance = $('#btnTeacherGiftAdvance');
if (btnTeacherGiftAdvance) {
  btnTeacherGiftAdvance.addEventListener('click', () => classroomAdvanceGiftStep());
}
function giftValidateStep(step) {
  if (step === 1) {
    const raw = ($('#cardText') && $('#cardText').value || '').trim();
    if (!raw) { toast('請先寫下你的贈言'); if ($('#cardText')) $('#cardText').focus(); return false; }
    return true;
  }
  if (step === 2) {
    if (!giftItemReadyForNext()) {
      toast('請先輸入信物名稱，並按「用這個物品」');
      return false;
    }
    return true;
  }
  return true;
}
function bindGiftStepper() {
  if (! $('#giftStep1')) return;
  if (window.__giftStepperBound) {
    showGiftStep(state.giftStep || 1);
    return;
  }
  window.__giftStepperBound = true;
  const t = $('#cardText');
  if (t) t.addEventListener('input', syncGiftStepNav);
  const itemIn = $('#itemCustom');
  if (itemIn) {
    itemIn.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') {
        ev.preventDefault();
        void handleItemCustomClick();
      }
    });
  }
  if ($('#btnGiftStepNext1')) $('#btnGiftStepNext1').addEventListener('click', () => {
    if (!giftValidateStep(1)) return;
    showGiftStep(2);
    toast('第二步 · 選一件離別信物');
  });
  if ($('#btnGiftStepBack2')) $('#btnGiftStepBack2').addEventListener('click', () => showGiftStep(1));
  if ($('#btnGiftStepNext2')) $('#btnGiftStepNext2').addEventListener('click', () => {
    if (!giftValidateStep(2)) return;
    showGiftStep(3);
    toast('第三步 · 七言絕句（可選）');
  });
  if ($('#btnGiftStepBack3')) $('#btnGiftStepBack3').addEventListener('click', () => showGiftStep(2));
  if ($('#btnGiftStepNext3')) $('#btnGiftStepNext3').addEventListener('click', () => {
    showGiftStep(4);
    toast('第四步 · 生成預覽並提交');
  });
  if ($('#btnGiftStepBack4')) $('#btnGiftStepBack4').addEventListener('click', () => showGiftStep(3));
  showGiftStep(state.giftStep || 1);
}

/* 卡面底紋：以所選離別信物的插圖柔化後輕染全卡，色調與信物相配 */
/* ===== 古風水彩繪本圖庫：依物品類別選用，命中即用精美插圖，未命中即時手繪兜底 ===== */
const ART_LIB = {
  bell: '/legacy/assets/js-005-ad3fedffc37d.webp',
  bird: '/legacy/assets/js-006-df1e1eabb331.webp',
  boat: '/legacy/assets/js-007-7fa134a9588b.webp',
  book: '/legacy/assets/js-008-bde9b8349c9e.webp',
  box: '/legacy/assets/js-009-65e52660dd97.webp',
  flower: '/legacy/assets/js-010-65a4f89f0fc3.webp',
  food: '/legacy/assets/js-011-d18adcd1cbcb.webp',
  heart: '/legacy/assets/js-012-61c014a3d837.webp',
  jade: '/legacy/assets/js-013-01f38f7d5d7b.webp',
  lantern: '/legacy/assets/js-014-209860872c5e.webp',
  letter: '/legacy/assets/js-015-450e9b131d9a.webp',
  moon: '/legacy/assets/js-016-2f706da72789.webp',
  music: '/legacy/assets/js-017-9685638aea1b.webp',
  pen: '/legacy/assets/js-018-1a91907ee208.webp',
  photo: '/legacy/assets/js-019-dd8e4463834c.webp',
  scarf: '/legacy/assets/js-020-92db69f5396e.webp',
  tea: '/legacy/assets/js-021-bf74f3a02057.webp',
  ticket: '/legacy/assets/js-022-efdb5f50d946.webp',
  ting: '/legacy/assets/js-023-ef8e3ca1d0d6.webp',
  umbrella: '/legacy/assets/js-024-277b83cde21e.webp',
  willow: '/legacy/assets/js-025-00cb97d791ca.webp',
  wine: '/legacy/assets/js-026-010c2b5cc976.webp',
};
const ITEM_DECO = {
  liu:    { accent: '#3f7a63', tint: 'linear-gradient(160deg,#f4f7ee,#e4edd9)' },
  jiu:    { accent: '#9c6a24', tint: 'linear-gradient(160deg,#faf3e6,#ecdec4)' },
  ting:   { accent: '#2f5670', tint: 'linear-gradient(160deg,#eef4f8,#dde7ee)' },
  ticket: { accent: '#2f6f8f', tint: 'linear-gradient(160deg,#eef4f7,#dbe6ee)' },
  box:    { accent: '#8a5a2b', tint: 'linear-gradient(160deg,#f8f1e7,#eaddc9)' },
  photo:  { accent: '#4a6b7a', tint: 'linear-gradient(160deg,#f1f5f4,#dfe9e7)' }
};
const DECO_FALLBACK = { art: '', accent: '#8a6a3a', tint: 'linear-gradient(160deg,#f8f2e6,#ecdfc9)' };
function cardDeco(item) {
  if (!item) return DECO_FALLBACK;
  const d = (item.k && ITEM_DECO[item.k]) ? ITEM_DECO[item.k] : DECO_FALLBACK;
  return { art: item.img || state.customArt || '', accent: d.accent, tint: d.tint };
}
function pickRandomDefaultGiftArt() {
  return pickOne(GIFT_DEFAULT_ART);
}
function giftItemArt(item) {
  return (item && item.img) ? item.img : pickRandomDefaultGiftArt();
}

/* ---------- 離別信物 ---------- */
const ITEMS = [
  {
    k: 'liu', name: '柳', era: '古代 · 折柳相贈',
    img: ART_LIB.willow,
    points: [
      '古人送別常在路邊折一枝柳相贈，祝對方一路平安。',
      '「柳」與「留」諧音，折柳就是「留」——想把遠行的人留下來。',
      '《送元二使安西》寫「客舍青青柳色新」，也是借柳寫別情。'
    ]
  },
  {
    k: 'jiu', name: '酒', era: '古代 · 把酒餞行',
    img: ART_LIB.wine,
    points: [
      '古人遠行前，親友會設酒餞行，斟滿一杯，說盡祝福。',
      '酒是送別詩裡最常見的信物，一杯酒就是一句「多保重」。',
      '「勸君更盡一杯酒」——王維把千言萬語都放進這杯酒裡。'
    ]
  },
  {
    k: 'ting', name: '長亭', era: '古代 · 十里一長亭',
    img: ART_LIB.ting,
    points: [
      '古代道路每隔十里設一座亭，供行人歇腳，也成了送別的地方。',
      '送到長亭，往往就要道別了，「長亭」於是成了離別的代稱。',
      '送君千里，終須一別——長亭就是那最後一段同行的路。'
    ]
  },
  {
    k: 'ticket', name: '車票 / 機票', era: '現代 · 一張票一段路',
    img: ART_LIB.ticket,
    points: [
      '一張車票或機票，寫着你出發的時間，也寫着你離開的方向。',
      '古代有「陽關」這道關口，今天有月台與登機口，都是告別的地方。',
      '把它放進贈言卡，就是說：這一程，我記着你。'
    ]
  },
  {
    k: 'box', name: '行李箱', era: '現代 · 裝滿牽掛',
    img: ART_LIB.box,
    points: [
      '行李箱合上的那一刻，就是真的要出發了。',
      '箱子裡裝的是衣物，也是家人和朋友一句句的囑咐。',
      '古代人背的是行囊，現代人拉的是行李箱，心意一樣。'
    ]
  },
  {
    k: 'photo', name: '相片', era: '現代 · 留住時光',
    img: ART_LIB.photo,
    points: [
      '相片把一起走過的日子留下來，想他的時候就翻一翻。',
      '古人有詩，把想念寫進句子；今人有相片，把想念留在畫面。',
      '一張相片，兩地想念——距離遠了，情卻沒有變。'
    ]
  }
];
/** 自訂信物未命中圖庫時的六張預設插圖（獨立於上方六種課堂信物卡片） */
const GIFT_DEFAULT_ART = [
  '/legacy/assets/gift-default-01.png',
  '/legacy/assets/gift-default-02.png',
  '/legacy/assets/gift-default-03.png',
  '/legacy/assets/gift-default-04.png',
  '/legacy/assets/gift-default-05.png',
  '/legacy/assets/gift-default-06.png',
];

/** @returns {typeof ITEMS[number] | null} */
function findPresetGiftItem(raw) {
  const t = String(raw || '').trim();
  if (!t) return null;
  for (const it of ITEMS) {
    if (it.name === t) return it;
    const parts = it.name.split(/[\/／]/).map(s => s.trim()).filter(Boolean);
    if (parts.some(p => p === t)) return it;
  }
  const alias = {
    liu: /^柳(枝|條|樹)?$|^折柳$/,
    jiu: /^酒(壺|杯|樽)?$/,
    ting: /^長亭$/,
    ticket: /^(車票|機票|火車票|登機牌)$/,
    box: /^(行李箱|行李|行囊|箱子)$/,
    photo: /^(相片|照片|合影)$/,
  };
  for (const it of ITEMS) {
    const re = alias[it.k];
    if (re && re.test(t)) return it;
  }
  return null;
}

/* 每首都是寫完整的七言絕句：起句寫景、承句敘別、轉句仄收（不押韻）、合句祝願；
   第 1、2、4 句同韻，整首一氣讀下，不再逐句拼湊 */
const QUATRAINS = [
  /* 柳 —— 折柳相贈 */
  { item:'liu', theme:'general', lines:['春風吹綠柳絲長','折下一枝在路旁','路上風霜多保重','願你平安回故鄉'] },
  { item:'liu', theme:'general', lines:['門前楊柳綠如絲','折柳一枝贈故知','此去路途多珍重','願你平安有歸期'] },
  { item:'liu', theme:'general', lines:['柳條青青拂人衣','折下一枝送君歸','千言萬語說不盡','願你平安早早回'] },
  /* 酒 —— 把酒餞行 */
  { item:'jiu', theme:'general', lines:['斟滿濁酒勸君嘗','出了城門是遠方','千言萬語說不盡','願你前程亮堂堂'] },
  { item:'jiu', theme:'general', lines:['一杯老酒暖人心','記得家鄉有親人','前路風霜多保重','願你平安事事順'] },
  { item:'jiu', theme:'general', lines:['濁酒一杯情意真','舉杯相敬在黃昏','分別的話說不盡','願你一路走得穩'] },
  /* 長亭 —— 十里相送 */
  { item:'ting', theme:'general', lines:['十里長亭柳色青','一路相送多少情','前面路途多珍重','願你此去總順風'] },
  { item:'ting', theme:'general', lines:['一走一送到了城','長亭短亭都是情','送君千里終須別','願你此去步步平'] },
  /* 車票 / 機票 */
  { item:'ticket', theme:'travel', lines:['一張車票在手邊','站台相送話難完','千句囑咐叮嚀你','願你一路都平安'] },
  { item:'ticket', theme:'travel', lines:['汽笛一聲催人走','握着車票不放手','這一別天南地北','願你平安常回首'] },
  { item:'ticket', theme:'travel', lines:['手握車票望窗外','風景向後飛得快','到了他鄉記得我','願你平安樂開懷'] },
  /* 行李箱 */
  { item:'box', theme:'travel', lines:['行李裝好出了門','箱子雖小情意深','孤身在外多珍重','願你他鄉事事順'] },
  { item:'box', theme:'travel', lines:['箱子拉好向前闖','一步一步走他鄉','路上風霜多珍重','願你平安到遠方'] },
  /* 相片 */
  { item:'photo', theme:'miss', lines:['一張相片記當年','那時我們在河邊','如今各自奔前路','願你心裏常溫暖'] },
  { item:'photo', theme:'miss', lines:['一張相片舊時光','記着那年笑臉龐','相隔千里常想你','願你平安心裏亮'] },
  { item:'photo', theme:'miss', lines:['相片一翻心就暖','舊日光陰在眼前','相隔再遠也記得','願你平安歲歲甜'] },
  /* 遠行 */
  { item:null, theme:'travel', lines:['一出家門路幾千','山高水遠到天邊','有空常寄一封信','願你平安每一天'] },
  { item:null, theme:'travel', lines:['窗外風吹楊柳青','一路相送多少情','不管前程多遙遠','願你此去步步平'] },
  /* 畢業 · 校園 */
  { item:null, theme:'school', lines:['校園一別又何年','操場笑聲在耳邊','不管前路多遙遠','願你前程有晴天'] },
  { item:null, theme:'school', lines:['三年同窗情最深','一起走過那青春','分別不是不再見','願你前程總稱心'] },
  { item:null, theme:'school', lines:['城東小樓燈火明','同窗幾載最真情','分別不是不再見','願你前程一片晴'] },
  /* 思念 · 問候 */
  { item:null, theme:'miss', lines:['江邊柳色綠如詩','送君千里到江堤','相隔千里常想你','願你與我常相知'] },
  { item:null, theme:'miss', lines:['一封短信寄知音','隔山隔水也相親','這些年來多謝你','願你天天都開心'] },
  { item:null, theme:'miss', lines:['一封短信問平安','隔山隔水也想念','這些年來多謝你','願你天天笑開顏'] },
  /* 通用 */
  { item:null, theme:'general', lines:['今日一別莫心傷','天南地北各一方','有空常寄一封信','願你前程亮堂堂'] },
  { item:null, theme:'general', lines:['世事聚散總有緣','今日分別在眼前','前路風霜多保重','願你平安又一年'] }
];

function pickOne(a) { return a[Math.floor(Math.random() * a.length)]; }

function chosenItem() {
  if (!state.itemChosen) return null;
  const label = state.itemDisplayName || state.itemCustomName;
  if (state.itemChosen === 'custom') {
    return { k: 'custom', name: label || '自訂信物', img: state.artUrl || state.customArt || '' };
  }
  const it = ITEMS.find(x => x.k === state.itemChosen) || null;
  if (!it) return null;
  return {
    k: it.k,
    name: label || it.name,
    era: it.era,
    img: state.artUrl || giftItemArt(it),
  };
}

/* 點卡片後，把解釋框帶到眼前，不必自己往下找 */
function scrollInfoIntoView(){
  const box = $('#itemInfo');
  if (!box || box.classList.contains('hidden')) return;
  requestAnimationFrame(() => {
    try { box.scrollIntoView({ behavior:'smooth', block:'center' }); }
    catch (e) { box.scrollIntoView(); }
  });
}

function renderItems() {
  const box = $('#itemPick');
  if (!box) return;
  box.innerHTML = '';
  box.classList.remove('hidden');
  box.setAttribute('aria-hidden', 'false');
  const locked = giftFormLocked();
  ITEMS.forEach(it => {
    const b = document.createElement('button');
    b.type = 'button';
    const picked = state.itemChosen === it.k;
    const viewing = state.itemPick === it.k;
    b.className = 'gift-item' + (viewing ? ' view' : '') + (picked ? ' picked' : '');
    b.dataset.k = it.k;
    if (locked) b.setAttribute('aria-disabled', 'true');
    const thumb = giftItemArt(it);
    b.innerHTML = '<div class="gift-thumb">' + giftArtImgTag(thumb, it.name + ' 古風水彩插圖', it.name) + '</div>' +
      '<p class="gift-name">' + esc(it.name) + '</p>' +
      '<p class="gift-era">' + esc(it.era) + '</p>' +
      (picked ? '<span class="gift-flag">已選為代表</span>' : (viewing ? '<span class="gift-flag view">查看中</span>' : ''));
    b.addEventListener('click', () => {
      if (giftFormLocked()) { toast('已提交，無法再換信物'); return; }
      state.itemPick = it.k;
      const inp = $('#itemCustom');
      if (inp) inp.value = '';
      renderItems();
      renderItemInfo();
      scrollInfoIntoView();
    });
    box.appendChild(b);
  });
  if (state.itemChosen === 'custom') {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'gift-item' + (state.itemPick === 'custom' ? ' view' : '') + ' picked';
    const label = state.itemDisplayName || state.itemCustomName || '自訂信物';
    b.innerHTML = '<div class="gift-thumb">' +
      giftArtImgTag(state.artUrl || state.customArt, label + ' 插圖', label) + '</div>' +
      '<p class="gift-name">' + esc(label) + '</p>' +
      '<p class="gift-era">自訂 · 你輸入的信物</p>' +
      '<span class="gift-flag">已選為代表</span>';
    b.addEventListener('click', () => {
      state.itemPick = 'custom';
      renderItems();
      renderItemInfo();
      scrollInfoIntoView();
    });
    box.appendChild(b);
  }
  const tal = $('#itemTally');
  if (tal) {
    const c = chosenItem();
    tal.textContent = c ? '代表物品：' + c.name : '尚未選擇代表物品';
    tal.classList.toggle('chip-sel', !!c);
  }
}

function renderItemInfo() {
  const box = $('#itemInfo');
  if (!box) return;
  if (state.giftArtLoading) {
    box.classList.add('hidden');
    box.innerHTML = '';
    return;
  }
  let it = null;
  let preview = false;
  if (state.itemChosen === 'custom') {
    if (!state.itemCustomName && !state.giftArtLoading) {
      box.classList.add('hidden');
      box.innerHTML = '';
      return;
    }
    it = {
      name: state.itemDisplayName || state.itemCustomName || '信物',
      era: (state.giftMatchKind || '').indexOf('preset100') === 0
        ? '自訂 · 預製古風水彩'
        : '自訂 · 預設插圖配對',
      img: state.artUrl || state.customArt,
      points: [
        '這是你自己輸入的物品，它對你和收卡人有著特別的意義。',
        state.giftMatchNote || '已從預設備用插圖中隨機配對一張，會印在贈言卡上並作底紋。',
      ],
    };
  } else if (state.itemChosen) {
    const raw = ITEMS.find(x => x.k === state.itemChosen) || null;
    it = raw
      ? {
          name: state.itemDisplayName || raw.name,
          era: raw.era,
          points: state.giftMatchNote
            ? [state.giftMatchNote].concat(raw.points.slice(0, 1))
            : raw.points,
          img: state.artUrl || giftItemArt(raw),
        }
      : null;
  } else if (state.itemPick && state.itemPick !== 'custom') {
    const raw = ITEMS.find(x => x.k === state.itemPick) || null;
    if (raw) {
      preview = true;
      it = {
        name: raw.name,
        era: raw.era,
        points: raw.points,
        img: giftItemArt(raw),
      };
    }
  }
  if (!it) {
    box.classList.add('hidden');
    box.innerHTML = '';
    return;
  }
  box.classList.remove('hidden');
  const imgSrc = it.img || makeCustomArt(it.name);
  const artWrap = '<div class="card-art shrink-0" style="flex:0 0 74px; height:74px;">' +
      giftArtImgTag(imgSrc, it.name + ' 古風水彩插圖', it.name) + '</div>';
  const pickBtn = preview
    ? '<div class="mt-3 flex flex-wrap items-center gap-2.5">' +
        '<button id="btnItemPick" type="button" class="btn btn-primary px-4 py-2 text-[20px]">選這件作為代表</button>' +
        '<span class="text-[18px] text-[#8a7a62]">選定後，贈言卡會以它作底紋，並配上同樣的插圖</span></div>'
    : '<p class="mt-3 text-[18px] text-[#8a7a62]">已選為代表信物；贈言卡會以它作底紋，並配上同樣的插圖。</p>';
  box.innerHTML = '<div class="flex flex-wrap gap-3.5 items-start">' +
      artWrap +
      '<div class="flex-1 min-w-[200px]">' +
        '<p class="text-[22px] font-bold">' + esc(it.name) +
          '<span class="text-[17px] text-[#8a7a62] ml-2 font-normal">' + esc(it.era) + '</span></p>' +
        '<ul class="mt-2 space-y-1 text-[20px] text-[#6d6152] leading-relaxed">' +
          it.points.map(p => '<li>· ' + esc(p) + '</li>').join('') + '</ul>' +
        pickBtn +
      '</div>' +
    '</div>';
  if (preview) scrollInfoIntoView();
}
async function handleItemPickConfirm() {
  if (giftFormLocked()) { toast('已提交，無法再換信物'); return; }
  const k = state.itemPick;
  if (!k || k === 'custom') return;
  if (state.itemChosen === k) { toast('這件已經是代表物品了'); return; }
  const it = ITEMS.find(x => x.k === k);
  if (!it) return;
  const result = await confirmStudentGiftItem(it.name);
  if (!result.ok) {
    toast('無法載入插圖，請稍後再試');
    return;
  }
  addScore(1, '離別信物 +1 ★');
  toast(result.note || '已選定課堂信物：' + it.name);
}

/* ============================================================
   自訂信物 → 古風水彩繪本插圖（現場依物品形象生成）
   先把物品歸類，再用宣紙暈染 + 水彩簡筆畫出對應形象；
   歸不了類的物品，退回「宣紙題名」樣式，任何輸入都能出圖。
============================================================ */
const ITEM_RULES = [
  ['letter',  /信|箋|情書|郵|卡片|明信|字條|留言|便條|賀卡/],
  ['book',    /書|課本|筆記|日記|詩集|繪本|本子|冊/],
  ['pen',     /筆|墨|硯|簽/],
  ['flower',  /花|梅|蘭|菊|桃|荷|玫瑰|櫻|桂|茉莉|牡丹|蕾/],
  ['music',   /琴|笛|簫|箏|弦|吉他|口琴|鼓|樂器|歌|曲|音樂|cd|CD|唱片|光碟|專輯|disk/i],
  ['willow',  /柳|樹|枝|葉|竹|草|松|藤/],
  ['tea',     /茶|茗/],
  ['wine',    /酒|觴|杯|壺|醇/],
  ['scarf',   /圍巾|巾|衣|帽|手套|毛衣|外套|披肩|布/],
  ['jade',    /玉|墜|珠|鏈|戒|飾|鐲|簪|釵|項鍊|手環/],
  ['boat',    /船|舟|帆|艇|槳/],
  ['ticket',  /票|登機|車票|機票|門票/],
  ['bird',    /鳥|雁|鶴|燕|蝶|鴿|雀|翔/],
  ['lantern', /燈|籠|燭|蠟/],
  ['umbrella',/傘/],
  ['bell',    /鈴|鐘|磬/],
  ['photo',   /相|照|框|影|底片/],
  ['food',    /糖|蛋糕|巧|餅|果|糰|餃|麵|食|糕|粽/],
  ['moon',    /月|星|夜|宵/],
  ['heart',   /心|結|緣|願|愛/],
  ['ting',    /長亭|亭|驛站|驛|廊|樓臺|城樓/],
  ['box',     /行李|箱|背包|行囊|袱|袋/]
];
function classifyItem(name) {
  const s = String(name || '');
  for (const rule of ITEM_RULES) { if (rule[1].test(s)) return rule[0]; }
  return 'generic';
}

function lookupPresetArt100(raw) {
  try {
    if (typeof PresetGiftArt !== 'undefined' && PresetGiftArt && typeof PresetGiftArt.findPresetArt100 === 'function') {
      return PresetGiftArt.findPresetArt100(raw);
    }
  } catch (_) { /* ignore */ }
  return null;
}

function lookupPresetArtSearchLocal(raw) {
  try {
    if (typeof PresetGiftArt !== 'undefined' && PresetGiftArt && typeof PresetGiftArt.searchPresetArt100 === 'function') {
      return PresetGiftArt.searchPresetArt100(raw);
    }
  } catch (_) { /* ignore */ }
  return null;
}

function giftResultFromPreset100(userLabel, art100, matchKind) {
  const kind = matchKind || 'preset100';
  const noteByKind = {
    preset100: '已配對預製古風水彩插圖「' + art100.name + '」。',
    preset100_search: '已從預製插圖庫中配對「' + art100.name + '」。',
    preset100_agent: 'AI 已從預製插圖庫中挑選「' + art100.name + '」。',
  };
  const note = noteByKind[kind] || noteByKind.preset100;
  return {
    userLabel,
    displayName: art100.name,
    itemKey: 'custom',
    art: art100.url,
    matched: kind,
    note,
  };
}

/** Server agent + fuzzy search over pre-generated arts (typed input only). */
async function lookupPresetArtSmart(raw) {
  const userLabel = String(raw || '').trim();
  if (!userLabel) return null;

  const exact = lookupPresetArt100(userLabel);
  if (exact) return { art100: exact, matchKind: 'preset100' };

  if (classroomSessionAuth()) {
    try {
      const { ok, data } = await classroomFetchJson('/api/ai/match-preset-art', {
        method: 'POST',
        timeoutMs: 32000,
        body: { itemName: userLabel },
      });
      if (ok && data && data.matched && data.imageUrl) {
        return {
          art100: { name: data.name, url: data.imageUrl },
          matchKind: data.matchKind || 'preset100_search',
        };
      }
    } catch (_) { /* fall through to local search */ }
  }

  const local = lookupPresetArtSearchLocal(userLabel);
  if (local) return { art100: local, matchKind: 'preset100_search' };
  return null;
}

/**
 * Typed item name: search pre-generated arts (agent + fuzzy), then six presets, else random default.
 * @param {string} raw
 */
async function resolveGiftItemFromInput(raw) {
  const userLabel = String(raw || '').trim();
  if (!userLabel) return null;

  const classroom = findPresetGiftItem(userLabel);
  if (classroom && !lookupPresetArt100(userLabel)) {
    const art = giftItemArt(classroom);
    return {
      userLabel,
      displayName: classroom.name,
      itemKey: classroom.k,
      art,
      matched: 'preset',
      preset: classroom,
      note: '已認得課堂信物「' + classroom.name + '」。',
    };
  }

  const smart = await lookupPresetArtSmart(userLabel);
  if (smart && smart.art100) {
    return giftResultFromPreset100(userLabel, smart.art100, smart.matchKind);
  }

  if (classroom) {
    const art = giftItemArt(classroom);
    return {
      userLabel,
      displayName: classroom.name,
      itemKey: classroom.k,
      art,
      matched: 'preset',
      preset: classroom,
      note: '已認得課堂信物「' + classroom.name + '」。',
    };
  }

  const art = pickRandomDefaultGiftArt();
  return {
    userLabel,
    displayName: userLabel,
    itemKey: 'custom',
    art,
    matched: 'default',
    note: '「' + userLabel + '」找不到合適的預製插圖，已隨機配對一張預設備用插圖。',
  };
}
const ART_INK = '#3f3830';
function escapeXml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}
function artDefs() {
  return '<defs>' +
    '<linearGradient id="artSky" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#fbf6ea"/><stop offset=".58" stop-color="#f3ecda"/><stop offset="1" stop-color="#e9e1cc"/>' +
    '</linearGradient>' +
    '<filter id="artGrain" x="0" y="0" width="100%" height="100%">' +
      '<feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="3" seed="11"/>' +
      '<feColorMatrix type="saturate" values="0"/>' +
    '</filter>' +
    '<filter id="artWash" x="-25%" y="-25%" width="150%" height="150%">' +
      '<feGaussianBlur stdDeviation="14"/>' +
    '</filter>' +
    '<filter id="artSoft" x="-20%" y="-20%" width="140%" height="140%">' +
      '<feGaussianBlur stdDeviation="3"/>' +
    '</filter>' +
    '<filter id="artEdge" x="-15%" y="-15%" width="130%" height="130%">' +
      '<feTurbulence type="fractalNoise" baseFrequency=".02" numOctaves="3" seed="17" result="ea"/>' +
      '<feDisplacementMap in="SourceGraphic" in2="ea" scale="8" xChannelSelector="R" yChannelSelector="G"/>' +
      '<feGaussianBlur stdDeviation=".8"/>' +
    '</filter>' +
  '</defs>';
}
function artSeal() {
  return '<rect x="0" y="0" width="76" height="76" rx="8" fill="rgba(179,64,47,.9)"/>' +
    '<text x="38" y="53" text-anchor="middle" font-family=\'"Free HK Kai 4700","AR PL UKai TW","標楷體",serif\' font-size="40" font-weight="700" fill="#fff6ef">贈</text>';
}
/* 各類信物的水彩簡筆形象 */
const ITEM_DRAW = {
  letter: () => '<g filter="url(#artEdge)">' +
      '<rect x="198" y="212" width="244" height="178" rx="10" fill="#fdfaf1" stroke="' + ART_INK + '" stroke-width="3.2"/>' +
      '<path d="M204 222 L320 314 L436 222" fill="none" stroke="#b08d63" stroke-width="3.4" stroke-linejoin="round" opacity=".85"/>' +
    '</g>' +
    '<circle cx="396" cy="350" r="26" fill="none" stroke="#b3402f" stroke-width="3.2" opacity=".5"/>' +
    '<path d="M384 350 h24 M396 338 v24" stroke="#b3402f" stroke-width="2.4" opacity=".45"/>',
  book: () => '<g filter="url(#artEdge)">' +
      '<path d="M204 228 h116 v190 h-116 z" fill="#f3e8ce" stroke="' + ART_INK + '" stroke-width="3.2"/>' +
      '<path d="M320 228 h116 v190 h-116 z" fill="#e9dab9" stroke="' + ART_INK + '" stroke-width="3.2"/>' +
      '<path d="M320 228 v190" stroke="' + ART_INK + '" stroke-width="4"/>' +
    '</g>' +
    '<g stroke="#a89367" stroke-width="3" stroke-linecap="round" opacity=".62">' +
      '<path d="M230 270 h66"/><path d="M230 298 h66"/><path d="M230 326 h48"/>' +
      '<path d="M344 270 h66"/><path d="M344 298 h66"/><path d="M344 326 h48"/>' +
    '</g>',
  pen: () => '<g transform="rotate(-34 320 320)">' +
      '<g filter="url(#artEdge)">' +
        '<rect x="301" y="164" width="38" height="232" rx="14" fill="#c9a271" stroke="' + ART_INK + '" stroke-width="3.2"/>' +
        '<rect x="301" y="192" width="38" height="24" fill="#b3402f" opacity=".85"/>' +
        '<path d="M301 396 h38 l-19 62 z" fill="#4b4239" stroke="' + ART_INK + '" stroke-width="3"/>' +
      '</g>' +
    '</g>' +
    '<ellipse cx="352" cy="486" rx="30" ry="10" fill="rgba(47,58,86,.3)" filter="url(#artWash)"/>',
  flower: () => {
    const cx = 320, cy = 296;
    let petals = '';
    for (let i = 0; i < 6; i++) {
      petals += '<ellipse cx="' + cx + '" cy="' + (cy - 58) + '" rx="30" ry="58" fill="' + (i % 2 ? '#e7a4b0' : '#f0bcc4') + '" opacity=".68" transform="rotate(' + (i * 60) + ' ' + cx + ' ' + cy + ')"/>';
    }
    return '<g filter="url(#artSoft)">' + petals + '</g>' +
      '<g filter="url(#artEdge)">' +
        '<circle cx="' + cx + '" cy="' + cy + '" r="26" fill="#e8bd45" opacity=".9"/>' +
        '<circle cx="' + cx + '" cy="' + cy + '" r="26" fill="none" stroke="' + ART_INK + '" stroke-width="2.4" opacity=".5"/>' +
        '<path d="M320 352 q-10 74 6 130" fill="none" stroke="#6d9a6f" stroke-width="7" stroke-linecap="round" opacity=".9"/>' +
        '<path d="M324 420 q-54 -12 -72 -48 q42 -6 72 48z" fill="#7fae7f" opacity=".82"/>' +
        '<path d="M328 458 q52 -14 68 -46 q-40 -4 -68 46z" fill="#8cba88" opacity=".82"/>' +
      '</g>';
  },
  willow: () => {
    const leaf = (x, y, r) => '<ellipse cx="' + x + '" cy="' + y + '" rx="9" ry="19" fill="#79a87d" opacity=".72" transform="rotate(' + r + ' ' + x + ' ' + y + ')"/>';
    const tones = ['#6f9c74', '#7aa87e', '#88b489'];
    let s = '<g filter="url(#artSoft)">';
    tones.forEach((tone, k) => {
      const x0 = 246 + k * 74, xc = x0 - 14, x2 = x0 - 42 - k * 8;
      s += '<path d="M' + x0 + ' 148 Q' + xc + ' 306 ' + x2 + ' 470" fill="none" stroke="' + tone + '" stroke-width="6" stroke-linecap="round" opacity=".85"/>';
      for (let i = 1; i <= 6; i++) {
        const t = i / 7, mt = 1 - t;
        const px = mt * mt * x0 + 2 * mt * t * xc + t * t * x2;
        const py = mt * mt * 148 + 2 * mt * t * 306 + t * t * 470;
        s += leaf(px + 14, py, 44 + i * 7) + leaf(px - 14, py + 7, -44 - i * 7);
      }
    });
    return s + '</g>';
  },
  tea: () => '<g filter="url(#artEdge)">' +
      '<path d="M258 300 q-24 86 62 94 q86 8 62 -94 z" fill="#cfd9c8" stroke="' + ART_INK + '" stroke-width="3.2"/>' +
      '<ellipse cx="320" cy="300" rx="62" ry="16" fill="#dde5d6" stroke="' + ART_INK + '" stroke-width="3"/>' +
      '<ellipse cx="320" cy="286" rx="16" ry="8" fill="#b9c6b2" stroke="' + ART_INK + '" stroke-width="2.6"/>' +
      '<path d="M382 322 q56 22 38 76" fill="none" stroke="' + ART_INK + '" stroke-width="3.4"/>' +
      '<path d="M258 326 q-54 18 -36 66" fill="none" stroke="' + ART_INK + '" stroke-width="3.4"/>' +
    '</g>' +
    '<g fill="none" stroke="#9fb3a0" stroke-width="3" stroke-linecap="round" opacity=".62">' +
      '<path d="M300 262 q-14 -26 4 -44"/><path d="M330 254 q12 -24 -2 -40"/>' +
    '</g>',
  wine: () => '<g filter="url(#artEdge)">' +
      '<path d="M262 292 q-26 88 58 96 q84 8 58 -96 z" fill="#cbb08a" stroke="' + ART_INK + '" stroke-width="3.2"/>' +
      '<ellipse cx="320" cy="292" rx="58" ry="15" fill="#dcc49e" stroke="' + ART_INK + '" stroke-width="3"/>' +
      '<ellipse cx="320" cy="278" rx="15" ry="7" fill="#b7976a" stroke="' + ART_INK + '" stroke-width="2.6"/>' +
      '<path d="M376 312 q56 20 38 74" fill="none" stroke="' + ART_INK + '" stroke-width="3.4"/>' +
    '</g>' +
    '<g filter="url(#artEdge)">' +
      '<path d="M206 424 q0 46 42 46 q42 0 42 -46 z" fill="#eadfc7" stroke="' + ART_INK + '" stroke-width="3.2"/>' +
      '<path d="M248 424 v-16" stroke="' + ART_INK + '" stroke-width="3.2"/>' +
      '<ellipse cx="248" cy="424" rx="42" ry="10" fill="#d9c7a4" opacity=".7"/>' +
    '</g>',
  music: () => '<g transform="rotate(-30 320 320)">' +
      '<g filter="url(#artEdge)">' +
        '<rect x="300" y="172" width="34" height="292" rx="17" fill="#d9c390" stroke="' + ART_INK + '" stroke-width="3.2"/>' +
        '<rect x="300" y="172" width="34" height="20" rx="10" fill="#b3402f" opacity=".85"/>' +
        '<g fill="#8a6a3a" opacity=".8">' +
          '<circle cx="317" cy="238" r="6"/><circle cx="317" cy="288" r="6"/><circle cx="317" cy="338" r="6"/><circle cx="317" cy="388" r="6"/>' +
        '</g>' +
      '</g>' +
    '</g>' +
    '<path d="M372 470 q26 34 8 62" fill="none" stroke="#b3402f" stroke-width="3.2" opacity=".8"/>',
  scarf: () => '<g filter="url(#artEdge)">' +
      '<path d="M232 214 q88 -32 176 0 q-10 46 -22 88 q-70 -22 -132 0 q-12 -42 -22 -88z" fill="#c98a92" stroke="' + ART_INK + '" stroke-width="3.2"/>' +
      '<path d="M262 300 q-8 82 -16 124 l32 6 q10 -72 12 -128z" fill="#bd7d86" stroke="' + ART_INK + '" stroke-width="3"/>' +
      '<path d="M378 300 q12 80 22 122 l-32 8 q-16 -70 -20 -128z" fill="#c98a92" stroke="' + ART_INK + '" stroke-width="3"/>' +
    '</g>' +
    '<g stroke="#8e5f66" stroke-width="3" fill="none" opacity=".58">' +
      '<path d="M240 238 q84 -26 168 0"/><path d="M244 262 q80 -22 156 0"/>' +
    '</g>',
  jade: () => '<g filter="url(#artSoft)">' +
      '<ellipse cx="320" cy="336" rx="74" ry="82" fill="#8fc0ae" opacity=".72"/>' +
      '<ellipse cx="298" cy="312" rx="26" ry="30" fill="#cdeae0" opacity=".6"/>' +
    '</g>' +
    '<g filter="url(#artEdge)">' +
      '<ellipse cx="320" cy="336" rx="74" ry="82" fill="none" stroke="' + ART_INK + '" stroke-width="3"/>' +
      '<path d="M288 258 q10 -62 32 -84 q22 22 32 84" fill="none" stroke="#b3402f" stroke-width="4"/>' +
      '<path d="M320 174 l-14 28 M320 174 l14 28" fill="none" stroke="#b3402f" stroke-width="3"/>' +
      '<path d="M320 418 q-8 44 -20 60 M320 418 q8 44 20 60" fill="none" stroke="#b3402f" stroke-width="3.4"/>' +
    '</g>',
  boat: () => '<g filter="url(#artEdge)">' +
      '<path d="M210 382 q110 34 220 0 l-26 48 q-84 22 -168 0z" fill="#c3a175" stroke="' + ART_INK + '" stroke-width="3.2"/>' +
      '<path d="M318 190 v190" stroke="' + ART_INK + '" stroke-width="4"/>' +
      '<path d="M318 206 q76 46 68 128 l-68 0z" fill="#f4ead4" stroke="' + ART_INK + '" stroke-width="3"/>' +
      '<path d="M306 232 q-60 44 -54 106 l54 0z" fill="#e8d9bb" stroke="' + ART_INK + '" stroke-width="3"/>' +
    '</g>' +
    '<g fill="none" stroke="#8fb6c0" stroke-width="3" opacity=".7">' +
      '<path d="M178 462 q40 -14 80 0 q40 14 80 0 q40 -14 80 0"/>' +
      '<path d="M212 496 q40 -14 80 0 q40 14 80 0"/>' +
    '</g>',
  ticket: () => '<g filter="url(#artEdge)">' +
      '<rect x="196" y="252" width="248" height="132" rx="12" fill="#f6efe0" stroke="' + ART_INK + '" stroke-width="3.2"/>' +
      '<path d="M328 256 v124" stroke="#b08d63" stroke-width="3" stroke-dasharray="9 8"/>' +
    '</g>' +
    '<g stroke="#9c8b6e" stroke-width="3" stroke-linecap="round" opacity=".62">' +
      '<path d="M222 292 h72"/><path d="M222 318 h56"/><path d="M356 292 h60"/><path d="M356 318 h46"/>' +
    '</g>' +
    '<circle cx="328" cy="252" r="10" fill="#f8f2e5" stroke="' + ART_INK + '" stroke-width="2.6"/>' +
    '<circle cx="328" cy="384" r="10" fill="#f8f2e5" stroke="' + ART_INK + '" stroke-width="2.6"/>',
  bird: () => '<g fill="none" stroke="' + ART_INK + '" stroke-width="4" stroke-linecap="round" opacity=".76">' +
      '<path d="M232 296 q42 -36 84 0 q42 -36 84 0"/>' +
    '</g>' +
    '<g fill="none" stroke="#7c8d88" stroke-width="3" stroke-linecap="round" opacity=".66">' +
      '<path d="M258 364 q27 -22 54 0 q27 -22 54 0"/>' +
      '<path d="M286 420 q20 -16 40 0 q20 -16 40 0"/>' +
    '</g>',
  lantern: () => '<g filter="url(#artEdge)">' +
      '<ellipse cx="320" cy="326" rx="88" ry="102" fill="#cc5a4c" opacity=".9" stroke="' + ART_INK + '" stroke-width="3.2"/>' +
      '<rect x="264" y="206" width="112" height="24" rx="6" fill="#a8453c" stroke="' + ART_INK + '" stroke-width="3"/>' +
      '<rect x="264" y="422" width="112" height="24" rx="6" fill="#a8453c" stroke="' + ART_INK + '" stroke-width="3"/>' +
    '</g>' +
    '<g fill="none" stroke="#8f3b34" stroke-width="2.6" opacity=".48">' +
      '<path d="M320 230 v192"/><path d="M280 232 q-30 94 0 188"/><path d="M360 232 q30 94 0 188"/>' +
    '</g>' +
    '<g fill="none" stroke="#c9a24a" stroke-width="3.4" opacity=".85">' +
      '<path d="M320 446 v20 M304 466 v44 M336 466 v44 M320 466 v52"/>' +
    '</g>',
  umbrella: () => '<g filter="url(#artEdge)">' +
      '<path d="M178 336 q142 -200 284 0 q-71 -30 -142 0 q-71 -30 -142 0z" fill="#7fa8c4" stroke="' + ART_INK + '" stroke-width="3.2"/>' +
      '<path d="M320 140 v300" stroke="' + ART_INK + '" stroke-width="4"/>' +
      '<path d="M320 440 q0 42 -40 42 q-26 0 -30 -26" fill="none" stroke="' + ART_INK + '" stroke-width="4"/>' +
    '</g>' +
    '<g fill="none" stroke="#4f7a99" stroke-width="2.6" opacity=".52">' +
      '<path d="M248 300 q72 -42 144 0"/><path d="M320 140 q-54 84 -62 192 M320 140 q54 84 62 192"/>' +
    '</g>',
  bell: () => '<g filter="url(#artEdge)">' +
      '<path d="M276 306 q0 -78 44 -78 q44 0 44 78 q0 40 -88 0z" fill="#d2dbc9" stroke="' + ART_INK + '" stroke-width="3.2"/>' +
      '<path d="M320 146 v84" stroke="' + ART_INK + '" stroke-width="3"/>' +
      '<ellipse cx="320" cy="306" rx="44" ry="12" fill="#bcc7b2" stroke="' + ART_INK + '" stroke-width="3"/>' +
      '<path d="M320 318 v42" stroke="' + ART_INK + '" stroke-width="3"/>' +
      '<path d="M320 360 l-13 -18 h26z" fill="#9fb097" stroke="' + ART_INK + '" stroke-width="2.6"/>' +
    '</g>' +
    '<path d="M320 384 q-32 42 -74 48" fill="none" stroke="#8fa888" stroke-width="3" opacity=".66"/>',
  photo: () => '<g filter="url(#artEdge)">' +
      '<rect x="204" y="220" width="232" height="200" rx="8" fill="#fdfaf1" stroke="' + ART_INK + '" stroke-width="3.2"/>' +
      '<rect x="224" y="240" width="192" height="160" fill="#cfe0dd" stroke="' + ART_INK + '" stroke-width="2.6"/>' +
    '</g>' +
    '<circle cx="374" cy="280" r="18" fill="#e8b64a" opacity=".88"/>' +
    '<path d="M224 372 l60 -68 l50 48 l38 -36 l44 56z" fill="#8fb29f" opacity=".82"/>',
  food: () => '<g filter="url(#artEdge)">' +
      '<ellipse cx="320" cy="326" rx="86" ry="66" fill="#e0a9b6" stroke="' + ART_INK + '" stroke-width="3.2"/>' +
      '<path d="M234 326 l-60 -40 v80z" fill="#d193a2" stroke="' + ART_INK + '" stroke-width="3"/>' +
      '<path d="M406 326 l60 -40 v80z" fill="#d193a2" stroke="' + ART_INK + '" stroke-width="3"/>' +
    '</g>' +
    '<g fill="none" stroke="#b97f8d" stroke-width="3" opacity=".68">' +
      '<path d="M272 300 q48 -22 96 0"/><path d="M272 352 q48 22 96 0"/>' +
    '</g>',
  moon: () => '<g filter="url(#artSoft)">' +
      '<path d="M372 188 a86 86 0 1 0 0 240 a68 68 0 1 1 0 -240z" fill="#e9d9a6" opacity=".92"/>' +
    '</g>' +
    '<path d="M372 188 a86 86 0 1 0 0 240 a68 68 0 1 1 0 -240z" fill="none" stroke="' + ART_INK + '" stroke-width="3" opacity=".66"/>' +
    '<g fill="#d9c886" opacity=".85">' +
      '<path d="M224 244 l9 20 l20 9 l-20 9 l-9 20 l-9 -20 l-20 -9 l20 -9z"/>' +
      '<path d="M262 356 l6 13 l13 6 l-13 6 l-6 13 l-6 -13 l-13 -6 l13 -6z"/>' +
      '<path d="M196 400 l5 12 l12 5 l-12 5 l-5 12 l-5 -12 l-12 -5 l12 -5z"/>' +
    '</g>',
  heart: () => {
    const P = 'M320 382 C246 322 218 286 218 250 C218 213 250 190 283 199 C303 204 315 218 320 232 C325 218 337 204 357 199 C390 190 422 213 422 250 C422 286 394 322 320 382z';
    return '<g filter="url(#artSoft)"><path d="' + P + '" fill="#d3797f" opacity=".8"/></g>' +
      '<path d="' + P + '" fill="none" stroke="' + ART_INK + '" stroke-width="3.2" opacity=".72"/>';
  },
  ting: () => '<g filter="url(#artEdge)">' +
      '<rect x="176" y="428" width="288" height="22" rx="5" fill="#cdc1a2" stroke="' + ART_INK + '" stroke-width="3"/>' +
      '<path d="M126 280 Q320 168 514 280 Q432 250 320 258 Q208 250 126 280 Z" fill="#8fa091" stroke="' + ART_INK + '" stroke-width="3.2"/>' +
      '<path d="M258 200 q62 -40 124 0 l-8 42 q-54 -18 -108 0 z" fill="#9fb09b" stroke="' + ART_INK + '" stroke-width="2.8"/>' +
      '<circle cx="320" cy="188" r="9" fill="#b08d63" stroke="' + ART_INK + '" stroke-width="2.6"/>' +
      '<rect x="214" y="292" width="20" height="138" fill="#b08d63" stroke="' + ART_INK + '" stroke-width="2.6"/>' +
      '<rect x="406" y="292" width="20" height="138" fill="#b08d63" stroke="' + ART_INK + '" stroke-width="2.6"/>' +
      '<rect x="310" y="292" width="18" height="138" fill="#bd9a6e" stroke="' + ART_INK + '" stroke-width="2.4"/>' +
    '</g>' +
    '<g fill="none" stroke="#8a6a3a" stroke-width="2.6" opacity=".62">' +
      '<path d="M234 356 h172"/><path d="M234 386 h172"/>' +
      '<path d="M262 356 v30"/><path d="M320 356 v30"/><path d="M378 356 v30"/>' +
    '</g>' +
    '<ellipse cx="146" cy="438" rx="48" ry="20" fill="#a9c4a4" opacity=".6" filter="url(#artSoft)"/>' +
    '<ellipse cx="498" cy="440" rx="44" ry="18" fill="#a9c4a4" opacity=".55" filter="url(#artSoft)"/>',
  box: () => '<g filter="url(#artEdge)">' +
      '<rect x="212" y="246" width="216" height="216" rx="20" fill="#c6a06d" stroke="' + ART_INK + '" stroke-width="3.4"/>' +
      '<path d="M296 246 v-26 q0 -14 14 -14 h20 q14 0 14 14 v26" fill="none" stroke="' + ART_INK + '" stroke-width="4"/>' +
      '<rect x="240" y="272" width="160" height="30" rx="6" fill="#dcbb86" stroke="' + ART_INK + '" stroke-width="2.6" opacity=".85"/>' +
    '</g>' +
    '<g fill="none" stroke="#8a6a3a" stroke-width="3" opacity=".55">' +
      '<path d="M212 354 h216"/><path d="M320 246 v216"/>' +
    '</g>' +
    '<g filter="url(#artEdge)">' +
      '<circle cx="278" cy="354" r="13" fill="#b98f57" stroke="' + ART_INK + '" stroke-width="2.6"/>' +
      '<circle cx="362" cy="354" r="13" fill="#b98f57" stroke="' + ART_INK + '" stroke-width="2.6"/>' +
      '<rect x="336" y="262" width="52" height="34" rx="5" fill="#f6efdf" stroke="' + ART_INK + '" stroke-width="2.6" transform="rotate(8 362 279)"/>' +
    '</g>' +
    '<path d="M362 262 v-14" stroke="' + ART_INK + '" stroke-width="2.6"/>' +
    '<g fill="none" stroke="#9c8b6e" stroke-width="2.4" stroke-linecap="round" opacity=".7">' +
      '<path d="M346 276 h34"/><path d="M346 286 h34"/>' +
    '</g>',
  generic: (name) => {
    const s = String(name || '信物');
    const three = s.length <= 3;
    const fs = three ? 92 : (s.length <= 5 ? 70 : 50);
    const ty = three ? 372 : 364;
    return '<g filter="url(#artSoft)">' +
        '<ellipse cx="320" cy="326" rx="200" ry="182" fill="#eee8d8" opacity=".6"/>' +
      '</g>' +
      '<g filter="url(#artEdge)">' +
        '<path d="M206 208 q114 -16 228 0 q7 5 0 13 q-114 15 -228 0 q-7 -8 0 -13z" fill="#e3d9c1" stroke="' + ART_INK + '" stroke-width="2.4" opacity=".9"/>' +
        '<path d="M206 246 q114 -12 228 0 l0 186 q-114 -12 -228 0z" fill="rgba(253,250,241,.96)" stroke="' + ART_INK + '" stroke-width="3"/>' +
        '<path d="M206 432 q114 16 228 0 q7 5 0 13 q-114 15 -228 0 q-7 -8 0 -13z" fill="#e3d9c1" stroke="' + ART_INK + '" stroke-width="2.4" opacity=".9"/>' +
      '</g>' +
      '<g fill="none" stroke="#7fa87f" stroke-width="4.2" stroke-linecap="round" opacity=".7" filter="url(#artSoft)">' +
        '<path d="M252 292 q-44 -28 -64 -64"/><path d="M266 314 q-50 -8 -76 -32"/>' +
      '</g>' +
      '<g fill="none" stroke="#bb9159" stroke-width="3.4" stroke-linecap="round" opacity=".58" filter="url(#artSoft)">' +
        '<path d="M388 292 q44 -28 64 -64"/><path d="M374 314 q50 -8 76 -32"/>' +
      '</g>' +
      '<text x="320" y="' + ty + '" text-anchor="middle" font-family=\'"Free HK Kai 4700","AR PL UKai TW","標楷體","DFKai-SB","STKaiti",serif\' font-size="' + fs + '" font-weight="700" fill="rgba(43,38,34,.9)">' + escapeXml(s) + '</text>';
  }
};
/* 組成一張插圖：宣紙底 + 水彩暈染 + 信物形象 + 落款印章 */
function itemArtSvg(name) {
  const nm = String(name || '信物').trim() || '信物';
  const drawer = ITEM_DRAW[classifyItem(nm)] || ITEM_DRAW.generic;
  const S = 640;
  return '<svg xmlns="http://www.w3.org/2000/svg" width="' + S + '" height="' + S + '" viewBox="0 0 640 640">' +
    artDefs() +
    '<rect width="' + S + '" height="' + S + '" fill="url(#artSky)"/>' +
    '<g filter="url(#artWash)">' +
      '<ellipse cx="176" cy="204" rx="176" ry="146" fill="#cfe0d3" opacity=".38"/>' +
      '<ellipse cx="478" cy="252" rx="152" ry="132" fill="#e3d7be" opacity=".34"/>' +
      '<ellipse cx="320" cy="524" rx="232" ry="112" fill="#c8d8dd" opacity=".3"/>' +
    '</g>' +
    '<g filter="url(#artEdge)"><ellipse cx="320" cy="438" rx="156" ry="34" fill="#b9a988" opacity=".24"/></g>' +
    drawer(nm) +
    '<rect width="' + S + '" height="' + S + '" fill="none" filter="url(#artGrain)" opacity=".16"/>' +
    '<g transform="translate(548,548)">' + artSeal() + '</g>' +
  '</svg>';
}
function makeCustomArt(name) {
  const k = classifyItem(name);
  if (typeof ART_LIB !== 'undefined' && ART_LIB[k]) return ART_LIB[k];
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(itemArtSvg(name));
}

/* ---------- 七言絕句：AI 依「所選物品 + 贈言內容」起草，學生可逐句改 ---------- */
/* 韻腳歸類：只收錄素材用到的末字；查不到就不作個性化替換，確保不出錯 */
const RHYME_GROUP = {
  長:'ang', 旁:'ang', 鄉:'ang', 堂:'ang', 方:'ang', 光:'ang', 忙:'ang', 揚:'ang', 藏:'ang',
  康:'ang', 亮:'ang', 龐:'ang',
  年:'an', 邊:'an', 前:'an', 天:'an', 安:'an', 完:'an', 甜:'an', 顏:'an', 暖:'an', 源:'an',
  人:'en', 真:'en', 順:'en', 心:'en', 深:'en', 親:'en', 音:'en', 昏:'en', 穩:'en', 春:'en', 分:'en', 門:'en',
  青:'ing', 情:'ing', 平:'ing', 晴:'ing', 明:'ing', 城:'ing', 行:'ing', 清:'ing', 停:'ing',
  知:'i', 期:'i', 詩:'i', 題:'i', 堤:'i', 衣:'i',
  歸:'ei', 回:'ei',
  走:'ou', 手:'ou', 首:'ou',
  外:'ai', 快:'ai', 懷:'ai', 彩:'ai'
};
function rhymeOf(line) {
  const s = String(line || '').trim();
  return s ? (RHYME_GROUP[s.charAt(s.length - 1)] || null) : null;
}
/* 第 2 句（敘別）：依所選物品改寫 */
const LINE2_BY_ITEM = {
  liu:     [ { t: '折下一枝在路旁', r: 'ang' }, { t: '折柳一枝贈故知', r: 'i' }, { t: '折柳送君盼早歸', r: 'ei' } ],
  willow:  [ { t: '折下一枝在路旁', r: 'ang' }, { t: '折柳一枝贈故知', r: 'i' }, { t: '折柳送君盼早歸', r: 'ei' } ],
  jiu:     [ { t: '斟滿濁酒勸君嘗', r: 'ang' }, { t: '一杯老酒暖人心', r: 'en' }, { t: '濁酒一杯情意真', r: 'en' } ],
  wine:    [ { t: '斟滿濁酒勸君嘗', r: 'ang' }, { t: '一杯老酒暖人心', r: 'en' }, { t: '濁酒一杯情意真', r: 'en' } ],
  ting:    [ { t: '十里長亭柳色青', r: 'ing' }, { t: '一路相送多少情', r: 'ing' }, { t: '送到長亭話不停', r: 'ing' } ],
  ticket:  [ { t: '一張車票在手邊', r: 'an' }, { t: '握着車票不放手', r: 'ou' } ],
  box:     [ { t: '行李裝好出了門', r: 'en' }, { t: '箱子拉好向前闖', r: 'ang' } ],
  photo:   [ { t: '一張相片記當年', r: 'an' }, { t: '相片一翻心就暖', r: 'an' } ],
  letter:  [ { t: '一封書信寄君前', r: 'an' }, { t: '提筆寫下千句話', r: null } ],
  flower:  [ { t: '親手摘下這朵花', r: 'an' }, { t: '一枝鮮花在手中', r: null } ],
  book:    [ { t: '一本舊書贈故人', r: 'en' } ],
  music:   [ { t: '吹起短笛送君行', r: 'ing' } ],
  scarf:   [ { t: '親手圍巾暖君身', r: 'en' } ],
  jade:    [ { t: '小小玉墜掛君前', r: 'an' } ],
  boat:    [ { t: '一葉小舟送君行', r: 'ing' } ],
  lantern: [ { t: '一盞明燈照君行', r: 'ing' } ],
  bell:    [ { t: '風鈴一響想君心', r: 'en' } ],
  heart:   [ { t: '一顆真心贈故人', r: 'en' } ],
  moon:    [ { t: '一輪明月照君行', r: 'ing' } ],
  bird:    [ { t: '一雙飛雁向南行', r: 'ing' } ],
  umbrella:[ { t: '一把雨傘遮風雨', r: null } ]
};
/* 第 4 句（祝願）：依贈言中的關鍵詞改寫 */
const WISH_TABLE = {
  '平安': [ { t: '願你一路都平安', r: 'an' }, { t: '願你平安回故鄉', r: 'ang' }, { t: '願你平安又一年', r: 'an' }, { t: '願你平安事事順', r: 'en' } ],
  '前程': [ { t: '願你前程亮堂堂', r: 'ang' }, { t: '願你前程一片晴', r: 'ing' }, { t: '願你前程總稱心', r: 'en' } ],
  '想念': [ { t: '願你心裏常溫暖', r: 'an' }, { t: '願你與我常相知', r: 'i' }, { t: '願你平安心裏亮', r: 'ang' } ],
  '健康': [ { t: '願你身體都安康', r: 'ang' }, { t: '願你身體都安順', r: 'en' }, { t: '願你身心都安好', r: null } ],
  '快樂': [ { t: '願你天天笑開顏', r: 'an' }, { t: '願你天天都開心', r: 'en' } ],
  '重逢': [ { t: '願你後會有佳期', r: 'i' }, { t: '願你平安常回首', r: 'ou' }, { t: '願你天天笑滿懷', r: 'ai' } ]
};
const WISH_KEYS = [
  ['前程', /前程|前途|未來|鵬程|成功|加油|出息|一片光明/],
  ['快樂', /開心|快樂|高興|歡喜|幸福|愉快|笑/],
  ['平安', /平安|安好|安穩|安康|一路順|順遂|順利/],
  ['健康', /健康|身體|保重|珍重|照顧好自己/],
  ['重逢', /再見|重逢|後會有期|再聚|常聯繫|常聯絡|寫信|聯絡|再會/],
  ['想念', /想念|思念|記得|牽掛|捨不得|不舍|懷念|回憶|想你/]
];
function wishKeysOf(t) {
  const s = String(t || '');
  return WISH_KEYS.filter(k => k[1].test(s)).map(k => k[0]);
}
/* 自訂物品取兩個字作核心詞（如「一封手寫信」→「寫信」） */
function itemCore(name) {
  let s = String(name || '').replace(/[\s，。、·]/g, '');
  s = s.replace(/^(一|這|那|我的|親手|小小)/, '');
  s = s.replace(/(一封|一張|一條|一件|一個|一枝|一把|一枚|一束|隻|個)$/, '');
  if (s.length >= 3) s = s.slice(-2);
  return s;
}
function genericLine2(name, rhyme) {
  const X = itemCore(name) || '信物';
  const pool = [
    { t: '小小' + X + '情意深', r: 'en' },
    { t: X + '雖小情意深', r: 'en' },
    { t: '小小' + X + '伴君行', r: 'ing' },
    { t: X + '一件在身旁', r: 'ang' }
  ];
  if (rhyme) { const hit = pool.find(p => p.r === rhyme); if (hit) return hit.t; }
  return pool[0].t;
}
function line2ForItem(item, rhyme) {
  if (!item) return null;
  const key = (item.k && item.k !== 'custom') ? item.k : classifyItem(item.name);
  const pool = LINE2_BY_ITEM[key];
  if (pool && pool.length) {
    if (rhyme) { const hit = pool.find(p => p.r === rhyme); return hit ? hit.t : null; }
    return pool[0].t;
  }
  return genericLine2(item.name, rhyme);
}
function wishLineFor(keys, rhyme) {
  for (const k of keys) {
    const pool = WISH_TABLE[k];
    if (!pool) continue;
    let hit = rhyme ? pool.find(p => p.r === rhyme) : null;
    if (!hit) hit = pool.find(p => !p.r);
    if (hit) return hit.t;
  }
  return null;
}
/* AI 起草：先求出「物品句、祝願句」都能押上的韻，再挑同韻底稿，
   然後依「所選物品」改寫第 2 句、依「贈言內容」改寫第 4 句 */
function genPoemLines() {
  const item = chosenItem();
  const key = (state.itemChosen && state.itemChosen !== 'custom') ? state.itemChosen : null;
  const raw = (state.cardOriginal || $('#cardText').value || '');
  let theme = 'general';
  if (/畢業|校園|學校|同學|老師|升學|班裏|班裡/.test(raw)) theme = 'school';
  else if (/遠行|遠方|出國|留學|離開|搬家|遠赴|回鄉|回去|外地|車|飛機|出發|新工作|移民/.test(raw)) theme = 'travel';
  else if (/想念|思念|記得|牽掛|捨不得|懷念|回憶|相片|照片/.test(raw)) theme = 'miss';

  /* 依物品與贈言，先算出希望押的韻 */
  const ikey = item ? ((item.k && item.k !== 'custom') ? item.k : classifyItem(item.name)) : null;
  const itemPool = ikey ? LINE2_BY_ITEM[ikey] : null;
  const keys = wishKeysOf(raw);
  const wishPool = [];
  keys.forEach(k => { if (WISH_TABLE[k]) wishPool.push.apply(wishPool, WISH_TABLE[k]); });
  const itemRhymes = itemPool ? itemPool.map(p => p.r).filter(Boolean)
    : (item ? ['en', 'ing', 'ang'] : []);
  let want = null;
  const common = itemRhymes.filter(r => wishPool.some(w => w.r === r));
  if (common.length) want = common[0];
  if (!want && itemRhymes.length) want = itemRhymes[0];
  if (!want && wishPool.length) { const w = wishPool.find(x => x.r); want = w ? w.r : null; }

  let pool = key ? QUATRAINS.filter(q => q.item === key) : [];
  if (!pool.length) pool = QUATRAINS.filter(q => !q.item && q.theme === theme);
  if (!pool.length) pool = QUATRAINS.filter(q => !q.item && q.theme === 'general');
  if (!pool.length) pool = QUATRAINS.slice();
  /* 優先挑能讓「物品句」與「祝願句」都押得上韻的底稿；主題池不夠時，放寬到通用詩 */
  let pick = want ? pool.filter(q => rhymeOf(q.lines[1]) === want || rhymeOf(q.lines[3]) === want) : [];
  if (!pick.length && want) {
    pick = QUATRAINS.filter(q => !q.item && (rhymeOf(q.lines[1]) === want || rhymeOf(q.lines[3]) === want));
  }
  if (!pick.length) pick = pool;
  const last = (state.poem && state.poem.length) ? state.poem.join('') : '';
  const fresh = pick.filter(q => q.lines.join('') !== last);
  const lines = (fresh.length ? pickOne(fresh) : pickOne(pick)).lines.slice();

  const l2 = line2ForItem(item, rhymeOf(lines[1]));
  if (l2) lines[1] = l2;
  state.poemKeys = keys;
  const l4 = wishLineFor(keys, rhymeOf(lines[3]));
  if (l4) lines[3] = l4;
  return lines;
}
function poemNote(lines) {
  const keyTxt = (state.poemKeys && state.poemKeys.length)
    ? '（已按你贈言中的「' + state.poemKeys.join('、') + '」落筆）' : '';
  return '首兩句寫景敘別——「' + lines[0] + '」「' + lines[1] + '」，把眼前所見寫下來；後兩句轉入叮嚀祝願——「' +
    lines[2] + '」「' + lines[3] + '」' + keyTxt + '。跟《送元二使安西》一樣先寫景、再說心裏話，用詞淺白，重在把心意說清楚。';
}
/* 生成一首新詩，並留住 AI 原句以便還原（優先 Workers AI，失敗用 genPoemLines 兜底） */
async function makePoem() {
  let lines = null;
  let fromAi = false;
  try {
    lines = await requestQuatrainLines();
    if (lines && lines.length === 4) fromAi = true;
  } catch (_) {
    lines = null;
  }
  if (!lines) {
    lines = genPoemLines();
    if (classroomAiAuth()) {
      toast('已改用課堂模板詩（網路或 AI 暫不可用）');
    }
  }
  state.poem = lines.slice();
  state.poemAI = lines.slice();
  renderPoem();
  if (state.cardMade) refreshGiftCardPreview();
  return { lines, fromAi };
}
function updatePoemCount(box, i, v) {
  const c = box.querySelector('.ps-cnt[data-c="' + i + '"]');
  if (!c) return;
  const n = String(v || '').length;
  c.textContent = n + ' 字';
  c.classList.toggle('ok', n === 7);
  c.classList.toggle('bad', n !== 7 && n > 0);
}
function renderPoem() {
  const box = $('#poemSheet');
  if (!box) return;
  if (!state.poem || !state.poem.length) { box.classList.add('hidden'); box.innerHTML = ''; return; }
  box.classList.remove('hidden');
  const to = $('#cardTo').value.trim() || '珍重的朋友';
  const item = chosenItem();
  box.innerHTML = '<div class="poem-sheet px-5 py-5">' +
      '<p class="ps-t text-center">七言絕句 · 贈 ' + esc(to) + '</p>' +
      (item ? '<p class="text-center text-[16px] text-[#8a7a62] mt-1">依你所選的信物「' + esc(item.name) + '」</p>' : '') +
      '<div class="ps-edit mt-3">' +
        state.poem.map((l, i) =>
          '<div class="ps-row">' +
            '<input class="ps-l display" data-i="' + i + '" maxlength="12" value="' + esc(l) + '" aria-label="第 ' + (i + 1) + ' 句">' +
            '<span class="ps-cnt" data-c="' + i + '"></span>' +
          '</div>').join('') +
      '</div>' +
      '<p class="ps-hint text-center">每一句都可以直接改（建議每句 7 個字）；改完按「套用我的版本」。</p>' +
      '<div class="mt-2.5 flex flex-wrap justify-center gap-2.5">' +
        '<button id="btnPoemApply" class="btn btn-primary px-4 py-2 text-[20px]">套用我的版本</button>' +
        '<button id="btnPoemReset" class="btn btn-ghost px-4 py-2 text-[20px]">還原 AI 原句</button>' +
      '</div>' +
      '<p class="ps-note">' + esc(poemNote(state.poem)) + '</p>' +
    '</div>';
  $all('.ps-l', box).forEach(inp => {
    inp.addEventListener('input', () => {
      const i = Number(inp.dataset.i);
      state.poem[i] = inp.value;
      updatePoemCount(box, i, inp.value);
      if (state.cardMade) refreshGiftCardPreview();
    });
  });
  $('#btnPoemApply').addEventListener('click', () => {
    const base = state.poemAI || state.poem;
    state.poem = state.poem.map((l, i) => (String(l || '').trim() || base[i]));
    renderPoem();
    if (state.cardMade) refreshGiftCardPreview();
    addScore(1, '自己的詩句已套用 +1 ★');
  });
  $('#btnPoemReset').addEventListener('click', () => {
    state.poem = (state.poemAI || state.poem).slice();
    renderPoem();
    if (state.cardMade) refreshGiftCardPreview();
    toast('已還原 AI 原句');
  });
  state.poem.forEach((l, i) => updatePoemCount(box, i, l));
}

function polishTextLocal(t) {
  let s = t.trim().replace(/[。！!？?]$/, '');
  if (!s) return { out: '', tips: [], provider: 'local' };
  const tips = [];
  let out = s;
  if (/^[\x00-\x7F\s.,!'"-]+$/.test(s)) {
    if (/luck|success|best|well/i.test(s)) out = '願你一切順利，前路光明。';
    else if (/thank/i.test(s)) out = '願你前路珍重，常懷感恩。';
    else out = '願你前路珍重，心想事成。';
    tips.push('已依你的英文大意改寫成中文贈言（AI 暫不可用時使用）');
    return { out, tips, provider: 'local' };
  }
  if (!/願|祝|珍重|安好|平安/.test(out)) { out = '願你 ' + out.replace(/^願你 /, ''); tips.push('加上「願你」起句，祝福更明朗'); }
  if (!/。/.test(out) && out.length < 40) { out = out + '，前路珍重，後會有期。'; tips.push('補上收束語，語氣更完整'); }
  if (out.length > 34) { out = out.slice(0, 34) + '……'; tips.push('略作精簡，凸顯重點'); }
  out = out.replace(/^願你願你/, '願你');
  if (!out.endsWith('。')) out += '。';
  return { out, tips, provider: 'local' };
}
async function requestPolish(text) {
  try {
    const { ok, status, data } = await classroomFetchJson('/api/polish', {
      method: 'POST',
      body: { text },
    });
    if (ok && data && typeof data.out === 'string' && data.out.trim()) {
      if (data.aiUnavailable && data.openRouterMessage) toast(data.openRouterMessage);
      return data;
    }
    if (status >= 500) toast('AI 潤色暫時失敗，已改用課堂規則');
  } catch (_) {
    toast('無法連線潤色服務，已改用課堂規則');
  }
  return polishTextLocal(text);
}
function setPolishLoading(on) {
  const btn = $('#btnPolish');
  if (!btn) return;
  btn.disabled = !!on || giftFormLocked();
  btn.setAttribute('aria-busy', on ? 'true' : 'false');
  document.body.classList.toggle('gift-polish-loading', !!on);
}
function renderPolishResult(r) {
  const box = $('#polishBox');
  if (!box) return;
  box.classList.remove('hidden');
  const badge = r.provider === 'openrouter' ? 'AI 潤色建議' : '潤色建議（課堂規則）';
  box.innerHTML =
    '<p class="font-bold text-[#b3402f]">✦ ' + esc(badge) + '</p>' +
    '<p class="mt-2">潤色後：<span class="display text-[23px]">' + esc(r.out) + '</span></p>' +
    '<ul class="mt-2.5 space-y-1.5 text-[21px] text-[#6d6152]">' + (r.tips || []).map(x => '<li>· ' + esc(x) + '</li>').join('') + '</ul>' +
    '<p class="mt-2 text-[18px] text-[#8a7a62]">建議保留你自己最想說的那一句，AI 只作修飾，情感仍要是你的。</p>';
}
async function handlePolishClick() {
  if (giftFormLocked()) { toast('已提交，無法再改贈言'); return; }
  const card = $('#cardText');
  const raw = card ? card.value : '';
  if (!raw.trim()) { toast('請先寫下你的贈言，再讓 AI 潤色'); if (card) card.focus(); return; }
  toast('正在潤色贈言…');
  setPolishLoading(true);
  let r;
  try {
    r = await requestPolish(raw);
  } finally {
    setPolishLoading(false);
  }
  renderPolishResult(r);
  if (card) card.value = r.out;
  state.cardOriginal = r.out;
  syncGiftStepNav();
  addScore(1, 'AI 潤色完成 +1 ★');
  toast(r.provider === 'openrouter' ? 'AI 已潤色，請確認仍是你的心意' : '已用課堂規則潤色，可再微調');
}
function buildCardHtml(compact) {
  const to = $('#cardTo').value.trim() || '珍重的朋友';
  const from = $('#cardFrom').value.trim() || '一位同學';
  const txt = (state.cardOriginal || $('#cardText').value).trim() || '願你一路晴好，後會有期。';
  const item = chosenItem();
  const deco = cardDeco(item);
  const poem = state.poem || [];
  const pad = compact ? 'p-3.5' : 'p-5';
  const bodySize = compact ? 'text-[21px]' : 'text-[24px]';
  const poemSize = compact ? 'text-[19px]' : 'text-[23px]';
  let h = '<div class="card-face rounded-2xl border border-[rgba(120,96,60,.28)] ' + pad + '"' +
    ' style="background:' + deco.tint + ';">' +
    '<div class="card-bg" aria-hidden="true">' +
      (deco.art ? '<img src="' + deco.art + '" alt="" loading="lazy" onerror="this.style.display=&quot;none&quot;">' : '') +
    '</div>' +
    '<div class="card-in">' +
    '<div class="flex flex-wrap gap-3.5 items-start">';
  if (item) {
    h += '<div class="card-item-col shrink-0" style="flex:0 0 42%;">' +
      '<p class="card-item-label">離別之物</p>' +
      '<div class="card-art w-full" style="aspect-ratio:1/1;">' +
      (item.img
        ? '<img src="' + item.img + '" alt="' + esc(item.name) + ' 古風水彩插圖" loading="lazy" onerror="this.style.display=&quot;none&quot;">'
        : '') +
      '</div>' +
      '<p class="card-item-name" style="color:' + deco.accent + '">' + esc(item.name) + '</p>' +
      '</div>';
  }
  h += '<div class="text-panel flex-1 min-w-[170px] text-center">' +
    '<p class="text-[16px] tracking-[.3em] text-[#8a7a62]">贈</p>' +
    '<p class="display ' + (compact ? 'text-[22px]' : 'text-[26px]') + ' font-bold mt-0.5" style="color:' + deco.accent + '">致　' + esc(to) + '</p>';
  if (poem.length) {
    h += '<div class="mt-2.5">' + poem.map(l => '<p class="display ' + poemSize + ' leading-[1.9] tracking-[.1em]">' + esc(l) + '</p>').join('') + '</div>';
  }
  h += '</div></div>';
  h += '<div class="text-panel mt-3.5 text-center">' +
    '<p class="text-[17px] tracking-widest text-[#8a7a62]">你的話</p>' +
    '<p class="display ' + bodySize + ' leading-relaxed mt-1">' + esc(txt) + '</p>' +
    '<p class="text-[18px] text-[#6d6152] mt-3">——　' + esc(from) + '</p></div>';
  if (item) {
    h += '<div class="flex flex-wrap items-center justify-center">' +
      '<span class="card-item-badge" style="color:' + deco.accent + ';border-color:' + deco.accent + '33">' +
        '離別之物 · ' + esc(item.name) +
      '</span></div>';
  }
  h += '</div></div>';
  return h;
}
function normalizeGiftHtmlSnapshot(html) {
  const origin = window.location.origin || '';
  if (!origin) return html;
  return String(html || '').replace(/\ssrc="(\/[^"]+)"/g, function (m, path) {
    return ' src="' + origin + path + '"';
  });
}
/** 與班級共享牆同一套：牆卡片 + 緊湊贈言卡內容 */
function buildWallPreviewBlock(cardHtml) {
  const sid = window.__CLASSROOM_DISPLAY_ID__;
  const idHtml = sid
    ? '<span class="wall-student-id font-bold text-[#b3402f]">[' + esc(sid) + ']</span> '
    : '';
  return (
    '<div class="wall-item p-4">' +
    '<div class="flex items-center justify-between gap-2">' +
    '<span class="chip px-2.5 py-0.5 text-[16px] chip-sel">贈言卡</span>' +
    '<span class="text-[16px] text-[#8a7a62]">' + formatWallTime() + '</span>' +
    '</div>' +
    '<div class="mt-2.5">' + idHtml + cardHtml + '</div>' +
    '</div>'
  );
}
function refreshGiftCardPreview() {
  const box = $('#cardPreview');
  if (!box) return;
  box.innerHTML = buildWallPreviewBlock(buildCardHtml(true));
  const tip = $('#cardPreviewTip');
  if (tip) tip.style.display = 'none';
}
async function ensureCardReady() {
  if (giftFormLocked()) { toast('你已提交過贈言卡，本堂課不可再改'); return false; }
  const raw = (state.cardOriginal || $('#cardText').value || '').trim();
  if (!raw) { toast('請先寫下你的贈言'); $('#cardText').focus(); return false; }
  if (!state.itemChosen) { toast('先在上面選一件代表離別的信物，贈言卡才有底紋與插圖'); return false; }
  if (!state.poem || !state.poem.length) await makePoem();
  return true;
}
async function handleCardMakeClick() {
  if (!(await ensureCardReady())) return;
  refreshGiftCardPreview();
  state.cardMade = true;
  addScore(2, '贈言卡完成 +2 ★');
}
async function handleCardPostClick() {
  if (!classroomRequireGate('gift_card')) return;
  if (giftFormLocked()) { toast('你已提交過贈言卡'); return; }
  if (!(await ensureCardReady())) return;
  const toName = ($('#cardTo') && $('#cardTo').value) || '';
  const fromName = ($('#cardFrom') && $('#cardFrom').value) || '';
  const message = (state.cardOriginal || ($('#cardText') && $('#cardText').value) || '').trim();
  const item = chosenItem();
  const itemName = item && item.name ? item.name : (state.itemCustomName || '');
  const artUrl = state.artUrl || (item && item.img) || state.customArt || '';
  const poemLines = state.poem ? state.poem.slice() : [];
  const htmlSnapshot = normalizeGiftHtmlSnapshot(buildCardHtml(true));

  const auth = classroomSessionAuth();
  if (auth && auth.role === 'student') {
    const result = await submitGiftCardToServer({
      toName,
      fromName,
      message,
      itemName,
      artUrl,
      poemLines,
      htmlSnapshot,
    });
    if (result.status === 409 || (result.data && result.data.error === 'already_submitted')) {
      setGiftFormLocked(true);
      toast('每位學生只能提交一張贈言卡');
      return;
    }
    if (!result.skipped && !result.ok) {
      toast('提交失敗，請再試一次（' + ((result.data && result.data.error) || result.status) + '）');
      return;
    }
  }

  classroomEmitResponse('gift_card', {
    toName,
    fromName,
    message,
    itemName,
    poemLines,
    artUrl,
    htmlSnapshot,
  }, 6);
  if (window.__CLASSROOM_ROLE__ !== 'student' || !document.body.classList.contains('classroom-synced')) {
    pushWall('card', htmlSnapshot);
  }
  setGiftFormLocked(true);
  addScore(1, '已貼上共享牆 +1 ★');
  toast('你的贈言卡已提交（本堂課僅一次）');
}
async function handlePoemClick() {
  if (giftFormLocked()) { toast('已提交，無法再改詩'); return; }
  const raw = (state.cardOriginal || $('#cardText').value || '').trim();
  if (!raw) { toast('先寫下你的贈言，再讓 AI 為你寫詩'); $('#cardText').focus(); return; }
  if (!state.itemChosen) { toast('先選一件代表物品，AI 才能依它寫詩'); return; }
  toast('正在起草七言絕句…');
  const result = await makePoem();
  addScore(2, 'AI 七言絕句生成 +2 ★');
  toast(result.fromAi ? '詩已依你的物品與贈言起草，可逐句修改' : '已用模板詩起草，可逐句修改');
}
async function handlePoemAgainClick() {
  if (giftFormLocked()) { toast('已提交，無法再改詩'); return; }
  if (!state.poem) { toast('先按「依物品與贈言生成七言絕句」'); return; }
  toast('正在換一首…');
  await makePoem();
  toast('換了一首，看看哪首更合你的心意');
}
async function handleItemCustomClick() {
  if (giftFormLocked()) { toast('已提交，無法再換信物'); return; }
  const v = $('#itemCustom').value.trim();
  if (!v) { toast('請先輸入物品名稱'); $('#itemCustom').focus(); return; }
  toast('正在從課堂插圖庫配對…');
  const result = await confirmStudentGiftItem(v);
  if (!result.ok) {
    toast('無法配對插圖，請換一個名稱再試');
    return;
  }
  addScore(1, '離別信物 +1 ★');
  const ci = chosenItem();
  toast(result.note || (ci ? '已選定「' + ci.name + '」' : '已選定信物'));
}
function bindGiftWriters() {
  const mount = document.getElementById('classroom-mount');
  if (!mount) return;
  if (window.__giftWritersBound) return;
  window.__giftWritersBound = true;

  mount.addEventListener('input', (ev) => {
    if (ev.target && ev.target.id === 'cardText') state.cardOriginal = ev.target.value;
  });

  mount.addEventListener('click', (ev) => {
    const btn = ev.target && ev.target.closest ? ev.target.closest('button') : null;
    if (!btn || !btn.id) return;
    if (btn.id === 'btnPolish') { ev.preventDefault(); void handlePolishClick(); return; }
    if (btn.id === 'btnCardMake') { ev.preventDefault(); void handleCardMakeClick(); return; }
    if (btn.id === 'btnCardPost') { ev.preventDefault(); void handleCardPostClick(); return; }
    if (btn.id === 'btnPoem') { ev.preventDefault(); void handlePoemClick(); return; }
    if (btn.id === 'btnPoemAgain') { ev.preventDefault(); void handlePoemAgainClick(); return; }
    if (btn.id === 'btnItemCustom') { ev.preventDefault(); void handleItemCustomClick(); return; }
    if (btn.id === 'btnItemPick') { ev.preventDefault(); void handleItemPickConfirm(); return; }
  });
}

/* ============================================================
   關卡七 · 全詩結構樹
============================================================ */
/* ============================================================
   關卡七 · 全詩結構圖（中心放射思維導圖）
============================================================ */
function structureMapUiSnapshot() {
  return {
    mapOpen: Array.from(state.mapOpen),
    mapLeaves: Array.from(state.mapLeaves),
    mapSel: state.mapSel === undefined || state.mapSel === null ? null : state.mapSel,
  };
}
function syncClassroomStructureMap() {
  if (window.__CLASSROOM_ROLE__ !== 'teacher') return;
  const bridge = window.__classroomBridge;
  if (!bridge || typeof bridge.onStructureMapPatch !== 'function') return;
  bridge.onStructureMapPatch({ structureMapUi: structureMapUiSnapshot() });
}
function applyStructureMapUiFromSync(ui) {
  if (!ui || typeof ui !== 'object') return;
  const open = Array.isArray(ui.mapOpen) ? ui.mapOpen.filter((n) => Number.isFinite(n)).map((n) => Math.floor(n)) : [];
  const leaves = Array.isArray(ui.mapLeaves) ? ui.mapLeaves.filter((n) => Number.isFinite(n)).map((n) => Math.floor(n)) : [];
  state.mapOpen = new Set(open);
  state.mapLeaves = new Set(leaves);
  if (ui.mapSel === null || ui.mapSel === undefined) state.mapSel = null;
  else {
    const sel = Math.floor(Number(ui.mapSel));
    state.mapSel = Number.isFinite(sel) ? sel : null;
  }
  if ($('#branchBox')) renderBranches();
  tallyMap();
}
window.__classroomApplyStructureMapUi = applyStructureMapUiFromSync;

const MM_IMG = {
  willow: 'https://gips2.baidu.com/it/u=1742995282,1533200180&fm=3174&app=3174&f=JPEG&wm=1,baiduai3,0,0,13,9&wmo=5,5?w=1280&h=720',
  wine: 'https://gips1.baidu.com/it/u=497563624,1938710013&fm=3174&app=3174&f=JPEG&wm=1,baiduai3,0,0,13,9&wmo=5,5?w=1280&h=720',
  send: 'https://gips1.baidu.com/it/u=3059518815,4154608417&fm=3174&app=3174&f=JPEG&wm=1,baiduai3,0,0,13,9&wmo=5,5?w=1280&h=720',
  yangguan: 'https://gips0.baidu.com/it/u=1990468569,1006742390&fm=3174&app=3174&f=JPEG&wm=1,baiduai3,0,0,13,9&wmo=5,5?w=1280&h=720',
  feeling: 'https://gips2.baidu.com/it/u=3756966840,3729712388&fm=3174&app=3174&f=JPEG&wm=1,baiduai3,0,0,13,9&wmo=5,5?w=1280&h=720',
  wangwei: 'https://gips1.baidu.com/it/u=2599555422,3855011018&fm=3174&app=3174&f=JPEG&wm=1,baiduai3,0,0,13,9&wmo=5,5?w=768&h=1024'
};
/* 四個一級分支：陣列順序即「按一下長出下一個」的順序 */
const BRANCHES = [
  {
    k: '作者與背景', color: '#3f9e5c', pos: [67, 25],
    img: MM_IMG.wangwei, alt: '王維數字人畫像',
    leaves: [
      { x: 88, y: 7, w: 22, text: '王維，字摩詰，唐代詩人' },
      { x: 89, y: 26, w: 20, text: '元二奉命出使安西都護府' },
      { x: 88, y: 45, w: 22, text: '渭城清晨，友人在客舍餞別' }
    ],
    tags: ['王維（701—761），字摩詰，盛唐詩人', '友人元二奉命赴安西都護府', '詩人在渭城客舍為他餞行而作']
  },
  {
    k: '詩文結構', color: '#c39a2e', pos: [30, 25],
    img: MM_IMG.willow, alt: '渭城朝雨與青青柳色',
    leaves: [
      { x: 10, y: 11, w: 17, img: MM_IMG.willow, text: '景：渭城朝雨裛輕塵，客舍青青柳色新。' },
      { x: 10, y: 39, w: 17, img: MM_IMG.wine, text: '情：勸君更盡一杯酒，西出陽關無故人。' }
    ],
    tags: ['前兩句寫景：朝雨潤塵、青青春柳', '後兩句抒情：臨行勸酒、殷殷囑託', '全詩由景入情，情景交融']
  },
  {
    k: '情感與主旨', color: '#d46097', pos: [30, 70],
    img: MM_IMG.feeling, alt: '依依不捨的送別之情',
    leaves: [
      { x: 10, y: 72, w: 18, text: '表達對友人遠行的不捨與牽掛' }
    ],
    tags: ['對友人遠行的依依不捨', '對前路無故人的深切牽掛', '以酒寄情，含真摯祝福']
  },
  {
    k: '藝術特色', color: '#8763c8', pos: [68, 70],
    img: MM_IMG.yangguan, alt: '西出陽關蒼茫遠景',
    leaves: [
      { x: 88, y: 56, w: 22, text: '借景抒情：以朝雨、柳色渲染氣氛，抒發不捨之情' },
      { x: 88, y: 86, w: 22, text: '語言平易自然，情感含蓄深長' }
    ],
    tags: ['借景抒情：朝雨、柳色渲染送別氛圍', '語言平易自然，不事雕琢', '情感含蓄深長，後譜為《陽關三疊》']
  }
];
const MM_HINT = '<p class="d-1">全詩結構圖 · 使用提示</p>' +
  '<p class="d-2 text-[#6d6152]">按一下中央藍色詩題卡，便依序「長」出下一個分支，並顯示它的配圖與要點；長出後按分支卡，可在此查看詳解。四個分支依次為：作者與背景 → 詩文結構 → 情感與主旨 → 藝術特色。</p>';

function mmHex(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
}
function preservePageScroll(fn) {
  const x = window.scrollX;
  const y = window.scrollY;
  fn();
  window.scrollTo(x, y);
}
function renderBranches() {
  const box = $('#branchBox');
  if (!box) return;
  const done = state.mapLeaves.size >= BRANCHES.length;
  const doneEl = $('#treeDone');
  if (doneEl) doneEl.classList.toggle('hidden', !done);

  let svg = '<svg class="tree-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">';
  BRANCHES.forEach((b, i) => {
    if (!state.mapOpen.has(i)) return;
    svg += '<path class="mm-link on" d="M50,50 L' + b.pos[0] + ',' + b.pos[1] + '" stroke="' + b.color + '" vector-effect="non-scaling-stroke" style="stroke-width:2.4px"/>';
    if (!state.mapLeaves.has(i)) return;
    b.leaves.forEach(L => {
      svg += '<path class="mm-link on" d="M' + b.pos[0] + ',' + b.pos[1] + ' L' + L.x + ',' + L.y + '" stroke="' + b.color + '" stroke-opacity=".55" vector-effect="non-scaling-stroke" style="stroke-width:1.6px"/>';
    });
  });
  svg += '</svg>';

  let html = svg;
  html += '<button class="mm-core' + (state.mapOpen.size === 0 ? ' pulse' : '') + '" data-core="1" type="button">' +
    '<span class="mc-1">《送元二使安西》</span>' +
    '<span class="mc-2">' + (done ? '唐 · 王維 · 送別名篇' : '按一下，長出下一個分支') + '</span></button>';

  BRANCHES.forEach((b, i) => {
    const on = state.mapOpen.has(i);
    const leafOn = state.mapLeaves.has(i);
    const sel = state.mapSel === i ? ' sel' : '';
    html += '<button class="mm-node' + (on ? ' on' : '') + sel + '" data-i="' + i + '" type="button" ' +
      'style="left:' + b.pos[0] + '%;top:' + b.pos[1] + '%;border-color:' + b.color + ';color:' + b.color + ';" ' +
      'aria-pressed="' + (state.mapSel === i ? 'true' : 'false') + '">' +
      '<img class="mm-ico" src="' + b.img + '" alt="' + b.alt + '" loading="lazy" onerror="this.style.visibility=&quot;hidden&quot;">' +
      '<span class="mm-k">' + b.k + '</span></button>';
    b.leaves.forEach((L, j) => {
      html += '<div class="mm-leaf d' + j + (leafOn ? ' on' : '') + '" ' +
        'style="left:' + L.x + '%;top:' + L.y + '%;width:' + L.w + '%;border-color:' + b.color + ';' +
        (leafOn ? '"' : 'display:none;"') + '>' +
        (L.img ? '<img class="ll-img" src="' + L.img + '" alt="" loading="lazy" onerror="this.style.display=&quot;none&quot;">' : '') +
        L.text + '</div>';
    });
  });

  preservePageScroll(() => {
    box.innerHTML = html;
  });

  box.querySelector('.mm-core').addEventListener('click', (ev) => {
    ev.preventDefault();
    if (state.mapOpen.size < BRANCHES.length) {
      const next = BRANCHES.findIndex((_, idx) => !state.mapOpen.has(idx));
      if (!state.mapBase) { state.mapBase = 1; addScore(1, '結構圖展開 +1 ★'); }
      state.mapOpen.add(next);
      renderBranches();
      tallyMap();
      syncClassroomStructureMap();
      toast('再按一下「' + BRANCHES[next].k + '」，展開它的要點分支');
    } else {
      state.mapSel = null;
      renderBranches();
      renderMapDetail();
      syncClassroomStructureMap();
    }
  });
  box.querySelectorAll('.mm-node[data-i]').forEach(node => {
    node.addEventListener('click', (ev) => {
      ev.preventDefault();
      const i = Number(node.dataset.i);
      if (!state.mapOpen.has(i)) return;
      if (!state.mapLeaves.has(i)) {
        state.mapLeaves.add(i);
        if (state.mapLeaves.size >= BRANCHES.length) toast('四個分支的要點都長齊，全詩結構圖完整呈現！');
      }
      state.mapSel = state.mapSel === i ? null : i;
      renderBranches();
      renderMapDetail();
      tallyMap();
      syncClassroomStructureMap();
    });
  });
  renderMapDetail();
}
function renderMapDetail() {
  const box = $('#mmDetail');
  if (!box) return;
  if (state.mapSel === null || state.mapSel === undefined || !BRANCHES[state.mapSel]) {
    box.innerHTML = MM_HINT;
    return;
  }
  const b = BRANCHES[state.mapSel];
  box.innerHTML = '<div class="mm-dwrap">' +
      '<div class="mm-dfig"><img src="' + b.img + '" alt="' + b.alt + '" loading="lazy" onerror="this.style.display=&quot;none&quot;"></div>' +
      '<div class="mm-dbody">' +
        '<p class="d-1" style="color:' + b.color + '">' + b.k + '</p>' +
        '<div class="mm-tags">' + b.tags.map(x =>
          '<span class="tag" style="background:' + mmHex(b.color, .1) + ';border-color:' + mmHex(b.color, .45) + ';color:' + b.color + '">' + x + '</span>').join('') + '</div>' +
      '</div>' +
    '</div>';
}
function tallyMap() {
  const el = $('#mapHint');
  if (!el) return;
  if (state.mapLeaves.size >= BRANCHES.length) el.textContent = '結構圖已完整呈現 ✓';
  else if (state.mapOpen.size === 0) el.textContent = '第一步：按中央詩題，長出分支卡';
  else if (state.mapOpen.size < BRANCHES.length) el.textContent = '已長出 ' + state.mapOpen.size + ' / 4 個分支卡，再按中央詩題繼續';
  else el.textContent = '第二步：按各分支卡，展開後面的要點（' + state.mapLeaves.size + ' / 4）';
}
/* ============ 重置 ============ */
$('#btnReset').addEventListener('click', () => {
  stopSpeak();
  state.score = 0;
  state.matched = {}; state.pickedScene = null;
  state.quizIdx = 0; state.gateIdx = 0; state.quizDone = new Set(); state.quizWrong = []; state.quizPick = new Map();
  state.wordPick = null; state.wordView = new Set();
  state.imgStep = 1;
  state.teachOpen = new Set();
  state.moodOpen = new Set(); state.cupStep = 0; state.structOpen = new Set();
  state.cardMade = false;
  state.cardOriginal = '';
  state.giftSubmitted = false;
  state.giftStep = 1;
  state.artUrl = '';
  state.itemPick = null; state.itemChosen = null; state.itemCustomName = '';
  state.itemDisplayName = ''; state.giftMatchNote = ''; state.giftMatchKind = ''; state.customArt = '';
  state.poem = null; state.poemAI = null; state.poemKeys = [];
  setGiftFormLocked(false);
  state.mapOpen = new Set(); state.mapLeaves = new Set(); state.mapBase = 0; state.mapSel = null;
  ['#askInput', '#cardTo', '#cardFrom', '#cardText', '#itemCustom'].forEach(s => { if ($(s)) $(s).value = ''; });
  $('#polishBox').classList.add('hidden');
  $('#poemSheet').classList.add('hidden');
  $('#poemSheet').innerHTML = '';
  $('#itemInfo').classList.add('hidden');
  $('#itemInfo').innerHTML = '';
  $('#matchFb').classList.add('hidden');
  $('#quizFb').classList.add('hidden');
  if ($('#quizSummary')) { $('#quizSummary').classList.add('hidden'); $('#quizSummary').innerHTML = ''; }
  $('#wordCard').classList.add('hidden');
  const wph = $('#wordPlaceholder'); if (wph) wph.classList.remove('hidden');
  setStage(false);
  $('#cardPreview').innerHTML = '<p class="text-[19px] text-[#8a7a62]" id="cardPreviewTip">完成前面步驟後，在第四步按「生成贈言卡」，預覽會顯示在這裡。</p>';
  renderScore();
  renderScenes(); renderMatchLines(); tallyMatch(); renderWords();
  updateQuizLock();
  renderTeachMap(); showImgStage(1); renderMood(); renderCup(); renderStruct();
  renderBranches(); tallyMap();
  renderItems(); renderItemInfo();
  if (typeof showGiftStep === 'function') showGiftStep(1);
  resetTitleBg();
  matchResponseSent = false;
  ++avatarRunId;
  avatarLines = [];
  avatarTyping = null;
  avatarAskShown = false;
  avatarHideStoryBtn();
  avatarShowTalkBtn();
  avatarStopVideos();
  avatarShowSegment(1);
  avatarIdle();
  goPanel(0);
  toast('課堂已重置，可以重新闖關');
});

/* ============================================================
   關卡三 · 詩題·背景（讀題 → 元二 → 安西 → 3D 地圖 → VR 全景）
============================================================ */
const vrImageCache = new Map();
function vrPreloadImages() {
  Object.values(TB_PLACES).forEach((place) => {
    const url = place.img;
    if (vrImageCache.has(url)) return;
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    vrImageCache.set(url, img);
  });
}
function vrEnsureImage(url, onReady) {
  let img = vrImageCache.get(url);
  if (!img) {
    img = new Image();
    img.decoding = 'async';
    img.src = url;
    vrImageCache.set(url, img);
  }
  if (img.complete && img.naturalWidth > 0) {
    onReady();
    return;
  }
  const done = () => {
    img.removeEventListener('load', done);
    img.removeEventListener('error', fail);
    onReady();
  };
  const fail = () => {
    img.removeEventListener('load', done);
    img.removeEventListener('error', fail);
    onReady();
  };
  img.addEventListener('load', done);
  img.addEventListener('error', fail);
}

const TB_PLACES = {
  changan: {
    name: '長安',
    img: '/legacy/assets/js-027-36115f3936e6.webp',
    desc: '長安是唐朝的都城，就是今天的西安。城裡的路又直又整齊，像棋盤一樣；中間的朱雀大街特別寬。街上店鋪一家挨一家，各國來的商人和旅客擠滿大街，非常熱鬧，是當時世界上數一數二的大城市。'
  },
  weicheng: {
    name: '渭城',
    img: '/legacy/assets/js-028-dfcf24ae09a5.webp',
    desc: '渭城就是今天的咸陽一帶，在渭水北邊。它是從長安向西走的第一站，古人習慣在這裡折柳、喝酒，送朋友遠行。詩的頭兩句，寫的就是這裡雨後清晨的樣子。'
  },
  anxi: {
    name: '安西',
    img: '/legacy/assets/js-029-45501535e842.webp',
    desc: '安西是唐朝「安西都護府」的簡稱，辦事的地方在龜茲，就是今天新疆的庫車。那裡有高山雪水澆出的綠洲，城外是農田和白楊樹，路上常見駱駝商隊；但它離長安很遠，要翻過隴山、走河西走廊、出陽關，走很久才到。'
  }
};
const TB_TIP_BASE = '這首詩是王維送別好友「元二」，他要出使「安西」。先按一按題目上紅色的字吧。';

let vrX = 0, vrDir = 1, vrDrag = false, vrZoom = 1;
const VR_ZOOM_MIN = 0.85, VR_ZOOM_MAX = 3.0;
function vrApply() {
  const pan = $('#vrPan');
  if (!pan) return;
  pan.style.backgroundPositionX = vrX.toFixed(3) + '%';
  pan.style.backgroundSize = 'auto ' + (150 * vrZoom).toFixed(2) + '%';
}
function vrSetZoom(z) {
  vrZoom = Math.max(VR_ZOOM_MIN, Math.min(VR_ZOOM_MAX, z));
  vrApply();
}
function tbShowPlace(key) {
  const p = TB_PLACES[key];
  if (!p) return;
  state.tbPlace = key;
  $all('.map-dot').forEach(b => b.classList.toggle('is-on', b.dataset.place === key));
  $('#vrBox').classList.remove('hidden');
  $('#vrName').textContent = p.name;
  $('#vrDesc').textContent = p.desc;
  const stage = $('#vrStage');
  const pan = $('#vrPan');
  if (stage) stage.classList.add('vr-loading');
  vrX = 0; vrDir = 1; vrApply();
  vrEnsureImage(p.img, () => {
    if (pan) pan.style.backgroundImage = 'url("' + p.img + '")';
    if (stage) stage.classList.remove('vr-loading');
    vrApply();
  });
}
function tbOpenYuan() {
  const box = $('#tbYuan');
  if (box.classList.contains('hidden')) {
    box.classList.remove('hidden'); state.tbYuan = true;
    $('#tbTip').textContent = '「元二」：姓元，家中排行第二，王維的好朋友，這次奉命去安西。再按一下「元二」，介紹就會收起來。';
    setTimeout(() => box.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 60);
  } else {
    box.classList.add('hidden'); state.tbYuan = false;
    $('#tbTip').textContent = '「元二」的介紹收起來了。再按一下，可以再看一次。';
  }
}
function tbOpenAnxi() {
  const box = $('#tbAnxi');
  if (box.classList.contains('hidden')) { box.classList.remove('hidden'); state.tbAnxi = true; }
  $('#tbTip').textContent = '「安西」：唐朝管西域的官府，在長安以西幾千里。按地圖上任何一個紅點，看看唐朝那裡是什麼樣子。';
  if (!state.tbPlace) tbShowPlace('changan');
  setTimeout(() => box.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 60);
}
$all('[data-hit]').forEach(b => b.addEventListener('click', () => {
  if (b.dataset.hit === 'yuan') tbOpenYuan(); else tbOpenAnxi();
}));
$all('.map-dot').forEach(b => b.addEventListener('click', () => tbShowPlace(b.dataset.place)));

(function vrDragBind() {
  const stage = $('#vrStage');
  if (!stage) return;
  let down = false, startX = 0, startPos = 0;
  stage.addEventListener('pointerdown', e => {
    down = true; vrDrag = true; startX = e.clientX; startPos = vrX;
    try { stage.setPointerCapture(e.pointerId); } catch (err) {}
    stage.classList.add('grabbing');
  });
  stage.addEventListener('pointermove', e => {
    if (!down) return;
    vrX = Math.max(0, Math.min(100, startPos - (e.clientX - startX) * 0.09));
    vrApply();
  });
  const end = () => { if (!down) return; down = false; vrDrag = false; stage.classList.remove('grabbing'); };
  stage.addEventListener('pointerup', end);
  stage.addEventListener('pointercancel', end);
  stage.addEventListener('pointerleave', end);
  stage.addEventListener('wheel', e => {
    e.preventDefault();
    vrSetZoom(vrZoom + (e.deltaY < 0 ? 0.12 : -0.12));
  }, { passive: false });
  const zin = $('#vrZoomIn'), zout = $('#vrZoomOut');
  [zin, zout].forEach(b => { if (b) b.addEventListener('pointerdown', e => e.stopPropagation()); });
  if (zin) zin.addEventListener('click', e => { e.stopPropagation(); vrSetZoom(vrZoom + 0.18); });
  if (zout) zout.addEventListener('click', e => { e.stopPropagation(); vrSetZoom(vrZoom - 0.18); });
})();
function vrTick() {
  const box = $('#vrBox');
  if (box && !box.classList.contains('hidden') && !vrDrag) {
    vrX += 0.03 * vrDir;
    if (vrX >= 100) { vrX = 100; vrDir = -1; }
    if (vrX <= 0) { vrX = 0; vrDir = 1; }
    vrApply();
  }
  requestAnimationFrame(vrTick);
}
requestAnimationFrame(vrTick);

function resetTitleBg() {
  const y = $('#tbYuan'), a = $('#tbAnxi'), vb = $('#vrBox');
  if (y) y.classList.add('hidden');
  if (a) a.classList.add('hidden');
  if (vb) vb.classList.add('hidden');
  $all('.map-dot').forEach(b => b.classList.remove('is-on'));
  const t = $('#tbTip'); if (t) t.textContent = TB_TIP_BASE;
  state.tbYuan = false; state.tbAnxi = false; state.tbPlace = null;
  vrX = 0; vrDir = 1; vrApply();
}

/* ============ 初始化 ============ */
function init() {
  renderScore();
  renderScenes(); renderMatchLines(); tallyMatch();
  renderWords(); updateQuizLock(); setStage(false);
  renderTeachMap(); showImgStage(1); renderMood(); renderCup(); renderStruct();
  renderBranches(); tallyMap();
  renderItems(); renderItemInfo();
  bindGiftStepper();
  bindGiftWriters();
  bindEndLessonUi();
  resetTitleBg();
  renderWall();
  syncWallScopeCopy();
  renderProgress();
  avatarIdle();
}
window.__classroomInit = init;
if (!window.__CLASSROOM_DEFER_INIT__) init();