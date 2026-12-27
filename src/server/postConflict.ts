// What a coach is told when somebody else has changed a post while they had it
// open (/admin/student-posts/): what the post says now wherever their form says
// something else. Their own text stays in the form. No database.
import { positionLabel, programLabel } from '../lib/library';
import { formatPostDate, KIND_LABELS, labelsFor, pinFor, type PostFields, type StudentPost } from './studentPosts';

/** One thing the post says now. */
export interface Difference {
  label: string;
  now: string;
}

/** The video of the form: the one the post had when the form was opened, and what the form would do about it. */
export interface FormVideo {
  /** '' when the post had none. */
  seen: string;
  /** The upload the form has for the post, '' for none. In another tab it may be on the post by now. */
  mine: string;
  /** True when saving the form puts another video in its place, or takes it off. */
  goes: boolean;
}

/** What is said of a video that is neither the one the coach saw nor their own; null when it is. */
function videoNow(video: StudentPost['video'], { seen, mine, goes }: FormVideo): string | null {
  if ((video?.id ?? '') === seen || (video && video.id === mine)) return null;
  if (!video) return 'The video was taken off. Saving yours does not bring it back.';
  return `${seen ? 'Another video' : 'A video'} was put on it. ${goes ? 'Saving yours deletes that one.' : 'It stays if you save yours.'}`;
}

/** Where the post and the form differ, in the order of the form. */
export function differences(post: StudentPost, typed: PostFields, video: FormVideo, today: string): Difference[] {
  const { position, program } = labelsFor(typed);
  const pin = pinFor(typed);
  // A day at the top that has passed is over, and the form does not show it either.
  const pinned = post.pinUntil && post.pinUntil >= today ? post.pinUntil : null;
  const list: [string, boolean, string][] = [
    ['What it is', post.kind !== typed.kind, KIND_LABELS[post.kind]],
    ['Date', post.date !== typed.date, formatPostDate(post.date, today)],
    ['Title', post.title !== typed.title, post.title],
    ['Position', post.position !== position, positionLabel(post.position) ?? 'Not chosen'],
    ['Program', post.program !== program, programLabel(post.program) ?? 'Not chosen'],
    ['At the top until', pinned !== pin, pinned ? formatPostDate(pinned, today) : 'Not kept at the top'],
    ['Notes', post.body !== typed.body, post.body || 'No notes'],
  ];
  const about = videoNow(post.video, video);
  return [...list.filter(([, differs]) => differs).map(([label, , now]) => ({ label, now })), ...(about ? [{ label: 'Video', now: about }] : [])];
}
