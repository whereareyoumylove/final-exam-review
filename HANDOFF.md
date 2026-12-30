# HANDOFF

> Single source of truth for switching between **Antigravity** and **Codex** in `final-exam-review`.
> Assume the next AI has **zero chat history**.

## Status
- **State**: `done`
- **Last updated by**: Codex
- **Updated at**: 2026-12-30
- **Branch**: `main`
- The user approved merging and publishing linear algebra from `feat/course-linear-algebra` at `8ccef57` alongside the computational thinking course at `68f4acb`. GitHub Pages publishes the repository root on `main`.
- [Course portal](https://whereareyoumylove.github.io/final-exam-review/) · [Linear algebra](https://whereareyoumylove.github.io/final-exam-review/courses/linear-algebra/)

## Linear algebra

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
- `node --check` passed on all 13 tracked JS/MJS files. `node scripts/validate_linear_algebra.mjs` and `node scripts/validate_data.mjs` exited 0 with 8,770 KaTeX segments and 20 local fonts. All 7 tests in `node --test scripts/test_linear_algebra.mjs` passed, including 100 randomized papers.
- Invalid supplementary links were rejected in four in-memory validation cases covering unknown IDs, primary overlap, duplicates and malformed data.
- Playwright with Edge at `1280×800` and `390×844` under `/final-exam-review/` verified the portal, all 24 topic lists, priority view, both 6-question drills, unmastered filtering, shared progress, corrected grading, 17-question exam navigation, offline reload and KaTeX. No page or console errors, horizontal page overflow or KaTeX errors were observed.
- Both viewports also passed live status changes, combined difficulty filters, empty-result reset, all 24 note disclosures, offline keyboard reopening and in-place chapter switching. Chapter scroll positions stayed at 353px on desktop and 422px on mobile. The mobile progress strip measured 52px. Additional layout checks covered widths 320, 360, 600, 601, 768, 861 and 1041px.

Additional dedicated quadratic form exercises should come from further source material.

## Computational thinking and artificial intelligence

### 0. Latest Release Summary (V3.4 — Final Official Syllabus Alignment)
- Strictly aligned to official exam slide (`第1, 2, 3, 4, 5, 6, 14, 15章 + Python 4章`): Website Ch 4 (`搜索与推理`, 4 KPs, 14 Qs), Ch 8 (`贪心算法`, 2 KPs, 7 Qs), and Ch 12 (`计算机网络`, 3 KPs, 10 Qs) are marked `excludedFromExam: true` (`0.0%`), leaving **32** exam-required KPs summing to exact **100.0%** (**89.4%** on the 17 KPs directly tested on the 2025 real exam + **10.6%** on 15 supplementary exam KPs) and **476** exam-required questions out of **507** total.
- All 24 questions of the 2025 real exam (including Python Ch 3 OOP & Ch 4 PIL+NumPy) remain required; Quiz includes collapsible multi-select source picker (`#sourcePicker`), `sw.js` at `v13`.

### 1. Goal & User Requirements (V3: 3 Mock Exams + Detailed KP Explanations & Glossary)
- **User request**:
  1. Import all 3 full mock exams (`计算思维期末模拟题（3套）`, 72 questions = 3 sets × 24 Qs: 15 choice + 4 short + 3 coding + 2 comprehensive) into the existing course bank (`questions.json` + linked in `knowledge.json`), supporting both 1-click full-set practice (`模拟卷一 / 二 / 三`) and per-KP practice / wrong-book integration.
  2. **Detailed KP Explanations & Technical Glossary (`知识点里面要解释详细，专有名词要解释`)**:
     - Enrich all **36 exam-required KPs** in `knowledge.json` with deeper, clearer, beginner-friendly step-by-step explanations covering both textbook and newly introduced mock-exam topics.
     - Add a structured `glossary` (`[{ "term": "...", "explain": "..." }]`, 3–6 key terms per exam-required KP) and render a clean **「📖 专有名词解释」** section inside `知识点速览` (strictly keeping **关联练习 ABOVE 知识点速览**!).
  3. Preserve 100% compatibility with existing `localStorage` (`fer_v1_computational-thinking-ai`), keep Website Ch 8 (`贪心算法`) and Ch 12 (`计算机网络`) as `excludedFromExam: true` (`0.0%`), keep exact `100.0%` exam weight sum across the 36 exam-required KPs, and keep the in-place `updateChapterSection()` fix (clicking chapter pills never jumps to top!).

### 2. Step Checklist
- [x] Branched `feat/v3-mock-exams-glossary` from `main` (`628ef2e`) (Antigravity).
- [x] Extracted all 72 mock exam questions verbatim from the uploaded `.docx` (including code indentation, tables, answers, scoring rubrics, and 21 Python-verified `pythonTutorial` entries), merged into `courses/computational-thinking-ai/data/questions.json` (`176 → 248` total, `231` exam-required), and linked every question to its exam-required KP in `knowledge.json` (Antigravity).
- [x] Updated `docs/SPEC.md` §5 with complete V3 schema, UI contract, and validator requirements (Antigravity).
- [x] **Codex Task 1 — Detailed KP Explanations & Glossary (`courses/computational-thinking-ai/data/knowledge.json`)**:
  - Enrich all **36 exam-required KPs** (`!ch.excludedFromExam`) with detailed, easy-to-understand explanations (`intuition` + `summary`) — making sure all mock-exam concepts are clearly explained (confusion matrix TP/FP/TN/FN, accuracy/precision/recall & class imbalance, OLS linear regression/residual/SSE/$R^2$/correlation vs causation, Naive Bayes conditional independence & Laplace smoothing, BMP/audio digitization & UTF-8, compile/assemble/link/bytecode/PVM, CPU time & CPI, virtual memory & process isolation, Tower of Hanoi complexity & explicit stack, CNN local connectivity/weight sharing/receptive field/pooling translation invariance, DBSCAN vs K-means, RNN vanishing gradient, Transformer Q/K/V self-attention parallelism, self-supervised pretraining vs fine-tuning vs catastrophic forgetting, 4-element Prompt, CoT, RAG & hallucination, `temperature`, Python `/` vs `//` floor division, list reference rebinding, Caesar cipher `ord/chr`, set symmetric difference `^`).
  - Add structured `glossary: [{ term, explain }]` (3–6 key terms per exam-required KP).
  - Do NOT use markdown `**bold**` asterisks in prose (`rich()` only renders backticks `` `code` `` and `\n`); do NOT alter `id`, `examWeight` (must stay exact `100.0%`), `excludedFromExam`, or `relatedQuestionIds`.
- [x] **Codex Task 2 — Frontend UI & Validator (`app.js`, `styles.css`, `sw.js`, `scripts/validate_data.mjs`)**:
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
- [x] **Antigravity Final Review & Deploy**: Reviewed Codex commits (`a4024c5..811e4b8`) on `feat/v3-mock-exams-glossary`, ran `node --check` + `node scripts/validate_data.mjs` + desktop (`1280x712`) & mobile (`390x844`) browser QA, fast-forward merged to `main`, and verified GitHub Pages build.

### 3. Files Changed on `feat/v3-mock-exams-glossary`

### Codex changes after `2349d76`
- `a4024c5` expands the intuition and worked explanations for all 36 exam topics and adds 181 glossary entries. A structural comparison with `2349d76` confirmed that only `intuition`, `summary` and `glossary` changed. Both excluded chapters are identical to the baseline.
- `d04cf92` validates glossary size, uniqueness, required text and unsupported Markdown, and checks syllabus totals and paper composition. Each mock has 15 choice, 4 short, 3 coding and 2 comprehensive questions.
- `9c284be` renders definitions below the related practice area, searches terms and explanations, highlights the matched definition, and adds the three papers to the source filter and quick review. The service worker uses cache `v8` with the existing network-first strategy and immediate activation.

### Antigravity baseline
- `courses/computational-thinking-ai/data/questions.json` — Added 72 mock exam questions (`q-m1-1..24`, `q-m2-1..24`, `q-m3-1..24`) with complete answers, explanations, rubrics, and 21 tested Python tutorials (`176 → 248` total).
- `courses/computational-thinking-ai/data/knowledge.json` — Linked all 72 mock question IDs into `relatedQuestionIds` of their matching exam-required KPs.
- `docs/SPEC.md` — Added Section 5 (V3 Specification).
- `HANDOFF.md` — Updated for V3 Codex handoff and final release.

### 4. Verification / Commands Run & Results
- Executed all 21 new `pythonTutorial.code` scripts and all choice `codeSnippet`s with Python 3.12 → **all 21 passed with exit 0**.
- Verified exact counts: `mock_1: 24`, `mock_2: 24`, `mock_3: 24`, total `248` questions (`231` exam-required, `17` excluded in Ch 8 & Ch 12), `0` mock questions mapped to excluded chapters, `0` broken KP references.
- Codex ran `node --check` on `app.js`, `sw.js` and `scripts/validate_data.mjs`. All passed. `node scripts/validate_data.mjs` exited 0 with 14 chapters, 41 topics (36 required), 248 questions (231 required), 100.0% exam weight and 49 Python tutorials. All 47 deliberately invalid test fixtures exited 1.
- Local Edge tests at 1366×844 and 390×844 under the Pages subpath passed without console or HTTP errors. Verified 181 rendered definitions, related-question order on all 41 cards, in-place switching for every chapter, priority mode and badge updates, excluded topics, search by term and definition, and links to highlighted entries. Checked all 72 mock IDs, answer panels, tutorial presence and order, each source filter, quick launch, inline practice, wrong-answer tracking and offline search.
- A separate local test served V2.2 from `628ef2e`, recorded answers and one checked pitfall, then updated the same origin to `v8`. Cache `v7` was removed and offline reopening preserved mastered IDs, wrong counts, daily progress, the checklist and last view. The stored bank total updated from 176 to 248.
- Antigravity independent browser QA (`1280x712` desktop & `390x844` mobile on local subpath server): verified `必考已掌握 0 / 231 题`, `模拟卷一/二/三` source filter & 1-click launch from `速查`, highlighted Python tutorial on `q-m1-20`, global glossary search (`感受野` → direct scroll + `.term-hit` highlight), `📖 专有名词解释` below `关联练习`, 0px scroll jump on chapter tab clicks, 0 horizontal overflow on mobile, and 0 console errors.

### 5. Immediate Next Action
- V3 is complete, merged to `main`, and live on GitHub Pages. Ready for the user's next course or feature request (follow Mandatory Two-Step Pre-Work for any new feature/course).

### 6. Decisions, Gotchas & Dead Ends
- **No markdown `**bold**` in JSON prose**: `rich()` in `app.js` only renders backticks `` `code` `` and `\n`, NOT `**...**`. Do not write `**...**` in `knowledge.json` explanations or glossary items (Python `**` power operator inside code is fine).
- **Keep `updateChapterSection()` intact**: Clicking a chapter tab in `知识点` must only update `#chapterBody` + `#chapterWeight` without calling `window.scrollTo(0, 0)`.
- **Keep `localStorage` compatible**: Never change `storageKey` (`fer_v1_computational-thinking-ai`) or existing question/KP IDs (`q-1-*`, `q-smp-*`, `q-cls-*`, `q-m1-*`, etc.).
