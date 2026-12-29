const BASELINE_HOURS = 6;
const Z_THRESHOLD = 3;

function percentile(values, p) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const rank = Math.max(1, Math.ceil(p * sorted.length));
  return sorted[Math.min(sorted.length - 1, rank - 1)];
}

function hourKey(date) {
  return `${date.toISOString().slice(0, 13)}:00Z`;
}

function routeOf(path) {
  return path.split('?')[0].split('/').map((part) => /^\d+$/.test(part) ? ':id' : part).join('/');
}

function isError(status) {
  return status >= 500;
}

function mean(values) {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function stdDev(values) {
  const avg = mean(values);
  return Math.sqrt(values.reduce((sum, value) => sum + (value - avg) ** 2, 0) / values.length);
}

function compute(requests) {
  const byHour = new Map();
  const routes = new Map();
  const routeStats = new Map();
  const latencies = [];
  let errors = 0;

  for (const request of requests) {
    const key = hourKey(request.time);
    if (!byHour.has(key)) byHour.set(key, { hour: key, requests: 0, errors: 0, latencies: [] });
    const bucket = byHour.get(key);
    bucket.requests += 1;
    bucket.latencies.push(request.latencyMs);
    latencies.push(request.latencyMs);

    if (isError(request.status)) {
      bucket.errors += 1;
      errors += 1;
    }

    const route = `${request.method} ${routeOf(request.path)}`;
    routes.set(route, (routes.get(route) || 0) + 1);
    if (!routeStats.has(route)) {
      routeStats.set(route, { route, count: 0, errors: 0, latencies: [] });
    }
    const stats = routeStats.get(route);
    stats.count += 1;
    stats.latencies.push(request.latencyMs);
    if (isError(request.status)) stats.errors += 1;
  }

  const hourly = [];
  if (byHour.size) {
    const first = Math.min(...[...byHour.keys()].map((key) => Date.parse(key)));
    const last = Math.max(...[...byHour.keys()].map((key) => Date.parse(key)));
    for (let ms = first; ms <= last; ms += 60 * 60 * 1000) {
      const key = hourKey(new Date(ms));
      const bucket = byHour.get(key);
      hourly.push(bucket
        ? { hour: key, requests: bucket.requests, errors: bucket.errors, p95LatencyMs: percentile(bucket.latencies, 0.95) }
        : { hour: key, requests: 0, errors: 0, p95LatencyMs: 0 });
    }
  }

  const anomalies = [];
  for (let i = BASELINE_HOURS; i < hourly.length; i += 1) {
    const previous = hourly.slice(i - BASELINE_HOURS, i).map((hour) => hour.requests);
    const sd = stdDev(previous);
    if (sd > 0 && (hourly[i].requests - mean(previous)) / sd > Z_THRESHOLD) {
      anomalies.push(hourly[i].hour);
    }
  }

  const topRoutes = [...routes.entries()]
    .map(([route, count]) => ({ route, count }))
    .sort((a, b) => b.count - a.count || a.route.localeCompare(b.route))
    .slice(0, 8);

  const routeInsights = [...routeStats.values()]
    .map((r) => ({
      route: r.route,
      count: r.count,
      errors: r.errors,
      errorRate: Number((r.errors / r.count).toFixed(4)),
      p95LatencyMs: percentile(r.latencies, 0.95),
    }))
    .sort((a, b) => b.errors - a.errors || b.p95LatencyMs - a.p95LatencyMs || b.count - a.count)
    .slice(0, 8);

  return {
    totalRequests: requests.length,
    errorRate: requests.length ? Number((errors / requests.length).toFixed(4)) : 0,
    p95LatencyMs: percentile(latencies, 0.95),
    hourly,
    topRoutes,
    routeInsights,
    anomalies,
  };
}

module.exports = { compute, percentile, hourKey, routeOf, isError };
