// RFC 5545 calendar invites for a booking. One VEVENT per file, times in
// UTC so no VTIMEZONE block is needed, and a stable UID so re-importing the
// invite updates the existing calendar entry instead of duplicating it.
//
// A cancelled booking gets a cancelling file instead (RFC 5546): METHOD:CANCEL,
// STATUS:CANCELLED, the same UID and a higher SEQUENCE, so a calendar app that
// has the event removes it (or marks it cancelled) rather than adding it.
import { oneLine } from '../data/firstVisit';
import { site } from '../data/site';
import {
  eventLocation,
  experienceLabel,
  fullName,
  manageUrl,
  timeRange,
  traineeLabel,
  visitorEventTitle,
} from './emailTemplates';
import { formatDateLong, academyToUtc } from './time';
import type { Booking } from './types';

export type InviteAudience = 'visitor' | 'owner';

const CRLF = '\r\n';
const encoder = new TextEncoder();

/** Escape a TEXT value (RFC 5545 3.3.11). */
export function escapeText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r\n|\r|\n/g, '\\n');
}

/** A parameter value (such as CN=), quoted when it holds a character that would end it. */
const escapeParam = (value: string) => (/[;:,]/.test(value) ? `"${value.replace(/"/g, '')}"` : value);

/** Fold a content line to at most 75 octets per physical line, never splitting a UTF-8 character. */
export function foldLine(line: string): string {
  if (encoder.encode(line).length <= 75) return line;
  const out: string[] = [];
  let current = '';
  let size = 0;
  let limit = 75;
  for (const ch of line) {
    const bytes = encoder.encode(ch).length;
    if (size + bytes > limit) {
      out.push(current);
      current = '';
      size = 0;
      limit = 74; // continuation lines start with a space, which counts toward the 75
    }
    current += ch;
    size += bytes;
  }
  out.push(current);
  return out.join(`${CRLF} `);
}

/** 'YYYYMMDDTHHMMSSZ' */
export function icsUtc(instant: Date): string {
  return instant.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

function classEnd(b: Booking): Date {
  const end = academyToUtc(b.classDate, b.classEnd);
  return end.getTime() > b.startsAt.getTime() ? end : new Date(b.startsAt.getTime() + 60 * 60 * 1000);
}

/** The iTIP method of a booking's file: CANCEL once it is cancelled, PUBLISH before. */
export const inviteMethod = (b: Booking) => (b.status === 'cancelled' ? 'CANCEL' : 'PUBLISH');

/** Build the .ics file for a booking (a cancelling one once the booking is cancelled). */
export function bookingInvite(b: Booking, audience: InviteAudience, now: Date = new Date()): string {
  const cancelled = b.status === 'cancelled';
  let summary: string;
  let description: string;

  if (audience === 'owner') {
    summary = `Trial: ${fullName(b)} — ${b.className}`;
    description = [
      `Training: ${traineeLabel(b)}`,
      `Phone: ${b.phone}`,
      `Email: ${b.email}`,
      `Experience: ${experienceLabel(b.experience)}`,
    ].join('\n');
  } else {
    summary = visitorEventTitle(b);
    description = [
      `${b.className}, ${formatDateLong(b.classDate)}, ${timeRange(b)}.`,
      oneLine,
      `View or cancel your booking: ${manageUrl(b)}`,
      `Questions: ${site.phone.display}`,
    ].join('\n');
  }

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Mark Ramos Academy//Free Week Bookings//EN',
    'CALSCALE:GREGORIAN',
    `METHOD:${inviteMethod(b)}`,
    'BEGIN:VEVENT',
    `UID:${b.id}@markramosacademy.com`,
    // The booking changes once at most (to cancelled), so 0 and 1 are enough.
    `SEQUENCE:${cancelled ? 1 : 0}`,
    `DTSTAMP:${icsUtc(now)}`,
    `DTSTART:${icsUtc(b.startsAt)}`,
    `DTEND:${icsUtc(classEnd(b))}`,
    `SUMMARY:${escapeText(summary)}`,
    `DESCRIPTION:${escapeText(description)}`,
    `LOCATION:${escapeText(eventLocation)}`,
    `STATUS:${cancelled ? 'CANCELLED' : 'CONFIRMED'}`,
    'TRANSP:OPAQUE',
  ];
  // RFC 5546 requires an organizer on a CANCEL; the academy is the organizer.
  if (cancelled) lines.push(`ORGANIZER;CN=${escapeParam(site.name)}:mailto:${site.email}`);
  if (audience === 'visitor' && !cancelled) {
    lines.push(
      `URL:${manageUrl(b)}`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapeText(summary)}`,
      'TRIGGER:-PT2H',
      'END:VALARM',
    );
  }
  lines.push('END:VEVENT', 'END:VCALENDAR');

  return lines.map(foldLine).join(CRLF) + CRLF;
}

export const inviteFilename = (audience: InviteAudience) =>
  audience === 'owner' ? 'trial.ics' : 'mark-ramos-academy-class.ics';
