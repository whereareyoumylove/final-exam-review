# HANDOFF

> Single source of truth for switching between **Antigravity** and **Codex** in `final-exam-review`.
> Assume the next AI has **zero chat history**.

## Status
- **State**: `done`
- **Last updated by**: Antigravity (completed full V2.1 implementation, QA, and release after Codex quota ran out)
- **Updated at**: 2026-12-29
- **Branch**: `main` (fast-forward merged from `feat/kp-priority-weights`, live on GitHub Pages at `https://whereareyoumylove.github.io/final-exam-review/`).

## 1. Goal & User Requirements (V2.1 Knowledge Point Priority Recommendation & Weight %)
- **User request**: Add a weight-based priority review recommendation and weight percentage display to Knowledge Points (`知识点`), combining:
  1. **Static exam weight % (`examWeight`)** summing to exactly `100.0%` across all 41 KPs (calibrated from Prof. 孟文龙's 2026-12-30 official sample exam 30/20/30/20 score distribution + classroom quiz density), plus short `weightReason`.
  2. **Dynamic personal weakness boost** computed in real time from `localStorage` (`masteredIds` and `wrongMap`), so high-weight unmastered/missed KPs rise to the top while mastered KPs drop down.
  3. **UI layout (User chose Option 1)**:
     - Keep the existing 14-chapter tab navigation in `知识点`.
     - Add a compact **「🔥 优先复习推荐（Top 5）」** card at the top of `知识点` view (rank `#1~#5`, KP title clickable to jump/highlight, fixed `考频 X.X%`, dynamic `推荐 Y.Y%`, `weightReason` + mastery/wrong status, and 1-click `▶ 专刷` button).
     - Show `权重 X.X%` badge on every KP card header (and chapter total weight `%` on chapter heading in chapter mode).
     - Add a lightweight toggle in `知识点` view: **「按章节查看」（default） / 「按全课优先度排行」**.
     - Keep `关联练习` strictly ABOVE `知识点速览` on every KP card!

## 2. Step Checklist
- [x] V2 full-syllabus (14 chapters, 41 KPs, 176 questions, 12 SVGs) merged to `main` and live on GitHub Pages (`75f494d`).
- [x] Calibrated `examWeight` (exact total = `100.0%` across all 41 KPs) and `weightReason` in `courses/computational-thinking-ai/data/knowledge.json`.
- [x] Updated `docs/SPEC.md` §3.2 View B & §4 with exact priority formula, UI contract, validator rules, and `sw.js` `v5` requirement.
- [x] Updated `scripts/validate_data.mjs` to validate `examWeight > 0`, non-empty `weightReason`, and `Math.abs(sum - 100) < 0.01`, logging `考频权重合计 100.0%`.
- [x] Implemented dynamic priority scoring, Top 5 priority recommendation card, `按章节查看 / 按全课优先度排行` toggle, KP & chapter weight badges, live `#priorityBox` update on inline grading, search-result weight display, and `sw.js` cache bump (`v4` → `v5`) in `app.js`, `styles.css`, and `sw.js`.
- [x] Verified syntax checks, data validation, and full desktop + `390x844` mobile browser QA (0 console errors, 0 horizontal overflow, live re-ranking confirmed).
- [x] Merged `feat/kp-priority-weights` into `main`, pushed to `origin`, and verified GitHub Pages build.

## 3. Files Changed in V2.1 (`feat/kp-priority-weights` → `main`)
- `courses/computational-thinking-ai/data/knowledge.json` — Added `examWeight` (exact sum = `100.0%`) and `weightReason` to all 41 KPs.
- `courses/computational-thinking-ai/app.js` — Added dynamic priority scoring (`pointMetrics`, `rankedPoints`), Top 5 card (`priorityCard`), `按章节查看 / 按全课优先度排行` mode toggle, KP & chapter weight badges, live `#priorityBox` refresh on inline practice, and search weight pill.
- `courses/computational-thinking-ai/styles.css` — Added desktop and mobile (`<=700px`) styles for `.priority`, `.learn-bar`, `.mode-switch`, `.weight-pill`, `.share-pill`, `.point-badges`, `.weight-reason`, and `.chapter-head`.
- `courses/computational-thinking-ai/sw.js` — Bumped cache version from `v4` to `v5`.
- `scripts/validate_data.mjs` — Added `examWeight` & `weightReason` validation and `100.0%` total weight assertion.
- `docs/SPEC.md` — Documented V2.1 priority formula, UI behavior, validator rules, and `sw.js` `v5`.
- `HANDOFF.md` — Updated with V2.1 completion & QA evidence.

## 4. Verification / Commands Run & Results
- `node --check courses/computational-thinking-ai/app.js && node --check courses/computational-thinking-ai/sw.js && node --check scripts/validate_data.mjs && node scripts/validate_data.mjs` → **exit 0** (`14 章 · 41 个知识点 · 总题数 176 · 考频权重合计 100.0% · 数据校验通过`).
- Browser QA on local HTTP server (`/final-exam-review/courses/computational-thinking-ai/`):
  - Desktop (`1280x712`) & Mobile (`390x844`): 0 console errors, 0 horizontal overflow (`scrollWidth <= innerWidth`).
  - Top 5 initial order verified (`13.2` 8.5%, `13.3` 8.0%, `14.2` 8.0%, `13.1` 7.5%, `13.4` 7.0%), `考频总权 100.0%`.
  - Clicking Top 5 `#1` switched to Chapter 13 (`本章权重 31.0%`) and highlighted `#kp-13-2`; answering an inline choice question wrong immediately updated `#priorityBox` live (`未掌握 4/4` → `错 1 题`, dynamic `推荐 8.5%` → `11.1%`).
  - `按全课优先度排行` rendered all 41 KPs sorted with rank/chapter tags and `当前推荐占比 %`; clicking Top 5 `#2` highlighted `#kp-13-3` in place; `▶ 专刷` filtered Quiz deck to 3 questions for KP 13.3.
  - Confirmed `关联练习` remains strictly above `知识点速览` on KP cards.

## 5. Immediate Next Action
- V2.1 is complete and deployed on `main`. Ready for the user's next course or feature request (remember to follow the Mandatory Two-Step Pre-Work protocol for any new feature/course).

## 6. Decisions, Gotchas & Dead Ends
- **Top 5 jump behavior**: Clicking a Top 5 recommendation item in「按章节查看」mode switches `chapter` to that KP's `chapterId` and scrolls/highlights that card; in「按全课优先度排行」mode, it scrolls/highlights that card in place.
- **No `localStorage` schema break**: All priority scores are computed dynamically from existing `masteredIds` and `wrongMap`; `storageKey` (`fer_v1_computational-thinking-ai`) and backup JSON format remain 100% compatible.
- **PWA cache refresh**: Remind users with already-open tabs to close and reopen the course page once online so `sw.js` `v5` activates.

