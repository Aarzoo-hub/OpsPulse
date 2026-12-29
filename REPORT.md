# OpsPulse bug-fix report

The source of truth for all metric behavior is `METRICS_SPEC.md`. The original `data/sample.log` and `METRICS_SPEC.md` are unchanged.

## Fixes and tests

| # | Problem | Cause | Change | Test |
|---|---|---|---|---|
| 1 | Quoted user agents containing spaces broke parsing. | `src/parse.js` split the complete line on spaces and then guessed field positions. | Replaced token splitting with a format-aware regular expression that captures the quoted request and user agent. | `parses quoted user agents containing spaces` |
| 2 | Numeric timezone offsets were interpreted as UTC or parsed incorrectly. | `src/parse.js` discarded the offset and appended `Z`. | Normalize compact offsets such as `+0530` to `+05:30` before parsing. | `converts numeric timezone offsets to the correct UTC instant` |
| 3 | Repeated bot checks could return inconsistent results. | `src/parse.js` used a global (`g`) regular expression with `.test()`, which mutates `lastIndex`. | Removed the stateful global flag; matching remains case-insensitive. | `bot matching is case-insensitive and repeatable` |
| 4 | p95 did not follow nearest-rank. | `src/metrics.js` used `floor(p * n)` as a zero-based index. | Sort a copy and select rank `ceil(p * n)` using a 1-based rank. | `uses nearest-rank percentile` |
| 5 | Hour labels depended on the server timezone. | `src/metrics.js` used local date getters. | Build hour keys from the UTC ISO representation. | `hour keys always use UTC` |
| 6 | Route counts were fragmented by IDs and query parameters. | `src/metrics.js` returned the raw path unchanged. | Remove the query string and replace numeric path segments with `:id`. | `normalizes numeric route segments and removes query strings` |
| 7 | 5xx errors other than status 500 were missed. | `src/metrics.js` checked `status === 500`. | Treat every status greater than or equal to 500 as an error. | `all status codes 500 and above are errors` |
| 8 | Quiet hours disappeared from the hourly chart and anomaly timeline. | `src/metrics.js` emitted only buckets that had requests. | Generate every UTC hour between the first and last traffic hour, with zero-filled metrics for gaps. | `fills every missing UTC hour with zero metrics` |
| 9 | Anomaly detection included the current hour in its own baseline. | `src/metrics.js` sliced the six-hour window ending at the current hour. | Calculate mean and population standard deviation from the six preceding hours only. | `anomaly baseline uses the six preceding hours, excluding current hour` |
| 10 | Uploads split across network chunks could lose or corrupt log lines; response counters were cumulative. | `src/ingest.js` parsed each chunk independently and returned store-wide rejected/bot totals. | Use `StringDecoder`, retain the unfinished line between chunks, flush the final line, and return per-upload counter deltas. | `stream ingestion handles lines split across chunks and returns per-upload counts` |

## Additional usability improvement

Added a **Reset dashboard** button to the page. It calls the existing `POST /api/reset` endpoint and refreshes the metrics display.

## Verification

Run:

```sh
npm test
npm start
```

The automated suite uses Node's built-in test runner. All 10 tests pass in the repaired project.

## OpsPulse 2.0 hackathon enhancements

- **System Health Score:** A transparent heuristic score (0–100) based on error rate, p95 latency, and detected traffic anomalies. The UI explicitly labels this as a heuristic, not an ML prediction.
- **Smart Incident Center:** Generates explainable incident cards for elevated 5xx error rate, high p95 latency, traffic anomalies, and routes returning server errors. Each card includes severity, evidence, and a suggested investigation action.
- **Route Performance Insights:** Adds per-route request count, 5xx count, error rate, and nearest-rank p95 latency to the metrics response.
- **CSV Export:** Exports summary metrics, hourly metrics, route insights, and anomaly timestamps from the dashboard.
- Existing metric definitions and the original sample log remain unchanged.


## Final sprint: Executive briefing and incident prioritization

- **Executive briefing:** Adds a live summary of system condition, actionable incident count, most affected endpoint, and the first recommended action.
- **Incident priority score:** Adds a transparent 0–100 rule-based priority indicator to incident cards and sorts incidents from highest to lowest priority. The score is a triage aid, not a trained model or probability.
- **Decision summary:** Combines current request volume, error rate, p95 latency, and the top incident into a concise operational summary.

## Final sprint verification

- `node --test`: all 10 tests pass.
- `node --check public/app.js`: passed.
- `node --check src/metrics.js`: passed.
