// The same tests as jest.config.js without checking types again (`npm run build`
// does that): faster, and it fits in the memory of a CI machine.
const base = require('./jest.config.js');

const [[pattern, [transformer, options]]] = Object.entries(base.transform);

/** @type {import('ts-jest').JestConfigWithTsJest} */
module.exports = {
  ...base,
  verbose: false,
  transform: {
    [pattern]: [transformer, { ...options, diagnostics: false, tsconfig: { ...options.tsconfig, isolatedModules: true } }],
  },
};
