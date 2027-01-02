# 代数与几何（线性代数）

[在线复习](https://whereareyoumylove.github.io/final-exam-review/courses/linear-algebra/) · [返回仓库首页](../../README.md)

根据 35 份资料整理，共 7 章、24 个考点、650 道去重真题，其中三星难题 131 道。支持 2022–2025 四套期末原卷、随机 17 题模考和 6 个交互图解。

2027-01-02 更新，离线缓存升级至 `v5`。在「全部来源」中选择「管炜速通与早年真题」可练习新增的 38 题。课件涵盖 2010–2012 年早年真题，去重后收录 2010、2011 年真题 29 道，其他年份真题 5 道，速通例题 4 道。原有 612 题保留题号、顺序和学习进度，详见[去重记录](./HANDOFF.md)。

「知识点」在 18 个考点中补充了 34 条要点、二级结论和易错提醒。「速查」可按备考优先级查看 11 条题型套路，展开后可查看步骤、避坑提示，或直接进入对应考点专刷。全局搜索支持检索套路。速查页现有 21 条公式、15 条避坑自查和 4 步冲刺路线。

- [知识点与速查](./data/knowledge.json) · [题库与解析](./data/questions.json)
- [课程页面](./index.html) · [练习与组卷](./study.js) · [交互图解](./visuals.js) · [离线公式](./vendor/katex/) · [离线缓存](./sw.js)
- [开发规范](./docs/SPEC.md) · [校验脚本](./scripts/validate_data.mjs) · [专项测试](./scripts/test_linear_algebra.mjs) · [交接记录](./HANDOFF.md)

在本目录运行以下命令，可单独校验线代数据并测试练习和模考逻辑。

```sh
node scripts/validate_data.mjs
node --test scripts/test_linear_algebra.mjs
```
