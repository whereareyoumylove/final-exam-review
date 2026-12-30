# 《代数与几何（线性代数）》前端实现与数据校验规范

> 本文档由 Antigravity 整理。请在[线代课程目录](../)执行本文的校验和测试命令，最新发布情况见[交接记录](../HANDOFF.md)。
> 所有课程数据与离线 KaTeX 资源已落盘：
> - 课程数据：`courses/linear-algebra/data/knowledge.json`（7 大章、24 个知识点、权重精确 `100.0%`）
> - 题库文件 `courses/linear-algebra/data/questions.json` 收录根据 30 份 PDF 整理的 **432 题**，资料包括题目、配套答案与部分题面不完整的回忆卷。
> - 离线数学公式库：`courses/linear-algebra/vendor/katex/`（KaTeX `v0.19.5`，含 `katex.min.css`、`katex.min.js`、`contrib/auto-render.min.js` 与 `fonts/*.woff2`）
> - 严禁在前端代码中硬编码题目或知识点文本。

---

## 1. 视觉与设计系统（结合 `frontend-design` / `ui-ux-pro-max` / `senior-frontend`）

本课程是高度依赖数学公式、矩阵、空间几何的理工科复习台，设计定位为**「清晰严谨的现代数学讲义与互动草稿纸」**，与《计算思维与人工智能》（深青绿）在视觉上形成清晰辨识，同时共享同一套清爽学术家族语言：

### 1.1 色彩 Token（高对比度 WCAG AA ≥ 4.5:1）
- `--bg`: `#f5f7fb`（微冷学术纸白背景，衬托纯白卡片与数学公式）
- `--surface`: `#ffffff`（主卡片表面）
- `--surface-2`: `#eef2f8`（次级底板、公式推导块、选项悬停底色）
- `--ink`: `#111827`（主正文与公式墨色）
- `--muted`: `#4b5563`（次级说明与来源标签）
- `--line`: `#d8e0ec`（1px 精致结构分割线）
- `--accent`: `#1e4b8f`（主色：学术深靛蓝，用于主按钮、激活 Tab、链接、坐标轴主色）
- `--accent-soft`: `#e8f0fc`（浅靛蓝高亮块）
- `--ok`: `#157347` / `--ok-soft`: `#e7f6ee`（答对/已掌握绿）
- `--bad`: `#b42318` / `--bad-soft`: `#fdeceb`（答错/避坑警示红）
- `--warn`: `#9a5b13` / `--warn-soft`: `#fef6e6`（不定项提示/高权重标注琥珀色）

### 1.2 排版与公式可读性规则
- **零外部 CDN**：正文使用系统无衬线字体栈（`-apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif`），数学公式全部由本地 `./vendor/katex/katex.min.css` 渲染。
- **结构图标禁用 Emoji**：顶部导航、工具按钮、状态徽章一律使用简洁统一的 **inline SVG 图标**（统一 `stroke-width="1.8"`、`aria-hidden="true"` 配合可见文字或 `aria-label`），不使用 Emoji 充当 UI 图标。
- **长公式与矩阵防溢出**：所有块级公式 `.katex-display` 必须设置 `overflow-x: auto; overflow-y: hidden; max-width: 100%; padding: 6px 2px;`，确保在 `390×844` 手机竖屏下大矩阵、4 阶行列式可局部横滚而不撑破页面整体宽度（全页 `scrollWidth <= innerWidth`）。
- **触控与可访问性**：所有可点击按钮、选项卡、选项行最小高度/触控区 `≥ 44px`；清晰 `:focus-visible` 焦点环；支持 `@media (prefers-reduced-motion: reduce)`；不依赖仅靠颜色表达对错（配文字/SVG 勾叉标识）。

---

## 2. 技术与部署约束

