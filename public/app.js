const $ = (sel) => document.querySelector(sel);

function el(tag, text, cls) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}

function healthFor(m) {
  // Transparent heuristic, not an ML prediction.
  const errorPenalty = Math.min(60, m.errorRate * 600);
  const latencyPenalty = Math.min(30, Math.max(0, (m.p95LatencyMs - 300) / 40));
  const anomalyPenalty = Math.min(20, m.anomalies.length * 5);
  const score = Math.max(0, Math.round(100 - errorPenalty - latencyPenalty - anomalyPenalty));
  const status = score >= 90 ? 'Healthy' : score >= 70 ? 'Warning' : score >= 45 ? 'Degraded' : 'Critical';
  return { score, status, errorPenalty, latencyPenalty, anomalyPenalty };
}

function buildIncidents(m) {
  const items = [];
  if (m.errorRate >= 0.05) {
    items.push({
      level: m.errorRate >= 0.15 ? 'Critical' : 'High',
      title: 'Elevated server error rate',
      detail: `${(m.errorRate * 100).toFixed(2)}% of accepted requests returned server errors.`,
      action: 'Inspect 5xx responses and prioritize endpoints with the highest error counts.'
    });
  }
  if (m.p95LatencyMs >= 1000) {
    items.push({
      level: m.p95LatencyMs >= 2500 ? 'Critical' : 'High',
      title: 'High response latency',
      detail: `P95 latency is ${m.p95LatencyMs.toLocaleString()} ms.`,
      action: 'Check slow endpoints, downstream dependencies, and recent deployments.'
    });
  }
  for (const hour of m.anomalies) {
    const bucket = m.hourly.find((h) => h.hour === hour);
    items.push({
      level: 'High',
      title: 'Unusual traffic spike',
      detail: `${bucket ? bucket.requests : 'A sharp increase'} requests detected at ${hour}.`,
      action: 'Check whether the spike is expected; inspect route distribution and bot traffic.'
    });
  }
  const risky = (m.routeInsights || []).find((r) => r.errors > 0);
  if (risky) {
    items.push({
      level: risky.errorRate >= 0.2 ? 'High' : 'Medium',
      title: 'Endpoint returning server errors',
      detail: `${risky.route} has ${risky.errors} server errors across ${risky.count} requests.`,
      action: 'Review this endpoint’s server logs and recent code or configuration changes.'
    });
  }
  if (!items.length && m.totalRequests) {
    items.push({
      level: 'Info',
      title: 'No major incidents detected',
      detail: 'The current dataset did not cross the configured error, latency, or anomaly thresholds.',
      action: 'Continue monitoring and compare with your normal traffic baseline.'
    });
  }
  const weight = { Critical: 100, High: 80, Medium: 55, Info: 5 };
  items.forEach((item) => {
    item.priority = weight[item.level] || 0;
    if (item.title.includes('traffic spike')) item.priority += 5;
    if (item.title.includes('server error')) item.priority += 8;
    item.priority = Math.min(100, item.priority);
  });
  return items.sort((a, b) => b.priority - a.priority);
}

