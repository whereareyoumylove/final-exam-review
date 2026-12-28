# HANDOFF

> Single source of truth for switching between **Antigravity** and **Codex** in `final-exam-review`.
> Assume the next AI has **zero chat history**.

## Status
- **State**: `ready_for_handoff`
- **Last updated by**: Antigravity
- **Updated at**: 2026-12-27
- **Branch / Commit**: `main` (initial architecture + full structured course data baseline)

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
- [ ] **Codex Task 1**: Implement data validation script `scripts/validate_data.mjs` per `docs/SPEC.md` §4 and verify `node scripts/validate_data.mjs` exits 0.
- [ ] **Codex Task 2**: Implement multi-course root portal (`index.html`, `portal.css`, `portal.js`) reading `courses.json` + localStorage progress preview.
- [ ] **Codex Task 3**: Implement 《计算思维与人工智能》 PWA frontend (`courses/computational-thinking-ai/index.html`, `styles.css`, `app.js`, `diagrams.js`, `manifest.webmanifest`, `sw.js`, `assets/icon.svg`) strictly following `docs/SPEC.md` §1–§3.
- [ ] **Antigravity Review & Deploy**: Review Codex PR(s), test locally in browser (desktop + mobile viewport), merge to `main`, and enable GitHub Pages.

## 3. Files Changed (Committed on `main`)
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
- Frontend UI and `scripts/validate_data.mjs`: **not yet implemented** (assigned to Codex).

## 5. Immediate Next Action
> Start here without asking the user to repeat context:
1. Read `AGENTS.md`, `HANDOFF.md`, and `docs/SPEC.md`.
2. On a feature branch (e.g. `feat/frontend-mvp`), implement `scripts/validate_data.mjs`, the root portal (`index.html`, `portal.css`, `portal.js`), and the 《计算思维与人工智能》 course PWA (`courses/computational-thinking-ai/index.html`, `styles.css`, `app.js`, `diagrams.js`, `manifest.webmanifest`, `sw.js`, `assets/icon.svg`) strictly adhering to `docs/SPEC.md`.
3. Run `node scripts/validate_data.mjs`, verify there are no JS console errors or broken relative paths, update `HANDOFF.md`, and open a PR (or push branch) for Antigravity review.

## 6. Decisions, Gotchas & Dead Ends
- **Design decisions**:
  - Zero-build pure static HTML/CSS/Vanilla JS so GitHub Pages deploys directly with no CI build failures and instant mobile load.
  - Only the 3 overlapping 2026 Shenzhen exam questions (`q-sz-1`, `q-sz-2`, `q-sz-3`) were included per user choice (Option A); non-overlapping C pointer/data-structure questions were excluded to stay focused on the 9-topic AI syllabus.
- **Gotchas to watch**:
  - **Relative paths everywhere**: GitHub Pages serves under `/final-exam-review/`, never hardcode `/data/...` or `/courses/...` from root.
  - **Knowledge card layout order**: Related practice questions MUST appear **above** the knowledge point explanation body (explicit user requirement).
  - **Python tutorials**: Render inside the answer/explanation section with clean monospace code block + copy button + step-by-step hand-calculation trace.
