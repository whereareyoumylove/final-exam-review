# 《计算思维与人工智能》前端实现与数据接口规范

> 本文档由 Antigravity 整理。请在 [计思课程目录](../) 执行本文的校验命令，最新发布情况见[交接记录](../HANDOFF.md)。
> 门户信息见仓库根目录的 `courses.json`。课程内容保存在本课的 `data/*.json`，前端不得硬编码题目或知识点文本。

---

## 1. 技术与部署约束

- **零构建纯静态**：仅使用原生 HTML5 + CSS3 + Vanilla ES6 JavaScript（不引入打包工具、不依赖 Tailwind 或外部 CDN，确保离线 PWA 与 GitHub Pages 毫秒级加载）。
- **相对路径原则**：网站部署在 `https://whereareyoumylove.github.io/final-exam-review/`，所有 `fetch()`、静态资源链接、Service Worker 缓存路径均必须使用相对路径（如 `./data/questions.json`、`../../index.html`）。
- **移动端优先 + 桌面适配**：参考 `nuki019/xg-flashcards-pwa` 的清爽学术卡片体验（浅暖白背景 `#f6f8f7`、纯白卡片 `#ffffff`、主色深青绿 `#0f6a56`、错题警示暖红 `#c63b2d`、掌握绿 `#1b8a5a`、代码区浅灰/深色高对比代码块）。禁止深色紫色发光风、禁止多余装饰卡片套娃。

---

## 2. 数据契约（JSON Schema）

### 2.1 根目录 `courses.json`
用于渲染根门户 `index.html` 的课程卡片列表：
```json
{
  "siteTitle": "string",
  "siteSubtitle": "string",
  "courses": [
    {
      "id": "computational-thinking-ai",
      "title": "计算思维与人工智能",
      "shortTitle": "计思与AI",
      "term": "2026 秋",
      "description": "string",
      "path": "./courses/computational-thinking-ai/",
      "accent": "#0f6a56",
      "tags": ["string"],
      "status": "active",
      "storageKey": "fer_v1_computational-thinking-ai"
    }
  ]
}
```
门户页读取 `localStorage.getItem(course.storageKey)` 时，若存在进度则顺便在课程卡片上展示该课的“已掌握题数 / 错题数”。

### 2.2 `courses/computational-thinking-ai/data/knowledge.json`
```json
{
  "courseId": "computational-thinking-ai",
  "courseTitle": "计算思维与人工智能",
  "subtitle": "string",
  "roadmap": [{ "step": 1, "title": "string", "chapters": [1,2,3], "tip": "string" }],
  "chapters": [
    {
      "id": 1,
      "code": "ch01",
      "title": "进制转换：同一个数量的不同写法",
      "shortTitle": "进制转换",
      "goal": "复习后应当会做...",
      "points": [
        {
          "id": "kp-1-1",
          "section": "1.1",
          "title": "位权与其他进制转十进制",
          "intuition": "一句话直观理解",
          "summary": ["要点1", "要点2"],
          "formulas": ["可选公式字符串"],
          "table": { "headers": ["..."], "rows": [["..."]] },
          "example": { "title": "示例标题", "steps": ["步骤1", "步骤2"], "result": "结论" },
          "diagramId": "可选 SVG 图解 ID（由 diagrams.js 渲染）",
          "pitfalls": ["易错点1"],
          "relatedQuestionIds": ["q-1-1", "q-1-e1", "q-sz-2"]
        }
      ]
    }
  ],
  "cheatsheet": {
    "formulas": [{ "topic": "string", "rule": "string", "chapterId": 1 }],
    "selfTestIds": ["q-st-1", "..."],
    "pitfalls": [{ "id": "pit-1", "title": "string", "detail": "string", "chapterId": 1 }]
  }
}
```

