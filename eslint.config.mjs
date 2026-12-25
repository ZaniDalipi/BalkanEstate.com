// ESLint, in two scopes (docs/architecture/decisions/ADR-0004-eslint-scoped.md):
//  - every feature (Tier A): other features only through their public entries
//    (index.ts, *.page.ts, *.lazy.ts); index.ts re-exports only.
//  - MIGRATED (Tier B, layered): the full rule set below.
// The rest of the legacy code is not linted yet (it would report thousands of
// issues). `npm run lint` runs this config; `npm run check:boundaries` covers
// the whole repo, including importers outside src/features.
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import boundaries from 'eslint-plugin-boundaries';
import reactHooks from 'eslint-plugin-react-hooks';

/** Migrated code that this config lints. */
export const MIGRATED = [
  'src/features/account',
  'src/features/achievements',
  'src/features/analytics',
  'src/features/balkan-explorer',
  'src/features/admin',
  'src/features/agencies',
  'src/features/agency-dashboard',
  'src/features/agents',
  'src/features/auctions',
  'src/features/auth',
  'src/features/blog',
  'src/features/business-directory',
  'src/features/calculators',
  'src/features/comparison',
  'src/features/contact',
  'src/features/financing',
  'src/features/credentials',
  'src/features/developments',
  'src/features/guides',
  'src/features/hints',
  'src/features/inquiries',
  'src/features/messaging',
  'src/features/promotions',
  'src/features/promo',
  'src/features/market-pages',
  'src/features/cities',
  'src/features/home',
  'src/features/how-it-works',
  'src/features/legal',
  'src/features/listing-events',
  'src/features/listing-sources',
  'src/features/notifications',
  'src/features/payments',
  'src/features/subscription',
  'src/features/pricing',
  'src/features/saved',
  'src/features/search',
  'src/features/seller',
  'src/features/open-houses',
  'src/features/properties',
  'src/features/property-details',
  'src/features/rental',
  'src/features/room-styler',
  'src/features/valuation',
  'src/features/videos',
  'src/features/villas',
  'src/features/map',
  'src/infrastructure',
];

const filesOf = dirs => dirs.map(d => `${d}/**/*.{ts,tsx}`);

/** Libraries too heavy to load from a feature's public entry or its domain. */
const HEAVY = ['maplibre-gl', 'leaflet', 'react-leaflet', '@react-google-maps/api', 'three', 'gsap', 'lenis'];

/** Legacy root folders (removed in B9): no imports of them. */
// Aliased imports only: relative paths into the legacy folders are caught by
// scripts/check-boundaries.mjs, which resolves them properly.
const LEGACY_PATTERNS = [
  '@/components/*', '@/context/*', '@/services/*', '@/utils/*', '@/config/*', '@/constants', '@/constants/*', '@/types',
  '@/hooks/*', '@/lib/*', '@/src/components/*', '@/src/hooks/*', '@/src/context/*', '@/src/utils/*', '@/src/lib/*',
];

/**
 * The legacy root folders are gone (Phase 3, B9), and so are the unlayered src/
 * folders (src/components, src/hooks, src/context, src/utils, src/lib): nothing may
 * import them, so the pattern below has no exceptions. It stays so the folders are not brought back.
 */
const LEGACY_REGEX = '^@/(components|context|services|utils|config|constants|types|hooks|lib|src/(components|context|hooks|lib|utils))(/|$)';

const BOUNDARY_SETTINGS = {
  'import/resolver': { typescript: { project: './tsconfig.json' } },
  'boundaries/elements': [
    { type: 'domain', pattern: 'src/features/*/**/domain', capture: ['feature'] },
    { type: 'data', pattern: 'src/features/*/**/data', capture: ['feature'] },
    { type: 'presentation', pattern: 'src/features/*/presentation', capture: ['feature'] },
    { type: 'tests', pattern: 'src/features/*/tests', capture: ['feature'] },
    { type: 'feature', pattern: 'src/features/*', capture: ['feature'] },
    { type: 'shared', pattern: 'src/shared' },
    { type: 'app', pattern: 'src/app' },
  ],
};

