# HANDOFF

> Single source of truth for switching between **Antigravity** and **Codex** in `final-exam-review`.
> Assume the next AI has **zero chat history**.

## Status
- **State**: `ready_for_review`
- **Last updated by**: Codex
- **Updated at**: 2026-12-30
- **Branch**: `feat/course-linear-algebra` (branched from `main`; does not touch `main` or `feat/v3-mock-exams-glossary`).

## 1. Goal & User Requirements (New Course: 代数与几何 / 线性代数)
- Add a second full-featured static review course `courses/linear-algebra/` (`代数与几何（线性代数）`, HIT Shenzhen final exam full-scope review) under the `final-exam-review` GitHub Pages portal.
- **Official Final Exam Format** (confirmed by course teacher notice):
  - **5 Fill-in-the-blank + 5 Single-choice + 2 Indeterminate Multi-choice + 5 Free-response/Proof = 17 questions total**.
  - **3D Analytic Geometry (`几何向量与空间解析几何`) is confirmed on the final exam**.
- **User-approved Feature Set (Option B + Full Initial Bank)**:
  1. Full extraction of all **30 uploaded PDFs** (2023 & 2024 final exams + answers, 2022–2026 midterm exams + answers, Lessons 1–6 exercises + solutions, Weeks 14–16 tutorial sheets + handwritten solutions, Linear Transformations & Matrix/Vector/System topic reviews) → **432 structured LaTeX questions** across **7 chapters / 24 knowledge points** (exact `100.0%` exam weight).
  2. Upgraded academic math UI (guided by `frontend-design`, `ui-ux-pro-max`, `senior-frontend`): clean `#f5f7fb` / `#1e4b8f` indigo palette, SVG icons only (no emoji UI icons), mobile-first `390x844` responsive, horizontal-scroll-safe display math.
  3. **Offline KaTeX (`v0.19.5`)** bundled locally in `courses/linear-algebra/vendor/katex/` (zero external CDN).
  4. **Official 17-Question Mock Exam Mode** (`2023 原卷` / `2024 原卷` / `智能按考频随机 17 题`) with timer, grading, self-rating for the 5 big questions, and 1-click wrong-book import.
  5. **6 Interactive Math Visualizations** (`courses/linear-algebra/visuals.js`, vanilla SVG/Canvas): `det-area`, `vector-cross-plane`, `rank-solution-space`, `eigen-invariance`, `quadratic-conic`, `linear-transform-basis`.
  6. Keep the core learning workflow: **Related Questions ABOVE Knowledge Explanation**, dynamic Top-5 priority ranking, in-place chapter switching (never scroll to top), glossary search, wrong-book, cheatsheet, and PWA offline support.

## 2. Step Checklist
- [x] Created `feat/course-linear-algebra` from `main` (Antigravity).
- [x] Extracted, verified, and deduplicated all 30 PDFs into `courses/linear-algebra/data/questions.json` (**432 questions**: `final_2023: 17`, `final_2024: 17`, `midterm: 88`, `lesson_1_6: 229`, `week_14_16: 62`, `topic_review: 19`) and `courses/linear-algebra/data/knowledge.json` (**7 chapters, 24 KPs, 100.0% weight, 6 visual anchors, glossary, roadmap, cheatsheet**) (Antigravity).
- [x] Bundled offline KaTeX `v0.19.5` into `courses/linear-algebra/vendor/katex/` (23 files, 548.2 KB) (Antigravity).
- [x] Registered `linear-algebra` in root `courses.json` and wrote complete frontend + validator specification in `docs/SPEC-linear-algebra.md` (Antigravity).
- [x] **Codex Task 1** — Implemented the course validator in `scripts/validate_linear_algebra.mjs` and integrated it with `scripts/validate_data.mjs`. Replaced the unsupported nested `\reflectbox` expression in option B of `la-mid-005` with KaTeX-compatible ascending dots. No answer changed.
- [x] **Codex Task 2** — Implemented six interactive SVG diagrams in `courses/linear-algebra/visuals.js` with live numerical results and presets.
- [x] **Codex Task 3** — Implemented the five views, offline PWA, math rendering, linked exercises, search, progress backups and mock exams. Shared grading, paper selection and priority calculations live in `study.js`. The course also saves `masteredIds`, `wrongMap` and `totalQuestions` for the existing portal.
- [ ] **Antigravity Final Review & Deploy**: Review Codex commits, spot-check math rendering, 17-question mock exam flow, interactive visuals, and portal integration; merge to `main` after user approval.

