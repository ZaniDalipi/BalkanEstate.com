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
 * Exit code 1 when any rule is broken.
 */
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/** Folders the whole repo scans for imports of a module. */
const SCAN = ['src', 'components', 'context', 'hooks', 'services', 'utils', 'config', 'constants', 'constants.ts', 'types.ts', 'App.tsx', 'index.tsx', 'backend/src', 'functions', 'scripts'];
const SKIP_DIRS = new Set(['node_modules', 'dist', '.git', 'coverage']);
const EXTS = ['.ts', '.tsx', '.js', '.mjs', '.jsx'];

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
];

/** The layers of a migrated frontend feature (the blog's layout). */
const FRONTEND_LAYERS = {
  // Pure rules: only other domain files and pure shared code.
  domain: { mayImport: ['domain'], packages: [], external: PURE_SHARED },
  // API calls: domain + the shared http client.
  // Google Places (src/shared/places) is a network client like the http client.
  data: { mayImport: ['domain', 'data'], packages: [], external: ['src/infrastructure/api', 'src/shared/places', ...PURE_SHARED] },
  presentation: { mayImport: ['domain', 'data', 'presentation'], packages: '*', external: '*' },
  tests: { mayImport: '*', packages: '*', external: '*' },
};

/**
 * Legacy root files migrated features may still import, until the shared code
 * moves (Phase 3, B9), with the reason. A feature lists the ones it uses.
 */
const TRANSITIONAL_LEGACY = {
  'components/shared/UserAvatar': 'shared avatar component, moves to src/shared in B9',
  'components/shared/Footer': 'shared site footer, moves to src/shared in B9',
  'components/shared/Modal': 'shared dialog, moves to src/shared in B9',
  'utils/currency': 'shared price formatting, moves to src/shared in B9',
  'constants': 'shared icon set, moves to src/shared in B9',
  'config/mediaConfig': 'image URL helpers, move to src/infrastructure/media in B9',
  'types': 'shared Property/AppView types, move to src/shared in B9',
  'context/AppContext': 'session state, replaced by the auth feature in B8',
  'services/osmService': 'geocoding client, moves to src/infrastructure in B9',
  'components/shared/Decorative3D': 'shared decorative shapes, move to src/shared in B9',
  'components/shared/DefaultAvatar': 'shared avatar fallback, moves to src/shared in B9',
  'components/shared/StarRating': 'shared rating stars, move to src/shared in B9',
  'components/shared/Toast': 'shared toast, moves to src/shared in B9',
  'utils/propertyUtils': 'listing filter matching, shared by search, saved, rental and villas; any feature home makes a cycle (search↔saved, properties↔listing-events), so it moves to src/shared in B9',
  'utils/bedroomFilter': 'bedroom filter rule used by propertyUtils (which imports it relatively), moves to src/shared with it in B9',
  'utils/featureMatchRequest': 'feature-match request builder used by propertyUtils, moves to src/shared with it in B9',
  'services/geminiService': 'AI client shared with seller and the hero, moves to src/infrastructure in B8',
  'utils/slug': 'listing URL slugs, move to src/shared in B9',
  'utils/balkanLocations': 'Balkan country and city lists, move to src/shared in B9',
  'components/shared/AchievementsSection': 'awards list for agents and agencies, moves to the achievements feature in B9',
  'constants/countries': 'Balkan country table, moves to src/shared in B9',
  'components/shared/AgentsHeroBanner': 'agents page hero, moves into the agents feature in B9',
  'components/shared/AgentReviewForm': 'review form for agents, moves into the agents feature in B9',
  'constants/phoneCountryCodes': 'phone country codes and formatting, moves to src/shared in B9',
  'lib/utils': 'class-name helper (cn), moves to src/shared in B9',
  'config/galleryImages': 'photo gallery sources and cache warm-up, shared with src/components/property; moves to src/infrastructure/media in B9',
  'config/mapStyles': 'map tile styles, shared with the map feature; moves to src/infrastructure in B9',
  'config/cadastreLayers': 'cadastre WMS layer table, shared with the legacy property map; moves to src/infrastructure in B9',
  'config/legacyCloudinary': 'URLs of photos still on Cloudinary, moves to src/infrastructure/media in B9',
  'utils/priceUtils': 'price-drop display helpers, shared with src/components/property; move to src/shared in B9',
  'components/ui/liquid-glass-button': 'shared glass button, moves to src/shared/components in B9',
  'components/ui/image-stream-hero': 'villa destination corridor (home is its only user), moves with the legacy roots in B9',
  'context/AlertContext': 'the app-wide alert provider (App.tsx), moves to src/app in B9',
  'config/seededCityImages': 'seeded city photo list (admin villa destinations, its tests), moves to src/infrastructure/media in B9',
};

