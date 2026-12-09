// RFC 5545 calendar invites for a booking. One VEVENT per file, times in
// UTC so no VTIMEZONE block is needed, and a stable UID so re-importing the
// invite updates the existing calendar entry instead of duplicating it.
import { site } from '../data/site';
import {
  addressLine,
  experienceLabel,
  fullName,
  manageUrl,
  timeRange,
  traineeLabel,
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

/** Build the .ics file for a booking. */
export function bookingInvite(b: Booking, audience: InviteAudience, now: Date = new Date()): string {
  const location = `${site.name}, ${addressLine()}`;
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
    summary = `Jiu-Jitsu at ${site.name}`;
    description = [
      `${b.className}, ${formatDateLong(b.classDate)}, ${timeRange(b)}.`,
      'Arrive 15 minutes early. Wear a T-shirt and shorts without zips or pockets, and bring water.',
      `View or change your booking: ${manageUrl(b)}`,
      `Questions: ${site.phone.display}`,
    ].join('\n');
  }

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Mark Ramos Academy//Free Week Bookings//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${b.id}@markramosacademy.com`,
    `DTSTAMP:${icsUtc(now)}`,
    `DTSTART:${icsUtc(b.startsAt)}`,
    `DTEND:${icsUtc(classEnd(b))}`,
    `SUMMARY:${escapeText(summary)}`,
    `DESCRIPTION:${escapeText(description)}`,
    `LOCATION:${escapeText(location)}`,
    `STATUS:${b.status === 'cancelled' ? 'CANCELLED' : 'CONFIRMED'}`,
    'TRANSP:OPAQUE',
  ];
  if (audience === 'visitor') {
    lines.push(
      `URL:${manageUrl(b)}`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapeText(`${b.className} at ${site.name}`)}`,
      'TRIGGER:-PT2H',
      'END:VALARM',
    );
  }
  lines.push('END:VEVENT', 'END:VCALENDAR');

  return lines.map(foldLine).join(CRLF) + CRLF;
}

export const inviteFilename = (audience: InviteAudience) =>
  audience === 'owner' ? 'trial.ics' : 'mark-ramos-academy-class.ics';
