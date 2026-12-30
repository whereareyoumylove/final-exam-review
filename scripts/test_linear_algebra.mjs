import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { correct, normalize, priority, makePaper, freshProgress, readProgress } from '../courses/linear-algebra/study.js';

const load = name => JSON.parse(readFileSync(new URL(`../courses/linear-algebra/data/${name}.json`, import.meta.url)));
const { questions } = load('questions');
const { chapters, examFormat, cheatsheet } = load('knowledge');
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

test('两套原卷保持题序，智能卷按 5/5/2/5 无放回抽取并覆盖七章', () => {
  for (const { source } of cheatsheet.examBlueprints) {
    for (let i=0; i<(source === 'random_17' ? 100 : 1); i++) {
      const paper = makePaper(source,questions,points,examFormat.breakdown);
      assert.equal(new Set(paper.map(q => q.id)).size,17);
      assert.deepEqual(paper.map(q => q.type),examFormat.breakdown.flatMap(b => Array(b.count).fill(b.type)));
      if (source === 'random_17') assert.equal(new Set(paper.map(q => q.chapterId)).size,7);
      else assert.deepEqual(paper,questions.filter(q => q.source === source));
    }
  }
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
