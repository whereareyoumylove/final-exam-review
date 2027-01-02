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

const format = { fill_blank: 5, single_choice: 5, multi_choice: 2, short_answer: 5 };
const visuals = {
  'kp-1-1': 'det-area', 'kp-3-1': 'vector-cross-plane', 'kp-4-3': 'rank-solution-space',
  'kp-5-1': 'eigen-invariance', 'kp-6-1': 'quadratic-conic', 'kp-7-1': 'linear-transform-basis',
};

export function validateLinearAlgebra() {
  const errors = [];
  function check(condition, message) {
    if (!condition) errors.push(message);
  }
  const portal = json('../../courses.json');
  const knowledge = json('data/knowledge.json');
  const bank = json('data/questions.json');
  const { chapters, examFormat } = knowledge;
  const { questions } = bank;
  const course = portal.courses.find(c => c.id === 'linear-algebra');
  check(course?.storageKey === 'fer_v1_linear-algebra' && course.path === './courses/linear-algebra/', '门户路径或进度键错误');
  check(knowledge.courseId === course?.id && bank.courseId === course?.id, 'courseId 不一致');
  check(chapters.length === 7 && unique(chapters.map(c => c.id)), '应有 7 个不同章节');
  check(questions.length === 650 && bank.totalCount === questions.length, '题库应有 650 题且 totalCount 一致');
  const pastFinals = questions.filter(q => q.source === 'final_2013_2021').length;
  const express = questions.filter(q => q.source === 'guanwei_express');
  check(express.length === 38 && express.every(q => q.sourceFile === '管炜 速通哈工大线代期末.pptx'),
    '管炜速通与早年真题应有 38 题，且来源文件应与课件一致');
  const extraFinals = questions.filter(q => q.source === 'final_extra').length;
  check(pastFinals === 136 && extraFinals === 12, '2013–2021 历年期末真题应有 136 题，分卷补充应有 12 题');
  check(examFormat.totalQuestions === 17 && examFormat.durationMinutes === 120 &&
    examFormat.breakdown.length === 4 && examFormat.breakdown.every(({ type, count }, i) =>
      type === Object.keys(format)[i] && count === format[type]), '模考结构或时长有误');

  const points = new Map();
  const byId = new Map();
  let weight = 0;
  for (const chapter of chapters) {
    check(Number.isInteger(chapter.id) && chapter.id >= 1 && chapter.id <= 7 && chapter.points.length, `无效章节 ${chapter.id}`);
    for (const p of chapter.points) {
      check(required(p.id) && !points.has(p.id), `空或重复考点 ID ${p.id}`);
      points.set(p.id, { ...p, chapterId: chapter.id });
      check(Number.isFinite(p.examWeight) && p.examWeight > 0 && required(p.weightReason), `${p.id} 考频或依据无效`);
      weight += p.examWeight;
      check(p.glossary?.length && p.glossary.every(g => required(g.term) && required(g.explain)), `${p.id} 名词解释缺失`);
      check(required(p.intuition) && p.summary?.length && p.summary.every(required), `${p.id} 讲解缺失`);
      check(Array.isArray(p.relatedQuestionIds) && p.relatedQuestionIds.length >= 2 &&
        unique(p.relatedQuestionIds), `${p.id} 关联题不足或重复`);
      if (p.supplementaryQuestionIds !== undefined) {
        check(Array.isArray(p.supplementaryQuestionIds) && unique(p.supplementaryQuestionIds),
          `${p.id} 补充关联题格式错误或重复`);
      }
      check(p.visualId === visuals[p.id], `${p.id} 图解绑定无效 ${p.visualId}`);
    }
  }
  check(points.size === 24 && Object.keys(visuals).every(id => points.has(id)), '应有 24 个考点及 6 个图解锚点');
  check(Math.abs(weight - 100) < 0.01, `权重合计为 ${weight}，应为 100.0`);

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
  const { expressPlaybook, examBlueprints } = knowledge.cheatsheet;
  const priorities = ['必考满分','高频核心','稳拿基础','按需抢分'];
  check(Array.isArray(expressPlaybook) && expressPlaybook.length, '速通题型套路应为非空数组');
  const playIds = new Set();
  for (const play of Array.isArray(expressPlaybook) ? expressPlaybook : []) {
    const { id, title, priority, pointId, chapterId, moves, tip } = play ?? {};
    check(required(id) && !playIds.has(id), `空或重复速通套路 ID ${id}`);
    playIds.add(id);
    check(required(title) && priorities.includes(priority), `${id} 速通标题或优先级无效`);
    check(points.has(pointId) && points.get(pointId).chapterId === chapterId, `${id} 速通考点或章节错误`);
    check(Array.isArray(moves) && moves.length && moves.every(required) && required(tip), `${id} 速通步骤或提示缺失`);
  }
  const fixedBlueprints = examBlueprints.filter(b => b.source !== 'random_17');
  check(fixedBlueprints.length === 4, '应配置 4 套期末全真模考原卷（2022–2025）');
  const expectedTypes = Object.entries(format).flatMap(([type, count]) => Array(count).fill(type));
  for (const bp of fixedBlueprints) {
    const paper = Array.isArray(bp.questionIds)
      ? bp.questionIds.map(id => byId.get(id)).filter(Boolean)
      : questions.filter(q => q.source === bp.source);
    check(paper.length === 17 && unique(paper.map(q => q.id)), `${bp.id} 原卷应有 17 道互异题`);
    check(paper.every((q, i) => q.type === expectedTypes[i]), `${bp.id} 题型顺序应为 5 填空 + 5 单选 + 2 不定项 + 5 大题`);
    for (const [type, count] of Object.entries(format)) {
      check(paper.filter(q => q.type === type).length === count, `${bp.id} 应有 ${count} 道 ${type}`);
    }
  }

  // Use exactly the bundled renderer. A balanced dollar count alone misses broken TeX.
  const css = read(vendor + 'katex.min.css');
  const fonts = [...css.matchAll(/url\((fonts\/[^)]+\.woff2)\)/g)].map(m => m[1]);
  check(fonts.length > 0, 'KaTeX CSS 未引用 woff2 字体');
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
  console.log(`代数与几何 · ${chapters.length} 章 / ${points.size} 考点 / 权重 ${weight.toFixed(1)}% / 6 个图解`);
  console.log(`${questions.length} 题 · 2013–2021 历年期末真题 ${pastFinals} 题 / 管炜速通与早年真题 ${express.length} 题 / 分卷补充 ${extraFinals} 题`);
  console.log(`速查 · ${playIds.size} 条速通套路 / ${knowledge.cheatsheet.formulas.length} 条公式 / ${knowledge.cheatsheet.pitfalls.length} 条避坑提示`);
  console.log('2022–2025 四套期末原卷各 17 题（5 + 5 + 2 + 5）');
  console.log(`KaTeX ${katex.version} · ${formulas} 段公式 / ${fonts.length} 个本地字体`);
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try {
    validateLinearAlgebra();
    console.log('线性代数数据校验通过');
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
