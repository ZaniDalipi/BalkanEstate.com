import { sniffVideo } from '../modules/media/domain/sniffVideo';

const ftyp = (brand: string) => Buffer.concat([Buffer.from([0, 0, 0, 0x18]), Buffer.from('ftyp' + brand, 'latin1')]);

describe('sniffVideo', () => {
  it('reads MP4 and MOV from the ftyp box', () => {
    expect(sniffVideo(ftyp('isom'))).toEqual({ ext: 'mp4', contentType: 'video/mp4' });
    expect(sniffVideo(ftyp('qt  '))).toEqual({ ext: 'mov', contentType: 'video/quicktime' });
  });
  it('reads WebM from its EBML header', () => {
    expect(sniffVideo(Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 0, 0]))).toEqual({ ext: 'webm', contentType: 'video/webm' });
  });
  it('rejects anything else, photos included', () => {
    expect(sniffVideo(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]))).toBeNull();
    expect(sniffVideo(Buffer.alloc(3))).toBeNull();
  });
});
