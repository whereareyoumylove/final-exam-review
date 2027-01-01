# 代数与几何（线性代数）

[在线复习](https://whereareyoumylove.github.io/final-exam-review/courses/linear-algebra/) · [返回仓库首页](../../README.md)

根据 34 份资料整理，共 7 章、24 个考点、612 道去重真题，其中三星难题 124 道。支持 2022–2025 四套期末原卷、随机 17 题模考和 6 个交互图解。

2027-01-01 更新了本部期末 X 卷，离线缓存升级至 `v4`。在「全部来源」中选择「2013–2021 历年期末真题」可练习新增的 136 题。2023 年 X 卷补录的 3 题归入「期末分卷补充真题」，该来源现有 12 题。

本次从 `13-24本部线代X期末.pdf` 整理出 142 道候选题，其中 2013 年 2 题、2018 年 1 题已收录在习题课中，沿用原题号及学习进度。本次净增 139 题，详见[去重记录](./HANDOFF.md)。

- [知识点与速查](./data/knowledge.json) · [题库与解析](./data/questions.json)
- [课程页面](./index.html) · [练习与组卷](./study.js) · [交互图解](./visuals.js) · [离线公式](./vendor/katex/) · [离线缓存](./sw.js)
- [开发规范](./docs/SPEC.md) · [校验脚本](./scripts/validate_data.mjs) · [专项测试](./scripts/test_linear_algebra.mjs) · [交接记录](./HANDOFF.md)

在本目录运行以下命令，可单独校验线代数据并测试练习和模考逻辑。

```sh
node scripts/validate_data.mjs
node --test scripts/test_linear_algebra.mjs
```
