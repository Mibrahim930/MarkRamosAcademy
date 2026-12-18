// Shared server-side types. This file is the contract between the booking,
// email, scheduler and admin modules: change it only with care.
import type { ProgramSlug } from '../data/programs';
import type { Experience, Style, Who } from '../lib/contracts';

export type { Experience, Style, Who } from '../lib/contracts';
export type BookingStatus = 'booked' | 'cancelled' | 'attended' | 'no_show';
export type EmailKind = 'confirmation' | 'owner' | 'reminder' | 'followup' | 'cancellation' | 'digest' | 'alert';

/** A free-week booking, as stored in the `bookings` table. */
export interface Booking {
  id: string; // uuid
  token: string; // unguessable, used in the visitor's manage/cancel link
  createdAt: Date;
  who: Who;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  childName: string | null;
  childAge: number | null;
  experience: Experience;
  classDate: string; // 'YYYY-MM-DD', academy local date (America/New_York)
  classStart: string; // 'HH:MM' 24-hour, academy local time
  classEnd: string; // 'HH:MM'
  className: string;
  program: ProgramSlug;
  style: Style;
  startsAt: Date; // the class start as an absolute instant
  status: BookingStatus;
  notes: string | null; // staff notes
  confirmationSentAt: Date | null;
  ownerNotifiedAt: Date | null;
  reminderSentAt: Date | null;
  followupSentAt: Date | null;
  /** Set when the visitor's confirmation email failed to send (the owner was alerted); cleared if it later sends. */
  confirmationFailedAt: Date | null;
}

/** Validated input for creating a booking. */
export interface NewBookingInput {
  who: Who;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  childName: string | null;
  childAge: number | null;
  experience: Experience;
  classDate: string;
  classStart: string;
  /** The class name, which tells apart two classes that start at the same time. Missing only from old cached pages. */
  className?: string;
}

/** A bookable class occurrence on a specific date. */
export interface Slot {
  date: string; // 'YYYY-MM-DD'
  start: string; // 'HH:MM'
  end: string;
  name: string;
  program: ProgramSlug;
  style: Style;
  startsAt: Date;
}

/** Site-wide announcement bar, editable by staff. */
export interface Announcement {
  enabled: boolean;
  text: string;
  href: string | null;
}
