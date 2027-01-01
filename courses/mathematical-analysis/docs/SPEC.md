# 《数学分析（1） / 微积分（上）》前端实现与数据校验规范

> 本文档由 Antigravity 整理，用于指导 `courses/mathematical-analysis/` 的前端模块实现、交互可视化、数据校验与单元测试。
> 所有课程数据与离线 KaTeX 资源位于本课程目录：
> - 课程知识图谱：`courses/mathematical-analysis/data/knowledge.json`（6 大章、24 个考点、权重精确 `100.0%`）
> - 真题题库：`courses/mathematical-analysis/data/questions.json`（100% 收录哈工大威海/一校三区 15 套真题与官方模拟卷去重原题，严禁在前端代码中硬编码题目或知识点文本）
> - 离线数学公式库：`courses/mathematical-analysis/vendor/katex/`（KaTeX `v0.19.5`，已复制落盘）

---

## 1. 视觉与设计系统

沿用 `courses/linear-algebra/` 成熟的高对比度纯静态学术风排版与交互体系，并采用专属课程主色以与门户其他三门课程（计思绿 `#0f6a56`、线代蓝 `#1e4b8f`、习概红 `#9e2a2b`）明确区分：

### 1.1 色彩 Token（WCAG AA ≥ 4.5:1）
- `--bg`: `#f7f6fb`（极微暖紫学术纸白）
- `--surface`: `#ffffff`
- `--surface-2`: `#f1edf8`
- `--ink`: `#151320`
- `--muted`: `#4e4a60`
- `--line`: `#ddd7ea`
- `--accent`: `#5b3a8c`（学术深紫，白字对比度 > 7.8:1）
- `--accent-hover`: `#462b6e`
- `--accent-soft`: `#efe9f9`
- `--ok`: `#157347` / `--ok-soft`: `#e7f6ee`
- `--bad`: `#b42318` / `--bad-soft`: `#fdeceb`
- `--warn`: `#9a5b13` / `--warn-soft`: `#fef6e6`

### 1.2 视觉标识与排版细节
- **Hero 进度条背景**：`linear-gradient(108deg, #3c2263 0%, var(--accent) 58%, #734dad 100%)`，内嵌原生 SVG 线框装饰（三维双曲抛物面 / 微积分波动曲面线框，区别于线代环面）。
- **课程图标（`assets/icon.svg`）**：圆角深紫底 `#5b3a8c`，白色精致积分号 $\int$ 与曲线阴影微元图形。
- **结构图标禁用 Emoji**：所有导航与操作按钮均用统一 `stroke-width="1.8"` 的 inline SVG。
- **公式防溢出与移动端适配**：严格沿用线代的 `.katex-display` 局部横滚规则、44px 最小触控区、`<= 600px` 刷题页单行压缩进度条与吸顶 5 Tab、`prefers-reduced-motion` 支持。

---

## 2. 技术与部署约束

- **零构建纯静态**：仅使用原生 HTML5 + CSS3 + Vanilla ES6 Modules（`<script type="module" src="./app.js">`），零外部 CDN。
- **GitHub Pages 相对路径**：部署于 `https://<user>.github.io/final-exam-review/courses/mathematical-analysis/`，所有页面资源、数据请求（`./data/knowledge.json`、`./data/questions.json`）、返回门户链接（`../../index.html`）与 Service Worker 预缓存列表均使用相对路径。
- **本地存储 Key**：严格使用 `fer_v1_mathematical-analysis`（与根目录 `courses.json` 一致），保留 `masteredIds`、`wrongMap`、`totalQuestions` 兼容字段供根门户 `portal.js` 读取。

---

## 3. 数据契约（`knowledge.json` 与 `questions.json`）

### 3.1 6 大章与 24 个考点（6 个交互图解锚点）
1. 第 1 章：函数、极限与连续（`kp-1-1` ～ `kp-1-5`）
   - `kp-1-4` 绑定 `visualId: "taylor-approx"`
   - `kp-1-5` 绑定 `visualId: "epsilon-delta"`
2. 第 2 章：导数与微分（`kp-2-1` ～ `kp-2-4`）
3. 第 3 章：微分中值定理与导数应用（`kp-3-1` ～ `kp-3-5`）
   - `kp-3-1` 绑定 `visualId: "mvt-tangent"`
   - `kp-3-4` 绑定 `visualId: "derivative-extremum"`
4. 第 4 章：不定积分（`kp-4-1` ～ `kp-4-3`）
5. 第 5 章：定积分及其应用（`kp-5-1` ～ `kp-5-4`）
   - `kp-5-1` 绑定 `visualId: "riemann-integral"`
   - `kp-5-4` 绑定 `visualId: "solid-revolution"`
6. 第 6 章：常微分方程（`kp-6-1` ～ `kp-6-3`）

