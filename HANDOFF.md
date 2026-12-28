# HANDOFF

> Single source of truth for switching between **Antigravity** and **Codex** in `final-exam-review`.
> Assume the next AI has **zero chat history**.

## Status
- **State**: `ready_for_handoff`
- **Last updated by**: Antigravity
- **Updated at**: 2026-12-28
- **Branch**: `feat/v2-full-syllabus` (branched from `main` at `739d20a`; `main` stays live and unbroken on GitHub Pages while V2 frontend is implemented on this branch).

## 1. Goal & User Requirements (V2 Full-Syllabus Upgrade)
- **Context**: User uploaded all 15 official class slide decks from Prof. 孟文龙 (`2026-12-30` final exam), including a **complete official sample exam paper** embedded as images at the end of the 4th AI deck (选择题 30分 + 简答题 20分 + 编程题 30分 + 人工智能综合题 20分) plus classroom single/multi-choice quizzes.
- **V2 Requirements**:
  1. Preserve 100% compatibility with existing V1 `localStorage` progress (`storageKey: "fer_v1_computational-thinking-ai"`, all 91 V1 question IDs and `pit-1..pit-8` preserved).
  2. Support `multi_choice` questions (10 classroom multi-choice questions in `questions.json` where `answer` is an array of option keys).
  3. Support filtering by official exam sections (`examCategory`: `choice` 选择30分 / `short` 简答20分 / `coding` 编程30分 / `comprehensive` 综合/AI20分) and new sources (`official_sample` 官方样卷 / `class_quiz` 课堂原题).
  4. Add 2 new inline SVG diagrams in `diagrams.js` (`logic_gate_circuit` and `mlp_forward_graph`) for the official sample exam's gate-circuit and neural-network questions.
  5. Update `scripts/validate_data.mjs` to validate the V2 schema (14 chapters, 41 KPs, 176 questions, 12 diagrams, `multi_choice`, `examCategory`, new `source` values) and bump `sw.js` cache version to `v4`.

## 2. Step Checklist
- [x] V1 MVP built, verified, merged to `main`, and live on GitHub Pages (`739d20a`).
- [x] Parsed all 15 official course PDFs + extracted all 23 readable questions from Prof. 孟文龙's official 2026-12-30 sample exam paper + 39 classroom quizzes (Antigravity).
- [x] Created `feat/v2-full-syllabus` branch, updated `docs/SPEC.md` and `courses.json` (Antigravity).
- [x] Expanded `courses/computational-thinking-ai/data/knowledge.json` to **14 chapters, 41 KPs, 28 formulas, 11 pitfalls** (Antigravity).
- [x] Expanded `courses/computational-thinking-ai/data/questions.json` to **176 questions** (23 `official_sample`, 39 `class_quiz`, 40 PDF, 3 Shenzhen exam, 71 expanded; 28 verified Python tutorials; `examCategory` on every question) with **0 validation errors** and **28/28 Python tutorials executed cleanly** (Antigravity).
- [ ] **Codex V2 Task 1**: Update `scripts/validate_data.mjs` per `docs/SPEC.md` §4 (12 allowed diagrams, `multi_choice`, `examCategory`, `official_sample`/`class_quiz` sources, full stats output) and verify `node scripts/validate_data.mjs` exits 0.
- [ ] **Codex V2 Task 2**: Update `courses/computational-thinking-ai/diagrams.js` to add `logic_gate_circuit` and `mlp_forward_graph` (hiding final outputs in `quiz=true` mode where appropriate, crisp and non-overlapping on mobile).
- [ ] **Codex V2 Task 3**: Update `courses/computational-thinking-ai/app.js`, `styles.css`, and `sw.js`:
  - Add `multi_choice` UI (toggleable option chips +「提交答案」+「直接看答案」+ exact-set grading highlighting correct/missed/wrong options +「再练一次」; keyboard `1-6` toggle, `Enter` submit).
  - Upgrade Quiz view filters to cover `examCategory` (`选择题 (30分)` / `简答题 (20分)` / `编程题 (30分)` / `综合/AI (20分)`) + sources (`官方样卷（必刷）` / `课堂原题` / `PDF 原题` / `2026 深圳真题` / `含 Python 教程`) + types (`单选` / `多选` / `判断` / `填空` / `手算简答`).
  - In Cheatsheet view (`速查`), add a prominent shortcut button **「▶ 刷全套官方样卷（23题）」** alongside the 8 quick self-test questions, and update the heading from "第 10 章 考前速查" to "考前速查" (since Chapter 10 is now 计算思维与递归).
  - Ensure `restore()` seamlessly preserves V1 `localStorage` data (which has 91 `totalQuestions` and subset of `masteredIds`/`wrongMap`/`checkedPitfalls`).
  - Bump `sw.js` cache version from `v3` to `v4`.
