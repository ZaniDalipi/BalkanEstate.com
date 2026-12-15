#!/usr/bin/env node
/**
 * Move files or folders and rewrite every import that points at them.
 *
 *   node scripts/move-module.mjs <from> <to> [<from> <to> ...] [--dry]
 *
 * <from>/<to> are repo-relative paths of a file or a folder. Every import of a
 * moved file is rewritten across the frontend, the Cloudflare functions, scripts
 * and e2e: static `import … from`, `export … from`, dynamic `import()`,
 * `vi.mock()`/`vi.importActual()` and `require()`. Moved files' own relative
 * imports are recomputed. Specifier style:
 *   - in src/: `@/src/…` alias (the repo's main spelling)
 *   - elsewhere (legacy roots, functions/, scripts/): relative paths, because
 *     Cloudflare Pages Functions bundle those files without the Vite aliases.
 * Uses `git mv` so history follows the files. `--dry` prints the plan only.
 */
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync, mkdirSync } from 'node:fs';
import { join, resolve, dirname, relative, sep } from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = process.cwd();
const args = process.argv.slice(2);
const dry = args.includes('--dry');
const pairs = args.filter(a => a !== '--dry');
if (pairs.length === 0 || pairs.length % 2 !== 0) {
  console.error('usage: node scripts/move-module.mjs <from> <to> [<from> <to> ...] [--dry]');
  process.exit(2);
}

const SCAN = ['src', 'components', 'context', 'hooks', 'services', 'utils', 'config', 'constants', 'App.tsx', 'index.tsx', 'types.ts', 'constants.ts', 'functions', 'scripts', 'e2e'];
const SKIP = new Set(['node_modules', 'dist', '.git', 'coverage', 'playwright-report', 'test-results']);
const EXTS = ['.ts', '.tsx', '.js', '.mjs', '.jsx', '.json'];
const SRC_ALIASES = ['shared', 'features', 'hooks', 'lib', 'app', 'i18n'];

const toPosix = p => p.split(sep).join('/');
const rel = abs => toPosix(relative(ROOT, abs));

const walk = (p, out = []) => {
  const abs = join(ROOT, p);
  if (!existsSync(abs)) return out;
  if (statSync(abs).isFile()) { if (EXTS.some(e => abs.endsWith(e))) out.push(abs); return out; }
  for (const e of readdirSync(abs)) if (!SKIP.has(e)) walk(join(p, e), out);
  return out;
};

const resolveFile = base => {
  for (const c of [base, ...EXTS.map(e => base + e), ...EXTS.map(e => join(base, 'index' + e))]) {
    if (existsSync(c) && statSync(c).isFile()) return c;
  }
  return null;
};

/** Absolute file an import specifier points at (old layout), or null for packages. */
const resolveSpec = (spec, fromFile) => {
  if (spec.startsWith('.')) return resolveFile(resolve(dirname(fromFile), spec));
  if (spec.startsWith('@/src/')) return resolveFile(join(ROOT, 'src', spec.slice(6)));
  if (spec.startsWith('@/')) {
    const r = spec.slice(2);
    if (SRC_ALIASES.includes(r.split('/')[0])) return resolveFile(join(ROOT, 'src', r));
    return resolveFile(join(ROOT, r));
  }
  return null;
};

// ── Build the move map (file → file) ────────────────────────────────────────
const moves = new Map();
for (let i = 0; i < pairs.length; i += 2) {
  const from = join(ROOT, pairs[i]);
  const to = join(ROOT, pairs[i + 1]);
  if (!existsSync(from)) { console.error(`not found: ${pairs[i]}`); process.exit(1); }
  if (statSync(from).isFile()) moves.set(from, to);
  else for (const f of walk(pairs[i])) moves.set(f, join(to, relative(from, f)));
  // Non-code files inside a moved folder (json, css, svg…) still move with git mv below.
}

/** Specifier from `fromNew` to `targetNew`, in the importer's style. */
const specFor = (fromNew, targetNew, oldSpec) => {
  let targetNoExt = targetNew.replace(/\.(tsx?|jsx?|mjs)$/, '');
  const keepExt = /\.(json|css|svg|png)$/.test(oldSpec) || /\.(tsx?|jsx?|mjs)$/.test(oldSpec);
  if (keepExt) targetNoExt = targetNew;
  else targetNoExt = targetNoExt.replace(/\/index$/, '');
  const inSrc = rel(fromNew).startsWith('src/');
  const targetRel = rel(targetNoExt);
  if (inSrc && oldSpec.startsWith('@/') && targetRel.startsWith('src/')) return `@/src/${targetRel.slice(4)}`;
  if (inSrc && oldSpec.startsWith('@/')) return `@/${targetRel}`;
  let r = toPosix(relative(dirname(fromNew), targetNoExt));
  if (!r.startsWith('.')) r = `./${r}`;
  return r;
};

const SPEC_RE = /((?:\bfrom\s+|\bimport\s*\(\s*|\bimport\s+|vi\.mock\(\s*|vi\.doMock\(\s*|vi\.importActual(?:<[^>]*>)?\(\s*|\brequire\(\s*))(['"])([^'"\n]+)\2/g;

const files = SCAN.flatMap(p => walk(p));
let rewrites = 0;
const edits = new Map();
for (const file of files) {
  const text = readFileSync(file, 'utf8');
  const fileNew = moves.get(file) || file;
  let changed = false;
  const out = text.replace(SPEC_RE, (whole, pre, q, spec) => {
    const target = resolveSpec(spec, file);
    if (!target) return whole;
    const targetNew = moves.get(target) || target;
    if (fileNew === file && targetNew === target) return whole;
    if (!spec.startsWith('.') && targetNew === target) return whole; // alias import of a file that didn't move
    const next = specFor(fileNew, targetNew, spec);
    if (next === spec) return whole;
    changed = true;
    rewrites++;
    return `${pre}${q}${next}${q}`;
  });
  if (changed) edits.set(file, out);
}

console.log(`${moves.size} files to move, ${rewrites} import specifiers to rewrite in ${edits.size} files`);
if (dry) {
  for (const [f, t] of moves) console.log(`  mv ${rel(f)} → ${rel(t)}`);
  process.exit(0);
}

// Write rewritten contents at the old paths, then move with git (history follows).
for (const [file, content] of edits) writeFileSync(file, content);
for (let i = 0; i < pairs.length; i += 2) {
  const to = join(ROOT, pairs[i + 1]);
  mkdirSync(dirname(to), { recursive: true });
  execFileSync('git', ['mv', pairs[i], pairs[i + 1]], { stdio: 'inherit' });
}
console.log('done');
