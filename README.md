# 期末复习

[打开复习门户](https://whereareyoumylove.github.io/final-exam-review/) · [交接索引](./HANDOFF.md) · [协作规范](./AGENTS.md)

| 课程 | GitHub 文件夹 | 在线复习 |
| --- | --- | --- |
| 计算思维与人工智能 | [计思课程文件](./courses/computational-thinking-ai/) | [进入计思](https://whereareyoumylove.github.io/final-exam-review/courses/computational-thinking-ai/) |
| 代数与几何（线性代数） | [线代课程文件](./courses/linear-algebra/) | [进入线代](https://whereareyoumylove.github.io/final-exam-review/courses/linear-algebra/) |

每个课程文件夹都包含自己的页面、题库、离线资源、开发规范、校验脚本和交接记录。学习进度和错题保存在当前浏览器，按课程区分。

## 本地预览与校验

在仓库根目录运行 `python -m http.server 8080`，然后打开 [本地门户](http://localhost:8080/)。

在仓库根目录运行 `node scripts/validate_data.mjs` 可检查[课程注册表](./courses.json)和全部课程。进入某门课的文件夹后，运行相同命令可单独检查该课程。无需安装 npm 依赖。

## 新增课程

1. 在 `courses/<slug>/` 下放置页面、`data/`、`docs/SPEC.md`、`scripts/validate_data.mjs` 和 `HANDOFF.md`。
2. 在根目录的 `courses.json` 中登记课程，使用独立的 `storageKey` 和相对路径 `./courses/<slug>/`。
3. 在仓库根目录运行统一校验，更新上表和交接索引。

GitHub Pages 从 `main` 分支的根目录发布。门户与课程都使用相对路径，以支持 `/final-exam-review/` 子路径部署。
