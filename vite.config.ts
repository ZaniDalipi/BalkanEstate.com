import path from 'path';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

/**
 * A feature's public `index.ts` only re-exports (lint-enforced). Marking it
 * side-effect free lets Rollup drop the re-exported modules an importer does
 * not use; without this, importing one hook from a feature would pull every
 * module the index re-exports (and their libraries) into the importer's chunk.
 */
const featureIndexesSideEffectFree = (): Plugin => ({
  name: 'feature-indexes-side-effect-free',
  transform(code, id) {
    if (/[\\/]src[\\/]features[\\/][^\\/]+[\\/]index\.ts$/.test(id)) {
      return { code, map: null, moduleSideEffects: false };
    }
    return null;
  },
});

export default defineConfig(({ mode }) => {
    // Load env file based on `mode` in the current working directory.
    // Set the third parameter to '' to load all env regardless of the `VITE_` prefix.
    const env = loadEnv(mode, process.cwd(), '');

    // Determine API target based on environment
    const apiTarget = env.VITE_API_URL || 'http://localhost:5001';
    const wsTarget = env.VITE_WS_URL || 'ws://localhost:5001';
    const isProduction = mode === 'production';
    // Same default as config/mediaConfig.ts when the variable isn't set where the build runs.
    const mediaCdnOrigin = ((env.VITE_MEDIA_CDN_URL || '').trim() || (isProduction ? 'https://media.balkanestateai.com' : ''))
      .replace(/^["']|["']$/g, '').replace(/\/+$/, '').replace(/^(?!https?:\/\/)/i, 'https://');

    // Only log in development
    if (mode === 'development') {
      console.log(`🚀 Starting Vite in ${mode} mode`);
      console.log(`📡 API Target: ${apiTarget}`);
    }

    // Security headers for development server
    const securityHeaders = {
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'SAMEORIGIN',
      'X-XSS-Protection': '1; mode=block',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
    };

    return {
      server: {
        port: 3000,
        host: '0.0.0.0',
        allowedHosts: [
          'localhost',
          '127.0.0.1',
          '.balkanestateai.com',
          '.ngrok-free.dev',
          '.ngrok.io',
        ],
        headers: securityHeaders,
        proxy: mode === 'development' ? {
          '/api': {
            target: apiTarget,
            changeOrigin: true,
            secure: false,
          },
          '/socket.io': {
            target: apiTarget,
            changeOrigin: true,
            secure: false,
            ws: true,
          },
        } : undefined, // No proxy in staging/production (direct API calls)
      },
      plugins: [
        featureIndexesSideEffectFree(),
        tailwindcss(),
        react(),
        VitePWA({
          // 'prompt' (not 'autoUpdate'): in autoUpdate mode vite-plugin-pwa
          // attaches a service-worker `activated` listener that calls
          // window.location.reload() whenever an updated SW activates. Combined
          // with skipWaiting/clientsClaim below that activation happened
          // immediately after every deploy, reloading the page mid-session —
          // the production-only "page keeps refreshing" issue. In 'prompt' mode
          // no auto-reload listener is registered; since we never call the
          // returned updateSW(), the new SW simply waits and takes over on the
          // user's next visit. (Service workers don't run in dev, which is why
          // this only ever happened in production.)
          registerType: 'prompt',
          // Don't inject a render-blocking <script> in <head>.
          // We register the SW manually after page load in index.tsx
          // to keep it out of the critical rendering path.
          injectRegister: null,
          // Small icons only. The logo SVGs in public/icons embed ~1-2MB of bitmaps
          // each; precaching them made every first visit download ~6MB of logos.
          includeAssets: ['icons/*.png', 'icons/logo-3d-256.webp', 'robots.txt'],
          manifest: {
            name: 'BalkanEstateAI',
            short_name: 'BalkanEstate',
            description: 'Find your dream property in the Balkans with AI. Browse houses, apartments, and villas for sale across Serbia, Montenegro, Croatia, Bosnia, North Macedonia, and Albania.',
            start_url: '/',
            id: '/',
            display: 'standalone',
            display_override: ['standalone', 'minimal-ui'],
            background_color: '#ffffff',
            theme_color: '#0252CD',
            orientation: 'any',
            scope: '/',
            lang: 'en',
            dir: 'ltr',
            categories: ['real estate', 'property', 'housing', 'business'],
            prefer_related_applications: false,
            launch_handler: {
              client_mode: ['navigate-existing', 'auto']
            },
            icons: [
              {
                src: '/icons/icon-72x72.png',
                sizes: '72x72',
                type: 'image/png',
                purpose: 'any'
              },
              {
                src: '/icons/icon-96x96.png',
                sizes: '96x96',
                type: 'image/png',
                purpose: 'any'
              },
              {
                src: '/icons/icon-128x128.png',
                sizes: '128x128',
                type: 'image/png',
                purpose: 'any'
              },
              {
                src: '/icons/icon-144x144.png',
                sizes: '144x144',
                type: 'image/png',
                purpose: 'any'
              },
              {
                src: '/icons/icon-152x152.png',
                sizes: '152x152',
                type: 'image/png',
                purpose: 'any'
              },
              {
                src: '/icons/icon-192x192.png',
                sizes: '192x192',
                type: 'image/png',
                purpose: 'any'
              },
              {
                src: '/icons/icon-384x384.png',
                sizes: '384x384',
                type: 'image/png',
                purpose: 'any'
              },
              {
                src: '/icons/icon-512x512.png',
                sizes: '512x512',
                type: 'image/png',
                purpose: 'any'
              },
              {
                src: '/icons/icon-maskable-192x192.png',
                sizes: '192x192',
                type: 'image/png',
                purpose: 'maskable'
              },
              {
                src: '/icons/icon-maskable-512x512.png',
                sizes: '512x512',
                type: 'image/png',
                purpose: 'maskable'
              }
            ],
            shortcuts: [
              {
                name: 'Search Properties',
                short_name: 'Search',
                description: 'Search for properties in the Balkans',
                url: '/search',
                icons: [{ src: '/icons/icon-96x96.png', sizes: '96x96' }]
              },
              {
                name: 'Find Agents',
                short_name: 'Agents',
                description: 'Find verified real estate agents',
                url: '/agents',
                icons: [{ src: '/icons/icon-96x96.png', sizes: '96x96' }]
              },
              {
                name: 'Saved Properties',
                short_name: 'Saved',
                description: 'View your saved properties',
                url: '/saved-properties',
                icons: [{ src: '/icons/icon-96x96.png', sizes: '96x96' }]
              }
            ]
          },
          workbox: {
            // Precache the app shell, not the whole site. This used to precache
            // every file (~33MB: all 10 language packs, the admin dashboard,
            // the HEIC converter, MapLibre, full-size partner images), which a
            // phone downloaded in the background on its first visit, competing
            // with the page itself. What is left out is cached on first use by
            // the `/assets/` runtime rule below, so a visitor still gets their
            // own language and the pages they open offline.
            globPatterns: ['**/*.{js,css,html,ico,woff,woff2}'],
            globIgnores: [
              '**/i18n-*.js',            // one language per visitor, fetched on demand
              '**/heic-converter*.js',   // only when an iPhone photo is uploaded
              '**/maplibre*.js',         // only the 3D building view
              '**/AdminDashboard*.js',
              '**/*Dashboard*.js',
              '**/node_modules/**',
            ],
            maximumFileSizeToCacheInBytes: 1024 * 1024, // nothing over 1MB belongs in the shell
            // Safari Mobile fix: import a script that strips response.redirected
            // from navigation responses before Safari can reject them with
            // "Response served by service worker has redirections"
            importScripts: ['/sw-safari-fix.js', '/sw-push.js'],
            // Exclude API routes from service worker interception
            // API calls (especially payments) should always be live, not cached
            // Exclude OAuth callback: Safari throws "Response served by service worker
            // has redirections" (WebKitInternal:0) when the SW intercepts a navigation
            // that arrived via a server-side 302 redirect (e.g. /api/auth/google/callback
            // → /auth/callback?token=...). The SW's response.redirected===true causes
            // WebKit to reject it. Excluding the path lets the CDN serve index.html
            // directly so React picks up the ?token= query params normally.
            navigateFallbackDenylist: [/^\/api\//, /^\/auth\/callback/],
            runtimeCaching: [
              // Build output is content-hashed, so a cached file never goes
              // stale: whatever the shell did not precache is kept on first use.
              {
                urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith('/assets/'),
                handler: 'CacheFirst',
                options: {
                  cacheName: 'app-assets',
                  expiration: { maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 * 60 },
                  cacheableResponse: { statuses: [200] },
                },
              },
              {
                urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
                handler: 'CacheFirst',
                options: {
                  cacheName: 'google-fonts-cache',
                  expiration: {
                    maxEntries: 10,
                    maxAgeSeconds: 60 * 60 * 24 * 365 // 1 year
                  },
                  cacheableResponse: {
                    statuses: [0, 200]
                  }
                }
              },
              {
                urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
                handler: 'CacheFirst',
                options: {
                  cacheName: 'gstatic-fonts-cache',
                  expiration: {
                    maxEntries: 10,
                    maxAgeSeconds: 60 * 60 * 24 * 365 // 1 year
                  },
                  cacheableResponse: {
                    statuses: [0, 200]
                  }
                }
              },
              // Images uploaded before R2, still served by Cloudinary.
              {
                urlPattern: /^https:\/\/res\.cloudinary\.com\/.*/i,
                handler: 'StaleWhileRevalidate',
                options: {
                  cacheName: 'cloudinary-images-cache',
                  expiration: { maxEntries: 100, maxAgeSeconds: 60 * 60 * 24 * 30 },
                  // Only proper CORS responses (not opaque): the annotation canvas needs them.
                  cacheableResponse: { statuses: [200] },
                },
              },
              // Our R2 photos (VITE_MEDIA_CDN_URL). Not CacheFirst: curated city
              // photos are re-seeded in place under the same URL.
              ...(mediaCdnOrigin ? [{
                urlPattern: new RegExp('^' + mediaCdnOrigin.replace(/[.*+?^$()|[\]{}\\/]/g, '\\$&') + '/', 'i'),
                handler: 'StaleWhileRevalidate' as const,
                options: {
                  cacheName: 'media-images-cache',
                  expiration: {
                    maxEntries: 100,
                    maxAgeSeconds: 60 * 60 * 24 * 30 // 30 days
                  },
                  cacheableResponse: {
                    // Only cache proper CORS responses (not opaque)
                    // This prevents canvas taint errors when annotating images
                    statuses: [200]
                  }
                }
              }] : []),
              {
                urlPattern: /^https:\/\/images\.unsplash\.com\/.*/i,
                handler: 'CacheFirst',
                options: {
                  cacheName: 'unsplash-images-cache',
                  expiration: {
                    maxEntries: 50,
                    maxAgeSeconds: 60 * 60 * 24 * 30 // 30 days
                  },
                  cacheableResponse: {
                    statuses: [0, 200]
                  }
                }
              }
              // NOTE: API routes are NOT cached by service worker
              // Payment verification and other API calls must always be fresh
            ],
            // Do NOT skipWaiting/clientsClaim: forcing a new SW to activate
            // mid-session is what caused the disruptive production reloads.
            // Let the updated SW stay in "waiting" and take control on the
            // user's next page load, following the standard SW lifecycle.
            skipWaiting: false,
            clientsClaim: false
          },
          devOptions: {
            enabled: false,
          }
        })
      ],
      css: {
        // Disable Vite's built-in PostCSS processing - let @tailwindcss/vite handle it
        postcss: {
          plugins: [],
        },
      },
      define: {
        // SECURITY: Never expose API keys in frontend bundle
        // AI operations must go through backend API routes for security
        '__APP_ENV__': JSON.stringify(mode),
      },
      resolve: {
        alias: {
          // Folders in src/
          '@/shared': path.resolve(__dirname, 'src/shared'),
          '@/features': path.resolve(__dirname, 'src/features'),
          '@/hooks': path.resolve(__dirname, 'src/hooks'),
          '@/lib': path.resolve(__dirname, 'src/lib'),
          '@/app': path.resolve(__dirname, 'src/app'),
          '@/i18n': path.resolve(__dirname, 'src/i18n'),
          // Folders at root level (most utils, context, components are here)
          '@/utils': path.resolve(__dirname, 'utils'),
          '@/context': path.resolve(__dirname, 'context'),
          '@/components': path.resolve(__dirname, 'components'),
          '@/constants': path.resolve(__dirname, 'constants'),
          '@/config': path.resolve(__dirname, 'config'),
          // Fallback for anything else
          '@': path.resolve(__dirname, '.'),
        }
      },
      build: {
        // Output directory based on environment
        outDir: isProduction ? 'dist' : `dist-${mode}`,
        // No sourcemaps in production for security
        sourcemap: !isProduction,
        // Minify in production
        minify: isProduction ? 'esbuild' : false,
        rollupOptions: {
          output: {
            // Use content-based hash for cache busting
            entryFileNames: `assets/[name].[hash].js`,
            // A lazy page or component loads through its feature's `<X>.page.ts` /
            // `<X>.lazy.ts` entry; name the chunk after X, as before the entries.
            chunkFileNames: chunk => `assets/${chunk.name.replace(/\.(page|lazy)$/, '')}.[hash].js`,
            assetFileNames: `assets/[name].[hash].[ext]`,
            manualChunks(id) {
              // Absolute, so a `constants/` folder inside a feature is not
              // mistaken for the shared one at the repository root.
              const sharedConstantsDir = path.resolve(__dirname, 'constants') + path.sep;

              // ============================================================
              // ADVERTISING — must ship under a name no ad blocker matches
              // ============================================================
              // Chunks are named after their entry module, which produced
              // AdSlot.*.js, NetworkAd.*.js, InFeedAd.*.js and friends. Filter
              // lists match those on sight, and a blocked chunk does not just
              // lose the ad: the page that imports it fails to load at all,
              // because the import is part of its module graph. Collapsing the
              // feature into one neutrally named chunk keeps the page working
              // for the ~30% of visitors running a blocker — they simply see
              // no ads, which is the correct outcome.
              if (
                id.includes('/features/promo/') ||
                // The admin's banner screens are named after what they manage,
                // so they would ship as AdBannerManager.*.js and take the admin
                // dashboard down with them when blocked.
                /\/features\/admin\/components\/Ad(BannerManager|LocationPreview|BannerManagerForm)/.test(id) ||
                id.includes('/features/admin/components/useAdBannerManager')
              ) {
                return 'promo-slots';
              }

              // ============================================================
              // VENDOR CHUNKS - Third-party libraries split by functionality
              // ============================================================
              if (id.includes('node_modules')) {
                // Core React - must load first, keep separate and small
                if (id.includes('node_modules/react/') || id.includes('node_modules/react-dom/') || id.includes('node_modules/scheduler/')) {
                  return 'react-vendor';
                }
                // React Query - data fetching (used by most pages)
                if (id.includes('@tanstack/react-query')) {
                  return 'react-query';
                }
                // Map functionality - lazy loaded only on map pages
                if (id.includes('leaflet') || id.includes('react-leaflet')) {
                  return 'leaflet';
                }
                // 3D Map (MapLibre) - very large, lazy loaded
                if (id.includes('maplibre-gl')) {
                  return 'maplibre';
                }
                // three.js - the terrain tool's 3D plot model, lazy loaded with its dialog
                // …with the vector-tile decoder its buildings layer reads OpenStreetMap tiles with
                if (id.includes('node_modules/three/') || id.includes('node_modules/@mapbox/vector-tile/') || id.includes('node_modules/pbf/') || id.includes('node_modules/@mapbox/point-geometry/')) {
                  return 'three';
                }
                // Internationalization - needed early but separate
                if (id.includes('i18next') || id.includes('react-i18next')) {
                  return 'i18n';
                }
                // Animation library - lazy loaded
                if (id.includes('framer-motion')) {
                  return 'animation';
                }
                // NOTE: socket.io removed from manual chunks due to circular dep with vendor
                // AI/Gemini - only for AI features
                if (id.includes('@google/genai') || id.includes('@google/generative-ai')) {
                  return 'ai';
                }
                // Image compression - only for uploads
                if (id.includes('browser-image-compression')) {
                  return 'image-utils';
                }
                // HEIC/HEIF decoder - heavy, only loaded on demand when a user
                // actually uploads a HEIC image (dynamic import in imageConversion).
                if (id.includes('heic2any') || id.includes('libheif')) {
                  return 'heic-converter';
                }
                // Form handling
                if (id.includes('react-hook-form') || id.includes('@hookform')) {
                  return 'forms';
                }
                // Zustand state management
                if (id.includes('zustand')) {
                  return 'state';
                }
                // Helmet for SEO
                if (id.includes('react-helmet')) {
                  return 'seo';
                }
                // Date handling
                if (id.includes('date-fns') || id.includes('dayjs') || id.includes('moment')) {
                  return 'date-utils';
                }
                // Libraries only some screens use. Left to the catch-all below
                // they sat in `vendor`, which every page loads before it can
                // render: ~900KB of spreadsheet parsing, Google Maps bindings,
                // GSAP and avatar art on pages that use none of them (even the
                // spreadsheet reader, which the code already imports lazily).
                // A chunk of their own is fetched only by the screens that use it.
                if (id.includes('read-excel-file') || id.includes('fflate')) {
                  return 'spreadsheet';
                }
                if (id.includes('@react-google-maps') || id.includes('@googlemaps/')) {
                  return 'google-maps';
                }
                if (id.includes('node_modules/gsap')) {
                  return 'gsap';
                }
                if (id.includes('@dicebear')) {
                  return 'avatars';
                }
                // All other node_modules
                return 'vendor';
              }

              // ============================================================
              // APPLICATION CHUNKS - Only truly standalone features
              // Let Rollup handle features with cross-dependencies
              // ============================================================

              // Shared leaf modules that belong to no feature: the icon set and
              // the country tables, imported by nearly every screen in the app.
              //
              // Left unassigned, Rollup folds them into whichever feature chunk
              // happens to reach them, and that chunk is then imported by every
              // other one. Any import back the other way closes a cycle between
              // two chunks — which an ES module graph reports not as a build
              // warning but as `Cannot access 'X' before initialization` in the
              // browser, on a page that renders nothing. That is exactly what
              // happened when the icons were swallowed into `promo-slots` and
              // `auth` pulled them back out. Their own chunk is a leaf, so it
              // cannot take part in a cycle at all.
              if (id.startsWith(sharedConstantsDir)) {
                return 'app-constants';
              }

              // Auth is deliberately NOT a manual chunk any more.
              //
              // It was assigned one on the premise that it is "standalone, no
              // deps on other features", and that stopped being true: auth and
              // the promo chunk both reach the same shared modules (the API
              // layer, the global context, shared UI), which Rollup then splits
              // between the two — leaving each importing the other. Rollup says
              // so on every build ("Circular chunk: auth -> promo-slots ->
              // auth"), and whether that cycle is merely ugly or fatal comes
              // down to which module happens to be evaluated first: a small
              // change anywhere in the graph turns it into `Cannot access 'X'
              // before initialization` and a blank page.
              //
              // Rollup's own chunking has the whole graph in view and does not
              // produce that. The auth screens are lazy imports, so they still
              // arrive as chunks of their own — just ones it is allowed to
              // arrange safely.
              // Legal pages - each page separate for better code splitting. The
              // page's lazy entry (legal/<Page>.page.ts) goes with it; left out,
              // Rollup parks that facade in the main entry and preloads the page.
              if (/\/features\/legal\/(presentation\/pages\/)?PrivacyPolicyPage/.test(id)) {
                return 'legal-privacy';
              }
              if (/\/features\/legal\/(presentation\/pages\/)?TermsOfServicePage/.test(id)) {
                return 'legal-terms';
              }
              if (/\/features\/legal\/(presentation\/pages\/)?CookiePolicyPage/.test(id)) {
                return 'legal-cookies';
              }
              if (/\/features\/legal\/(presentation\/pages\/)?RefundPolicyPage/.test(id)) {
                return 'legal-refund';
              }
              // Homepage below-fold sections (lazy-loaded)
              if (id.includes('/features/home/components/CategoriesSection') ||
                  id.includes('/features/home/components/PopularCitiesSection') ||
                  id.includes('/features/home/components/NewsSection') ||
                  id.includes('/features/home/components/HowItWorksSection') ||
                  id.includes('/features/home/components/TestimonialsSection') ||
                  id.includes('/features/home/components/CTASection')) {
                return 'home-below-fold';
              }
              // i18n language bundles - each language in its own chunk (loaded on demand)
              if (id.includes('/i18n/locales/') && id.includes('/bundle')) {
                const langMatch = id.match(/\/locales\/([a-z]{2})\/bundle/);
                if (langMatch && langMatch[1] !== 'en') {
                  return `i18n-${langMatch[1]}`;
                }
              }

              // NOTE: Let Rollup handle these automatically to avoid circular deps:
              // - admin (circular with payments)
              // - payments/pricing (circular with admin)
              // - messaging (depends on shared components)
              // - analytics (depends on shared hooks)
              // - search, property-details, agents, seller, saved, cities, tools

              // Let Rollup handle remaining code splitting automatically
            },
          },
        },
        // Improve chunk loading
        chunkSizeWarningLimit: 500,
        // Enable tree-shaking for better dead code elimination
        treeshake: {
          moduleSideEffects: 'no-external',
          propertyReadSideEffects: false,
        },
        // Optimize CSS code splitting
        cssCodeSplit: true,
        // Security: Clear console logs in production build
        // Use ES2019 for better Safari compatibility (es2020 has optional chaining/nullish
        // coalescing that Safari sometimes doesn't handle correctly)
        target: 'es2019',
        // Ensure hashes change only when content changes
        assetsInlineLimit: 4096, // Inline assets smaller than 4kb
      },
      esbuild: {
        // Drop console.log and debugger in production
        drop: isProduction ? ['console', 'debugger'] : [],
        // Safari compatibility: explicit target for esbuild to ensure proper transpilation
        // of optional chaining and other ES2020+ features
        target: 'es2019',
      },
      // Preview server configuration (for testing builds locally)
      preview: {
        port: 3001,
        host: '0.0.0.0',
        headers: securityHeaders,
      },
      // Optimize dependencies for faster dev startup
      optimizeDeps: {
        // heic2any is only ever reached via a dynamic import() (HEIC upload
        // conversion), so Vite's startup scan doesn't discover it and would
        // otherwise optimize it on-demand on first use — causing a
        // "504 Outdated Optimize Dep" failure on that request. Pre-bundle it here.
        include: ['maplibre-gl', 'heic2any'],
        esbuildOptions: {
          // Use esnext so class fields stay native and the __publicField helper
          // is never injected — fixes "not defined" errors in MapLibre GL workers
          target: 'esnext',
        },
      },
    };
});
