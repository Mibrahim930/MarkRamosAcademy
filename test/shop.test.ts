// The rules of the academy shop (src/lib/shop.ts): what staff may type for an
// item, what a student may ask for, what an order adds up to and where it may
// go next. No test here touches a database.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, test } from 'node:test';
import {
  availableSizes,
  canMove,
  CART_LINES_MAX,
  cleanNote,
  formatPrice,
  isOpenOrder,
  lineName,
  movesTo,
  piecesWords,
  ITEM_NAME_MAX,
  ONE_SIZE,
  ORDER_NOTE_MAX,
  ORDER_STATUSES,
  ORDERS_A_DAY_MAX,
  OPEN_ORDERS_MAX,
  orderTotal,
  parseCartLine,
  parseItem,
  parsePrice,
  parseSizes,
  PRICE_MAX_CENTS,
  QUANTITY_MAX,
  SIZES_MAX,
  STATUS_WORDS,
} from '../src/lib/shop';
import { orderIdFrom } from '../src/server/shop';
import { photoFromDataUrl, SHOP_PHOTO_MAX_BYTES } from '../src/server/shopPhoto';

describe('a price as staff type it', () => {
  test('dollars, with or without cents and the sign', () => {
    assert.equal(parsePrice('25'), 2500);
    assert.equal(parsePrice('$25'), 2500);
    assert.equal(parsePrice(' 25.5 '), 2550);
    assert.equal(parsePrice('25.50'), 2550);
    assert.equal(parsePrice('0.99'), 99);
    assert.equal(parsePrice('1,000'), 100000);
  });

  test('nothing, nonsense, zero, too much and a third decimal are refused', () => {
    for (const typed of ['', '  ', 'free', '-5', '0', '0.00', '25.555', '1e3', '25 30', '$', '.', '12.', String(PRICE_MAX_CENTS / 100 + 1)]) {
      assert.equal(parsePrice(typed), null, typed);
    }
    assert.equal(parsePrice(String(PRICE_MAX_CENTS / 100)), PRICE_MAX_CENTS);
  });

  test('never off by a cent', () => {
    assert.equal(parsePrice('19.99'), 1999);
    assert.equal(parsePrice('0.07'), 7);
    assert.equal(parsePrice('1.10'), 110);
  });

  test('and as it is shown', () => {
    assert.equal(formatPrice(2500), '$25');
    assert.equal(formatPrice(2550), '$25.50');
    assert.equal(formatPrice(99), '$0.99');
    assert.equal(formatPrice(100000), '$1,000');
    assert.equal(formatPrice(123456), '$1,234.56');
  });
});

describe('the sizes of an item', () => {
  test('a list with commas or lines, tidied, in the order typed', () => {
    assert.deepEqual(parseSizes('S, M,L ,  XL'), { ok: true, sizes: ['S', 'M', 'L', 'XL'] });
    assert.deepEqual(parseSizes('A1\nA2\r\nA3'), { ok: true, sizes: ['A1', 'A2', 'A3'] });
    assert.deepEqual(parseSizes('Youth   Large'), { ok: true, sizes: ['Youth Large'] });
  });

  test('none means the item comes in one size', () => {
    assert.deepEqual(parseSizes(''), { ok: true, sizes: [ONE_SIZE] });
    assert.deepEqual(parseSizes(' , ,'), { ok: true, sizes: [ONE_SIZE] });
  });

  test('the same size twice counts once, whatever the capitals', () => {
    assert.deepEqual(parseSizes('M, m, L'), { ok: true, sizes: ['M', 'L'] });
  });

  test('too many, or one too long, is refused in words', () => {
    const many = parseSizes(Array.from({ length: SIZES_MAX + 1 }, (_, i) => `S${i}`).join(','));
    assert.equal(many.ok, false);
    const long = parseSizes('x'.repeat(21));
    assert.equal(long.ok, false);
  });
});

