RE:WIND 2026 — Project Report

Team name: ApexMind

Project / Track: OpsPulse – Data Analytics

Repository URL: https://github.com/Aarzoo-hub/OpsPulse



1. Problem Understanding
OpsPulse is a Node.js application that analyses website access logs and presents traffic, error, latency, route, and anomaly information in a dashboard. The reviewed code contained 10 defects affecting log parsing, timezone handling, bot detection, metric calculations, route grouping, hourly buckets, anomaly detection, and streaming ingestion.


2. Bug Fixes


Bug 01 — Quoted log fields were not parsed safely
- Problem: User-agent values containing spaces could cause valid log entries to be parsed incorrectly. They should be captured as one quoted field.
- Root cause: src/parse.js, lines 1–2 and 12–16. The log-line pattern did not safely capture the quoted request and user-agent fields.
- Fix: Added a regular expression that captures the request and user-agent as quoted fields.
- Verification: tests/opspulse.test.js — parses quoted user agents containing spaces passed. The corrected parser successfully handles a user-agent containing spaces. The original buggy version was not separately run for a before/after comparison.

Bug 02 — Numeric timezone offsets were parsed incorrectly
- Problem: Compact offsets such as +0530 could fail to parse correctly. They should represent the correct UTC instant.
- Root cause: src/parse.js, lines 5–9. The compact numeric offset was passed directly to Date.parse.
- Fix: Normalized the offset by inserting a colon, for example +0530 to +05:30, before parsing.
- Verification: tests/opspulse.test.js — converts numeric timezone offsets to the correct UTC instant passed. The test verifies 2026-12-20T19:33:10+0530 converts to 2026-12-20T14:03:10.000Z.

Bug 03 — Bot detection was inconsistent on repeated checks
- Problem: Repeated bot checks could return inconsistent results. Matching should be repeatable and case-insensitive.
- Root cause: src/parse.js, lines 3 and 25–27. The bot regular expression used the global flag, which can change its lastIndex state between .test() calls.
- Fix: Used a case-insensitive regular expression without the global flag.
- Verification: tests/opspulse.test.js — bot matching is case-insensitive and repeatable passed.

Bug 04 — p95 latency used the wrong percentile rank
- Problem: The p95 latency value could be selected from the wrong position. It should follow the nearest-rank percentile method.
- Root cause: src/metrics.js, lines 4–9. The percentile index did not correctly convert the 1-based nearest rank to a zero-based array index.
- Fix: Sorts a copy of the values and selects the value at ceil(p × n), converted to a zero-based index.
- Verification: tests/opspulse.test.js — uses nearest-rank percentile passed.

Bug 05 — Hourly metrics depended on the machine timezone
- Problem: Hour labels could change depending on the server's local timezone. They should consistently use UTC.
- Root cause: src/metrics.js, lines 11–13 and 39–41. Hour keys were not consistently based on UTC.
- Fix: Generates hour keys from the UTC ISO timestamp using toISOString().
- Verification: tests/opspulse.test.js — hour keys always use UTC passed.

Bug 06 — Requests to the same route were split into separate groups
- Problem: Numeric resource IDs and query strings could make requests to the same endpoint appear as different routes.
- Root cause: src/metrics.js, lines 15–17 and 52–60. The raw path was used for route grouping.
- Fix: Removes the query string and replaces numeric path segments with :id.
- Verification: tests/opspulse.test.js — normalizes numeric route segments and removes query strings passed. For example, /api/orders/918?expand=items normalizes to /api/orders/:id.

Bug 07 — Only HTTP 500 was counted as a server error
- Problem: Other 5xx responses, such as HTTP 503, were omitted from error metrics. All 5xx status codes should count as server errors.
- Root cause: src/metrics.js, lines 19–21 and 47–50. The error condition did not cover the full 5xx range.
- Fix: Counts a response as a server error when its status is >= 500.
- Verification: tests/opspulse.test.js — all status codes 500 and above are errors passed. The test checks 500, 503, and 499.

Bug 08 — Hours with no requests were missing from hourly output
- Problem: An hour with no requests was omitted instead of appearing with zero values.
- Root cause: src/metrics.js, lines 63–73. Hourly output was not filled between the first and last observed hours.
- Fix: Iterates through every UTC hour in the range and inserts zero requests, zero errors, and zero p95 latency for missing hours.
- Verification: tests/opspulse.test.js — fills every missing UTC hour with zero metrics passed.

Bug 09 — The current hour was included in its anomaly baseline
- Problem: An hour being checked could influence its own baseline. The baseline should use the six preceding hours only.
- Root cause: src/metrics.js, lines 76–83. The baseline window was not restricted to the previous six buckets.
- Fix: Uses hourly.slice(i - BASELINE_HOURS, i), excluding the current hour, and compares the current request count against that baseline.
- Verification: tests/opspulse.test.js — anomaly baseline uses the six preceding hours, excluding current hour passed.

Bug 10 — Streaming ingestion mishandled split lines and upload counts
- Problem: A log line split between stream chunks could be processed incorrectly. The upload result should report counts for that upload, not cumulative store totals.
- Root cause: src/ingest.js, lines 26–54. The stream handler did not retain incomplete trailing text and did not calculate per-upload counter differences.
- Fix: Uses StringDecoder, retains the unfinished line between chunks, processes the final pending line at stream end, and returns counter differences from the start of the upload.
- Verification: tests/opspulse.test.js — stream ingestion handles lines split across chunks and returns per-upload counts passed.


3. Testing Summary

- Test command: npm test
- Test results: Passed — 10 tests passed, 0 failed. The command was run from OpsPulse-fixed/04-opspulse. The output ended with # tests 10, # pass 10, and # fail 0.
- Existing features checked: The automated tests cover quoted log parsing, timezone conversion, bot filtering, p95 calculation, UTC hourly keys, route normalization, 5xx error counting, zero-filled hourly buckets, anomaly baseline calculation, and streaming ingestion. JavaScript syntax checks for public/app.js and src/metrics.js also passed.
- Runtime note: A live Express server/browser session was not verified in this environment because the Express dependency was unavailable and dependency installation did not complete. Therefore, no live dashboard/API test is claimed here.


4. Remaining Issues

- Live server and browser/API verification remains to be completed in the team's environment after installing dependencies.
- The repository URL above must be replaced with the team's actual assigned GitHub repository URL.
- No additional code defects are claimed beyond the 10 fixes documented in this report.


5. Approach and Learning

We reviewed the parser, ingestion, metrics, tests, and metrics specification, then focused on correcting each defect at its source. We chose UTC-based timestamps for consistent reporting, nearest-rank percentile calculation for p95, normalized route templates for meaningful grouping, and buffered stream processing so chunk boundaries do not break log lines.

AI tools were used to assist with code review, debugging, and report preparation. Suggestions were checked against the project files and the automated test suite; the final report records the tests that were actually run and notes that live server verification remains incomplete.
