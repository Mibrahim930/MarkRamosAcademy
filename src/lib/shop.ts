// The academy shop in the student area: the rules both sides share. Staff put
// items up on /admin/shop-items/; a student gathers what they want into one
// order and sends it; staff get it ready and hand it over at the academy,
// where it is paid for. Nothing is paid on the site. The database side is
// src/server/shop.ts; nothing here touches it, so all of it is tested
// (test/shop.test.ts).

export const ITEM_NAME_MAX = 80;
export const ITEM_TEXT_MAX = 600;
/** How many sizes an item can come in, and how long one's name can be. */
export const SIZES_MAX = 12;
export const SIZE_LENGTH_MAX = 20;
/** The size of an item that comes in one only: staff left the sizes empty. */
export const ONE_SIZE = 'One size';
/** $1,000: more than anything the academy sells, and a typing slip caught. */
export const PRICE_MAX_CENTS = 100_000;
/** Of one item in one size, in one order. Also in the table's check (db.ts). */
export const QUANTITY_MAX = 5;
/** Different things in one order. */
export const CART_LINES_MAX = 20;
/** Orders one student can have waiting at a time: no more are taken until staff have dealt with some. */
export const OPEN_ORDERS_MAX = 5;
/**
 * Orders one student can send in a day, cancelled ones counted: cancelling
 * makes room among the waiting ones, and without this a script could send and
 * cancel for ever.
 */
export const ORDERS_A_DAY_MAX = 10;
export const ORDER_NOTE_MAX = 300;

/** Where an order stands. Also in the table's check (db.ts): a test holds the two together. */
export const ORDER_STATUSES = ['new', 'ready', 'picked_up', 'cancelled'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

/** As a student reads it. */
export const STATUS_WORDS: Record<OrderStatus, string> = {
  new: 'Order received',
  ready: 'Ready to pick up',
  picked_up: 'Picked up',
  cancelled: 'Cancelled',
};

// Forward; back once from "ready" (pressed by mistake); nowhere from the end.
const MOVES: Record<OrderStatus, readonly OrderStatus[]> = {
  new: ['ready', 'cancelled'],
  ready: ['picked_up', 'new', 'cancelled'],
  picked_up: [],
  cancelled: [],
};

/** Whether staff may move an order from one state to another. */
export const canMove = (from: OrderStatus, to: OrderStatus): boolean => MOVES[from].includes(to);
/** The states an order may be in to be moved to this one. */
export const movesTo = (to: OrderStatus): OrderStatus[] => ORDER_STATUSES.filter((from) => canMove(from, to));
export const isOrderStatus = (value: unknown): value is OrderStatus => (ORDER_STATUSES as readonly unknown[]).includes(value);
/** Still to be dealt with: not yet picked up, not cancelled. */
export const isOpenOrder = (status: OrderStatus): boolean => status === 'new' || status === 'ready';

/**
 * A price as staff type it ("25", "$25.50", "1,000"), in cents. Null when it is
 * not a price, is nothing, or is more than PRICE_MAX_CENTS. Worked out from
 * the digits, never through a fraction: 19.99 is 1999 and not 1998.
 */
export function parsePrice(typed: string): number | null {
  const text = typed.trim().replace(/^\$\s*/, '');
  const match = /^(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{1,2}))?$/.exec(text);
  if (!match) return null;
  const dollars = Number(match[1].replaceAll(',', ''));
  const cents = Number((match[2] ?? '').padEnd(2, '0'));
  if (!Number.isSafeInteger(dollars) || dollars > PRICE_MAX_CENTS / 100) return null;
  const total = dollars * 100 + cents;
  return total > 0 && total <= PRICE_MAX_CENTS ? total : null;
}

/** "$25", "$25.50", "$1,234.56". */
export function formatPrice(cents: number): string {
  const dollars = Math.floor(cents / 100).toLocaleString('en-US');
  const rest = cents % 100;
  return rest === 0 ? `$${dollars}` : `$${dollars}.${String(rest).padStart(2, '0')}`;
}

// The database takes no NUL character in text: one in a form must not fail the save.
const noNul = (text: string): string => text.replaceAll('\0', '');
const tidy = (text: string): string => noNul(text).replace(/\s+/g, ' ').trim();

/**
 * The sizes staff typed, one to a line or with commas between: tidied, each
 * once (whatever its capitals), in the order typed. None at all means the item
 * comes in one size.
 */
