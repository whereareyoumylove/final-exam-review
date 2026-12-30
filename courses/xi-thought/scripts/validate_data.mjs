import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const dataDir = join(__dirname, '..', 'data');

const itemsData = JSON.parse(readFileSync(join(dataDir, 'items65.json'), 'utf8'));
const qData = JSON.parse(readFileSync(join(dataDir, 'questions.json'), 'utf8'));

if (!Array.isArray(itemsData.items) || itemsData.items.length !== 65) {
  throw new Error(`items65.json 必须包含恰好 65 条，当前为 ${itemsData.items?.length}`);
}

const validQuestionIds = new Set();
for (const q of qData.questions || []) {
  if (!q.id || validQuestionIds.has(q.id)) {
    throw new Error(`questions.json 存在空 ID 或重复 ID: ${q.id}`);
  }
  validQuestionIds.add(q.id);
}

if (qData.total !== validQuestionIds.size) {
  throw new Error(`questions.json total(${qData.total}) 与实际题目数(${validQuestionIds.size}) 不一致`);
}

const seenIds = new Set();
const seenNums = new Set();
for (let i = 0; i < itemsData.items.length; i++) {
  const it = itemsData.items[i];
  if (it.num !== i + 1) {
    throw new Error(`条目序号不连续：期望 ${i + 1}，实际 ${it.num}`);
  }
  if (!it.id || seenIds.has(it.id)) throw new Error(`条目 ID 无效或重复: ${it.id}`);
  if (seenNums.has(it.num)) throw new Error(`条目编号重复: ${it.num}`);
  seenIds.add(it.id);
  seenNums.add(it.num);
  if (!it.title || !Array.isArray(it.points) || !it.points.length) {
    throw new Error(`条目 #${it.num} 缺少标题或背诵要点`);
  }
  if (it.tier !== 'focus' && it.tier !== 'secondary') {
    throw new Error(`条目 #${it.num} tier 非法: ${it.tier}`);
  }
  for (const rid of it.relatedIds || []) {
    if (!validQuestionIds.has(rid)) {
      throw new Error(`条目 #${it.num} 关联题目 ID 不存在于 questions.json: ${rid}`);
    }
  }
}

for (const q of qData.questions) {
  if (!Array.isArray(q.itemNums) || !q.itemNums.length) {
    throw new Error(`题目 ${q.id} 未关联任何条目`);
  }
  for (const num of q.itemNums) {
    if (!seenNums.has(num)) {
      throw new Error(`题目 ${q.id} 关联了不存在的条目编号: ${num}`);
    }
  }
}

const focusCount = itemsData.items.filter(x => x.tier === 'focus').length;
const secondaryCount = itemsData.items.filter(x => x.tier === 'secondary').length;
if (focusCount !== 41 || secondaryCount !== 24) {
  throw new Error(`分层统计异常：focus=${focusCount}（应为41）, secondary=${secondaryCount}（应为24）`);
}

console.log(`xi-thought 校验通过：${itemsData.items.length} 条（重点 ${focusCount} + 次重点 ${secondaryCount}），关联题目 ${qData.total} 道`);
