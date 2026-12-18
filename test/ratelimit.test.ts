// The in-memory rate limiter and client address (src/server/ratelimit.ts).
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { clientIp, RateLimiter } from '../src/server/ratelimit';

describe('RateLimiter', () => {
  test('allows `limit` hits per window, then says how long to wait', () => {
    const limiter = new RateLimiter(3, 60_000);
    const t0 = 1_000_000;
    for (let i = 0; i < 3; i++) {
      assert.equal(limiter.retryAfter('a', t0 + i), 0);
      limiter.record('a', t0 + i);
    }
    assert.equal(limiter.retryAfter('a', t0 + 10), 60); // the first hit expires at t0 + 60 s
    assert.equal(limiter.retryAfter('a', t0 + 30_000), 30);
    assert.equal(limiter.retryAfter('b', t0 + 10), 0, 'keys are counted separately');
  });

  test('the window slides: old hits stop counting', () => {
    const limiter = new RateLimiter(2, 10_000);
    limiter.record('a', 0);
    limiter.record('a', 5_000);
    assert.ok(limiter.retryAfter('a', 9_999) > 0);
    assert.equal(limiter.retryAfter('a', 10_000), 0);
    limiter.record('a', 10_000);
    assert.equal(limiter.retryAfter('a', 14_999), 1);
    assert.equal(limiter.retryAfter('a', 15_000), 0);
  });
});

describe('clientIp', () => {
  const req = (headers: Record<string, string>) => new Request('http://localhost/', { headers });

  test('prefers X-Real-IP, then the last X-Forwarded-For entry, then the socket', () => {
    assert.equal(clientIp(req({ 'x-real-ip': '1.1.1.1', 'x-forwarded-for': '2.2.2.2' }), () => '3.3.3.3'), '1.1.1.1');
    assert.equal(clientIp(req({ 'x-forwarded-for': 'spoofed, 2.2.2.2' }), () => '3.3.3.3'), '2.2.2.2');
    assert.equal(clientIp(req({}), () => '3.3.3.3'), '3.3.3.3');
  });

  test('never throws when the socket address is unavailable', () => {
    assert.equal(
      clientIp(req({}), () => {
        throw new Error('no address');
      }),
      'unknown',
    );
  });
});
