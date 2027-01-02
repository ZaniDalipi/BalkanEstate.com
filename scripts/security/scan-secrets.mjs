#!/usr/bin/env node
/**
 * Stops credentials from reaching Git.
 *   node scripts/security/scan-secrets.mjs            every file in Git (CI)
 *   node scripts/security/scan-secrets.mjs --staged   what is about to be committed (pre-commit)
 * Prints where and what kind, never the value.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { findSecrets, isSecretFile } from './secretRules.mjs';

const MAX_BYTES = 2 * 1024 * 1024;
const BINARY = /\.(png|jpe?g|webp|gif|ico|woff2?|ttf|otf|eot|pdf|zip|whl|mp4|glb|gz)$/i;

const staged = process.argv.includes('--staged');
process.chdir(execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim());
const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 512 * 1024 * 1024 });
const files = git(...(staged ? ['diff', '--cached', '--name-only', '--diff-filter=ACMR', '-z'] : ['ls-files', '-z'])).split('\0').filter(Boolean);

const problems = [];
for (const file of files) {
  if (isSecretFile(file)) problems.push(`${file}: this kind of file does not belong in Git`);
  if (BINARY.test(file)) continue;
  // Before a commit the staged text counts, which may differ from the file.
  const text = staged ? git('show', `:${file}`) : existsSync(file) ? readFileSync(file, 'utf8') : '';
  if (text.length > MAX_BYTES) continue;
  for (const { line, kind } of findSecrets(text)) problems.push(`${file}:${line}: ${kind}`);
}

if (problems.length > 0) {
  console.error(`Possible credentials (${problems.length}):\n  ${problems.join('\n  ')}`);
  console.error('\nTake them out of the file. One that was ever pushed must also be replaced: docs/security/CREDENTIAL_ROTATION.md.');
  console.error('Not a credential? Add "secret-scan: allow" and the reason in a comment on that line.');
  process.exit(1);
}
console.log(`No credentials found in ${files.length} files.`);
