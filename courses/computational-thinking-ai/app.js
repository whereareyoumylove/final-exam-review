import { diagram } from './diagrams.js';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const content = $('#content');
const modal = $('#modal');
const types = { single_choice: '单选', multi_choice: '多选', true_false: '判断', fill_blank: '填空', short_answer: '手算简答' };
const categories = {
  choice: '选择题 (30分)', short: '简答题 (20分)', coding: '编程题 (30分)', comprehensive: '综合/AI大题 (20分)',
};
const mockPapers = {
  mock_1: '模拟卷一（24题）', mock_2: '模拟卷二（24题）', mock_3: '模拟卷三（24题）',
};
const quickBanks = { ...mockPapers, review_bank: '复习题库（258题）' };
const sources = {
  official_sample: '2025 去年真题（24题·必刷）', ...quickBanks, class_quiz: '课堂原题', pdf: 'PDF 原题',
  past_exam: '2026 深圳真题', python: '含 Python 教程', expanded: '考点扩展',
};
const views = ['quiz', 'learn', 'wrong', 'quick'];
const escape = s => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const rich = s => escape(s).replace(/\x60([^\x60\n]+)\x60/g, '<code>$1</code>')
  .replace(/\)_([0-9]+)/g, ')<sub>$1</sub>').replaceAll('\n', '<br>');
const normalize = s => s.normalize('NFKC').trim().toLowerCase();
const list = (items, tag = 'ul') => `<${tag}>${items.map(s => `<li>${rich(s)}</li>`).join('')}</${tag}>`;
const day = () => new Date().toLocaleDateString('sv-SE');
let course, chapters, cheatsheet, roadmap, questions, byId, points, state;
let excludedChapters = new Set();
let chapter = 1, learnMode = 'chapter', wrongChapter = '', deck = [], position = 0, filter = {};
const mastered = id => state.masteredIds.includes(id);
const wrongIds = () => Object.keys(state.wrongMap);
const current = () => deck[position];
const isExcludedChapter = id => excludedChapters.has(Number(id));
const examQuestions = () => questions.filter(q => !isExcludedChapter(q.chapterId));

function initial() {
  return {
    courseId: course.id, totalQuestions: questions.length, masteredIds: [], wrongMap: {},
    todayCount: 0, date: day(), checkedPitfalls: [], lastView: 'quiz',
  };
}

function restore(data) {
  const validIds = (ids, valid) => Array.isArray(ids) && ids.every(valid) && new Set(ids).size === ids.length;
  if (data?.courseId !== course.id || !validIds(data.masteredIds, id => byId.has(id)) ||
      !data.wrongMap || typeof data.wrongMap !== 'object' || Array.isArray(data.wrongMap) ||
      !Object.entries(data.wrongMap).every(([id, n]) =>
        byId.has(id) && !data.masteredIds.includes(id) && Number.isSafeInteger(n) && n > 0) ||
      !validIds(data.checkedPitfalls, id => cheatsheet.pitfalls.some(p => p.id === id)) ||
      !Number.isSafeInteger(data.todayCount) || data.todayCount < 0 ||
      !/^\d{4}-\d{2}-\d{2}$/.test(data.date) || !views.includes(data.lastView)) {
    throw new Error('请选择本课程导出的有效进度文件。');
  }
  const { masteredIds, wrongMap, checkedPitfalls, lastView, todayCount, date } = data;
  // V1 and V2 share stable IDs. Keep all records and derive the new total from the bank.
  return { ...initial(), masteredIds, wrongMap, checkedPitfalls, lastView, todayCount, date };
}

function resetDay() {
  if (state.date !== day()) {
    state.date = day();
    state.todayCount = 0;
  }
}

function save() {
  resetDay();
  try {
    localStorage.setItem(course.storageKey, JSON.stringify(state));
  } catch {
    $('#warning').textContent = '无法写入本机存储，请在离开页面前导出备份。';
  }
  const examPool = examQuestions();
  const masteredExam = examPool.filter(q => mastered(q.id)).length;
  const percent = examPool.length ? Math.round(100 * masteredExam / examPool.length) : 0;
  $('.ring').style.setProperty('--value', percent + '%');
  $('#percent').textContent = percent + '%';
  $('#total').textContent = `必考已掌握 ${masteredExam} / ${examPool.length} 题`;
  $('#today').textContent = state.todayCount;
  $('#mistakes').textContent = `错题  ${wrongIds().length}  ›`;
}

function record(id, correct, attempt = true) {
  resetDay();
  if (attempt) state.todayCount++;
  state.masteredIds = state.masteredIds.filter(key => key !== id);
  if (correct) {
    state.masteredIds.push(id);
    delete state.wrongMap[id];
  } else {
    state.wrongMap[id] = (state.wrongMap[id] || 0) + 1;
  }
  save();
}

function status(id) {
  return mastered(id) ? 'ok' : state.wrongMap[id] ? 'bad' : 'new';
}
const statusNames = { ok: '已掌握', bad: '错题', new: '未做' };
function statusLabel(id) {
  const key = status(id);
  return `<span class="status ${key}">${statusNames[key]}</span>`;
}

function answer(q) {
  if (q.type === 'true_false') return q.answer ? '正确' : '错误';
  if (q.type === 'single_choice') return q.answer + ' · ' + q.options.find(o => o.key === q.answer).text;
  if (q.type === 'multi_choice') return q.options.filter(o => q.answer.includes(o.key))
    .map(o => o.key + ' · ' + o.text).join('\n');
  return q.answer;
}

