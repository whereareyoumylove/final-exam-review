# HANDOFF

> Single source of truth for switching between **Antigravity** and **Codex** in `final-exam-review`.
> Assume the next AI has **zero chat history**.

## Status
- **State**: `ready_for_review`
- **Last updated by**: Codex
- **Updated at**: 2026-12-28
- **Branch**: `feat/frontend-mvp`, based on `main` at `a250eb8`. Review before merging or deploying.

## 1. Goal & User Requirements
- **Overall goal**: Build a multi-course pure-static final exam review website repository (`final-exam-review`), hosted on GitHub Pages with mobile-first PWA support and localStorage persistence, starting with **《计算思维与人工智能》**.
- **Explicit user requirements**:
  1. Multi-course repository (`final-exam-review`, public) with a root portal so future courses can be added easily via `courses.json`.
  2. Primary focus: **刷题** (91 questions: all 40 PDF original questions + 3 overlapping 2026 Shenzhen real exam questions + 48 expanded interactive single-choice/true-false/fill-blank questions).
  3. **知识点速览** (9 chapters + Chapter 10 考前速查) — **CRITICAL**: **each knowledge point must display/link multiple related practice questions directly ABOVE the knowledge point explanation** ("在知识点的上面有多个相关题目").
  4. **错题本** — auto-collects wrong answers & self-marked "不会" items, supports wrong-only practice, marking mastered to remove, and localStorage + JSON backup/restore.
  5. **Python 编程教程内嵌于答案中** — already authored inside `questions.json` (`pythonTutorial`, 16 verified runnable Python tutorials); UI must render them cleanly inside the answer panel with copy button and hand-calculation trace.
  6. Reference UX: `https://nuki019.github.io/xg-flashcards-pwa/` (compact topbar, hero progress card, mobile-friendly PWA, pure static zero-build HTML/CSS/JS, relative paths for GitHub Pages subpath).
  7. Division of labor: **User explicitly requested handing code-writing tasks to Codex** while Antigravity handles architecture, data extraction/structuring, and PR review/preview.

## 2. Step Checklist
- [x] Created public GitHub repo `whereareyoumylove/final-exam-review` (Antigravity).
- [x] Established `AGENTS.md`, `README.md`, `.nojekyll`, `.gitignore`, `courses.json`, and full frontend & validation specification in `docs/SPEC.md` (Antigravity).
- [x] Extracted and structured 9 chapters (25 knowledge points) + Chapter 10 cheatsheet into `courses/computational-thinking-ai/data/knowledge.json` (Antigravity).
- [x] Authored 91 validated questions (32 PDF exercises + 8 PDF self-test + 3 2026 Shenzhen overlapping real exam + 48 expanded questions + 16 executed-and-verified Python tutorials) into `courses/computational-thinking-ai/data/questions.json` (Antigravity).
- [x] **Codex Task 1**: Implement data validation script `scripts/validate_data.mjs` per `docs/SPEC.md` §4 and verify `node scripts/validate_data.mjs` exits 0.
- [x] **Codex Task 2**: Implement multi-course root portal (`index.html`, `portal.css`, `portal.js`) reading `courses.json` + localStorage progress preview.
- [x] **Codex Task 3**: Implement 《计算思维与人工智能》 PWA frontend (`courses/computational-thinking-ai/index.html`, `styles.css`, `app.js`, `diagrams.js`, `manifest.webmanifest`, `sw.js`, `assets/icon.svg`) strictly following `docs/SPEC.md` §1–§3.
- [ ] **Antigravity Review & Deploy**: Review Codex PR(s), test locally in browser (desktop + mobile viewport), merge to `main`, and enable GitHub Pages.

## 3. Implementation and baseline

### Frontend commits on `feat/frontend-mvp`
- `37d9100` adds the dependency-free Node validator in `scripts/validate_data.mjs`.
- `f41682a` adds `index.html`, `portal.css` and `portal.js`. The portal reads the course registry and refreshes progress on history navigation and storage changes.
- `56b10aa` adds the seven course PWA files listed in Task 3. The quiz, knowledge cards and wrong-answer notebook share the same grading, explanation and tutorial components. All ten figures are inline SVG. The original JSON data is unchanged.

