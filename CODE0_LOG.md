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