// Tokenize the original text before escaping so copy and selection preserve indentation.
function python(code) {
  const tokens = /#[^\n]*|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|\b(?:def|return|if|else|elif|for|in|while|break|continue|and|or|not|import|from|as|class|lambda|None|True|False|is|try|except|raise|yield)\b/g;
  let html = '', offset = 0;
  for (const match of code.matchAll(tokens)) {
    const token = match[0];
    const kind = token.startsWith('#') ? 'comment' : /^["']/.test(token) ? 'string' : 'keyword';
    html += escape(code.slice(offset, match.index)) + '<span class="' + kind + '">' + escape(token) + '</span>';
    offset = match.index + token.length;
  }
  return html + escape(code.slice(offset));
}

function tutorial(t) {
  if (!t) return '';
  return `<section class="tutorial"><h3>🐍 Python 编程教程（手算步骤对照）</h3>
    <b>${rich(t.title)}</b><p>${rich(t.goal)}</p>
    <div class="codebar">Python <button data-action="copy">复制代码</button></div>
    <pre><code>${python(t.code)}</code></pre>
    <h4>手算步骤对照</h4>${list(t.trace, 'ol')}
    <p class="note"><b>考试要点</b>　${rich(t.keyTakeaway)}</p></section>`;
}

const retryButton = '<button type="button" data-action="retry" class="link">再练一次</button>';

function solution(q, self = false) {
  return `<section class="solution">
    <h4>参考答案</h4><div class="answer">${rich(answer(q))}</div>
    ${self ? `<div class="actions self"><button data-action="yes" class="primary">✓ 我会了</button>
      <button data-action="no" class="danger">× 不会或算错了</button>${retryButton}</div>` : ''}
    <h4>答案解析</h4><p>${rich(q.explanation)}</p>
    ${q.pitfall ? `<p class="caution"><b>易错提醒</b>　${rich(q.pitfall)}</p>` : ''}
    ${tutorial(q.pythonTutorial)}
    <button class="link" data-point="${q.knowledgePointId}">查看对应知识点 →</button>
  </section>`;
}

function choices(q) {
  return q.type === 'true_false' ? [{ key: true, text: '正确' }, { key: false, text: '错误' }] : q.options;
}

function controls(q) {
  if (q.type === 'short_answer') return `
    <textarea aria-label="手算草稿" rows="4" placeholder="可在此写下手算过程或答案，切题后清空"></textarea>
    <button class="primary reveal" data-action="reveal">显示答案与解析</button>`;
  if (q.type === 'fill_blank') return `<form class="actions">
    <input required autocomplete="off" aria-label="填写答案" placeholder="填写答案">
    <button class="primary">检查答案</button>
    <button type="button" data-action="reveal">直接看答案</button></form>`;
  const multi = q.type === 'multi_choice';
  const options = choices(q).map((o, i) => `<button class="option" data-action="select" data-index="${i}"${multi ? ' aria-pressed="false"' : ''}>
    <b>${q.options ? escape(o.key) : i + 1}</b><span>${rich(o.text)}</span></button>`).join('');
  const reveal = '<button type="button" class="reveal choice-reveal" data-action="reveal">直接看答案</button>';
  if (!multi) return options + reveal;
  return `<small>可选多项，全部选对才得分</small>${options}
    <div class="actions multi-actions">
      <button type="button" class="primary" data-action="submit" disabled>提交答案</button>${reveal}
    </div>`;
}

function exercise(q) {
  return `<div class="exercise" data-id="${q.id}">
    <div class="meta"><span class="chip">${types[q.type]}</span>${escape(q.sourceLabel)}
      ${q.optionalSkip ? `<span class="prio-pill prio-off" title="${escape(q.optionalNote || '今年不考，可选择不做')}">今年不考 · 可跳过</span>` : ''}
      ${q.pythonTutorial ? '<span class="python">Python</span>' : ''}
      <span class="mark">${statusLabel(q.id)}</span></div>
    ${q.optionalSkip ? `<p class="optional-note">${escape(q.optionalNote || '本题对应今年不考内容，可选择不做。')}</p>` : ''}
    <h2 class="prompt">${rich(q.prompt)}</h2>
    ${q.codeSnippet ? `<pre><code>${python(q.codeSnippet)}</code></pre>` : ''}
    ${diagram(q.diagramId, true)}
    <div class="controls">${controls(q)}</div>
    <div class="feedback" role="status"></div><div class="detail"></div>
  </div>`;
}

function selectedKeys(box, q) {
  return new Set($$('.option[aria-pressed="true"]', box).map(el => q.options[el.dataset.index].key));
}

function showResult(box, correct, selected) {
  if (box.dataset.graded) return;
  const q = byId.get(box.dataset.id);
  const reveal = correct === undefined;
  if (reveal && $('.solution', box)) return;
  $$('button,input,textarea', $('.controls', box)).forEach(el => { el.disabled = true; });
  $$('[data-action="reveal"]', box).forEach(el => { el.hidden = true; });
  const multi = q.type === 'multi_choice';
  const answers = new Set(multi ? q.answer : [q.answer]);
  const submit = $('[data-action="submit"]', box);
  if (submit) submit.hidden = true;
  $$('.option', box).forEach((el, i) => {
    const right = answers.has(choices(q)[i].key);
    const picked = multi ? el.getAttribute('aria-pressed') === 'true' : i === selected;
    if (right) el.classList.add('right');
    else if (picked) el.classList.add('incorrect');
    if (multi && (right || picked)) {
      const label = document.createElement('strong');
      label.textContent = !right ? '误选' : picked ? '✓' : reveal ? '正确' : '漏选';
      el.append(label);
    }
  });
  if (!$('.solution', box)) $('.detail', box).innerHTML = solution(q, reveal);
  if (reveal) {
    const panel = $('.solution h4', box);
    if (panel.getBoundingClientRect().top > innerHeight - 225) panel.scrollIntoView({ block:'center' });
    return;
  }
  box.dataset.graded = 'true';
  $('.self', box)?.remove();
  record(q.id, correct);
  $('.mark', box).innerHTML = statusLabel(q.id);
  $('.feedback', box).innerHTML = (correct
    ? '<b class="ok">回答正确，已掌握</b>'
    : `<b class="bad">已加入错题本 · 累计错 ${state.wrongMap[q.id]} 次</b>`) + retryButton;
  const row = box.closest('.row');
  if (row) {
    $('.rowStatus', row).innerHTML = statusLabel(q.id);
    const point = row.closest('.point');
    if (point) $('.badge', point).textContent = badge(points.get(point.id));
    if (state.lastView === 'learn') refreshLearnPriority();
    if (state.lastView === 'wrong') {
      $('.times', row).textContent = correct ? '已移出' : '错 ' + state.wrongMap[q.id] + ' 次';
      $('[data-master]', row).hidden = correct;
      $('#redo').disabled = !wrongIds().length;
      $('#wrongTotal').textContent = wrongIds().length;
      // Keep the explanation readable until the corrected row is closed.
      row.ontoggle = () => { if (!row.open && mastered(q.id)) renderWrong(); };
    }
  }
  if (state.lastView === 'quiz') refreshGrid();
  const feedback = $('.feedback', box);
  if (feedback.getBoundingClientRect().bottom > innerHeight - 90) feedback.scrollIntoView({ block:'center' });
}

content.addEventListener('submit', event => {
  event.preventDefault();
  const box = event.target.closest('.exercise');
  const input = $('input', box);
  const value = normalize(input.value);
  if (!value) return input.focus();
  showResult(box, byId.get(box.dataset.id).acceptedAnswers.some(s => normalize(s) === value));
});

content.addEventListener('click', async event => {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const box = button.closest('.exercise');
  const q = byId.get(box.dataset.id);
  const index = Number(button.dataset.index);
  switch (button.dataset.action) {
    case 'copy':
      try {
        await navigator.clipboard.writeText(q.pythonTutorial.code);
        button.textContent = '已复制 ✓';
      } catch {
        const range = document.createRange();
        range.selectNodeContents($('.tutorial pre', box));
        getSelection().removeAllRanges();
        getSelection().addRange(range);
        button.textContent = '已选中，请手动复制';
      }
      break;
    case 'select':
      if (q.type === 'multi_choice') {
        button.setAttribute('aria-pressed', button.getAttribute('aria-pressed') !== 'true');
        $('[data-action="submit"]', box).disabled = !selectedKeys(box, q).size;
      } else {
        showResult(box, choices(q)[index].key === q.answer, index);
      }
      break;
    case 'submit': {
      const picked = selectedKeys(box, q);
      if (picked.size) showResult(box, picked.size === q.answer.length && q.answer.every(key => picked.has(key)));
      break;
    }
    case 'reveal': showResult(box); break;
    case 'yes': showResult(box, true); break;
    case 'no': showResult(box, false); break;
    case 'retry': {
      const container = box.parentElement;
      container.innerHTML = exercise(q);
      const prompt = $('.prompt', container);
      if (prompt.getBoundingClientRect().top < $('header').getBoundingClientRect().bottom) {
        prompt.scrollIntoView({ block:'start' });
      }
      break;
    }
  }
});

function chapterSelect(id, selected, allLabel = '全部章节') {
  return `<select id="${id}" aria-label="按章节筛选"><option value="">${allLabel}</option>${chapters.map(ch =>
    `<option value="${ch.id}" ${selected == ch.id ? 'selected' : ''}>${escape(ch.shortTitle)}${ch.excludedFromExam ? '（不考）' : ''}</option>`).join('')}</select>`;
}

function filterSelect(id, label, options) {
  return `<select id="${id}" aria-label="按${label}筛选"><option value="">全部${label}</option>
    ${Object.entries(options).map(([key, name]) =>
      `<option value="${key}" ${key === filter[id] ? 'selected' : ''}>${name}</option>`).join('')}
  </select>`;
}

function selectedSources(source = filter.source) {
  if (Array.isArray(source)) return source.filter(Boolean);
  return source ? [source] : [];
}

function matchSingleSource(q, source) {
  if (source === 'pdf') return q.source === 'pdf_exercise' || q.source === 'pdf_selftest';
  if (source === 'python') return !!q.pythonTutorial;
  return q.source === source;
}

function matchesSource(q, source) {
  const picked = selectedSources(source);
  return !picked.length || picked.some(key => matchSingleSource(q, key));
}

function sourceSummaryLabel(picked) {
  if (!picked.length) return '全部来源';
  if (picked.length === 1) return sources[picked[0]] || picked[0];
  return `来源（已选 ${picked.length} 项）`;
}

function sourcePickerHtml() {
  const picked = selectedSources();
  return `<details class="source-picker" id="sourcePicker">
    <summary id="sourceSummary" class="${picked.length ? 'active' : ''}" aria-label="按来源多选筛选">
      <span class="source-text">${escape(sourceSummaryLabel(picked))}</span>
    </summary>
    <div class="source-menu" role="group" aria-label="选择题目来源">
      <div class="source-head"><small>可多选（合并刷题）</small><button type="button" class="link" id="clearSources">全部/清空</button></div>
      <div class="source-opts">${Object.entries(sources).map(([key, name]) =>
        `<label><input type="checkbox" name="source" value="${key}" ${picked.includes(key) ? 'checked' : ''}><span>${escape(name)}</span></label>`).join('')}
      </div>
      <div class="source-foot"><button type="button" class="primary" id="doneSources">完成</button></div>
    </div>
  </details>`;
}

function buildDeck() {
  const pool = filter.ids ? filter.ids.map(id => byId.get(id)) : questions;
  deck = pool.filter(q =>
    (filter.ids || filter.chapter || !isExcludedChapter(q.chapterId)) &&
    (!filter.chapter || filter.chapter == q.chapterId) &&
    (!filter.category || q.examCategory === filter.category) && matchesSource(q, filter.source) &&
    (!filter.kind || q.type === filter.kind) && (!filter.pending || !mastered(q.id)) &&
    (!filter.skipOptional || !q.optionalSkip));
  position = 0;
}

function start(filterOptions = {}, target) {
  filter = { ...filterOptions };
  if ('source' in filter) filter.source = selectedSources(filter.source);
  buildDeck();
  if (target) position = Math.max(0, deck.findIndex(q => q.id === target));
  view('quiz');
}

function renderQuiz() {
  const hasOptional = questions.some(q => q.optionalSkip);
  content.innerHTML = `<div class="filters">
    ${chapterSelect('chapter', filter.chapter, '全部必考章节')}
    ${filterSelect('category', '考试板块', categories)}
    ${sourcePickerHtml()}
    ${filterSelect('kind', '题型', types)}
    <label><input id="pending" type="checkbox">仅未掌握</label>
    ${hasOptional ? '<label><input id="skipOptional" type="checkbox">跳过可选/非考题</label>' : ''}
    <button id="shuffle"><svg viewBox="0 0 24 24"><path d="M3 6h3c5 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3q2 0 4-3m4-6q2-3 4-3h3m-3-3 3 3-3 3"/></svg>乱序</button>
    ${filter.label ? `<button id="remove" class="chip">${escape(filter.label)}　×</button>` : ''}
    </div><div class="layout"><div id="task" class="card"></div><aside class="card"></aside></div>`;
  $('#pending').checked = !!filter.pending;
  if (hasOptional) $('#skipOptional').checked = !!filter.skipOptional;
  const syncSources = () => {
    const picked = $$('#sourcePicker input[name="source"]:checked').map(el => el.value);
    filter.source = picked;
    const summary = $('#sourceSummary');
    if (summary) {
      $('.source-text', summary).textContent = sourceSummaryLabel(picked);
      summary.classList.toggle('active', picked.length > 0);
    }
    return picked;
  };
  $('.filters').onchange = () => {
    Object.assign(filter, {
      chapter: $('#chapter').value, category: $('#category').value, source: syncSources(),
      kind: $('#kind').value, pending: $('#pending').checked,
      skipOptional: !!$('#skipOptional')?.checked,
    });
    buildDeck();
    showQuestion();
  };
  $('#clearSources').onclick = () => {
    $$('#sourcePicker input[name="source"]').forEach(el => { el.checked = false; });
    syncSources();
    buildDeck();
    showQuestion();
  };
  $('#doneSources').onclick = () => { $('#sourcePicker').open = false; };
  $('#remove')?.addEventListener('click', () => start());
  $('#shuffle').onclick = () => {
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    showQuestion(0);
  };
  showQuestion(position);
}

function grid() {
  return `<div class="legend">${['new','ok','bad'].map(key => `<span class="status ${key}">${statusNames[key]}</span>`).join('')}</div>
    <div class="grid">${deck.map((q, i) => `<button data-pos="${i}" class="${status(q.id)}"
      aria-label="第 ${i+1} 题，${statusNames[status(q.id)]}" aria-current="${i === position}">${i+1}</button>`).join('')}</div>`;
}

function refreshGrid() {
  $('aside').innerHTML = `<h3>答题卡 <small>共 ${deck.length} 题</small></h3>${grid()}`;
  const active = $('aside [aria-current="true"]');
  if (active) active.parentElement.scrollTop = active.offsetTop - 120;
}

function showQuestion(index = 0) {
  position = index;
  const q = current();
  $('#pager').hidden = !q;
  $('aside').hidden = !q;
  $('#shuffle').disabled = deck.length < 2;
  if (!q) {
    $('#task').innerHTML = '<div class="empty"><h3>当前筛选下没有题目</h3><button id="reset">查看全部题目</button></div>';
    $('#reset').onclick = () => start();
    return;
  }
  $('#task').innerHTML = `<div class="topic">第 ${q.chapterId} 章　/　${escape(points.get(q.knowledgePointId).title)}</div>
    <div>${exercise(q)}</div>
    <div class="keys">← → 切题　 ·　1–6 选择${q.type === 'multi_choice' ? '　 ·　Enter 提交' : ''}　 ·　空格显示答案</div>`;
  refreshGrid();
  $('#prev').disabled = index === 0;
  $('#next').disabled = index === deck.length - 1;
  $('#position').innerHTML = `<b>${index+1}</b> / ${deck.length}　▦`;
  if (!$('#sourcePicker')?.open) window.scrollTo(0, 0);
}

$('#prev').onclick = () => showQuestion(position - 1);
$('#next').onclick = () => showQuestion(position + 1);
$('#position').onclick = () => {
  openModal('答题卡', grid());
  $('#panel [aria-current="true"]').scrollIntoView({ block:'center' });
};
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && $('#sourcePicker')?.open) {
    $('#sourcePicker').open = false;
    return;
  }
  if (modal.open || !state || event.altKey || event.ctrlKey ||
      event.metaKey || event.target.closest('input,select,textarea,[contenteditable]')) return;
  const quiz = state.lastView === 'quiz';
  const box = quiz ? $('#task .exercise') : event.target.closest('.exercise');
  if (!box) return;
  if (quiz && event.key === 'ArrowRight') $('#next').click();
  else if (quiz && event.key === 'ArrowLeft') $('#prev').click();
  else if (/^[1-6]$/.test(event.key) && !event.repeat) {
    const option = $$('.option', box)[Number(event.key)-1];
    // Move focus off the pager so Enter submits the selection after a mouse-driven question change.
    option?.focus();
    option?.click();
  } else if (event.key === 'Enter' && !event.target.closest('button:not(.option)') &&
      $('[data-action="submit"]:not([hidden])', box)) {
    event.preventDefault();
    if (!event.repeat) $('[data-action="submit"]', box).click();
  } else if (event.code === 'Space' && !event.repeat && !event.target.closest('button:not(#prev,#next,.option)')) {
    event.preventDefault();
    showResult(box);
  }
});

