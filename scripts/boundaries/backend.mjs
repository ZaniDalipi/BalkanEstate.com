/**
 * Dependency rules of the backend (backend/src), see docs/architecture/DEPENDENCY_RULES.md.
 *
 *  1. Entries  — a module is reached only through its index.ts (functions and types),
 *     models.ts (Mongoose models, a tracked exception) or, from the composition root and
 *     the admin route table, module.ts (routers, jobs, start-up tasks).
 *  2. Layers   — domain ← infrastructure ← application ← presentation; the shared
 *     folders never import a module; web packages stay in presentation.
 *  3. Cycles   — none between modules (through index.ts), none between a module's files.
 *  4. Existing exceptions are listed in backend-exceptions.json. The list may only
 *     shrink: a new one fails, and so does an entry that is no longer needed.
 *  5. contracts/ (the API's shapes, shared with the web app and the functions) imports
 *     only itself and no package; every other folder may import it.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { ROOT, cyclesOf, importsOf, isTestFile, packageName, rel, resolveFile, stripExt, walk } from './files.mjs';

const SRC = 'backend/src/';
const EXCEPTIONS = join(ROOT, 'scripts/boundaries/backend-exceptions.json');
const ENTRIES = ['index', 'models', 'module'];

/** Which own layers a layer may import. */
const OWN = {
  domain: ['domain'],
  infrastructure: ['domain', 'infrastructure'],
  application: ['domain', 'infrastructure', 'application'],
  presentation: ['domain', 'infrastructure', 'application', 'presentation'],
};
/** Which folders outside the modules a layer (or a top folder) may import. */
const OUTSIDE = {
  domain: ['contracts', 'shared', 'config'],
  infrastructure: ['contracts', 'shared', 'config', 'infrastructure'],
  application: ['contracts', 'shared', 'config', 'infrastructure'],
  presentation: ['contracts', 'shared', 'config', 'infrastructure', 'middleware'],
};
const TOP = {
  contracts: ['contracts'],
  shared: ['contracts', 'shared'],
  config: ['contracts', 'config', 'shared'],
  infrastructure: ['contracts', 'infrastructure', 'shared', 'config'],
  middleware: ['contracts', 'middleware', 'infrastructure', 'shared', 'config'],
};
/** Packages a layer may use. Not listed = any but the web ones. */
const DOMAIN_PACKAGES = ['crypto', 'cheerio', 'domhandler', 'polygon-clipping'];
const WEB_PACKAGES = ['express', 'multer', 'express-validator', 'express-rate-limit'];

/** Where a file of backend/src stands: { top } or { top: 'modules', module, layer, models }. */
const placeOf = path => {
  const parts = stripExt(path.slice(SRC.length)).split('/');
  if (parts[0] !== 'modules') return { top: parts[0] };
  // stripExt drops a trailing /index: modules/<m> is the module's index.ts.
  const layer = parts[2] ?? 'index';
  return { top: 'modules', module: parts[1], layer, models: layer === 'infrastructure' && parts[3] === 'models' };
};

