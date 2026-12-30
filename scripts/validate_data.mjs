import { readFileSync } from 'node:fs';
import { validateLinearAlgebra } from './validate_linear_algebra.mjs';

const diagrams = new Set([
  'dfs_bfs_tree', 'astar_graph', 'forward_chaining', 'knn_1d', 'kmeans_1d',
  'von_neumann', 'greedy_intervals', 'conv_2x2', 'lenet_arch', 'overfitting_curve',
  'logic_gate_circuit', 'mlp_forward_graph',
]);
const mocks = ['mock_1', 'mock_2', 'mock_3'];
const sources = ['official_sample', 'class_quiz', 'pdf_exercise', 'pdf_selftest', 'past_exam', 'expanded', ...mocks, 'review_bank'];
const categories = ['choice', 'short', 'coding', 'comprehensive'];
const nonempty = value => typeof value === 'string' && value.trim().length > 0;
const errors = [];
function check(condition, context) {
  if (!condition) errors.push(context);
}
function read(path) {
  try {
    return JSON.parse(readFileSync(new URL('../' + path, import.meta.url), 'utf8'));
  } catch (error) {
    throw new Error(path + ' — ' + error.message);
  }
}
function index(items, label) {
  const map = new Map();
  if (!Array.isArray(items) || !items.length) throw new Error(label + ' 应为非空数组');
  for (const item of items) {
    if (!nonempty(item?.id) || map.has(item.id)) throw new Error(label + ' 缺失或重复 ID ' + item?.id);
    map.set(item.id, item);
  }
  return map;
}
function checkDiagram(item) {
  if ('diagramId' in item) check(diagrams.has(item.diagramId), item.id + ' 未知图解 ' + item.diagramId);
}