function row(q, wrong = false) {
  return `<details class="row" data-question="${q.id}">
    <summary><span class="rowStatus">${statusLabel(q.id)}</span><span class="chip">${types[q.type]}</span>
      <small>${escape(q.sourceLabel)}</small>
      ${q.optionalSkip ? '<span class="prio-pill prio-off">今年不考 · 可跳过</span>' : ''}
      ${wrong ? `<b class="bad times">错 ${state.wrongMap[q.id]} 次</b>` : ''}
      <span class="preview">${rich(q.prompt)}</span>
    </summary>
    <div class="inline"></div>
    ${wrong ? `<button class="link" data-master="${q.id}">✓ 已掌握，移出错题本</button>` : ''}
  </details>`;
}

content.addEventListener('toggle', event => {
  const el = event.target;
  if (!el.matches('.row[open]')) return;
  const box = $('.inline', el);
  if (!box.children.length) box.innerHTML = exercise(byId.get(el.dataset.question));
}, true);

function table({ headers, rows }) {
  return `<div class="table"><table><thead><tr>${headers.map(s => `<th>${rich(s)}</th>`).join('')}</tr></thead>
    <tbody>${rows.map(row => `<tr>${row.map(s => `<td>${rich(s)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

const pct = n => n.toFixed(1) + '%';

function badge(p) {
  return `已掌握 ${p.relatedQuestionIds.filter(mastered).length}/${p.relatedQuestionIds.length} 题`;
}

function priorityTier(rank) {
  if (rank <= 10) return { cls: 'prio-high', label: `🔥 高优先 #${rank}` };
  if (rank <= 24) return { cls: 'prio-mid', label: `⚡ 中优先 #${rank}` };
  return { cls: 'prio-low', label: `低优先 #${rank}` };
}

function pointMetrics(p) {
  const total = p.relatedQuestionIds.length;
  const masteredCount = p.relatedQuestionIds.filter(mastered).length;
  const unmastered = total - masteredCount;
  const wrongCount = p.relatedQuestionIds.filter(id => state.wrongMap[id]).length;
  const unmasteredRatio = total ? unmastered / total : 0;
  const wrongBoost = 1 + 0.35 * wrongCount;
  const score = p.examWeight * (0.25 + 0.75 * unmasteredRatio) * wrongBoost;
  return { point: p, total, masteredCount, unmastered, wrongCount, score };
}

function rankedPoints() {
  const items = [...points.values()]
    .filter(p => !isExcludedChapter(p.chapterId) && p.examWeight > 0)
    .map(pointMetrics);
  const totalScore = items.reduce((sum, item) => sum + item.score, 0) || 1;
  items.sort((a, b) => (b.score - a.score) || (b.point.examWeight - a.point.examWeight) || (a.point.chapterId - b.point.chapterId));
  return items.map((item, i) => ({ ...item, rank: i + 1, share: (item.score / totalScore) * 100 }));
}

function reasonLine(p, rankInfo, totalRanked) {
  if (isExcludedChapter(p.chapterId) || !rankInfo) {
    return `不考范围 · 默认刷题与优先推荐已自动跳过（仍可查阅） · ${p.weightReason}`;
  }
  return `全课优先度 #${rankInfo.rank}/${totalRanked} · 考频权重 ${pct(p.examWeight)} · 动态推荐 ${pct(rankInfo.share)} · ${p.weightReason}`;
}

function refreshLearnPriority() {
  const ranked = rankedPoints();
  const boxEl = $('#priorityBox');
  if (boxEl) boxEl.outerHTML = priorityCard(ranked);
  const rankMap = new Map(ranked.map(item => [item.point.id, item]));
  for (const card of $$('.point', content)) {
    const info = rankMap.get(card.id);
    if (!info) continue;
    const tier = priorityTier(info.rank);
    const pill = $('.prio-pill', card);
    if (pill) {
      pill.className = 'prio-pill ' + tier.cls;
      pill.textContent = tier.label;
    }
    const shareEl = $('.card-share', card);
    if (shareEl) shareEl.textContent = `推荐 ${pct(info.share)}`;
    const reasonEl = $('.weight-reason', card);
    if (reasonEl) reasonEl.textContent = reasonLine(info.point, info, ranked.length);
  }
}

function priorityCard(ranked) {
  const top = ranked.slice(0, 5);
  return `<section class="card priority" id="priorityBox" aria-label="优先复习推荐">
    <div class="heading">
      <div><h3>🔥 优先复习推荐（Top 5）</h3><small>综合考频权重 % 与个人薄弱度动态排序 · 仅含必考 ${ranked.length} 个知识点（已排除不考章节）</small></div>
      <span class="chip">必考总权 100.0%</span>
    </div>
    <ol class="priority-list">${top.map(item => {
      const p = item.point;
      const weak = item.wrongCount ? `错 ${item.wrongCount} 题` :
        item.unmastered ? `未掌握 ${item.unmastered}/${item.total}` : '已全部掌握';
      const weakClass = item.wrongCount ? 'bad' : item.unmastered ? '' : 'ok';
      return `<li class="priority-item">
        <span class="rank">#${item.rank}</span>
        <button type="button" class="priority-go" data-point="${p.id}">
          <b>${escape(p.section)} ${rich(p.title)}</b>
          <small>第 ${p.chapterId} 章 · ${escape(p.weightReason)} · <span class="${weakClass}">${weak}</span></small>
        </button>
        <div class="priority-meta">
          <span class="weight-pill" title="考试考频权重">考频 ${pct(p.examWeight)}</span>
          <small class="share-pill" title="当前动态优先占比">推荐 ${pct(item.share)}</small>
          <button type="button" class="link priority-drill" data-drill="${p.id}">▶ 专刷</button>
        </div>
      </li>`;
    }).join('')}</ol>
  </section>`;
}

function glossary(entries) {
  if (!entries?.length) return '';
  return `<section class="glossary"><h4>📖 专有名词解释</h4>
    <dl>${entries.map(({term, explain}) => `<div>
      <dt>${rich(term)}</dt><dd>${rich(explain)}</dd>
    </div>`).join('')}</dl></section>`;
}

function pointCard(p, rankInfo = null, totalRanked = 0, showChapterTag = false) {
  const ex = p.example;
  const excluded = isExcludedChapter(p.chapterId) || !rankInfo;
  const tier = excluded ? null : priorityTier(rankInfo.rank);
  return `<article class="card point${excluded ? ' excluded' : ''}" id="${p.id}">
    <div class="heading">
      <h2><em>${escape(p.section)}</em> ${rich(p.title)}</h2>
      <div class="point-badges">
        ${excluded
          ? '<span class="prio-pill prio-off" title="教材不考范围">不考 · 0.0%</span>'
          : `<span class="prio-pill ${tier.cls}" title="全课动态复习优先级">${tier.label}</span>
             ${showChapterTag ? `<span class="chip">第 ${p.chapterId} 章</span>` : ''}
             <span class="weight-pill" title="${escape(p.weightReason)}">考频 ${pct(p.examWeight)}</span>
             <span class="share-pill card-share" title="当前动态推荐占比">推荐 ${pct(rankInfo.share)}</span>`}
        <span class="badge">${badge(p)}</span>
      </div>
    </div>
    <p class="weight-reason">${escape(reasonLine(p, rankInfo, totalRanked))}</p>
    <section class="related"><div class="heading"><h3>关联练习</h3>
      <button class="link" data-drill="${p.id}">▶ 专刷本考点全部 ${p.relatedQuestionIds.length} 题</button></div>
      ${p.relatedQuestionIds.map(id => row(byId.get(id))).join('')}</section>
    <section class="body"><h3>知识点速览</h3><p class="note">${rich(p.intuition)}</p>
      ${glossary(p.glossary)}
      ${list(p.summary)}
      ${p.formulas ? `<div class="formula">${p.formulas.map(rich).join('<br>')}</div>` : ''}
      ${p.table ? table(p.table) : ''}
      ${diagram(p.diagramId)}
      ${ex ? `<h4>${rich(ex.title)}</h4>${list(ex.steps, 'ol')}<b>${rich(ex.result)}</b>` : ''}
      ${p.pitfalls?.length ? `<div class="caution"><b>易错提醒</b>${list(p.pitfalls)}</div>` : ''}
    </section></article>`;
}

function chapterWeightBadge(ch, chWeight) {
  return ch.excludedFromExam
    ? '<span id="chapterWeight" class="prio-pill prio-off">本章不考 · 权重 0.0%</span>'
    : `<span id="chapterWeight" class="weight-pill">本章合计权重 ${pct(chWeight)}</span>`;
}

function chapterBodyHtml(ch, chWeight, rankMap, totalRanked) {
  return `<div class="chapter-head"><h2>第 ${ch.id} 章　${rich(ch.title)}</h2>${ch.excludedFromExam
      ? '<span class="prio-pill prio-off">不考章节 · 0.0%</span>'
      : `<span class="weight-pill">本章权重 ${pct(chWeight)}</span>`}</div>
    ${ch.excludedFromExam ? '<p class="caution">本章节不在本次期末考纲范围内（已按老师 PPT 考纲自动从默认刷题与优先复习推荐中排除，内容保留供随时查阅）。</p>' : ''}
    <p class="goal">${rich(ch.goal)}</p>${ch.points.map(p => pointCard(p, rankMap.get(p.id), totalRanked, false)).join('')}`;
}

function updateChapterSection() {
  const ranked = rankedPoints();
  const rankMap = new Map(ranked.map(item => [item.point.id, item]));
  const ch = chapters.find(item => item.id === chapter);
  const chWeight = ch.points.reduce((sum, p) => sum + p.examWeight, 0);
  $$('.chapters button').forEach(btn => btn.setAttribute('aria-pressed', Number(btn.dataset.chapter) === chapter));
  const weightEl = $('#chapterWeight');
  if (weightEl) weightEl.outerHTML = chapterWeightBadge(ch, chWeight);
  const bodyEl = $('#chapterBody');
  if (bodyEl) bodyEl.innerHTML = chapterBodyHtml(ch, chWeight, rankMap, ranked.length);
}

function renderLearn() {
  const ranked = rankedPoints();
  const rankMap = new Map(ranked.map(item => [item.point.id, item]));
  const ch = chapters.find(item => item.id === chapter);
  const chWeight = ch.points.reduce((sum, p) => sum + p.examWeight, 0);
  const modeBar = `<div class="learn-bar">
    <div class="mode-switch" role="group" aria-label="知识点浏览模式">
      <button type="button" data-learn-mode="chapter" aria-pressed="${learnMode === 'chapter'}">按章节查看</button>
      <button type="button" data-learn-mode="priority" aria-pressed="${learnMode === 'priority'}">按全课优先度排行</button>
    </div>
    ${learnMode === 'chapter'
      ? chapterWeightBadge(ch, chWeight)
      : `<small>按考频权重 × 个人薄弱度从高到低排列（必考 ${ranked.length} 个知识点，已排除不考章节）</small>`}
  </div>`;
  if (learnMode === 'priority') {
    content.innerHTML = priorityCard(ranked) + modeBar +
      ranked.map(item => pointCard(item.point, item, ranked.length, true)).join('');
    return;
  }
  content.innerHTML = priorityCard(ranked) + modeBar + `<div class="chapters">${chapters.map(c => {
    const cw = c.points.reduce((sum, p) => sum + p.examWeight, 0);
    return `<button data-chapter="${c.id}" class="${c.excludedFromExam ? 'excluded' : ''}" aria-pressed="${chapter === c.id}">${escape(c.shortTitle)}<span class="ch-tag">${c.excludedFromExam ? '不考' : pct(cw)}</span></button>`;
  }).join('')}</div><div id="chapterBody">${chapterBodyHtml(ch, chWeight, rankMap, ranked.length)}</div>`;
  const active = $('.chapters [aria-pressed="true"]');
  active.parentElement.scrollLeft = active.offsetLeft - 40;
}

function renderWrong() {
  const ids = wrongIds().filter(id => !wrongChapter || byId.get(id).chapterId == wrongChapter);
  content.innerHTML = `<div class="heading section"><h2>错题本 · <span id="wrongTotal">${wrongIds().length}</span></h2>
    ${chapterSelect('wrongChapter', wrongChapter)}
    <button class="primary" id="redo" ${wrongIds().length ? '' : 'disabled'}>▶ 一键重刷全部错题</button></div>
    <section class="card">${ids.length ? ids.map(id => row(byId.get(id), true)).join('') :
      `<div class="empty"><h2>✓　${wrongChapter ? '本章没有错题' : '错题本是空的'}</h2>
        <p>保持手感，继续练习吧。</p><button id="practice">去刷题 →</button></div>`}</section>`;
  $('#wrongChapter').onchange = event => {
    wrongChapter = event.target.value;
    renderWrong();
  };
  $('#redo').onclick = () => start({ ids: wrongIds(), label:'错题重刷' });
  $('#practice')?.addEventListener('click', () => start({ chapter:wrongChapter }));
}

function renderQuick() {
  const sampleCount = questions.filter(q => q.source === 'official_sample').length;
  content.innerHTML = `<div class="heading section"><h2>考前速查</h2>
      <button class="primary" id="sample">▶ 刷全套 2025 去年真题（${sampleCount}题）</button></div>
    <div class="mock-papers" role="group" aria-label="整套模拟卷与复习题库练习">
      ${Object.entries(quickBanks).map(([source, label]) =>
        `<button data-paper="${source}">▶ 刷${label}</button>`).join('')}
    </div>
    <section class="card"><h2>公式与口诀速查表</h2>
      <input type="search" id="keyword" aria-label="过滤公式" placeholder="按关键词过滤公式与口诀">
      <div id="rules"></div></section>
    <section class="card"><div class="heading"><h2>八道快速自测</h2>
      <button class="primary" id="test">进入刷题模式刷这 ${cheatsheet.selfTestIds.length} 题</button></div>
      ${cheatsheet.selfTestIds.map(id => {
        const q = byId.get(id);
        return `<details class="test"><summary>${rich(q.prompt)}
          ${q.options ? list(q.options.map(o => o.key + '. ' + o.text)) : ''}</summary>
          <div>${solution(q)}</div></details>`;
      }).join('')}</section>
    <section class="card"><h2>考前避坑自查清单</h2>
      ${cheatsheet.pitfalls.map(p => `<label class="check"><input type="checkbox" value="${p.id}"
        ${state.checkedPitfalls.includes(p.id) ? 'checked' : ''}><span><b>${rich(p.title)}</b><br>${rich(p.detail)}</span></label>`).join('')}</section>
    <section class="card"><h2>复习路线建议</h2>
      ${roadmap.map(s => `<h4>${s.step}. ${rich(s.title)}</h4><p>${rich(s.tip)}</p>`).join('')}</section>`;
  $('#sample').onclick = () => start({ source:'official_sample' });
  $$('[data-paper]', content).forEach(button => {
    button.onclick = () => start({ source:button.dataset.paper });
  });
  $('#test').onclick = () => start({ ids:cheatsheet.selfTestIds, label:'考前自测' });
  $('#keyword').oninput = event => {
    const key = normalize(event.target.value);
    $('#rules').innerHTML = cheatsheet.formulas.filter(f => normalize(f.topic + f.rule).includes(key))
      .map(f => `<button class="rule" data-chapter="${f.chapterId}"><b>${rich(f.topic)}</b><span>${rich(f.rule)}</span>
        <small>第 ${f.chapterId} 章 ›</small></button>`).join('') || '<p>没有匹配的公式</p>';
  };
  $('#keyword').dispatchEvent(new Event('input'));
  $$('.check input').forEach(input => {
    input.onchange = () => {
      state.checkedPitfalls = $$('.check input:checked').map(el => el.value);
      save();
    };
  });
}

function view(name, pointId) {
  if (modal.open) modal.close();
  state.lastView = name;
  save();
  $$('nav button').forEach(el => el.setAttribute('aria-pressed', el.dataset.view === name));
  $('#pager').hidden = true;
  ({ quiz:renderQuiz, learn:renderLearn, wrong:renderWrong, quick:renderQuick })[name]();
  window.scrollTo(0, 0);
  if (pointId) {
    const card = document.getElementById(pointId);
    if (card) {
      card.classList.add('highlight');
      card.scrollIntoView();
    }
  }
}

document.addEventListener('click', event => {
  const picker = $('#sourcePicker');
  if (picker?.open && !picker.contains(event.target)) picker.open = false;
  const button = event.target.closest('button');
  if (!button || !state) return;
  const d = button.dataset;
  if (d.learnMode && d.learnMode !== learnMode) {
    learnMode = d.learnMode;
    renderLearn();
  } else if (d.view && d.view !== state.lastView) {
    if (d.view === 'wrong') wrongChapter = '';
    if (d.view === 'quiz' && filter.pending) buildDeck();
    view(d.view);
  } else if (d.point) {
    chapter = points.get(d.point).chapterId;
    if (isExcludedChapter(chapter)) learnMode = 'chapter';
    if (state.lastView === 'learn' && learnMode === 'priority' && !modal.open) {
      $$('.point.highlight').forEach(el => el.classList.remove('highlight'));
      const card = document.getElementById(d.point);
      if (card) {
        card.classList.add('highlight');
        card.scrollIntoView({ behavior: 'smooth' });
      }
    } else {
      view('learn', d.point);
      if (d.term !== undefined) {
        const entry = $$('.glossary dl > div', document.getElementById(d.point))[Number(d.term)];
        entry.classList.add('term-hit');
        entry.scrollIntoView({ block:'center' });
      }
    }
  } else if (d.chapter) {
    const nextChapter = Number(d.chapter);
    const inLearnChapter = state.lastView === 'learn' && learnMode === 'chapter' && !modal.open && $('#chapterBody');
    learnMode = 'chapter';
    chapter = nextChapter;
    if (inLearnChapter) {
      updateChapterSection();
    } else {
      view('learn');
      $('.chapters')?.scrollIntoView({ block: 'start' });
    }
  } else if (d.drill) {
    const p = points.get(d.drill);
    start({ ids:p.relatedQuestionIds, label:p.section + ' ' + p.title });
  } else if (d.master) {
    record(d.master, true, false);
    renderWrong();
  } else if (d.pos !== undefined) {
    if (modal.open) modal.close();
    showQuestion(Number(d.pos));
  } else if (d.jump) {
    const q = byId.get(d.jump);
    start(q && isExcludedChapter(q.chapterId) ? { chapter: q.chapterId } : {}, d.jump);
  }
});

function openModal(title, body) {
  $('#modalTitle').textContent = title;
  $('#panel').innerHTML = body;
  modal.showModal();
  modal.scrollTop = 0;
}
$('#close').onclick = () => modal.close();

function search() {
  openModal('全局搜索', `<input type="search" placeholder="搜索知识点、专有名词、题干或解析" aria-label="搜索内容">
    <div id="results"></div>`);
  const rankMap = new Map(rankedPoints().map(item => [item.point.id, item]));
  const input = $('#panel input');
  input.focus();
  input.oninput = () => {
    const key = normalize(input.value);
    const hits = [];
    if (key) {
      const termHits = [];
      for (const p of points.values()) {
        const terms = p.glossary || [];
        const matches = value => normalize(value.replaceAll('\x60', '')).includes(key);
        let index = terms.findIndex(entry => matches(entry.term));
        if (index < 0) index = terms.findIndex(entry => matches(entry.explain));
        if (index >= 0) {
          termHits.push(`<button data-point="${p.id}" data-term="${index}">
            <small>专有名词 · ${escape(p.section)}　${rich(p.title)}</small>${rich(terms[index].term)}</button>`);
        } else if (matches([p.title, p.intuition, ...p.summary].join(' '))) {
          const info = rankMap.get(p.id);
          const tag = isExcludedChapter(p.chapterId) || !info
            ? '不考 · 0.0%'
            : `${priorityTier(info.rank).label} · 考频 ${pct(p.examWeight)}`;
          hits.push(`<button data-point="${p.id}"><small>知识点 · ${p.section} · ${tag}</small>${rich(p.title)}</button>`);
        }
      }
      hits.unshift(...termHits);
      for (const q of questions) {
        if (normalize(q.prompt + ' ' + q.explanation).includes(key)) {
          const off = isExcludedChapter(q.chapterId) ? ' · 不考章节' : '';
          hits.push(`<button data-jump="${q.id}"><small>${escape(q.sourceLabel)}${off}</small>${rich(q.prompt)}</button>`);
        }
      }
    }
    $('#results').innerHTML = hits.join('') || (key ? '<p>未找到相关内容</p>' : '');
  };
}

function replaceState(data) {
  state = data;
  chapter = 1;
  learnMode = 'chapter';
  wrongChapter = '';
  filter = {};
  buildDeck();
  view(state.lastView);
}

function settings() {
  openModal('备份与设置', `<p>本课程的学习进度仅保存在当前浏览器。换设备或清理浏览器前，请先导出 JSON 备份。</p>
    <div class="actions"><button class="primary" id="download">导出 JSON</button>
    <button id="upload">导入 JSON</button><input hidden type="file" accept=".json,application/json" id="file">
    <button id="clear" class="danger">清空进度</button></div><p role="alert" class="bad" id="error"></p>`);
  $('#download').onclick = () => {
    resetDay();
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type:'application/json' }));
    link.download = course.id + '-' + day() + '.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
  };
  $('#upload').onclick = () => $('#file').click();
  $('#file').onchange = async event => {
    const file = event.target.files[0];
    if (!file) return;
    event.target.value = '';
    try {
      const data = restore(JSON.parse(await file.text()));
      if (modal.open && confirm('用此备份覆盖本课程当前进度？')) replaceState(data);
    } catch {
      if ($('#error')) $('#error').textContent = '导入失败，请检查 JSON 格式和课程信息。原进度已保留。';
    }
  };
  $('#clear').onclick = () => {
    if (confirm('确定清空本课程的答题记录、错题和自查清单？此操作无法撤销。')) replaceState(initial());
  };
}

