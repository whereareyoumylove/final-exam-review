# 代数与几何（线性代数）

[在线复习](https://whereareyoumylove.github.io/final-exam-review/courses/linear-algebra/) · [返回仓库首页](../../README.md)

共 7 章、24 个考点、473 道去重真题，包含 2022–2025 四套期末原卷、17 题模考和 6 个交互图解。

- [知识点与速查](./data/knowledge.json) · [题库与解析](./data/questions.json)
- [课程页面](./index.html) · [练习与组卷](./study.js) · [交互图解](./visuals.js) · [离线公式](./vendor/katex/) · [离线缓存](./sw.js)
- [开发规范](./docs/SPEC.md) · [校验脚本](./scripts/validate_data.mjs) · [专项测试](./scripts/test_linear_algebra.mjs) · [交接记录](./HANDOFF.md)

在本目录运行以下命令，可单独校验线代数据并测试练习和模考逻辑。

```sh
node scripts/validate_data.mjs
node --test scripts/test_linear_algebra.mjs
```
