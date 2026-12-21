# Code0 Usage Log

## Entry 1
Task: Explain the structure of server/src/app.js and server/src/server.js
Verified: Checked the explanation against app.js and server.js, confirmed MongoDB connected, and verified http://localhost:5000/api/health returned {"status":"ok"}
Outcome: Initial Express backend and MongoDB Atlas connection verified

## Entry 2
Task: Asked Code0 to review errorHandler.js for missed edge cases
Verified: Sent malformed JSON, bad level and unknown route with curl; ran npm test
Outcome: Kept current 400/404/500 handling for Step 3; noted 11000/payload-size checks for later hardening

## Entry 3
Task: Asked Code0 for extra edge-case tests for GET /api/logs
Verified: Broke the filter logic on purpose and confirmed the tests failed, then restored it
Outcome: Kept the 8 GET /api/logs tests (13 total passing) and escaped regex input before building queries

## Entry 4
Task: Asked Code0 to explain the fetch useEffect and AbortController in LogsPage
Verified: Typed fast in search, saw earlier requests cancelled in the Network tab
Outcome: Confirmed debounced queries abort stale requests and ignore AbortError in state updates

## Entry 5 — Alert Rules, Threshold Evaluation & Cooldown Review (Step 6/7)
Task: Asked Code0 to review alertService.js for race conditions and edge cases
Verified: Sent 10 simultaneous error logs and confirmed only one alert was created; all 36 tests pass
Outcome: Kept the atomic cooldown/deduplication guard and window-boundary checks in alertService.js after confirming no duplicate alerts under concurrent writes; no further code changes required.

## Entry 6 — Generator Failure Handling & Stream Recovery (Step 9)
Task: Asked Code0 to review the generator's failure handling and suggest a delay option
Verified: Stopped the server during stream; saw a single warning and correct sent/failed counts after restart
Outcome: Kept the deduplicated connection warning and sent/failed counters in generate-logs.js; [added the delay option / left CLI flags unchanged].

## Entry 7 — Dockerfiles & Compose Security/Size Review (Step 10)
Task: Asked Code0 to review Dockerfiles and compose file for security and image size
Verified: Checked image sizes with docker images; confirmed non-root user with docker compose exec server whoami
Outcome: Kept the `node:20-alpine` server image, `npm ci --omit=dev` production install, `USER node` non-root execution, and `service_healthy` startup order unchanged after confirming they were already lean and secure; verified non-root runtime with `whoami` and image sizes with `docker images`.

## Entry 8 — AlertList Component Tests (Step 11)
Task: Asked Code0 for AlertList tests and explanations
Verified: Broke the Acknowledge button condition on purpose; the new test failed; reverted and it passed
Outcome: Added `AlertList.test.jsx` covering empty state rendering, displaying open alerts with the Acknowledge button (and triggering `onAcknowledge` on click), hiding the Acknowledge button for acknowledged alerts, and pagination/status badge display.

Task: Asked Code0 to explain the handler ref in useSocketEvent
Verified: Removed the ref temporarily and observed listeners re-subscribing on every render; restored it
Outcome: Storing the latest callback in a ref lets useSocketEvent keep a single Socket.io subscription across renders instead of tearing down and re-attaching on every render, while still calling the newest closure without stale-closure bugs.

Task: Asked Code0 why the standard deviation needs a floor
Verified: Removed MIN_STD, saw the zero-variance test fail with Infinity; restored it
Outcome: A zero-variance baseline makes division by standard deviation return Infinity (or NaN), so flooring std with MIN_STD keeps z-scores finite and safe for comparisons and UI display.
