## AI development experience (Code0)

I used the Code0 VS Code extension for codebase understanding, code review, test ideas and debugging checks. I treated every suggestion as a draft: I read it, ran it, and tried to break it before keeping it. The full log is in [CODE0_LOG.md](CODE0_LOG.md).

### Code0 tasks

**1. Reviewing the alert service for race conditions**
- **How Code0 helped:** reviewed `alertService.js` for race conditions and edge cases.
- **What I verified myself:** sent 10 simultaneous error logs and confirmed only one alert was created; all tests passed.
- **Outcome:** kept the per-rule serialization, cooldown check and window-boundary logic. It protects a single server process only, so multi-instance safety is listed under known limitations.

**2. Understanding why the z-score needs a standard-deviation floor**
- **How Code0 helped:** explained why a zero-variance baseline breaks the z-score.
- **What I verified myself:** removed `MIN_STD` and saw the zero-variance test fail with `Infinity`, then restored it.
- **Outcome:** the floor keeps scores finite, so anomaly alerts and the UI stay safe.

**3. Edge-case tests for `GET /api/logs`**
- **How Code0 helped:** suggested extra edge cases for filters, search and pagination.
- **What I verified myself:** broke the filter logic on purpose and confirmed the tests failed, then restored it.
- **Outcome:** kept 8 tests for the endpoint, and escaped regex input before building search queries.

**4. Component tests for `AlertList` (mutation check)**
- **How Code0 helped:** proposed tests for the alert list and explained what each proves.
- **What I verified myself:** removed the Acknowledge-button condition on purpose; the new test failed; I reverted it and it passed.
- **Outcome:** added `AlertList.test.jsx` (TODO: list only the tests that really exist in the file).

**5. Reviewing the Dockerfiles and Compose file**
- **How Code0 helped:** reviewed security and image size.
- **What I verified myself:** checked image sizes with `docker images` and confirmed the non-root user with `docker compose exec server whoami`.
- **Outcome:** kept the Alpine base image, production-only install, non-root user and health-check startup order, since they were already lean.