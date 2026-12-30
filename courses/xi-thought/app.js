const STORAGE_KEY = 'fer_v1_xi-thought';
const Q_PAGE_SIZE = 20;

const DECK_LABELS = {
  short: '简答',
  essay: '论述',
  analysis: '辨析',
  material: '材料',
  single: '单选',
  multi: '多选'
};

const state = {
  data: null,
  qData: null,
  itemByNum: new Map(),
  qById: new Map(),
  view: 'list',
  // 持久化状态（兼容 portal.js 读取 masteredIds / wrongMap / totalQuestions）
  progress: {
    ratings: {},        // { K01: 'mastered' | 'fuzzy' | 'wrong' }
    masteredIds: [],    // ['K01', ...]
    wrongMap: {},       // { K01: true, ... } + 可选 qWrongIds 单独记录
    qWrongIds: [],      // 错题本（关联题目 ID）
    qDoneMap: {},       // { [qid]: { correct: boolean, picked?: string[] } }
    totalQuestions: 65,
    showTips: true
  },
  // 清单筛选
  listScope: 'all',
  listGroup: 'all',
  listSearch: '',
  hideAnswer: false,
  listCloze: false,
  peekedIds: new Set(),
  // 翻卡状态
  fcScope: 'all',
  fcDeck: [],
  fcIndex: 0,
  fcFlipped: false,
  fcShuffled: false,
  fcCloze: false,
  fcHint: false,
  fcRequeueCount: 0,
  // 防串台
  cmpCloze: false,
  // 关联题
  qDeck: 'all',
  qItem: 'all',
  qSearch: '',
  qWrongOnly: false,
  qVisible: Q_PAGE_SIZE,
  qMultiDraft: {},
  qRevealed: new Set()
};

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

// 渲染带 **加粗** 的文本，可选转为点击揭开的挖空
function renderRich(text, cloze = false) {
  const safe = escapeHtml(text);
  if (!cloze) {
    return safe.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  }
  return safe.replace(/\*\*(.+?)\*\*/g, '<span class="cloze" data-cloze="1" title="点击揭开">$1</span>');
}

let toastTimer = null;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 1900);
}

// ==================== 本地存储 ====================
function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (saved && typeof saved === 'object') {
      state.progress = {
        ...state.progress,
        ...saved,
        ratings: saved.ratings && typeof saved.ratings === 'object' ? saved.ratings : {},
        wrongMap: saved.wrongMap && typeof saved.wrongMap === 'object' ? saved.wrongMap : {},
        qWrongIds: Array.isArray(saved.qWrongIds) ? saved.qWrongIds : [],
        qDoneMap: saved.qDoneMap && typeof saved.qDoneMap === 'object' ? saved.qDoneMap : {},
        showTips: saved.showTips !== false,
        totalQuestions: 65
      };
    }
  } catch { /* 隐私模式忽略 */ }
}

function saveProgress() {
  // 同步 portal.js 所需字段：masteredIds / wrongMap / totalQuestions
  const masteredIds = [];
  const wrongMap = {};
  for (const it of state.data.items) {
    const r = state.progress.ratings[it.id];
    if (r === 'mastered') masteredIds.push(it.id);
    if (r === 'wrong') wrongMap[it.id] = 1;
  }
  state.progress.masteredIds = masteredIds;
  state.progress.wrongMap = wrongMap;
  state.progress.totalQuestions = 65;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.progress));
  } catch { /* 忽略配额错误 */ }
}

function setItemRating(itemId, rating) {
  if (state.progress.ratings[itemId] === rating) {
    delete state.progress.ratings[itemId];
  } else {
    state.progress.ratings[itemId] = rating;
  }
  saveProgress();
  updateHeroStats();
}

// ==================== 倒计时 ====================
function updateCountdown() {
  const el = $('#countdownText');
  if (!state.data?.examDate) return;
  const target = new Date(state.data.examDate).getTime();
  const diff = target - Date.now();
  if (diff <= 0) {
    el.textContent = '考试进行中 / 加油';
    return;
  }
  const hours = Math.floor(diff / 3600000);
  const mins = Math.floor((diff % 3600000) / 60000);
  if (hours >= 24) {
    const days = Math.floor(hours / 24);
    el.textContent = `距考 ${days}天${hours % 24}h`;
  } else {
    el.textContent = `距考 ${hours}h ${mins}m`;
  }
}