- [ ] **Antigravity Final Review & Deploy**: Review Codex commits on `feat/v2-full-syllabus`, QA desktop + mobile (`390x844`), merge to `main`, and verify GitHub Pages rebuild.

## 3. Files Changed on `feat/v2-full-syllabus` (Committed by Antigravity)
- `docs/SPEC.md` — Updated schema, filter, `multi_choice`, 12-diagram list, and validator requirements for V2.
- `courses.json` — Updated course description & tags to reflect 14 chapters + official sample exam + 30-pt Python coding drills (kept `storageKey` unchanged).
- `courses/computational-thinking-ai/data/knowledge.json` — 14 chapters (41 KPs, each with >=3 linked questions), 28 formulas, 11 pitfalls (`pit-1..pit-8` preserved).
- `courses/computational-thinking-ai/data/questions.json` — 176 questions (`version: "2.0.0"`), all 91 V1 IDs preserved, `examCategory` added to all 176 items, 28 runnable Python tutorials.
- `HANDOFF.md` — Updated for V2 Codex handoff.

## 4. Verification / Commands Run & Results
- Python strict schema & bidirectional cross-reference check across 14 chapters, 41 KPs, 176 questions: **0 errors**.
- Executed all 28 embedded `pythonTutorial.code` snippets with Python 3.12: **28/28 passed**.
- Note: Existing V1 `scripts/validate_data.mjs` will fail until Codex completes V2 Task 1 (expected, because V1 validator does not yet know `multi_choice`, `official_sample`, `class_quiz`, and the 2 new diagrams).

## 5. Immediate Next Action
1. Pull and checkout `feat/v2-full-syllabus` (do NOT modify `main`).
2. Read `AGENTS.md`, `HANDOFF.md`, and updated `docs/SPEC.md`.
3. Complete **Codex V2 Tasks 1–3** on `feat/v2-full-syllabus`, run `node scripts/validate_data.mjs` (exit 0) and browser verification (desktop + 390px mobile, testing `multi_choice`, `官方样卷`, `logic_gate_circuit`, `mlp_forward_graph`, and V1→V2 `localStorage` compatibility).
4. Update `HANDOFF.md` to `ready_for_review` and push `feat/v2-full-syllabus`.

## 6. Decisions, Gotchas & Dead Ends
- **CRITICAL**: Keep `main` untouched until V2 frontend + validator are verified, so the user can continue studying on the live GitHub Pages site without interruption (exam is on `2026-12-30`!).
- **SVG Details for Codex (`diagrams.js`)**:
  - `logic_gate_circuit`: A & B enter OR gate box (`≥1`); C enters NOT gate box (`1` with inversion bubble `○`); outputs of OR and NOT enter AND gate box (`&`) → output `F`. (Do NOT print the truth table or formula in `quiz=true` mode!)
  - `mlp_forward_graph`: 3 columns — Input nodes `1`, `2` (squares) → Hidden nodes `3`, `4` (circles) → Output nodes `5`, `6` (circles), with directed edges and readable weight labels (`w13=-2, w23=3, w14=4, w24=-1, w35=1, w45=-1, w36=-1, w46=1`) or a compact inline weight legend box next to the graph so edges stay crisp and uncluttered!
- **V1 → V2 `localStorage` Migration**: `storageKey` stays `fer_v1_computational-thinking-ai`, all V1 question IDs and `pit-1..pit-8` are preserved, so existing V1 progress loads seamlessly without reset.
