import { mountVisual } from './visuals.js';
import {
  storageKey, correct, practiceIds, priority, makePaper, today, freshProgress, readProgress,
  matchesPractice, questionPreview, questionStatus,
} from './study.js';

const $ = (selector, root = document) => root.querySelector(selector);
const view = $('#view'), pager = $('#pager'), dialog = $('dialog'), hero = $('#progress');
const paths = {
  star: 'm12 2 3.1 6.4 7 1-5.1 5 1.2 7-6.2-3.3-6.2 3.3 1.2-7-5.1-5 7-1Z',
  back: 'M19 12H5m6-6-6 6 6 6', left: 'm15 6-6 6 6 6', right: 'm9 6 6 6-6 6',
  practice: 'm14 5 5 5M4 20l5-1L21 7l-5-5L4 14zM13 20h8',
  exam: 'M9 5H5v16h14V5h-4M9 3h6v4H9zM9 12h6m-6 4h4',
  book: 'M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15',
  wrong: 'M6 3h12a2 2 0 0 1 2 2v16H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2M4 19q0-2 2-2h14M10 8l4 4m0-4-4 4',
  quick: 'M14 2 4 14h7l-1 8 10-12h-7z',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6',
  settings: 'M10 2h4l.6 2.6 2 .9L19 4.3 21.7 8l-1.9 2v3.8l2 2-2.8 3.9-2.5-1.2-2 .9L14 22h-4l-.6-2.6-2-.9L5 19.7l-2.8-3.9 2-2V10L2.3 8 5 4.3l2.4 1.2 2-.9zM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0',
  check: 'm5 12 4 4L19 6', close: 'm6 6 12 12M6 18 18 6',
  grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  layers: 'm2 7 10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  shuffle: 'M3 6h3c6 0 6 12 12 12h3m-3-3 3 3-3 3M3 18h3q2 0 4-3m4-6q2-3 4-3h3m-3-3 3 3-3 3',
  eye: 'M2 12Q12-3 22 12 12 27 2 12M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  reset: 'M4 9a8 8 0 1 1 1 8M4 3v6h6',
  calendar: 'M4 5h16v16H4zM4 10h16M8 3v4m8-4v4M9 15l2 2 4-4',
};
function icon(name) {
  return `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
}
const esc = value => String(value ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;')
  .replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
// Keep newlines within TeX in one text node, so auto-render sees both delimiters.
const rich = value => esc(value).split(/(\$\$[\s\S]*?\$\$|\$[^$]*?\$)/)
  .map((part,i) => i%2 ? part : part.replaceAll('\n','<br>')).join('');
function renderMath(el) {
  window.renderMathInElement?.(el, {
    delimiters: [{ left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false }],
    throwOnError: false, strict: 'ignore', ignoredClasses: ['katex','katex-display','literal'],
  });
}
function fill(el, html) {
  el.innerHTML = html;
  renderMath(el);
}
const btn = (act,label,value='',cls='',attrs='') =>
  `<button type="button" data-act="${act}" data-value="${esc(value)}" class="${cls}" ${attrs}>${label}</button>`;
const tabs = { practice: '刷题', exam: '模考', book: '知识点', wrong: '错题本', quick: '速查' };
const shortTypes = { fill_blank:'填空', single_choice:'单选', multi_choice:'不定项', short_answer:'大题' };
const sources = {
  final_2025: '2025 期末原卷(X)', final_2024: '2024 期末原卷', final_2023: '2023 期末原卷',
  final_2022: '2022 期末原卷(X)', final_2013_2021: '2013–2021 历年期末真题',
  guanwei_express: '管炜速通与早年真题',
  final_extra: '期末分卷补充真题', midterm: '历年期中真题',
  week_14_16: '14–16 周习题课', lesson_1_6: '课 1–6 习题', topic_review: '专题讲义',
};
let course, questions, byId, points, pointById, types, sheet, progress = freshProgress();
let tab = 'practice', chapter = 1, ranked = false, wrongChapter = '', noticeTimer;
let exam = null, untimed = false;
const attempts = new Map();
const defaultFilters = { chapter:'', source:'', type:'', newOnly:false, hardOnly:false, shuffled:false, point:'', wrongOnly:false };
const filters = { ...defaultFilters };
let queue = [], index = 0;

function notify(message) {
  const node = $('#notice');
  node.textContent = message;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => node.textContent = '', 3200);
}

function save() {
  // portal.js uses the aliases, course backups keep the canonical fields.
  try {
    localStorage.setItem(storageKey, JSON.stringify({
      ...progress, masteredIds: progress.mastered, wrongMap: progress.wrong, totalQuestions: questions.length,
      activeExam: exam && !exam.result ? exam : null,
    }));
  } catch { notify('浏览器无法保存进度，请导出备份。'); }
}

function record(id, ok, count = true) {
  if (progress.daily.date !== today()) progress.daily = freshProgress().daily;
  if (count) progress.daily.count++;
  if (ok) {
    if (!progress.mastered.includes(id)) progress.mastered.push(id);
    delete progress.wrong[id];
  } else {
    progress.mastered = progress.mastered.filter(key => key !== id);
    progress.wrong[id] = (progress.wrong[id] || 0) + 1;
  }
}

// Orthographic wireframe torus, with the front strips covering the rear mesh.
function wireframe() {
  const strips = [];
  const project = (u,v) => {
    const r = 87+33*Math.cos(v), x = r*Math.cos(u), y = r*Math.sin(u), z = 33*Math.sin(v);
    const t = y*.52-z*.854;
    return [160+x*.93+t*.368,68+t*.93-x*.368,y*.854+z*.52];
  };
  for (let i=0; i<64; i++) {
    const ring = Array.from({ length: 25 }, (_,j) => project(i*Math.PI/32,j*Math.PI/12));
    const next = ring.map((_,j) => project((i+1)*Math.PI/32,j*Math.PI/12));
    for (let j=0; j<24; j++) {
      const quad = [ring[j],next[j],next[j+1],ring[j+1]];
      const [a,b,c] = quad;
      if ((b[0]-a[0])*(c[1]-a[1]) > (b[1]-a[1])*(c[0]-a[0])) continue;
      const depth = quad.reduce((sum,p) => sum+p[2],0)/4;
      strips.push([depth,`<path d="M${quad.map(p => p.slice(0,2).map(n => n.toFixed(1)).join(',')).join('L')}Z" stroke-opacity="${(.58+depth/290).toFixed(2)}"/>`]);
    }
  }
  return `<svg class="wireframe" viewBox="0 0 320 140" aria-hidden="true" fill="#1e4b8f" stroke="#cce9ff" stroke-width=".75">
    ${strips.sort((a,b) => a[0]-b[0]).map(s => s[1]).join('')}</svg>`;
}

function updateProgress() {
  if (!hero.children.length) hero.innerHTML = `${wireframe()}<div class="mastery"></div>
    <div class="today"></div>${btn('tab',icon('wrong')+'<span></span>'+icon('right'),'wrong','wrong-link')}`;
  const count = progress.mastered.length;
  $('.mastery').innerHTML = `<div><span class="mastery-label">掌握<span>进度</span></span> <b>${+(count*100/questions.length).toFixed(1)}%</b>
    <span class="mastery-count">${count} / ${questions.length} 题</span></div>
    <progress max="${questions.length}" value="${count}" aria-label="掌握进度"></progress>`;
  $('.today').innerHTML = `${icon('calendar')}<span>今日<span>刷题</span></span> <b>${progress.daily.date === today() ? progress.daily.count : 0}</b> 题`;
  $('.wrong-link span').textContent = `错题本 ${Object.keys(progress.wrong).length}`;
}

function go(next) {
  tab = next;
  hero.hidden = tab === 'exam' && !!exam;
  pager.hidden = true;
  document.body.classList.toggle('paging', tab === 'practice');
  document.querySelectorAll('nav button').forEach(b => b.setAttribute('aria-current', b.dataset.value === tab ? 'page' : 'false'));
  ({practice: practicePage, exam: examPage, book: bookPage, wrong: wrongPage, quick: quickPage})[tab]();
  window.scrollTo(0,0);
}

function locate(el) {
  el.scrollIntoView({ block:'start' });
  el.classList.remove('located');
  requestAnimationFrame(() => el.classList.add('located'));
}

function pop(title,body) {
  fill(dialog,`<div class="heading"><h2 id="dialog-title">${title}</h2>
    ${btn('close',icon('close'),'','plain','aria-label="关闭"')}</div>${body}`);
  dialog.showModal();
}

function select(key,label,entries,selected) {
  return `<select aria-label="${label}" data-filter="${key}"><option value="">${label}</option>
    ${Object.entries(entries).map(([id,text]) => `<option value="${id}" ${String(selected) === id ? 'selected' : ''}>${esc(text)}</option>`).join('')}</select>`;
}
const chapters = () => Object.fromEntries(course.chapters.map(c => [c.id,`第 ${c.id} 章　${c.shortTitle}`]));
const chapterName = q => course.chapters.find(c => c.id === q.chapterId).shortTitle;
const isBig = q => q.type === 'short_answer';
const isMulti = q => q.type === 'multi_choice';
const hasAnswer = response => Array.isArray(response) ? !!response.length : !!response?.trim();
const solution = q => `<section class="solution">
  <div class="answer">参考答案　<strong>${rich(Array.isArray(q.answer) ? q.answer.join('、') : q.answer)}</strong></div>
  <h4>分步解析</h4><div>${rich(q.explanation)}</div>
  ${q.pitfall ? `<p class="caution"><strong>易错提醒</strong>　${rich(q.pitfall)}</p>` : ''}
  ${btn('point',icon('book')+'查看对应知识点',q.knowledgePointId,'link')}</section>`;

function responseField(q, response, reveal, testing) {
  if (q.options) {
    const selected = [].concat(response || []), keys = [].concat(q.answer);
    return `<div class="options">${q.options.map(({key,text}) => {
      const on = selected.includes(key), right = keys.includes(key);
      const state = reveal ? (right ? 'right' : on ? 'incorrect' : '') : on ? 'selected' : '';
      const note = reveal && right && !on && selected.length && isMulti(q) ? '漏选' :
        reveal && right ? '正确' : reveal && on ? '误选' : '';
      return btn('choose', `<b>${key}</b><span>${rich(text)}</span>${note ? `<small>${note}</small>` : on ? icon('check') : ''}`,
        key, `option ${state}`, `aria-pressed="${on}" ${reveal ? 'disabled' : ''}`);
    }).join('')}</div>`;
  }
  if (isBig(q)) {
    const field = `<textarea data-answer rows="5" placeholder="在这里记录解题步骤…" aria-label="解题过程">${esc(response)}</textarea>`;
    return testing ? field : `<details ${response ? 'open' : ''}><summary>手算草稿</summary>${field}</details>`;
  }
  return `<input type="text" data-answer placeholder="请输入答案" aria-label="填空答案" autocomplete="off"
    value="${esc(response)}" ${reveal ? 'readonly' : ''}>`;
}

function difficulty(q) {
  const label = `难度 ${q.difficulty} 星 · ${['基础','进阶','难题'][q.difficulty-1]}`;
  return `<span class="difficulty level-${q.difficulty}" role="img" aria-label="${label}" title="${label}">${icon('star').repeat(3)}</span>`;
}

function exercise(q, a = {}, testing = false) {
  const { response, revealed, ok } = a;
  const graded = ok !== undefined;
  const feedback = graded ? `<strong class="${ok ? 'ok' : 'bad'}" role="status">${icon(ok?'check':'close')}${ok ? '已掌握' : '已记入错题本'}</strong>` : '';
  const evaluate = isBig(q) || q.type === 'fill_blank';
  return `<div class="exercise" data-id="${q.id}">
    <div class="meta"><span class="badge">${types[q.type]}</span>${difficulty(q)}<span class="source">${esc(q.sourceLabel)}</span>
    ${testing ? '' : btn('point',icon('book')+esc(chapterName(q)),q.knowledgePointId,'link')}</div>
    <div class="prompt">${rich(q.prompt)}</div>
    ${isMulti(q) ? '<p class="hint">可选一项或多项，全部选对才得分。</p>' : ''}
    ${responseField(q,response,revealed,testing)}
    ${testing ? '' : revealed ? `<div class="actions">${feedback}${btn('retry',icon('reset')+'再练一次')}</div>
      ${solution(q)}${evaluate ? `<div class="actions">
        ${btn('rate',icon('check')+(isBig(q)?'我会了（标为掌握）':'我算对了（标记掌握）'),'yes','positive',ok === true?'disabled':'')}
        ${btn('rate',icon('close')+(isBig(q)?'不会 / 算错了（记入错题）':'算错了（记入错题）'),'no','negative',ok === false?'disabled':'')}</div>` : ''}` :
      `<div class="actions">
        ${q.type === 'fill_blank' || isMulti(q) ? btn('grade',icon('check')+(isMulti(q)?'提交答案':'检查答案'),'','primary') : ''}
        ${btn('reveal',icon('eye')+(isBig(q)?'显示答案与分步解析':'直接看答案'),'',isBig(q)?'primary':'plain')}</div>`}
  </div>`;
}

function choose(q, response, key) {
  if (!isMulti(q)) return key;
  const set = new Set(response);
  if (set.has(key)) set.delete(key);
  else set.add(key);
  return [...set];
}

function actOnExercise(el, action, value) {
  const q = byId.get(el.dataset.id);
  const hadFocus = el.contains(document.activeElement);
  const a = attempts.get(q.id) || {};
  if (action === 'retry') attempts.delete(q.id);
  else {
    if (action === 'choose') {
      a.response = choose(q,a.response,value);
      if (!isMulti(q)) action = 'grade';
    }
    if (action === 'grade' || action === 'rate') {
      if (action === 'grade' && !hasAnswer(a.response)) return notify('请先作答');
      const ok = action === 'rate' ? value === 'yes' : correct(q,a.response);
      if (a.ok !== ok) record(q.id,ok,a.ok === undefined);
      a.ok = ok;
      a.revealed = true;
      save();
      updateProgress();
      if (tab === 'book') {
        for (const status of view.querySelectorAll(`[data-question="${q.id}"] .question-state`)) {
          status.outerHTML = statusLabel(q);
        }
        refreshPriorities();
      }
    }
    if (action === 'reveal') a.revealed = true;
    attempts.set(q.id,a);
  }
  const parent = el.parentElement;
  fill(parent,exercise(q,attempts.get(q.id)));
  if (action === 'choose' && hadFocus) $(`[data-value="${value}"].option`,parent)?.focus({preventScroll:true});
  if (action === 'retry' && parent.getBoundingClientRect().top < 0) locate(parent);
  if (action !== 'retry' && a.revealed) {
    const feedback = $('.actions',parent);
    if (feedback.getBoundingClientRect().bottom > innerHeight-90) feedback.scrollIntoView({block:'center'});
  }
}

function rebuild(reset = false, overrides = {}) {
  if (reset) Object.assign(filters,defaultFilters,overrides);
  const ids = filters.point && new Set(practiceIds(pointById.get(filters.point)));
  queue = questions.filter(q => matchesPractice(q,filters,progress,ids));
  if (filters.shuffled) {
    for (let i=queue.length-1; i>0; i--) {
      const j = Math.floor(Math.random()*(i+1));
      [queue[i],queue[j]] = [queue[j],queue[i]];
    }
  }
  index = 0;
}

function practicePage() {
  const chapterButton = (value,title,count) => btn('chapter',`${title}<small>${count}</small>`,value,'chapter',
    `aria-pressed="${filters.chapter === String(value)}"`);
  const sourceLabels = Object.fromEntries(Object.entries(sources).map(([id,s]) =>
    [id,`${s} · ${questions.filter(q => q.source === id).length} 题`]));
  view.innerHTML = `<div class="workspace">
    <aside class="panel"><h3>${icon('layers')}章节目录</h3>
      ${chapterButton('','全部章节',questions.length)}
      ${course.chapters.map(c => chapterButton(c.id,`<span>${c.id}</span>${esc(c.shortTitle)}`,
        questions.filter(q => q.chapterId === c.id).length)).join('')}
    </aside>
    <section>
      <div class="filters">
        ${select('chapter','全部章节',chapters(),filters.chapter)}
        ${select('source','全部来源',sourceLabels,filters.source)}
        ${select('type','全部题型',types,filters.type)}
        <label><input type="checkbox" data-filter="newOnly" ${filters.newOnly?'checked':''}>仅未掌握</label>
        <label title="仅显示难度为三星的题目"><input type="checkbox" data-filter="hardOnly" ${filters.hardOnly?'checked':''}>只刷难题</label>
        ${btn('shuffle',icon('shuffle')+'乱序','','plain',`aria-pressed="${filters.shuffled}"`)}
      </div>
      ${filters.point || filters.wrongOnly ? btn('unlock',
        (filters.point ? '专刷 · '+rich(pointById.get(filters.point).title) : '重刷错题')+icon('close'),'','lock') : ''}
      <article id="paper" class="panel"></article>
      <div class="keys"><kbd>←</kbd> <kbd>→</kbd> 切题　 <kbd>1–6</kbd> 选择　 <kbd>Enter</kbd> 提交　 <kbd>空格</kbd> 看答案</div>
    </section>
  </div>`;
  renderMath($('.lock') || $('.filters'));
  showQuestion();
}

function showQuestion() {
  const q = queue[index];
  pager.hidden = !q;
  if (!q) {
    $('#paper').innerHTML = `<div class="empty">没有符合条件的题目${btn('reset-filters','重置筛选')}</div>`;
    return;
  }
  fill($('#paper'),exercise(q,attempts.get(q.id)));
  pager.innerHTML = `<div class="wrap">
    ${btn('move',icon('left')+'上一题',-1,'',index ? '' : 'disabled')}
    ${btn('sheet',icon('grid')+`<b>${index+1}</b> / ${queue.length}`,'','plain','title="答题卡" aria-label="打开答题卡"')}
    ${btn('move','下一题'+icon('right'),1,'primary',index === queue.length-1?'disabled':'')}</div>`;
}

function move(i) {
  if (!queue[i]) return;
  index = i;
  showQuestion();
  if ($('#paper').getBoundingClientRect().top < 80) $('#paper').scrollIntoView();
}

function answerSheet() {
  pop('答题卡', `<p class="hint">${queue.length} 题　绿色为已掌握，红色为错题</p><div class="numbers">
    ${queue.map((q,i) => {
      const status = progress.mastered.includes(q.id) ? 'ok' : progress.wrong[q.id] ? 'bad' : '';
      return btn('jump',`${i+1}${status ? icon(status === 'ok'?'check':'close'):''}`,i,status,i === index?'aria-current="step"':'');
    }).join('')}</div>`);
  $('[aria-current]',dialog)?.scrollIntoView({block:'center'});
}

function drill(point = '', wrongOnly = false) {
  rebuild(true,{point,wrongOnly});
  queue.forEach(q => attempts.delete(q.id));
  go('practice');
}

function statusLabel(q) {
  const state = questionStatus(q.id,progress);
  const label = { new:'未做', mastered:'已掌握', wrong:'错题' }[state];
  return `<span class="question-state" data-state="${state}">${label}</span>`;
}

function related(q, wrong = false) {
  return `<details class="related" data-question="${q.id}" name="exercise-${q.id}">
    <summary>
      <span class="related-meta">${statusLabel(q)}<span class="source">${esc(q.sourceLabel)}</span>
        ${wrong ? `<span>错 ${progress.wrong[q.id]} 次</span>` : ''}
        <span class="kind">${shortTypes[q.type]}</span>${difficulty(q)}<span class="topic-tag">${esc(q.tags.at(-1))}</span>
      </span>
      <span class="excerpt">${esc(questionPreview(q))}</span>${icon('right')}
    </summary>
    <div class="inline"></div></details>`;
}

function list(items,tag='ul') {
  return `<${tag}>${items.map(s => `<li>${rich(s)}</li>`).join('')}</${tag}>`;
}

function pointCard(p) {
  const ids = practiceIds(p);
  const order = ['final_2023','final_2024','week_14_16','final_2025','final_2022','final_extra','final_2013_2021','guanwei_express'];
  const rank = q => order.includes(q.source) ? order.indexOf(q.source) : order.length;
  const qs = ids.map(id => byId.get(id)).sort((a,b) => rank(a)-rank(b));
  return `<article class="panel point" id="${p.id}">
    <div class="heading"><h3><span>${p.section}</span> ${rich(p.title)}</h3>
      <span class="badge" title="${esc(p.weightReason)}">考频权重 ${p.examWeight.toFixed(1)}%</span></div>
    <p class="hint">${rich(p.weightReason)}　<b data-count="${p.id}"></b></p>
    <div class="heading"><h4>关联练习题</h4>${btn('drill',`专刷本考点全部 ${ids.length} 题`,p.id,'link')}</div>
    ${qs.slice(0,6).map(q => related(q)).join('')}
    ${qs.length > 6 ? `<details class="more"><summary>展开全部 ${ids.length} 题</summary>
       <div data-extra="${qs.slice(6).map(q => q.id).join(',')}"></div></details>` : ''}
    <p class="intuition"><strong>直观理解</strong>　${rich(p.intuition)}</p>
    ${p.visualId ? `<section class="visual" data-visual="${p.visualId}"></section>` : ''}
    <details class="lesson" data-point="${p.id}">
      <summary>${icon('book')}<strong>知识详讲</strong><span>要点、名词、公式与例题</span>${icon('right')}</summary>
      <div class="notes"></div>
    </details>
  </article>`;
}

function pointNotes(p) {
  const { example, table } = p;
  return `<h4>核心要点</h4>${list(p.summary)}
    <h4>专有名词解释</h4><dl>${p.glossary.map(g => `<dt>${rich(g.term)}</dt><dd>${rich(g.explain)}</dd>`).join('')}</dl>
    <h4>高频公式</h4><div class="rules">${p.formulas.map(f => `<div>${rich(f)}</div>`).join('')}</div>
    ${table ? `<div class="scroll"><table><thead><tr>${table.headers.map(h => `<th>${rich(h)}</th>`).join('')}</tr></thead>
      <tbody>${table.rows.map(row => `<tr>${row.map(s => `<td>${rich(s)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : ''}
    <h4>手算示范</h4><strong>${rich(example.title)}</strong>${list(example.steps,'ol')}<p>${rich(example.result)}</p>
    <div class="caution"><strong>避坑提示</strong>${list(p.pitfalls)}</div>`;
}

function refreshPriorities() {
  const ranking = priority(points,progress);
  fill($('#top'),ranking.slice(0,5).map((p,i) => `<div class="priority">
    ${btn('point',`<b>${i+1}</b><span>${rich(p.title)}</span>`,p.id,'plain')}
    <small>考频 ${p.examWeight.toFixed(1)}%　优先占比 ${p.share}%</small>${btn('drill','专刷',p.id,'link')}</div>`).join(''));
  for (const p of ranking) {
    const count = $(`[data-count="${p.id}"]`);
    if (count) count.textContent = `已掌握 ${p.mastered}/${practiceIds(p).length} 题${ranked ? '　优先占比 '+p.share+'%' : ''}`;
  }
  if (ranked) {
    const host = $('#chapters');
    const open = $('.related[open]',host);
    const before = open?.getBoundingClientRect().top;
    ranking.forEach(p => host.append($('#'+p.id)));
    if (open) window.scrollBy(0,open.getBoundingClientRect().top-before);
  }
}

function updateChapterSection() {
  const current = course.chapters.find(c => c.id === chapter);
  const host = $('#chapters');
  document.querySelectorAll('[data-act="section"]').forEach(b => b.setAttribute('aria-pressed',String(+b.dataset.value === chapter)));
  fill(host, (ranked ? '' : `<h2>${rich(current.title)}</h2><p class="hint">${rich(current.goal)}</p>`) +
    (ranked ? priority(points,progress) : current.points).map(pointCard).join(''));
  host.querySelectorAll('[data-visual]').forEach(el => mountVisual(el,el.dataset.visual));
  refreshPriorities();
}

function bookPage() {
  view.innerHTML = `<section class="panel"><h2>优先复习推荐</h2><div id="top"></div></section>
    <div class="actions mode">${btn('mode','按章节查看','chapters','',`aria-pressed="${!ranked}"`)}
    ${btn('mode','按全课优先度排行','ranked','',`aria-pressed="${ranked}"`)}</div>
    ${ranked ? '' : `<div class="section-nav">${course.chapters.map(c =>
      btn('section',`${c.id} ${esc(c.shortTitle)}`,c.id)).join('')}</div>`}
    <div id="chapters"></div>`;
  updateChapterSection();
}

function openPoint(id) {
  if (tab === 'book' && $('#'+id)) return locate($('#'+id));
  chapter = pointById.get(id).chapterId;
  ranked = false;
  go('book');
  locate($('#'+id));
}

function wrongPage() {
  const all = Object.keys(progress.wrong).map(id => byId.get(id)).reverse();
  const visible = all.filter(q => !wrongChapter || q.chapterId === +wrongChapter);
  fill(view,`<article class="panel">
    <div class="heading"><h2>错题本 · ${all.length} 题</h2>${btn('redo','重刷全部错题','','primary',all.length?'':'disabled')}</div>
    <div class="actions">${select('wrong','全部章节',chapters(),wrongChapter)}</div>
    ${visible.map(q => related(q,true)).join('') || `<div class="empty">${all.length ? '本章暂无错题' : '暂无错题，答错的练习会自动收录在这里。'}${btn('tab','去刷题','practice')}</div>`}
    </article>`);
}

view.addEventListener('toggle', event => {
  const el = event.target;
  if (!el.open) return;
  if (el.matches('.lesson')) {
    const notes = $('.notes',el);
    if (!notes.children.length) fill(notes,pointNotes(pointById.get(el.dataset.point)));
  }
  if (el.matches('.related')) {
    const q = byId.get(el.dataset.question);
    const body = $('.inline',el);
    if (tab === 'wrong') {
      fill(body,`<div class="prompt">${rich(q.prompt)}</div>${q.options ? responseField(q,null,true,false) : ''}${solution(q)}
        ${btn('remove','已掌握，移出错题本',q.id,'positive')}`);
    } else fill(body,exercise(q,attempts.get(q.id)));
  }
  if (el.matches('.more')) {
    const extra = $('[data-extra]',el);
    if (!extra.children.length) fill(extra,extra.dataset.extra.split(',').map(id => related(byId.get(id))).join(''));
  }
},true);

const blueprint = id => sheet.examBlueprints.find(b => b.id === id);
const duration = () => course.examFormat.durationMinutes * 60;
function clock(seconds) {
  return [Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60]
    .map(n => String(n).padStart(2,'0')).join(':');
}
function elapsed() {
  return Math.floor((exam.spent + (exam.start === null ? 0 : Math.max(0, Date.now()-exam.start)))/1000);
}
function examCards() {
  return `<div class="papers">${sheet.examBlueprints.map(b => btn('start',
    `${icon(b.source === 'random_17' ? 'shuffle' : 'exam')}<strong>${esc(b.title)}</strong>
      <small>${esc(b.desc)}</small><span>开始模考 ${icon('right')}</span>`,b.id)).join('')}</div>`;
}

function startExam(id) {
  if (exam && !exam.result && !confirm('开始新试卷会替换当前未交卷的作答，确定继续吗？')) return;
  const ids = makePaper(blueprint(id),questions,points,course.examFormat.breakdown).map(q => q.id);
  exam = { id, ids, at:0, answers:{}, start:Date.now(), spent:0, untimed };
  save();
  go('exam');
}

function restoreExam(data) {
  const bp = data && blueprint(data.id);
  if (!bp || !Array.isArray(data.ids) || data.ids.length !== 17 ||
      new Set(data.ids).size !== 17 || !Number.isInteger(data.at) || !data.ids[data.at] ||
      !Number.isFinite(data.spent) || data.spent < 0 || !(data.start === null || Number.isFinite(data.start)) ||
      !data.answers || typeof data.answers !== 'object') return;
  const types = course.examFormat.breakdown.flatMap(b => Array(b.count).fill(b.type));
  const { source, questionIds } = bp;
  if (!data.ids.every((id,i) => {
    const q = byId.get(id), response = data.answers[id];
    const validSource = Array.isArray(questionIds) ? id === questionIds[i] :
      (source === 'random_17' || q?.source === source);
    return q?.type === types[i] && validSource &&
      (response === undefined || (isMulti(q) ?
      Array.isArray(response) && response.every(key => q.options.some(o => o.key === key)) : typeof response === 'string'));
  })) return;
  exam = { ...data, result:null };
  untimed = !!data.untimed;
}

function examPage() {
  if (exam?.result) return resultsPage();
  if (!exam) {
    view.innerHTML = `<div class="heading"><h2>全真模考</h2>
      <label><input type="checkbox" id="untimed" ${untimed?'checked':''}>不限时</label></div>
      <p class="hint">共 17 题，默认 120 分钟。交卷后自动批改客观题，大题对照解析自评。</p>
      ${examCards()}<section class="panel"><h3>最近模考</h3>
      ${progress.mockHistory.map(h => `<div class="history">
        <strong>${esc(blueprint(h.id).title)}</strong><small>${esc(h.date)}　${clock(h.time)}</small>
        <span>客观题 ${h.score}/12　大题做对 ${h.ratings.filter(n => n === 2).length}/5</span></div>`).join('') ||
        '<p class="hint">交卷后，这里会保留最近 10 次模考记录。</p>'}</section>`;
    return;
  }
  const paused = exam.start === null;
  const id = exam.ids[exam.at];
  fill(view, `<article class="panel examination">
    <div class="heading"><h2>${esc(blueprint(exam.id).title)}</h2>
      <div class="actions"><strong id="timer"></strong>${btn('pause',paused?'继续':'暂停')}
      <label><input type="checkbox" id="untimed" ${exam.untimed?'checked':''}>不限时</label></div></div>
    <div class="numbers">${exam.ids.map((id,i) => btn('exam-jump',i+1,i,'',i === exam.at?'aria-current="step"':'')).join('')}</div>
    <div id="answered" class="hint"></div>
    ${paused ? '<p class="empty">模考已暂停，点击「继续」恢复答题。</p>' :
      exercise(byId.get(id),{response:exam.answers[id]},true)}
    <div class="actions">
      ${btn('exam-jump','上一题',exam.at-1,'',!exam.at || paused?'disabled':'')}
      ${btn('exam-jump','下一题',exam.at+1,'',exam.at === 16 || paused?'disabled':'')}
      ${btn('submit','交卷并批改','','primary')}
      ${exam.id === 'random_mock' ? btn('start','重新抽卷',exam.id,'plain') : ''}
      ${btn('exit','退出模考','','plain')}
    </div></article>`);
  syncExamNav();
  tick();
}

function syncExamNav() {
  let count = 0;
  view.querySelectorAll('.numbers button').forEach((b,i) => {
    const done = hasAnswer(exam.answers[exam.ids[i]]);
    count += +done;
    b.classList.toggle('done',done);
    b.setAttribute('aria-label',`第 ${i+1} 题，${done?'已答':'未答'}`);
    b.disabled = exam.start === null;
  });
  $('#answered').textContent = `已答 ${count} / 17　·　当前第 ${exam.at+1} 题`;
}

function tick() {
  if (!exam || exam.result) return;
  const seconds = elapsed();
  if (!exam.untimed && seconds >= duration()) {
    finish(true);
    return;
  }
  const node = $('#timer');
  if (node) node.textContent = (exam.untimed ? '已用 ' : '剩余 ') + clock(exam.untimed ? seconds : duration()-seconds);
}

function finish(expired = false) {
  const left = exam.ids.filter(id => !hasAnswer(exam.answers[id])).length;
  if (!expired && !confirm(`${left ? '还有 '+left+' 题未作答。' : ''}确定交卷并批改吗？`)) return;
  const time = expired ? duration() : elapsed();
  exam.start = null;
  const score = exam.ids.filter(id => correct(byId.get(id),exam.answers[id])).length;
  exam.result = { id:exam.id, time, date:today(), score, ratings:Array(5).fill(null) };
  exam.imported = [];
  progress.mockHistory = [exam.result,...progress.mockHistory].slice(0,10);
  if (progress.daily.date !== today()) progress.daily = freshProgress().daily;
  progress.daily.count += exam.ids.filter(id => hasAnswer(exam.answers[id])).length;
  save();
  updateProgress();
  go('exam');
  if (expired) notify('时间到，试卷已自动提交');
}

function misses() {
  return exam.ids.filter((id,i) => i < 12 ? !correct(byId.get(id),exam.answers[id]) :
    [0,1].includes(exam.result.ratings[i-12]));
}

const ratings = ['不会','部分会','做对'];
function summary() {
  const r = exam.result, wrong = misses(), counts = new Map();
  for (const id of wrong) {
    const name = chapterName(byId.get(id));
    counts.set(name,(counts.get(name)||0)+1);
  }
  const pending = r.ratings.filter(n => n === null).length;
  const fresh = wrong.filter(id => !exam.imported.includes(id));
  $('#summary').innerHTML = `<h2>${esc(blueprint(r.id).title)} · 成绩</h2>
    <p>客观题答对 <strong>${r.score} / 12（${+(r.score/12*100).toFixed(1)}%）</strong>　用时 ${clock(r.time)}</p>
    <p>大题自评　${ratings.map((name,n) => name+' '+r.ratings.filter(x => x === n).length).reverse().join('　')}　待评 ${pending}</p>
    <p class="hint">薄弱章节　${[...counts].sort((a,b) => b[1]-a[1]).map(([name,n]) => esc(name)+' '+n+' 题').join('，') || '暂无'}。部分会计入错题，未自评的大题暂不计入。</p>
    <div class="actions">${btn('import-wrong',`将全部错题加入错题本（${fresh.length}）`,'','primary',fresh.length?'':'disabled')}
      ${btn('review','查看逐题解析')}${btn('exit','返回模考')}
      ${exam.id === 'random_mock' ? btn('start','重新抽卷',exam.id) : ''}</div>`;
}
function resultsPage() {
  view.innerHTML = `<section class="panel" id="summary"></section>
    <h2>大题自评</h2><div id="big"></div><h2 id="review">客观题解析</h2><div id="objective"></div>`;
  summary();
  exam.ids.forEach((id,i) => {
    const q = byId.get(id), response = exam.answers[id];
    const article = document.createElement('article');
    article.className = 'panel review';
    const mark = correct(q,response) ? '<span class="ok">答对</span>' : '<span class="bad">答错或未答</span>';
    fill(article,`<div class="heading"><h3>第 ${i+1} 题 · ${types[q.type]}</h3>${isBig(q)?'':mark}</div>
      <div class="prompt">${rich(q.prompt)}</div>
      <div class="literal">我的作答　${esc(hasAnswer(response) ? response : '未作答')}</div>
      ${q.options ? responseField(q,response,true,true) : ''}${solution(q)}
      ${isBig(q) ? `<div class="actions">自评 ${ratings.map((name,n) => btn('self',name,n,'',
        `data-index="${i-12}" aria-pressed="${exam.result.ratings[i-12] === n}"`)).reverse().join('')}</div>` : ''}`);
    $(isBig(q) ? '#big' : '#objective').append(article);
  });
}

function formulas(query='') {
  const results = sheet.formulas.filter(f => matches([f.topic,f.rule,chapterName(f)],query));
  fill($('#rules'),results.map(f => `<div class="formula">
    ${btn('formula',esc(f.topic)+icon('right'),f.chapterId,'link')}<div>${rich(f.rule)}</div></div>`).join('') ||
    '<p class="hint">未找到公式，请换个关键词。</p>');
}
function quickPage() {
  fill(view,`<h2>考前速查</h2>${examCards()}
    <article class="panel"><h3>速通题型套路与考频取舍</h3>
      ${sheet.expressPlaybook.map(({title,priority,moves,tip,pointId}) => `
        <details class="playbook">
          <summary><strong>${rich(title)}</strong>
            <span class="badge" data-priority="${esc(priority)}">${esc(priority)}</span>${icon('right')}</summary>
          ${list(moves,'ol')}
          <p class="caution">${rich(tip)}</p>
          <div class="actions">${btn('point','查看考点',pointId)}${btn('drill','专刷本考点',pointId,'primary')}</div>
        </details>`).join('')}</article>
    <article class="panel"><div class="heading"><h3>核心公式</h3>
      <input type="search" id="formula-search" placeholder="搜索公式或章节" aria-label="搜索公式"></div><div id="rules"></div></article>
    <article class="panel"><h3>考前避坑自查</h3>${sheet.pitfalls.map(p =>
      `<label class="pit"><input type="checkbox" data-pit="${p.id}" ${progress.pitfallsChecked.includes(p.id)?'checked':''}>
        <span><strong>${rich(p.title)}</strong><br>${rich(p.detail)}</span></label>`).join('')}</article>
    <article class="panel"><h3>冲刺复习路线</h3>${course.roadmap.map(step =>
      `<h4>${step.step}. ${rich(step.title)}</h4><p>${rich(step.tip)}</p>`).join('')}</article>`);
  formulas();
}

function matches(fields, query) {
  const key = query.trim().toLowerCase();
  return fields.some(text => text?.toLowerCase().includes(key));
}

function search(query, limit = 20) {
  const results = $('#results');
  if (!query.trim()) {
    results.textContent = '输入关键词查找考点、专有名词、速通套路、题目或解析。';
    return;
  }
  const hits = points.filter(p => matches([p.title,p.intuition,...p.summary,...p.glossary.flatMap(g => [g.term,g.explain])],query));
  const plays = sheet.expressPlaybook.filter(p => matches([p.title,p.priority,...p.moves,p.tip],query));
  const qs = questions.filter(q => matches([q.prompt,q.sourceLabel,q.explanation,q.sourceFile,...q.tags],query));
  fill(results,`<p class="hint">${hits.length} 个考点，${plays.length} 条速通套路，${qs.length} 道题</p>` +
    hits.map(p => btn('point',rich(p.section+' '+p.title),p.id,'result')).join('') +
    plays.map(p => btn('point',`<small>速通 · ${esc(p.priority)}</small>${rich(p.title)}`,p.pointId,'result')).join('') +
    qs.slice(0,limit).map(q => btn('find',`<small>${esc(q.sourceLabel)}</small>${rich(q.prompt)}`,q.id,'result')).join('') +
    (qs.length > limit ? btn('more-results','显示更多结果',limit+20,'link') : ''));
}

function settings() {
  pop('备份与设置',`<p class="hint">学习进度保存在当前浏览器。导入会覆盖本课程的进度，备份不含未交卷的作答。</p>
    <div class="actions">${btn('export','导出进度','','primary')}${btn('import','导入进度')}
      <input type="file" id="backup" accept="application/json,.json" hidden></div>
    <div class="actions">${btn('clear','清空错题本','','negative')}${btn('reset','重置全部进度','','negative')}</div>
    <p id="backup-error" class="bad" role="alert"></p>`);
}
function replaceProgress(next) {
  progress = next;
  attempts.clear();
  exam = null;
  wrongChapter = '';
  save();
  dialog.close();
  updateProgress();
  rebuild(true);
  go('practice');
}
async function importFile(file) {
  if (!file) return;
  try {
    const data = readProgress(JSON.parse(await file.text()),byId,sheet);
    if (confirm('导入备份会覆盖当前进度并结束本次模考，确定继续吗？')) replaceProgress(data);
  } catch {
    $('#backup-error').textContent = '导入失败，请选择本课程导出的有效 JSON 备份。';
  }
}

document.addEventListener('click',event => {
  const b = event.target.closest('button[data-act]');
  if (!b) return;
  const {act,value} = b.dataset;
  const el = b.closest('.exercise');
  if (dialog.open && ['point','jump','find','close'].includes(act)) dialog.close();
  switch (act) {
    case 'tab':
      if (value === 'practice' && tab !== 'practice' && (filters.newOnly || filters.wrongOnly)) rebuild();
      return go(value);
    case 'search':
      pop('搜索课程','<input type="search" id="query" placeholder="搜索考点、速通套路、题目或解析" aria-label="搜索课程"><div id="results"></div>');
      $('#query').focus();
      return search('');
    case 'more-results': return search($('#query').value,+value);
    case 'find':
      rebuild(true);
      index = queue.findIndex(q => q.id === value);
      go('practice');
      return locate($('#paper'));
    case 'settings': return settings();
    case 'export': {
      const link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob([JSON.stringify(progress,null,2)],{type:'application/json'}));
      link.download = `linear-algebra-${today()}.json`;
      link.click();
      return setTimeout(() => URL.revokeObjectURL(link.href),1000);
    }
    case 'import': return $('#backup').click();
    case 'reset':
      if (confirm('将永久清除本课程全部进度和模考记录，确定重置吗？')) replaceProgress(freshProgress());
      return;
    case 'clear':
      if (confirm('确定清空本课程错题本吗？')) {
        progress.wrong = {};
        attempts.clear();
        save();
        dialog.close();
        updateProgress();
        rebuild();
        go(tab);
      }
      return;
    case 'chapter':
      filters.chapter = value;
      filters.point = '';
      rebuild();
      return practicePage();
    case 'shuffle':
      filters.shuffled = !filters.shuffled;
      rebuild();
      return practicePage();
    case 'reset-filters':
    case 'unlock':
      rebuild(true);
      return practicePage();
    case 'move': return move(index+Number(value));
    case 'sheet': return answerSheet();
    case 'jump': return move(+value);
    case 'point': return openPoint(value);
    case 'formula': return openPoint(course.chapters.find(c => c.id === +value).points[0].id);
    case 'section':
      chapter = +value;
      return updateChapterSection();
    case 'mode':
      ranked = value === 'ranked';
      return bookPage();
    case 'drill': return drill(value);
    case 'redo': return drill('',true);
    case 'remove':
      record(value,true,false);
      attempts.delete(value);
      save();
      updateProgress();
      return wrongPage();
    case 'start': return startExam(value);
    case 'pause':
      if (exam.start === null) exam.start = Date.now();
      else {
        exam.spent += Date.now()-exam.start;
        exam.start = null;
      }
      save();
      return examPage();
    case 'exam-jump':
      exam.at = +value;
      save();
      examPage();
      return window.scrollTo(0,0);
    case 'submit': return finish();
    case 'exit':
      if (!exam.result && !confirm('退出将丢弃本次未提交的作答，确定退出吗？')) return;
      exam = null;
      save();
      return go('exam');
    case 'review': return locate($('#review'));
    case 'self':
      exam.result.ratings[+b.dataset.index] = +value;
      b.parentElement.querySelectorAll('button').forEach(other => other.setAttribute('aria-pressed',String(b === other)));
      save();
      return summary();
    case 'import-wrong': {
      const fresh = misses().filter(id => !exam.imported.includes(id));
      fresh.forEach(id => record(id,false,false));
      exam.imported.push(...fresh);
      updateProgress();
      save();
      summary();
      return notify(`已加入 ${fresh.length} 道错题`);
    }
    case 'choose':
      if (tab === 'exam') {
        const id = exam.ids[exam.at];
        exam.answers[id] = choose(byId.get(id),exam.answers[id],value);
        save();
        examPage();
        $(`.option[data-value="${value}"]`)?.focus({preventScroll:true});
        return;
      }
      return actOnExercise(el,act,value);
    case 'retry':
    case 'grade':
    case 'rate':
    case 'reveal': return actOnExercise(el,act,value);
  }
});

document.addEventListener('change',event => {
  const el = event.target;
  const { filter, pit } = el.dataset;
  if (filter === 'wrong') {
    wrongChapter = el.value;
    wrongPage();
  } else if (filter) {
    filters[filter] = el.type === 'checkbox' ? el.checked : el.value;
    if (filter === 'chapter') filters.point = '';
    rebuild();
    practicePage();
  } else if (pit) {
    progress.pitfallsChecked = progress.pitfallsChecked.filter(id => id !== pit);
    if (el.checked) progress.pitfallsChecked.push(pit);
    save();
  } else if (el.id === 'untimed') {
    untimed = el.checked;
    if (exam && !exam.result) {
      exam.untimed = untimed;
      save();
      tick();
    }
  } else if (el.id === 'backup') {
    importFile(el.files[0]);
    el.value = '';
  }
});

document.addEventListener('input',event => {
  const el = event.target;
  if (el.id === 'query') return search(el.value);
  if (el.id === 'formula-search') return formulas(el.value);
  if (!el.hasAttribute('data-answer')) return;
  const id = el.closest('.exercise').dataset.id;
  if (tab === 'exam') {
    exam.answers[id] = el.value;
    syncExamNav();
    save();
  } else attempts.set(id,{...attempts.get(id),response:el.value});
});

document.addEventListener('keydown',event => {
  if (dialog.open || event.isComposing || event.ctrlKey || event.altKey || event.metaKey) return;
  const target = event.target, key = event.key;
  if (target.matches('input,textarea,select,[contenteditable]')) {
    if (key === 'Enter' && target.matches('input[data-answer]')) $('[data-act="grade"]',target.closest('.exercise'))?.click();
    return;
  }
  if (tab !== 'practice' || !queue.length) return;
  if (target.matches('.option') && key === 'Enter' && $('#paper [data-act="grade"]')) {
    event.preventDefault();
    return $('#paper [data-act="grade"]').click();
  }
  if (target.matches('button,a,summary') && ['Enter',' '].includes(key)) return;
  if (key === 'ArrowLeft' || key === 'ArrowRight') move(index + (key === 'ArrowLeft' ? -1 : 1));
  else if (/^[1-6]$/.test(key)) document.querySelectorAll('#paper .option')[+key-1]?.click();
  else if (key === 'Enter') $('#paper [data-act="grade"]')?.click();
  else if (key === ' ') $('#paper [data-act="reveal"]')?.click();
  else return;
  event.preventDefault();
});

async function load(file) {
  const response = await fetch(`./data/${file}.json`);
  if (!response.ok) throw new Error(`${file} · ${response.status}`);
  return response.json();
}

async function init() {
  const [knowledge,bank] = await Promise.all([load('knowledge'),load('questions')]);
  course = knowledge;
  questions = bank.questions;
  sheet = course.cheatsheet;
  byId = new Map(questions.map(q => [q.id,q]));
  points = course.chapters.flatMap(c => c.points.map(p => ({...p,chapterId:c.id})));
  pointById = new Map(points.map(p => [p.id,p]));
  types = Object.fromEntries(course.examFormat.breakdown.map(b => [b.type,b.label]));
  try {
    const previous = JSON.parse(localStorage.getItem(storageKey));
    if (previous) {
      progress = readProgress(previous,byId,sheet);
      restoreExam(previous.activeExam);
    }
  } catch { notify('未能读取本地进度，可在设置中导入备份。'); }
  $('#back').innerHTML = icon('back');
  $('nav').innerHTML = Object.entries(tabs).map(([key,label]) => btn('tab',icon(key)+label,key)).join('');
  $('.tools').innerHTML = btn('search',icon('search'),'','plain','aria-label="搜索" title="搜索"')+
    btn('settings',icon('settings'),'','plain','aria-label="备份与设置" title="备份与设置"');
  updateProgress();
  rebuild();
  go(exam ? 'exam' : 'practice');
  setInterval(tick,500);
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => notify('离线缓存不可用，请联网后重试。'));
  }
}

init().catch(error => {
  view.innerHTML = `<p>课程载入失败，请检查网络并刷新页面。</p><small>${esc(error.message)}</small>`;
});
