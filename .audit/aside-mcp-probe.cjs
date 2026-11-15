// Speaks MCP over stdio to `aside mcp` directly, so the tool surface can be verified
// before anything is registered in DSH (which only reads its config at boot).
const { spawn } = require('child_process');

const EXE = 'C:\\Users\\User\\.aside\\u\\0\\AsideCLI\\aside.exe';
const child = spawn(EXE, ['mcp'], { stdio: ['pipe', 'pipe', 'pipe'] });

let buf = '';
let nextId = 1;
const pending = new Map();

function send(method, params) {
  const msg = { jsonrpc: '2.0', id: nextId++, method, params };
  pending.set(msg.id, method);
  child.stdin.write(JSON.stringify(msg) + '\n');
  return msg.id;
}
function notify(method, params) {
  child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method, params }) + '\n');
}

const results = {};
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
      results[pending.get(msg.id)] = msg;
      pending.delete(msg.id);
    }
  }
});

child.stderr.on('data', (d) => {
  const s = d.toString('utf8').trim();
  if (s) console.error('[aside stderr]', s.slice(0, 300));
});

child.on('error', (e) => { console.error('SPAWN ERROR:', e.message); process.exit(1); });

(async () => {
  await new Promise((r) => setTimeout(r, 1200));

  send('initialize', {
    protocolVersion: '2024-11-05',
    capabilities: {},
    clientInfo: { name: 'dsh-probe', version: '0.0.1' },
  });
  await new Promise((r) => setTimeout(r, 1500));
  notify('notifications/initialized', {});
  await new Promise((r) => setTimeout(r, 500));

  send('tools/list', {});
  await new Promise((r) => setTimeout(r, 2500));

  const init = results['initialize'];
  const tools = results['tools/list'];

  console.log('=== initialize ===');
  console.log(JSON.stringify(init?.result ?? init?.error ?? 'no response', null, 2).slice(0, 800));

  console.log('\n=== tools/list ===');
  const list = tools?.result?.tools ?? [];
  if (!list.length) {
    console.log(JSON.stringify(tools ?? 'no response', null, 2).slice(0, 800));
  } else {
    for (const t of list) {
      console.log(`- ${t.name}: ${(t.description || '').split('\n')[0].slice(0, 120)}`);
    }
    console.log(`\n(${list.length} tools)`);
  }
  child.kill();
  process.exit(0);
})();
