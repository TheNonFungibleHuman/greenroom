// Finds an imported name that a local declaration shadows. The /profile schedule bug
// was this exact shape: `function saveSchedule` calling the import of the same name,
// which recurses into itself and silently does nothing.
const fs = require('fs');
const path = require('path');

const roots = ['app', 'components', 'lib'];
const files = [];
function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (e.name !== 'node_modules' && e.name !== '.next') walk(p); }
    else if (/\.(ts|tsx)$/.test(e.name)) files.push(p);
  }
}
for (const r of roots) if (fs.existsSync(r)) walk(r);

let findings = 0;
for (const f of files) {
  const src = fs.readFileSync(f, 'utf8');
  const imported = new Set();
  const importRe = /import\s*\{([^}]+)\}\s*from/g;
  let m;
  while ((m = importRe.exec(src))) {
    for (const part of m[1].split(',')) {
      const t = part.trim().replace(/^type\s+/, '');
      if (!t) continue;
      const name = t.includes(' as ') ? t.split(' as ')[1].trim() : t;
      imported.add(name);
    }
  }
  if (imported.size === 0) continue;

  const localRe = /(?:^|\n)\s*(?:export\s+)?(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(/g;
  while ((m = localRe.exec(src))) {
    const name = m[1];
    if (imported.has(name)) {
      const line = src.slice(0, m.index).split('\n').length;
      console.log(`SHADOW ${f}:${line}  function ${name}() shadows an import of the same name`);
      findings++;
    }
  }
}
console.log(findings === 0 ? 'no shadowed imports found' : `${findings} finding(s)`);
