// Real photographs, keyed by the label each <PhotoSlot> uses. A slot whose
// label is not listed here falls back to the striped placeholder.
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
  /** CSS object-position, for keeping the subject in frame when the slot crops the photo. */
  position?: string;
}

export const photos: Record<string, Photo> = {
  'Mark Ramos teaching class': {
    src: rashguardBack,
    alt: 'A coach on the mats, seen from behind, wearing a Mark Ramos Academy rash guard',
    position: 'center 20%',
  },
  'Portrait of Mark Ramos': {
    src: coachMark,
    alt: 'Mark Ramos kneeling on the mats in a black gi beneath the academy logo',
    position: 'center 35%',
  },
  'Portrait of Katherina Conti': {
    src: coachKatherina,
    alt: 'Katherina Conti kneeling on the mats in a black gi',
    position: 'center 30%',
  },
  'Portrait of Darwin': {
    src: coachDarwin,
    alt: 'Darwin on the top step of the podium at the IBJJF New Jersey Fall International Open 2025, wearing a gold medal',
    position: 'center 12%',
  },
  'Adult gi class drilling': {
    src: teamGi,
    alt: 'Students and coaches in their gis, gathered for a group photo after class',
  },
  'Kids class on the mats': {
    src: kidsClass,
    alt: 'A coach helping a young student during kids class',
    position: 'center 65%',
  },
  'No-gi sparring round': {
    src: teamNogi,
    alt: 'The no-gi class gathered beneath the academy logo after training',
    position: 'center 60%',
  },
  'Judo throw practice': {
    src: mats,
    alt: 'The academy’s training mats',
  },
  'Competition team rounds': {
    src: competitionPodium,
    alt: 'An academy competitor on top of the podium at a Grappling Industries tournament',
    position: 'center 30%',
  },
  'New student being welcomed': {
    src: teamWithKids,
    alt: 'Adults and children of the academy together on the mats',
  },
  'Open mat with visitors': {
    src: nogiRolling,
    alt: 'Two training partners grappling in academy rash guards',
  },
};
