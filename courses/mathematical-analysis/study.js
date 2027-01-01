export const storageKey = 'fer_v1_mathematical-analysis';

export function normalize(value) {
  return String(value ?? '').normalize('NFKC').toLowerCase().replace(/\s+/g, '')
    .replace(/^\${1,2}|\${1,2}$/g, '').replace(/[、;，；]/g, ',').replace(/−/g, '-')
    .replace(/\\?pi/g, 'π').replace(/\\(?:cdot|times)|×/g, '*')
    .replace(/\*+/g, (op,i,text) => {
      // Keep numeric products (2*3 ≠ 23) and exponent notation distinct.
      if (op.length > 1 || (/\d/.test(text[i-1]) && /\d/.test(text[i+1]))) return op;
      return '';
    });
}

export function correct(q, response) {
  if (q.type === 'fill_blank') {
    const value = normalize(response);
    return !!value && q.acceptedAnswers.some(a => normalize(a) === value);
  }
  if (q.type === 'single_choice') return q.answer === response;
  if (q.type === 'multi_choice') {
    return Array.isArray(response) && response.length === q.answer.length &&
      q.answer.every(key => response.includes(key));
  }
  return false;
}

// A multi-part exercise can be practised at several points but has one exam entry and progress ID.
export function practiceIds(point) {
  return [...new Set([...point.relatedQuestionIds, ...(point.supplementaryQuestionIds ?? [])])];
}

const symbols = {
  alpha:'α', beta:'β', gamma:'γ', Gamma:'Γ', lambda:'λ', Lambda:'Λ', theta:'θ', mu:'μ',
  pi:'π', Pi:'Π', xi:'ξ', eta:'η', varepsilon:'ε', ell:'ℓ', in:'∈', times:'×', cdot:'·',
  neq:'≠', ne:'≠', ge:'≥', le:'≤', pm:'±', mid:'|', iff:'⇔', to:'→', perp:'⊥', sim:'∼',
  dots:'…', cdots:'…', vdots:'⋮', ddots:'⋱', sum:'∑', sqrt:'√', quad:' ', qquad:' ',
  int:'∫', iint:'∬', oint:'∮', lim:'lim ', infty:'∞', partial:'∂', prod:'∏', epsilon:'ε', delta:'δ',
  sin:'sin ', cos:'cos ', tan:'tan ', cot:'cot ', sec:'sec ', csc:'csc ', arctan:'arctan ',
  arcsin:'arcsin ', arccos:'arccos ', ln:'ln ', log:'log ', exp:'exp ', max:'max ', min:'min ',
  leq:'≤', geq:'≥', rightarrow:'→', Rightarrow:'⇒', approx:'≈', equiv:'≡', cdotp:'·',
  circ:'°', xrightarrow:'→', Delta:'Δ', phi:'φ', varphi:'φ', omega:'ω', forall:'∀', exists:'∃',
  lvert:'|', rvert:'|', vert:'|', prime:'′', div:'÷', colon:':', frac:'/', dfrac:'/', tfrac:'/',
};

// Condense the source for one line of text. The expanded exercise keeps the original TeX.
export function questionPreview(q) {
  const prompt = q.options && q.prompt.length < 20
    ? q.prompt.replace(/[（(]\s*[）)]。?$/, '') + ' · A. ' + q.options[0].text
    : q.prompt;
  return prompt.replace(/\\underline\{\\hspace\{[^}]+\}\}/g,'____')
    .replace(/\\begin\{(\w+)\}/g,(_,env) => env === 'vmatrix' ? '|' : '[')
    .replace(/\\end\{(\w+)\}/g,(_,env) => env === 'vmatrix' ? '|' : ']')
    .replace(/\\(?:mathrm|text|mathit|operatorname)\{([^{}]*)\}/g,'$1')
    .replace(/\\[,;:! ]/g,' ')
    .replace(/\\[dt]?frac\{([^{}]+)\}\{([^{}]+)\}/g,'($1)/($2)')
    .replace(/\\\\/g,'；').replace(/\\([a-zA-Z]+)/g,(_,cmd) => symbols[cmd] ?? '')
    .replace(/\^\{-1\}/g,'⁻¹').replace(/\^2/g,'²').replace(/\^3/g,'³').replace(/\^T/g,'ᵀ')
    .replace(/_(\d+|\{\d+\})/g,(_,n) => n.replace(/[{}]/g,'').replace(/\d/g,d => '₀₁₂₃₄₅₆₇₈₉'[d]))
    .replace(/[${}\\]/g,'').replace(/&/g,' ').replace(/\s+/g,' ').trim();
}

