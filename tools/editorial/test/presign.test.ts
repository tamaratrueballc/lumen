import { describe, expect, it } from 'vitest';
import { presignUrl, uriEncode } from '../../../supabase/functions/_shared/presign';

describe('presigned storage URLs (SigV4)', () => {
  it('matches the example in the AWS Signature Version 4 documentation', async () => {
    const url = await presignUrl({
      method: 'GET',
      url: 'https://examplebucket.s3.amazonaws.com/test.txt',
      accessKeyId: 'AKIAIOSFODNN7EXAMPLE',
      secretAccessKey: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY',
      region: 'us-east-1',
      expiresSeconds: 86400,
      now: new Date('2013-05-24T00:00:00Z'),
    });
    expect(url).toBe(
      'https://examplebucket.s3.amazonaws.com/test.txt?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=AKIAIOSFODNN7EXAMPLE%2F20130524%2Fus-east-1%2Fs3%2Faws4_request&X-Amz-Date=20130524T000000Z&X-Amz-Expires=86400&X-Amz-SignedHeaders=host&X-Amz-Signature=aeeed9bbccd4d02ee5c0109b86d86835f995330da4c265957d157751f604d404',
    );
  });

  it('signs an R2 upload and refuses bad input', async () => {
    const url = await presignUrl({
      method: 'PUT',
      url: 'https://acc.r2.cloudflarestorage.com/lumen-music/songs/x/the-lord.mp3',
      accessKeyId: 'k',
      secretAccessKey: 's',
      region: 'auto',
      expiresSeconds: 900,
      now: new Date('2026-12-16T10:00:00Z'),
    });
    expect(url).toMatch(
      /%2Fauto%2Fs3%2Faws4_request&X-Amz-Date=20261216T100000Z&X-Amz-Expires=900&/,
    );
    await expect(
      presignUrl({
        method: 'GET',
        url: 'https://a/b?x=1',
        accessKeyId: 'k',
        secretAccessKey: 's',
        region: 'auto',
        expiresSeconds: 60,
      }),
    ).rejects.toThrow(/query/);
    await expect(
      presignUrl({
        method: 'GET',
        url: 'https://a/b',
        accessKeyId: 'k',
        secretAccessKey: 's',
        region: 'auto',
        expiresSeconds: 0,
      }),
    ).rejects.toThrow(/expires/);
    expect(uriEncode("a b/(c)'*!")).toBe('a%20b%2F%28c%29%27%2A%21');
  });
});
