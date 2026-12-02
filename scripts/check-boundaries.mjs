#!/usr/bin/env node
/**
 * Dependency-boundary check for migrated feature modules (no dependencies).
 *
 *   node scripts/check-boundaries.mjs        (npm run check:boundaries)
 *
 * For every module listed in MODULES below it checks:
 *  1. Public API — code outside the module imports only its public entries.
 *  2. Layers     — each layer imports only the layers (and packages) it may.
 *  3. Cycles     — no import cycle between files inside the module.
 *  4. Legacy     — no imports from the legacy root folders, except the listed ones.
 *
 * Only migrated modules are listed, so legacy code is not flagged. Add a module
 * here when it is migrated (see docs/architecture/FEATURE_MODULE_GUIDE.md).
 * Exit code 1 when any rule is broken.
 */
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/** Folders the whole repo scans for imports of a module. */
const SCAN = ['src', 'components', 'context', 'hooks', 'services', 'utils', 'config', 'App.tsx', 'index.tsx', 'backend/src', 'functions', 'scripts'];
const SKIP_DIRS = new Set(['node_modules', 'dist', '.git', 'coverage']);
const EXTS = ['.ts', '.tsx', '.js', '.mjs', '.jsx'];

const LEGACY_ROOTS = ['components', 'context', 'hooks', 'services', 'utils', 'config', 'constants', 'constants.ts', 'types.ts'];

const MODULES = [
  {
    name: 'frontend feature: blog',
    root: 'src/features/blog',
    // What other code may import.
    publicEntries: ['index.ts', 'BlogPage.page.ts', 'ArticleManager.page.ts'],
    layers: {
      // Pure rules: only other domain files.
      domain: { mayImport: ['domain'], packages: [] },
      // API calls: domain + the shared http client.
      data: { mayImport: ['domain', 'data'], packages: [], external: ['src/shared/api'] },
      presentation: { mayImport: ['domain', 'data', 'presentation'], packages: '*', external: '*' },
      tests: { mayImport: '*', packages: '*', external: '*' },
    },
    // Legacy root imports still allowed (to be removed in Phase 3), with the reason.
    legacyAllowed: {
      'components/shared/UserAvatar': 'shared avatar component, moves to src/shared in Phase 3',
    },
  },
  {
    name: 'backend module: content',
    root: 'backend/src/modules/content',
    publicEntries: ['index.ts'],
    layers: {
      // Pure rules: no imports outside the domain, no packages.
      domain: { mayImport: ['domain'], packages: [] },
      application: {
        mayImport: ['domain', 'application', 'infrastructure'], packages: [],
        external: ['backend/src/shared', 'backend/src/utils/logger'],
      },
      infrastructure: {
        mayImport: ['domain', 'infrastructure'], packages: ['axios'],
        external: ['backend/src/models', 'backend/src/utils', 'backend/src/services/mediaService'],
      },
      presentation: {
        mayImport: ['domain', 'application', 'presentation'], packages: ['express', 'multer'],
        external: ['backend/src/shared', 'backend/src/middleware'],
      },
      __tests__: { mayImport: '*', packages: '*', external: '*' },
    },
    legacyAllowed: {},
  },
];

// ── File walking and import parsing ──────────────────────────────────────────

const walk = (p, out = []) => {
  const abs = join(ROOT, p);
  if (!existsSync(abs)) return out;
  if (statSync(abs).isFile()) {
    if (EXTS.some(e => abs.endsWith(e)) && !abs.endsWith('.d.ts')) out.push(abs);
    return out;
  }
  for (const entry of readdirSync(abs)) {
    if (SKIP_DIRS.has(entry)) continue;
    walk(join(p, entry), out);
  }
  return out;
};

