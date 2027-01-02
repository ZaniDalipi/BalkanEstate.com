#!/usr/bin/env node
/**
 * Looks through the built website before it is published: no source maps, no
 * server settings and no credentials. The Google Maps browser key is public by
 * design (restricted to our websites at Google) and may be there.
 *   node scripts/security/check-build.mjs dist
 */
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { findBuildProblems } from './buildRules.mjs';

const root = process.argv[2] ?? 'dist';
const files = readdirSync(root, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => path.join(entry.parentPath ?? entry.path, entry.name));

const problems = files.flatMap((file) => {
  const text = /\.(js|mjs|css|html|json|txt|webmanifest|map)$/.test(file) ? readFileSync(file, 'utf8') : '';
  return findBuildProblems(path.relative(root, file), text, process.env.VITE_GOOGLE_MAPS_KEY);
});

if (problems.length > 0) {
  console.error(`The build must not be published:\n  ${problems.join('\n  ')}`);
  process.exit(1);
}
console.log(`Build checked: ${files.length} files, nothing private in them.`);
