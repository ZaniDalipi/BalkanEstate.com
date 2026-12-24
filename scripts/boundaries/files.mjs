/** Reads which file imports which: shared by the frontend and backend boundary checks. */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const EXTS = ['.ts', '.tsx', '.mjs', '.js', '.jsx'];
const SKIP_DIRS = new Set(['node_modules', 'dist', '.git', 'coverage']);

/** Every source file under a repo path, as absolute paths. */
export const walk = (p, out = []) => {
  const abs = join(ROOT, p);
  if (!existsSync(abs)) return out;
  if (statSync(abs).isFile()) {
    if (EXTS.some(e => abs.endsWith(e)) && !abs.endsWith('.d.ts')) out.push(abs);
    return out;
  }
  for (const entry of readdirSync(abs)) {
    if (!SKIP_DIRS.has(entry)) walk(join(p, entry), out);
  }
  return out;
};

const IMPORT_RE = /(?:import|export)\s+(?:type\s+)?(?:[^'"`;]*?\s+from\s+)?['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)|require\(\s*['"]([^'"]+)['"]\s*\)/g;

/** Module specifiers a file imports, dynamic imports and require() included. */
export const importsOf = file => {
  const text = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  return [...text.matchAll(IMPORT_RE)].map(m => m[1] || m[2] || m[3]);
};

/** The file a path without extension stands for (index files included). */
export const resolveFile = base => {
  for (const candidate of [base, ...EXTS.map(e => base + e), ...EXTS.map(e => join(base, 'index' + e))]) {
    if (existsSync(candidate) && statSync(candidate).isFile()) return candidate;
  }
  return base;
};

export const rel = abs => relative(ROOT, abs).split(sep).join('/');
export const packageName = spec => (spec.startsWith('@') ? spec.split('/').slice(0, 2).join('/') : spec.split('/')[0]);
export const stripExt = p => p.replace(/\.(tsx?|mjs|jsx?)$/, '').replace(/\/index$/, '');
export const isTestFile = r => /\.(test|spec)\.[jt]sx?$/.test(r) || /(^|\/)(tests?|__tests__|e2e)\//.test(r) || r.startsWith('src/tests/');

/** Cycles of a graph (Map node → Set of nodes), each as the list of nodes on it. */
export const cyclesOf = graph => {
  const state = new Map();
  const stack = [];
  const cycles = [];
  const visit = node => {
    state.set(node, 'open');
    stack.push(node);
    for (const next of graph.get(node) || []) {
      if (state.get(next) === 'open') cycles.push(stack.slice(stack.indexOf(next)).concat(next));
      else if (!state.has(next)) visit(next);
    }
    stack.pop();
    state.set(node, 'done');
  };
  for (const node of graph.keys()) if (!state.has(node)) visit(node);
  return cycles;
};
