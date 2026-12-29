# HANDOFF

> Single source of truth for switching between **Antigravity** and **Codex** in `final-exam-review`.
> Assume the next AI has **zero chat history**.

## Status
- **State**: `ready_for_handoff`
- **Last updated by**: Antigravity
- **Updated at**: 2026-12-29
- **Branch**: `feat/v3-mock-exams-glossary` (branched from `main` at `628ef2e`; live V2.2 remains untouched on `main`).

## 1. Goal & User Requirements (V3: 3 Mock Exams + Detailed KP Explanations & Glossary)
- **User request**:
  1. Import all 3 full mock exams (`计算思维期末模拟题（3套）`, 72 questions = 3 sets × 24 Qs: 15 choice + 4 short + 3 coding + 2 comprehensive) into the existing course bank (`questions.json` + linked in `knowledge.json`), supporting both 1-click full-set practice (`模拟卷一 / 二 / 三`) and per-KP practice / wrong-book integration.
  2. **Detailed KP Explanations & Technical Glossary (`知识点里面要解释详细，专有名词要解释`)**:
     - Enrich all **36 exam-required KPs** in `knowledge.json` with deeper, clearer, beginner-friendly step-by-step explanations covering both textbook and newly introduced mock-exam topics.
     - Add a structured `glossary` (`[{ "term": "...", "explain": "..." }]`, 3–6 key terms per exam-required KP) and render a clean **「📖 专有名词解释」** section inside `知识点速览` (strictly keeping **关联练习 ABOVE 知识点速览**!).
  3. Preserve 100% compatibility with existing `localStorage` (`fer_v1_computational-thinking-ai`), keep Website Ch 8 (`贪心算法`) and Ch 12 (`计算机网络`) as `excludedFromExam: true` (`0.0%`), keep exact `100.0%` exam weight sum across the 36 exam-required KPs, and keep the in-place `updateChapterSection()` fix (clicking chapter pills never jumps to top!).

## 2. Step Checklist
- [x] Branched `feat/v3-mock-exams-glossary` from `main` (`628ef2e`) (Antigravity).
- [x] Extracted all 72 mock exam questions verbatim from the uploaded `.docx` (including code indentation, tables, answers, scoring rubrics, and 21 Python-verified `pythonTutorial` entries), merged into `courses/computational-thinking-ai/data/questions.json` (`176 → 248` total, `231` exam-required), and linked every question to its exam-required KP in `knowledge.json` (Antigravity).
- [x] Updated `docs/SPEC.md` §5 with complete V3 schema, UI contract, and validator requirements (Antigravity).
- [ ] **Codex Task 1 — Detailed KP Explanations & Glossary (`courses/computational-thinking-ai/data/knowledge.json`)**:
  - Enrich all **36 exam-required KPs** (`!ch.excludedFromExam`) with detailed, easy-to-understand explanations (`intuition` + `summary`) — making sure all mock-exam concepts are clearly explained (confusion matrix TP/FP/TN/FN, accuracy/precision/recall & class imbalance, OLS linear regression/residual/SSE/$R^2$/correlation vs causation, Naive Bayes conditional independence & Laplace smoothing, BMP/audio digitization & UTF-8, compile/assemble/link/bytecode/PVM, CPU time & CPI, virtual memory & process isolation, Tower of Hanoi complexity & explicit stack, CNN local connectivity/weight sharing/receptive field/pooling translation invariance, DBSCAN vs K-means, RNN vanishing gradient, Transformer Q/K/V self-attention parallelism, self-supervised pretraining vs fine-tuning vs catastrophic forgetting, 4-element Prompt, CoT, RAG & hallucination, `temperature`, Python `/` vs `//` floor division, list reference rebinding, Caesar cipher `ord/chr`, set symmetric difference `^`).
  - Add structured `glossary: [{ term, explain }]` (3–6 key terms per exam-required KP).
  - Do NOT use markdown `**bold**` asterisks in prose (`rich()` only renders backticks `` `code` `` and `\n`); do NOT alter `id`, `examWeight` (must stay exact `100.0%`), `excludedFromExam`, or `relatedQuestionIds`.