export function questionStatus(id, progress) {
  if (progress.wrong[id]) return 'wrong';
  return progress.mastered.includes(id) ? 'mastered' : 'new';
}

export function matchesPractice(q, filters, progress, ids) {
  return (!filters.chapter || q.chapterId === +filters.chapter) &&
    (!filters.source || q.source === filters.source) && (!filters.type || q.type === filters.type) &&
    (!ids || ids.has(q.id)) && (!filters.hardOnly || q.difficulty === 3) &&
    (!filters.newOnly || !progress.mastered.includes(q.id)) && (!filters.wrongOnly || !!progress.wrong[q.id]);
}

export function priority(points, progress) {
  const ranked = points.map(p => {
    const ids = practiceIds(p);
    const mastered = ids.filter(id => progress.mastered.includes(id)).length;
    const wrong = ids.filter(id => progress.wrong[id]).length;
    const score = ids.length ? p.examWeight * (1 - .75 * mastered / ids.length) * (1 + .35 * wrong) : 0;
    return { ...p, mastered, score };
  });
  const sum = ranked.reduce((n,p) => n + p.score, 0);
  return ranked.map(p => ({ ...p, share: (sum ? 100*p.score/sum : 0).toFixed(1) }))
    .sort((a,b) => b.score - a.score);
}

function slots(breakdown) {
  return breakdown.filter(b => b.count > 0).flatMap(b => Array(b.count).fill(b.type));
}

// Reserve one slot per chapter. Reassign earlier matches if a chapter can
// only supply a particular type, e.g. differential equations in long answers.
function coverage(types, questions, chapters) {
  const available = new Map(chapters.map(c => [c, new Set(questions.filter(q => q.chapterId === c).map(q => q.type))]));
  const reserved = new Map();
  function match(chapter, seen) {
    for (const [i,type] of types.entries()) {
      if (seen.has(i) || !available.get(chapter).has(type)) continue;
      seen.add(i);
      if (!reserved.has(i) || match(reserved.get(i),seen)) {
        reserved.set(i,chapter);
        return true;
      }
    }
    return false;
  }
  for (const chapter of chapters) {
    if (!match(chapter,new Set())) throw new Error('当前题库无法按指定题型覆盖全部章节');
  }
  return reserved;
}

export function makePaper(spec, questions, points, breakdown) {
  const source = typeof spec === 'string' ? spec : spec.source;
  if (source !== 'random_15') {
    const byId = new Map(questions.map(q => [q.id,q]));
    return spec.questionIds.map(id => {
      if (!byId.has(id)) throw new Error(`原卷缺少题目 ${id}`);
      return byId.get(id);
    });
  }
  const types = slots(breakdown);
  const chapters = [...new Set(questions.map(q => q.chapterId))];
  for (let i=chapters.length-1; i>0; i--) {
    const j = Math.floor(Math.random()*(i+1));
    [chapters[i],chapters[j]] = [chapters[j],chapters[i]];
  }
  const reserved = coverage(types, questions, chapters);
  const paper = [];
  const used = new Set();
  // Fill reserved slots first. Within each eligible pool draw a point by
  // weight, then a question uniformly, so large banks don't dominate.
  const order = [...reserved.keys()];
  for (const i of types.keys()) if (!reserved.has(i)) order.push(i);
  for (const i of order) {
    const groups = new Map();
    for (const q of questions) {
      if (used.has(q.id) || q.type !== types[i] ||
          (reserved.has(i) && q.chapterId !== reserved.get(i))) continue;
      if (!groups.has(q.knowledgePointId)) groups.set(q.knowledgePointId, []);
      groups.get(q.knowledgePointId).push(q);
    }
    const choices = points.filter(p => groups.has(p.id));
    if (!choices.length) throw new Error(`随机卷题量不足 · ${types[i]}`);
    let ticket = Math.random() * choices.reduce((sum,p) => sum+p.examWeight,0);
    const point = choices.find(p => (ticket -= p.examWeight) < 0) ?? choices.at(-1);
    const group = groups.get(point.id);
    const q = group[Math.floor(Math.random()*group.length)];
    paper[i] = q;
    used.add(q.id);
  }
  return paper;
}

