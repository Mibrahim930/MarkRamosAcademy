// The academy shop, in the database (the tables are under "[shop]" in db.ts;
// the rules are in src/lib/shop.ts). Three things live here: the items staff
// put up, what a student has gathered and not sent yet, and the orders that
// were sent. Nothing is paid on the site.
//
// Who may see what: a student sees items that are shown (active), their own
// gathered lines and their own orders. Staff see every item and every order.
// Every function that reads for a student takes that student's id, or the
// viewer, and says so in its query: no page filters afterwards.
import { ensureSchema, sql } from './db';
import {
  availableSizes,
  CART_LINES_MAX,
  isItemId,
  movesTo,
  OPEN_ORDERS_MAX,
  ORDERS_A_DAY_MAX,
  QUANTITY_MAX,
  type CartLineInput,
  type ItemInput,
  type OrderStatus,
} from '../lib/shop';

export type ShopViewer = 'staff' | 'student';

export interface ShopItem extends ItemInput {
  id: string;
  hasPhoto: boolean;
  /** Goes up with every new photo: part of the photo's address, so a browser asks again. */
  photoVersion: number;
  createdAt: Date;
}

interface ItemRow {
  id: string;
  name: string;
  description: string;
  price_cents: number;
  sizes: unknown;
  sold_out: unknown;
  active: boolean;
  has_photo: boolean;
  photo_version: number;
  created_at: Date;
}

const names = (value: unknown): string[] => (Array.isArray(value) ? value.filter((one): one is string => typeof one === 'string') : []);

const toItem = (row: ItemRow): ShopItem => ({
  id: row.id,
  name: row.name,
  description: row.description,
  priceCents: row.price_cents,
  sizes: names(row.sizes),
  soldOut: names(row.sold_out),
  active: row.active,
  hasPhoto: row.has_photo,
  photoVersion: row.photo_version,
  createdAt: row.created_at,
});

// Never the photo itself: that is asked for by its own address.
const itemColumns = () =>
  sql()`i.id, i.name, i.description, i.price_cents, i.sizes, i.sold_out, i.active, (i.photo is not null) as has_photo, i.photo_version, i.created_at`;
/** What this viewer may see of the items, as a condition on `i`. */
const shown = (viewer: ShopViewer) => (viewer === 'staff' ? sql()`true` : sql()`i.active`);

/** The items: for a student the ones that are shown, the newest first; for staff all of them, the shown ones first. */
export async function listItems(viewer: ShopViewer): Promise<ShopItem[]> {
  await ensureSchema();
  const rows = await sql()<ItemRow[]>`
    select ${itemColumns()} from shop_items i where ${shown(viewer)}
    order by i.active desc, i.created_at desc, i.id`;
  return rows.map(toItem);
}

/** One item, or null when there is none or this viewer may not see it. */
export async function getItem(id: string, viewer: ShopViewer): Promise<ShopItem | null> {
  if (!isItemId(id)) return null;
  await ensureSchema();
  const [row] = await sql()<ItemRow[]>`select ${itemColumns()} from shop_items i where i.id = ${id} and ${shown(viewer)}`;
  return row ? toItem(row) : null;
}

/**
 * Whether Home shows the way into the shop: when there is something to buy,
 * and for a student who has gathered something or has an order waiting (the
 * way to it must not go when staff hide the last item).
 */
export async function shopIsOpen(studentId?: string): Promise<boolean> {
  await ensureSchema();
  const [row] = await sql()<{ open: boolean }[]>`
    select exists (select 1 from shop_items i where i.active)
      or exists (select 1 from shop_orders where student_id = ${studentId ?? null}::uuid and status in ('new', 'ready'))
      or exists (select 1 from shop_cart_lines where student_id = ${studentId ?? null}::uuid) as open`;
  return Boolean(row?.open);
}

/** An item's photo, or null when it has none or this viewer may not see the item. */
export async function photoOf(id: string, viewer: ShopViewer): Promise<Buffer | null> {
  if (!isItemId(id)) return null;
  await ensureSchema();
  const [row] = await sql()<{ photo: Buffer | null }[]>`select i.photo from shop_items i where i.id = ${id} and ${shown(viewer)}`;
  return row?.photo ?? null;
}