async function read(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(path + ' ' + response.status);
  return response.json();
}

async function init() {
  const [catalog, knowledge, bank] = await Promise.all([
    read('../../courses.json'), read('./data/knowledge.json'), read('./data/questions.json'),
  ]);
  course = catalog.courses.find(c => c.id === knowledge.courseId);
  ({ chapters, cheatsheet, roadmap } = knowledge);
  excludedChapters = new Set(chapters.filter(c => c.excludedFromExam).map(c => c.id));
  questions = bank.questions;
  byId = new Map(questions.map(q => [q.id, q]));
  points = new Map(chapters.flatMap(c => c.points.map(p => [p.id, { ...p, chapterId:c.id }])));
  document.title = course.title + ' · 期末复习';
  $('#course').textContent = course.shortTitle;
  $('#hero').hidden = false;
  $('#wave').innerHTML = Array.from({ length:19 }, (_, i) =>
    `<path d="M0 ${110+i*3} C145 ${110-i*9} 200 ${200-i*4} 440 ${5+i*6}"/>`).join('');
  $('#search').onclick = search;
  $('#settings').onclick = settings;
  let data = initial();
  try {
    const stored = localStorage.getItem(course.storageKey);
    if (stored) data = restore(JSON.parse(stored));
  } catch {
    $('#warning').textContent = '无法读取本地进度，请检查浏览器存储或导入有效备份。';
  }
  replaceState(data);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && state.date !== day()) save();
  });
  if ('serviceWorker' in navigator) {
    let reloading = false;
    const hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (hadController && !reloading) {
        reloading = true;
        location.reload();
      }
    });
    navigator.serviceWorker.register('./sw.js')
      .then(reg => reg.update().catch(() => {}))
      .catch(() => {
        $('#warning').textContent = '离线缓存未启用，联网时仍可正常练习。';
      });
  }
}

init().catch(error => {
  content.textContent = '题库加载失败，请检查网络后刷新。';
  console.error(error);
});
