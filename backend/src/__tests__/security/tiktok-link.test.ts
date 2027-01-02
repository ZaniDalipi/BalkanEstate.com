process.env.SKIP_TEST_DB = 'true';

import { followTikTok, isTikTokShortLink, tiktokUrl } from '../../shared/utils/tiktokLink';

const redirectTo = (location?: string) => ({ status: location ? 302 : 200, headers: new Headers(location ? { location } : {}), body: null }) as unknown as Response;

describe('TikTok links the server opens', () => {
  it.each(['https://vm.tiktok.com/ZM1/', 'https://vt.tiktok.com/ZS2', 'https://www.tiktok.com/t/ZT3/'])('knows %s', (link) => {
    expect(isTikTokShortLink(tiktokUrl(link)!)).toBe(true);
  });

  it.each([
    'http://vm.tiktok.com/a', 'https://evil.example/vm.tiktok.com/a', 'https://vm.tiktok.com.evil.example/a', 'https://vm.tiktok.com@evil.example/a',
    'https://169.254.169.254/?x=vm.tiktok.com/a', 'https://vm.tiktok.com:8443/a', 'file:///etc/passwd', { url: 'x' }, undefined,
  ])('refuses %j', (link) => expect(tiktokUrl(link)).toBeNull());

  it('stops at a redirect that leaves TikTok and never opens it', async () => {
    const fetched = jest.spyOn(global, 'fetch').mockResolvedValue(redirectTo('http://169.254.169.254/latest/meta-data'));
    expect(await followTikTok(tiktokUrl('https://vm.tiktok.com/a')!, {})).toBeNull();
    expect(fetched).toHaveBeenCalledTimes(1);
    fetched.mockRestore();
  });

  it('finds the video behind a link', async () => {
    const fetched = jest.spyOn(global, 'fetch').mockResolvedValueOnce(redirectTo('https://www.tiktok.com/@home/video/123?x=1'));
    expect((await followTikTok(tiktokUrl('https://vm.tiktok.com/a')!, {}))!.url).toContain('/video/123');
    fetched.mockRestore();
  });
});
