export const storageKey = 'fer_v1_linear-algebra';

export function normalize(value) {
  return value.normalize('NFKC').toLowerCase().replace(/\s+/g, '')
    .replace(/^\${1,2}|\${1,2}$/g, '').replace(/[、;，；]/g, ',').replace(/−/g, '-');
}

export function correct(q, response) {
  if (q.type === 'fill_blank') {
    return !!response && q.acceptedAnswers.some(a => normalize(a) === normalize(response));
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
  return point.relatedQuestionIds.concat(point.supplementaryQuestionIds ?? []);
}

const symbols = {
  alpha:'α', beta:'β', gamma:'γ', Gamma:'Γ', lambda:'λ', Lambda:'Λ', theta:'θ', mu:'μ',
  pi:'π', Pi:'Π', xi:'ξ', eta:'η', varepsilon:'ε', ell:'ℓ', in:'∈', times:'×', cdot:'·',
  neq:'≠', ne:'≠', ge:'≥', le:'≤', pm:'±', mid:'|', iff:'⇔', to:'→', perp:'⊥', sim:'∼',
  dots:'…', ldots:'…', cdots:'…', vdots:'⋮', ddots:'⋱', sum:'∑', sqrt:'√', forall:'∀', quad:' ', qquad:' ',
  sin:'sin ', cos:'cos ', circ:'°', xrightarrow:'→',
};

// Condense the source for one line of text. The expanded exercise keeps the original TeX.
export function questionPreview(q) {
  const prompt = q.options && q.prompt.length < 20
    ? q.prompt.replace(/[（(]\s*[）)]。?$/, '') + ' · A. ' + q.options[0].text
    : q.prompt;
  return prompt.replace(/\\underline\{\\hspace\{[^}]+\}\}/g,'____')
    .replace(/\\begin\{(\w+)\}/g,(_,env) => env === 'vmatrix' ? '|' : '[')
    .replace(/\\end\{(\w+)\}/g,(_,env) => env === 'vmatrix' ? '|' : ']')
    .replace(/\\sqrt\{(\d+)\}/g,'√$1')
    .replace(/\\d?frac(\d)(\d)/g,'$1/$2')
    .replace(/\\d?frac(\d)\{([^{}]+)\}/g,'$1/($2)')
    .replace(/\\d?frac\{([^{}]+)\}\{([^{}]+)\}/g,'($1)/($2)')
    .replace(/\^\{\\mathrm\{T\}\}/g,'ᵀ')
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
    const score = p.examWeight * (.25 + .75 * (1 - mastered/ids.length)) * (1 + .35 * wrong);
    return { ...p, mastered, score };
  });
  const sum = ranked.reduce((n,p) => n + p.score, 0);
  return ranked.map(p => ({ ...p, share: (100*p.score/sum).toFixed(1) }))
    .sort((a,b) => b.score - a.score);
}

export function makePaper(spec, questions, points, breakdown) {
  const blueprint = spec && typeof spec === 'object' ? spec : { source: spec };
  const source = blueprint.source;
  if (Array.isArray(blueprint.questionIds)) {
    const byId = new Map(questions.map(q => [q.id, q]));
    return blueprint.questionIds.map(id => byId.get(id)).filter(Boolean);
  }
  const paper = [];
  const covered = new Set();
  for (const { type, count } of breakdown) {
    const pool = questions.filter(q => q.type === type);
    if (source !== 'random_17') {
      paper.push(...pool.filter(q => q.source === source));
      continue;
    }
    // Divide a point's weight among its eligible questions so large banks don't dominate.
    for (let i = 0; i < count; i++) {
      const available = pool.filter(q => !paper.includes(q));
      const fresh = available.filter(q => !covered.has(q.chapterId));
      const candidates = fresh.length ? fresh : available;
      const groups = new Map();
      for (const q of candidates) {
        if (!groups.has(q.knowledgePointId)) groups.set(q.knowledgePointId, []);
        groups.get(q.knowledgePointId).push(q);
      }
      const choices = points.filter(p => groups.has(p.id));
      let ticket = Math.random() * choices.reduce((sum,p) => sum + p.examWeight, 0);
      const point = choices.find(p => (ticket -= p.examWeight) < 0) ?? choices.at(-1);
      const group = groups.get(point.id);
      const q = group[Math.floor(Math.random()*group.length)];
      paper.push(q);
      covered.add(q.chapterId);
    }
  }
  return paper;
}

export function today() {
  const date = new Date();
  return new Date(date.getTime() - date.getTimezoneOffset()*60000).toISOString().slice(0,10);
}

export function freshProgress() {
  return { mastered: [], wrong: {}, daily: { date: today(), count: 0 }, pitfallsChecked: [], mockHistory: [] };
}

export function readProgress(data, questions, sheet) {
  const { mastered, wrong, daily, pitfallsChecked, mockHistory } = data;
  const validIds = ids => Array.isArray(ids) && ids.every(id => questions.has(id));
  const count = n => Number.isSafeInteger(n) && n >= 0;
  if (!validIds(mastered) || !wrong || typeof wrong !== 'object' || Array.isArray(wrong) ||
      !validIds(Object.keys(wrong)) || !Object.values(wrong).every(n => count(n) && n > 0) ||
      mastered.some(id => wrong[id]) || !count(daily?.count) || typeof daily.date !== 'string' ||
      !Array.isArray(pitfallsChecked) || !pitfallsChecked.every(id => sheet.pitfalls.some(p => p.id === id)) ||
      !Array.isArray(mockHistory) || !mockHistory.every(h =>
        sheet.examBlueprints.some(b => b.id === h?.id) && count(h.time) && count(h.score) && h.score <= 12 &&
        typeof h.date === 'string' && Array.isArray(h.ratings) && h.ratings.length === 5 &&
        h.ratings.every(n => [null,0,1,2].includes(n)))) throw new Error('备份文件与本课程不匹配或格式损坏');
  return {
    mastered: [...new Set(mastered)], wrong, daily: daily.date === today() ? daily : freshProgress().daily,
    pitfallsChecked: [...new Set(pitfallsChecked)], mockHistory: mockHistory.slice(0,10),
  };
}