export function parseSizes(typed: string): { ok: true; sizes: string[] } | { ok: false; error: string } {
  const sizes: string[] = [];
  for (const part of typed.split(/[,\n]/)) {
    const size = tidy(part);
    if (!size) continue;
    if (size.length > SIZE_LENGTH_MAX) return { ok: false, error: `A size can be at most ${SIZE_LENGTH_MAX} characters: "${size.slice(0, 30)}" is longer.` };
    if (!sizes.some((known) => known.toLowerCase() === size.toLowerCase())) sizes.push(size);
  }
  if (sizes.length > SIZES_MAX) return { ok: false, error: `An item can have at most ${SIZES_MAX} sizes.` };
  return { ok: true, sizes: sizes.length > 0 ? sizes : [ONE_SIZE] };
}

/** An item as it is kept. */
export interface ItemInput {
  name: string;
  priceCents: number;
  description: string;
  sizes: string[];
  /** The sizes there are none of right now. */
  soldOut: string[];
  /** Shown to students. */
  active: boolean;
}

/** The item form, as it was sent. */
export interface ItemTyped {
  name: string;
  price: string;
  description: string;
  sizes: string;
  soldOut: string[];
  hidden: boolean;
}

/** What staff typed for an item, tidied; or everything that is wrong with it. */
export function parseItem(typed: ItemTyped): { ok: true; item: ItemInput } | { ok: false; errors: string[] } {
  const errors: string[] = [];
  const name = tidy(typed.name);
  if (!name) errors.push('Give the item a name.');
  else if (name.length > ITEM_NAME_MAX) errors.push(`The name can be at most ${ITEM_NAME_MAX} characters.`);
  const priceCents = parsePrice(typed.price);
  if (priceCents === null) errors.push(`Type the price in dollars, such as 25 or 24.50, up to ${formatPrice(PRICE_MAX_CENTS)}.`);
  const description = noNul(typed.description).replace(/\r\n?/g, '\n').trim();
  if (description.length > ITEM_TEXT_MAX) errors.push(`The description can be at most ${ITEM_TEXT_MAX} characters.`);
  const sizes = parseSizes(typed.sizes);
  if (!sizes.ok) errors.push(sizes.error);
  if (errors.length > 0 || priceCents === null || !sizes.ok) return { ok: false, errors };
  return {
    ok: true,
    item: {
      name,
      priceCents,
      description,
      sizes: sizes.sizes,
      soldOut: sizes.sizes.filter((size) => typed.soldOut.includes(size)),
      active: !typed.hidden,
    },
  };
}

/** The sizes of an item that can be ordered now. */
export const availableSizes = (item: { sizes: string[]; soldOut: string[] }): string[] =>
  item.sizes.filter((size) => !item.soldOut.includes(size));

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isItemId = (value: string): boolean => UUID.test(value);

/** What one line of an order is. */
export interface CartLineInput {
  itemId: string;
  size: string;
  quantity: number;
}

/** A student's "Add to order" or "Remove", as the form sent it. Null when it is not understood. */
export function parseCartLine(form: URLSearchParams | FormData): CartLineInput | null {
  const text = (name: string) => {
    const value = form.get(name);
    return typeof value === 'string' ? value : '';
  };
  const itemId = text('item');
  const size = text('size');
  const quantity = form.has('quantity') ? Number(text('quantity')) : 1;
  if (!isItemId(itemId) || !size || size.length > SIZE_LENGTH_MAX) return null;
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > QUANTITY_MAX) return null;
  return { itemId, size, quantity };
}

/** What a student wrote for the coach with an order: tidied, and no longer than ORDER_NOTE_MAX. */
export const cleanNote = (value: unknown): string =>
  typeof value === 'string' ? noNul(value).replace(/\r\n?/g, '\n').trim().slice(0, ORDER_NOTE_MAX).trim() : '';

/** What an order comes to, in cents. */
export const orderTotal = (lines: { priceCents: number; quantity: number }[]): number =>
  lines.reduce((sum, line) => sum + line.priceCents * line.quantity, 0);

/** "1 item", "3 items": the pieces in an order, not its lines. */
export function piecesWords(lines: { quantity: number }[]): string {
  const pieces = lines.reduce((sum, line) => sum + line.quantity, 0);
  return `${pieces} item${pieces === 1 ? '' : 's'}`;
}

/** "T-shirt, M" and "Patch" (a size that is the only one needs no word). */
export const lineName = (line: { name: string; size: string }): string =>
  line.size === ONE_SIZE ? line.name : `${line.name}, ${line.size}`;
