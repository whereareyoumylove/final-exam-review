# 前端实现与数据接口规范（SPEC.md）

> 本文档由 Antigravity 整理，供 **Codex** 直接按规实现前端页面、交互逻辑与校验脚本。所有内容数据均已落盘在 `courses.json` 与 `courses/computational-thinking-ai/data/*.json`，前端不得硬编码题目或知识点文本。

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
  "version": "1.0.0",
  "questions": [
    {
      "id": "q-1-1",
      "chapterId": 1,
      "knowledgePointId": "kp-1-2",
      "type": "single_choice | true_false | fill_blank | short_answer",
      "source": "pdf_exercise | pdf_selftest | past_exam | expanded",
      "sourceLabel": "PDF原题 题1-1 | PDF考前自测 #1 | 2026秋深圳真题 | 考点扩展",
      "difficulty": 1,
      "tags": ["进制转换", "小数二进制"],
      "prompt": "题干文本（支持换行与行内 `代码` 渲染）",
      "codeSnippet": "可选：题干内嵌代码块（如程序补全题）",
      "diagramId": "可选：与题目配套的 SVG 图解 ID",
      "options": [{ "key": "A", "text": "..." }],
      "answer": "A | true | false | 标准答案文本",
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
   - 按章筛选（全部章节 / 第 1～9 章）、按来源/题型筛选（全部 / 单选 / 判断 / 填空 / 手算简答 / PDF原题 / 2026深圳真题 / 含Python教程）、`仅未掌握` 开关、`乱序` 按钮。
   - 支持从知识点卡片一键带入 `knowledgePointId` 过滤（显示当前筛选标签并可一键清除）。
2. **题型交互**：
   - `single_choice`：点击选项立即判分，高亮对错；答错自动加入错题本并记录错误次数；同时展开答案解析。
   - `true_false`：点击「正确 / 错误」立即判分；答错自动加入错题本。
   - `fill_blank`：输入框 +「检查答案」按钮（忽略首尾空格、全角/半角差异、大小写不敏感匹配 `acceptedAnswers`）+「直接看答案」按钮；答错自动入错题本。
   - `short_answer`（PDF 原题手算/简答）：默认遮住答案，点击「显示答案与解析」后出现自评按钮：`✅ 我会了（标为掌握）` / `❌ 不会或算错了（加入错题本）`。
3. **答案解析区 & Python 教程（关键需求）**：
   - 展示标准答案、分步解析、易错提醒（`pitfall`）。
   - **当题目包含 `pythonTutorial` 时，必须在答案区内渲染「🐍 Python 编程教程（手算步骤对照）」模块**：包含目标说明、等宽语法高亮/清晰排版的代码块（带「复制代码」按钮）、手算对照步骤 `trace` 与考试要点 `keyTakeaway`。
   - 提供「查看对应知识点」快捷链接，点击跳转到 `知识点` 视图并定位高亮对应卡片。
4. **切题体验**：
   - 底部固定「上一题 / 题号进度 / 下一题」大触控按钮；支持桌面键盘快捷键（`←` / `→` 切题，`1-4` 选选项，`Space` 展开答案）。

#### 视图 B：知识点速览（关键需求：知识点上方挂多道关联题目）
1. 顶部横向可滚动章节切换栏（第 1～9 章）+ 章节复习目标提示。
2. **每个知识点卡片（`point`）的布局顺序必须严格满足**：
   - **卡片头部**：节号 + 知识点标题 + 本考点掌握进度徽章（如 `已掌握 2/4 题`）。
   - **【上方优先区】关联练习题区（位于知识点讲解正文上方！）**：
     - 展示 `relatedQuestionIds` 对应的全部关联题目列表（每条显示题型徽章、来源标签、简短题干预览、当前状态圆点：未做/已掌握/错题）。
     - 支持**点击任意一道题直接原地展开作答（或弹出轻量刷题抽屉）**，答完立即更新状态与错题本；
     - 提供一个**「▶ 专刷本考点全部 N 题」**按钮，直接切换到刷题视图并锁定该知识点。
   - **【下方讲解区】知识点速览正文**：
     - 直观理解高亮块（`intuition`）、核心要点列表（`summary`）、公式块（`formulas`）、结构化表格（`table`）、SVG 算法图解（`diagramId`）、手算示例（`example`）与避坑提示（`pitfalls`）。

#### 视图 C：错题本
- 展示所有错题（支持按章筛选、查看错误次数），提供**「▶ 一键重刷全部错题」**。
- 每条错题可原地展开原题、答案解析与 Python 教程，支持手动点击**「✓ 已掌握，移出错题本」**。
- 错题为空时展示友好的鼓励空状态。

#### 视图 D：考前速查
- **10.1 公式与口诀速查表**（支持关键词过滤，点击条目可跳转对应章节）。
- **10.2 八道快速自测**（支持点击翻开/遮住答案 +「进入刷题模式刷这 8 题」按钮）。
- **10.3 最后检查这八个小坑**（可勾选的考前自查清单，勾选状态存入 `localStorage`）。
- **复习路线建议**（来自 `roadmap`）。

#### 全局功能
- **全局搜索弹窗（🔍）**：同时搜索知识点标题/要点与题干/解析，点击结果直达。
- **进度存储与备份弹窗（⚙️）**：全部学习记录（`masteredIds`、`wrongMap`、`todayCount`、`checkedPitfalls`、`lastView`）按 `storageKey` 存入 `localStorage`，支持 JSON 导出下载、JSON 导入恢复与一键清空。
- **SVG 图解模块（`diagrams.js`）**：纯前端内联 SVG 渲染以下 10 个图解 ID：
  `dfs_bfs_tree`, `astar_graph`, `forward_chaining`, `knn_1d`, `kmeans_1d`, `von_neumann`, `greedy_intervals`, `conv_2x2`, `lenet_arch`, `overfitting_curve`。
- **PWA（`manifest.webmanifest`, `sw.js`）**：可安装到手机桌面，离线可刷题与看知识点。

---

## 4. 数据校验脚本规范（`scripts/validate_data.mjs`）

用 Node.js 零依赖编写校验脚本，执行 `node scripts/validate_data.mjs` 时必须检查：
1. `courses.json`、`knowledge.json`、`questions.json` 均为合法 JSON。
2. 所有题目 `id` 唯一、所有知识点 `id` 唯一。
3. 每个知识点的 `relatedQuestionIds` 至少包含 2 道题，且每个 ID 均存在于 `questions.json`。
4. 每道题的 `knowledgePointId` 均存在于 `knowledge.json`，且 `chapterId` 一致。
5. `single_choice` 必有 `options` 且 `answer` 在选项 key 中；`fill_blank` 必有非空 `acceptedAnswers`；`true_false` 的 `answer` 为布尔值。
6. 所有 `diagramId` 均在允许的 10 个图解 ID 集合内。
7. 统计并打印总题数、各来源分布（PDF 原题 40 道、2026 深圳真题 3 道、扩展题数）、含 Python 教程的题数，发现任何异常以非零退出码报错。