function render(m) {
  $('#total').textContent = m.totalRequests.toLocaleString('en-US');
  $('#errors').textContent = `${(m.errorRate * 100).toFixed(2)}%`;
  $('#p95').textContent = `${m.p95LatencyMs.toLocaleString()} ms`;
  const health = healthFor(m);
  $('#health-score').textContent = health.score;
  $('#health-status').textContent = health.status;
  $('#health-status').className = `status-pill ${health.status.toLowerCase()}`;
  $('#health-reason').textContent = `Score deductions: errors ${health.errorPenalty.toFixed(0)}, latency ${health.latencyPenalty.toFixed(0)}, anomalies ${health.anomalyPenalty.toFixed(0)}. Heuristic score, not an ML prediction.`;

  const max = Math.max(1, ...m.hourly.map((h) => h.requests));
  const flagged = new Set(m.anomalies);
  $('#chart').replaceChildren(...m.hourly.map((h) => {
    const bar = el('div', undefined, `bar${flagged.has(h.hour) ? ' hot' : ''}`);
    bar.style.height = `${Math.max(2, (h.requests / max) * 100)}%`;
    bar.title = `${h.hour}: ${h.requests} requests, ${h.errors} errors, p95 ${h.p95LatencyMs} ms`;
    return bar;
  }));
  $('#chart-labels').replaceChildren(...m.hourly.filter((h, i) => i === 0 || i === m.hourly.length - 1 || i % Math.max(1, Math.ceil(m.hourly.length / 6)) === 0).map(h => el('span', h.hour.slice(11, 16))));

  const incidents = buildIncidents(m);
  const actionable = incidents.filter(i => i.level !== 'Info');
  const lead = actionable[0];
  const worstRoute = (m.routeInsights || []).slice().sort((a, b) =>
    (b.errors * 2 + b.p95LatencyMs / 1000) - (a.errors * 2 + a.p95LatencyMs / 1000)
  )[0];
  $('#exec-status').textContent = health.status;
  $('#exec-incidents').textContent = actionable.length;
  $('#exec-route').textContent = worstRoute ? worstRoute.route : 'No route data';
  $('#exec-action').textContent = lead ? lead.action : 'Continue monitoring normal traffic';
  $('#exec-summary').textContent = m.totalRequests
    ? `${m.totalRequests.toLocaleString()} accepted requests analysed. Error rate ${(m.errorRate * 100).toFixed(2)}%, p95 latency ${m.p95LatencyMs.toLocaleString()} ms. ${lead ? `Top priority: ${lead.title} — ${lead.detail}` : 'No configured incident threshold was crossed.'}`
    : 'No requests available. Upload a log file to generate a briefing.';
  $('#incident-count').textContent = incidents.filter(i => i.level !== 'Info').length;
  $('#incidents').replaceChildren(...(incidents.length ? incidents.map((item) => {
    const card = el('article', undefined, `incident ${item.level.toLowerCase()}`);
    card.append(el('span', item.level, 'severity'), el('span', `PRIORITY ${item.priority}/100`, 'priority'), el('h3', item.title), el('p', item.detail), el('p', `Recommended action: ${item.action}`, 'action'));
    return card;
  }) : [el('p', 'No data loaded yet.', 'muted')]));

  $('#routes').replaceChildren(...m.topRoutes.map((r) => {
    const tr = el('tr');
    tr.append(el('td', r.route, 'mono'), el('td', r.count.toLocaleString('en-US'), 'num'));
    return tr;
  }));

  const insights = m.routeInsights || [];
  $('#route-insights').replaceChildren(...(insights.length ? insights.map((r) => {
    const tr = el('tr');
    tr.append(
      el('td', r.route, 'mono'),
      el('td', r.count.toLocaleString('en-US'), 'num'),
      el('td', r.errors.toLocaleString('en-US'), 'num'),
      el('td', `${(r.errorRate * 100).toFixed(1)}%`, 'num'),
      el('td', `${r.p95LatencyMs} ms`, 'num')
    );
    if (r.errors > 0 || r.p95LatencyMs >= 1000) tr.className = 'risk-row';
    return tr;
  }) : [(() => { const tr = el('tr'); tr.append(el('td', 'No route data yet', 'muted')); return tr; })()]));
  $('#ingest-info').textContent = `${m.rejectedLines} unparseable lines · ${m.botRequests} bot requests excluded · ${m.totalRequests.toLocaleString()} accepted requests.`;
}

async function getMetrics() {
  const res = await fetch('/api/metrics');
  if (!res.ok) throw new Error('Could not load metrics');
  return res.json();
}

async function refresh() {
  render(await getMetrics());
}

$('#upload').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.target;
  const file = form.log.files[0];
  if (!file) return;
  $('#msg').textContent = 'Ingesting...';
  try {
    const res = await fetch(`/api/ingest${form.replace.checked ? '?replace=1' : ''}`, { method: 'POST', body: file, headers: { 'Content-Type': 'text/plain' } });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || 'Upload failed');
    $('#msg').textContent = `Ingested ${result.accepted.toLocaleString('en-US')} requests from ${file.name}.`;
    await refresh();
  } catch (err) {
    $('#msg').textContent = err.message;
  }
});

$('#reset').addEventListener('click', async () => {
  $('#msg').textContent = 'Resetting...';
  try {
    const res = await fetch('/api/reset', { method: 'POST' });
    if (!res.ok) throw new Error('Reset failed');
    $('#msg').textContent = 'Dashboard reset.';
    await refresh();
  } catch (err) {
    $('#msg').textContent = err.message;
  }
});

$('#export').addEventListener('click', async () => {
  try {
    const m = await getMetrics();
    const rows = [['Metric', 'Value'], ['Total requests', m.totalRequests], ['Error rate', m.errorRate], ['P95 latency ms', m.p95LatencyMs], ['Rejected lines', m.rejectedLines], ['Bot requests', m.botRequests], [], ['Hourly UTC', 'Requests', 'Errors', 'P95 latency ms'], ...m.hourly.map(h => [h.hour, h.requests, h.errors, h.p95LatencyMs]), [], ['Route', 'Requests', 'Errors', 'Error rate', 'P95 latency ms'], ...(m.routeInsights || []).map(r => [r.route, r.count, r.errors, r.errorRate, r.p95LatencyMs]), [], ['Anomaly UTC'], ...m.anomalies.map(a => [a])];
    const csv = rows.map(row => row.map(value => `"${String(value ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = el('a');
    a.href = url;
    a.download = 'opspulse-analytics.csv';
    a.click();
    URL.revokeObjectURL(url);
    $('#msg').textContent = 'Analytics CSV exported.';
  } catch (err) {
    $('#msg').textContent = 'CSV export failed: ' + err.message;
  }
});

refresh().catch(err => { $('#msg').textContent = err.message; });