- **零构建纯静态**：仅使用原生 HTML5 + CSS3 + Vanilla ES6 Modules（`<script type="module" src="./app.js">`），不引入构建工具或任何外部 CDN。
- **GitHub Pages 相对路径**：部署于 `https://<user>.github.io/final-exam-review/courses/linear-algebra/`，所有脚本、样式、KaTeX、数据请求（`./data/knowledge.json`、`./data/questions.json`）、返回门户链接（`../../index.html`）与 Service Worker 缓存列表均必须使用相对路径。
- **本地存储 Key**：严格使用 `fer_v1_linear-algebra`（与根目录 `courses.json` 一致），存储结构兼容根门户 `portal.js` 进度读取（包含 `mastered: []`, `wrong: {}`, `daily: { date, count }`, `pitfallsChecked: []`, `mockHistory: []` 等字段）。

---

## 3. 离线 LaTeX 数学公式渲染规范

1. 在 `index.html` 中按相对路径加载本地 KaTeX：
   ```html
   <link rel="stylesheet" href="./vendor/katex/katex.min.css">
   <script defer src="./vendor/katex/katex.min.js"></script>
   <script defer src="./vendor/katex/contrib/auto-render.min.js"></script>
   ```
2. 封装统一渲染工具函数 `renderMath(el)`：
   - 对目标 DOM 容器调用 `window.renderMathInElement(el, { delimiters: [{ left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false }], throwOnError: false, strict: 'ignore' })`。
   - 若文本包含 `\n`，先安全转义 HTML 特殊字符（`<`, `>`, `&`）并将换行转为 `<br>`（注意不要破坏 `$$...$$` 块内的 `\\` 矩阵换行！），再执行 `renderMath(el)`。
   - **重要边界**：千万不要先替换单个反斜杠或用正则误吞 LaTeX 矩阵中的 `\\`；HTML 转义时注意保留 LaTeX 文本，或在文本节点中用 `textContent` / 安全的段落切分后交由 `auto-render` 渲染。
   - 若 KaTeX 脚本尚未就绪（极端情况），自动回退展示原文本且不抛出未捕获异常。

---

## 4. 核心视图与交互验收标准

顶部固定导航栏：返回门户按钮（`../../index.html`）+ 课程图标与简称「代数与几何」+ **5 个主 Tab**（移动端底部或顶部紧凑排布，均 ≤ 5 项）：
1. **刷题**（默认视图）
2. **模考**（正式 17 题全真模考模式）
3. **知识点**（含顶部优先推荐 + 卡片上方关联题 + 交互可视化 + 专有名词解释）
4. **错题本**
5. **速查**

右侧保留 **搜索（🔍 SVG）** 与 **备份/设置（⚙️ SVG）** 按钮，下方保留紧凑掌握进度 Hero 条（总掌握率、今日刷题数、直达错题本胶囊）。

### 4.1 视图 A：刷题（默认视图）
- 宽度不超过 600px 时，掌握进度、今日题量和错题本排成一行。向下滚动时标题随页面滚出，只固定五个导航入口。回到顶部或用键盘聚焦标题栏控件时恢复标题栏。
- **多维筛选栏**：
  - 章节筛选：全部（7 章）/ 第 1～7 章。
  - 来源筛选：全部来源 / `final_2023`（2023 期末原卷 · 17题）/ `final_2024`（2024 期末原卷 · 17题）/ `midterm`（历年期中真题 · 88题）/ `week_14_16`（14–16 周习题课 · 62题）/ `lesson_1_6`（课 1–6 习题 · 229题）/ `topic_review`（专题讲义 · 19题）。
  - 正式题型筛选：全部题型 / `fill_blank`（填空题）/ `single_choice`（单选题）/ `multi_choice`（不定项选择）/ `short_answer`（解答/证明大题）。
  - 支持「仅未掌握」「只刷难题」「乱序」和可清除的考点锁定条。难度用一至三星表示。「只刷难题」限定 `difficulty === 3`，与其他筛选条件同时生效，重置筛选时清除。
