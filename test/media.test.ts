// The video store (src/server/media.mjs): which store the environment picks,
// the signed addresses for the folder store, byte ranges, and the bucket
// signature checked against the worked example in Amazon's S3 documentation.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, afterEach, before, beforeEach, describe, test } from 'node:test';
import {
  checkLocalUrl,
  deleteStored,
  handleLocalMedia,
  KEY_PATTERN,
  localUrl,
  corsRulesXml,
  mediaStore,
  originsInCorsXml,
  parseRange,
  presign,
  signedBucketRequest,
} from '../src/server/media.mjs';

const KEY = 'videos/3f2b8c1e-4a5d-4e6f-8a9b-0c1d2e3f4a5b.mp4';
const VARS = [
  'SESSION_SECRET',
  'VIDEO_DIR',
  'VIDEO_BUCKET',
  'VIDEO_BUCKET_ENDPOINT',
  'VIDEO_BUCKET_ACCESS_KEY_ID',
  'VIDEO_BUCKET_SECRET_ACCESS_KEY',
  'AWS_S3_BUCKET_NAME',
  'AWS_ENDPOINT_URL',
  'AWS_ACCESS_KEY_ID',
  'AWS_SECRET_ACCESS_KEY',
];
const clearEnv = () => VARS.forEach((name) => delete process.env[name]);

beforeEach(() => {
  clearEnv();
  process.env.SESSION_SECRET = 'test-secret-for-signing';
});
afterEach(clearEnv);

describe('which store is used', () => {
  test('none until one is configured', () => {
    assert.equal(mediaStore().kind, 'none');
  });

  test('a folder needs the signing secret as well', () => {
    process.env.VIDEO_DIR = '/tmp/videos';
    // The store keeps the folder as a full path, which on Windows starts with a drive letter.
    assert.deepEqual(mediaStore(), { kind: 'disk', dir: path.resolve('/tmp/videos') });
    delete process.env.SESSION_SECRET;
    assert.equal(mediaStore().kind, 'none');
  });

  test('a bucket wins over a folder, under our names or Railway\'s', () => {
    process.env.VIDEO_DIR = '/tmp/videos';
    Object.assign(process.env, {
      AWS_S3_BUCKET_NAME: 'mra-videos-abc123',
      AWS_ENDPOINT_URL: 'https://t3.storageapi.dev/',
      AWS_ACCESS_KEY_ID: 'key',
      AWS_SECRET_ACCESS_KEY: 'secret',
    });
    const store = mediaStore();
    assert.equal(store.kind, 'bucket');
    assert.equal(store.kind === 'bucket' && store.endpoint, 'https://t3.storageapi.dev');
    assert.equal(store.kind === 'bucket' && store.region, 'auto');
  });
});

describe('bucket addresses', () => {
  // https://docs.aws.amazon.com/AmazonS3/latest/API/sigv4-query-string-auth.html
  const store = {
    bucket: 'examplebucket',
    endpoint: 'https://s3.amazonaws.com',
    region: 'us-east-1',
    accessKeyId: 'AKIAIOSFODNN7EXAMPLE',
    secretAccessKey: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY',
  };

  test("matches the signature in Amazon's own example", () => {
    const url = new URL(presign(store, 'GET', 'test.txt', 86400, new Date('2013-05-24T00:00:00Z')));
    assert.equal(url.host, 'examplebucket.s3.amazonaws.com');
    assert.equal(url.pathname, '/test.txt');
    assert.equal(url.searchParams.get('X-Amz-Credential'), 'AKIAIOSFODNN7EXAMPLE/20130524/us-east-1/s3/aws4_request');
    assert.equal(url.searchParams.get('X-Amz-Date'), '20130524T000000Z');
    assert.equal(
      url.searchParams.get('X-Amz-Signature'),
      'aeeed9bbccd4d02ee5c0109b86d86835f995330da4c265957d157751f604d404',
    );
  });

  test('an upload address is signed differently from a playback one', () => {
    const now = new Date('2026-12-25T10:00:00Z');
    const get = new URL(presign(store, 'GET', KEY, 3600, now));
    const put = new URL(presign(store, 'PUT', KEY, 3600, now));
    assert.equal(get.pathname, `/${KEY}`);
    assert.notEqual(get.searchParams.get('X-Amz-Signature'), put.searchParams.get('X-Amz-Signature'));
  });

  // https://docs.aws.amazon.com/AmazonS3/latest/API/sig-v4-header-based-auth.html ("GET Bucket Lifecycle")
  test("a request to the bucket itself matches Amazon's own example", () => {
    const { url, headers } = signedBucketRequest(store, 'GET', 'lifecycle', '', {}, new Date('2013-05-24T00:00:00Z'));
    assert.equal(url, 'https://examplebucket.s3.amazonaws.com/?lifecycle');
    assert.equal(
      headers.Authorization,
      'AWS4-HMAC-SHA256 Credential=AKIAIOSFODNN7EXAMPLE/20130524/us-east-1/s3/aws4_request, ' +
        'SignedHeaders=host;x-amz-content-sha256;x-amz-date, ' +
        'Signature=fea454ca298b7da1c68078a5d1bdbfbbe0d65c699e0f91ac7a200a0136783543',
    );
  });

  test('the upload rule names each site and allows only PUT', () => {
    const xml = corsRulesXml(['https://www.markramosacademy.com', 'https://a.example/?x=<y>']);
    assert.match(xml, /<AllowedOrigin>https:\/\/www\.markramosacademy\.com<\/AllowedOrigin>/);
    assert.equal((xml.match(/<AllowedMethod>/g) ?? []).length, 1);
    assert.match(xml, /<AllowedMethod>PUT<\/AllowedMethod>/);
    assert.ok(!xml.includes('<y>'), 'markup in an address is escaped');
    assert.deepEqual(originsInCorsXml(xml), ['https://www.markramosacademy.com', 'https://a.example/?x=<y>'], 'and reads back');
    assert.deepEqual(originsInCorsXml('<Error><Code>NoSuchCORSConfiguration</Code></Error>'), []);
  });

  test('path style puts the bucket in the path', () => {
    const url = new URL(presign({ ...store, pathStyle: true }, 'GET', KEY, 60));
    assert.equal(url.host, 's3.amazonaws.com');
    assert.equal(url.pathname, `/examplebucket/${KEY}`);
  });
});

