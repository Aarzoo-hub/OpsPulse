const { StringDecoder } = require('node:string_decoder');
const { parseLine, isBot } = require('./parse');

const store = { requests: [], rejected: 0, bots: 0 };

function reset() {
  store.requests = [];
  store.rejected = 0;
  store.bots = 0;
}

function ingestLine(line) {
  if (!line.trim()) return;
  const parsed = parseLine(line);
  if (!parsed) {
    store.rejected += 1;
    return;
  }
  if (isBot(parsed.userAgent)) {
    store.bots += 1;
    return;
  }
  store.requests.push(parsed);
}

function ingestStream(stream) {
  return new Promise((resolve, reject) => {
    const before = {
      accepted: store.requests.length,
      rejected: store.rejected,
      bots: store.bots,
    };
    const decoder = new StringDecoder('utf8');
    let pending = '';

    stream.on('data', (chunk) => {
      pending += decoder.write(chunk);
      const lines = pending.split(/\r?\n/);
      pending = lines.pop();
      for (const line of lines) ingestLine(line);
    });

    stream.on('end', () => {
      pending += decoder.end();
      if (pending) ingestLine(pending);
      resolve({
        accepted: store.requests.length - before.accepted,
        rejected: store.rejected - before.rejected,
        bots: store.bots - before.bots,
      });
    });
    stream.on('error', reject);
  });
}

module.exports = { store, reset, ingestStream, ingestLine };
