const test = require('node:test');
const assert = require('node:assert/strict');
const { Readable } = require('node:stream');
const { parseLine, parseTimestamp, isBot } = require('../src/parse');
const { percentile, hourKey, routeOf, isError, compute } = require('../src/metrics');
const ingest = require('../src/ingest');

const line = (time = '2026-12-20T14:10:00Z', id = 'r1', method = 'GET',
  path = '/home', status = 200, agent = 'Mozilla/5.0 test browser', latency = 100) =>
  `${time} ${id} "${method} ${path} HTTP/1.1" ${status} "${agent}" ${latency}`;

test('parses quoted user agents containing spaces', () => {
  const result = parseLine(line());
  assert.equal(result.userAgent, 'Mozilla/5.0 test browser');
  assert.equal(result.path, '/home');
});

test('converts numeric timezone offsets to the correct UTC instant', () => {
  assert.equal(parseTimestamp('2026-12-20T19:33:10+0530').toISOString(), '2026-12-20T14:03:10.000Z');
});

test('bot matching is case-insensitive and repeatable', () => {
  assert.equal(isBot('GoogleBot'), true);
  assert.equal(isBot('Mozilla browser'), false);
  assert.equal(isBot('GoogleBot'), true);
});

test('uses nearest-rank percentile', () => {
  assert.equal(percentile([90, 10, 30, 20, 40], 0.95), 90);
  assert.equal(percentile([1, 2, 3, 4], 0.5), 2);
});

test('hour keys always use UTC', () => {
  assert.equal(hourKey(new Date('2026-12-20T14:33:00Z')), '2026-12-20T14:00Z');
});

test('normalizes numeric route segments and removes query strings', () => {
  assert.equal(routeOf('/api/orders/918?expand=items'), '/api/orders/:id');
});

test('all status codes 500 and above are errors', () => {
  assert.equal(isError(500), true);
  assert.equal(isError(503), true);
  assert.equal(isError(499), false);
});

test('fills every missing UTC hour with zero metrics', () => {
  const result = compute([
    parseLine(line('2026-12-20T10:10:00Z')),
    parseLine(line('2026-12-20T12:10:00Z')),
  ]);
  assert.deepEqual(result.hourly.map((h) => h.requests), [1, 0, 1]);
  assert.deepEqual(result.hourly[1], {
    hour: '2026-12-20T11:00Z', requests: 0, errors: 0, p95LatencyMs: 0,
  });
});

test('anomaly baseline uses the six preceding hours, excluding current hour', () => {
  const requests = [];
  const counts = [1, 2, 1, 2, 1, 2, 20];
  counts.forEach((count, hour) => {
    for (let n = 0; n < count; n += 1) {
      requests.push(parseLine(line(`2026-12-20T${String(hour).padStart(2, '0')}:10:00Z`, `r${hour}-${n}`)));
    }
  });
  assert.deepEqual(compute(requests).anomalies, ['2026-12-20T06:00Z']);
});

test('stream ingestion handles lines split across chunks and returns per-upload counts', async () => {
  ingest.reset();
  const full = line() + '\n' +
    line('2026-12-20T14:11:00Z', 'r2', 'GET', '/bot', 200, 'SomeBot crawler', 20) + '\n' +
    'not a valid log line';
  const chunks = [Buffer.from(full.slice(0, 17)), Buffer.from(full.slice(17, 95)), Buffer.from(full.slice(95))];
  const result = await ingest.ingestStream(Readable.from(chunks));
  assert.deepEqual(result, { accepted: 1, rejected: 1, bots: 1 });
  assert.equal(ingest.store.requests.length, 1);
  const second = await ingest.ingestStream(Readable.from([Buffer.from(line('2026-12-20T14:12:00Z'))]));
  assert.deepEqual(second, { accepted: 1, rejected: 0, bots: 0 });
});
