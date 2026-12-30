# MovePlay AI — Testing & Verification Report

## Automated Test Results (Verified in CI / Local Sandbox)

### Frontend Unit Tests (`cd frontend && npm test`)
- **Camera error mapping:** `NotAllowedError`, `NotFoundError`, `NotReadableError`, `OverconstrainedError`, `SecurityError`, `AbortError`.
- **Pose visibility & framing feedback:** `no_person` (`"Move into Camera Frame"`), `partial_body` (missing knees/ankles), `full_body` (`"Person Detected"`).
- **Angle calculation & smoothing:** `90°`, knee flexion calculation, EMA smoother.
- **Accessibility scaling:** Seated / Reduced-Movement mode and sensitivity presets (`low` / `balanced` / `high`).
- **Calibration & movement recognition:** Median baseline calibration, single-event jump + cooldown, squat rep cycle + shallow-bend rejection, mirror-aware lateral movement.
- **MovementBridge:** Event-ID deduplication, cooldown gating, edge-triggered lane switching, HUD initialization.
- **Analytics & leaderboard:** Aggregation, daily/weekly buckets, `null` accuracy exclusion, achievements, ranking sort, duration formatting.

### Backend API Tests (`backend\.venv\Scripts\python.exe -m pytest backend\tests\test_api.py -v`)
- `test_health_check`
- `test_register_login_me_and_logout_revocation`
- `test_profile_update_and_user_isolation`
- `test_game_session_validation_stats_and_video_rejection`
- `test_leaderboard_overall_and_filtered_by_game`

## Remaining Manual Hardware Checks (Require Physical Webcam & Live PostgreSQL)

Because this build was verified in a headless environment without a physical webcam or running PostgreSQL daemon, complete these checks on your target machine before presenting:

1. **Webcam & MediaPipe Live Test:** Start `cd frontend && npm run dev`, visit `/pose-tracker`, test denying permission (error card shown), then allow permission, confirm skeleton aligns over your real body, and click **Stop Camera** to verify the hardware webcam indicator turns off immediately.
2. **Real Body Movement Controls Test:** Calibrate standing position on `/pose-tracker` and `/play/motion-runner`, then physically test `JUMP`, `SQUAT`, `MOVE_LEFT`, and `MOVE_RIGHT`. Also test **Seated Mode** in `/settings`.
3. **Browser Persistence & Refresh Test:** Complete a game run, edit your profile on `/analytics`, refresh (`F5`), and verify profile, history, badges, and leaderboard persist.
4. **Live PostgreSQL Integration Test:** Create PostgreSQL database `moveplay_ai`, configure `backend/.env` and `frontend/.env`, start FastAPI with `uvicorn`, register a real user via the Sign In modal, complete a game, and verify rows appear in `users`, `game_sessions`, `game_scores`, and `user_statistics`.
5. **Screenshots:** Capture the screenshots listed in `docs/screenshots/README.md` during your live browser session.
