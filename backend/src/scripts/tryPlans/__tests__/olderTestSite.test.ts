import { testSitesIn } from '../olderTestSite';

const LIST = `
    1     0 /sbin/launchd
  100     1 -zsh
  101   100 npm run try:plans
  102   101 sh -c ts-node --transpile-only src/scripts/tryPlans/index.ts
  103   102 node /me/backend/node_modules/.bin/ts-node --transpile-only src/scripts/tryPlans/index.ts
  104   103 /usr/local/bin/node -r ts-node/register/transpile-only /me/backend/src/scripts/tryPlans/index.ts serve-only
  200     1 node /me/backend/node_modules/.bin/ts-node --transpile-only src/scripts/tryPlans/index.ts days 8
  201     1 node /me/node_modules/.bin/vite
  202     1 vim src/scripts/tryPlans/index.ts
  301     1 sh -c ts-node --transpile-only src/scripts/tryPlans/index.ts
  302   301 node /me/backend/node_modules/.bin/ts-node --transpile-only src/scripts/tryPlans/index.ts
`;

describe('an older test site', () => {
  it('is found with its server, and nothing else is', () => {
    expect(testSitesIn(LIST, 302)).toEqual([103, 104]);
  });
  it('is never the one that asks', () => {
    expect(testSitesIn(LIST, 103)).toEqual([104, 302]);
    expect(testSitesIn('', 1)).toEqual([]);
  });
});