- **四种题型交互**：
  1. `single_choice`：点击选项立即判分，高亮对错；提供「直接看答案」与「再练一次」；答错自动入错题本并展开解析。
  2. `multi_choice`（不定项选择，期末必考 2 题）：选项支持多选切换（选中态带高亮与勾选图标），提供「提交答案」与「直接看答案」；集合完全一致才判对（标绿全部正确项、标红误选项、提示漏选项），答错自动入错题本。
  3. `fill_blank`：输入框 +「检查答案」+「直接看答案」。判分时对用户输入与 `acceptedAnswers` 做友好归一化（去首尾与多余空格、全角转半角、忽略最外层 `$`、统一英文逗号/分号、忽略大小写）；因数学填空等价写法多样，答错或拿不准时在答案区额外提供**「我算对了（标记掌握）」/「算错了（记入错题）」**自评按钮，避免误杀！
  4. `short_answer`：默认遮住答案，提供可折叠手算草稿区 +「显示答案与分步解析」，展开后提供「✓ 我会了（标为掌握）」「× 不会/算错了（记入错题）」「再练一次」。
- **答案解析区**：展示标准答案、LaTeX 分步推导解析、易错提醒（`pitfall`），以及「查看对应知识点」直达链接。
- **底部翻题栏 + 答题卡弹窗**：固定「上一题 / 当前题号（点击打开答题卡）/ 下一题」，支持桌面键盘快捷键（`←`/`→` 切题，`1–6` 选选项，`Enter` 提交，`Space` 展开答案）。

### 4.2 视图 B：正式 17 题全真模考（核心特色功能）
严格对齐老师公布的期末正式结构：**填空 5 题 + 单选 5 题 + 不定项选择 2 题 + 大题 5 题 = 共 17 题**（默认计时 120 分钟，支持暂停/不限时切换）。
- **3 种一键开考入口**：
  1. **2023 秋期末真题原卷（17 题）**：精确加载 `source === 'final_2023'` 的 17 道原题（按 5 填空 → 5 单选 → 2 不定项 → 5 大题排序）。
  2. **2024 秋期末真题原卷（17 题）**：精确加载 `source === 'final_2024'` 的 17 道原题（按 5 填空 → 5 单选 → 2 不定项 → 5 大题排序）。
  3. **智能按考频随机 17 题模考**：从全库 432 题中按 `5 fill_blank + 5 single_choice + 2 multi_choice + 5 short_answer` 抽卷（优先覆盖不同章节、避免同题重复），支持一键重新抽卷。
- **模考交互流程**：
  - 答题过程中不提前剧透答案（可随时切换题号或通过顶部 17 题状态导航条跳转，已答/未答清晰标注）。
  - 点击「交卷并批改」后：
    - 客观题（填空、单选、不定项）自动判分；
    - 5 道大题展示标准答案与分步解析，提供每题「自评：做对 / 部分会 / 不会」切换；
    - 展示本次模考成绩汇总卡片（客观题正确率、大题自评、用时、按章薄弱点提示），并支持**「一键将全部错题加入错题本」**及**「查看逐题解析」**。
  - 保存最近模考记录到 `localStorage` 的 `mockHistory`（最多保留最近 10 次）。

### 4.3 视图 C：知识点速览（严格保持关联题在正文上方）
1. **顶部「优先复习推荐（Top 5）」**：
   - 使用与《计算思维与人工智能》相同的动态优先度算法：
     - `unmasteredRatio = 未掌握题数 / 本考点总题数`
     - `wrongBoost = 1 + 0.35 * 本考点当前错题数`
     - `priorityScore = examWeight * (0.25 + 0.75 * unmasteredRatio) * wrongBoost`
     - `priorityShare = priorityScore / 全课总 priorityScore * 100`
   - 展示 Top 5 考点、考频权重、优先占比及「专刷」按钮；原地作答后实时刷新。
2. **双态查看 + 原地切章不跳顶**：
   - 支持「按章节查看（默认）」与「按全课优先度排行」。
   - **关键要求**：点击章节切换胶囊时，必须局部更新章节内容容器（如 `updateChapterSection()`），**绝不调用 `window.scrollTo(0, 0)` 跳回页面顶部**。
