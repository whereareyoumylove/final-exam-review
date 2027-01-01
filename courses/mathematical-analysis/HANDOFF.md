# 数学分析（1） / 微积分（上） · 交接记录

[课程首页](https://whereareyoumylove.github.io/final-exam-review/courses/mathematical-analysis/) · [开发规范](./docs/SPEC.md) · [数据校验](./scripts/validate_data.mjs) · [仓库交接索引](../../HANDOFF.md)

## 当前状态

2027-01-01 · `main` · `done` · Antigravity × Codex

已完成首版《数学分析（1） / 微积分（上）》课程网站建设与全量验收，共 **6 章、24 个考点、269 道 100% 零重复本校原卷真题与官方模拟题**，覆盖 **15 套原卷蓝图 + 1 套智能按考频随机 15 题期末模考**。
学习进度键为 `fer_v1_mathematical-analysis`，离线缓存前缀 `fer-ma-`（版本 `v1`），内置离线 KaTeX `v0.19.5`（含 20 个 `.woff2` 字体）。

### 资料来源与去重合并明细
1. **知识图谱与速查**：融合《高等数学微积分上公式手册副本.pdf》（32 页，6 大专题公式）与《微积分A期中考点系统复习手册_2023-2025.pdf》（15 页，高频反例、泰勒表、避坑十问），落盘至 `data/knowledge.json`。
2. **15 套原卷与去重统计（原始 276 题 → 合并 7 处跨卷完全同题 → 净入库 269 题）**：
   - `final_2025`：2025 秋一校三区期末（核心数分 1 原卷 15 题 + 微积分 B/C/D 第 3 题分卷拓展 3 题）。
   - `final_test`：微积分期末测试卷（20 题完整综合卷，全题经 Python 验算）。
   - `mid_2025` / `mid_2024` / `mid_2023`：2025 威海期中（15 题，含不定项）、2024 秋期中（13 题）、2023 秋期中（13 题，无答案卷全题 Python 验算）。
   - `mock_book`：《微积分同步辅导习题集（上）》期末模拟一（25 题）、模拟二（25 题）、模拟三（21 题）；其中 6 道与期末测试卷/2019/2020 真题完全重复的题目已零重复合并并在 `examBlueprints.questionIds` 中精确复用。
   - `hitwh_2021` / `hitwh_2020` / `hitwh_2019`：哈工大（威海）2019 测试一～三、2020 测试一～二、2021 测试一～二共 7 套真题；2019 测试三填空#5 与 2020 测试二填空#9（$y=\sin x$ 绕 $x$ 轴旋转体体积）已合并并在蓝图复用。
   - **验算勘误**：全量经 Python 数值/符号验算，修正并标注了原书/参考答案中 8 处印刷错误（含 2019 测试一#2、2019 测试三#3 原函数连续性、2020 测试一#8 第二类间断点漏计、2020 测试二#1 拐点指数负号、2021 测试二#4/#6、模拟一解答#2 分部积分漏项、模拟一选择#4 选项编号等）。
3. **Antigravity × Codex 协作分工**：
   - **Antigravity**：制定 [SPEC.md](./docs/SPEC.md)、整合公式与复习手册、提取并 Python 验算 15 套原卷去重入库 `data/knowledge.json` & `data/questions.json`、复制离线 KaTeX、注册多课程门户与文档。
   - **Codex**：实现全部前端应用（`index.html`, `styles.css`, `app.js`, `study.js` 数据驱动动态模考）、6 个原生 SVG 微积分交互图解（`visuals.js`）、PWA（`sw.js`, `manifest.webmanifest`, `assets/icon.svg`）以及校验脚本与单元测试（`scripts/validate_data.mjs`, `scripts/test_mathematical_analysis.mjs`）。

## 校验与测试命令

- 仓库统一校验：`node scripts/validate_data.mjs`（4 门课程全绿；数学分析 6 章 / 24 考点 / 权重 100.0% / 269 题 / 15 套原卷 + 1 套随机卷 / KaTeX `v0.19.5` 6,607 段公式 0 报错 / 20 本地字体）。
- 本课程单元测试：`node --test courses/mathematical-analysis/scripts/test_mathematical_analysis.mjs`（8/8 通过，含 3,080 种中值定理区间、269 题判分与预览、100 次随机 15 题抽卷、16 套模考蓝图动态断点与分母校验）。
- 浏览器双视口与离线 PWA 验收（Codex，Playwright Chromium `1280×800` & `390×844`，模拟 `/final-exam-review/` 子路径）：
  - 验证门户进度回显、5 大 Tab、9 个来源筛选、四题型与乱序、269 题逐题展开、Top 5 推荐、6 章原地切换不跳顶、24 篇折叠详讲（918 公式）、跨考点同步、6 个图解 24 预设、搜索、避坑勾选、备份导入导出与断网重载（SW 33 项含 20 字体）；
  - 双端跑完全部 16 套模考卷（共 32 场）计时/切题/暂停/刷新续考/交卷/动态分母/大题自评/入错题/历史记录，修复 4 套纯客观题卷空自评区与手机端题型/章节换行，双端零 console/page/KaTeX 报错且无水平溢出。

## 后续扩展预留
- 后续若继续补充《微积分同步辅导习题集（上）》第 2–7 章日常课后作业题或《微积分试题集 张雅卓.pdf》真题，可直接按现有 24 考点 ID 增量追加至 `data/questions.json`，并运行 `node scripts/validate_data.mjs` 自动校验公式与去重完整性。
