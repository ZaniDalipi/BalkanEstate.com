/** Keeps the search feature's layers pointing one way (docs/architecture/search). */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const FEATURE = join(process.cwd(), 'src/features/search');

const importsOf = (layer: string) =>
    readdirSync(join(FEATURE, layer), { recursive: true, encoding: 'utf8' })
        .filter((file) => /\.tsx?$/.test(file))
        .flatMap((file) =>
            [...readFileSync(join(FEATURE, layer, file), 'utf8').matchAll(/from '([^']+)'/g)].map((m) => `${file} → ${m[1]}`),
        );

describe('search layers', () => {
    it('domain is pure: its own files and shared code only, no framework', () => {
        const found = importsOf('domain');
        expect(found.length).toBeGreaterThan(0);
        expect(found.filter((line) => !/→ (\.\/|@\/src\/shared\/(types|geo|property|search|illustrations\/types|utils\/validation|constants\/propertyTypes)\b)/.test(line))).toEqual([]);
    });
});