### 2.3 `courses/computational-thinking-ai/data/questions.json`
```json
{
  "courseId": "computational-thinking-ai",
  "version": "2.0.0",
  "questions": [
    {
      "id": "q-1-1",
      "chapterId": 1,
      "knowledgePointId": "kp-1-2",
      "type": "single_choice | multi_choice | true_false | fill_blank | short_answer",
      "examCategory": "choice | short | coding | comprehensive",
      "source": "official_sample | class_quiz | pdf_exercise | pdf_selftest | past_exam | expanded",
      "sourceLabel": "官方样卷 · 选择#1 | 课堂原题 第5讲 | PDF原题 题1-1 | 2026秋深圳真题 | 考点扩展",
      "difficulty": 1,
      "tags": ["进制转换", "小数二进制"],
      "prompt": "题干文本（支持换行与行内 `代码` 渲染）",
      "codeSnippet": "可选：题干内嵌代码块（如程序阅读/补全题）",
      "diagramId": "可选：与题目配套的 SVG 图解 ID",
      "options": [{ "key": "A", "text": "..." }],
      "answer": "A | ['A','B'] (multi_choice) | true/false (true_false) | 标准答案文本",
      "acceptedAnswers": ["fill_blank 用于规范化判分的等价答案列表"],
      "explanation": "清晰的分步手算/推导解析",
      "pitfall": "可选：本题最容易踩的坑",
      "pythonTutorial": {
        "title": "教程标题（仅编程/算法相关题目包含）",
        "goal": "这段代码帮你理解什么",
        "code": "完整可运行、带逐行中文注释的 Python 代码",
        "trace": ["手算与代码运行对应步骤 1", "步骤 2"],
        "keyTakeaway": "考试落地提示"
      }
    }
  ]
}
```

---

## 3. 必需视图与核心交互（验收标准）

### 3.1 根门户（`index.html`, `portal.css`, `portal.js`）
- 渲染 `courses.json` 中全部课程卡片，点击进入对应课程目录。
- 自动读取每门课的 `localStorage` 进度（已刷/掌握/错题数），展示简洁进度条。
- 预留“如何添加下一门课”的底部轻量提示。

### 3.2 课程页（`courses/computational-thinking-ai/`）
顶部导航固定：返回门户按钮 + 课程简称 + 4 个主 Tab：**`📝 刷题`（默认首屏）**、`📚 知识点`、`❌ 错题本`、`⚡ 速查`，右侧带 `🔍 搜索` 和 `⚙️ 备份/设置`。

顶部下方保留紧凑进度 Hero 条（总掌握率、今日刷题数、可点击直达错题本的 `错题 N` 胶囊）。

#### 视图 A：刷题（默认视图，核心功能）
1. **筛选与模式栏**：
   - 按章筛选（全部章节 / 第 1～14 章）；
   - 按考试板块/来源/题型筛选，**必须包含正式考试四大题型与高频来源**：
     - 考试板块（`examCategory`）：`选择题 (30分)`、`简答题 (20分)`、`编程题 (30分)`、`综合/AI大题 (20分)`
     - 来源：`官方样卷（必刷）`、`课堂原题`、`PDF 原题`、`2026 深圳真题`、`含 Python 教程`
     - 细分子题型：`单选`、`多选`、`判断`、`填空`、`手算简答`
   - `仅未掌握` 开关、`乱序` 按钮；支持从知识点卡片一键带入 `knowledgePointId` 过滤。
2. **题型交互**：
   - `single_choice`：点击选项立即判分，高亮对错；下方保留「直接看答案」按钮；答错自动加入错题本并展开解析。
   - `multi_choice`（V2 新增）：选项为可多选切换按钮（选中高亮 + 显示勾号），下方提供「提交答案」和「直接看答案」按钮；提交后按集合完全一致判分（标绿所有正确项、标红误选项），错答自动加入错题本并展开解析；支持「再练一次」重置。
   - `true_false`：点击「正确 / 错误」立即判分；下方保留「直接看答案」按钮；答错自动加入错题本。
   - `fill_blank`：输入框 +「检查答案」（忽略首尾空格、全角/半角差异、大小写不敏感匹配 `acceptedAnswers`）+「直接看答案」。
   - `short_answer`（含简答题、30 分编程大题、20 分 AI/综合大题）：默认遮住答案，提供草稿框与「显示答案与解析」，展开后出现 `✓ 我会了` / `× 不会或算错了` / `再练一次`。
