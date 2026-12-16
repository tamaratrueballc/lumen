/**
 * Presigned URLs for S3-compatible storage (Cloudflare R2), AWS Signature Version 4,
 * query-string form. Only Web Crypto: runs in Node, Deno (Supabase Edge Functions) and
 * browsers. The secret key never leaves the server; a URL grants one method on one object
 * until it expires.
 *
 * Tested in tools/editorial/test/presign.test.ts.
 */

export interface PresignOptions {
  method: 'GET' | 'PUT';
  /** Object URL without a query string, e.g. https://<account>.r2.cloudflarestorage.com/<bucket>/<key>. */
  url: string;
  accessKeyId: string;
  secretAccessKey: string;
  /** R2 uses "auto". */
  region: string;
  /** 1 s to 7 days. */
  expiresSeconds: number;
  now?: Date;
}

const encoder = new TextEncoder();

function hex(buffer: ArrayBuffer): string {
  return [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function sha256Hex(text: string): Promise<string> {
  return hex(await crypto.subtle.digest('SHA-256', encoder.encode(text)));
}

async function hmac(
  key: ArrayBuffer | Uint8Array<ArrayBuffer>,
  text: string,
): Promise<ArrayBuffer> {
  const k = await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, [
    'sign',
  ]);
  return crypto.subtle.sign('HMAC', k, encoder.encode(text));
}

/** RFC 3986 encoding, as SigV4 requires (encodeURIComponent leaves !'()* alone). */
export function uriEncode(value: string): string {
  return encodeURIComponent(value).replace(
    /[!'()*]/g,
    (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`,
  );
}

export async function presignUrl(options: PresignOptions): Promise<string> {
  const { method, accessKeyId, secretAccessKey, region } = options;
  if (!(options.expiresSeconds >= 1 && options.expiresSeconds <= 604800))
    throw new Error('expiresSeconds must be between 1 and 604800');
  const url = new URL(options.url);
  if (url.search) throw new Error('url must not have a query string');
  const now = options.now ?? new Date();
  const amzDate = now
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '');
  const day = amzDate.slice(0, 8);
  const scope = `${day}/${region}/s3/aws4_request`;

  const path = url.pathname
    .split('/')
    .map((segment) => uriEncode(decodeURIComponent(segment)))
    .join('/');
  const params: [string, string][] = [
    ['X-Amz-Algorithm', 'AWS4-HMAC-SHA256'],
    ['X-Amz-Credential', `${accessKeyId}/${scope}`],
    ['X-Amz-Date', amzDate],
    ['X-Amz-Expires', String(Math.floor(options.expiresSeconds))],
    ['X-Amz-SignedHeaders', 'host'],
  ];
  const query = params.map(([k, v]) => `${uriEncode(k)}=${uriEncode(v)}`).join('&');
  const canonicalRequest = [
    method,
    path,
    query,
    `host:${url.host}`,
    '',
    'host',
    'UNSIGNED-PAYLOAD',
  ].join('\n');
  const stringToSign = ['AWS4-HMAC-SHA256', amzDate, scope, await sha256Hex(canonicalRequest)].join(
    '\n',
  );

  let key: ArrayBuffer = await hmac(encoder.encode(`AWS4${secretAccessKey}`), day);
  for (const part of [region, 's3', 'aws4_request']) key = await hmac(key, part);
  const signature = hex(await hmac(key, stringToSign));
  return `${url.origin}${path}?${query}&X-Amz-Signature=${signature}`;
}