describe('an item as staff save it', () => {
  const typed = { name: '  MRA  T-shirt ', price: '25', description: ' Black, cotton. ', sizes: 'S, M, L', soldOut: ['M', 'XXL'], hidden: false };

  test('is tidied', () => {
    const parsed = parseItem(typed);
    assert.ok(parsed.ok);
    assert.deepEqual(parsed.item, {
      name: 'MRA T-shirt',
      priceCents: 2500,
      description: 'Black, cotton.',
      sizes: ['S', 'M', 'L'],
      soldOut: ['M'], // a size the item does not have cannot be sold out
      active: true,
    });
  });

  test('says everything that is wrong at once', () => {
    const parsed = parseItem({ ...typed, name: ' ', price: 'lots' });
    assert.ok(!parsed.ok);
    assert.equal(parsed.errors.length, 2);
    const long = parseItem({ ...typed, name: 'x'.repeat(ITEM_NAME_MAX + 1) });
    assert.ok(!long.ok);
  });

  test('takes no NUL character into the database', () => {
    const parsed = parseItem({ ...typed, name: 'MRA\0 T-shirt', description: 'Black\0, cotton.', sizes: 'S\0, M' });
    assert.ok(parsed.ok);
    assert.equal(parsed.item.name, 'MRA T-shirt');
    assert.equal(parsed.item.description, 'Black, cotton.');
    assert.deepEqual(parsed.item.sizes, ['S', 'M']);
  });

  test('hidden is not active', () => {
    const parsed = parseItem({ ...typed, hidden: true });
    assert.ok(parsed.ok && parsed.item.active === false);
  });
});

describe('what a student asks for', () => {
  const id = '7c0e6f0e-5b3f-4a53-9d0a-0f6a3a0a8f11';
  const form = (fields: Record<string, string>) => new URLSearchParams(fields);

  test('an item, a size and how many', () => {
    assert.deepEqual(parseCartLine(form({ item: id, size: 'M', quantity: '2' })), { itemId: id, size: 'M', quantity: 2 });
    assert.deepEqual(parseCartLine(form({ item: id, size: 'M' })), { itemId: id, size: 'M', quantity: 1 });
  });

  test('anything else is not understood', () => {
    assert.equal(parseCartLine(form({ item: 'nope', size: 'M', quantity: '1' })), null);
    assert.equal(parseCartLine(form({ item: id, size: '', quantity: '1' })), null);
    assert.equal(parseCartLine(form({ item: id, size: 'x'.repeat(21), quantity: '1' })), null);
    for (const quantity of ['0', '-1', '1.5', 'two', String(QUANTITY_MAX + 1)]) {
      assert.equal(parseCartLine(form({ item: id, size: 'M', quantity })), null, quantity);
    }
  });

  test('which sizes can be had', () => {
    assert.deepEqual(availableSizes({ sizes: ['S', 'M', 'L'], soldOut: ['M'] }), ['S', 'L']);
    assert.deepEqual(availableSizes({ sizes: [ONE_SIZE], soldOut: [ONE_SIZE] }), []);
  });

  test('a note for the coach is cut to its length and tidied', () => {
    assert.equal(cleanNote('  for my son \r\n'), 'for my son');
    assert.equal(cleanNote('x'.repeat(ORDER_NOTE_MAX + 50)).length, ORDER_NOTE_MAX);
    assert.equal(cleanNote(null), '');
    // The database takes no NUL character: one in a note must not fail the order.
    assert.equal(cleanNote('for\0 my son'), 'for my son');
  });

  test('the limits are small whole numbers', () => {
    assert.ok(Number.isInteger(QUANTITY_MAX) && QUANTITY_MAX >= 1 && QUANTITY_MAX <= 10);
    assert.ok(Number.isInteger(CART_LINES_MAX) && CART_LINES_MAX >= 1);
    // Cancelling makes room among the waiting orders, so a day has a limit of its own, above it.
    assert.ok(Number.isInteger(ORDERS_A_DAY_MAX) && ORDERS_A_DAY_MAX > OPEN_ORDERS_MAX && ORDERS_A_DAY_MAX <= 20);
  });
});

describe('an order', () => {
  test('adds up in cents', () => {
    assert.equal(orderTotal([{ priceCents: 1999, quantity: 3 }, { priceCents: 2550, quantity: 1 }]), 8547);
    assert.equal(orderTotal([]), 0);
  });

  test('goes forward, back once from ready, and nowhere once it is done', () => {
    assert.ok(canMove('new', 'ready'));
    assert.ok(canMove('new', 'cancelled'));
    assert.ok(canMove('ready', 'picked_up'));
    assert.ok(canMove('ready', 'new'));
    assert.ok(canMove('ready', 'cancelled'));
    assert.ok(!canMove('new', 'picked_up'), 'nothing is picked up before it is ready');
    for (const done of ['picked_up', 'cancelled'] as const) {
      for (const to of ORDER_STATUSES) assert.ok(!canMove(done, to), `${done} to ${to}`);
    }
    for (const status of ORDER_STATUSES) assert.ok(!canMove(status, status));
  });

  test('is open until it is picked up or cancelled, and every state has words', () => {
    assert.deepEqual(ORDER_STATUSES.filter(isOpenOrder), ['new', 'ready']);
    for (const status of ORDER_STATUSES) assert.ok(STATUS_WORDS[status].length > 3);
  });

  test('the states in the code are the states the database allows', () => {
    const schema = readFileSync(new URL('../src/server/db.ts', import.meta.url), 'utf8');
    const list = ORDER_STATUSES.map((status) => `'${status}'`).join(',');
    assert.ok(schema.includes(`check (status in (${list}))`), 'db.ts allows other states than ORDER_STATUSES');
    assert.ok(schema.includes(`check (quantity between 1 and ${QUANTITY_MAX})`), 'db.ts allows another quantity than QUANTITY_MAX');
  });
});

