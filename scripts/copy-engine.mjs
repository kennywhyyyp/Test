import { readdirSync, statSync, mkdirSync, copyFileSync, writeFileSync } from 'node:fs';
import { join, basename } from 'node:path';
const out = process.argv[2] || '_site', root = 'node_modules/stockfish';
const walk = d => readdirSync(d).flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const all = walk(root), js = all.filter(f => /lite-single[^/]*\.js$/.test(f)), wasm = all.filter(f => /lite-single[^/]*\.wasm$/.test(f));
console.log('พบ js:', js, 'wasm:', wasm);
if (js.length < 1 || wasm.length < 1) { console.error('ไม่พบไฟล์ lite-single ใน', root, '\nไฟล์ทั้งหมด:\n' + all.join('\n')); process.exit(1); }
mkdirSync(join(out, 'engine'), { recursive: true });
const pick = js.find(f => /19/.test(basename(f))) || js[0], base = basename(pick, '.js');
for (const f of [pick, ...wasm.filter(w => basename(w).startsWith(base))]) copyFileSync(f, join(out, 'engine', basename(f)));
writeFileSync(join(out, 'engine', 'manifest.json'), JSON.stringify({ js: 'engine/' + basename(pick) }));
for (const f of ['index.html', 'rules.js']) copyFileSync(f, join(out, f));
console.log('เสร็จ:', pick);
