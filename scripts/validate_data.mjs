import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Only the registry and the course directory convention are shared.
const root = new URL('../', import.meta.url);
try {
  const { courses } = JSON.parse(readFileSync(new URL('courses.json', root), 'utf8'));
  if (!Array.isArray(courses) || !courses.length) throw new Error('课程注册表为空或格式错误');
  const courseDir = fileURLToPath(new URL('courses/', root));
  const dirs = new Set(readdirSync(courseDir, { withFileTypes: true })
    .filter(entry => entry.isDirectory()).map(entry => entry.name));
  const keys = new Set();
  for (const { id, path, storageKey } of courses) {
    if (!dirs.delete(id) || path !== './courses/' + id + '/') {
      throw new Error('课程目录缺失、重复或路径错误 ' + id);
    }
    if (typeof storageKey !== 'string' || !storageKey.trim() || keys.has(storageKey)) {
      throw new Error('学习进度键为空或重复 ' + id);
    }
    keys.add(storageKey);
  }
  if (dirs.size) throw new Error('课程目录未注册 ' + [...dirs].join('、'));

  for (const course of courses) {
    const script = join(courseDir, course.id, 'scripts', 'validate_data.mjs');
    const result = spawnSync(process.execPath, [script], { stdio: 'inherit' });
    if (result.error) throw result.error;
    if (result.status !== 0) {
      console.error(course.id + ' 校验失败');
      process.exitCode = 1;
    }
  }
  if (!process.exitCode) console.log('全部课程数据校验通过');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
