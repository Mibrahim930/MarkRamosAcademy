// Every photograph on the site, keyed by its file name (without .jpg), so a
// key says which picture it is. Pages and data refer to photos by this key
// (PhotoId), never by a description: a typo then fails type checking instead
// of showing an empty box.
// Sources: the academy's previous website and its Instagram account.
import type { ImageMetadata } from 'astro';
import rashguardBack from '../assets/photos/rashguard-back.jpg';
import coachMark from '../assets/photos/coach-mark-ramos.jpg';
import coachKatherina from '../assets/photos/coach-katherina-conti.jpg';
import coachDarwin from '../assets/photos/coach-darwin.jpg';
import teamGi from '../assets/photos/team-gi.jpg';
import kidsMedals from '../assets/photos/kids-medals.jpg';
import teamNogi from '../assets/photos/team-nogi.jpg';
import mats from '../assets/photos/mats.jpg';
import teamWithKids from '../assets/photos/team-with-kids.jpg';
import nogiRolling from '../assets/photos/nogi-rolling.jpg';
import competitionGold from '../assets/photos/competition-gold.jpg';

export interface Photo {
  src: ImageMetadata;
  alt: string;
  /**
   * CSS object-position, for keeping the subject in frame when a box crops the
   * photo. One value has to suit every box the photo appears in, so check the
   * phone (4:3) and desktop (4:5 or 16:10) crops after changing it.
   */
  position?: string;
}

export const photos = {
  'rashguard-back': {
    src: rashguardBack,
    alt: 'A coach on the mats, seen from behind, wearing a Mark Ramos Academy rash guard',
    position: 'center 20%',
  },
  // Cropped from the 1200 x 1600 original (Mark kneeling under the wall logo)
  // to a 4:5 frame from the foot of the logo to his knees, so he fills the
  // coach boxes. The full frame is in git history.
  'coach-mark-ramos': {
    src: coachMark,
    alt: 'Mark Ramos kneeling on the mats in a black gi',
    // 45% keeps his face and belt in a 4:3 box (phones, tablets).
    position: 'center 45%',
  },
  'coach-katherina-conti': {
    src: coachKatherina,
    alt: 'Katherina Conti kneeling on the mats in a black gi',
    position: 'center 30%',
  },
  'coach-darwin': {
    src: coachDarwin,
    // The owner does not want Darwin's results listed, so the alt names no
    // event, year or medal.
    alt: 'Darwin on the top step of a competition podium',
    position: 'center 12%',
  },
  'team-gi': {
    src: teamGi,
    alt: 'Students and coaches in their gis, gathered for a group photo after class',
  },
  // The owner's pick (comment of 2026-12-11): the first picture of the
  // academy's Instagram post of 2025-11-28.
  'kids-medals': {
    src: kidsMedals,
    alt: 'Kids from the academy in their gis, showing their medals under the academy logo',
    position: 'center 60%',
  },
  'team-nogi': {
    src: teamNogi,
    alt: 'The no-gi class gathered beneath the academy logo after training',
    position: 'center 60%',
  },
  mats: {
    src: mats,
    alt: 'The academy’s training mats',
  },
  // The owner's pick (comment of 2026-12-11): the first picture of the
  // academy's Instagram post of 2026-06-21. The alt names no event or year,
  // as with Darwin's coach photo.
  'competition-gold': {
    src: competitionGold,
    alt: 'Darwin holding a gold medal up to the camera at a tournament',
    position: 'center 60%',
  },
  'team-with-kids': {
    src: teamWithKids,
    alt: 'Adults and children of the academy together on the mats',
  },
  'nogi-rolling': {
    src: nogiRolling,
    alt: 'Two training partners grappling in academy rash guards',
  },
} satisfies Record<string, Photo>;

export type PhotoId = keyof typeof photos;

/** Look a photo up by its id. */
export function getPhoto(key: string): (Photo & { id: PhotoId }) | undefined {
  return key in photos ? { id: key as PhotoId, ...photos[key as PhotoId] } : undefined;
}