### Baseline on `main`
- `.nojekyll`, `.gitignore` — Static GitHub Pages setup & git ignores.
- `AGENTS.md` — Antigravity × Codex collaboration rules & GitHub Pages relative-path constraints.
- `README.md` — Project guide and multi-course onboarding instructions.
- `courses.json` — Root multi-course registry (1st entry: `computational-thinking-ai`).
- `docs/SPEC.md` — Complete JSON schema, UI/UX requirements, SVG diagram list, and validation script contract for Codex.
- `courses/computational-thinking-ai/data/knowledge.json` — 9 chapters (25 KPs, each linking 3–5 questions) + Chapter 10 cheatsheet.
- `courses/computational-thinking-ai/data/questions.json` — 91 questions + 16 verified Python tutorials.

## 4. Verification / Commands Run & Results
- Verified JSON validity, bidirectional `knowledgePointId` ↔ `relatedQuestionIds` cross-references, `chapterId` alignment, option keys, `acceptedAnswers`, and allowed `diagramId` whitelist: **0 errors**.
- Executed all 16 embedded `pythonTutorial.code` snippets with Python 3.12: **16/16 passed**, outputs match hand-calculation answers.
- Codex ran `node scripts/validate_data.mjs` successfully (exit 0). It reported 25 points, 91 questions, 32 PDF exercises, 8 PDF self-tests, 3 Shenzhen exam questions, 48 expanded questions and 16 tutorials. All 18 deliberately invalid fixture variants exited 1, including malformed JSON, duplicate IDs, invalid links, answer types and diagrams.
- `node --check` passed for the portal, app, diagrams and service worker. `git diff --check` passed.
- Local verification used Playwright with Edge and a temporary HTTP server mounted at `/final-exam-review/` (desktop and 320–390 px mobile widths). The project needs no runtime or build dependencies. No page exceptions, console errors, HTTP errors or requests outside the project subpath were observed.
- Exercised correct grading or self-assessment across all 91 questions and compared all 16 tutorial code blocks to the JSON. Tested clipboard copy, incorrect answers, repeated mistakes, manual removal, wrong-only drills, full-width and case-insensitive inputs, answer reveal, keyboard navigation, search, quick checks, JSON download/clear/restore and rejection of an invalid backup. Verified portal counters after returning from the course.
- Checked all 25 cards for exact linked-question order before the explanation, tested inline practice and point drills, and visually inspected all ten SVGs. Edge reported no installability errors. After the first online visit, offline course reload, grading and knowledge navigation passed. Physical phone installation and live Pages deployment remain untested.

## 5. Immediate Next Action
1. Antigravity should review the diff from `main` to `feat/frontend-mvp`, then rerun `node scripts/validate_data.mjs`.
2. From the parent of the repository, run `python -m http.server 8080 --bind 127.0.0.1` and visit `http://127.0.0.1:8080/final-exam-review/`. Use a fresh browser profile for offline testing.
3. After review, merge and enable GitHub Pages from `main` at the repository root. Verify the live subpath, phone home-screen installation and offline relaunch.

## 6. Decisions, Gotchas & Dead Ends
- **Design decisions**:
  - Zero-build pure static HTML/CSS/Vanilla JS so GitHub Pages deploys directly with no CI build failures and instant mobile load.
  - Only the 3 overlapping 2026 Shenzhen exam questions (`q-sz-1`, `q-sz-2`, `q-sz-3`) were included per user choice (Option A); non-overlapping C pointer/data-structure questions were excluded to stay focused on the 9-topic AI syllabus.
- **Gotchas to watch**:
  - **Storage**: The registry's `storageKey` identifies the course. Exported JSON contains `courseId`, `totalQuestions`, `masteredIds`, `wrongMap` (question ID to current error count), `todayCount`, local `date`, `checkedPitfalls` and `lastView`. Correct answers remove the current wrong entry. Viewing a solution alone does not count as an attempt. A drill keeps its question order while grading.
  - **Cache updates**: Increment the cache version in `sw.js` whenever changing precached assets or JSON. The service worker is scoped to the course. The root course directory portal requires a network connection.
  - **Relative paths everywhere**: GitHub Pages serves under `/final-exam-review/`, never hardcode `/data/...` or `/courses/...` from root.
  - **Knowledge card layout order**: Related practice questions MUST appear **above** the knowledge point explanation body (explicit user requirement).
  - **Python tutorials**: Render inside the answer/explanation section with clean monospace code block + copy button + step-by-step hand-calculation trace.