/** Puts a new item up. */
export async function createItem(item: ItemInput, photo: Buffer | null): Promise<string> {
  await ensureSchema();
  const [row] = await sql()<{ id: string }[]>`
    insert into shop_items (name, description, price_cents, sizes, sold_out, active, photo, photo_version)
    values (${item.name}, ${item.description}, ${item.priceCents}, ${sql().json(item.sizes)}, ${sql().json(item.soldOut)},
      ${item.active}, ${photo}, ${photo ? 1 : 0})
    returning id`;
  return row.id;
}

/** What becomes of an item's photo when the item is saved. */
export type PhotoChange = { keep: true } | { remove: true } | { replace: Buffer };

/** Saves an item that is there. False when it is not. */
export async function updateItem(id: string, item: ItemInput, photo: PhotoChange): Promise<boolean> {
  if (!isItemId(id)) return false;
  await ensureSchema();
  return sql().begin(async (tx) => {
    const [row] = await tx<{ id: string }[]>`
      update shop_items set name = ${item.name}, description = ${item.description}, price_cents = ${item.priceCents},
        sizes = ${tx.json(item.sizes)}, sold_out = ${tx.json(item.soldOut)}, active = ${item.active}, updated_at = now()
      where id = ${id} returning id`;
    if (!row) return false;
    if ('replace' in photo) await tx`update shop_items set photo = ${photo.replace}, photo_version = photo_version + 1 where id = ${id}`;
    else if ('remove' in photo) await tx`update shop_items set photo = null, photo_version = photo_version + 1 where id = ${id}`;
    return true;
  });
}

/** Shows an item to students, or hides it from them. False when it is not there. */
export async function setItemActive(id: string, active: boolean): Promise<boolean> {
  if (!isItemId(id)) return false;
  await ensureSchema();
  const rows = await sql()`update shop_items set active = ${active}, updated_at = now() where id = ${id} returning id`;
  return rows.length > 0;
}

/**
 * Deletes an item for good. Only one that is hidden already, so that it takes
 * two steps. Orders that hold it keep its name and price; what students had
 * gathered of it goes with it. False when it is not there, or still shown.
 */
export async function deleteItem(id: string): Promise<boolean> {
  if (!isItemId(id)) return false;
  await ensureSchema();
  const rows = await sql()`delete from shop_items where id = ${id} and not active returning id`;
  return rows.length > 0;
}

/** One thing a student has gathered. */
export interface CartLine extends CartLineInput {
  name: string;
  priceCents: number;
  /** Whether it can be ordered now: the item is shown, has this size, and it is not sold out. */
  available: boolean;
  hasPhoto: boolean;
  photoVersion: number;
}

interface CartRow extends ItemRow {
  size: string;
  quantity: number;
}

const canBeHad = (item: ShopItem, size: string): boolean => item.active && availableSizes(item).includes(size);

/** What this student has gathered, in the order they added it. */
export async function cartOf(studentId: string): Promise<CartLine[]> {
  await ensureSchema();
  const rows = await sql()<CartRow[]>`
    select ${itemColumns()}, c.size, c.quantity
    from shop_cart_lines c join shop_items i on i.id = c.item_id
    where c.student_id = ${studentId}
    order by c.added_at, c.item_id, c.size`;
  return rows.map((row) => {
    const item = toItem(row);
    return {
      itemId: item.id,
      name: item.name,
      size: row.size,
      quantity: row.quantity,
      priceCents: item.priceCents,
      available: canBeHad(item, row.size),
      hasPhoto: item.hasPhoto,
      photoVersion: item.photoVersion,
    };
  });
}

/**
 * Adds to what a student has gathered. The same item in the same size again
 * makes it more of it, up to QUANTITY_MAX. 'gone': the item is not there (any
 * more). 'sold-out': not in that size right now. 'full': the order already has
 * CART_LINES_MAX different things in it.
 */