// ==================== 过滤逻辑 ====================
function filterItemsByScope(scope, group = 'all', search = '') {
  const q = search.trim().toLowerCase();
  const numQuery = q.replace(/^#/, '');
  return state.data.items.filter(it => {
    if (scope === 'keyRed' && !it.isKeyRed) return false;
    if (scope === 'focus' && it.tier !== 'focus') return false;
    if (scope === 'secondary' && it.tier !== 'secondary') return false;
    if (scope === 'essayGroup' && !it.group) return false;
    if (scope === 'unmastered' && state.progress.ratings[it.id] === 'mastered') return false;
    if (scope === 'essayGroup' && group !== 'all' && it.group !== group) return false;
    if (q) {
      if (/^\d+$/.test(numQuery) && String(it.num) === numQuery) return true;
      const hay = [
        it.num, it.title, it.chapter, it.core, it.mnemonic, it.pitfall,
        it.handNote, it.group, ...(it.points || [])
      ].join(' ').toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

// ==================== 统计刷新 ====================
function updateHeroStats() {
  const items = state.data.items;
  const mastered = items.filter(it => state.progress.ratings[it.id] === 'mastered');
  const keyItems = items.filter(it => it.isKeyRed);
  const focusItems = items.filter(it => it.tier === 'focus');
  const secItems = items.filter(it => it.tier === 'secondary');
  const keyDone = keyItems.filter(it => state.progress.ratings[it.id] === 'mastered').length;
  const focusDone = focusItems.filter(it => state.progress.ratings[it.id] === 'mastered').length;
  const secDone = secItems.filter(it => state.progress.ratings[it.id] === 'mastered').length;
  const pct = Math.round((mastered.length / items.length) * 100);

  $('#heroPct').textContent = `${pct}%`;
  $('#heroRing').style.setProperty('--pct', `${pct}%`);
  $('#heroMastered').textContent = mastered.length;
  $('#heroPending').textContent = items.length - mastered.length;
  $('#heroBarFill').style.width = `${pct}%`;
  $('#heroBreakdown').textContent = `△○ 最重点 ${keyDone}/${keyItems.length} · 重点 ${focusDone}/${focusItems.length} · 次重点 ${secDone}/${secItems.length}`;
  $('#qWrongCount').textContent = state.progress.qWrongIds.length;
  $('#fcStatusPill').textContent = `已背 ${mastered.length}/65`;
}

// ==================== 徽章渲染 ====================
function renderBadges(it) {
  const parts = [];
  if (it.mark === 'triangle') parts.push('<span class="badge b-tri">△ 最重点</span>');
  else if (it.mark === 'circle') parts.push('<span class="badge b-key">○ 红圈重点</span>');
  else if (it.mark === 'check') parts.push('<span class="badge b-meta">✓ 红勾</span>');
  if (it.tier === 'secondary') parts.push('<span class="badge b-sec">次重点</span>');
  if (it.group) parts.push(`<span class="badge b-group">${escapeHtml(it.group)}</span>`);
  if (it.page) parts.push(`<span class="badge b-meta">${escapeHtml(it.page)}</span>`);
  if (it.pointCount) parts.push(`<span class="badge b-meta">${escapeHtml(it.pointCount)}</span>`);
  return parts.join('');
}

function ratingBadge(rating) {
  if (rating === 'mastered') return '<span class="badge b-ok">✓ 已背</span>';
  if (rating === 'fuzzy') return '<span class="badge b-fuzzy">△ 模糊</span>';
  if (rating === 'wrong') return '<span class="badge b-bad">✕ 待复背</span>';
  return '';
}

// ==================== 视图切换 ====================
function switchView(view) {
  state.view = view;
  $$('.nav-tab').forEach(btn => btn.classList.toggle('active', btn.dataset.view === view));
  $$('.view').forEach(sec => sec.classList.toggle('active', sec.id === `view-${view}`));
  if (view === 'cards') {
    if (!state.fcDeck.length) buildFcDeck();
    renderFlashcard();
  } else if (view === 'compare') {
    renderCompare();
  } else if (view === 'questions') {
    renderQuestions();
  } else {
    renderList();
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ==================== 视图 1：65 条清单 ====================
function renderList() {
  const list = filterItemsByScope(state.listScope, state.listGroup, state.listSearch);
  $('#listCountLabel').textContent = `显示 ${list.length} 条`;
  $('#listGroupChips').hidden = state.listScope !== 'essayGroup';

  const container = $('#itemList');
  if (!list.length) {
    container.innerHTML = '<div class="empty-state">当前筛选下没有条目，换个筛选条件或搜索词试试。</div>';
    return;
  }

  container.innerHTML = list.map(it => {
    const rating = state.progress.ratings[it.id] || '';
    const isHidden = state.hideAnswer && !state.peekedIds.has(it.id);
    const showTips = state.progress.showTips;
    const cardCls = [
      'item-card',
      it.isKeyRed ? 'is-key-red' : '',
      rating === 'mastered' ? 'state-mastered' : rating === 'wrong' ? 'state-wrong' : ''
    ].filter(Boolean).join(' ');

    return `
      <article class="${cardCls}" data-id="${it.id}" id="item-${it.num}">
        <div class="item-head">
          <div class="item-head-left" data-action="peek" data-id="${it.id}">
            <span class="badge b-num">#${it.num}</span>
            <span class="item-title">${escapeHtml(it.title)}</span>
            ${renderBadges(it)}
            ${ratingBadge(rating)}
          </div>
          <div class="item-head-right">
            <button type="button" class="btn-chip" data-action="jump-q" data-num="${it.num}">关联 ${it.relatedIds.length} 题</button>
          </div>
        </div>
        ${it.handNote ? `<div class="hand-note">📝 ${escapeHtml(it.handNote)}</div>` : ''}
        ${isHidden ? `
          <button type="button" class="item-peek-btn" data-action="peek" data-id="${it.id}">已隐藏答案 · 点此展开 #${it.num} 要点</button>
        ` : `
          <div class="item-body">
            ${it.core ? `<p class="item-core">${escapeHtml(it.core)}</p>` : ''}
            <ul class="point-list">
              ${it.points.map(p => `<li>${renderRich(p, state.listCloze)}</li>`).join('')}
            </ul>
            ${showTips && it.mnemonic ? `<div class="callout mnemonic"><strong>口诀：</strong>${escapeHtml(it.mnemonic)}</div>` : ''}
            ${showTips && it.pitfall ? `<div class="callout pitfall"><strong>防坑：</strong>${escapeHtml(it.pitfall)}</div>` : ''}
            ${showTips && it.essayTip ? `<div class="callout essay-tip"><strong>论述套路：</strong>${escapeHtml(it.essayTip)}</div>` : ''}
          </div>
        `}
        <div class="item-foot">
          <div class="rate-group">
            <button type="button" class="rate-btn bad ${rating === 'wrong' ? 'active' : ''}" data-action="rate" data-id="${it.id}" data-rate="wrong">✕ 没记住</button>
            <button type="button" class="rate-btn mid ${rating === 'fuzzy' ? 'active' : ''}" data-action="rate" data-id="${it.id}" data-rate="fuzzy">△ 模糊</button>
            <button type="button" class="rate-btn ok ${rating === 'mastered' ? 'active' : ''}" data-action="rate" data-id="${it.id}" data-rate="mastered">✓ 已背</button>
          </div>
          <button type="button" class="btn-chip sm" data-action="single-card" data-num="${it.num}">🃏 翻卡背这条</button>
        </div>
      </article>
    `;
  }).join('');
}

function renderBonus() {
  const box = $('#bonusList');
  box.innerHTML = state.data.bonusItems.map(b => `
    <div class="bonus-card">
      <h4><span class="badge b-key">${escapeHtml(b.label)}</span>${escapeHtml(b.title)} <span class="badge b-meta">${escapeHtml(b.page)}</span></h4>
      <p class="muted" style="margin-bottom:5px">${escapeHtml(b.handNote)}</p>
      <ul class="point-list">
        ${b.points.map(p => `<li>${renderRich(p, false)}</li>`).join('')}
      </ul>
    </div>
  `).join('');
  $('#dataDisclaimer').textContent = state.data.note;
}

// ==================== 视图 2：3D 翻卡 ====================
function shuffleArr(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildFcDeck(focusNum = null) {
  let list = filterItemsByScope(state.fcScope, 'all', '');
  if (!list.length && state.fcScope === 'unmastered') {
    toast('当前范围已全部背会！已切回全部 65 条');
    state.fcScope = 'all';
    $$('#fcScopeChips .chip').forEach(c => c.classList.toggle('active', c.dataset.scope === 'all'));
    list = state.data.items;
  }
  state.fcDeck = state.fcShuffled ? shuffleArr(list) : [...list];
  state.fcIndex = 0;
  state.fcFlipped = false;
  state.fcRequeueCount = 0;
  if (focusNum != null) {
    const idx = state.fcDeck.findIndex(it => it.num === focusNum);
    if (idx >= 0) state.fcIndex = idx;
  }
  $('#fcRequeueTip').hidden = true;
}

function extractHints(it) {
  const kws = it.clozeKeywords?.length ? it.clozeKeywords : it.points;
  return kws.slice(0, 8).map(k => k.replace(/[^\u4e00-\u9fa5A-Za-z0-9]/g, '')[0]).filter(Boolean);
}

function renderFlashcard() {
  const cardEl = $('#fcCard');
  if (!state.fcDeck.length) {
    $('#fcCounter').textContent = '0 / 0';
    $('#fcFrontTitle').textContent = '当前筛选为空';
    return;
  }
  if (state.fcIndex >= state.fcDeck.length) state.fcIndex = 0;
  if (state.fcIndex < 0) state.fcIndex = state.fcDeck.length - 1;

  const it = state.fcDeck[state.fcIndex];
  const rating = state.progress.ratings[it.id] || '';
  $('#fcCounter').textContent = `${state.fcIndex + 1} / ${state.fcDeck.length}`;
  $('#fcBarFill').style.width = `${Math.round(((state.fcIndex + 1) / state.fcDeck.length) * 100)}%`;

  cardEl.classList.toggle('flipped', state.fcFlipped);

  const badges = `${renderBadges(it)} ${ratingBadge(rating)}`;
  $('#fcFrontBadges').innerHTML = badges;
  $('#fcBackBadges').innerHTML = `<span class="badge b-num">#${it.num}</span> ${badges}`;
  $('#fcFrontMeta').textContent = it.chapter.split(' ')[0];
  $('#fcFrontNum').textContent = `#${it.num}${it.tier === 'focus' ? ' · 重点' : ' · 次重点'}`;
  $('#fcFrontTitle').textContent = it.title;
  $('#fcFrontHandNote').hidden = !it.handNote;
  $('#fcFrontHandNote').textContent = it.handNote ? `📝 ${it.handNote}` : '';

  const hintRow = $('#fcHintRow');
  if (state.fcHint) {
    hintRow.hidden = false;
    hintRow.innerHTML = extractHints(it).map(ch => `<span class="hint-char">${escapeHtml(ch)}…</span>`).join('');
  } else {
    hintRow.hidden = true;
  }

  $('#fcBackTitle').textContent = `#${it.num} ${it.title}`;
  $('#fcBackCore').textContent = it.core || '';
  $('#fcBackPoints').innerHTML = it.points.map(p => `<li>${renderRich(p, state.fcCloze)}</li>`).join('');
  $('#fcBackQBtn').textContent = `关联 ${it.relatedIds.length} 题 →`;
  $('#fcBackQBtn').dataset.num = it.num;

  const mn = $('#fcBackMnemonic');
  mn.hidden = !it.mnemonic;
  mn.innerHTML = it.mnemonic ? `<strong>口诀：</strong>${escapeHtml(it.mnemonic)}` : '';

  const pf = $('#fcBackPitfall');
  pf.hidden = !it.pitfall;
  pf.innerHTML = it.pitfall ? `<strong>防坑：</strong>${escapeHtml(it.pitfall)}` : '';

  const et = $('#fcBackEssayTip');
  et.hidden = !it.essayTip;
  et.innerHTML = it.essayTip ? `<strong>论述套路：</strong>${escapeHtml(it.essayTip)}` : '';
}

function flipCard() {
  state.fcFlipped = !state.fcFlipped;
  $('#fcCard').classList.toggle('flipped', state.fcFlipped);
}

function stepCard(delta) {
  if (!state.fcDeck.length) return;
  state.fcFlipped = false;
  state.fcIndex = (state.fcIndex + delta + state.fcDeck.length) % state.fcDeck.length;
  renderFlashcard();
}

function rateCurrentCard(rating) {
  if (!state.fcDeck.length) return;
  const it = state.fcDeck[state.fcIndex];
  state.progress.ratings[it.id] = rating;
  saveProgress();
  updateHeroStats();

  if (rating === 'wrong') {
    // 没记住：3 张后自动插回队列
    const insertAt = Math.min(state.fcIndex + 4, state.fcDeck.length);
    state.fcDeck.splice(insertAt, 0, it);
    state.fcRequeueCount++;
    const tip = $('#fcRequeueTip');
    tip.hidden = false;
    tip.textContent = `已将 #${it.num}「${it.title}」排到 3 张后再次复背（本轮回流 ${state.fcRequeueCount} 次）`;
    toast(`#${it.num} 已加入 3 张后回流`);
  } else if (rating === 'mastered') {
    toast(`✓ #${it.num} 已标记背会`);
  }

  state.fcFlipped = false;
  if (state.fcIndex < state.fcDeck.length - 1) {
    state.fcIndex++;
  } else {
    state.fcIndex = 0;
    toast('本轮已刷完，已回到第 1 张');
  }
  renderFlashcard();
}

// ==================== 视图 3：防串台 ====================
function renderCompare() {
  const grid = $('#compareGrid');
  grid.innerHTML = state.data.comparisons.map(cmp => `
    <article class="compare-card">
      <h3>${escapeHtml(cmp.title)}</h3>
      <table class="compare-table">
        <tbody>
          ${cmp.rows.map(r => `
            <tr>
              <td class="compare-label">${escapeHtml(r.label)}</td>
              <td>${state.cmpCloze ? `<span class="cmp-mask" data-cmp-mask="1">${escapeHtml(r.content)}</span>` : escapeHtml(r.content)}</td>
              <td class="compare-tip">${escapeHtml(r.tip)}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </article>
  `).join('');
}

// ==================== 视图 4：关联题库 ====================
function populateQuestionSelect() {
  const sel = $('#qItemSelect');
  sel.innerHTML = `<option value="all">全部 65 条相关题 (${state.qData.total})</option>` +
    state.data.items.map(it => `<option value="${it.num}">#${it.num} ${escapeHtml(it.title)} (${it.relatedIds.length}题)</option>`).join('');

  $('#qCountAll').textContent = state.qData.total;
  $$('#qDeckChips .chip').forEach(btn => {
    const dk = btn.dataset.deck;
    if (dk === 'all') return;
    const n = state.qData.deckCounts[dk] || 0;
    btn.textContent = `${DECK_LABELS[dk]} ${n}`;
  });
}

function getFilteredQuestions() {
  const q = state.qSearch.trim().toLowerCase();
  const wrongSet = new Set(state.progress.qWrongIds);
  return state.qData.questions.filter(c => {
    if (state.qDeck !== 'all' && c.deck !== state.qDeck) return false;
    if (state.qItem !== 'all' && !c.itemNums.includes(Number(state.qItem))) return false;
    if (state.qWrongOnly && !wrongSet.has(c.id)) return false;
    if (q) {
      const hay = [
        c.id, c.question, c.statement, c.explanation, c.verbatim,
        typeof c.answer === 'string' ? c.answer : JSON.stringify(c.answer || ''),
        ...(c.options || []).map(o => o.text)
      ].join(' ').toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function formatSubjectiveAnswer(c) {
  if (c.deck === 'short') {
    return `${c.verbatim || ''}${c.tip ? `\n\n💡 提示：${c.tip}` : ''}`;
  }
  if (c.deck === 'analysis') {
    const steps = Array.isArray(c.steps) ? c.steps.map(s => `${s.label || ''}：${s.text || ''}`).join('\n') : '';
    if (steps) return `判断：${c.isCorrect ? '正确' : '错误 / 片面'}\n${steps}`;
    return `判断：${c.isCorrect ? '正确' : '错误 / 片面'}\n${c.mnemonic || ''}`;
  }
  if (c.deck === 'essay') {
    const a = c.answer || {};
    return [
      a.core ? `【总起定位】${a.core}` : '',
      a.points ? `【分条要点】\n${a.points}` : '',
      a.apply ? `【延伸避坑】${a.apply}` : '',
      c.mnemonic ? `\n口诀：${c.mnemonic}` : ''
    ].filter(Boolean).join('\n\n');
  }
  return '';
}

function markQuestionWrong(qid, isWrong) {
  const set = new Set(state.progress.qWrongIds);
  if (isWrong) set.add(qid);
  else set.delete(qid);
  state.progress.qWrongIds = [...set];
  saveProgress();
  updateHeroStats();
}

function renderQuestionCard(c) {
  const done = state.progress.qDoneMap[c.id];
  const isWrong = state.progress.qWrongIds.includes(c.id);
  const linkPills = c.itemNums.map(n => `<button type="button" class="q-link-pill" data-action="goto-item" data-num="${n}">#${n}</button>`).join('');
  const header = `
    <div class="q-head">
      <span class="badge b-num">${escapeHtml(DECK_LABELS[c.deck] || c.deck)}</span>
      ${c.priorityTag ? `<span class="badge b-meta">${escapeHtml(c.priorityTag)}</span>` : ''}
      ${isWrong ? '<span class="badge b-bad">错题</span>' : done?.correct ? '<span class="badge b-ok">✓</span>' : ''}
      ${linkPills}
    </div>
  `;

  // 单选 / 多选
  if (c.deck === 'single' || c.deck === 'multi') {
    const picked = done?.picked || state.qMultiDraft[c.id] || [];
    const submitted = Boolean(done);
    const ansSet = new Set(c.answer || []);
    const opts = (c.options || []).map(o => {
      const cls = ['opt-btn'];
      if (submitted) {
        if (ansSet.has(o.key)) cls.push('correct');
        else if (picked.includes(o.key)) cls.push('wrong');
      } else if (picked.includes(o.key)) {
        cls.push('selected');
      }
      return `<button type="button" class="${cls.join(' ')}" data-action="pick-opt" data-qid="${c.id}" data-key="${o.key}"><span class="opt-key">${o.key}.</span><span>${escapeHtml(o.text)}</span></button>`;
    }).join('');

    return `
      <article class="q-card" data-qid="${c.id}">
        ${header}
        <p class="q-title">${escapeHtml(c.question)}</p>
        <div class="opt-list">${opts}</div>
        ${c.deck === 'multi' && !submitted ? `<div class="q-actions" style="margin-top:8px"><button type="button" class="btn btn-primary" data-action="submit-multi" data-qid="${c.id}">提交多选</button></div>` : ''}
        ${submitted ? `
          <div class="q-feedback ${done.correct ? 'ok' : 'bad'}">
            <strong>${done.correct ? '✓ 回答正确' : `✕ 正确答案：${(c.answer || []).join('')}`}</strong>　${escapeHtml(c.explanation || '')}
            <button type="button" class="btn-chip sm" style="margin-left:8px" data-action="redo-q" data-qid="${c.id}">重做</button>
          </div>
        ` : ''}
      </article>
    `;
  }

  // 材料题
  if (c.deck === 'material') {
    const revealed = state.qRevealed.has(c.id);
    return `
      <article class="q-card" data-qid="${c.id}">
        ${header}
        <details class="q-material">
          <summary>📄 展开背景材料</summary>
          <p style="margin-top:6px">${escapeHtml(c.material || '')}</p>
        </details>
        <p class="q-title">${escapeHtml(c.question)}</p>
        <div class="q-actions">
          <button type="button" class="btn btn-primary" data-action="toggle-q-ans" data-qid="${c.id}">${revealed ? '收起参考答案' : '查看双问答案'}</button>
          <button type="button" class="btn-chip" data-action="toggle-q-wrong" data-qid="${c.id}">${isWrong ? '移出错题本' : '加入错题'}</button>
        </div>
        ${revealed ? `
          <div class="q-answer-box">
            ${(c.subQuestions || []).map(sq => `
              <div class="q-sub-block">
                <strong>${escapeHtml(sq.label)}（${sq.maxScore}分）：${escapeHtml(sq.question)}</strong>
                <div>${renderRich(sq.answer || '', false)}</div>
              </div>
            `).join('')}
          </div>
        ` : ''}
      </article>
    `;
  }

  // 简答 / 辨析 / 论述
  const revealed = state.qRevealed.has(c.id);
  const ansText = formatSubjectiveAnswer(c);
  return `
    <article class="q-card" data-qid="${c.id}">
      ${header}
      <p class="q-title">${escapeHtml(c.question)}</p>
      <textarea class="q-textarea" rows="3" placeholder="可先默写关键词，再点下方秒判或看答案..." data-input-for="${c.id}"></textarea>
      <div class="q-actions">
        <button type="button" class="btn btn-primary" data-action="toggle-q-ans" data-qid="${c.id}">${revealed ? '收起答案' : '看参考答案'}</button>
        <button type="button" class="btn btn-outline" data-action="quick-grade" data-qid="${c.id}">⚡ 关键词秒判</button>
        <button type="button" class="btn-chip" data-action="toggle-q-wrong" data-qid="${c.id}">${isWrong ? '移出错题本' : '加入错题'}</button>
      </div>
      <div class="q-feedback" id="qf-${c.id}" hidden></div>
      ${revealed ? `<div class="q-answer-box">${renderRich(ansText, false)}</div>` : ''}
    </article>
  `;
}

function renderQuestions() {
  const list = getFilteredQuestions();
  $('#qCountLabel').textContent = `共 ${list.length} 题`;
  const slice = list.slice(0, state.qVisible);
  const box = $('#questionList');
  if (!slice.length) {
    box.innerHTML = '<div class="empty-state">没有匹配的关联题。</div>';
    $('#qLoadMoreWrap').hidden = true;
    return;
  }
  box.innerHTML = slice.map(renderQuestionCard).join('');
  const wrap = $('#qLoadMoreWrap');
  wrap.hidden = list.length <= state.qVisible;
  $('#qLoadMoreBtn').textContent = `加载更多（剩 ${list.length - state.qVisible} 题）`;
}

function quickGradeSubjective(qid) {
  const c = state.qById.get(qid);
  const inputEl = document.querySelector(`[data-input-for="${qid}"]`);
  const outEl = $(`#qf-${qid}`);
  if (!c || !inputEl || !outEl) return;
  const text = inputEl.value.trim();
  if (!text) {
    outEl.hidden = false;
    outEl.className = 'q-feedback bad';
    outEl.textContent = '先在输入框写几个关键词再点秒判。';
    return;
  }
  const rubric = Array.isArray(c.rubric) ? c.rubric : [];
  if (!rubric.length) {
    outEl.hidden = false;
    outEl.className = 'q-feedback';
    outEl.textContent = '该题暂无自动采分点，请点“看参考答案”自行核对。';
    return;
  }
  const hits = [];
  const misses = [];
  let got = 0;
  let total = 0;
  for (const r of rubric) {
    const w = Number(r.weight) || 1;
    total += w;
    const kws = r.keywords || [];
    const matched = kws.some(kw => text.includes(kw));
    if (matched) {
      got += w;
      hits.push(r.point);
    } else {
      misses.push(r.point);
    }
  }
  const ratio = total ? Math.round((got / total) * 100) : 0;
  outEl.hidden = false;
  outEl.className = `q-feedback ${ratio >= 60 ? 'ok' : 'bad'}`;
  outEl.innerHTML = `<strong>关键词命中 ${got.toFixed(1)} / ${total.toFixed(1)}（${ratio}%）</strong>` +
    (misses.length ? `<br>待补要点：${misses.map(escapeHtml).join('；')}` : '<br>核心采分点已基本覆盖！');
}

// ==================== 事件绑定 ====================
function bindEvents() {
  // 导航切换
  $$('.nav-tab').forEach(btn => btn.addEventListener('click', () => switchView(btn.dataset.view)));
  $('#brandHomeBtn').addEventListener('click', () => switchView('list'));

  // Hero 快捷跳转
  $('#jumpKeyCardsBtn').addEventListener('click', () => {
    state.fcScope = 'keyRed';
    $$('#fcScopeChips .chip').forEach(c => c.classList.toggle('active', c.dataset.scope === 'keyRed'));
    buildFcDeck();
    switchView('cards');
  });
  $('#jumpUnmasteredBtn').addEventListener('click', () => {
    state.fcScope = 'unmastered';
    $$('#fcScopeChips .chip').forEach(c => c.classList.toggle('active', c.dataset.scope === 'unmastered'));
    buildFcDeck();
    switchView('cards');
  });

  // 清单筛选
  $('#listScopeChips').addEventListener('click', e => {
    const btn = e.target.closest('.chip');
    if (!btn) return;
    state.listScope = btn.dataset.scope;
    $$('#listScopeChips .chip').forEach(c => c.classList.toggle('active', c === btn));
    renderList();
  });
  $('#listGroupChips').addEventListener('click', e => {
    const btn = e.target.closest('.chip');
    if (!btn) return;
    state.listGroup = btn.dataset.group;
    $$('#listGroupChips .chip').forEach(c => c.classList.toggle('active', c === btn));
    renderList();
  });
  $('#listSearchInput').addEventListener('input', e => {
    state.listSearch = e.target.value;
    renderList();
  });
  $('#hideAnswerToggle').addEventListener('change', e => {
    state.hideAnswer = e.target.checked;
    state.peekedIds.clear();
    renderList();
  });
  $('#listClozeToggle').addEventListener('change', e => {
    state.listCloze = e.target.checked;
    renderList();
  });

  // 清单卡片代理事件
  $('#itemList').addEventListener('click', e => {
    if (e.target.matches('[data-cloze]')) {
      e.target.classList.toggle('revealed');
      return;
    }
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const act = btn.dataset.action;
    if (act === 'peek') {
      if (!state.hideAnswer) return;
      const id = btn.dataset.id;
      if (state.peekedIds.has(id)) state.peekedIds.delete(id);
      else state.peekedIds.add(id);
      renderList();
    } else if (act === 'rate') {
      setItemRating(btn.dataset.id, btn.dataset.rate);
      renderList();
    } else if (act === 'jump-q') {
      state.qItem = btn.dataset.num;
      state.qDeck = 'all';
      state.qVisible = Q_PAGE_SIZE;
      $('#qItemSelect').value = btn.dataset.num;
      $$('#qDeckChips .chip').forEach(c => c.classList.toggle('active', c.dataset.deck === 'all'));
      switchView('questions');
    } else if (act === 'single-card') {
      state.fcScope = 'all';
      $$('#fcScopeChips .chip').forEach(c => c.classList.toggle('active', c.dataset.scope === 'all'));
      buildFcDeck(Number(btn.dataset.num));
      switchView('cards');
    }
  });

  // 翻卡事件
  $('#fcScopeChips').addEventListener('click', e => {
    const btn = e.target.closest('.chip');
    if (!btn) return;
    state.fcScope = btn.dataset.scope;
    $$('#fcScopeChips .chip').forEach(c => c.classList.toggle('active', c === btn));
    buildFcDeck();
    renderFlashcard();
  });
  $('#fcClozeToggle').addEventListener('change', e => {
    state.fcCloze = e.target.checked;
    renderFlashcard();
  });
  $('#fcHintToggle').addEventListener('change', e => {
    state.fcHint = e.target.checked;
    renderFlashcard();
  });
  $('#fcShuffleBtn').addEventListener('click', () => {
    state.fcShuffled = !state.fcShuffled;
    $('#fcShuffleBtn').textContent = state.fcShuffled ? '🔢 恢复顺序' : '🔀 乱序';
    buildFcDeck();
    renderFlashcard();
    toast(state.fcShuffled ? '已乱序洗牌' : '已按 1–65 顺序排列');
  });

  $('#fcCard').addEventListener('click', e => {
    if (e.target.matches('[data-cloze]')) {
      e.stopPropagation();
      e.target.classList.toggle('revealed');
      return;
    }
    if (e.target.closest('#fcBackQBtn')) {
      e.stopPropagation();
      const num = $('#fcBackQBtn').dataset.num;
      state.qItem = num;
      state.qDeck = 'all';
      $('#qItemSelect').value = num;
      $$('#qDeckChips .chip').forEach(c => c.classList.toggle('active', c.dataset.deck === 'all'));
      switchView('questions');
      return;
    }
    flipCard();
  });

  $('#fcPrevBtn').addEventListener('click', () => stepCard(-1));
  $('#fcNextBtn').addEventListener('click', () => stepCard(1));
  $('#fcRateWrong').addEventListener('click', () => rateCurrentCard('wrong'));
  $('#fcRateFuzzy').addEventListener('click', () => rateCurrentCard('fuzzy'));
  $('#fcRateOk').addEventListener('click', () => rateCurrentCard('mastered'));

  // 手机左右滑动切卡
  let touchX = null;
  $('#fcStage').addEventListener('touchstart', e => { touchX = e.touches[0].clientX; }, { passive: true });
  $('#fcStage').addEventListener('touchend', e => {
    if (touchX == null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    touchX = null;
    if (Math.abs(dx) > 55) stepCard(dx < 0 ? 1 : -1);
  }, { passive: true });

  // 键盘快捷键
  window.addEventListener('keydown', e => {
    if (state.view !== 'cards') return;
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
    if (e.code === 'Space') { e.preventDefault(); flipCard(); }
    else if (e.key === 'ArrowLeft') stepCard(-1);
    else if (e.key === 'ArrowRight') stepCard(1);
    else if (e.key === '1') rateCurrentCard('wrong');
    else if (e.key === '2') rateCurrentCard('fuzzy');
    else if (e.key === '3') rateCurrentCard('mastered');
  });

  // 防串台
  $('#cmpClozeToggle').addEventListener('change', e => {
    state.cmpCloze = e.target.checked;
    renderCompare();
  });
  $('#compareGrid').addEventListener('click', e => {
    if (e.target.matches('[data-cmp-mask]')) e.target.classList.toggle('revealed');
  });

  // 关联题
  $('#qDeckChips').addEventListener('click', e => {
    const btn = e.target.closest('.chip');
    if (!btn) return;
    state.qDeck = btn.dataset.deck;
    state.qVisible = Q_PAGE_SIZE;
    $$('#qDeckChips .chip').forEach(c => c.classList.toggle('active', c === btn));
    renderQuestions();
  });
  $('#qItemSelect').addEventListener('change', e => {
    state.qItem = e.target.value;
    state.qVisible = Q_PAGE_SIZE;
    renderQuestions();
  });
  $('#qSearchInput').addEventListener('input', e => {
    state.qSearch = e.target.value;
    state.qVisible = Q_PAGE_SIZE;
    renderQuestions();
  });
  $('#qWrongOnlyToggle').addEventListener('change', e => {
    state.qWrongOnly = e.target.checked;
    state.qVisible = Q_PAGE_SIZE;
    renderQuestions();
  });
  $('#qLoadMoreBtn').addEventListener('click', () => {
    state.qVisible += Q_PAGE_SIZE;
    renderQuestions();
  });

  $('#questionList').addEventListener('click', e => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const act = btn.dataset.action;
    const qid = btn.dataset.qid;
    if (act === 'goto-item') {
      const num = btn.dataset.num;
      state.listScope = 'all';
      state.listSearch = '';
      $('#listSearchInput').value = '';
      $$('#listScopeChips .chip').forEach(c => c.classList.toggle('active', c.dataset.scope === 'all'));
      switchView('list');
      setTimeout(() => document.getElementById(`item-${num}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 80);
    } else if (act === 'pick-opt') {
      const c = state.qById.get(qid);
      if (!c || state.progress.qDoneMap[qid]) return;
      const key = btn.dataset.key;
      if (c.deck === 'single') {
        const correct = (c.answer || []).includes(key);
        state.progress.qDoneMap[qid] = { correct, picked: [key] };
        markQuestionWrong(qid, !correct);
        renderQuestions();
      } else {
        const cur = new Set(state.qMultiDraft[qid] || []);
        if (cur.has(key)) cur.delete(key); else cur.add(key);
        state.qMultiDraft[qid] = [...cur].sort();
        renderQuestions();
      }
    } else if (act === 'submit-multi') {
      const c = state.qById.get(qid);
      const picked = [...(state.qMultiDraft[qid] || [])].sort();
      if (!picked.length) { toast('请至少选一项'); return; }
      const ans = [...(c.answer || [])].sort();
      const correct = picked.length === ans.length && picked.every((k, i) => k === ans[i]);
      state.progress.qDoneMap[qid] = { correct, picked };
      markQuestionWrong(qid, !correct);
      renderQuestions();
    } else if (act === 'redo-q') {
      delete state.progress.qDoneMap[qid];
      delete state.qMultiDraft[qid];
      saveProgress();
      renderQuestions();
    } else if (act === 'toggle-q-ans') {
      if (state.qRevealed.has(qid)) state.qRevealed.delete(qid);
      else state.qRevealed.add(qid);
      renderQuestions();
    } else if (act === 'toggle-q-wrong') {
      const isWrong = state.progress.qWrongIds.includes(qid);
      markQuestionWrong(qid, !isWrong);
      renderQuestions();
      toast(isWrong ? '已移出错题本' : '已加入错题本');
    } else if (act === 'quick-grade') {
      quickGradeSubjective(qid);
    }
  });

  // 设置弹窗
  $('#openSettingsBtn').addEventListener('click', () => {
    $('#showTipsToggle').checked = state.progress.showTips;
    $('#settingsModal').hidden = false;
  });
  $('#closeSettingsBtn').addEventListener('click', () => { $('#settingsModal').hidden = true; });
  $('#settingsModal').addEventListener('click', e => {
    if (e.target === $('#settingsModal')) $('#settingsModal').hidden = true;
  });
  $('#showTipsToggle').addEventListener('change', e => {
    state.progress.showTips = e.target.checked;
    saveProgress();
    renderList();
  });
  $('#exportBtn').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(state.progress, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'xi-thought-65-progress.json';
    a.click();
    URL.revokeObjectURL(url);
    toast('已导出进度 JSON');
  });
  $('#importBtn').addEventListener('click', () => $('#importFileInput').click());
  $('#importFileInput').addEventListener('change', async e => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      state.progress = { ...state.progress, ...parsed, totalQuestions: 65 };
      saveProgress();
      updateHeroStats();
      renderList();
      toast('进度导入成功');
    } catch {
      toast('导入失败：JSON 格式无效');
    }
    e.target.value = '';
  });
  $('#resetBtn').addEventListener('click', () => {
    if (!confirm('确定清空 65 条背诵进度和关联题记录吗？')) return;
    state.progress = {
      ratings: {},
      masteredIds: [],
      wrongMap: {},
      qWrongIds: [],
      qDoneMap: {},
      totalQuestions: 65,
      showTips: true
    };
    saveProgress();
    updateHeroStats();
    renderList();
    renderQuestions();
    $('#settingsModal').hidden = true;
    toast('已清空记录');
  });
}

// ==================== 初始化 ====================
async function init() {
  loadProgress();
  const [itemsResp, qResp] = await Promise.all([
    fetch('./data/items65.json'),
    fetch('./data/questions.json')
  ]);
  if (!itemsResp.ok || !qResp.ok) {
    $('#itemList').innerHTML = '<div class="empty-state">数据加载失败，请通过 HTTP 服务器或 GitHub Pages 打开。</div>';
    return;
  }
  state.data = await itemsResp.json();
  state.qData = await qResp.json();
  state.itemByNum = new Map(state.data.items.map(it => [it.num, it]));
  state.qById = new Map(state.qData.questions.map(q => [q.id, q]));
  $('#navQCount').textContent = state.qData.total;

  saveProgress(); // 保证 portal.js 读到 totalQuestions: 65
  updateCountdown();
  setInterval(updateCountdown, 60000);
  updateHeroStats();
  renderBonus();
  populateQuestionSelect();
  renderList();
  bindEvents();

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

init();
