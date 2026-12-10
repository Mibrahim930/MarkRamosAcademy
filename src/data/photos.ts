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
import kidsClass from '../assets/photos/kids-class.jpg';
import teamNogi from '../assets/photos/team-nogi.jpg';
import mats from '../assets/photos/mats.jpg';
import teamWithKids from '../assets/photos/team-with-kids.jpg';
import nogiRolling from '../assets/photos/nogi-rolling.jpg';
import competitionPodium from '../assets/photos/competition-podium.jpg';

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
    // The event is the one on the banner in the photo. Owner to confirm it
    // against Darwin's listed result in coaches.ts (see HANDOFF section 6).
    alt: 'Darwin on the top step of the podium at the IBJJF New Jersey Fall International Open 2025, wearing a gold medal',
    position: 'center 12%',
  },
  'team-gi': {
    src: teamGi,
    alt: 'Students and coaches in their gis, gathered for a group photo after class',
  },
  'kids-class': {
    src: kidsClass,
    alt: 'A coach helping a young student during kids class',
    position: 'center 65%',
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
  'competition-podium': {
    src: competitionPodium,
    alt: 'An academy competitor on top of the podium at a Grappling Industries tournament',
    position: 'center 30%',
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

/**
 * @deprecated The labels pages used before photos were keyed by file name.
 * Kept so a page that still passes `label="Open mat with visitors"` keeps its
 * photo; switch it to `photo="nogi-rolling"` and this map can go.
 */
export const legacyPhotoLabels: Record<string, PhotoId> = {
  'Mark Ramos teaching class': 'rashguard-back',
  'Portrait of Mark Ramos': 'coach-mark-ramos',
  'Portrait of Katherina Conti': 'coach-katherina-conti',
  'Portrait of Darwin': 'coach-darwin',
  'Adult gi class drilling': 'team-gi',
  'Kids class on the mats': 'kids-class',
  'No-gi sparring round': 'team-nogi',
  'Judo throw practice': 'mats',
  'Competition team rounds': 'competition-podium',
  'New student being welcomed': 'team-with-kids',
  'Open mat with visitors': 'nogi-rolling',
};

/** Look a photo up by its id (or, for old call sites, its legacy label). */
export function getPhoto(key: string): (Photo & { id: PhotoId }) | undefined {
  const id = (key in photos ? key : legacyPhotoLabels[key]) as PhotoId | undefined;
  return id ? { id, ...photos[id] } : undefined;
}
