// Single source of truth for the academy's public details.
// Items marked TODO are unconfirmed and must be checked with the owner.
// The tagline and description state Mark's record, so their wording lives
// with his other claims in coaches.ts (headCoachCopy).
import { headCoachCopy } from './coaches';

export const site = {
  name: 'Mark Ramos Academy',
  tagline: headCoachCopy.tagline,
  description: headCoachCopy.siteDescription,
  url: 'https://www.markramosacademy.com',
  address: {
    street: '79 S Main St',
    city: 'Lodi',
    state: 'NJ',
    zip: '07644',
  },
  // Confirmed by the owner on 2026-12-09.
  phone: { display: '(201) 450-6274', href: 'tel:+12014506274' },
  email: 'markramosacademy@gmail.com',
  social: {
    instagram: 'https://www.instagram.com/markramosacademy_legit/',
    facebook: 'https://www.facebook.com/MarkRamosJiuJitsu/',
  },
  mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Mark+Ramos+Academy+79+S+Main+St+Lodi+NJ+07644',
  mapsEmbed: 'https://www.google.com/maps?q=79+S+Main+St,+Lodi,+NJ+07644&output=embed',
  /** Owner-confirmed. Shown on /contact/ and in the visitors' section of /free-week/. */
  gettingHere: 'About 12 miles from Manhattan, close to Routes 17, 46 and 80.',
  /**
   * Drop-in policy for visitors from other academies (/free-week/#visiting).
   * Each answer filled in here shows as a row of the "Before you come" card;
   * while none is, the card stays hidden.
   */
  // Waiver: owner, 2026-12-10 ("you will sign before your first class").
  // Mat fees are not mentioned anywhere on the site (owner, 2026-12-10).
  dropIn: { waiver: 'You will sign a waiver before your first class.' } as { waiver?: string },
  /**
   * Holiday schedule updates, shown when a visitor presses "Holiday Schedule"
   * on the timetable. One short line each, e.g. 'Closed Thursday, December 24.'
   * While the list is empty the panel says "No updates currently."
   */
  // Owner, 2026-12-22. Take these out after January 1.
  holidayUpdates: [
    'Closed Thursday, December 24 and Friday, December 25.',
    'Friday, January 1: open mat. Time to be announced.',
  ] as string[],
  founded: 2012,
} as const;

/** The address on one line: "79 S Main St, Lodi, NJ 07644". */
export const fullAddress = `${site.address.street}, ${site.address.city}, ${site.address.state} ${site.address.zip}`;
/** The address as two lines, for blocks that break after the street. */
export const addressLines = [
  site.address.street,
  `${site.address.city}, ${site.address.state} ${site.address.zip}`,
] as const;

/**
 * Button and link labels that recur across the site. Use these rather than
 * typing the words, so every free-week button says the same thing.
 * freeWeekShort is only for the tight spots: the header button and the
 * phone bar. Everywhere else, buttons say freeWeek.
 */
export const cta = {
  freeWeek: 'Book my free week',
  freeWeekShort: 'Free week',
  freeWeekHref: '/free-week/',
  firstClassGuide: 'First class guide',
  classTimes: 'Class times',
} as const;

export const nav = [
  { href: '/programs/', label: 'Programs' },
  { href: '/schedule/', label: 'Schedule' },
  { href: '/coaches/', label: 'Coaches' },
  { href: '/first-class/', label: 'First Class' },
  { href: '/contact/', label: 'Contact' },
] as const;
