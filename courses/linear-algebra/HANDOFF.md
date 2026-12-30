# 代数与几何（线性代数） · 交接记录

[课程首页](https://whereareyoumylove.github.io/final-exam-review/courses/linear-algebra/) · [开发规范](./docs/SPEC.md) · [数据校验](./scripts/validate_data.mjs) · [仓库交接索引](../../HANDOFF.md)

## 当前状态

2026-12-30 · `main` · `done`

课程分支 `feat/course-linear-algebra` 的 `8ccef57` 已在 `6a37e34` 合入主分支。共 7 章、24 个考点、432 道题。
学习进度键为 `fer_v1_linear-algebra`，离线缓存版本为 `v2`。

在 `courses/linear-algebra/` 目录运行 `node scripts/validate_data.mjs` 可单独校验本课程。另可在本目录运行 `node --test scripts/test_linear_algebra.mjs` 执行[专项测试](./scripts/test_linear_algebra.mjs)。

目录调整后已重新校验 432 道题、8,770 段公式和 20 个本地字体，7 项专项测试全部通过。

## 开发与验收记录

### Scope and implementation
- The user approved items 1 and 2, then added items 3, 4, 5 and 8. Items 6, 7 and 9 remain out of scope.
- The course has 7 chapters, 24 topics, 432 question IDs, 6 SVG visuals, 5 tabs, two original final papers and a randomized 17-question mock. Offline KaTeX is bundled at `v0.19.5`. The service worker remains at `v2`.
- Antigravity's `e1aff6a` and `aca5871` were the starting point. This pass adjusted 22 primary assignments and added 22 cross-topic references. All IDs, question order, source files, source labels and question types match `aca5871`. No questions were created.
- Every question has one primary `knowledgePointId` and one matching entry in `relatedQuestionIds`. Optional `supplementaryQuestionIds` are existing IDs for additional subquestions or relevant techniques. Cards, topic drills and priority use `practiceIds()`. Course totals, history and mock selection use the original question IDs.
- Topic 6.1 has 3 primary questions plus the inertia question `la-f23-011` and two Week 16 orthogonal diagonalization exercises `la-wk-045/046`. Topic 6.2 has 4 primary questions plus the congruence part of `la-f23-017` and the positive definiteness part of `la-top-018`. Each drill has 6 entries. Across both there are 10 distinct questions, including the two method exercises.
- Commit `b0ef671` completes items 3, 4, 5 and 8. Related rows show status text and dots, a single-line prompt preview and difficulty stars. Short generic choice stems include a snippet of the first option. All instances of a question update after grading. The hard-only filter selects the 91 three-star questions and intersects with the other filters.
- On the practice tab at widths up to 600px, the progress strip fits one row and the title scrolls out, leaving the five tabs pinned. Topic exercises, intuition and diagrams remain visible. The native disclosure for detailed notes renders its math on first expansion.

### Source checks
- The 30 PDF attachments include answer keys and incomplete recall papers. The bank cites 21 distinct files directly. The inventory does not establish that every line of every attachment can be recovered.
- The 44-page review deck has 9 exercises in `la-top-011` through `la-top-019`, on PDF pages 6–7, 12–13, 19, 23, 24–25, 30–31, 32, 37–38 and 39–40 respectively. The linear transformation handout contributes 3 worked exercises and 7 practice questions. The matrix true/false slides contribute 31 items.
- The 2025 midterm PDF, page 3, question 11 (`la-mid-069`) asks for matrix equality. Entry (3,1) is 0 on the left and 1 on the right, so there is no solution. Lesson 4, question 15 (`la-les-128`) asks for equal ranks and accepts −2. The Lesson 4 solutions, page 5, explicitly document this change.
- The 2026 recall paper, pages 1–2, has zeros in the bottom-right of options C and D in question 5 (`la-mid-044`). Question 8 (`la-mid-046`) only offers the surviving options A, B and D. The prompt discloses the missing option C.

### Verification summary
- `node --check` passed on all 13 tracked JS/MJS files. The course and repository validators exited 0 with 8,770 KaTeX segments and 20 local fonts. All 7 tests in `node --test scripts/test_linear_algebra.mjs` passed, including 100 randomized papers.
- Invalid supplementary links were rejected in four in-memory validation cases covering unknown IDs, primary overlap, duplicates and malformed data.
- Playwright with Edge at `1280×800` and `390×844` under `/final-exam-review/` verified the portal, all 24 topic lists, priority view, both 6-question drills, unmastered filtering, shared progress, corrected grading, 17-question exam navigation, offline reload and KaTeX. No page or console errors, horizontal page overflow or KaTeX errors were observed.
- Both viewports also passed live status changes, combined difficulty filters, empty-result reset, all 24 note disclosures, offline keyboard reopening and in-place chapter switching. Chapter scroll positions stayed at 353px on desktop and 422px on mobile. The mobile progress strip measured 52px. Additional layout checks covered widths 320, 360, 600, 601, 768, 861 and 1041px.

Additional dedicated quadratic form exercises should come from further source material.
