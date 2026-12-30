import { readFileSync } from 'node:fs';
import { validateLinearAlgebra } from './validate_linear_algebra.mjs';

const diagrams = new Set([
  'dfs_bfs_tree', 'astar_graph', 'forward_chaining', 'knn_1d', 'kmeans_1d',
  'von_neumann', 'greedy_intervals', 'conv_2x2', 'lenet_arch', 'overfitting_curve',
]);
const sources = ['pdf_exercise', 'pdf_selftest', 'past_exam', 'expanded'];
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

function validate(course) {
  if (course.id === 'linear-algebra') return validateLinearAlgebra();
  const dir = course.path + 'data/';
  const knowledge = read(dir + 'knowledge.json');
  const bank = read(dir + 'questions.json');
  check(knowledge.courseId === course.id && bank.courseId === course.id, course.id + ' 课程 ID 不一致');
  const questions = index(bank.questions, 'questions');
  const chapters = new Set();
  const points = index(knowledge.chapters.flatMap(ch => {
    check(Number.isInteger(ch.id) && !chapters.has(ch.id), '章节 ID 异常 ' + ch.id);
    chapters.add(ch.id);
    return ch.points.map(point => ({ ...point, chapterId: ch.id }));
  }), 'points');

  for (const point of points.values()) {
    checkDiagram(point);
    const ids = point.relatedQuestionIds;
    if (!Array.isArray(ids)) throw new Error(point.id + ' 缺少关联题目数组');
    check(ids.length >= 2 && new Set(ids).size === ids.length, point.id + ' 关联题目不足或重复');
    for (const id of ids) {
      check(questions.get(id)?.knowledgePointId === point.id, point.id + ' 关联题不存在或不匹配 ' + id);
    }
  }
  for (const id of knowledge.cheatsheet.selfTestIds) check(questions.has(id), '未知自测题 ' + id);

  const counts = Object.fromEntries(sources.map(source => [source, 0]));
  let tutorials = 0;
  for (const q of questions.values()) {
    checkDiagram(q);
    const point = points.get(q.knowledgePointId);
    check(point && point.chapterId === q.chapterId && point.relatedQuestionIds.includes(q.id),
      q.id + ' 知识点、章节或反向关联错误');
    check(nonempty(q.prompt) && nonempty(q.explanation), q.id + ' 缺少题干或解析');
    if (sources.includes(q.source)) counts[q.source]++;
    else errors.push(q.id + ' 未知来源 ' + q.source);
    switch (q.type) {
      case 'single_choice':
        check(Array.isArray(q.options) && q.options.length >= 2 &&
          q.options.every(o => nonempty(o.key) && nonempty(o.text)) &&
          new Set(q.options.map(o => o.key)).size === q.options.length &&
          q.options.some(o => o.key === q.answer), q.id + ' 选项或答案错误');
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
  console.log(course.title + ' · ' + points.size + ' 个知识点 · 总题数 ' + questions.size);
  console.log('PDF 原题 ' + pdf + '（练习 ' + counts.pdf_exercise + '，自测 ' + counts.pdf_selftest +
    '）· 2026 深圳真题 ' + counts.past_exam + ' · 扩展题 ' + counts.expanded + ' · Python 教程 ' + tutorials);
  if (course.id === 'computational-thinking-ai') {
    check(pdf === 40 && counts.past_exam === 3, '首课 PDF 原题或深圳真题数量与规范不符');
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