describe('folder addresses', () => {
  const now = Date.UTC(2026, 11, 25, 10);

  test('a signed address checks out until it expires', () => {
    const url = localUrl('GET', KEY, 3600, undefined, now);
    assert.deepEqual(checkLocalUrl('GET', url, now), { key: KEY, size: undefined });
    assert.deepEqual(checkLocalUrl('HEAD', url, now), { key: KEY, size: undefined }, 'HEAD shares GET\'s signature');
    assert.equal(checkLocalUrl('GET', url, now + 3600_000), null, 'expired');
  });

  test('a playback address cannot be used to upload, nor the other way round', () => {
    assert.equal(checkLocalUrl('PUT', localUrl('GET', KEY, 3600, undefined, now), now), null);
    assert.equal(checkLocalUrl('GET', localUrl('PUT', KEY, 3600, 500, now), now), null);
  });

  test('changing the file, the expiry or the size breaks the signature', () => {
    const url = localUrl('PUT', KEY, 3600, 500, now);
    assert.deepEqual(checkLocalUrl('PUT', url, now), { key: KEY, size: 500 });
    assert.equal(checkLocalUrl('PUT', url.replace('n=500', 'n=5000000'), now), null);
    assert.equal(checkLocalUrl('PUT', url.replace('3f2b8c1e', '4f2b8c1e'), now), null);
    assert.equal(checkLocalUrl('PUT', url.replace(/e=\d+/, `e=${Math.floor(now / 1000) + 999999}`), now), null);
  });

  test('only video keys are ever accepted', () => {
    assert.ok(KEY_PATTERN.test(KEY));
    for (const bad of ['videos/../../etc/passwd', 'videos/x.mp4', `../${KEY}`, KEY.replace('.mp4', '.html'), `${KEY}/..`]) {
      assert.equal(KEY_PATTERN.test(bad), false, bad);
    }
  });
});

describe('byte ranges', () => {
  test('the forms browsers send', () => {
    assert.deepEqual(parseRange('bytes=0-', 1000), { start: 0, end: 999 });
    assert.deepEqual(parseRange('bytes=100-199', 1000), { start: 100, end: 199 });
    assert.deepEqual(parseRange('bytes=900-5000', 1000), { start: 900, end: 999 });
    assert.deepEqual(parseRange('bytes=-200', 1000), { start: 800, end: 999 });
  });
  test('no header or an odd one sends the whole file; an impossible one is refused', () => {
    assert.equal(parseRange(undefined, 1000), null);
    assert.equal(parseRange('bytes=0-10,20-30', 1000), null);
    assert.equal(parseRange('bytes=1000-', 1000), 'invalid');
    assert.equal(parseRange('bytes=500-100', 1000), 'invalid');
  });
});

