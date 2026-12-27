import { beforeEach, describe, expect, it } from 'vitest';
import { forgetIntent, rememberIntent, takeIntent } from '@/src/shared/auth/authReturn';
import { backStorage } from '@/src/tests/backStorage';
import { claimPhotoIntent } from './photoIntent';

beforeEach(() => {
  backStorage('sessionStorage');
  forgetIntent();
  claimPhotoIntent([]);
});

describe('claimPhotoIntent', () => {
  it('finds the photo the user signed in for, and leaves the request for the viewer', () => {
    rememberIntent({ kind: 'reimagine-photo', key: 'b.jpg' });
    expect(claimPhotoIntent(['a.jpg', 'b.jpg'])).toBe(1);
    expect(takeIntent('reimagine-photo', 'b.jpg')).not.toBeNull();
  });

  it('is given out once, so two lists with the same photo open one viewer', () => {
    rememberIntent({ kind: 'reimagine-photo', key: 'a.jpg' });
    expect(claimPhotoIntent(['a.jpg'])).toBe(0);
    expect(claimPhotoIntent(['a.jpg'])).toBeNull();
  });

  it('ignores another photo, another request, and nothing pending', () => {
    expect(claimPhotoIntent(['a.jpg'])).toBeNull();
    rememberIntent({ kind: 'reimagine-photo', key: 'z.jpg' });
    expect(claimPhotoIntent(['a.jpg'])).toBeNull();
    rememberIntent({ kind: 'follow-residence', key: 'a.jpg' });
    expect(claimPhotoIntent(['a.jpg'])).toBeNull();
  });
});