export function splitPaper(ids, byId) {
  const objective = [], big = [];
  for (const id of ids) (byId.get(id).type === 'short_answer' ? big : objective).push(id);
  return { objective, big };
}

export function gradeExam(exam, byId, time) {
  const { objective,big } = splitPaper(exam.ids,byId);
  const score = objective.filter(id => correct(byId.get(id),exam.answers[id])).length;
  return { id:exam.id, time, date:today(), score, objectiveTotal:objective.length, ratings:Array(big.length).fill(null) };
}

export function restoreExam(data, byId, sheet, breakdown) {
  const bp = data && sheet.examBlueprints.find(b => b.id === data.id);
  if (!bp || data.result || !Array.isArray(data.ids) || new Set(data.ids).size !== data.ids.length ||
      !Number.isInteger(data.at) || !data.ids[data.at] || typeof data.untimed !== 'boolean' ||
      !Number.isSafeInteger(data.spent) || data.spent < 0 ||
      !(data.start === null || (Number.isSafeInteger(data.start) && data.start >= 0)) ||
      !data.answers || typeof data.answers !== 'object' || Array.isArray(data.answers) ||
      Object.keys(data.answers).some(id => !data.ids.includes(id))) return null;
  const random = bp.source === 'random_15';
  const expected = random ? slots(breakdown) : bp.questionIds;
  if (data.ids.length !== expected.length || !data.ids.every((id,i) => {
    const q = byId.get(id), response = data.answers[id];
    if (!q || (random ? q.type : id) !== expected[i]) return false;
    if (response === undefined) return true;
    const validKey = key => q.options.some(o => o.key === key);
    if (q.type === 'multi_choice') return Array.isArray(response) &&
      new Set(response).size === response.length && response.every(validKey);
    return q.type === 'single_choice' ? validKey(response) : typeof response === 'string';
  })) return null;
  if (random && new Set(data.ids.map(id => byId.get(id).chapterId)).size !==
      new Set([...byId.values()].map(q => q.chapterId)).size) return null;
  return { ...data, result:null };
}


export function today() {
  const date = new Date();
  return new Date(date.getTime() - date.getTimezoneOffset()*60000).toISOString().slice(0,10);
}

export function freshProgress() {
  return { mastered: [], wrong: {}, daily: { date: today(), count: 0 }, pitfallsChecked: [], mockHistory: [] };
}

export function readProgress(data, questions, sheet, breakdown) {
  const { mastered, wrong, daily, pitfallsChecked, mockHistory } = data;
  const validIds = ids => Array.isArray(ids) && ids.every(id => questions.has(id));
  const count = n => Number.isSafeInteger(n) && n >= 0;
  if (!validIds(mastered) || !wrong || typeof wrong !== 'object' || Array.isArray(wrong) ||
      !validIds(Object.keys(wrong)) || !Object.values(wrong).every(n => count(n) && n > 0) ||
      mastered.some(id => wrong[id]) || !count(daily?.count) || typeof daily.date !== 'string' ||
      !Array.isArray(pitfallsChecked) || !pitfallsChecked.every(id => sheet.pitfalls.some(p => p.id === id)) ||
      !Array.isArray(mockHistory) || !mockHistory.every(h => {
        const bp = sheet.examBlueprints.find(b => b.id === h?.id);
        if (!bp || !count(h.time) || !count(h.score) || typeof h.date !== 'string') return false;
        const types = bp.source === 'random_15' ? slots(breakdown) : bp.questionIds.map(id => questions.get(id)?.type);
        const bigTotal = types.filter(type => type === 'short_answer').length;
        return !types.includes(undefined) && h.objectiveTotal === types.length-bigTotal && h.score <= h.objectiveTotal &&
          Array.isArray(h.ratings) && h.ratings.length === bigTotal && h.ratings.every(n => [null,0,1,2].includes(n));
      })) throw new Error('备份文件与本课程不匹配或格式损坏');
  return {
    mastered: [...new Set(mastered)], wrong, daily: daily.date === today() ? daily : freshProgress().daily,
    pitfallsChecked: [...new Set(pitfallsChecked)], mockHistory: mockHistory.slice(0,10),
  };
}