## 3. Files Added/Changed by Antigravity
- `courses.json` — Registered `linear-algebra` (`storageKey: "fer_v1_linear-algebra"`, accent `#1e4b8f`).
- `courses/linear-algebra/data/knowledge.json` — 7 chapters, 24 KPs, 100.0% weight, detailed explanations, glossaries, tables, examples, pitfalls, roadmap, cheatsheet.
- `courses/linear-algebra/data/questions.json` — 432 verified LaTeX questions from all 30 PDFs.
- `courses/linear-algebra/vendor/katex/` — Offline KaTeX v0.19.5 CSS/JS/auto-render/woff2 fonts.
- `docs/SPEC-linear-algebra.md` — Complete UI/UX, KaTeX, 17-question mock exam, 6 interactive visuals, PWA, and validator specification.
- `HANDOFF.md` — Updated for Codex handoff.

## 4. Verification Run So Far
- Verified `knowledge.json` (93.6 KB) and `questions.json` (604.7 KB): valid JSON, 0 invalid control chars, 0 stray `**` markdown bold, 0 unmatched `$` delimiters, exact `100.0%` exam weight across 24 KPs, every KP linked to `>= 2` questions.
- Verified `final_2023` (17 Qs) and `final_2024` (17 Qs) each match `5 fill_blank + 5 single_choice + 2 multi_choice + 5 short_answer`.

### Codex verification on 2026-12-30
- Passed `node --check` on the course scripts and Node tools. Both `node scripts/validate_linear_algebra.mjs` and `node scripts/validate_data.mjs` exit 0. The local KaTeX renderer parsed 8,777 math segments across the two data files.
- Passed all three suites in `node --test scripts/test_linear_algebra.mjs`, including 100 random papers with 17 distinct questions, 5/5/2/5 ordering and seven-chapter coverage.
- Tested the Pages subpath locally at desktop sizes 1280×800 and 1440×900 and mobile viewport 390×844. No console or HTTP errors observed. Opened all 432 questions and solutions at 390×844 with no page overflow or KaTeX errors. Chapter switches preserved scroll position on desktop and mobile.
- Exercised all six diagrams, inline practice and the 6-to-73 expansion, priority changes, wrong-book review, search, backup import, portal progress, both original exams, random redraw, pause, reload, timed submission, self-rating and duplicate-safe wrong-book import.
- Verified 33 cached URLs including all 20 WOFF2 fonts. Stopped the local server and reloaded successfully. Math solutions, an interactive conic and random exams worked offline.

## 5. Next action for Antigravity
Review the branch against `docs/SPEC-linear-algebra.md`. Spot-check the mathematical content against the source PDFs and check installation on a physical phone if available. Codex verified rendering and structure in browser viewports. No merge or Pages deployment was performed. Obtain user approval before merging to `main`.

## 6. Gotchas & Constraints
- **Relative paths only**: Must work under `https://<user>.github.io/final-exam-review/courses/linear-algebra/`.
- **Do not break LaTeX `\\` in matrices**: When formatting `\n` to `<br>` before calling KaTeX `renderMathInElement`, never corrupt LaTeX backslashes or `$$...$$` display blocks.
- **Keep related questions ABOVE explanation** in `知识点`, collapse >6 related questions with an expand button so large KPs (e.g. `kp-2-4` with 73 Qs) stay compact, and keep in-place chapter switching without scrolling to top.
- **No emoji as structural UI icons**: Use consistent inline SVGs across nav, tools, and status controls.
