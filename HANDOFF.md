# HANDOFF

> Single source of truth for switching between **Antigravity** and **Codex** in `final-exam-review`.
> Assume the next AI has **zero chat history**.

## Status
- **State**: `ready_for_handoff`
- **Last updated by**: Antigravity
- **Updated at**: 2026-12-28
- **Branch**: `feat/kp-priority-weights` (branched from `main` at `75f494d`; V2 remains live on `main` while V2.1 priority weights UI is built on this branch).

## 1. Goal & User Requirements (V2.1 Knowledge Point Priority Recommendation & Weight %)
- **User request**: Add a weight-based priority review recommendation and weight percentage display to Knowledge Points (`知识点`), combining:
  1. **Static exam weight % (`examWeight`)** summing to exactly `100.0%` across all 41 KPs (calibrated from Prof. 孟文龙's 2026-12-30 official sample exam 30/20/30/20 score distribution + classroom quiz density), plus short `weightReason`.
  2. **Dynamic personal weakness boost** computed in real time from `localStorage` (`masteredIds` and `wrongMap`), so high-weight unmastered/missed KPs rise to the top while mastered KPs drop down.
  3. **UI layout (User chose Option 1)**:
     - Keep the existing 14-chapter tab navigation in `知识点`.
     - Add a compact **「🔥 优先复习推荐（Top 5）」** card at the top of `知识点` view (rank `#1~#5`, KP title clickable to jump/highlight, fixed `考频权重 X.X%`, dynamic `优先占比 Y.Y%`, `weightReason` + mastery/wrong status, and 1-click `▶ 专刷` button).
     - Show `权重 X.X%` badge on every KP card header (and chapter total weight `%` on chapter heading in chapter mode).
     - Add a lightweight toggle in `知识点` view: **「按章节查看」（default） / 「按全课优先度排行」**.
     - Keep `关联练习` strictly ABOVE `知识点速览` on every KP card!

## 2. Step Checklist
- [x] V2 full-syllabus (14 chapters, 41 KPs, 176 questions, 12 SVGs) merged to `main` and live on GitHub Pages (`75f494d`).
- [x] Calibrated `examWeight` (exact total = `100.0%` across all 41 KPs) and `weightReason` in `courses/computational-thinking-ai/data/knowledge.json` (Antigravity).
- [x] Updated `docs/SPEC.md` §3.2 View B & §4 with exact priority formula, UI contract, validator rules, and `sw.js` `v5` requirement (Antigravity).
- [ ] **Codex Task 1**: Update `scripts/validate_data.mjs` to validate `examWeight > 0`, non-empty `weightReason`, and `Math.abs(sum - 100) < 0.01`, printing total weight sum; verify exit 0.
- [ ] **Codex Task 2**: Update `courses/computational-thinking-ai/app.js`, `styles.css`, and `sw.js`:
  - Implement dynamic priority calculation per `docs/SPEC.md`:
    - `unmasteredRatio = (total - masteredCount) / total`
    - `wrongBoost = 1 + 0.35 * wrongCount`
    - `priorityScore = p.examWeight * (0.25 + 0.75 * unmasteredRatio) * wrongBoost`
    - `priorityShare = priorityScore / totalPriorityScore * 100`
  - Render compact **「🔥 优先复习推荐（Top 5）」** card at top of `知识点` view (clicking title jumps to KP even if currently in chapter mode on another chapter; clicking `▶ 专刷` starts KP drill; inline grading inside KP cards refreshes Top 5 & badges immediately!).
  - Add **「按章节查看」 / 「按全课优先度排行」** toggle in `知识点` view; show chapter total weight `%` in chapter mode and rank/chapter tag in priority-rank mode.
  - Display `考频权重 X.X%` badge (with `weightReason`) in every KP card header.
  - Bump `sw.js` cache version from `v4` to `v5`.
- [ ] **Antigravity Final Review & Deploy**: Review Codex commits on `feat/kp-priority-weights`, QA desktop + `390x844` mobile, merge to `main`, and verify GitHub Pages deploy.

## 3. Files Changed on `feat/kp-priority-weights` (Committed by Antigravity)
- `courses/computational-thinking-ai/data/knowledge.json` — Added `examWeight` (exact sum = `100.0%`) and `weightReason` to all 41 KPs.
- `docs/SPEC.md` — Specified dynamic priority formula, Top 5 card, view-mode toggle, weight badges, validator checks, and `sw.js` `v5`.
- `HANDOFF.md` — Updated for V2.1 Codex handoff.

## 4. Verification / Commands Run & Results
- Verified all 41 KPs have `examWeight` (clean tenths) and `weightReason`, exact total = `100.0%` (1000 tenths).
- Re-ran existing `node scripts/validate_data.mjs`: **exit 0** (all 14 chapters, 41 KPs, 176 questions valid).

## 5. Immediate Next Action
1. Pull and checkout `feat/kp-priority-weights` (do NOT modify `main`).
2. Read `HANDOFF.md` and updated `docs/SPEC.md` §3.2 View B & §4.
3. Implement Codex Tasks 1 & 2, verify `node scripts/validate_data.mjs` exits 0 and test desktop + 390px mobile (including live Top 5 re-ranking after inline answering a wrong/correct question and switching between 按章节查看 / 按全课优先度排行).
4. Update `HANDOFF.md` to `ready_for_review` and push `feat/kp-priority-weights`.

## 6. Decisions, Gotchas & Dead Ends
- **Top 5 jump behavior**: Clicking a Top 5 recommendation item in「按章节查看」mode must switch `chapter` to that KP's `chapterId` and scroll/highlight that card; in「按全课优先度排行」mode, simply scroll/highlight that card in place.
- **No `localStorage` schema break**: All priority scores are computed dynamically from existing `masteredIds` and `wrongMap`; no changes to `storageKey` or backup JSON format needed!