- [ ] **Codex Task 2 — Frontend UI & Validator (`app.js`, `styles.css`, `sw.js`, `scripts/validate_data.mjs`)**:
  - `app.js` + `styles.css`:
    - Render `p.glossary` as a clean **「📖 专有名词解释」** block inside `<section class="body">` of `pointCard()` (strictly below `<section class="related">`).
    - Include `p.glossary` (`term` + `explain`) in global `search()` matching so searching any technical term jumps to its KP.
    - Add `mock_1: '模拟卷一（24题）'`, `mock_2: '模拟卷二（24题）'`, `mock_3: '模拟卷三（24题）'` to `sources` in `app.js` (so `刷题` source filter supports each mock set).
    - In `renderQuick()`（「考前速查」）, add compact 1-click buttons for **`▶ 模拟卷一（24题）`**, **`▶ 模拟卷二（24题）`**, **`▶ 模拟卷三（24题）`** alongside the official sample exam button.
    - Preserve `updateChapterSection()` in-place chapter switching and all V2.2 priority badges / exclusion logic.
  - `sw.js`: Bump cache version from `v7` to `v8` (keep `skipWaiting()` + network-first cache fallback).
  - `scripts/validate_data.mjs`:
    - Allow `'mock_1'`, `'mock_2'`, `'mock_3'` in `sources`.
    - Validate every exam-required KP has non-empty `glossary` (`term` + `explain`) and no stray `**...**` markdown bold in KP prose.
    - Update course assertions to `248` total (`231` exam), `mock_1 === 24`, `mock_2 === 24`, `mock_3 === 24`, `100.0%` exam weight sum.
  - Run `node --check courses/computational-thinking-ai/app.js && node --check courses/computational-thinking-ai/sw.js && node --check scripts/validate_data.mjs && node scripts/validate_data.mjs` and confirm exit `0`.
  - Update `HANDOFF.md` to `ready_for_review` and push `feat/v3-mock-exams-glossary`.
- [ ] **Antigravity Final Review & Deploy**: Review Codex commits on `feat/v3-mock-exams-glossary`, run desktop + `390x844` mobile browser QA, merge to `main`, and verify GitHub Pages build.

## 3. Files Changed on `feat/v3-mock-exams-glossary` (Committed by Antigravity)
- `courses/computational-thinking-ai/data/questions.json` — Added 72 mock exam questions (`q-m1-1..24`, `q-m2-1..24`, `q-m3-1..24`) with complete answers, explanations, rubrics, and 21 tested Python tutorials (`176 → 248` total).
- `courses/computational-thinking-ai/data/knowledge.json` — Linked all 72 mock question IDs into `relatedQuestionIds` of their matching exam-required KPs.
- `docs/SPEC.md` — Added Section 5 (V3 Specification).
- `HANDOFF.md` — Updated for V3 Codex handoff.

## 4. Verification / Commands Run & Results
- Executed all 21 new `pythonTutorial.code` scripts and all choice `codeSnippet`s with Python 3.12 → **all 21 passed with exit 0**.
- Verified exact counts: `mock_1: 24`, `mock_2: 24`, `mock_3: 24`, total `248` questions (`231` exam-required, `17` excluded in Ch 8 & Ch 12), `0` mock questions mapped to excluded chapters, `0` broken KP references.
- Note: `node scripts/validate_data.mjs` is NOT expected to pass until Codex updates it in Task 2 (because it currently still asserts V2 `176` total questions and does not yet include `mock_1/2/3` in `sources`).

## 5. Immediate Next Action
1. `git fetch origin && git checkout feat/v3-mock-exams-glossary && git pull` (do NOT modify `main`).
2. Read `HANDOFF.md` and `docs/SPEC.md` §5.
3. Complete **Codex Task 1** (enrich all 36 exam-required KPs in `knowledge.json` with detailed explanations + structured `glossary`) and **Codex Task 2** (`app.js`, `styles.css`, `sw.js` `v8`, `scripts/validate_data.mjs`).
4. Verify `node --check` + `node scripts/validate_data.mjs` exit `0`, update `HANDOFF.md` to `ready_for_review`, commit, and push `feat/v3-mock-exams-glossary`.

## 6. Decisions, Gotchas & Dead Ends
- **No markdown `**bold**` in JSON prose**: `rich()` in `app.js` only renders backticks `` `code` `` and `\n`, NOT `**...**`. Do not write `**...**` in `knowledge.json` explanations or glossary items (Python `**` power operator inside code is fine).
- **Keep `updateChapterSection()` intact**: Clicking a chapter tab in `知识点` must only update `#chapterBody` + `#chapterWeight` without calling `window.scrollTo(0, 0)`.
- **Keep `localStorage` compatible**: Never change `storageKey` (`fer_v1_computational-thinking-ai`) or existing question/KP IDs (`q-1-*`, `q-smp-*`, `q-cls-*`, `q-m1-*`, etc.).