describe('a photo of an item', () => {
  const jpeg = (bytes: number) => `data:image/jpeg;base64,${Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(bytes - 4)]).toString('base64')}`;

  test('is a small JPEG sent as a data URL', () => {
    assert.equal(photoFromDataUrl(jpeg(2000))?.length, 2000);
    assert.equal(photoFromDataUrl(jpeg(SHOP_PHOTO_MAX_BYTES))?.length, SHOP_PHOTO_MAX_BYTES);
  });

  test('anything else is no photo', () => {
    assert.equal(photoFromDataUrl(jpeg(SHOP_PHOTO_MAX_BYTES + 1)), null);
    assert.equal(photoFromDataUrl(`data:image/png;base64,${Buffer.from([0x89, 0x50, 0x4e, 0x47]).toString('base64')}`), null);
    assert.equal(photoFromDataUrl(`data:image/jpeg;base64,${Buffer.from('<svg onload=alert(1)>').toString('base64')}`), null);
    assert.equal(photoFromDataUrl('data:image/jpeg;base64,@@@'), null);
    assert.equal(photoFromDataUrl(''), null);
    assert.equal(photoFromDataUrl(undefined), null);
    assert.equal(photoFromDataUrl(42), null);
  });
});

describe('small things the pages say and ask', () => {
  test('the states an order may come from are the ones canMove allows', () => {
    assert.deepEqual(movesTo('ready'), ['new']);
    assert.deepEqual(movesTo('picked_up'), ['ready']);
    assert.deepEqual(movesTo('new'), ['ready']);
    assert.deepEqual(movesTo('cancelled'), ['new', 'ready']);
    for (const to of ORDER_STATUSES) for (const from of ORDER_STATUSES) assert.equal(movesTo(to).includes(from), canMove(from, to));
  });

  test('a line is named with its size, unless it has the only one', () => {
    assert.equal(lineName({ name: 'T-shirt', size: 'M' }), 'T-shirt, M');
    assert.equal(lineName({ name: 'Patch', size: ONE_SIZE }), 'Patch');
  });

  test('the pieces of an order are counted, not its lines', () => {
    assert.equal(piecesWords([{ quantity: 1 }]), '1 item');
    assert.equal(piecesWords([{ quantity: 2 }, { quantity: 3 }]), '5 items');
  });

  test('an order number from a form is a plain positive number', () => {
    assert.equal(orderIdFrom('12'), 12);
    for (const sent of ['', '0', '-1', '1.5', '012', '1e3', ' 7', '7 ', '9'.repeat(16), null, undefined, 7]) {
      assert.equal(orderIdFrom(sent), null, String(sent));
    }
  });
});

describe('the way into the shop', () => {
  const read = (file: string) => readFileSync(new URL(`../src/${file}`, import.meta.url), 'utf8');

  test('is a tab of the student area, for a student and for whoever looks around', () => {
    const nav = read('components/students/StudentNav.astro');
    const pages = [...nav.matchAll(/\{ page: '([a-z]+)', href: '([^']+)'/g)].map(([, page, href]) => [page, href]);
    assert.deepEqual(pages, [
      ['home', '/students/'],
      ['library', '/students/library/'],
      ['announcements', '/students/announcements/'],
      ['shop', '/students/shop/'],
      ['saved', '/students/saved/'],
      ['account', '/students/account/'],
    ]);
    // Saved and Account are a student's own: the shop is not among those.
    assert.ok(nav.indexOf("page: 'shop'") < nav.indexOf('if (student)'));
  });

  test('and every page of the shop marks it', () => {
    for (const page of ['index', '[id]', 'order']) {
      assert.match(read(`pages/students/shop/${page}.astro`), /<StudentBar title="[^"]+" student=\{student\} current="shop" \/>/, page);
    }
  });
});
