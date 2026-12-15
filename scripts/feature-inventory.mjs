#!/usr/bin/env node
/**
 * Prints the per-feature inventory table used in docs/architecture/FEATURE_INVENTORY.md.
 *   node scripts/feature-inventory.mjs
 * Run from the repository root. Read-only.
 */
// Per-feature inventory: files, LOC, index.ts, page entries, inbound deep imports, raw fetch, apiService/AppContext use.
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, resolve, dirname, relative } from 'node:path';
const ROOT = process.cwd();
const EXTS = ['.ts', '.tsx'];
const walk = (p, out = []) => { if (!existsSync(p)) return out; if (statSync(p).isFile()) { if (/\.(tsx?|mjs|jsx?)$/.test(p) && !p.endsWith('.d.ts')) out.push(p); return out; }
  for (const e of readdirSync(p)) { if (['node_modules','dist','.git'].includes(e)) continue; walk(join(p, e), out); } return out; };
const IMPORT_RE = /(?:import|export)\s+(?:type\s+)?(?:[^'"`;]*?\s+from\s+)?['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)|vi\.mock\(\s*['"]([^'"]+)['"]/g;
const resolveFile = b => { for (const c of [b, ...EXTS.map(e => b + e), ...EXTS.map(e => join(b, 'index' + e))]) if (existsSync(c) && statSync(c).isFile()) return c; return b; };
const res = (spec, from) => { if (spec.startsWith('.')) return resolveFile(resolve(dirname(from), spec));
  if (spec.startsWith('@/src/')) return resolveFile(join(ROOT, 'src', spec.slice(6)));
  if (spec.startsWith('@/')) { const r = spec.slice(2); if (['shared','features','hooks','lib','app','i18n'].includes(r.split('/')[0])) return resolveFile(join(ROOT,'src',r)); return resolveFile(join(ROOT, r)); } return null; };
const all = ['src','components','context','hooks','services','utils','config','App.tsx','index.tsx','functions','scripts'].flatMap(p => walk(join(ROOT,p)));
const feats = readdirSync(join(ROOT,'src/features')).filter(f => statSync(join(ROOT,'src/features',f)).isDirectory()).sort();
const rows = {};
for (const f of feats) {
  const files = walk(join(ROOT,'src/features',f));
  const text = files.map(x => readFileSync(x,'utf8'));
  rows[f] = { files: files.length, loc: text.reduce((a,t)=>a+t.split('\n').length,0), index: existsSync(join(ROOT,'src/features',f,'index.ts')),
    pages: readdirSync(join(ROOT,'src/features',f)).filter(n=>/\.(page|lazy)\.ts$/.test(n)).length, deepIn: 0, deepInTests: 0, fetch: text.reduce((a,t)=>a+(t.match(/\bfetch\(/g)||[]).length,0),
    apiService: text.filter(t=>/services\/apiService/.test(t)).length, appContext: text.filter(t=>/context\/AppContext/.test(t)).length };
}
for (const file of all) {
  const relFrom = relative(ROOT,file);
  const text = readFileSync(file,'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  for (const m of text.matchAll(IMPORT_RE)) { const spec = m[1]||m[2]||m[3]; const t = res(spec,file); if (!t) continue;
    const rt = relative(ROOT,t); const mm = rt.match(/^src\/features\/([^/]+)\/(.+)$/); if (!mm) continue;
    if (relFrom.startsWith(`src/features/${mm[1]}/`)) continue;
    if (mm[2]==='index.ts' || /\.(page|lazy)\.ts$/.test(mm[2])) continue;
    const test = /\.(test|spec)\.[jt]sx?$/.test(relFrom) || /(^|\/)(tests?|__tests__|e2e)\//.test(relFrom);
    const exempt = relFrom.startsWith('functions/') || relFrom.startsWith('scripts/');
    if (test) rows[mm[1]].deepInTests++; else if (!exempt) rows[mm[1]].deepIn++; }
}
console.log('| Feature | Files | LOC | `index.ts` | Lazy entries (`.page`/`.lazy`) | Deep imports in (code) | Deep imports in (tests) | Raw `fetch(` | Files using `apiService` | Files using `AppContext` |');
console.log('|---|---:|---:|:-:|---:|---:|---:|---:|---:|---:|');
let tot={files:0,loc:0,deep:0,deepT:0};
for (const f of feats) { const r=rows[f]; tot.files+=r.files; tot.loc+=r.loc; tot.deep+=r.deepIn; tot.deepT+=r.deepInTests;
  console.log(`| ${f} | ${r.files} | ${r.loc.toLocaleString('en')} | ${r.index?'✓':'—'} | ${r.pages} | ${r.deepIn} | ${r.deepInTests} | ${r.fetch} | ${r.apiService} | ${r.appContext} |`); }
console.log(`| **Total (${feats.length})** | ${tot.files} | ${tot.loc.toLocaleString('en')} | | | ${tot.deep} | ${tot.deepT} | | | |`);
