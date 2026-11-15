// Drives the Aside MCP server over stdio: initialize, then run the calls in
// .audit/aside-calls.json in order and print each result.
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const EXE = process.env.ASIDE_EXE || path.join(process.env.LOCALAPPDATA, 'Aside', 'CLI', 'current', 'aside.exe');
const calls = JSON.parse(fs.readFileSync(path.join(__dirname, 'aside-calls.json'), 'utf8'));

const child = spawn(EXE, ['mcp'], { stdio: ['pipe', 'pipe', 'pipe'] });
let buf = '';
let nextId = 1;
const pending = new Map();

function rpc(method, params) {
  const id = nextId++;
  pending.set(id, { method, resolve: null });
  return new Promise((resolve) => {
    pending.get(id).resolve = resolve;
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
  });
}
const notify = (method, params) =>
  child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method, params }) + '\n');

child.stdout.on('data', (d) => {
  buf += d.toString('utf8');
  let i;
  while ((i = buf.indexOf('\n')) >= 0) {
    const line = buf.slice(0, i).trim();
    buf = buf.slice(i + 1);
    if (!line) continue;
    let msg;
    try { msg = JSON.parse(line); } catch { continue; }
    if (msg.id && pending.has(msg.id)) {
      pending.get(msg.id).resolve(msg);
      pending.delete(msg.id);
    }
  }
});
child.stderr.on('data', (d) => {
  const s = d.toString('utf8');
  const line = s.split('\n').find((x) => x.includes('"event"'));
  if (line) console.error('[aside]', line.slice(0, 160));
});
child.on('error', (e) => { console.error('SPAWN ERROR:', e.message); process.exit(1); });

(async () => {
  await new Promise((r) => setTimeout(r, 1200));
  const init = await rpc('initialize', {
    protocolVersion: '2024-11-05',
    capabilities: {},
    clientInfo: { name: 'dsh-probe', version: '0.0.1' },
  });
  notify('notifications/initialized', {});
  await new Promise((r) => setTimeout(r, 400));
  console.log('serverInfo:', JSON.stringify(init.result?.serverInfo));
  console.log('');

  for (const c of calls) {
    console.log(`===== ${c.name} =====`);
    const res = await Promise.race([
      rpc('tools/call', { name: c.name, arguments: c.arguments || {} }),
      new Promise((r) => setTimeout(() => r('TIMEOUT'), c.timeoutMs || 130000)),
    ]);
    if (res === 'TIMEOUT') { console.log('TIMED OUT'); continue; }
    const content = res.result?.content ?? [];
    const text = content.map((x) => x.text ?? `[${x.type}]`).join('\n');
    console.log(text.slice(0, 1500) || JSON.stringify(res).slice(0, 800));
    if (res.result?.isError) console.log('(isError: true)');
    console.log('');
  }
  child.kill();
  process.exit(0);
})();
