# 期末复习（`final-exam-review`）

多课程期末复习与刷题纯静态网站合集，直接通过 GitHub Pages 部署，支持手机端 PWA 添加到桌面、离线访问与浏览器本地保存刷题进度和错题本。

## 已上线 / 规划课程

| 课程 | 目录 | 内容概览 |
| :--- | :--- | :--- |
| 《计算思维与人工智能》 | `courses/computational-thinking-ai/` | 9 章知识点速览（知识点上方挂多道关联题）+ 考前速查 + 40 道资料原题 + 3 道 2026 深圳重合真题 + 扩展客观题 + 答案内嵌 Python 教程 + 错题本 |

## 目录结构

```text
final-exam-review/
├── AGENTS.md                        # Antigravity × Codex 协作规范
├── HANDOFF.md                       # AI 跨会话交接状态单
├── courses.json                     # 多课程注册表（新增课程在此追加一项）
├── docs/
│   └── SPEC.md                      # 前端实现、数据协议与验收规范
├── index.html / portal.css / portal.js  # 多课程总门户（由 Codex 实现）
├── scripts/
│   └── validate_data.mjs            # 数据一致性与题库校验脚本（由 Codex 实现）
└── courses/
    └── computational-thinking-ai/
        ├── index.html / styles.css / app.js / diagrams.js
        ├── manifest.webmanifest / sw.js
        └── data/
            ├── knowledge.json       # 9 章知识点 + 第 10 章考前速查
            └── questions.json       # 全部题目 + 解析 + Python 教程
```

## 新增一门课程

1. 在 `courses/<course-slug>/` 下新建课程目录，按 `docs/SPEC.md` 准备 `data/knowledge.json` 与 `data/questions.json`。
2. 在根目录 `courses.json` 的 `courses` 数组中追加一条配置即可自动出现在总门户首页。

## 本地预览

```bash
python3 -m http.server 8080
# 打开 http://localhost:8080/
```

## GitHub Pages 部署

在仓库 Settings → Pages 中选择 `Deploy from a branch` → `main` / `/ (root)`，即可通过 `https://whereareyoumylove.github.io/final-exam-review/` 访问。