export async function addToCart(studentId: string, line: CartLineInput): Promise<'added' | 'gone' | 'sold-out' | 'full'> {
  const item = await getItem(line.itemId, 'student');
  if (!item) return 'gone';
  if (!canBeHad(item, line.size)) return 'sold-out';
  return sql().begin(async (tx) => {
    // One student's changes one after another: two taps at once cannot both pass the count.
    await tx`select 1 from students where id = ${studentId} for update`;
    const [{ lines, has }] = await tx<{ lines: number; has: boolean }[]>`
      select count(*)::int as lines,
        coalesce(bool_or(item_id = ${line.itemId} and size = ${line.size}), false) as has
      from shop_cart_lines where student_id = ${studentId}`;
    if (!has && lines >= CART_LINES_MAX) return 'full';
    await tx`
      insert into shop_cart_lines (student_id, item_id, size, quantity)
      values (${studentId}, ${line.itemId}, ${line.size}, ${line.quantity})
      on conflict (student_id, item_id, size)
      do update set quantity = least(shop_cart_lines.quantity + excluded.quantity, ${QUANTITY_MAX})`;
    return 'added';
  });
}

/** Takes one thing out of what a student has gathered. */
export async function removeFromCart(studentId: string, itemId: string, size: string): Promise<void> {
  if (!isItemId(itemId)) return;
  await ensureSchema();
  await sql()`delete from shop_cart_lines where student_id = ${studentId} and item_id = ${itemId} and size = ${size}`;
}

export type Placed =
  | { ok: true; id: number }
  /**
   * 'empty': nothing gathered (or the form was sent twice). 'unavailable': something in it cannot be had any more.
   * 'too-many': OPEN_ORDERS_MAX orders are waiting already. 'too-many-today': ORDERS_A_DAY_MAX were sent in the last day.
   */
  | { ok: false; reason: 'empty' | 'unavailable' | 'too-many' | 'too-many-today' };

/**
 * Sends what a student has gathered as one order, with each thing as it is
 * called and priced now, and empties what was gathered. All or nothing: when
 * one thing cannot be had any more, nothing is sent and nothing is removed, so
 * that the student sees which.
 */
export async function placeOrder(studentId: string, note: string): Promise<Placed> {
  await ensureSchema();
  return sql().begin(async (tx): Promise<Placed> => {
    // A form sent twice makes one order: the second finds nothing gathered.
    await tx`select 1 from students where id = ${studentId} for update`;
    const rows = await tx<CartRow[]>`
      select ${itemColumns()}, c.size, c.quantity
      from shop_cart_lines c join shop_items i on i.id = c.item_id
      where c.student_id = ${studentId}
      order by c.added_at, c.item_id, c.size
      for update of c`;
    if (rows.length === 0) return { ok: false, reason: 'empty' };
    if (rows.some((row) => !canBeHad(toItem(row), row.size))) return { ok: false, reason: 'unavailable' };
    const [{ open, today }] = await tx<{ open: number; today: number }[]>`
      select count(*) filter (where status in ('new', 'ready'))::int as open,
        count(*) filter (where created_at > now() - interval '1 day')::int as today
      from shop_orders where student_id = ${studentId}`;
    if (open >= OPEN_ORDERS_MAX) return { ok: false, reason: 'too-many' };
    // Cancelled ones too: sending and cancelling over and over is stopped here.
    if (today >= ORDERS_A_DAY_MAX) return { ok: false, reason: 'too-many-today' };

    const [order] = await tx<{ id: string }[]>`
      insert into shop_orders (student_id, note) values (${studentId}, ${note}) returning id`;
    const lines = rows.map((row) => ({
      order_id: order.id,
      item_id: row.id,
      name: row.name,
      size: row.size,
      quantity: row.quantity,
      price_cents: row.price_cents,
    }));
    await tx`insert into shop_order_lines ${tx(lines, 'order_id', 'item_id', 'name', 'size', 'quantity', 'price_cents')}`;
    await tx`delete from shop_cart_lines where student_id = ${studentId}`;
    return { ok: true, id: Number(order.id) };
  });
}

export interface OrderLine {
  name: string;
  size: string;
  quantity: number;
  priceCents: number;
}

export interface Order {
  /** The number the student says at the desk. */
  id: number;
  status: OrderStatus;
  note: string;
  createdAt: Date;
  updatedAt: Date;
  lines: OrderLine[];
}

/** An order as staff see it: with whose it is. */
export interface StaffOrder extends Order {
  studentName: string;
  studentEmail: string;
}

interface OrderRow {
  id: string;
  status: OrderStatus;
  note: string;
  created_at: Date;
  updated_at: Date;
  student_name?: string;
  student_email?: string;
}