3. **答案解析区 & Python 教程（关键需求）**：
   - 展示标准答案、分步解析、易错提醒（`pitfall`）。
   - **当题目包含 `pythonTutorial` 时，必须在答案区内渲染「🐍 Python 编程教程（手算步骤对照）」模块**：包含目标说明、高亮代码块（带「复制代码」按钮）、手算对照步骤 `trace` 与考试要点 `keyTakeaway`。
   - 提供「查看对应知识点」快捷链接，点击跳转到 `知识点` 视图并定位高亮对应卡片。
4. **切题体验**：
   - 底部固定「上一题 / 题号进度 / 下一题」大触控按钮；支持桌面键盘快捷键（`←` / `→` 切题，`1-6` 选/切换选项，`Enter` 提交多选，`Space` 展开答案）。

#### 视图 B：知识点速览（关键需求：顶部优先推荐 + 知识点上方挂多道关联题目）
1. **顶部「🔥 优先复习推荐（Top 5）」卡片（V2.1 新增）**：
   - 每个知识点在 `knowledge.json` 中已配置固定考频权重 `examWeight`（单位 `%`，全课 41 个知识点合计精确 `100.0%`）及 `weightReason`（权重理由短标签）。
   - 前端按用户当前 `localStorage` 进度实时计算每个知识点的**动态优先分**与**当前优先占比**：
     - `unmasteredRatio = 未掌握题数 / 本考点总题数`
     - `wrongBoost = 1 + 0.35 * 本考点当前错题数`
     - `priorityScore = examWeight * (0.25 + 0.75 * unmasteredRatio) * wrongBoost`
     - `priorityShare = priorityScore / 全课 priorityScore 总和 * 100`（保留 1 位小数）
   - 按 `priorityScore` 降序（同分按 `examWeight` 降序、再按章节顺序）展示 **Top 5 推荐考点**：每条显示排名 `#1~#5`、章节与考点名（点击直达并高亮该知识点卡片）、**考频权重 `X.X%`**、**优先占比 `Y.Y%`**、简短理由/薄弱状态（未掌握数、错题数）及一键 **「▶ 专刷」** 按钮。
   - 在知识点卡片内原地作答题目后，顶部 Top 5 推荐榜与优先占比实时刷新。
2. **视图模式切换与章节导航**：
   - 提供轻量双态切换：**「按章节查看」（默认）** / **「按全课优先度排行」**。
   - 「按章节查看」模式下保留横向可滚动 14 章切换栏，并在章节标题旁标注本章合计考频权重（如 `本章权重 31.0%`）。
   - 「按全课优先度排行」模式下跨章按 `priorityScore` 从高到低列出全部 41 个知识点，每张卡片标注排名与所属章节。
3. **每个知识点卡片（`point`）的布局顺序必须严格满足**：
   - **卡片头部**：节号 + 知识点标题 + **「考频权重 X.X%」徽章**（附 `weightReason` 提示）+ 本考点掌握进度徽章（如 `已掌握 2/4 题`）。
   - **【上方优先区】关联练习题区（位于知识点讲解正文上方！）**：
     - 展示 `relatedQuestionIds` 对应的全部关联题目列表（每条显示题型徽章、来源标签、简短题干预览、当前状态圆点：未做/已掌握/错题）。
     - 支持**点击任意一道题直接原地展开作答**，答完立即更新状态、错题本与顶部 Top 5 推荐；
     - 提供一个**「▶ 专刷本考点全部 N 题」**按钮，直接切换到刷题视图并锁定该知识点。
   - **【下方讲解区】知识点速览正文**：
     - 直观理解高亮块（`intuition`）、核心要点列表（`summary`）、公式块（`formulas`）、结构化表格（`table`）、SVG 算法图解（`diagramId`）、手算示例（`example`）与避坑提示（`pitfalls`）。

