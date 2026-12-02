// ESLint, scoped to migrated feature modules and shared infrastructure.
//
// Legacy code is not linted yet (it would report thousands of issues). A folder
// joins MIGRATED when its feature is migrated: see
// docs/architecture/FEATURE_MODULE_GUIDE.md. `npm run lint` runs this config;
// `npm run check:boundaries` covers the whole repo for imports into migrated modules.
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import boundaries from 'eslint-plugin-boundaries';

/** Migrated code that this config lints. */
export const MIGRATED = [
  'src/features/blog',
  'src/features/map/measurement',
  'src/infrastructure',
];

const filesOf = dirs => dirs.map(d => `${d}/**/*.{ts,tsx}`);

/** Libraries too heavy to load from a feature's public entry or its domain. */
const HEAVY = ['maplibre-gl', 'leaflet', 'react-leaflet', '@react-google-maps/api', 'three', 'gsap', 'lenis'];

/** Legacy root folders: no new imports from migrated code. */
// Aliased imports only: relative paths into the legacy folders are caught by
// scripts/check-boundaries.mjs, which resolves them properly.
const LEGACY_PATTERNS = [
  '@/components/*', '@/context/*', '@/services/*', '@/utils/*', '@/config/*', '@/constants', '@/constants/*', '@/types',
];

/** Legacy imports still allowed, until the shared UI moves (Phase 3, legacy batch). */
const LEGACY_EXCEPTIONS = ['components/shared/UserAvatar'];
/** Aliased legacy imports, minus the exceptions. */
const LEGACY_REGEX = `^@/(?!(?:${LEGACY_EXCEPTIONS.join('|')})$)(components|context|services|utils|config|constants|types)(/|$)`;

export default tseslint.config(
  { ignores: ['**/node_modules/**', 'dist/**', 'dist-*/**', 'backend/**', 'functions/**', 'public/**', 'playwright-report/**', 'test-results/**'] },

  {
    files: filesOf(MIGRATED),
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    plugins: { boundaries },
    settings: {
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
    },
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
          // Other features only through their public entries (index.ts, *.page.ts).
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
            message: 'import another feature through its index.ts or *.page.ts, not its internals',
          },
          {
            from: { element: { types: ['domain', 'data', 'presentation', 'feature'] } },
            disallow: {
              to: {
                element: {
                  type: 'feature',
                  captured: { feature: '!{{ from.captured.feature }}' },
                  fileInternalPath: '!{index.ts,*.page.ts}',
                },
              },
            },
            message: 'import another feature through its index.ts or *.page.ts, not its internals',
          },
        ],
      }],
      'no-restricted-imports': ['error', {
        patterns: [{ regex: LEGACY_REGEX, message: 'No new imports from legacy root folders; use src/shared, src/infrastructure or a feature' }],
      }],
      'no-restricted-syntax': ['error', {
        selector: "CallExpression[callee.name='fetch']",
        message: 'Use apiRequest/uploadRequest/blobRequest from the shared httpClient (third-party URLs: wrap in data/ with a comment)',
      }],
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

  // Public entries stay light: no heavy libraries re-exported.
  {
    files: MIGRATED.map(d => `${d}/index.ts`),
    rules: {
      'no-restricted-imports': ['error', {
        paths: HEAVY.map(name => ({ name, message: 'Public entries must not pull heavy libraries into importers' })),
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
);