### 3.2 来源枚举（`source`）
- `final_2025`：2025 期末原卷（一校三区）
- `final_test`：微积分期末测试卷
- `mid_2025`：2025 威海期中原卷
- `mid_2024`：2024 秋期中原卷
- `mid_2023`：2023 秋期中原卷
- `mock_book`：习题集期末模拟卷（模拟一～三）
- `hitwh_2021`：2021 威海真题（测试一～二）
- `hitwh_2020`：2020 威海真题（测试一～二）
- `hitwh_2019`：2019 威海真题（测试一～三）

> 前端 `app.js` 应动态从 `questions` 存在的 `source` 生成下拉项（使用友好的中文映射表，若未来新增来源代码也能自动回退显示 `source` 原值），方便后续增量追加新试卷。

### 3.3 四种题型与通用判分规则
- 题型：`single_choice`（单选题）、`multi_choice`（不定项选择）、`fill_blank`（填空题）、`short_answer`（解答/证明大题）。
- `study.js` 的 `normalize(value)` 除全角转半角、去空格、去最外层 `$`、统一逗号与负号外，也兼容常见微积分填空写法（如将 `\pi` / `pi` 统一对比由 `acceptedAnswers` 覆盖，并忽略常见多余乘号 `*` 或全角括号）。保留填空题与大题的手动自评兜底按钮（「我算对了 / 算错了」）。
- `questionPreview(q)` 扩展微积分常用 LaTeX 符号转换（`\int`, `\lim`, `\infty`, `\ln`, `\sin`, `\cos`, `\tan`, `\arctan`, `\arcsin`, `\mathrm{d}`, `\mathrm{e}`, `\le`, `\ge`, `\ne`, `\to`, `\partial`, `\sum` 等），输出干净单行纯文本，不含未清理的 `$`、`\`、`{`、`}`、`&`。
- `priority(points, progress)` 需防护 `ids.length === 0` 的情况（虽然首版预计所有考点均有题，但仍需避免 `0 / 0 = NaN`）。

---

## 4. 数据驱动的全真模考引擎（重点升级）

与线性代数固定 17 题不同，数学分析的历年原卷包含多种题量与结构（例如 2025 期末 15 题 = 5 单选 + 5 填空 + 5 大题；期末测试卷 20 题 = 6 填空 + 6 单选 + 8 大题；2025 威海期中 15 题 = 10 单选 + 2 不定项 + 3 大题；习题集模拟卷与 2019–2021 真题 15–25 题不等）。因此模考模块必须**完全数据驱动**：

1. `knowledge.json` 的 `examFormat` 定义标准期末随机卷结构：
   - `totalQuestions`: `15`
   - `durationMinutes`: `120`
   - `breakdown`:
     - `single_choice`: `5`（单选题）
     - `fill_blank`: `5`（填空题）
     - `multi_choice`: `0`（不定项选择，保留类型标签映射，随机期末卷不强抽）
     - `short_answer`: `5`（解答/证明大题）
2. `cheatsheet.examBlueprints` 每项包含：
   - `id`、`title`、`desc`、`source`
   - `durationMinutes`（可选，默认 `examFormat.durationMinutes`）
   - 固定原卷提供 `questionIds`（精确按原卷题序排列，允许跨卷复用已有去重题号）
   - 随机模考卷设置 `source: "random_15"`，由 `makePaper()` 按 `examFormat.breakdown`（仅抽取 `count > 0` 的题型）跨 6 章按考点权重无放回抽取 15 题。
3. **动态计分与自评**：
   - 不得写死 `17`、`12`、`5`！
   - 某场模考的客观题列表为 `ids.filter(id => byId.get(id).type !== 'short_answer')`（记长度为 `objectiveTotal`），大题列表为 `ids.filter(id => byId.get(id).type === 'short_answer')`（记长度为 `bigTotal`）。
   - `exam.result` 记录：`{ id, time, date, score, objectiveTotal, ratings }`，其中 `ratings` 长度为 `bigTotal`，按大题在卷中的顺序一一对应。
   - `readProgress()` 与 `restoreExam()` 严格依据对应 blueprint 的实际题量与题型校验历史记录与断点续考数据。

---

## 5. 六个微积分交互式 SVG 可视化（`visuals.js`）

纯原生 SVG 零依赖实现，支持预设按钮 + 滑块实时联动 + 清晰数学读数，在 `390px` 移动端自适应无溢出：

1. **`epsilon-delta`**（挂在 `kp-1-5`）：极限 $\varepsilon\text{-}\delta$ 邻域与间断点类型
   - 预设切换：连续函数（直观展示给定 $\varepsilon$ 寻找 $\delta$ 带）、可去间断点（空心洞与极限存在）、跳跃间断点（左右极限不等）、无穷间断点（垂直渐近线）。
   - 滑块调节 $\varepsilon$（连续/可去模式动态显示满足条件的 $\delta$ 区间带）或偏移量。
2. **`taylor-approx`**（挂在 `kp-1-4`）：泰勒多项式高阶逼近与阶数直觉
   - 预设函数：$\sin x$、$e^x$、$\ln(1+x)$、$\cos x$。
   - 滑块调节展开阶数 $n \in [1, 7]$ 与对比点 $x_0$，同图绘制原函数曲线与 $n$ 阶麦克劳林多项式曲线，动态输出展开式与点 $x_0$ 处的误差 $|f(x_0) - P_n(x_0)|$。
3. **`mvt-tangent`**（挂在 `kp-3-1`）：拉格朗日中值定理与割线平行切线
   - 预设函数：$x^3 - 2x$、$\sin x$、$\ln(x+2)$、$x^2 - 1$。
   - 滑块调节区间左端点 $a$ 与右端点 $b$，实时画出割线 $AB$、自动数值求解区间内满足 $f'(\xi) = \frac{f(b)-f(a)}{b-a}$ 的中值点 $\xi$ 并绘制平行切线与斜率对比。
4. **`derivative-extremum`**（挂在 `kp-3-4`）：导数符号、偶重根不变号与极值/拐点判别
   - 预设导数场景：奇重根极值（$f'(x)=(x-1)(x+2)$）、偶重根非极值陷阱（$f'(x)=(x-1)(x+1.5)^2$，对应 2024 期中真题）、不可导尖点极值（$f(x)=|x|-0.5x$）、拐点变凹凸（$f(x)=x^3-3x$）。
   - 滑块移动探测点 $x_0$，同步显示函数曲线 $f(x)$、导数符号（正/负/零）及当前位置切线与单调性结论。
5. **`riemann-integral`**（挂在 `kp-5-1`）：定积分黎曼和与变限积分面积累积
   - 预设函数：$x^2$、$\sin x$、$\frac{1}{1+x^2}$、$e^{-x}$。
   - 滑块调节分割份数 $n \in [2, 40]$ 与积分上限 $x \in [0.2, 3]$，选择左端点/中点/右端点矩形，实时绘制阴影矩形条、黎曼和近似值、精确积分值与误差。
6. **`solid-revolution`**（挂在 `kp-5-4`）：平面区域绕 $x$ 轴旋转体与切片微元 $dV=\pi y^2\,dx$
   - 预设曲线：$y=\sqrt{x}$、$y=x^2$、$y=\frac{1}{1+x^2}$、抛物线拱 $y=2x-\frac{5}{3}x^2$（对应 2025/2021 期末真题）。
   - 滑块调节切片位置 $x_0$ 与区间右端 $b$，以等轴测椭圆圆盘呈现三维旋转体轮廓与高亮切片微元，实时输出微元半径 $r=f(x_0)$、截面积 $\pi r^2$ 与总体积数值积分 $V=\pi\int_0^b f(x)^2\,dx$。

---

## 6. PWA、校验脚本与单元测试规范

1. **PWA（`sw.js`, `manifest.webmanifest`, `assets/icon.svg`）**：
   - `sw.js` 缓存前缀 `fer-ma-` + `self.registration.scope`，版本 `v1`，预缓存全部本课程页面脚本、数据 JSON 与 `./vendor/katex/` 下全部 CSS/JS/20 个 `.woff2` 字体。
2. **校验脚本（`scripts/validate_data.mjs`）**：
   - 校验 `../../courses.json` 注册信息（`id === 'mathematical-analysis'`、`storageKey === 'fer_v1_mathematical-analysis'`、`path === './courses/mathematical-analysis/'`）。
   - 校验 `data/knowledge.json`（6 章、24 考点、权重精确合计 `100.0`、6 个图解锚点匹配、无 Markdown `**` 残留）与 `data/questions.json`（题号唯一、`totalCount === questions.length`、主考点双向关联一致、补充关联题不与主考点重叠且无重复、题型与选项/答案格式合法）。
   - 校验 `cheatsheet.examBlueprints` 中每套固定原卷 `questionIds` 互异且均存在，随机卷 `random_15` 合法。
   - 使用本课程自带的 `vendor/katex/katex.min.js` 逐段解析全部 `$ ... $` 和 `$$ ... $$` 公式，确保 `0` 报错，并校验 20 个 `.woff2` 字体文件存在。
3. **单元测试（`scripts/test_mathematical_analysis.mjs`）**：
   - 使用 `node:test` + `node:assert/strict` 覆盖：`normalize` 与四题型 `correct`、跨考点 `practiceIds` 去重与进度共享、`questionPreview` 单行纯文本无残余符号、`matchesPractice` 组合筛选（含 `hardOnly`）、`makePaper` 覆盖全部固定原卷与 100 次随机 15 题抽卷（无重复且覆盖 6 章）、`priority` 与 `readProgress` 合法性及动态 `objectiveTotal` / `ratings.length` 校验。
