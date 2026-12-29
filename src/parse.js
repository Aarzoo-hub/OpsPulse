// Expected: timestamp requestId "METHOD path HTTP/1.1" status "user agent" latencyMs
const LINE = /^(\S+)\s+(\S+)\s+"([A-Z]+)\s+(\S+)\s+HTTP\/1\.[01]"\s+(\d{3})\s+"([^"]*)"\s+(\d+(?:\.\d+)?)\s*$/;
const BOT = /bot|crawler|spider/i;

function parseTimestamp(raw) {
  // JavaScript requires a colon in numeric ISO offsets (e.g. +05:30).
  const normalized = raw.replace(/([+-]\d{2})(\d{2})$/, '$1:$2');
  const ms = Date.parse(normalized);
  return Number.isNaN(ms) ? null : new Date(ms);
}

function parseLine(line) {
  const match = LINE.exec(line.trim());
  if (!match) return null;

  const [, timestamp, requestId, method, path, statusText, userAgent, latencyText] = match;
  const time = parseTimestamp(timestamp);
  const status = Number(statusText);
  const latencyMs = Number(latencyText);
  if (!time || !Number.isFinite(latencyMs)) return null;

  return { time, requestId, method, path, status, userAgent, latencyMs };
}

function isBot(userAgent) {
  return BOT.test(userAgent);
}

module.exports = { parseLine, isBot, parseTimestamp };
