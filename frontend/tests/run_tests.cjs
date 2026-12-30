/**
 * Reproducible automated unit tests for MovePlay AI Hand & Finger Gesture Platform.
 * Run with: `npm test` inside `frontend/`.
 */
const assert = require('node:assert/strict');
const path = require('node:path');
const { build } = require('esbuild');

const frontendRoot = path.resolve(__dirname, '..');

/** Build anatomically realistic 21-landmark hand for deterministic gesture engine testing. */
function makeHand({
  indexExtended = true,
  middleExtended = false,
  ringExtended = false,
  pinkyExtended = false,
  thumbExtended = false,
  pinching = false,
  shiftX = 0,
  shiftY = 0,
  handedness = 'Right',
  score = 0.94,
} = {}) {
  const lms = Array.from({ length: 21 }, () => ({ x: 0.5 + shiftX, y: 0.7 + shiftY, z: 0 }));
  // Wrist (0)
  lms[0] = { x: 0.5 + shiftX, y: 0.78 + shiftY, z: 0 };

  // MCP knuckles forming palm (palm height = 0.20)
  lms[5] = { x: 0.44 + shiftX, y: 0.58 + shiftY, z: 0 };
  lms[9] = { x: 0.50 + shiftX, y: 0.58 + shiftY, z: 0 };
  lms[13] = { x: 0.56 + shiftX, y: 0.59 + shiftY, z: 0 };
  lms[17] = { x: 0.61 + shiftX, y: 0.61 + shiftY, z: 0 };

  const setFinger = (mcp, pip, dip, tip, x, extended) => {
    lms[mcp] = { x: x + shiftX, y: 0.58 + shiftY, z: 0 };
    if (extended) {
      lms[pip] = { x: x + shiftX, y: 0.47 + shiftY, z: 0 };
      lms[dip] = { x: x + shiftX, y: 0.39 + shiftY, z: 0 };
      lms[tip] = { x: x + shiftX, y: 0.32 + shiftY, z: 0 };
    } else {
      lms[pip] = { x: x + shiftX, y: 0.54 + shiftY, z: 0 };
      lms[dip] = { x: x + shiftX, y: 0.60 + shiftY, z: 0 };
      lms[tip] = { x: x + shiftX, y: 0.64 + shiftY, z: 0 };
    }
  };

  setFinger(5, 6, 7, 8, 0.44, indexExtended || pinching);
  setFinger(9, 10, 11, 12, 0.50, middleExtended);
  setFinger(13, 14, 15, 16, 0.56, ringExtended);
  setFinger(17, 18, 19, 20, 0.61, pinkyExtended);

  // Thumb (1,2,3,4)
  lms[1] = { x: 0.41 + shiftX, y: 0.72 + shiftY, z: 0 };
  lms[2] = { x: 0.38 + shiftX, y: 0.64 + shiftY, z: 0 };
  if (pinching) {
    lms[3] = { x: 0.41 + shiftX, y: 0.46 + shiftY, z: 0 };
    lms[4] = { x: 0.44 + shiftX, y: 0.34 + shiftY, z: 0 }; // right next to index tip (0.44, 0.32)!
  } else if (thumbExtended) {
    lms[3] = { x: 0.33 + shiftX, y: 0.58 + shiftY, z: 0 };
    lms[4] = { x: 0.27 + shiftX, y: 0.53 + shiftY, z: 0 };
  } else {
    lms[3] = { x: 0.46 + shiftX, y: 0.63 + shiftY, z: 0 };
    lms[4] = { x: 0.52 + shiftX, y: 0.64 + shiftY, z: 0 };
  }

  return { landmarks: lms, worldLandmarks: [], handedness, score };
}