3. **每张知识点卡片的严格顺序**：
   - **头部**：节号 + 标题 + `考频权重 X.X%` 徽章（带 `weightReason`）+ 掌握进度（如 `已掌握 3/14 题`）。
   - **【上方优先区】关联练习题区（位于知识点讲解正文上方！）**：
     - 默认展示前 6 道关联题（优先展示 2023/2024 期末真题与近期习题课），超过 6 道提供「展开全部 N 题」折叠按钮，避免 70 题大知识点把页面拉得过长！
     - 每条支持点击**原地展开作答**，并提供「专刷本考点全部 N 题」按钮一键进入刷题视图锁定该考点。
     - 每条显示「未做」「已掌握」或「错题」的状态点及文字、难度星级和单行纯文本预览。原地判分后同步更新该题在各考点的状态。
   - **【下方讲解区】知识点详讲正文**：
     - 直观理解高亮块（`intuition`）
     - **交互式数学可视化区（当 `p.visualId` 存在时，调用 `visuals.js` 渲染）**
     - 以上内容默认可见。以下内容放在默认收起的「知识详讲」中，首次展开时渲染公式。
     - 核心要点列表（`summary`）
     - **专有名词解释（`glossary`）**
     - 高频公式块（`formulas`）
     - 对比表格（`table`，可选）
     - 手算示范（`example`）
     - 避坑提示（`pitfalls`）

### 4.4 视图 D：错题本 & 视图 E：考前速查
- **错题本**：按章筛选、显示错误次数、原地展开原题与解析、支持「一键重刷全部错题」和「已掌握，移出错题本」。
- **考前速查**：
  - 顶部放置 3 个**一键开启 17 题模考**快捷卡片（来自 `cheatsheet.examBlueprints`）；
  - 核心公式速查表（支持关键词搜索 + 点击跳章，LaTeX 完整渲染）；
  - 9 条考前避坑自查清单（勾选状态持久化至 `localStorage`）；
  - 4 步期末冲刺复习路线（`roadmap`）。

### 4.5 全局搜索与备份设置
- **全局搜索弹窗**：同时检索知识点标题/要点/专有名词 `glossary` 以及题库题干/解析/来源标签，点击结果直达并高亮定位。
- **备份与设置弹窗**：JSON 导出/导入学习进度、清空错题本、重置全部进度。

---

## 5. 交互式数学可视化模块（`visuals.js`）

纯原生 SVG / HTML5 Canvas 零依赖实现以下 **6 个**交互组件（全部支持拖动滑块/预设切换、高对比清晰标注、在 390px 移动端自适应无溢出）：

1. **`det-area`**（挂在 `kp-1-1`）：2D 线性变换与行列式面积缩放
   - 提供矩阵 $A = \begin{pmatrix}a & b\\ c & d\end{pmatrix}$ 的 4 个滑块 + 快捷预设（旋转、剪切、缩放、镜像、奇异压扁）。
   - SVG 网格实时变形展示单位正方形变为平行四边形的过程，动态显示 $\det(A) = ad - bc$、面积缩放倍数 $|\det(A)|$ 及定向（保持/翻转/退化）。
2. **`vector-cross-plane`**（挂在 `kp-3-1`）：空间向量点积、叉积与平面法向量投影
   - 等轴测 3D 投影 SVG，允许调节两向量夹角 $\theta$ 与模长或点到平面高度 $h$，实时绘制平行四边形面积 $|\mathbf{a}\times\mathbf{b}|$、垂直法向量 $\mathbf{n}=\mathbf{a}\times\mathbf{b}$ 与正交投影点面距离公式。
3. **`rank-solution-space`**（挂在 `kp-4-3`）：矩阵的秩与线性方程组解空间几何直觉
   - 提供 4 种典型秩情形一键切换（满秩唯一交点 $r(A)=r(A\mid b)=2$、无穷解重合直线 $r(A)=r(A\mid b)=1$、无解平行直线 $r(A)=1<r(A\mid b)=2$、三维三平面交于一直线 $r=2$），实时显示解空间维数 $n-r(A)$ 与几何图形。
4. **`eigen-invariance`**（挂在 `kp-5-1`）：特征向量方向不变性交互演示
   - 提供 2×2 实矩阵预设（对角阵、实对称阵、剪切不可对角化阵、旋转无实特征值阵）+ 角度滑块 $\theta\in[0,360^\circ)$ 拖动单位向量 $x=(\cos\theta,\sin\theta)^T$。
   - 实时画出 $x$ 与 $Ax$ 的箭头；当 $Ax$ 与 $x$ 共线时高亮锁定并显示特征值 $\lambda$，直观体会“只有特征方向只伸缩不偏转”。
