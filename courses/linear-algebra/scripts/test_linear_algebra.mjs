import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  correct, normalize, practiceIds, priority, makePaper, freshProgress, readProgress,
  matchesPractice, questionPreview, questionStatus,
} from '../study.js';

const load = name => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url)));
const { questions } = load('questions');
const { chapters, examFormat, cheatsheet, roadmap } = load('knowledge');
const points = chapters.flatMap(c => c.points);
const byId = new Map(questions.map(q => [q.id,q]));

test('接受全角及带定界符的填空，选择题必须集合相同', () => {
  assert.equal(normalize(' $ Ａ ，Ｂ；Ｃ $ '),'a,b,c');
  assert.equal(correct(questions[0],'　＄－１２＄ '),true);
  for (const q of questions) {
    assert.equal(correct(q,undefined),false);
    if (q.type === 'fill_blank') {
      for (const answer of q.acceptedAnswers) assert.ok(correct(q,answer),q.id);
    } else if (q.type === 'multi_choice') {
      assert.ok(correct(q,[...q.answer].reverse()));
      assert.ok(!correct(q,q.answer.slice(1)));
      assert.ok(!correct(q,[...q.answer,'Z']));
    } else if (q.type === 'single_choice') assert.ok(correct(q,q.answer));
  }
});

test('原卷的矩阵相等和讲义修订版的秩相等分别判分，回忆卷不补缺失选项', () => {
  const original = byId.get('la-mid-069');
  const revision = byId.get('la-les-128');
  assert.ok(correct(original,'无解'));
  assert.ok(!correct(original,'-2'));
  assert.ok(correct(revision,'-2'));
  assert.ok(!correct(revision,'无解'));
  const recalled = byId.get('la-mid-046');
  assert.deepEqual(recalled.options.map(o => o.key),['A','B','D']);
  assert.ok(correct(recalled,['D']));
});

test('历年期末与补录 X 卷可按来源筛选，填空和单选独立判分', () => {
  const state = freshProgress();
  const from = source => questions.filter(q => matchesPractice(q,{source},state));
  const past = from('final_2013_2021');
  assert.equal(past.length,136);
  assert.ok(past.every(q => /^la-f(1[3-9]|2[01])-/.test(q.id)));
  assert.deepEqual(from('final_extra').slice(-3).map(q => q.id),['la-fx-010','la-fx-011','la-fx-012']);
  for (const [duplicate,original] of [
    ['la-f13-006','la-les-218'], ['la-f13-011','la-les-070'], ['la-f18-013','la-wk-028'],
  ]) {
    assert.ok(!byId.has(duplicate) && byId.has(original),duplicate);
  }
  for (const [id,right,wrong] of [
    ['la-f13-003','27/2','27'], ['la-f13-007','A','B'],
    ['la-f17-001','4(a+b)','4a+b'], ['la-f17-006','C','A'],
    ['la-f21-003','−5','5'], ['la-f21-010','D','C'],
    ['la-fx-010','＄１２＄','9'], ['la-fx-011','B','C'], ['la-fx-012','A','B'],
  ]) {
    assert.ok(correct(byId.get(id),right),id);
    assert.ok(!correct(byId.get(id),wrong),id);
  }
});

test('管炜速通按原顺序追加 38 题，来源筛选与三类客观题判分正确', () => {
  const state = freshProgress();
  const express = questions.filter(q => matchesPractice(q,{source:'guanwei_express'},state));
  assert.equal(express.length,38);
  assert.deepEqual(express,questions.slice(612));
  assert.deepEqual(express.map(q => q.id),Array.from({length:38},(_,i) => 'la-gw-'+String(i+1).padStart(3,'0')));
  assert.match(byId.get('la-gw-016').prompt,/三个平面/);
  for (const [id,right,wrong] of [
    ['la-gw-001','(4I-A)/3','(4I+A)/3'], ['la-gw-016','B','D'],
    ['la-gw-022','４，３','3,4'], ['la-gw-025','D','C'], ['la-gw-026','单叶双曲面','双叶双曲面'],
    ['la-gw-035',['D','A','C'],['A','D']],
  ]) {
    assert.ok(correct(byId.get(id),right),id);
    assert.ok(!correct(byId.get(id),wrong),id);
  }
});

test('速通套路能定位到对应章节的考点并发起专刷，旧避坑勾选仍可导入', () => {
  const chapterByPoint = new Map(chapters.flatMap(c => c.points.map(p => [p.id,c.id])));
  assert.equal(chapterByPoint.size,24);
  assert.equal(cheatsheet.expressPlaybook.length,11);
  for (const play of cheatsheet.expressPlaybook) {
    assert.equal(chapterByPoint.get(play.pointId),play.chapterId,play.id);
    const ids = practiceIds(points.find(p => p.id === play.pointId));
    assert.ok(ids.length && ids.every(id => byId.has(id)),play.id);
  }
  assert.equal(cheatsheet.formulas.length,21);
  assert.deepEqual(roadmap.map(r => r.step),[1,2,3,4]);
  assert.deepEqual(cheatsheet.pitfalls.map(p => p.id),Array.from({length:15},(_,i) => 'la-pit-'+(i+1)));
  const state = freshProgress();
  state.pitfallsChecked = ['la-pit-1','la-pit-9'];
  assert.deepEqual(readProgress(state,byId,cheatsheet),state);
});

