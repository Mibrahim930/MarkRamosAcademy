// Rules shared by the student pages (src/lib/studentText.ts).
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { linkParts, visibleToStudents } from '../src/lib/studentText';

describe('web addresses in notes', () => {
  test('text without an address is one part', () => {
    assert.deepEqual(linkParts('Bring a clean gi.'), [{ text: 'Bring a clean gi.' }]);
    assert.deepEqual(linkParts(''), []);
  });

  test('an address becomes a link and the words around it stay', () => {
    assert.deepEqual(linkParts('Sign up: https://example.com/form?id=1 before Friday'), [
      { text: 'Sign up: ' },
      { text: 'https://example.com/form?id=1', href: 'https://example.com/form?id=1' },
      { text: ' before Friday' },
    ]);
  });

  test('the full stop or bracket after an address is not part of it', () => {
    assert.deepEqual(linkParts('See https://example.com/a.'), [
      { text: 'See ' },
      { text: 'https://example.com/a', href: 'https://example.com/a' },
      { text: '.' },
    ]);
    assert.equal(linkParts('(https://example.com/a)')[1].href, 'https://example.com/a');
    assert.equal(linkParts('https://en.wikipedia.org/wiki/Guard_(grappling)')[0].href, 'https://en.wikipedia.org/wiki/Guard_(grappling)');
  });

  test('only http and https are linked, and nothing is lost', () => {
    for (const text of ['javascript:alert(1)', 'mailto:a@b.co', 'www.example.com', 'http://', 'https://nodot']) {
      const parts = linkParts(text);
      assert.ok(parts.every((p) => !p.href), text);
      assert.equal(parts.map((p) => p.text).join(''), text);
    }
    const mixed = 'a https://x.co b http://y.co/c?d=<e> f';
    assert.equal(linkParts(mixed).map((p) => p.text).join(''), mixed);
  });
});

describe('when students can see a post', () => {
  test('a move, class video or competition video dated ahead waits for its day', () => {
    assert.equal(visibleToStudents('move', '2026-12-26', '2026-12-25'), false);
    assert.equal(visibleToStudents('class', '2026-12-25', '2026-12-25'), true);
    assert.equal(visibleToStudents('move', '2026-12-24', '2026-12-25'), true);
    assert.equal(visibleToStudents('competition', '2026-12-26', '2026-12-25'), false);
    assert.equal(visibleToStudents('competition', '2026-12-25', '2026-12-25'), true);
  });
  test('an announcement shows at once, whatever its date', () => {
    assert.equal(visibleToStudents('announcement', '2027-01-09', '2026-12-25'), true);
  });
});