5. **`quadratic-conic`**（挂在 `kp-6-1`）：二次型标准形、正定性与旋转消交叉项
   - 提供特征值 $\lambda_1, \lambda_2$ 与旋转角 $\theta$ 滑块，实时渲染等值线 $x^TAx=1$（椭圆=正定、双曲线=不定、平行直线=半正定退化）及正交主轴方向，显示惯性指数 $(p,q)$ 与正定结论。
6. **`linear-transform-basis`**（挂在 `kp-7-1`）：基变换、过渡矩阵与不同基下矩阵 $B=P^{-1}AP$
   - 切换自然基 $e_1,e_2$ 与新基 $\beta_1,\beta_2$ 的网格叠层，实时展示同一向量 $v$ 的旧坐标 $X$ 与新坐标 $Y=P^{-1}X$，并动态对照同一变换的 $A$ 与 $B=P^{-1}AP$。

---

## 6. PWA 与数据校验脚本规范

### 6.1 PWA（`manifest.webmanifest`, `assets/icon.svg`, `sw.js`）
- `sw.js` 缓存前缀 `fer-la-` + `self.registration.scope`，版本号 `v1`，采用 **`skipWaiting()` + 联网优先、离线回退缓存** 策略（与仓库最新 V3 最佳实践一致）。
- 预缓存列表包含：`./`, `./index.html`, `./styles.css`, `./app.js`, `./visuals.js`, `./manifest.webmanifest`, `./assets/icon.svg`, `./data/knowledge.json`, `./data/questions.json`, `./vendor/katex/katex.min.css`, `./vendor/katex/katex.min.js`, `./vendor/katex/contrib/auto-render.min.js` 及 `./vendor/katex/fonts/` 下的全部 `.woff2` 字体（全部相对路径）。

### 6.2 校验脚本（`scripts/validate_data.mjs`）
在 `courses/linear-algebra/` 中运行 `node scripts/validate_data.mjs`。脚本使用 Node.js 内置模块和课程自带的 KaTeX，检查以下内容。
1. `../../courses.json`、`data/knowledge.json`、`data/questions.json` 均为合法 JSON。
2. 全部 7 章、24 个知识点 ID 唯一，每个知识点 `examWeight > 0`、`weightReason` 非空、合计精确为 `100.0`（误差 `< 0.01`）。
3. 每个知识点均包含非空 `glossary`（每项 `term` 和 `explain` 非空），且正文/要点/名词解释中无 Markdown `**...**` 粗体残留。
4. 全部 432 道题 ID 唯一，均有来源、文件名和题号说明。每题只有一个主考点 `knowledgePointId`，且 `chapterId` 一致。每个知识点的 `relatedQuestionIds` 至少 2 题且反向一致。可选的 `supplementaryQuestionIds` 仅引用其他主考点下的已有题号，单个考点内不得重复。关联列表、专刷和考点优先度合并两组题号，全课进度按题号去重，模考仍按主考点抽题。
5. 题型合法性：`single_choice` / `multi_choice` 选项与答案合法；`fill_blank` 有非空 `acceptedAnswers`；`short_answer` 有非空 `answer`。
6. 期末原卷完整性校验：`final_2023 === 17`（5 填空 + 5 单选 + 2 不定项 + 5 大题）、`final_2024 === 17`（5 填空 + 5 单选 + 2 不定项 + 5 大题）。
7. 所有 `visualId` 均属于允许的 6 个可视化 ID 集合：`det-area`, `vector-cross-plane`, `rank-solution-space`, `eigen-invariance`, `quadratic-conic`, `linear-transform-basis`。
8. 校验所有题干与解析中的 `$` 定界符成对闭合（排除 `\$` 后偶数个），且 `vendor/katex/` 核心静态文件存在。
9. 全部通过打印清晰统计摘要并退出 `0`，任何异常打印具体错误并以非零码退出。

在同一目录运行 `node --test scripts/test_linear_algebra.mjs`，检查判题、练习筛选、学习进度和模考组卷等逻辑。