/** A layered (Tier B) frontend feature and the transitional legacy imports it still has. */
const frontendFeature = (feature, legacy = []) => ({
  name: `frontend feature: ${feature}`,
  root: `src/features/${feature}`,
  // What other code may import: index.ts, *.page.ts, *.lazy.ts (see FEATURE_ENTRY).
  layers: FRONTEND_LAYERS,
  legacyAllowed: Object.fromEntries(legacy.map(file => [file, TRANSITIONAL_LEGACY[file]])),
});

const MODULES = [
  frontendFeature('blog', ['components/shared/UserAvatar']),
  frontendFeature('calculators', ['components/shared/Footer', 'utils/currency', 'constants']),
  frontendFeature('financing', ['components/shared/Footer']),
  frontendFeature('payments', ['context/AppContext', 'constants', 'components/shared/Modal']),
  frontendFeature('subscription', ['context/AppContext', 'constants', 'types']),
  frontendFeature('pricing', ['context/AppContext', 'constants', 'components/shared/Footer', 'config/mediaConfig']),
  frontendFeature('analytics', ['context/AppContext', 'constants', 'utils/currency', 'config/mediaConfig']),
  frontendFeature('valuation', [
    'components/shared/Footer', 'utils/currency', 'types', 'context/AppContext', 'services/osmService',
    // From main's valuation V2 (merged after B8b): agent photos, the comparables map, the city picker.
    'config/mediaConfig', 'config/mapStyles', 'utils/balkanLocations',
  ]),
  frontendFeature('room-styler', ['constants', 'config/mediaConfig', 'config/legacyCloudinary', 'context/AppContext']),
  frontendFeature('videos', ['types']),
  frontendFeature('comparison', ['components/shared/Modal', 'types', 'utils/currency', 'constants', 'config/mediaConfig']),
  frontendFeature('guides', ['components/shared/Footer']),
  frontendFeature('legal', ['components/shared/Footer']),
  frontendFeature('hints'),
  frontendFeature('achievements', ['constants']),
  frontendFeature('auctions'),
  frontendFeature('open-houses', ['config/mediaConfig']),
  frontendFeature('listing-events', ['types', 'utils/currency', 'config/mediaConfig']),
  frontendFeature('listing-sources', ['config/mediaConfig', 'types']),
  frontendFeature('map', [
    'types', 'constants', 'context/AppContext', 'config/mediaConfig', 'config/mapStyles', 'config/cadastreLayers',
    'utils/currency', 'services/osmService',
  ]),
  frontendFeature('developments', [
    'context/AppContext', 'types', 'config/mediaConfig', 'utils/balkanLocations', 'constants/phoneCountryCodes',
  ]),
  frontendFeature('contact', ['context/AppContext']),
  frontendFeature('notifications', ['context/AppContext']),
  frontendFeature('saved', [
    'context/AppContext', 'types', 'constants', 'config/mediaConfig', 'utils/propertyUtils', 'utils/slug',
    'components/shared/Decorative3D', 'components/shared/DefaultAvatar',
    'components/shared/Footer', 'components/shared/StarRating', 'components/shared/Toast',
  ]),
  frontendFeature('business-directory', [
    'context/AppContext', 'constants', 'config/mediaConfig', 'utils/slug', 'utils/balkanLocations',
    'components/shared/Footer', 'components/shared/UserAvatar',
  ]),
  frontendFeature('properties'),
  frontendFeature('search', [
    'context/AppContext', 'types', 'constants', 'config/mediaConfig', 'utils/slug', 'utils/currency',
    'utils/propertyUtils', 'utils/bedroomFilter', 'utils/featureMatchRequest', 'components/ui/liquid-glass-button',
    'services/geminiService', 'services/osmService',
    'components/shared/Modal', 'components/shared/Toast', 'components/shared/Footer', 'components/shared/DefaultAvatar',
  ]),
  frontendFeature('property-details', [
    'context/AppContext', 'types', 'constants', 'constants/countries', 'config/mediaConfig', 'config/galleryImages',
    'config/mapStyles', 'config/legacyCloudinary', 'utils/currency', 'utils/slug', 'utils/priceUtils',
    'components/shared/Modal', 'components/shared/Footer', 'components/shared/DefaultAvatar',
  ]),
  frontendFeature('agencies', [
    'context/AppContext', 'types', 'constants', 'config/mediaConfig', 'utils/currency', 'utils/balkanLocations',
    'services/osmService', 'components/shared/Footer', 'components/shared/Modal', 'components/shared/UserAvatar',
    'components/shared/Decorative3D', 'components/shared/AchievementsSection',
  ]),
  frontendFeature('agents', [
    'context/AppContext', 'types', 'constants', 'constants/countries', 'config/mediaConfig', 'utils/currency', 'utils/slug',
    'lib/utils', 'components/shared/DefaultAvatar', 'components/shared/AchievementsSection', 'components/shared/StarRating',
    'components/shared/UserAvatar', 'components/shared/Footer', 'components/shared/Decorative3D',
    'components/shared/AgentsHeroBanner', 'components/shared/AgentReviewForm',
  ]),
  frontendFeature('rental', [
    'context/AppContext', 'types', 'constants', 'config/mediaConfig', 'utils/currency', 'utils/slug',
    'utils/balkanLocations', 'utils/bedroomFilter', 'services/geminiService', 'services/osmService',
    'components/shared/DefaultAvatar', 'components/shared/Footer', 'components/shared/Toast', 'components/ui/liquid-glass-button',
  ]),
  frontendFeature('villas', [
    'context/AppContext', 'types', 'constants', 'config/mediaConfig', 'utils/currency', 'utils/slug',
    'utils/balkanLocations', 'utils/propertyUtils', 'utils/bedroomFilter', 'services/geminiService', 'services/osmService',
    'components/shared/DefaultAvatar', 'components/shared/Footer', 'components/shared/Toast', 'components/ui/liquid-glass-button',
  ]),
  frontendFeature('seller', [
    'context/AppContext', 'context/AlertContext', 'types', 'constants', 'config/mediaConfig', 'utils/currency',
    'utils/balkanLocations', 'services/geminiService', 'services/osmService',
    'components/shared/Modal', 'components/shared/Footer', 'components/ui/liquid-glass-button',
  ]),
  frontendFeature('credentials', ['constants', 'constants/phoneCountryCodes']),
  frontendFeature('account', [
    'context/AppContext', 'types', 'constants', 'config/mediaConfig', 'utils/currency', 'utils/balkanLocations',
    'components/shared/Footer', 'components/shared/DefaultAvatar',
  ]),
  frontendFeature('agency-dashboard', ['context/AppContext', 'types', 'constants', 'components/shared/UserAvatar']),
  frontendFeature('inquiries', ['context/AppContext', 'types', 'constants', 'config/mediaConfig', 'components/shared/UserAvatar']),
  frontendFeature('messaging', ['context/AppContext', 'constants', 'config/mediaConfig', 'components/shared/UserAvatar', 'utils/currency', 'utils/slug']),
  frontendFeature('promotions', ['constants', 'config/mediaConfig', 'utils/currency']),
  frontendFeature('promo', ['config/mediaConfig']),
  frontendFeature('market-pages', ['components/shared/Footer']),
  frontendFeature('cities', [
    'components/shared/Footer', 'utils/currency', 'constants', 'config/mediaConfig', 'config/mapStyles',
    'context/AppContext', 'services/osmService',
  ]),
  frontendFeature('auth', [
    'context/AppContext', 'constants', 'constants/phoneCountryCodes', 'types',
  ]),
  frontendFeature('admin', [
    'context/AppContext', 'constants', 'constants/countries', 'config/mediaConfig',
    'config/seededCityImages', 'components/shared/UserAvatar', 'types',
  ]),
  frontendFeature('home', [
    'context/AppContext', 'components/shared/Footer', 'config/mediaConfig', 'constants/countries',
    'utils/slug', 'components/shared/UserAvatar', 'components/ui/image-stream-hero', 'types',
  ]),
  {
    name: 'backend module: content',
    root: 'backend/src/modules/content',
    publicEntry: p => p === 'index.ts',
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
const isTestFile = r => /\.(test|spec)\.[jt]sx?$/.test(r) || /(^|\/)(tests?|__tests__|e2e)\//.test(r) || r.startsWith('src/tests/');
const exemptImporter = r => isTestFile(r) || r.startsWith('functions/') || r.startsWith('scripts/');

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
    const srcAliases = ['shared', 'features', 'hooks', 'lib', 'app', 'i18n'];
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
const layered = MODULES.filter(m => Object.keys(m.layers).length > 0);
console.log(`✔ Boundaries OK: public API of ${MODULES.length} modules; layers, legacy imports and cycles of ${layered.map(m => m.name).join(', ')} (${allFiles.length} files scanned)`);