#### 视图 C：错题本
- 展示所有错题（支持按章筛选、查看错误次数），提供**「▶ 一键重刷全部错题」**。
- 每条错题可原地展开原题、答案解析与 Python 教程，支持手动点击**「✓ 已掌握，移出错题本」**。

#### 视图 D：考前速查
- **公式与口诀速查表**（覆盖全 14 章，支持关键词过滤与点击跳转对应章节）。
- **官方样卷 + 八道快速自测**（支持点击翻开/遮住答案 +「进入刷题模式刷这批题」按钮，另增「▶ 刷全套官方样卷」快捷按钮）。
- **考前避坑自查清单**（勾选状态存入 `localStorage`）。
- **复习路线建议**（来自 `roadmap`）。

#### 全局功能
- **全局搜索弹窗（🔍）**：同时搜索知识点标题/要点与题干/解析，点击结果直达。
- **进度存储与备份弹窗（⚙️）**：全部学习记录按 `storageKey` 存入 `localStorage`，**必须无缝兼容 V1/V2 已保存的 `localStorage` 进度**。
- **SVG 图解模块（`diagrams.js`）**：纯前端内联 SVG 渲染全部 **12 个**图解 ID。
- **PWA（`manifest.webmanifest`, `sw.js`）**：`sw.js` 缓存版本号升级到 **`v5`**。

---

## 4. 数据校验脚本规范（`scripts/validate_data.mjs`）

在 `courses/computational-thinking-ai/` 中运行 `node scripts/validate_data.mjs`。脚本仅使用 Node.js 内置模块，检查以下内容。
1. `../../courses.json`、`data/knowledge.json`、`data/questions.json` 均为合法 JSON。
2. 所有题目 `id` 唯一、所有知识点 `id` 唯一。
3. 每个知识点的 `relatedQuestionIds` 至少包含 2 道题，且每个 ID 均存在于 `questions.json`。
4. **权重校验（V2.1 新增）**：每个知识点必须有 `examWeight`（正数）与非空 `weightReason`，且全课所有知识点的 `examWeight` 之和必须等于 `100`（允许浮点误差 `< 0.01`）。
5. 每道题的 `knowledgePointId` 均存在于 `knowledge.json`，且 `chapterId` 一致；每道题均有合法的 `examCategory`（`choice` | `short` | `coding` | `comprehensive`）和 `source`（`official_sample` | `class_quiz` | `pdf_exercise` | `pdf_selftest` | `past_exam` | `expanded`）。
6. 题型合法性：`single_choice` 必有 `options` 且 `answer` 在选项 key 中；`multi_choice` 必有 `options` 且 `answer` 为非空字符串数组（至少 1 项且每项唯一、均在选项 key 中）；`fill_blank` 必有非空 `acceptedAnswers`；`true_false` 的 `answer` 为布尔值；`short_answer` 的 `answer` 非空。
7. 所有 `diagramId` 均在允许的 **12 个**图解 ID 集合内。
8. 统计并打印总题数、考频权重总和（`100.0%`）、各来源分布、各 `examCategory` 分布及含 Python 教程的题数，发现任何异常以非零退出码报错。

---

## 5. V3 增量规范（3 套全真模拟卷 + 知识点详讲与专有名词解释）

### 5.1 新增题库来源（已完成导入，共 248 题 / 必考 231 题）
- `questions.json` 新增 `mock_1`、`mock_2`、`mock_3` 三种 `source`（各 24 题 = 15 选择 + 4 简答 + 3 编程 + 2 综合，共 72 题，全部关联至 36 个必考知识点，含 21 份经运行验证的 `pythonTutorial`）。
- 现有 `excludedFromExam: true`（网站第 8 章贪心、第 12 章计算机网络，共 5 个考点 17 题，权重 `0.0%`）保持不变，36 个必考知识点权重之和仍精确为 `100.0%`。