async function main() {
  const res = await build({
    stdin: {
      contents: [
        "export { cameraService } from './src/services/cameraService.ts';",
        "export * from './src/services/gestureSmoothing.ts';",
        "export * from './src/services/handGestureRecognition.ts';",
        "export * from './src/services/gameControlService.ts';",
        "export * from './src/services/analyticsService.ts';",
        "export { createInitialHud } from './src/games/types.ts';",
      ].join('\n'),
      resolveDir: frontendRoot,
      loader: 'ts',
    },
    bundle: true,
    platform: 'node',
    format: 'cjs',
    write: false,
  });

  const mod = { exports: {} };
  const fn = new Function('require', 'module', 'exports', res.outputFiles[0].text);
  fn(require, mod, mod.exports);

  const {
    cameraService,
    Point2DSmoother,
    VelocityTracker,
    HandGestureRecognizer,
    GameControlService,
    computeAnalyticsSummary,
    computeAchievements,
    buildLeaderboard,
    createInitialHud,
    formatDuration,
  } = mod.exports;

  // 1. Camera error mapping
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: { mediaDevices: { enumerateDevices: async () => [], getUserMedia: async () => {} } },
  });
  const mkErr = (name) => Object.assign(new Error(name), { name });
  assert.equal(cameraService.mapError(mkErr('NotAllowedError')).status, 'denied');
  assert.equal(cameraService.mapError(mkErr('NotFoundError')).status, 'unavailable');
  assert.equal(cameraService.mapError(mkErr('NotReadableError')).status, 'unavailable');

  // 2. Smoothing & velocity tracker
  const ps = new Point2DSmoother(0.5, 0.01);
  assert.deepEqual(ps.update({ x: 0.5, y: 0.5 }), { x: 0.5, y: 0.5 });
  assert.deepEqual(ps.update({ x: 0.502, y: 0.502 }), { x: 0.5, y: 0.5 }); // dead-zone suppresses jitter

  const vt = new VelocityTracker(120);
  vt.push({ x: 0.2, y: 0.5 }, 0);
  const v = vt.push({ x: 0.5, y: 0.5 }, 100);
  assert.ok(v.speed > 2.5);

  // 3. No hand -> Show Hand in Frame
  const rec = new HandGestureRecognizer();
  rec.configure({ cursorSmoothingAlpha: 1, cursorDeadZone: 0 }, false);
  const none = rec.evaluate([], 0);
  assert.equal(none.handDetected, false);
  assert.equal(none.statusMessage, 'Show Hand in Frame');

  // 4. Index finger pointing
  const pt = rec.evaluate([makeHand({ indexExtended: true })], 100);
  assert.equal(pt.handDetected, true);
  assert.equal(pt.currentGesture, 'POINT');
  assert.equal(pt.statusMessage, 'Hand Detected');
  assert.equal(pt.activeHandedness, 'Right');

  // 5. Thumb-index pinch (multiple closing frames pass EMA smoother; single edge trigger, NO repeat while held!)
  const pinchFrames = [340, 370, 400, 430].map((ts) =>
    rec.evaluate([makeHand({ pinching: true })], ts)
  );
  const pStart = pinchFrames.find((f) => f.pinchJustStarted);
  assert.ok(pStart, 'Expected pinchJustStarted to fire once while closing fingers');
  assert.equal(pStart.isPinching, true);
  assert.equal(pStart.currentGesture, 'PINCH');
  assert.equal(pinchFrames.filter((f) => f.pinchJustStarted).length, 1);

  const pHeld = rec.evaluate([makeHand({ pinching: true })], 520);
  assert.equal(pHeld.isPinching, true);
  assert.equal(pHeld.pinchJustStarted, false); // must NOT repeat while held!

  rec.evaluate([makeHand({ indexExtended: true, thumbExtended: true })], 600);
  rec.evaluate([makeHand({ indexExtended: true, thumbExtended: true })], 630);
  const pRelease = rec.evaluate([makeHand({ indexExtended: true, thumbExtended: true })], 660);
  assert.equal(pRelease.isPinching, false);

  // 6. Fast finger swipe right
  rec.reset();
  rec.evaluate([makeHand({ indexExtended: true, shiftX: -0.25 })], 1000);
  const sw = rec.evaluate([makeHand({ indexExtended: true, shiftX: 0.15 })], 1080);
  assert.equal(sw.swipeDirection, 'RIGHT');
  assert.equal(sw.currentGesture, 'SWIPE_RIGHT');

  // 7. Open palm hold -> Pause
  rec.reset();
  const palm = makeHand({ indexExtended: true, middleExtended: true, ringExtended: true, pinkyExtended: true, thumbExtended: true });
  rec.evaluate([palm], 2000);
  const pMid = rec.evaluate([palm], 2250);
  assert.equal(pMid.currentGesture, 'OPEN_PALM');
  assert.equal(pMid.pauseTriggered, false);
  const pDone = rec.evaluate([palm], 2650);
  assert.equal(pDone.pauseTriggered, true);

  // 8. Closed fist hold -> Restart confirmation
  rec.reset();
  const fist = makeHand({ indexExtended: false, middleExtended: false, ringExtended: false, pinkyExtended: false, thumbExtended: false });
  rec.evaluate([fist], 5000);
  const fDone = rec.evaluate([fist], 5750);
  assert.equal(fDone.currentGesture, 'CLOSED_FIST');
  assert.equal(fDone.restartTriggered, true);

  // 9. GameControlService single-click bridge
  const ctl = new GameControlService();
  ctl.pushHandState(pStart);
  ctl.pushHandState(pHeld);
  const snap1 = ctl.consumeFrameInput();
  assert.equal(snap1.pinchClicked, true);
  const snap2 = ctl.consumeFrameInput();
  assert.equal(snap2.pinchClicked, false);
  assert.equal(createInitialHud('finger-pop', 250).highScore, 250);

  // 10. Analytics with new finger-game IDs
  const sessions = [
    {
      id: '1', gameId: 'finger-pop', gameTitle: 'Finger Pop Challenge', score: 620,
      durationSeconds: 60, difficulty: 'medium', playedAt: new Date().toISOString(),
      jumps: 28, squats: 0, moveLeft: 0, moveRight: 0, movementAccuracy: 91,
    },
    {
      id: '2', gameId: 'finger-slice', gameTitle: 'Finger Slice', score: 480,
      durationSeconds: 60, difficulty: 'hard', playedAt: new Date().toISOString(),
      jumps: 0, squats: 22, moveLeft: 0, moveRight: 0, movementAccuracy: 87,
    },
  ];
  const summary = computeAnalyticsSummary(sessions);
  assert.equal(summary.totalScore, 1100);
  assert.equal(summary.bestScoreByGame['finger-pop'], 620);
  assert.equal(summary.averageAccuracy, 89);
  const badges = computeAchievements(summary, sessions);
  assert.equal(badges.find((b) => b.id === 'jump-starter').title, 'Pinch Pro');
  assert.equal(badges.find((b) => b.id === 'jump-starter').unlocked, true);
  const board = buildLeaderboard({ username: 'me', displayName: 'Me', bio: '', fitnessGoal: '', createdAt: '' }, summary, []);
  assert.equal(board[0].rank, 1);
  assert.equal(formatDuration(90), '1m 30s');

  console.log('ALL_HAND_GESTURE_TESTS_PASSED (10/10 suites)');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