describe('the folder store over HTTP', () => {
  let dir: string;
  let server: http.Server;
  let origin: string;

  before(async () => {
    dir = await mkdtemp(path.join(tmpdir(), 'mra-media-'));
    server = http.createServer((req, res) => {
      handleLocalMedia(req, res).then((handled) => {
        if (!handled) res.writeHead(404).end();
      });
    });
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });
  after(async () => {
    server.close();
    await rm(dir, { recursive: true, force: true });
  });
  beforeEach(() => {
    process.env.VIDEO_DIR = dir;
  });

  test('a video goes in through its upload address and plays back in ranges', async () => {
    const body = Buffer.from('0123456789'.repeat(100));
    const put = await fetch(origin + localUrl('PUT', KEY, 60, body.length), { method: 'PUT', body });
    assert.equal(put.status, 200);
    assert.deepEqual(await readFile(path.join(dir, KEY)), body);

    const whole = await fetch(origin + localUrl('GET', KEY, 60));
    assert.equal(whole.status, 200);
    assert.equal(whole.headers.get('content-type'), 'video/mp4');
    assert.equal(whole.headers.get('accept-ranges'), 'bytes');
    assert.equal((await whole.arrayBuffer()).byteLength, 1000);

    const part = await fetch(origin + localUrl('GET', KEY, 60), { headers: { Range: 'bytes=10-19' } });
    assert.equal(part.status, 206);
    assert.equal(part.headers.get('content-range'), 'bytes 10-19/1000');
    assert.equal(await part.text(), '0123456789');
  });

  test('an upload address does not replace a video that has arrived', async () => {
    const other = KEY.replace('3f2b8c1e', '6f2b8c1e');
    const address = origin + localUrl('PUT', other, 60, 4);
    assert.equal((await fetch(address, { method: 'PUT', body: Buffer.from('good') })).status, 200);
    assert.equal((await fetch(address, { method: 'PUT', body: Buffer.from('evil') })).status, 409);
    assert.equal(await readFile(path.join(dir, other), 'utf8'), 'good');
  });

  test('two tries at once do not mix, and one wins', async () => {
    const other = KEY.replace('3f2b8c1e', '7f2b8c1e');
    const size = 2_000_000;
    const address = origin + localUrl('PUT', other, 60, size);
    const statuses = await Promise.all(
      ['a', 'b'].map((letter) => fetch(address, { method: 'PUT', body: Buffer.alloc(size, letter) }).then((res) => res.status)),
    );
    assert.ok(statuses.includes(200), String(statuses));
    const stored = await readFile(path.join(dir, other), 'latin1');
    assert.equal(stored.length, size);
    assert.equal(new Set(stored).size, 1, 'the bytes of one upload only');
    assert.deepEqual((await readdir(path.join(dir, 'videos'))).filter((name) => name.endsWith('.part')), []);
  });

  test('an upload of the wrong size, or without a signed address, is refused and leaves nothing', async () => {
    const other = KEY.replace('3f2b8c1e', '5f2b8c1e');
    const wrong = await fetch(origin + localUrl('PUT', other, 60, 999), { method: 'PUT', body: Buffer.alloc(10) });
    assert.equal(wrong.status, 400);
    const unsigned = await fetch(`${origin}/media/${other}`, { method: 'PUT', body: Buffer.alloc(10) });
    assert.equal(unsigned.status, 403);
    const missing = await fetch(origin + localUrl('GET', other, 60));
    assert.equal(missing.status, 404);
  });

  test('nothing is served without a signature, or once the store is switched off', async () => {
    assert.equal((await fetch(`${origin}/media/${KEY}`)).status, 403);
    const url = origin + localUrl('GET', KEY, 60);
    delete process.env.VIDEO_DIR;
    assert.equal((await fetch(url)).status, 404);
  });
});

describe('deleting a stored video', () => {
  let dir: string;
  before(async () => {
    dir = await mkdtemp(path.join(tmpdir(), 'mra-delete-'));
    await mkdir(path.join(dir, 'videos'));
  });
  after(() => rm(dir, { recursive: true, force: true }));

  test('takes the file and any piece of it; a file that is already gone is fine', async () => {
    process.env.VIDEO_DIR = dir;
    await writeFile(path.join(dir, KEY), 'video');
    await writeFile(path.join(dir, `${KEY}.1234.part`), 'piece');
    await deleteStored(KEY);
    assert.deepEqual(await readdir(path.join(dir, 'videos')), []);
    await deleteStored(KEY);
  });

  test('says so when the store refuses or is not set up, so the post can be kept', async () => {
    await assert.rejects(deleteStored(KEY), /not set up/);
    const bucket = http.createServer((_req, res) => res.writeHead(answer).end());
    let answer = 503;
    bucket.listen(0, '127.0.0.1');
    await once(bucket, 'listening');
    Object.assign(process.env, {
      VIDEO_BUCKET: 'videos-test',
      VIDEO_BUCKET_ENDPOINT: `http://127.0.0.1:${(bucket.address() as AddressInfo).port}`,
      VIDEO_BUCKET_ACCESS_KEY_ID: 'key',
      VIDEO_BUCKET_SECRET_ACCESS_KEY: 'secret',
      VIDEO_BUCKET_PATH_STYLE: 'true',
    });
    try {
      await assert.rejects(deleteStored(KEY), /503/);
      answer = 404;
      await deleteStored(KEY);
    } finally {
      delete process.env.VIDEO_BUCKET_PATH_STYLE;
      bucket.closeAllConnections();
      bucket.close();
    }
  });
});
