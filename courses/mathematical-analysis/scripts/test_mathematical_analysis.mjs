import { solveMeanValue } from '../visuals.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  correct, normalize, practiceIds, priority, makePaper, freshProgress, readProgress,
  matchesPractice, questionPreview, questionStatus, restoreExam, gradeExam, splitPaper,
} from '../study.js';

const load = name => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url)));
const { questions } = load('questions');
const { chapters, examFormat, cheatsheet } = load('knowledge');
const { breakdown } = examFormat;
const { examBlueprints } = cheatsheet;
const points = chapters.flatMap(c => c.points);
const byId = new Map(questions.map(q => [q.id,q]));
const draw = bp => makePaper(bp,questions,points,breakdown);
const read = state => readProgress(state,byId,cheatsheet,breakdown);
const resume = data => restoreExam(data,byId,cheatsheet,breakdown);

test('四种中值定理预设覆盖全部滑块区间，ξ 严格在内部且切线斜率等于割线斜率', () => {
  for (let mode=0; mode<4; mode++) {
    for (let l=-16; l<=18; l++) {
      for (let r=l+2; r<=24; r++) {
        const a = l/10, b = r/10;
        const { f,d,xi } = solveMeanValue(mode,a,b);
        assert.ok(a<xi && xi<b);
        assert.ok(Math.abs(d(xi)-(f(b)-f(a))/(b-a))<1e-10);
      }
    }
  }
});

test('填空兼容全角、负号、π 和乘号，选择题要求完全匹配，大题仅自评', () => {
  assert.equal(normalize(' $ Ａ ，Ｂ；Ｃ $ '),'a,b,c');
  assert.equal(normalize('＄−２＊ＰＩ（ｘ）＄'),normalize('$$-2\\pi(x)$$'));
  assert.equal(normalize('2×π'),normalize('2*pi'));
  assert.notEqual(normalize('2*3'),normalize('23'));
  for (const q of questions) {
    assert.equal(correct(q,undefined),false,q.id);
    if (q.type === 'fill_blank') {
      for (const answer of q.acceptedAnswers) assert.ok(correct(q,answer),q.id);
      assert.ok(!correct(q,' '));
    } else if (q.type === 'multi_choice') {
      assert.ok(correct(q,[...q.answer].reverse()));
      assert.ok(!correct(q,q.answer.slice(1)));
      assert.ok(!correct(q,[...q.answer,q.answer[0]]));
    } else if (q.type === 'single_choice') {
      assert.ok(correct(q,q.answer));
      assert.ok(!correct(q,q.options.find(o => o.key !== q.answer).key));
    } else {
      assert.equal(q.type,'short_answer');
      assert.equal(correct(q,q.answer),false);
    }
  }
});

test('主考点唯一，补充关联按题号去重，跨考点共享掌握进度', () => {
  assert.deepEqual(points.flatMap(p => p.relatedQuestionIds).sort(), [...byId.keys()].sort());
  for (const p of points) {
    const ids = practiceIds(p);
    assert.equal(ids.length,new Set(ids).size,p.id);
    assert.ok(ids.every(id => byId.has(id)),p.id);
  }
  const id = points.find(p => p.supplementaryQuestionIds?.length)?.supplementaryQuestionIds[0] ?? questions[0].id;
  const primary = points.find(p => p.relatedQuestionIds.includes(id));
  const second = points.find(p => p!==primary && practiceIds(p).includes(id)) ?? points.find(p => p!==primary);
  const other = { ...second, supplementaryQuestionIds:[id,id] };
  assert.equal(practiceIds(other).filter(key => key===id).length,1);
  const state = freshProgress();
  state.mastered.push(id);
  for (const p of priority([primary,other],state)) assert.equal(p.mastered,1);
  assert.deepEqual(state.mastered,[id]);
});

test('微积分公式预览保留符号和函数名，无换行、定界符和 TeX 标记', () => {
  for (const q of questions) {
    const preview = questionPreview(q);
    assert.ok(preview.trim().length,q.id);
    assert.doesNotMatch(preview,/[\n\r$\\{}&]/,q.id);
  }
  const preview = questionPreview({prompt:String.raw`$\lim_{x\to\infty}\int \sin x\mathrm{d}x \le \sum \arctan x \ne \ln x$`});
  for (const symbol of ['lim','→','∞','∫','sin','dx','≤','∑','arctan','≠','ln']) assert.ok(preview.includes(symbol),preview);
  assert.doesNotMatch(preview,/mathrm|[\n\r$\\{}&]/);
});

