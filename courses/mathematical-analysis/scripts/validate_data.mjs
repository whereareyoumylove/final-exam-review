import { makePaper } from '../study.js';
import { readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const root = new URL('../', import.meta.url);
const vendor = 'vendor/katex/';
const read = path => readFileSync(new URL(path, root), 'utf8');
const required = value => typeof value === 'string' && value.trim().length > 0;
const unique = list => new Set(list).size === list.length;
function json(path) {
  try { return JSON.parse(read(path)); }
  catch (error) { throw new Error(`${path}: ${error.message}`); }
}

const format = { single_choice: 5, fill_blank: 5, multi_choice: 0, short_answer: 5 };
const visuals = {
  'kp-1-4': 'taylor-approx', 'kp-1-5': 'epsilon-delta', 'kp-3-1': 'mvt-tangent',
  'kp-3-4': 'derivative-extremum', 'kp-5-1': 'riemann-integral', 'kp-5-4': 'solid-revolution',
};
const sizes = [5,4,5,3,4,3];

export function validateMathematicalAnalysis() {
  const errors = [];
  function check(condition, message) {
    if (!condition) errors.push(message);
  }
  const portal = json('../../courses.json');
  const knowledge = json('data/knowledge.json');
  const bank = json('data/questions.json');
  const { chapters, examFormat } = knowledge;
  const { questions } = bank;
  const course = portal.courses.find(c => c.id === 'mathematical-analysis');
  check(course?.storageKey === 'fer_v1_mathematical-analysis' && course.path === './courses/mathematical-analysis/', '门户路径或进度键错误');
  check(knowledge.courseId === course?.id && bank.courseId === course?.id, 'courseId 不一致');
  check(chapters.length === 6 && unique(chapters.map(c => c.id)), '应有 6 个不同章节');
  check(questions.length > 0 && bank.totalCount === questions.length, '题库应非空且 totalCount 一致');
  const { breakdown } = examFormat;
  const validFormat = examFormat.totalQuestions === 15 && examFormat.durationMinutes === 120 &&
    Array.isArray(breakdown) && breakdown.length === Object.keys(format).length &&
    unique(breakdown.map(b => b.type)) &&
    breakdown.every(({type,count}) => Object.hasOwn(format,type) && count === format[type]);
  check(validFormat, '随机卷题数、题型或时长有误');

  const points = new Map();
  const byId = new Map();
  let weight = 0;
  for (const chapter of chapters) {
    check(Number.isInteger(chapter.id) && chapter.id >= 1 && chapter.id <= 6 && chapter.points.length === sizes[chapter.id-1], `无效章节 ${chapter.id}`);
    for (const p of chapter.points) {
      check(Array.from({length:chapter.points.length},(_,i) => `kp-${chapter.id}-${i+1}`).includes(p.id) && !points.has(p.id), `无效或重复考点 ID ${p.id}`);
      points.set(p.id, { ...p, chapterId: chapter.id });
      check(Number.isFinite(p.examWeight) && p.examWeight > 0 && required(p.weightReason), `${p.id} 考频或依据无效`);
      weight += p.examWeight;
      check(p.glossary?.length && p.glossary.every(g => required(g.term) && required(g.explain)), `${p.id} 名词解释缺失`);
      check(required(p.intuition) && p.summary?.length && p.summary.every(required), `${p.id} 讲解缺失`);
      check(Array.isArray(p.relatedQuestionIds) &&
        unique(p.relatedQuestionIds), `${p.id} 关联题格式错误或重复`);
      if (p.supplementaryQuestionIds !== undefined) {
        check(Array.isArray(p.supplementaryQuestionIds) && unique(p.supplementaryQuestionIds),
          `${p.id} 补充关联题格式错误或重复`);
      }
      check(p.visualId === visuals[p.id], `${p.id} 图解绑定无效 ${p.visualId}`);
    }
  }
  check(points.size === 24 && Object.keys(visuals).every(id => points.has(id)), '应有 24 个考点及 6 个图解锚点');
  check(Math.abs(weight - 100) < 1e-9, `权重合计为 ${weight}，应为 100.0`);

  for (const q of questions) {
    const { id, type, answer, options, acceptedAnswers } = q;
    check(required(id) && !byId.has(id), `空或重复题号 ${id}`);
    byId.set(id, q);
    const p = points.get(q.knowledgePointId);
    check(p && p.chapterId === q.chapterId && p.relatedQuestionIds?.includes(id), `${id} 章节或考点反向关联错误`);
    check(required(q.source) && required(q.sourceFile) && required(q.sourceLabel), `${id} 缺少题目出处`);
    check([1,2,3].includes(q.difficulty), `${id} 难度应为 1、2 或 3`);
    check(required(q.prompt) && required(q.explanation), `${id} 题干或解析为空`);
    check(Object.hasOwn(format, type), `${id} 未知题型 ${type}`);
    if (type === 'single_choice' || type === 'multi_choice') {
      const keys = Array.isArray(options) ? options.map(o => o.key) : [];
      check(keys.length >= 2 && unique(keys) && options.every(o => required(o.key) && required(o.text)), `${id} 选项无效`);
      const answers = type === 'single_choice' ? [answer] : answer;
      check(Array.isArray(answers) && answers.length && unique(answers) && answers.every(a => keys.includes(a)), `${id} 选择题答案无效`);
    } else {
      check(options == null, `${id} 非选择题不应带选项`);
      check(required(answer), `${id} 缺少标准答案`);
      if (type === 'fill_blank') check(Array.isArray(acceptedAnswers) && acceptedAnswers.length &&
        acceptedAnswers.every(required), `${id} acceptedAnswers 无效`);
    }
  }
  for (const p of points.values()) {
    for (const id of p.relatedQuestionIds ?? []) {
      check(byId.get(id)?.knowledgePointId === p.id, `${p.id} 关联题 ${id} 不存在或指向其他考点`);
    }
    if (Array.isArray(p.supplementaryQuestionIds)) {
      for (const id of p.supplementaryQuestionIds) {
        check(byId.has(id) && byId.get(id).knowledgePointId !== p.id,
          `${p.id} 补充关联题 ${id} 不存在或与主考点重复`);
      }
    }
  }
  const blueprints = knowledge.cheatsheet.examBlueprints;
  const fixedBlueprints = blueprints.filter(b => b.source !== 'random_15');
  check(unique(blueprints.map(b => b.id)), '试卷 ID 重复');
  check(fixedBlueprints.length > 0 && blueprints.length === fixedBlueprints.length+1, '应包含固定原卷与一套随机卷');
  for (const bp of blueprints) {
    check([bp.id,bp.title,bp.desc,bp.source].every(required), `${bp.id} 试卷信息缺失`);
    check(bp.durationMinutes === undefined || (Number.isSafeInteger(bp.durationMinutes) && bp.durationMinutes>0),
      `${bp.id} 模考时长无效`);
    if (bp.source === 'random_15') {
      check(bp.questionIds === undefined, '随机卷不应指定题号');
      if (validFormat) {
        try {
          const paper = makePaper(bp,questions,[...points.values()],breakdown);
          check(paper.length === examFormat.totalQuestions && unique(paper.map(q => q.id)) &&
            new Set(paper.map(q => q.chapterId)).size === chapters.length, '随机卷无法无放回覆盖全章');
        } catch (error) { errors.push(error.message); }
      }
    } else {
      const ids = bp.questionIds;
      check(Array.isArray(ids) && ids.length && unique(ids) && ids.every(id => byId.has(id)),
        `${bp.id} 原卷题号为空、重复或不存在`);
    }
  }

  // Use exactly the bundled renderer. A balanced dollar count alone misses broken TeX.
  const css = read(vendor + 'katex.min.css');
  const fonts = [...css.matchAll(/url\((fonts\/[^)]+\.woff2)\)/g)].map(m => m[1]);
  check(fonts.length === 20 && unique(fonts), 'KaTeX CSS 应引用 20 个不同的 woff2 字体');
  const assets = [...read('sw.js').matchAll(/'\.\/(vendor\/katex\/fonts\/[^']+\.woff2)'/g)].map(m => m[1]);
  check(assets.length === fonts.length && fonts.every(f => assets.includes(vendor+f)), '字体预缓存清单不一致');
  for (const path of ['katex.min.js', 'contrib/auto-render.min.js', ...fonts]) {
    check(statSync(new URL(vendor + path, root), { throwIfNoEntry: false })?.size > 0, `缺少 KaTeX 资源 ${path}`);
  }
  const katex = createRequire(import.meta.url)('../' + vendor + 'katex.min.js');
  let formulas = 0;
  function audit(value, path) {
    if (value && typeof value === 'object') {
      for (const [key, field] of Object.entries(value)) audit(field, `${value.id || path}.${key}`);
    } else if (typeof value === 'string') {
      check(!value.includes('**'), `${path} 含 Markdown 粗体`);
      let delimiter = '', start = 0;
      for (const m of value.matchAll(/\\[\s\S]|\$\$?/g)) {
        if (m[0].startsWith('\\')) continue;
        if (!delimiter) {
          delimiter = m[0];
          start = m.index + delimiter.length;
        } else {
          check(m[0] === delimiter, `${path} 公式定界符不匹配`);
          try {
            katex.renderToString(value.slice(start, m.index), {
              strict: 'ignore', throwOnError: true, displayMode: delimiter === '$$',
            });
            formulas++;
          } catch (error) { errors.push(`${path} ${error.message}`); }
          delimiter = '';
        }
      }
      check(!delimiter, `${path} 公式定界符未闭合`);
    }
  }
  audit(knowledge, 'knowledge');
  audit(bank, 'questions');
  if (errors.length) throw new Error(errors.join('\n'));
  console.log(`数学分析 · ${chapters.length} 章 / ${points.size} 考点 / 权重 ${weight.toFixed(1)}% / 6 个图解`);
  console.log(`${questions.length} 题 · ${fixedBlueprints.length} 套原卷及 1 套随机卷`);
  console.log(`KaTeX ${katex.version} · ${formulas} 段公式 / ${fonts.length} 个本地字体`);
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try {
    validateMathematicalAnalysis();
    console.log('数学分析数据校验通过');
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