test('全库每题只有一个主考点，综合题可跨考点练习并共享进度', () => {
  const primary = points.flatMap(p => p.relatedQuestionIds);
  assert.deepEqual(primary.sort(), [...byId.keys()].sort());
  for (const p of points) {
    const ids = practiceIds(p);
    assert.equal(new Set(ids).size,ids.length,p.id);
    assert.ok(ids.every(id => byId.has(id)),p.id);
  }
  assert.equal(byId.get('la-les-006').knowledgePointId,'kp-5-1');
  assert.equal(byId.get('la-mid-029').knowledgePointId,'kp-1-2');
  const quadratic = points.filter(p => p.id.startsWith('kp-6-'));
  const [standard,definite] = quadratic.map(practiceIds);
  assert.deepEqual([standard.length,definite.length],[21,34]);
  assert.equal(new Set([...standard,...definite]).size,52);
  assert.ok(['la-gw-026','la-gw-027','la-gw-036'].every(id => standard.includes(id)));
  assert.ok(['la-gw-024','la-gw-025','la-gw-036','la-gw-038'].every(id => definite.includes(id)));
  assert.ok(['la-f16-015','la-f17-014','la-f18-014'].every(id => standard.includes(id)));
  assert.ok(['la-f15-014','la-f16-014'].every(id => definite.includes(id)));
  assert.ok(standard.includes('la-wk-045') && standard.includes('la-wk-046') && standard.includes('la-f25-016'));
  assert.ok(definite.includes('la-f23-017') && definite.includes('la-f22-008') && definite.includes('la-f25-003'));
  const state = freshProgress();
  state.mastered.push('la-top-018');
  for (const p of priority(quadratic,state)) {
    const n = practiceIds(p).length;
    assert.equal(p.mastered,1);
    assert.equal(p.score,p.examWeight * (.25 + .75 * (1 - 1/n)));
  }
  assert.equal(state.mastered.length,1);
});

test('关联题预览为单行纯文本，相同的选择题题干可根据选项区分', () => {
  for (const q of questions) {
    const preview = questionPreview(q);
    assert.ok(preview.trim().length,q.id);
    assert.doesNotMatch(preview,/[\n\r$\\{}&]/,q.id);
  }
  const repeated = questions.filter(q => q.prompt === byId.get('la-mid-005').prompt);
  assert.equal(repeated.length,4);
  assert.equal(new Set(repeated.map(questionPreview)).size,repeated.length);
  assert.match(questionPreview(byId.get('la-top-018')),/x₁²/);
  assert.match(questionPreview(byId.get('la-f13-016')),/α₂,…,α_m/);
  assert.match(questionPreview(byId.get('la-f16-016')),/∀λ∈/);
  const fractions = questionPreview(byId.get('la-f21-003'));
  assert.ok(fractions.includes('4/(√18)') && fractions.includes('-2/3,-1/3,2/3'));
});

test('三星筛选可叠加来源、题型、章节、考点、掌握和错题状态', () => {
  const state = freshProgress();
  const pick = (filters,ids) => questions.filter(q => matchesPractice(q,filters,state,ids));
  const filter = {hardOnly:true};
  assert.equal(pick({}).length,650);
  assert.equal(pick(filter).length,131);
  assert.ok(pick(filter).every(q => q.difficulty === 3));
  assert.deepEqual(pick({...filter,type:'fill_blank'}).map(q => q.id),['la-f18-002','la-gw-006','la-gw-010']);
  const scope = {...filter,source:'final_2023',type:'short_answer',chapter:'6'};
  assert.deepEqual(pick(scope).map(q => q.id),['la-f23-016']);
  const ids = new Set(practiceIds(points.find(p => p.id === 'kp-6-2')));
  const id = 'la-f23-017';
  assert.equal(questionStatus(id,state),'new');
  state.wrong[id] = 2;
  assert.equal(questionStatus(id,state),'wrong');
  assert.deepEqual(pick({...filter,wrongOnly:true},ids).map(q => q.id),[id]);
  delete state.wrong[id];
  state.mastered.push(id);
  assert.equal(questionStatus(id,state),'mastered');
  assert.ok(!pick({...filter,newOnly:true},ids).some(q => q.id === id));
  assert.deepEqual(pick({...filter,wrongOnly:true},ids),[]);
});

test('四套原卷保持题序且 2022 卷零重复复用，智能卷按 5/5/2/5 无放回抽取并覆盖七章', () => {
  for (const bp of cheatsheet.examBlueprints) {
    const { source, questionIds } = bp;
    for (let i=0; i<(source === 'random_17' ? 100 : 1); i++) {
      const paper = makePaper(bp,questions,points,examFormat.breakdown);
      assert.equal(new Set(paper.map(q => q.id)).size,17);
      assert.deepEqual(paper.map(q => q.type),examFormat.breakdown.flatMap(b => Array(b.count).fill(b.type)));
      if (source === 'random_17') assert.equal(new Set(paper.map(q => q.chapterId)).size,7);
      else if (Array.isArray(questionIds)) assert.deepEqual(paper.map(q => q.id),questionIds);
      else assert.deepEqual(paper,questions.filter(q => q.source === source));
    }
  }
  const f22 = cheatsheet.examBlueprints.find(b => b.id === 'final_2022');
  assert.ok(f22.questionIds.includes('la-mid-075') && f22.questionIds.includes('la-wk-007'));
});

test('优先度随掌握和错题变化，非法备份不得覆盖进度', () => {
  const state = freshProgress();
  const p = points[0];
  const score = () => priority(points,state).find(item => item.id === p.id).score;
  assert.equal(score(),p.examWeight);
  state.wrong[p.relatedQuestionIds[0]] = 3;
  assert.equal(score(),p.examWeight*1.35);
  assert.deepEqual(readProgress(state,byId,cheatsheet),state);
  state.mastered = p.relatedQuestionIds;
  assert.throws(() => readProgress(state,byId,cheatsheet));
  state.wrong = {};
  assert.equal(score(),p.examWeight*.25);
  assert.throws(() => readProgress({...state,wrong:{absent:1}},byId,cheatsheet));
});