const IMPORT_RE = /(?:import|export)\s+(?:type\s+)?(?:[^'"`;]*?\s+from\s+)?['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)|require\(\s*['"]([^'"]+)['"]\s*\)/g;

const importsOf = file => {
  const text = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  const specs = [];
  for (const m of text.matchAll(IMPORT_RE)) specs.push(m[1] || m[2] || m[3]);
  return specs;
};

const resolveFile = base => {
  for (const candidate of [base, ...EXTS.map(e => base + e), ...EXTS.map(e => join(base, 'index' + e))]) {
    if (existsSync(candidate) && statSync(candidate).isFile()) return candidate;
  }
  return base;
};

/** Absolute path an import points to, or null for packages. */
const resolveSpec = (spec, fromFile) => {
  if (spec.startsWith('.')) return resolveFile(resolve(dirname(fromFile), spec));
  if (spec.startsWith('@/src/')) return resolveFile(join(ROOT, 'src', spec.slice(6)));
  if (spec.startsWith('@/')) {
    const rest = spec.slice(2);
    // Same order as vite.config.ts: src/ aliases first, then the repo root.
    const srcAliases = ['shared', 'features', 'hooks', 'lib', 'domain', 'app', 'data', 'i18n'];
    if (srcAliases.includes(rest.split('/')[0])) return resolveFile(join(ROOT, 'src', rest));
    return resolveFile(join(ROOT, rest));
  }
  return null;
};

const rel = abs => relative(ROOT, abs).split(sep).join('/');
const packageName = spec => (spec.startsWith('@') ? spec.split('/').slice(0, 2).join('/') : spec.split('/')[0]);
const stripExt = p => p.replace(/\.(tsx?|mjs|jsx?)$/, '').replace(/\/index$/, '');

// ── Checks ───────────────────────────────────────────────────────────────────

const problems = [];
const allFiles = SCAN.flatMap(p => walk(p));

for (const mod of MODULES) {
  const inModule = abs => rel(abs).startsWith(mod.root + '/');
  const layerOf = abs => rel(abs).slice(mod.root.length + 1).split('/')[0];
  const publicPaths = new Set(mod.publicEntries.map(e => `${mod.root}/${e}`));
  const graph = new Map();

  for (const file of allFiles) {
    const fromInside = inModule(file);
    for (const spec of importsOf(file)) {
      const target = resolveSpec(spec, file);
      const where = `${rel(file)} → '${spec}'`;

      if (!fromInside) {
        // 1. Public API
        if (target && inModule(target) && !publicPaths.has(rel(target))) {
          problems.push(`[public API] ${mod.name}: ${where} (import from ${mod.publicEntries.join(' or ')})`);
        }
        continue;
      }

      const layer = layerOf(file);
      const rules = mod.layers[layer];
      if (!rules) continue; // module root files (index, page entries)

      if (target === null) {
        // 2a. Packages per layer
        if (rules.packages !== '*' && !rules.packages.includes(packageName(spec))) {
          problems.push(`[layer] ${mod.name}: ${layer} may not use package '${packageName(spec)}' (${where})`);
        }
        continue;
      }

      const targetRel = rel(target);
      if (inModule(target)) {
        if (!graph.has(file)) graph.set(file, new Set());
        graph.get(file).add(target);
        // 2b. Layer direction
        const targetLayer = layerOf(target);
        if (rules.mayImport !== '*' && mod.layers[targetLayer] && !rules.mayImport.includes(targetLayer)) {
          problems.push(`[layer] ${mod.name}: ${layer} may not import ${targetLayer} (${where})`);
        }
        continue;
      }

      // 4. Legacy root folders
      const top = targetRel.split('/')[0];
      if (LEGACY_ROOTS.includes(top) && !mod.legacyAllowed[stripExt(targetRel)]) {
        problems.push(`[legacy] ${mod.name}: ${where} imports legacy '${stripExt(targetRel)}'`);
        continue;
      }
      // 2c. Code outside the module per layer
      if (rules.external !== '*' && !LEGACY_ROOTS.includes(top)) {
        const allowed = (rules.external || []).some(prefix => targetRel === prefix || targetRel.startsWith(prefix));
        if (!allowed) problems.push(`[layer] ${mod.name}: ${layer} may not import '${stripExt(targetRel)}' (${where})`);
      }
    }
  }

  // 3. Cycles inside the module (DFS with colours)
  const state = new Map();
  const stack = [];
  const visit = node => {
    state.set(node, 'open');
    stack.push(node);
    for (const next of graph.get(node) || []) {
      if (state.get(next) === 'open') {
        const cycle = stack.slice(stack.indexOf(next)).concat(next).map(rel);
        problems.push(`[cycle] ${mod.name}: ${cycle.join(' → ')}`);
      } else if (!state.has(next)) {
        visit(next);
      }
    }
    stack.pop();
    state.set(node, 'done');
  };
  for (const node of graph.keys()) if (!state.has(node)) visit(node);
}

if (problems.length > 0) {
  console.error(`✖ ${problems.length} boundary problem(s):`);
  for (const p of problems) console.error(`  ${p}`);
  process.exit(1);
}
console.log(`✔ Boundaries OK for ${MODULES.map(m => m.name).join(', ')} (${allFiles.length} files scanned)`);