/** `import type` specifiers: erased when compiled, so they create no dependency at run time. */
const typeOnlySpecs = file => {
  const text = readFileSync(file, 'utf8');
  const types = [...text.matchAll(/^\s*(?:import|export)\s+type\s[^'"]*from\s+['"]([^'"]+)['"]/gm)].map(m => m[1]);
  const values = [...text.matchAll(/^\s*(?:import|export)\s+(?!type\s)[^'"]*from\s+['"]([^'"]+)['"]/gm)].map(m => m[1]);
  return new Set(types.filter(spec => !values.includes(spec)));
};

/** Why an import between modules' files is not allowed, or null. */
const crossModuleProblem = (from, to) => {
  if (!ENTRIES.includes(to.layer)) return 'entry';
  const wiring = from.top === 'app' || from.module === 'administration';
  if (to.layer === 'module') return wiring ? null : 'entry';
  if (from.top === 'app') return null;
  if (from.layer === 'domain') return 'domain-uses-module';
  return to.layer === 'models' ? 'foreign-models' : null;
};

/** Why an import inside one module is not allowed, or null. */
const ownModuleProblem = (from, to) => {
  if (ENTRIES.includes(from.layer)) return null;
  if (ENTRIES.includes(to.layer)) return 'own-entry';
  if (OWN[from.layer] && !OWN[from.layer].includes(to.layer)) return 'layer';
  return from.layer === 'presentation' && to.models ? 'presentation-models' : null;
};

const problemOf = (from, to, typeOnly) => {
  if (from.top === 'modules' && to.top === 'modules' && from.module === to.module) {
    return typeOnly && !ENTRIES.includes(to.layer) ? null : ownModuleProblem(from, to);
  }
  if (typeOnly && to.top === 'modules' && ENTRIES.includes(to.layer)) return null;
  if (to.top === 'modules') {
    if (TOP[from.top]) return ENTRIES.includes(to.layer) ? 'shared-uses-module' : 'entry';
    return crossModuleProblem(from, to);
  }
  const allowed = from.top === 'modules' ? OUTSIDE[from.layer] : TOP[from.top];
  return allowed && !allowed.includes(to.top) ? 'layer' : null;
};

const packageProblem = (from, name) => {
  if (from.top === 'contracts') return 'package';
  if (from.top !== 'modules') return null;
  if (from.layer === 'domain') return DOMAIN_PACKAGES.includes(name) ? null : 'package';
  return ['application', 'infrastructure'].includes(from.layer) && WEB_PACKAGES.includes(name) ? 'package' : null;
};

/** Every broken rule as "kind: file → target", and the graphs the cycle check needs. */
const scan = () => {
  const broken = new Set();
  const modules = new Map();
  const files = new Map();
  let count = 0;
  for (const file of walk('backend/src')) {
    const path = rel(file);
    const from = placeOf(path);
    // Tests may reach inside; scripts and migrations run on their own, by hand.
    if (isTestFile(path) || ['scripts', 'migrations'].includes(from.top)) continue;
    count++;
    const typeOnly = typeOnlySpecs(file);
    const note = (kind, target) => kind && broken.add(`${kind}: ${stripExt(path.slice(SRC.length))} → ${target}`);
    for (const spec of importsOf(file)) {
      if (!spec.startsWith('.')) {
        if (!typeOnly.has(spec)) note(packageProblem(from, packageName(spec)), packageName(spec));
        continue;
      }
      const target = resolveFile(resolve(dirname(file), spec));
      const targetPath = rel(target);
      if (!targetPath.startsWith(SRC)) continue;
      const to = placeOf(targetPath);
      if (to.top === 'scripts') note('runtime-uses-script', stripExt(targetPath.slice(SRC.length)));
      note(problemOf(from, to, typeOnly.has(spec)), stripExt(targetPath.slice(SRC.length)));
      if (typeOnly.has(spec) || from.top !== 'modules' || to.top !== 'modules') continue;
      if (from.module === to.module) files.set(path, (files.get(path) ?? new Set()).add(targetPath));
      else if (to.layer === 'index') modules.set(from.module, (modules.get(from.module) ?? new Set()).add(to.module));
    }
  }
  const cycles = [...cyclesOf(modules).map(c => `module cycle: ${c.join(' → ')}`), ...cyclesOf(files).map(c => `file cycle: ${c.join(' → ')}`)];
  return { broken: [...broken].sort(), cycles, count };
};

/** Problems of the backend, plus one line on what was checked. `write` renews the exception list. */
export const checkBackend = ({ write = false } = {}) => {
  const { broken, cycles, count } = scan();
  if (write) writeFileSync(EXCEPTIONS, `${JSON.stringify(broken, null, 2)}\n`);
  const known = new Set(existsSync(EXCEPTIONS) ? JSON.parse(readFileSync(EXCEPTIONS, 'utf8')) : []);
  const problems = [
    ...broken.filter(b => !known.has(b)).map(b => `[backend] ${b}`),
    ...[...known].filter(k => !broken.includes(k)).map(k => `[backend] fixed, remove it from scripts/boundaries/backend-exceptions.json: ${k}`),
    ...cycles.map(c => `[backend] ${c}`),
  ];
  return { problems, summary: `backend: ${count} files, no module or file cycles, ${known.size} known exceptions` };
};
