# HANDOFF

> Single source of truth for switching between **Antigravity** and **Codex** in `final-exam-review`.
> Assume the next AI has **zero chat history**.

## Status
- **State**: `done`
- **Last updated by**: Antigravity (V2.2 textbook Ch 8–13 exclusion + explicit KP card priority tier badges + SW v6 network-first update)
- **Updated at**: 2026-12-29
- **Branch**: `main` (live on GitHub Pages at `https://whereareyoumylove.github.io/final-exam-review/`).

## 1. Goal & User Requirements (V2.2 Exam Scope Exclusion & Explicit KP Priority Badges)
- **Textbook scope mapping** (from user's photographed TOC of《大学计算机——计算思维导论》, where textbook Ch 8–13 are NOT tested):
  - Website Ch 8 (`贪心算法`, 2 KPs, 7 Qs — maps to textbook Ch 9) and Website Ch 12 (`计算机网络、TCP/IP 与互联网+`, 3 KPs, 10 Qs — maps to textbook Ch 12) are marked `excludedFromExam: true`, weight set to `0.0%`, excluded from Top 5 / priority ranking & default quiz deck (`全部必考章节`, 159 exam questions), while kept viewable manually.
  - Website Ch 13 (`Python 程序设计`, 32.0%) is Prof. 孟文龙's 30-pt coding exam track and stays exam-required.
  - Freed `2.5%` redistributed across top exam-confirmed KPs (`kp-13-1`, `kp-13-2`, `kp-14-2`, `kp-14-3`, `kp-11-2`) so all 36 exam-required KPs sum to exactly `100.0%`.
- **Prominent Priority Display in `知识点` View**:
  - Every exam-required KP card now displays a color-coded priority tier & rank badge (`🔥 高优先 #1–#10`, `⚡ 中优先 #11–#24`, `低优先 #25–#36`), `考频 X.X%`, `推荐 Y.Y%`, and `全课优先度 #N/36` in BOTH `按章节查看` and `按全课优先度排行` modes.
  - Chapter pills in `知识点` show each chapter's weight % or `不考` tag.
  - Upgraded `sw.js` to `v6` with `skipWaiting()` + network-first cache fallback and smooth `controllerchange` auto-reload in `app.js` so users immediately get updates online.

## 2. Step Checklist
- [x] Marked Website Ch 8 & Ch 12 `excludedFromExam: true` (`examWeight: 0`) and rebalanced 36 exam-required KPs to `100.0%` in `courses/computational-thinking-ai/data/knowledge.json`.
- [x] Updated `scripts/validate_data.mjs` to enforce `examWeight === 0` on excluded chapters, `examWeight > 0` on exam chapters, and exact `100.0%` sum.
- [x] Updated `courses/computational-thinking-ai/app.js` and `styles.css`: default quiz skips excluded chapters (`159` exam Qs), hero progress tracks exam-required mastery, chapter pills display weight/`不考`, every KP card displays priority tier/rank/weight/share in both modes with live refresh on inline grading, and search supports excluded KPs/questions cleanly.
- [x] Upgraded `courses/computational-thinking-ai/sw.js` to `v6` (`skipWaiting()` + network-first with offline cache fallback) and added auto-update reload in `app.js`.
- [x] Verified `node --check`, `node scripts/validate_data.mjs`, and full desktop + `390x844` mobile browser QA (0 console errors, 0 horizontal overflow).
- [x] Committed and pushed to `main` and verified GitHub Pages deployment.

## 3. Files Changed in V2.2
- `courses/computational-thinking-ai/data/knowledge.json` — Added `excludedFromExam: true` and `examWeight: 0` on Ch 8 & Ch 12; rebalanced 36 exam KPs to `100.0%`.
- `courses/computational-thinking-ai/app.js` — Added `excludedChapters`, exam-pool progress/quiz filtering, `priorityTier()`, `refreshLearnPriority()`, chapter pill weight/`不考` tags, full-card priority badges in both modes, search tag updates, and SW auto-update.
- `courses/computational-thinking-ai/styles.css` — Added `.prio-pill` (`.prio-high`/`.prio-mid`/`.prio-low`/`.prio-off`), `.card-share`, `.chapters .ch-tag`, `.chapters button.excluded`, and `.point.excluded`.
- `courses/computational-thinking-ai/sw.js` — Upgraded to `v6` with `self.skipWaiting()` and network-first with cache fallback.
- `scripts/validate_data.mjs` — Added `excludedFromExam` weight checks and exam/excluded count logging.
- `HANDOFF.md` — Updated for V2.2 release.

## 4. Verification / Commands Run & Results
- `node --check courses/computational-thinking-ai/app.js && node --check courses/computational-thinking-ai/sw.js && node --check scripts/validate_data.mjs && node scripts/validate_data.mjs` → **exit 0** (`14 章（不考 2 章）· 41 个知识点（必考 36，不考 5）· 总题数 176（必考 159）· 必考权重合计 100.0% · 数据校验通过`).
- Browser QA (`1280x712` desktop & `390x844` mobile):
  - Quiz defaults to `全部必考章节` (`159` questions) and hero shows `必考已掌握 0 / 159 题`; selecting `8. 贪心算法（不考）` loads its 7 questions.
  - Knowledge view Top 5 (`必考总权 100.0%`) and `按全课优先度排行` (`36` cards) exclude Ch 8 & Ch 12 completely.
  - Every exam KP card in `按章节查看` shows `🔥 高优先` / `⚡ 中优先` / `低优先` + `考频 %` + `推荐 %`; inline answering updates BOTH `#priorityBox` and the visible KP card live (`推荐 9.0%` → `11.8%`).
  - 0 console errors, 0 horizontal overflow on mobile.

## 5. Immediate Next Action
- V2.2 is live on `main`. Ready for any next course or user request (follow Mandatory Two-Step Pre-Work for any new feature/course).

## 6. Decisions, Gotchas & Dead Ends
- **Why users previously missed V2.1 priority UI**: Older `sw.js` (`v4`/`v5`) was cache-first without `skipWaiting()`, keeping open tabs on stale assets. Switching `sw.js` `v6` to `skipWaiting()` + network-first with offline cache fallback ensures online reloads always pick up new deployments immediately while preserving offline PWA functionality.
- **No `localStorage` schema break**: `state.masteredIds` and `state.wrongMap` keep all IDs (including any legacy Ch 8/12 history) without breaking backup import/export.