test('三星筛选叠加章节、题型、来源、考点、掌握和错题状态', () => {
  const state = freshProgress();
  const pick = (filters,ids) => questions.filter(q => matchesPractice(q,filters,state,ids));
  assert.deepEqual(pick({hardOnly:true}),questions.filter(q => q.difficulty===3));
  const q = questions.find(q => q.difficulty===3) ?? questions[0];
  const filter = { source:q.source, chapter:String(q.chapterId), type:q.type, hardOnly:q.difficulty===3 };
  const ids = new Set([q.id]);
  assert.deepEqual(pick(filter,ids),[q]);
  for (const key of ['source','chapter','type']) assert.deepEqual(pick({...filter,[key]:'absent'},ids),[]);
  assert.equal(questionStatus(q.id,state),'new');
  state.wrong[q.id] = 2;
  assert.equal(questionStatus(q.id,state),'wrong');
  assert.deepEqual(pick({...filter,wrongOnly:true}),[q]);
  delete state.wrong[q.id];
  state.mastered.push(q.id);
  assert.equal(questionStatus(q.id,state),'mastered');
  assert.deepEqual(pick({...filter,newOnly:true},ids),[]);
  assert.deepEqual(pick({...filter,wrongOnly:true}),[]);
});

test('固定卷保留原卷次序，随机卷连续 100 次分题型无放回覆盖 6 章', () => {
  const fixed = examBlueprints.filter(b => b.source!=='random_15');
  assert.ok(fixed.length);
  for (const bp of fixed) {
    const ids = draw(bp).map(q => q.id);
    assert.deepEqual(ids,bp.questionIds,bp.id);
    assert.equal(new Set(ids).size,ids.length);
  }
  const random = examBlueprints.find(b => b.source==='random_15');
  assert.ok(random);
  for (let i=0; i<100; i++) {
    const paper = draw(random);
    assert.equal(paper.length,15);
    assert.equal(new Set(paper.map(q => q.id)).size,15);
    assert.equal(new Set(paper.map(q => q.chapterId)).size,6);
    assert.deepEqual(paper.map(q => q.type),breakdown.flatMap(b => Array(b.count).fill(b.type)));
  }
});

test('优先度随掌握和错题变化，空考点不产生 NaN，非法备份被拒绝', () => {
  const state = freshProgress();
  const p = points.find(p => p.relatedQuestionIds.length);
  const id = p.relatedQuestionIds[0];
  const score = () => priority([p],state)[0].score;
  assert.equal(score(),p.examWeight);
  state.wrong[id] = 3;
  assert.equal(score(),p.examWeight*1.35);
  assert.deepEqual(read(state),state);
  state.mastered = practiceIds(p);
  assert.throws(() => read(state));
  state.wrong = {};
  assert.equal(score(),p.examWeight*.25);
  assert.throws(() => read({...state,wrong:{absent:1}}));
  const [empty] = priority([{...p,relatedQuestionIds:[],supplementaryQuestionIds:[]}],state);
  assert.equal(empty.score,0);
  assert.equal(+empty.share,0);
});

test('逐卷校验断点、客观题分母、按原序自评及历史成绩', () => {
  for (const bp of examBlueprints) {
    const paper = draw(bp);
    const ids = paper.map(q => q.id);
    const objective = paper.filter(q => q.type!=='short_answer');
    const big = paper.filter(q => q.type==='short_answer');
    assert.deepEqual(splitPaper(ids,byId),{objective:objective.map(q => q.id),big:big.map(q => q.id)});
    const answers = Object.fromEntries(paper.map(q => [q.id,q.acceptedAnswers?.[0] ?? q.answer]));
    const exam = { id:bp.id, ids, answers, at:ids.length-1, spent:1000, start:null, untimed:false };
    assert.deepEqual(resume(exam)?.ids,ids,bp.id);
    assert.equal(resume({...exam,ids:ids.slice(1),at:0}),null);
    assert.equal(resume({...exam,at:ids.length}),null);
    assert.equal(resume({...exam,answers:{absent:'A'}}),null);
    if (ids.length>1) assert.equal(resume({...exam,ids:[...ids].reverse()}),null);
    const result = gradeExam(exam,byId,12);
    assert.equal(result.score,objective.length);
    assert.equal(result.objectiveTotal,objective.length);
    assert.deepEqual(result.ratings,Array(big.length).fill(null));
    const history = overrides => read({...freshProgress(),mockHistory:[{...result,...overrides}]});
    assert.deepEqual(history({}).mockHistory,[result]);
    assert.throws(() => history({objectiveTotal:objective.length+1}));
    assert.throws(() => history({score:objective.length+1}));
    assert.throws(() => history({ratings:[...result.ratings,null]}));
    if (big.length) assert.throws(() => history({ratings:Array(big.length).fill(3)}));
  }
});

