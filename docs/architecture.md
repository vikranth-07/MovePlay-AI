# MovePlay AI — Architecture (v1.0)

## System Diagram

```
[Webcam] --> cameraService.ts --> poseDetectionService.ts (MediaPipe 33 landmarks, local WASM/WebGL)
                                        |
                                        +--> landmarkRenderer.ts (HTML Canvas skeleton overlay)
                                        |
                                        +--> calibrationService.ts (Median neutral stance)
                                        |
                                        +--> motionRecognition.ts (EMA, hysteresis, cooldowns)
                                                |
                                                +--> MovementBridge --> Phaser 3 Scenes
                                                |      (MotionRunner, SquatChallenge,
                                                |       TargetCatcher, BalanceChallenge)
                                                |
                                                +--> useUserStats (localStorage + FastAPI sync)
                                                        |
                                                        +--> FastAPI Backend (JWT + SQLAlchemy + PostgreSQL)
                                                             (User, GameSession, GameScore,
                                                              UserStatistics, RevokedToken)
```

## Key Architectural Decisions

1. **Strict Separation of Concerns:** React UI never performs pose angle math or Phaser game loop logic.
2. **No Fake AI / No Fake Stats:** Every service reports honest uninitialized/empty states when no camera or backend is present. Zero simulated poses, fake scores, or bot leaderboard rows.
3. **Adaptive Performance:** Duplicate video frames are skipped, inference cadence scales automatically with device latency, React UI updates throttle to ~10 Hz while `<canvas>` updates in real time, and Vite splits `react-vendor`, `phaser`, and `mediapipe` into separate chunks alongside lazy-loaded heavy routes.
4. **Accessibility Built In:** Seated/Reduced-Movement mode and Movement Sensitivity (`low`/`balanced`/`high`) flow directly into `resolveMovementThresholds()`. Colorblind-safe shapes, high contrast, larger text, reduced CSS motion, and opt-in keyboard test controls are supported.
5. **Security & Privacy:** Video stays in browser memory only. Backend uses `bcrypt` hashing, signed JWT tokens with server-side `RevokedToken` logout, CORS allowlist, and `extra="forbid"` Pydantic validation.