const ENTRY_MESSAGE = 'import another feature through its index.ts, *.page.ts or *.lazy.ts, not its internals';
/** Other features only through their public entries (index.ts, *.page.ts, *.lazy.ts). */
const CROSS_FEATURE_POLICIES = [
  {
    from: { element: { types: ['domain', 'data', 'presentation', 'feature'] } },
    disallow: {
      to: {
        element: {
          types: ['domain', 'data', 'presentation', 'tests'],
          captured: { feature: '!{{ from.captured.feature }}' },
        },
      },
    },
    message: ENTRY_MESSAGE,
  },
  {
    from: { element: { types: ['domain', 'data', 'presentation', 'feature'] } },
    disallow: {
      to: {
        element: {
          type: 'feature',
          captured: { feature: '!{{ from.captured.feature }}' },
          fileInternalPath: '!{index.ts,*.page.ts,*.lazy.ts}',
        },
      },
    },
    message: ENTRY_MESSAGE,
  },
];

/** Backend folders held to the lint rules (older code in the other layers is not yet). */
const BACKEND_LINTED = [
  'backend/src/{app,contracts,shared,infrastructure}/**/*.ts',
  'backend/src/server.ts',
  'backend/src/modules/*/domain/**/*.ts',
  'backend/src/modules/*/{index,module,models}.ts',
];

/** Files among them that still use `any`. Do not add to this list. */
const BACKEND_LOOSE_TYPES = [
  'backend/src/app/bootstrap/initDatabase.ts',
  'backend/src/app/composition/registerErrorHandlers.ts',
  'backend/src/infrastructure/audit/{ActivityLog,activityLogger}.ts',
  'backend/src/infrastructure/cache/responseCache.ts',
  'backend/src/infrastructure/database/database.ts',
  'backend/src/infrastructure/monitoring/sentry.ts',
  'backend/src/infrastructure/security/{fieldEncryption,payloadEncryption}.ts',
  'backend/src/modules/analytics/domain/viewInsights.ts',
  'backend/src/modules/market/domain/{cityShowcaseInput,villaDestinationInput}.ts',
  'backend/src/modules/properties/domain/{highlightingUtils,responseSanitizer}.ts',
  'backend/src/modules/saved-searches/domain/savedArea.ts',
];

/** Tests may reach into the feature they test (and mock other features' internals). */
const TEST_FILES = ['**/*.test.{ts,tsx}', '**/*.spec.{ts,tsx}', '**/tests/**', '**/__tests__/**'];

