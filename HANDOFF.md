# HANDOFF

> Single source of truth for switching between **Antigravity** and **Codex** in `final-exam-review`.
> Assume the next AI has **zero chat history**.

## Status
- **State**: `ready_for_review`
- **Last updated by**: Antigravity
- **Updated at**: 2026-12-30
- **Branch**: `feat/course-linear-algebra` (branched from `main`; does not touch `main`).

## 1. Current State & User Decisions
- `courses/linear-algebra/` (`代数与几何（线性代数）`) is complete on `feat/course-linear-algebra` with:
  - **432 real PDF/PPT questions** (100% extracted from all 30 uploaded files; **0 synthetic/AI-invented questions**).
  - **Line-by-line KP reclassification completed**: All 432 questions audited and 79 previously misclassified items moved to their exact knowledge points across the 7 chapters / 24 KPs (exact `100.0%` exam weight; Ch 2 balanced to `43/38/35/45`, Ch 5 `kp-5-1` restored to `15`, Ch 6 `kp-6-1`/`kp-6-2` at `3/4` real questions).
  - Offline KaTeX `v0.19.5` (8,777 verified formula segments, 20 local WOFF2 fonts), 6 interactive SVG math visuals (`visuals.js`), 5 study tabs (`刷题` / `模考` / `知识点` / `错题本` / `速查`), official 17-question mock exam (`5 fill_blank + 5 single_choice + 2 multi_choice + 5 short_answer`), portal integration (`courses.json`), and PWA offline cache (`sw.js` at `v2`).
- **User scope decision**: Only perform items #1 (real PPT questions only, no self-created questions) and #2 (accurate KP reclassification); skip UI/SW modifications #3–#9.

## 2. Verification Summary
- `node --check` passed on all JS/MJS files.
- `node scripts/validate_linear_algebra.mjs`, `node scripts/validate_data.mjs`, and `node --test scripts/test_linear_algebra.mjs` all exit `0`.
- Verified desktop (`1280x800`) and mobile (`390x844`) viewports under the `/final-exam-review/` subpath: 0 horizontal overflow, 0 `.katex-error`, related questions strictly above explanation, in-place chapter switching preserves scroll position, all 6 interactive SVG visuals and 17-question mock exam functional, portal progress sync verified.

## 3. Next Action
- If the user uploads additional course PPTs (e.g., Quadratic Forms lecture slides or Week 17 tutorial), extract those real questions into `questions.json` and link them in `knowledge.json`, bump `sw.js` cache version, and rerun `node scripts/validate_linear_algebra.mjs`.
- Otherwise, merge `feat/course-linear-algebra` into `main` upon explicit user approval.
