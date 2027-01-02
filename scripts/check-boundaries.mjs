#!/usr/bin/env node
/**
 * Dependency-boundary check for migrated feature modules (no dependencies).
 *
 *   node scripts/check-boundaries.mjs        (npm run check:boundaries)
 *
 * Every frontend feature (src/features/<f>) is checked for rule 1 (Tier A).
 * Layered modules, listed in MODULES below, are also checked for rules 2–4:
 *  1. Public API — code outside the module imports only its public entries
 *     (index.ts, *.page.ts, *.lazy.ts). Exempt importers: tests (they may test
 *     internals) and functions/ + scripts/, which run without Vite and import
 *     pure files by path.
 *  2. Layers     — each layer imports only the layers (and packages) it may.
 *  3. Cycles     — no import cycle between files inside the module.
 *  4. Legacy     — no imports from the legacy root folders, except the listed ones.
 *
 * Add a module to MODULES when it gets its layers (Tier B, see
 * docs/architecture/FEATURE_MODULE_GUIDE.md); Tier A modules are found automatically.
 * The backend has its own rules in scripts/boundaries/backend.mjs, with the exceptions
 * that still exist in backend-exceptions.json (after fixing one, renew the list with
 * --write-backend-exceptions; never to let a new one in).
 * Exit code 1 when any rule is broken.
 */
import { readdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { checkBackend } from './boundaries/backend.mjs';
import { ROOT, cyclesOf, importsOf, isTestFile, packageName, rel, resolveFile, stripExt, walk } from './boundaries/files.mjs';

/** Folders the whole repo scans for imports of a module. */
const SCAN = ['src', 'components', 'context', 'hooks', 'services', 'utils', 'config', 'constants', 'constants.ts', 'types.ts', 'App.tsx', 'index.tsx', 'functions', 'scripts'];

const LEGACY_ROOTS = ['components', 'context', 'hooks', 'services', 'utils', 'config', 'constants', 'constants.ts', 'types.ts'];

/**
 * Pure shared code a feature's domain/ and data/ may use: date and locale
 * formatting, the shared validators and the shared types. None of it imports
 * React, a package, I/O or legacy code (checked when added, B4); the
 * frontend's counterpart of the backend's `backend/src/shared`.
 */
const PURE_SHARED = [
  'src/shared/utils/dmyDate', 'src/shared/utils/intlLocale', 'src/shared/utils/validation', 'src/shared/types',
  // The listing attribute rules (type attributes, total area, construction status): pure, checked in B6a.
  'src/shared/property/typeAttributes', 'src/shared/property/area', 'src/shared/property/construction',
  // Place names, distances and the text search engine: pure (no React, fetch or DOM), checked in B6c.
  'src/shared/geo', 'src/shared/search',
  // Amenity matching (moved from utils/ in B6c).
  'src/shared/property/amenityMatch',
  // Named balconies, terraces, basement rooms and parking spots (from main): pure, no imports.
  'src/shared/property/spaceItems',
  // The illustration name unions (type-only).
  'src/shared/illustrations/types',
  // Floor-plan helpers, the plan listing limits and the property type rules: pure, checked in B6e.
  'src/shared/utils/floorplans', 'src/shared/utils/subscriptionHelpers', 'src/shared/constants/propertyTypes',
  // Loan maths and 24h clock times (from main, merged after B7): pure, no imports.
  'src/shared/finance', 'src/shared/utils/clockTime',
  // Plan feature placeholders ("{listingsLimit} listings"): pure, no imports, checked in B8b.
  'src/shared/utils/featurePlaceholders',
  // CSV cells and web-address checks (from main's security phase 4): pure, no imports. Domain code uses
  // only `csvCell` and `externalHref`/`safeHttpUrl`; `openExternal` is for presentation code.
  'src/shared/utils/csv', 'src/shared/utils/externalUrl',
  // The bedroom and feature-match filter rules (from the root utils/ in B9): pure, type imports only.
  'src/shared/property/bedroomFilter', 'src/shared/property/featureMatchRequest',
  // The API's shapes, shared with the backend and the functions (Phase 5): types and value lists only.
  'backend/src/contracts/',
];

/** The layers of a migrated frontend feature (the blog's layout). */
const FRONTEND_LAYERS = {
  // Pure rules: only other domain files and pure shared code.
  domain: { mayImport: ['domain'], packages: [], external: PURE_SHARED },
  // API calls: domain + the shared http client.
  // Google Places (src/shared/places) and the geocoder (src/infrastructure/geo, from the root
  // services/ in B9) are network clients like the http client.
  data: { mayImport: ['domain', 'data'], packages: [], external: ['src/infrastructure/api', 'src/infrastructure/geo', 'src/shared/places', ...PURE_SHARED] },
  presentation: { mayImport: ['domain', 'data', 'presentation'], packages: '*', external: '*' },
  tests: { mayImport: '*', packages: '*', external: '*' },
};

/**
 * Legacy root files migrated features could import while the shared code moved.
 * Empty since B9: the legacy root folders are gone, so no feature imports them.
 */
const TRANSITIONAL_LEGACY = {};

/** A layered (Tier B) frontend feature and the transitional legacy imports it still has. */
const frontendFeature = feature => ({
  name: `frontend feature: ${feature}`,
  root: `src/features/${feature}`,
  // What other code may import: index.ts, *.page.ts, *.lazy.ts (see FEATURE_ENTRY).
  layers: FRONTEND_LAYERS,
  legacyAllowed: TRANSITIONAL_LEGACY,
});

const MODULES = [
  frontendFeature('blog'),
  frontendFeature('calculators'),
  frontendFeature('financing'),
  frontendFeature('payments'),
  frontendFeature('subscription'),
  frontendFeature('pricing'),
  frontendFeature('analytics'),
  frontendFeature('valuation'),
  frontendFeature('room-styler'),
  frontendFeature('videos'),
  frontendFeature('comparison'),
  frontendFeature('guides'),
  frontendFeature('legal'),
  frontendFeature('hints'),
  frontendFeature('achievements'),
  frontendFeature('auctions'),
  frontendFeature('open-houses'),
  frontendFeature('listing-events'),
  frontendFeature('listing-sources'),
  frontendFeature('map'),
  frontendFeature('developments'),
  frontendFeature('contact'),
  frontendFeature('notifications'),
  frontendFeature('saved'),
  frontendFeature('business-directory'),
  frontendFeature('properties'),
  frontendFeature('search'),
  frontendFeature('property-details'),
  frontendFeature('agencies'),
  frontendFeature('agents'),
  frontendFeature('rental'),
  frontendFeature('villas'),
  frontendFeature('seller'),
  frontendFeature('credentials'),
  frontendFeature('account'),
  frontendFeature('agency-dashboard'),
  frontendFeature('inquiries'),
  frontendFeature('messaging'),
  frontendFeature('promotions'),
  frontendFeature('promo'),
  frontendFeature('market-pages'),
  frontendFeature('cities'),
  frontendFeature('auth'),
  frontendFeature('admin'),
  frontendFeature('home'),
  frontendFeature('balkan-explorer'),
  frontendFeature('how-it-works'),
];

/** A frontend feature's public entries: its index.ts and lazy page/component entries. */
const FEATURE_ENTRY = p => p === 'index.ts' || /^[^/]+\.(page|lazy)\.ts$/.test(p);

// Tier A: every feature folder not listed above (public-API rule only).
for (const f of readdirSync(join(ROOT, 'src/features'))) {
  const root = `src/features/${f}`;
  if (!statSync(join(ROOT, root)).isDirectory() || MODULES.some(m => m.root === root)) continue;
  MODULES.push({ name: `feature: ${f}`, root, layers: {}, legacyAllowed: {} });
}
for (const m of MODULES) if (!m.publicEntry) m.publicEntry = FEATURE_ENTRY;

/** Importers exempt from the public-API rule (see the header). */
const exemptImporter = r => isTestFile(r) || r.startsWith('functions/') || r.startsWith('scripts/');

// ── Import resolution ────────────────────────────────────────────────────────

/** Absolute path an import points to, or null for packages. */
const resolveSpec = (spec, fromFile) => {
  if (spec.startsWith('.')) return resolveFile(resolve(dirname(fromFile), spec));
  if (spec.startsWith('@/src/')) return resolveFile(join(ROOT, 'src', spec.slice(6)));
  if (spec.startsWith('@/')) {
    const rest = spec.slice(2);
    // Same order as vite.config.ts: src/ aliases first, then the repo root.
    const srcAliases = ['shared', 'features', 'app', 'i18n'];
    if (srcAliases.includes(rest.split('/')[0])) return resolveFile(join(ROOT, 'src', rest));
    return resolveFile(join(ROOT, rest));
  }
  return null;
};

// ── Checks ───────────────────────────────────────────────────────────────────

const problems = [];
const allFiles = SCAN.flatMap(p => walk(p));

/**
 * Folders retired in Phase 3: the old root folders and the unlayered src/ folders
 * (components, hooks, context, utils, lib). No code may live in them again.
 */
const RETIRED_DIRS = [...LEGACY_ROOTS, 'src/components', 'src/hooks', 'src/context', 'src/utils', 'src/lib'];
for (const dir of RETIRED_DIRS) {
  for (const file of walk(dir)) {
    problems.push(`[retired] ${rel(file)}: ${dir}/ is retired; put it in a feature, src/shared, src/app or src/infrastructure`);
  }
}

for (const mod of MODULES) {
  const inModule = abs => rel(abs).startsWith(mod.root + '/');
  const layerOf = abs => rel(abs).slice(mod.root.length + 1).split('/')[0];
  const isPublic = abs => mod.publicEntry(rel(abs).slice(mod.root.length + 1));
  const graph = new Map();

  for (const file of allFiles) {
    const fromInside = inModule(file);
    for (const spec of importsOf(file)) {
      const target = resolveSpec(spec, file);
      const where = `${rel(file)} → '${spec}'`;

      if (!fromInside) {
        // 1. Public API
        if (target && inModule(target) && !isPublic(target) && !exemptImporter(rel(file))) {
          problems.push(`[public API] ${mod.name}: ${where} (import its index.ts or a *.page.ts / *.lazy.ts entry)`);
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

  // 3. Cycles inside the module
  for (const cycle of cyclesOf(graph)) problems.push(`[cycle] ${mod.name}: ${cycle.map(rel).join(' → ')}`);
}

// 5. Across the stacks: the web app, the functions and the scripts reach into backend/src only
//    for the API contracts (and the media sizes, shared before the contracts existed).
const BACKEND_SHARED = ['backend/src/contracts/', 'backend/src/shared/media/mediaVariants.ts'];
for (const file of allFiles) {
  if (isTestFile(rel(file))) continue;
  for (const spec of importsOf(file)) {
    const target = resolveSpec(spec, file);
    const targetRel = target && rel(target);
    if (targetRel?.startsWith('backend/') && !BACKEND_SHARED.some(prefix => targetRel.startsWith(prefix))) {
      problems.push(`[cross-stack] ${rel(file)} → '${spec}' (outside backend/, import only backend/src/contracts)`);
    }
  }
}

const backend = checkBackend({ write: process.argv.includes('--write-backend-exceptions') });
problems.push(...backend.problems);

if (problems.length > 0) {
  console.error(`✖ ${problems.length} boundary problem(s):`);
  for (const p of problems) console.error(`  ${p}`);
  process.exit(1);
}
const layered = MODULES.filter(m => Object.keys(m.layers).length > 0);
console.log(`✔ Boundaries OK: public API of ${MODULES.length} modules; layers, legacy imports and cycles of ${layered.map(m => m.name).join(', ')} (${allFiles.length} files scanned); ${backend.summary}`);
