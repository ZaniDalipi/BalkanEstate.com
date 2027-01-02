import { belongsToServer } from '../serverFiles';

describe('belongsToServer', () => {
  it.each(['models/Property.ts', 'modules/invoices/index.ts', 'locales/en.json', 'modules\\billing\\index.ts'])('starts the server again for %s', (file) => {
    expect(belongsToServer(file)).toBe(true);
  });
  it.each(['__tests__/properties.test.ts', 'modules/invoices/__tests__/rules.ts', 'modules/a.test.ts', 'notes.md', 'models/.Property.ts.swp'])('leaves it alone for %s', (file) => {
    expect(belongsToServer(file)).toBe(false);
  });
});