### 5.2 知识点详讲与专有名词解释（`knowledge.json`）
- 为全部 **36 个必考知识点**（`!ch.excludedFromExam`）：
  1. **补强详细讲解**：充实 `intuition` 与 `summary`，用通俗、分步、可落地的方式讲透核心原理、手算公式与模拟卷新增高频考点（混淆矩阵 TP/FP/TN/FN、准确率/精确率/召回率与类别不平衡、一元线性回归最小二乘/残差/SSE/$R^2$、朴素贝叶斯条件独立与拉普拉斯平滑、图像/音频数字化计算与 UTF-8、编译/汇编/链接/字节码/PVM、CPU 时间与 CPI、虚拟内存与进程隔离、汉诺塔复杂度与显式栈、CNN 局部连接/权值共享/感受野/池化平移鲁棒性、DBSCAN 对比 K-means、RNN 梯度消失、Transformer 自注意力 Q/K/V 与并行性、自监督预训练/微调/灾难性遗忘、标准 Prompt 四要素、思维链 CoT、RAG 与幻觉、`temperature`、Python 真除法/向下取整整除/引用重绑定/凯撒加密 `ord/chr`/集合对称差 `^` 等）。
  2. **新增结构化 `glossary` 字段**（每个必考知识点 3–6 个核心专有名词）：
     ```json
     "glossary": [
       { "term": "感受野（Receptive Field）", "explain": "输出特征图上的一个单元所对应的原始输入图像区域大小；网络越深、卷积核越大，感受野越广。" }
     ]
     ```
  3. **文本格式约定**：前端 `rich()` 只解析行内反引号 `` `code` `` 与 `\n` 换行，**禁止**在正文、要点、名词解释中写入 Markdown `**粗体**` 星号（Python 代码中的乘方 `**` 除外）。

### 5.3 前端展示与交互（`app.js`, `styles.css`, `sw.js`）
1. **知识点速览内嵌「📖 专有名词解释」**：
   - 在 `pointCard()` 的 `<section class="body">` 内渲染 `p.glossary`（可置于 `intuition` 下方或 `summary` 下方，样式清爽、桌面与 390px 移动端均无横向溢出）。
   - **严格保持**：关联练习 `<section class="related">` 在 `<section class="body">` 上方；保持 `updateChapterSection()` 局部刷新，切章节绝不跳回页面顶部。
2. **全局搜索增强**：`search()` 检索知识点时同时匹配 `glossary` 的 `term` 与 `explain`，搜任意专有名词（如“感受野”“拉普拉斯平滑”“CPI”“幻觉”“RAG”）都能直达对应知识点。
3. **刷题来源筛选 + 速查一键刷模拟卷**：
   - `sources` 新增 `mock_1: '模拟卷一（24题）'`、`mock_2: '模拟卷二（24题）'`、`mock_3: '模拟卷三（24题）'`。
   - 在 `renderQuick()`（「考前速查」）顶部提供**「▶ 刷模拟卷一（24题）」「▶ 刷模拟卷二（24题）」「▶ 刷模拟卷三（24题）」**快捷入口（与官方样卷并列或独立紧凑卡片），一键进入对应套卷刷题。
4. **PWA 缓存更新**：`sw.js` 版本号升级至 **`v8`**（保持 `skipWaiting()` 与联网优先 + 离线缓存回退）。

### 5.4 `scripts/validate_data.mjs` V3 校验更新
- 允许 `sources` 包含 `mock_1`、`mock_2`、`mock_3`。
- 校验全部 36 个必考知识点均包含非空 `glossary` 数组（每项均有非空 `term` 和 `explain`），且文本中无多余 Markdown `**...**` 粗体标记。
- 更新数量断言：14 章（不考 2 章）、41 个知识点（必考 36，不考 5）、总题数 248（必考 231）、`mock_1 === 24`、`mock_2 === 24`、`mock_3 === 24`、必考权重合计 `100.0%`。