function checkProse(value, path) {
  if (typeof value === 'string') {
    // Inline Python expressions such as `x**2` are valid.
    check(!value.replace(/`[^`\n]*`/g, '').includes('**'), path + ' 含 Markdown 粗体标记');
  } else if (value && typeof value === 'object') {
    for (const [key, part] of Object.entries(value)) checkProse(part, path + '.' + key);
  }
}

function validateChoices(q) {
  if (!Array.isArray(q.options) || q.options.length < 2 ||
      !q.options.every(o => nonempty(o?.key) && nonempty(o.text))) {
    errors.push(q.id + ' 选项缺失或格式错误');
    return;
  }
  const keys = new Set(q.options.map(o => o.key));
  check(keys.size === q.options.length, q.id + ' 选项 key 重复');
  if (q.type === 'single_choice') {
    check(keys.has(q.answer), q.id + ' 单选答案不在选项中');
  } else {
    check(Array.isArray(q.answer) && q.answer.length > 0 &&
      new Set(q.answer).size === q.answer.length &&
      q.answer.every(key => nonempty(key) && keys.has(key)), q.id + ' 多选答案须为非空、不重复的选项 key 数组');
  }
}

function validate(course) {
  if (course.id === 'linear-algebra') return validateLinearAlgebra();
  const dir = course.path + 'data/';
  const knowledge = read(dir + 'knowledge.json');
  const bank = read(dir + 'questions.json');
  check(knowledge.courseId === course.id && bank.courseId === course.id, course.id + ' 课程 ID 不一致');
  const questions = index(bank.questions, 'questions');
  const chapters = new Set();
  const excludedChapters = new Set();
  const points = index(knowledge.chapters.flatMap(ch => {
    check(Number.isInteger(ch.id) && !chapters.has(ch.id), '章节 ID 异常 ' + ch.id);
    chapters.add(ch.id);
    if (ch.excludedFromExam) excludedChapters.add(ch.id);
    return ch.points.map(point => ({ ...point, chapterId: ch.id, excludedFromExam: !!ch.excludedFromExam }));
  }), 'points');

  let weightSum = 0;
  let excludedPointCount = 0;
  for (const point of points.values()) {
    checkDiagram(point);
    checkProse(point, point.id);
    if (!point.excludedFromExam) {
      check(nonempty(point.intuition) && Array.isArray(point.summary) &&
        point.summary.length && point.summary.every(nonempty), point.id + ' 缺少直观讲解或要点');
      const terms = point.glossary;
      check(Array.isArray(terms) && terms.length >= 3 && terms.length <= 6 &&
        terms.every(entry => nonempty(entry?.term) && nonempty(entry.explain)) &&
        new Set(terms.map(entry => entry.term.trim())).size === terms.length,
        point.id + ' glossary 应含 3–6 个不同的非空术语及解释');
    }
    const validWeight = typeof point.examWeight === 'number' && Number.isFinite(point.examWeight) &&
      (point.excludedFromExam ? point.examWeight === 0 : point.examWeight > 0);
    check(validWeight, point.id + (point.excludedFromExam ? ' 不考知识点 examWeight 应为 0' : ' examWeight 应为正数'));
    check(nonempty(point.weightReason), point.id + ' 缺少 weightReason');
    if (point.excludedFromExam) excludedPointCount++;
    else if (validWeight) weightSum += point.examWeight;
    const ids = point.relatedQuestionIds;
    if (!Array.isArray(ids)) throw new Error(point.id + ' 缺少关联题目数组');
    check(ids.length >= 2 && new Set(ids).size === ids.length, point.id + ' 关联题目不足或重复');
    for (const id of ids) {
      check(questions.get(id)?.knowledgePointId === point.id, point.id + ' 关联题不存在或不匹配 ' + id);
    }
  }
  check(Math.abs(weightSum - 100) < 0.01, course.id + ' 必考考频权重之和应为 100%，当前为 ' + weightSum.toFixed(1) + '%');
  for (const id of knowledge.cheatsheet.selfTestIds) check(questions.has(id), '未知自测题 ' + id);

  const counts = Object.fromEntries(sources.map(source => [source, 0]));
  const sections = Object.fromEntries(categories.map(name => [name, 0]));
  let tutorials = 0;
  for (const q of questions.values()) {
    checkDiagram(q);
    const point = points.get(q.knowledgePointId);
    check(point && point.chapterId === q.chapterId && point.relatedQuestionIds.includes(q.id),
      q.id + ' 知识点、章节或反向关联错误');
    check(nonempty(q.prompt) && nonempty(q.explanation), q.id + ' 缺少题干或解析');
    if (sources.includes(q.source)) counts[q.source]++;
    else errors.push(q.id + ' 未知来源 ' + q.source);
    if (mocks.includes(q.source) || q.source === 'review_bank') {
      check(!excludedChapters.has(q.chapterId), q.id + ' 模拟题/复习题库不能归入不考章节');
    }
    if ('optionalSkip' in q) {
      check(typeof q.optionalSkip === 'boolean', q.id + ' optionalSkip 应为布尔值');
      if (q.optionalSkip) check(nonempty(q.optionalNote), q.id + ' 标记 optionalSkip 时应提供 optionalNote');
    }
    if (categories.includes(q.examCategory)) sections[q.examCategory]++;
    else errors.push(q.id + ' 未知考试板块 examCategory ' + q.examCategory);
    switch (q.type) {
      case 'single_choice':
      case 'multi_choice':
        validateChoices(q);
        break;
      case 'true_false':
        check(typeof q.answer === 'boolean', q.id + ' 判断答案应为布尔值');
        break;
      case 'fill_blank':
        check(nonempty(q.answer) && Array.isArray(q.acceptedAnswers) &&
          q.acceptedAnswers.length && q.acceptedAnswers.every(nonempty), q.id + ' 填空答案错误');
        break;
      case 'short_answer':
        check(nonempty(q.answer), q.id + ' 缺少参考答案');
        break;
      default:
        errors.push(q.id + ' 未知题型 ' + q.type);
    }
    if ('pythonTutorial' in q) {
      tutorials++;
      const t = q.pythonTutorial;
      check(t && [t.title, t.goal, t.code, t.keyTakeaway].every(nonempty) &&
        Array.isArray(t.trace) && t.trace.length && t.trace.every(nonempty), q.id + ' Python 教程不完整');
    }
  }
  const pdf = counts.pdf_exercise + counts.pdf_selftest;
  const examQuestionCount = [...questions.values()].filter(q => !excludedChapters.has(q.chapterId)).length;
  console.log(course.title + ' · ' + chapters.size + ' 章（不考 ' + excludedChapters.size + ' 章）· ' +
    points.size + ' 个知识点（必考 ' + (points.size - excludedPointCount) + '，不考 ' + excludedPointCount + '）· 总题数 ' +
    questions.size + '（必考 ' + examQuestionCount + '）· 必考权重合计 ' + weightSum.toFixed(1) + '%');
  console.log('2025真题 ' + counts.official_sample + ' · 课堂原题 ' + counts.class_quiz + ' · 复习题库 ' + counts.review_bank);
  console.log(mocks.map((key,i) => '模拟卷' + '一二三'[i] + ' ' + counts[key]).join(' · '));
  console.log('PDF 原题 ' + pdf + '（练习 ' + counts.pdf_exercise + '，自测 ' + counts.pdf_selftest +
    '）· 2026 深圳真题 ' + counts.past_exam + ' · 扩展题 ' + counts.expanded + ' · Python 教程 ' + tutorials);
  console.log('选择题 ' + sections.choice + ' · 简答题 ' + sections.short +
    ' · 编程题 ' + sections.coding + ' · 综合/AI ' + sections.comprehensive);
  if (course.id === 'computational-thinking-ai') {
    check(chapters.size === 14 && [...chapters].every(id => id >= 1 && id <= 14), 'V3 应包含第 1–14 章');
    check(excludedChapters.size === 3 && excludedChapters.has(4) && excludedChapters.has(8) && excludedChapters.has(12),
      'V3.4 仅第 4、8、12 章不考');
    check(points.size === 41 && excludedPointCount === 9, 'V3.4 应有 41 个知识点，其中必考 32 个');
    check(questions.size === 507 && examQuestionCount === 476, 'V3.4 应有 507 道题，其中必考 476 道');
    check(counts.review_bank === 258, '复习题库应有 258 题');
    for (const key of mocks) {
      const paper = bank.questions.filter(q => q.source === key);
      check(paper.length === 24, key + ' 应有 24 题');
      for (const [section, count] of Object.entries({ choice:15, short:4, coding:3, comprehensive:2 })) {
        check(paper.filter(q => q.examCategory === section).length === count,
          key + ' 的 ' + section + ' 应有 ' + count + ' 题');
      }
    }
    check(counts.official_sample === 24 && counts.class_quiz === 39 && pdf === 40 &&
      counts.past_exam === 3 && counts.expanded === 71, 'V3.2 各来源题量与规范不符');
  }
}

try {
  const courses = index(read('courses.json').courses, 'courses');
  for (const course of courses.values()) {
    try { validate(course); }
    catch (error) { errors.push(course.id + ' — ' + error.message); }
  }
} catch (error) {
  errors.push(error.message);
}
if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else console.log('数据校验通过');
