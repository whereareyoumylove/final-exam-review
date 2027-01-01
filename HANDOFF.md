# 期末复习 · 交接索引

2026-12-30 · `main` · `done` · Codex

## 课程交接

每门课的开发规范、校验脚本和交接记录都放在自己的目录。后续课程更新请写入对应的交接记录。

- [计算思维与人工智能](./courses/computational-thinking-ai/HANDOFF.md)
- [代数与几何（线性代数）](./courses/linear-algebra/HANDOFF.md)
- [习思想 65 条 · 划重点背诵台](./courses/xi-thought/HANDOFF.md)
- [数学分析（1） / 微积分（上）](./courses/mathematical-analysis/HANDOFF.md)

## 共用门户与部署

- GitHub Pages 从 `main` 根目录发布[期末复习门户](https://whereareyoumylove.github.io/final-exam-review/)。保留 `.nojekyll` 和相对路径。
- [课程注册表](./courses.json)记录各课程的入口与学习进度键。本次整理沿用 `6a37e34` 的页面、题库、网址、进度键和离线缓存配置。
- 在仓库根目录运行 `node scripts/validate_data.mjs`，检查注册表与目录是否对应，并逐门执行校验。进入任一课程目录运行相同命令，只检查该课程。
- 新增课程或功能前请阅读[协作规范](./AGENTS.md)。

## 目录整理验收

14 个 JS/MJS 文件均通过语法检查，独立校验和统一校验均通过，46 个本地文档链接有效。分别在内存中模拟单门课程题库损坏时，该课程和统一校验都返回非零退出码，另一门课仍能独立通过。