export default tseslint.config(
  { ignores: ['**/node_modules/**', 'dist/**', 'dist-*/**', 'backend/*', '!backend/src', 'backend/src/**/__tests__/**', 'functions/**', 'public/**', 'playwright-report/**', 'test-results/**'] },

  // Tier A, every feature: other features only through their public entries.
  {
    files: ['src/features/**/*.{ts,tsx}'],
    ignores: TEST_FILES,
    extends: [tseslint.configs.base],
    // react-hooks is registered so the code's existing disable comments resolve.
    plugins: { boundaries, 'react-hooks': reactHooks },
    settings: BOUNDARY_SETTINGS,
    linterOptions: { reportUnusedDisableDirectives: 'off' },
    rules: { 'boundaries/dependencies': [2, { default: 'allow', policies: CROSS_FEATURE_POLICIES }] },
  },

  // A feature's index.ts only re-exports: the build marks it side-effect free
  // (vite.config.ts), and a curated list keeps the public API deliberate.
  {
    files: ['src/features/*/index.ts'],
    rules: {
      'no-restricted-syntax': ['error',
        { selector: 'Program > ExpressionStatement', message: 'index.ts re-exports only: no code with side effects' },
        { selector: 'ExportAllDeclaration', message: 'index.ts lists its exports (no export *)' },
      ],
      'no-restricted-imports': ['error', {
        paths: HEAVY.map(name => ({ name, message: 'Public entries must not pull heavy libraries into importers' })),
      }],
    },
  },

  {
    files: filesOf(MIGRATED),
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    plugins: { boundaries, 'react-hooks': reactHooks },
    settings: BOUNDARY_SETTINGS,
    rules: {
      'boundaries/dependencies': [2, {
        default: 'allow',
        policies: [
          // Domain: pure. Only other domain files of the same feature.
          {
            from: { element: { type: 'domain' } },
            disallow: { to: { element: { types: ['data', 'presentation', 'tests', 'feature', 'app'] } } },
            message: 'domain/ is pure: it may import only domain/ files',
          },
          // Data: domain + data of the same feature, and shared infrastructure.
          {
            from: { element: { type: 'data' } },
            disallow: { to: { element: { types: ['presentation', 'tests', 'app'] } } },
            message: 'data/ may import only domain/ and data/',
          },
          ...CROSS_FEATURE_POLICIES,
        ],
      }],
      'no-restricted-imports': ['error', {
        patterns: [{ regex: LEGACY_REGEX, message: 'No new imports from legacy root folders; use src/shared, src/infrastructure or a feature' }],
      }],
      'no-restricted-syntax': ['error', {
        selector: "CallExpression[callee.name='fetch']",
        message: 'Use apiRequest/uploadRequest/blobRequest from the shared httpClient (third-party URLs: wrap in data/ with a comment)',
      }],
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'error',
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
    },
  },

  // Domain files: no framework, no HTTP, no heavy libraries.
  {
    files: MIGRATED.map(d => `${d}/**/domain/**/*.{ts,tsx}`),
    rules: {
      'no-restricted-imports': ['error', {
        paths: ['react', '@tanstack/react-query', 'zustand', 'react-i18next', 'framer-motion', ...HEAVY]
          .map(name => ({ name, message: 'domain/ must not depend on frameworks or UI libraries' })),
        patterns: [
          { group: ['**/infrastructure/*', '**/infrastructure/**'], message: 'domain/ must not do I/O' },
          { group: LEGACY_PATTERNS, message: 'No new imports from legacy root folders' },
        ],
      }],
    },
  },

  // Tests may mock fetch and use loose types for fixtures.
  {
    files: MIGRATED.map(d => `${d}/**/tests/**/*.{ts,tsx}`),
    rules: { 'no-restricted-syntax': 'off', '@typescript-eslint/no-explicit-any': 'off' },
  },

  // The shared HTTP client is where the raw `fetch` calls live: it is what the
  // rule sends everyone else to. Only these files are exempt.
  {
    files: ['src/infrastructure/api/**/*.ts'],
    ignores: ['src/infrastructure/api/**/*.test.ts'],
    rules: { 'no-restricted-syntax': 'off' },
  },

  // Backend: the composition root, what modules share and the pure rules are
  // linted. Who may import whom is checked by scripts/boundaries/backend.mjs.
  {
    files: BACKEND_LINTED,
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    linterOptions: { reportUnusedDisableDirectives: 'off' },
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      '@typescript-eslint/no-require-imports': 'off',
      // Text cleaning matches control characters and odd spaces on purpose.
      'no-control-regex': 'off',
      'no-irregular-whitespace': 'off',
      'no-useless-escape': 'off',
    },
  },
  { files: BACKEND_LOOSE_TYPES, rules: { '@typescript-eslint/no-explicit-any': 'off' } },

  // A module's index.ts lists its exports.
  {
    files: ['backend/src/modules/*/{index,module}.ts'],
    extends: [tseslint.configs.base],
    rules: {
      'no-restricted-syntax': ['error',
        { selector: 'ExportAllDeclaration', message: 'index.ts and module.ts list their exports (no export *)' },
      ],
    },
  },
);
