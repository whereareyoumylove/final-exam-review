const cards = document.querySelector('#cards');
const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;');

function refresh(card, course) {
  let state;
  try {
    state = JSON.parse(localStorage.getItem(course.storageKey));
  } catch { /* Storage can be unavailable in private browsing. */ }
  const mastered = new Set(Array.isArray(state?.masteredIds) ? state.masteredIds : []);
  const wrong = Object.keys(state?.wrongMap || {});
  const done = new Set([...mastered, ...wrong]).size;
  const total = Number(state?.totalQuestions) || done;
  card.querySelector('.progress').innerHTML = `
    <div class="stats">
      <span>已刷<b>${done}</b></span><span>已掌握<b>${mastered.size}</b></span><span>错题<b>${wrong.length}</b></span>
    </div>
    <progress aria-label="掌握进度" value="${mastered.size}" max="${Math.max(total,1)}"></progress>
    <div class="go">${done ? '继续复习' : '开始复习'}　→</div>`;
}

try {
  const response = await fetch('./courses.json', { cache: 'no-store' });
  if (!response.ok) throw new Error(response.status);
  const { siteTitle, siteSubtitle, courses } = await response.json();
  document.title = document.querySelector('h1').textContent = siteTitle;
  document.querySelector('#subtitle').textContent = siteSubtitle;
  document.querySelector('#count').textContent = courses.length + ' 门';
  cards.replaceChildren();
  for (const course of courses) {
    const card = document.createElement('a');
    card.href = course.path;
    card.style.setProperty('--accent', course.accent);
    card.innerHTML = `<div>
      <span class="term">${escape(course.term)}</span>
      <h3>${escape(course.title)}</h3><p>${escape(course.description)}</p>
      <div class="tags">${course.tags.map(tag => '<span>' + escape(tag) + '</span>').join('')}</div>
    </div><div class="progress"></div>`;
    cards.append(card);
    refresh(card, course);
  }
  function sync() {
    courses.forEach((course, i) => refresh(cards.children[i], course));
  }
  window.addEventListener('pageshow', sync);
  window.addEventListener('storage', sync);
} catch {
  cards.textContent = '课程目录加载失败，请检查网络后刷新页面。';
}
