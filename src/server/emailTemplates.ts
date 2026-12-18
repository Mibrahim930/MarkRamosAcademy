// Email content: one function per message, each returning subject, HTML and
// plain text. Layout is table-based with inline styles so it renders the
// same in Gmail, Outlook and Apple Mail. Every value that came from a visitor
// goes through esc() before it touches HTML.
import { beforeYouCome, oneLine } from '../data/firstVisit';
import { formatTime, formatTimeRange } from '../data/schedule';
import { fullAddress, site } from '../data/site';
import { classLabel } from '../lib/booking-rules';
import { config } from './config';
import { ACADEMY_TZ, academyParts, academyToUtc, addDays, formatDateLong } from './time';
import type { Booking, Experience } from './types';

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

// ---------------------------------------------------------------------------
// Shared wording helpers (also used by the calendar invites)

export function esc(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export const fullName = (b: Booking) => `${b.firstName} ${b.lastName}`.trim();

const childLabel = (b: Booking) => {
  const name = b.childName?.trim() || 'Child';
  return b.childAge != null ? `${name}, ${b.childAge}` : name;
};

/** Who is training, for staff: "Adult", "Child: Sam, 8", "Adult and child: Sam, 8". */
export function traineeLabel(b: Booking): string {
  if (b.who === 'child') return `Child: ${childLabel(b)}`;
  if (b.who === 'both') return `Adult and child: ${childLabel(b)}`;
  return 'Adult';
}

/** The name staff should look out for on the mat. */
export function traineeName(b: Booking): string {
  if (b.who === 'child') return b.childName?.trim() || `${fullName(b)}'s child`;
  if (b.who === 'both') return `${fullName(b)} and ${b.childName?.trim() || 'child'}`;
  return fullName(b);
}

const experienceLabels: Record<Experience, string> = {
  none: 'None, first time',
  some: 'Some experience',
  belt: 'Has a belt',
};
export const experienceLabel = (e: Experience) => experienceLabels[e] ?? e;

/** 'Wed Dec 9' for a 'YYYY-MM-DD' date. */
export function shortDate(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  return new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric' })
    .format(new Date(Date.UTC(y, m - 1, d)))
    .replace(',', '');
}

export const timeRange = (b: Booking) => formatTimeRange(b.classStart, b.classEnd, 'words');

/** The class as the booking forms label it: "Kids Class · Gi", "No-Gi (All Levels)". */
export const classOf = (b: Booking) => classLabel({ name: b.className, style: b.style });

export const manageUrl = (b: Booking) => `${config.siteUrl}/booking/${encodeURIComponent(b.token)}/`;

/**
 * The visitor's calendar event title, the same in the email's Google
 * Calendar link, the booking page's and the .ics invite.
 */
export const visitorEventTitle = (b: Booking) => `Free class: ${classOf(b)} at ${site.name}`;

/** Where the class is, for calendar events: the academy's name, then its address. */
export const eventLocation = `${site.name}, ${fullAddress}`;

/** The last day of the free week, which runs seven days from the first class: 'Monday, December 28'. */
export const freeWeekEnds = (b: Booking) => formatDateLong(addDays(b.classDate, 6));

/** The free-week sentence on the booking page and in the confirmation. */
export const freeWeekLine = (b: Booking) => `Your free week runs for seven days from this class, until ${freeWeekEnds(b)}.`;

/** 'YYYYMMDDTHHMMSSZ' for a Google Calendar link. */
const gcalUtc = (instant: Date) => instant.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

/**
 * A Google Calendar "add event" link for the class, so one tap puts the
 * visit on a calendar (the .ics attachment covers other calendar apps). The
 * email and the booking page both use it. The visitor's version leaves out
 * the manage link: it would pass the private booking token to Google.
 */
export function googleCalendarUrl(b: Booking, audience: 'visitor' | 'owner'): string {
  const start = b.startsAt;
  const endGuess = academyToUtc(b.classDate, b.classEnd);
  const end = endGuess.getTime() > start.getTime() ? endGuess : new Date(start.getTime() + 60 * 60 * 1000);
  const text = audience === 'owner' ? `Trial: ${fullName(b)} (${b.className})` : visitorEventTitle(b);
  const detailsText =
    audience === 'owner'
      ? [
          `Free week trial visitor: ${traineeLabel(b)}`,
          `Phone: ${b.phone}`,
          `Email: ${b.email}`,
          `Experience: ${experienceLabel(b.experience)}`,
        ].join('\n')
      : `${oneLine} To see or cancel your booking, use the link in your confirmation email.`;
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text,
    details: detailsText,
    location: eventLocation,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}&dates=${gcalUtc(start)}/${gcalUtc(end)}`;
}

/** A tel: href for a visitor-typed US phone number. */
export function telHref(phone: string): string {
  const digits = phone.replace(/[^\d+]/g, '');
  if (/^\d{10}$/.test(digits)) return `tel:+1${digits}`;
  if (/^1\d{10}$/.test(digits)) return `tel:+${digits}`;
  return `tel:${digits}`;
}

function bookedAt(instant: Date): string {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: ACADEMY_TZ,
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
    .format(instant)
    .replace(' AM', 'am')
    .replace(' PM', 'pm');
}

const possessive = (name: string) => `${name}'s`;

// ---------------------------------------------------------------------------
// HTML building blocks

const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const C = {
  page: '#f4f4f5',
  card: '#ffffff',
  ink: '#18181b',
  muted: '#52525b',
  faint: '#71717a',
  line: '#e4e4e7',
  band: '#111111',
  accent: '#c40500',
};

function layout(o: { title: string; preheader: string; body: string; footer: string }): string {
  return `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="x-apple-disable-message-reformatting">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${esc(o.title)}</title>
<style>
  @media (max-width: 620px) {
    .px { padding-left: 20px !important; padding-right: 20px !important; }
    .lbl { width: 38% !important; }
  }
  a { color: ${C.accent}; }
</style>
</head>
<body style="margin:0;padding:0;background-color:${C.page};">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:${C.page};">${esc(o.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.page}" style="background-color:${C.page};">
<tr><td align="center" style="padding:24px 12px;">
<!--[if mso]><table role="presentation" width="600" align="center" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;width:100%;">
<tr><td class="px" bgcolor="${C.band}" style="background-color:${C.band};padding:20px 32px;font-family:${FONT};font-size:18px;line-height:24px;font-weight:700;color:#ffffff;letter-spacing:0.02em;">${esc(site.name)}</td></tr>
<tr><td class="px" bgcolor="${C.card}" style="background-color:${C.card};padding:32px;font-family:${FONT};font-size:16px;line-height:24px;color:${C.ink};">
${o.body}
</td></tr>
<tr><td class="px" style="padding:20px 32px;font-family:${FONT};font-size:12px;line-height:18px;color:${C.faint};">${o.footer}</td></tr>
</table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr>
</table>
</body>
</html>`;
}

// A visitor-typed name or email address can be one very long word. Without
// these a phone's mail app widens the whole message to fit it (a 60-character
// address made the page about 716px wide). They only break a word that would
// not fit on a line of its own.
const WRAP = 'overflow-wrap:anywhere;word-break:break-word;';

const h1 = (text: string) =>
  `<h1 style="margin:0 0 16px;font-family:${FONT};font-size:22px;line-height:30px;font-weight:700;color:${C.ink};${WRAP}">${esc(text)}</h1>`;

/** A paragraph. `html` must already be escaped. */
const p = (html: string, muted = false) =>
  `<p style="margin:0 0 16px;font-family:${FONT};font-size:16px;line-height:24px;color:${muted ? C.muted : C.ink};${WRAP}">${html}</p>`;

const link = (href: string, label: string, style = '') =>
  `<a href="${esc(href)}" style="color:${C.accent};text-decoration:underline;${style}">${esc(label)}</a>`;

/** A phone number link that never wraps mid-number: "(201) 450-6274". */
const phoneLink = (href: string, label: string) => link(href, label, 'white-space:nowrap;');

/** An email address link that may break anywhere, as an address has no good break points. */
const emailLink = (address: string) => link(`mailto:${address}`, address, 'word-break:break-all;overflow-wrap:anywhere;');

function button(href: string, label: string): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 24px;">
<tr><td bgcolor="${C.accent}" style="background-color:${C.accent};border-radius:6px;padding:14px 24px;">
<a href="${esc(href)}" style="font-family:${FONT};font-size:16px;line-height:20px;font-weight:600;color:#ffffff;text-decoration:none;display:inline-block;">${esc(label)}</a>
</td></tr></table>`;
}

/** Label/value rows. Values must already be escaped HTML. */
function details(rows: Array<[string, string]>): string {
  const body = rows
    .map(
      ([label, value]) => `<tr>
<td class="lbl" valign="top" width="30%" style="width:30%;padding:10px 12px 10px 0;border-bottom:1px solid ${C.line};font-family:${FONT};font-size:14px;line-height:20px;color:${C.muted};">${esc(label)}</td>
<td valign="top" style="padding:10px 0;border-bottom:1px solid ${C.line};font-family:${FONT};font-size:15px;line-height:22px;color:${C.ink};${WRAP}">${value}</td>
</tr>`,
    )
    .join('\n');
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 24px;border-top:1px solid ${C.line};">
${body}
</table>`;
}