// The lines of these orders, each under its order, in the order they were gathered.
async function withLines<T extends OrderRow>(rows: T[]): Promise<(T & { lines: OrderLine[] })[]> {
  if (rows.length === 0) return [];
  const lines = await sql()<{ order_id: string; name: string; size: string; quantity: number; price_cents: number }[]>`
    select order_id, name, size, quantity, price_cents from shop_order_lines
    where order_id in ${sql()(rows.map((row) => row.id))} order by id`;
  return rows.map((row) => ({
    ...row,
    lines: lines
      .filter((line) => line.order_id === row.id)
      .map((line) => ({ name: line.name, size: line.size, quantity: line.quantity, priceCents: line.price_cents })),
  }));
}

const toOrder = (row: OrderRow & { lines: OrderLine[] }): Order => ({
  id: Number(row.id),
  status: row.status,
  note: row.note,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
  lines: row.lines,
});

/** A student's own orders, the newest first. */
export async function ordersOf(studentId: string, limit = 20): Promise<Order[]> {
  await ensureSchema();
  const rows = await sql()<OrderRow[]>`
    select id, status, note, created_at, updated_at from shop_orders
    where student_id = ${studentId} order by id desc limit ${limit}`;
  return (await withLines(rows)).map(toOrder);
}

/**
 * The number of the order this student sent in the last two minutes, if any:
 * for a form that was sent twice, whose second answer is the one the browser
 * shows and finds nothing gathered any more.
 */
export async function justSent(studentId: string): Promise<number | null> {
  await ensureSchema();
  const [row] = await sql()<{ id: string }[]>`
    select id from shop_orders
    where student_id = ${studentId} and status = 'new' and created_at > now() - interval '2 minutes'
    order by id desc limit 1`;
  return row ? Number(row.id) : null;
}

/** An order number as a form sent it, or null. */
export function orderIdFrom(value: unknown): number | null {
  if (typeof value !== 'string' || !/^[1-9]\d{0,14}$/.test(value)) return null;
  return Number(value);
}

/** A student cancels their own order. Only one that staff have not got ready yet. False when it is not theirs, or too late. */
export async function cancelOwnOrder(studentId: string, orderId: number): Promise<boolean> {
  await ensureSchema();
  const rows = await sql()`
    update shop_orders set status = 'cancelled', updated_at = now()
    where id = ${orderId} and student_id = ${studentId} and status = 'new' returning id`;
  return rows.length > 0;
}

/** How long an order that is picked up or cancelled stays on the staff page. */
export const DONE_ORDER_DAYS = 30;

/** Every order staff still have to deal with, the oldest first, and the ones done in the last DONE_ORDER_DAYS days, the newest first. */
export async function ordersForStaff(): Promise<{ open: StaffOrder[]; done: StaffOrder[] }> {
  await ensureSchema();
  const select = sql()`
    select o.id, o.status, o.note, o.created_at, o.updated_at, s.name as student_name, s.email as student_email
    from shop_orders o join students s on s.id = o.student_id`;
  const open = await sql()<OrderRow[]>`${select} where o.status in ('new', 'ready') order by o.id limit 500`;
  const done = await sql()<OrderRow[]>`
    ${select} where o.status in ('picked_up', 'cancelled') and o.updated_at > now() - make_interval(days => ${DONE_ORDER_DAYS})
    order by o.updated_at desc, o.id desc limit 200`;
  const staff = (row: OrderRow & { lines: OrderLine[] }): StaffOrder => ({
    ...toOrder(row),
    studentName: row.student_name ?? '',
    studentEmail: row.student_email ?? '',
  });
  return { open: (await withLines(open)).map(staff), done: (await withLines(done)).map(staff) };
}

/**
 * Staff move an order on (or back from "ready"). Only from a state it may come
 * from (canMove): two coaches pressing at once cannot undo one another. False
 * when the order is not there or is not in such a state any more.
 */
export async function moveOrder(orderId: number, to: OrderStatus): Promise<boolean> {
  const from = movesTo(to);
  if (from.length === 0) return false;
  await ensureSchema();
  const rows = await sql()`
    update shop_orders set status = ${to}, updated_at = now()
    where id = ${orderId} and status in ${sql()(from)} returning id`;
  return rows.length > 0;
}
