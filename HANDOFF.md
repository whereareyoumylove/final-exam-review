# HANDOFF

> Single source of truth for switching between **Antigravity** and **Codex** in `final-exam-review`.
> Assume the next AI has **zero chat history**.

## Status
- **State**: `ready_for_codex`
- **Last updated by**: Antigravity
- **Updated at**: 2026-12-30
- **Branch**: `feat/course-linear-algebra`

## 1. Current Context & User Decisions (Post-V1 Polish Pass)
- V1 of `courses/linear-algebra/` (432 real PDF/PPT questions, 7 chapters / 24 KPs, offline KaTeX `v0.19.5`, 6 interactive SVG visuals, 5 views + 17-question mock exam, PWA) passed initial review at `8a88b30`.
- **Strict user constraints for this optimization pass**:
  - **DO NOT invent/create synthetic questions** (100% real PDF/PPT questions only; user may upload more course PPTs later).
  - **DO NOT implement**: math symbol input toolbar on `fill_blank` (#6), percentage/point score estimation on mock exams (#7), or `sw.js` caching strategy rewrite (#9 — keep existing network-first strategy, only bump cache version string `v1` → `v2` so updated assets/JSON take effect).
- **Antigravity completed**:
  - Line-by-line audit of all 432 questions and precise reclassification of **79 misclassified questions** across the 24 KPs in `knowledge.json` and `questions.json` (e.g. balanced Ch 2 from `15/40/34/73` to `43/38/35/45`, Ch 5 `kp-5-1` from `8` to `15`, Ch 6 `kp-6-1`/`kp-6-2` to `3/4`, etc., without altering any question ID, prompt, answer, or explanation). Verified `validate_linear_algebra.mjs`, `validate_data.mjs`, and `test_linear_algebra.mjs` all exit `0`.

## 2. Step Checklist for Codex (4 Approved UI/UX Polish Items Only)
- [x] Reclassify 79 questions to exact KPs across `knowledge.json` & `questions.json` without creating synthetic questions (Antigravity).
- [ ] **Codex Polish 1 — Related Question Status & Stem Preview (`app.js`, `styles.css`)**:
  - In `related(q, wrong)` inside `知识点` (and `错题本`), render a clear **status indicator** (`未做` / `已掌握` / `错题`) plus a concise **1-line stem preview** (strip outer TeX commands or render compact inline preview; when a generic stem like `"下列陈述错误的是（ ）。"` is shared by multiple questions, append option `A` snippet so identical stems are distinguishable at a glance).
- [ ] **Codex Polish 2 — Mobile First-Screen Space Optimization (`styles.css`, `app.js`)**:
  - On mobile (`<= 600px`), compress the `#progress` hero card into a compact single-row bar on `刷题`, and auto-collapse/hide the top brand row on downward scroll while keeping the 5-tab `<nav>` accessible so the question card starts much higher on `390x844`.
- [ ] **Codex Polish 3 — Collapsible Long KP Sections (`app.js`, `styles.css`)**:
  - In `pointCard(p)`, keep **关联练习题** ( strictly ABOVE explanation!), **直观理解** (`intuition`), and **交互图解** (`visualId`, if present) expanded by default.
  - Wrap the lengthy reference sections below (`核心要点`, `专有名词解释`, `高频公式` + `table`, `手算示范`, `避坑提示`) into clean collapsible `<details>` blocks (with a compact 1-click `展开/收起本卡全部讲解` toggle on the card) so chapter pages are scannable on mobile without 9,500px scrolling.
  - If global search jumps to a point (e.g. via a glossary term), ensure the matching section opens so the user sees why it matched.
- [ ] **Codex Polish 4 — Difficulty Badge & Filter (`app.js`, `styles.css`)**:
  - Display each question's existing `difficulty` (`1: 基础`, `2: 进阶`, `3: 综合`) in the question meta header and related-question row.
  - Add a difficulty filter (`全部难度` / `基础` / `进阶` / `综合`) in the `刷题` filter bar (and include it in `rebuild()`).
- [ ] **Cache Version Bump & Verification (`sw.js`)**:
  - Bump `version` in `courses/linear-algebra/sw.js` from `v1` to `v2` (**do not** change the fetch caching strategy).
  - Run `node --check` on all JS/MJS files, `node scripts/validate_linear_algebra.mjs`, `node scripts/validate_data.mjs`, and `node --test scripts/test_linear_algebra.mjs`.
  - Verify desktop + `390x844` mobile viewports (no horizontal overflow, 0 `.katex-error`, related questions strictly above explanation, in-place chapter switching preserves scroll), update `HANDOFF.md` to `ready_for_review`, and push `feat/course-linear-algebra`.

## 3. Gotchas & Constraints
- **Do NOT add synthetic questions**, **do NOT add math symbol input buttons**, **do NOT add mock exam point estimation**, and **do NOT rewrite `sw.js` fetch strategy**.
- **Relative paths only** (`./data/...`, `./vendor/katex/...`, `../../index.html`).
- **No emoji as UI icons** (use inline SVGs consistently).
- **Preserve in-place chapter switching** (`updateChapterSection()` must never jump to top).