function bullets(items: string[]): string {
  const rows = items
    .map(
      (html) => `<tr>
<td valign="top" width="18" style="width:18px;padding:0 0 8px;font-family:${FONT};font-size:16px;line-height:24px;color:${C.accent};">&#8226;</td>
<td valign="top" style="padding:0 0 8px;font-family:${FONT};font-size:16px;line-height:24px;color:${C.ink};">${html}</td>
</tr>`,
    )
    .join('\n');
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 16px;">
${rows}
</table>`;
}

function visitorFooter(): string {
  return [
    esc(site.name),
    esc(fullAddress),
    `${phoneLink(site.phone.href, site.phone.display)} &middot; ${link(site.url, site.url.replace(/^https?:\/\//, ''))}`,
    'You are receiving this because you booked a free class with us.',
  ].join('<br>');
}

const ownerFooter = () => `Sent by the ${esc(site.name)} website.`;

// Plain-text helpers
const textFooter = () =>
  ['--', site.name, fullAddress, site.phone.display, site.url].join('\n');

const textRows = (rows: Array<[string, string]>) => rows.map(([l, v]) => `${l}: ${v}`).join('\n');

// ---------------------------------------------------------------------------
// Visitor emails

/** How the visitor email refers to this class: "your", "Sam's", "your ... with Sam". */
function classOwner(b: Booking): { heading: string; whose: string; subjectLead: string } {
  const child = b.childName?.trim();
  if (b.who === 'child' && child) {
    return {
      heading: `${possessive(child)} first class is booked`,
      whose: `${possessive(child)} first class`,
      subjectLead: `${possessive(child)} first class`,
    };
  }
  if (b.who === 'both' && child) {
    return {
      heading: `You and ${child} are booked in`,
      whose: `your first class with ${child}`,
      subjectLead: `Your first class with ${child}`,
    };
  }
  return { heading: 'Your free class is booked', whose: 'your first class', subjectLead: 'Your free class' };
}

function classRows(b: Booking): Array<[string, string]> {
  return [
    ['Class', esc(classOf(b))],
    ['Date', esc(formatDateLong(b.classDate))],
    ['Time', `${esc(timeRange(b))} (Eastern time)`],
    ['Where', `${esc(fullAddress)}<br>${link(site.mapsUrl, 'Open in Google Maps')}`],
  ];
}

function classTextRows(b: Booking): Array<[string, string]> {
  return [
    ['Class', classOf(b)],
    ['Date', formatDateLong(b.classDate)],
    ['Time', `${timeRange(b)} (Eastern time)`],
    ['Where', `${fullAddress} (map: ${site.mapsUrl})`],
  ];
}

// The booking page only cancels (there is no "change"): to move a class,
// the visitor cancels and books again. Every email says exactly that.
const cantMakeIt = "Can't make it? Cancel here, then book another day.";
const manageLabel = 'View or cancel my booking';

export function bookingConfirmation(b: Booking, now: Date = new Date()): RenderedEmail {
  const o = classOwner(b);
  // Booked for a class later the same day: say "today", not the date.
  const today = academyParts(now).date === b.classDate;
  const when = `${today ? 'today' : shortDate(b.classDate)} at ${formatTime(b.classStart)}`;
  const subject = `${o.subjectLead}: ${b.className}, ${when}`;
  const intro = today
    ? `Thanks for booking. Here are the details for ${o.whose}, today at ${formatTime(b.classStart)}.`
    : `Thanks for booking. Here are the details for ${o.whose}.`;
  // Arrive, what to bring, nails: the same list as the booking page.
  const before = beforeYouCome(b.program);
  const freeWeek = freeWeekLine(b);

  const body = [
    h1(o.heading),
    p(`Hi ${esc(b.firstName)},`),
    p(esc(intro)),
    details(classRows(b)),
    p(link(googleCalendarUrl(b, 'visitor'), 'Add this class to Google Calendar')),
    p('<strong>Before you come</strong>'),
    bullets(before.map(esc)),
    p(esc(freeWeek)),
    p(esc(cantMakeIt)),
    button(manageUrl(b), manageLabel),
    p(`Any questions, call us on ${phoneLink(site.phone.href, site.phone.display)} or reply to this email.`, true),
    p('See you on the mat,<br>Mark Ramos Academy', true),
  ].join('\n');

  const text = [
    o.heading,
    '',
    `Hi ${b.firstName},`,
    '',
    intro,
    '',
    textRows(classTextRows(b)),
    '',
    `Add this class to Google Calendar: ${googleCalendarUrl(b, 'visitor')}`,
    '',
    'Before you come',
    ...before.map((t) => `- ${t}`),
    '',
    freeWeek,
    '',
    `${cantMakeIt} ${manageUrl(b)}`,
    '',
    `Any questions, call us on ${site.phone.display} or reply to this email.`,
    '',
    'See you on the mat,',
    'Mark Ramos Academy',
    '',
    textFooter(),
  ].join('\n');

  return {
    subject,
    html: layout({
      title: subject,
      preheader: `${b.className}, ${today ? 'today' : formatDateLong(b.classDate)} at ${formatTime(b.classStart)}.`,
      body,
      footer: visitorFooter(),
    }),
    text,
  };
}

export function reminder(b: Booking, now: Date = new Date()): RenderedEmail {
  const day = academyParts(now).date === b.classDate ? 'today' : 'tomorrow';
  const subject = `See you ${day}: ${b.className} at ${formatTime(b.classStart)}`;
  const o = classOwner(b);
  const before = beforeYouCome(b.program);

  const body = [
    h1(`See you ${day}`),
    p(`Hi ${esc(b.firstName)},`),
    p(`A quick reminder about ${esc(o.whose)} ${day}.`),
    details(classRows(b)),
    bullets(before.map(esc)),
    p(esc(cantMakeIt)),
    button(manageUrl(b), manageLabel),
    p(`Running late or lost? Call us on ${phoneLink(site.phone.href, site.phone.display)}.`, true),
  ].join('\n');

  const text = [
    `See you ${day}`,
    '',
    `Hi ${b.firstName},`,
    '',
    `A quick reminder about ${o.whose} ${day}.`,
    '',
    textRows(classTextRows(b)),
    '',
    ...before.map((t) => `- ${t}`),
    '',
    `${cantMakeIt} ${manageUrl(b)}`,
    '',
    `Running late or lost? Call us on ${site.phone.display}.`,
    '',
    textFooter(),
  ].join('\n');

  return {
    subject,
    html: layout({ title: subject, preheader: `${b.className}, ${timeRange(b)} at ${site.address.street}.`, body, footer: visitorFooter() }),
    text,
  };
}

/**
 * The day after the first class. Staff often do not mark attendance, so a
 * booking still 'booked' may be someone who came or someone who did not:
 * that version asks how it went and offers another class, and only a
 * booking marked 'attended' is thanked for coming. No prices: membership is
 * talked about in person with a coach.
 */
export function followup(b: Booking): RenderedEmail {
  const until = freeWeekEnds(b);
  const scheduleUrl = `${config.siteUrl}/schedule/`;
  const bookUrl = `${config.siteUrl}/free-week/`;
  const attended = b.status === 'attended';
  const o = classOwner(b);
  const child = b.childName?.trim();
  const guest = child && b.who === 'child' ? child : child && b.who === 'both' ? `you and ${child}` : 'you';

  const subject = attended ? 'Thanks for training with us' : `How was ${o.whose}?`;
  const heading = attended ? 'Thanks for coming in' : `How was ${o.whose}?`;
  const opening = attended
    ? `It was good to have ${guest} on the mat. We hope the first class felt like a good start.`
    : `How did ${o.whose} on ${formatDateLong(b.classDate)} go? We hope it felt like a good start.`;
  const missed = 'If you could not make it, your free week is still open:';
  const continues = `Your free week continues until ${until}, so come back for as many classes as you like before then.`;
  const membership =
    'When you are ready to talk about membership, have a word with any of our coaches at the academy. They will help you find the right fit.';

  const body = [
    h1(heading),
    p(`Hi ${esc(b.firstName)},`),
    p(esc(opening)),
    ...(attended ? [] : [p(`${esc(missed)} ${link(bookUrl, 'pick another class here')}.`)]),
    p(`Your free week continues until <strong>${esc(until)}</strong>, so come back for as many classes as you like before then.`),
    button(scheduleUrl, 'See the class schedule'),
    p(esc(membership)),
    p(`You can also call us on ${phoneLink(site.phone.href, site.phone.display)} or reply to this email.`, true),
    p('See you soon,<br>Mark Ramos Academy', true),
  ].join('\n');

  const text = [
    heading,
    '',
    `Hi ${b.firstName},`,
    '',
    opening,
    '',
    ...(attended ? [] : [`${missed} pick another class here: ${bookUrl}`, '']),
    continues,
    '',
    `Class schedule: ${scheduleUrl}`,
    '',
    membership,
    '',
    `You can also call us on ${site.phone.display} or reply to this email.`,
    '',
    'See you soon,',
    'Mark Ramos Academy',
    '',
    textFooter(),
  ].join('\n');

  return {
    subject,
    html: layout({ title: subject, preheader: `Your free week continues until ${until}.`, body, footer: visitorFooter() }),
    text,
  };
}

/** The visitor's cancellation. A cancelling calendar file goes with it (email.ts). */
export function cancellation(b: Booking): RenderedEmail {
  const subject = `Your class on ${shortDate(b.classDate)} is canceled`;
  const bookUrl = `${config.siteUrl}/free-week/`;
  const o = classOwner(b);
  const what = `We have canceled ${o.whose}: ${b.className} on ${formatDateLong(b.classDate)} at ${formatTime(b.classStart)}.`;
  const calendar = 'Remove it from your calendar if you added it.';

  const body = [
    h1('Your booking is canceled'),
    p(`Hi ${esc(b.firstName)},`),
    p(`${esc(what)} ${esc(calendar)}`),
    p('If you would like to come another day, you can book a new class whenever suits you.'),
    button(bookUrl, 'Book another class'),
    p(`If this was a mistake, call us on ${phoneLink(site.phone.href, site.phone.display)} and we will sort it out.`, true),
  ].join('\n');

  const text = [
    'Your booking is canceled',
    '',
    `Hi ${b.firstName},`,
    '',
    `${what} ${calendar}`,
    '',
    `If you would like to come another day, you can book a new class here: ${bookUrl}`,
    '',
    `If this was a mistake, call us on ${site.phone.display} and we will sort it out.`,
    '',
    textFooter(),
  ].join('\n');

  return {
    subject,
    html: layout({ title: subject, preheader: `${b.className}, ${formatDateLong(b.classDate)}.`, body, footer: visitorFooter() }),
    text,
  };
}

// ---------------------------------------------------------------------------
// Owner emails

function ownerRows(b: Booking, includeBooked: boolean): Array<[string, string]> {
  const rows: Array<[string, string]> = [
    ['Training', esc(traineeLabel(b))],
    ['Name', esc(fullName(b))],
    ['Phone', phoneLink(telHref(b.phone), b.phone)],
    ['Email', emailLink(b.email)],
    ['Experience', esc(experienceLabel(b.experience))],
    ['Class', esc(classOf(b))],
    ['Date', esc(formatDateLong(b.classDate))],
    ['Time', esc(timeRange(b))],
  ];
  if (includeBooked) rows.push(['Booked', esc(bookedAt(b.createdAt))]);
  return rows;
}

function ownerTextRows(b: Booking, includeBooked: boolean): Array<[string, string]> {
  const rows: Array<[string, string]> = [
    ['Training', traineeLabel(b)],
    ['Name', fullName(b)],
    ['Phone', b.phone],
    ['Email', b.email],
    ['Experience', experienceLabel(b.experience)],
    ['Class', classOf(b)],
    ['Date', formatDateLong(b.classDate)],
    ['Time', timeRange(b)],
  ];
  if (includeBooked) rows.push(['Booked', bookedAt(b.createdAt)]);
  return rows;
}

/** Who is coming, for a subject line: "Ana Silva", "Sam (8)", "Ana Silva and Sam (8)". */
function traineeShort(b: Booking): string {
  const child = b.childName?.trim();
  const kid = child ? (b.childAge != null ? `${child} (${b.childAge})` : child) : null;
  if (b.who === 'child') return kid ?? `${fullName(b)}'s child`;
  if (b.who === 'both') return `${fullName(b)} and ${kid ?? 'child'}`;
  return fullName(b);
}

/** When first, so the owner's inbox reads as a list: "Wed Dec 23, 4:30pm: Sam (8), Kids Class". */
const ownerSummary = (b: Booking) =>
  `${shortDate(b.classDate)}, ${formatTime(b.classStart)}: ${traineeShort(b)}, ${b.className}`;

export function ownerNotification(b: Booking): RenderedEmail {
  const subject = `New trial ${ownerSummary(b)}`;
  const body = [
    h1('New free week booking'),
    p(`${esc(traineeName(b))} is coming to ${esc(b.className)} on ${esc(formatDateLong(b.classDate))} at ${esc(formatTime(b.classStart))}.`),
    details(ownerRows(b, true)),
    button(googleCalendarUrl(b, 'owner'), 'Add to Google Calendar'),
    p(`${link(telHref(b.phone), `Call ${b.firstName}`)} or reply to this email to write to them directly. A calendar invite (.ics) is also attached.`, true),
  ].join('\n');

  const text = [
    'New free week booking',
    '',
    `${traineeName(b)} is coming to ${b.className} on ${formatDateLong(b.classDate)} at ${formatTime(b.classStart)}.`,
    '',
    textRows(ownerTextRows(b, true)),
    '',
    `Add to Google Calendar: ${googleCalendarUrl(b, 'owner')}`,
    '',
    'Reply to this email to write to them directly. A calendar invite (.ics) is also attached.',
  ].join('\n');

  return {
    subject,
    html: layout({ title: subject, preheader: `${traineeLabel(b)}. ${experienceLabel(b.experience)}.`, body, footer: ownerFooter() }),
    text,
  };
}

export function ownerCancellation(b: Booking): RenderedEmail {
  const subject = `Canceled trial ${ownerSummary(b)}`;
  const body = [
    h1('Trial canceled'),
    p(`${esc(fullName(b))} canceled their free class. The spot is open again.`),
    details(ownerRows(b, true)),
    p('Reply to this email to write to them directly.', true),
  ].join('\n');

  const text = [
    'Trial canceled',
    '',
    `${fullName(b)} canceled their free class. The spot is open again.`,
    '',
    textRows(ownerTextRows(b, true)),
    '',
    'Reply to this email to write to them directly.',
  ].join('\n');

  return {
    subject,
    html: layout({ title: subject, preheader: `${b.className}, ${formatDateLong(b.classDate)}.`, body, footer: ownerFooter() }),
    text,
  };
}

/** A short operational alert for the owner. Paragraphs in `text` are separated by blank lines. */
export function ownerAlert(subject: string, text: string): RenderedEmail {
  const paragraphs = text
    .split(/\n\s*\n/)
    .map((para) => para.trim())
    .filter(Boolean);
  const adminUrl = `${config.siteUrl}/admin/`;
  const body = [
    h1(subject),
    ...paragraphs.map((para) => p(esc(para).replace(/\n/g, '<br>'))),
    button(adminUrl, 'Open bookings'),
  ].join('\n');

  return {
    subject,
    html: layout({ title: subject, preheader: paragraphs[0] ?? subject, body, footer: ownerFooter() }),
    text: [subject, '', ...paragraphs.flatMap((para) => [para, '']), `Bookings: ${adminUrl}`].join('\n'),
  };
}

/**
 * The owner's morning list. `closed` is set when staff marked the day closed
 * after these people booked: the email then says so, so they get a call
 * rather than a locked door.
 */
export function digest(date: string, bookings: Booking[], closed?: { reason: string | null }): RenderedEmail {
  const sorted = [...bookings].sort((a, b) => a.classStart.localeCompare(b.classStart));
  // People, not bookings: a parent training with their child is two on the mat.
  const n = sorted.reduce((sum, b) => sum + (b.who === 'both' ? 2 : 1), 0);
  const people = `${n} ${n === 1 ? 'person' : 'people'}`;
  const subject = closed
    ? `Closed today, but ${people} still booked (${shortDate(date)})`
    : `Today's trials: ${people} booked (${shortDate(date)})`;
  const cell = `font-family:${FONT};font-size:14px;line-height:20px;color:${C.ink};border-bottom:1px solid ${C.line};padding:10px 8px 10px 0;`;
  const head = `font-family:${FONT};font-size:12px;line-height:16px;color:${C.muted};text-transform:uppercase;letter-spacing:0.04em;border-bottom:2px solid ${C.ink};padding:0 8px 8px 0;text-align:left;`;

  const rows = sorted
    .map(
      (b) => `<tr>
<td valign="top" style="${cell}white-space:nowrap;"><strong>${esc(formatTime(b.classStart))}</strong></td>
<td valign="top" style="${cell}${WRAP}"><strong>${esc(fullName(b))}</strong><br>${esc(traineeLabel(b))}<br>${phoneLink(telHref(b.phone), b.phone)}<br><span style="color:${C.muted};">${esc(experienceLabel(b.experience))}</span></td>
<td valign="top" style="${cell}">${esc(b.className)}</td>
</tr>`,
    )
    .join('\n');

  const table = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 24px;">
<tr><th align="left" style="${head}">Time</th><th align="left" style="${head}">Who</th><th align="left" style="${head}">Class</th></tr>
${rows}
</table>`;

  const lead = closed
    ? `The academy is marked closed on ${formatDateLong(date)}${closed.reason ? ` (${closed.reason})` : ''}, but ${people} ${n === 1 ? 'is' : 'are'} still booked for a free class. Please call them to move their first class.`
    : `${people} ${n === 1 ? 'is' : 'are'} booked for a free class on ${formatDateLong(date)}.`;
  const body = [h1("Today's trials"), p(esc(lead)), table, button(`${config.siteUrl}/admin/`, 'Open bookings')].join('\n');

  const text = [
    "Today's trials",
    '',
    lead,
    '',
    ...sorted.map((b) =>
      [
        `${formatTime(b.classStart)}  ${b.className}`,
        `  ${fullName(b)} (${traineeLabel(b)})`,
        `  ${b.phone}`,
        `  Experience: ${experienceLabel(b.experience)}`,
      ].join('\n'),
    ),
    '',
    `Bookings: ${config.siteUrl}/admin/`,
  ].join('\n');

  return {
    subject,
    html: layout({ title: subject, preheader: lead, body, footer: ownerFooter() }),
    text,
  };
}
