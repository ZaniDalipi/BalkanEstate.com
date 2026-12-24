/** The two modules may be loaded in either order: in a circle, one finds the other still empty and the server does not start. */
process.env.SKIP_TEST_DB = 'true';

describe('loading the search modules', () => {
  it.each(['../../properties', '../module', '../../seo/presentation/ogController', '../application/proBuyerEmailService'])('starts from %s', (first) => {
    jest.isolateModules(() => {
      jest.doMock('mongoose', () => jest.requireActual('mongoose'));
      expect(() => require(first)).not.toThrow();
    });
  });

  it('has no way back from the listings to the saved searches', () => {
    jest.isolateModules(() => {
      const loaded = jest.fn(() => ({}));
      jest.doMock('../module', loaded);
      require('../../properties');
      require('../../properties/module');
      expect(loaded).not.toHaveBeenCalled();
    });
  });
});
