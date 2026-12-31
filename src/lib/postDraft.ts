// What a coach typed on /admin/student-posts/ and has not posted, kept in the
// browser they typed it in: a tab that is closed, or a phone that throws the
// page away in the middle of an upload, costs nothing. The page's script keeps
// it with every change, takes it away once the post is made, and offers it the
// next time the form is opened. It is for whoever is signed in: signing out of
// the staff pages, or in, takes it away. Pure rules here: no document.

/** The fields of the form that are kept, by their names. */
export const DRAFT_FIELDS = ['kind', 'date', 'title', 'body', 'pin_until', 'position', 'program', 'video_change'] as const;
export type DraftFields = Record<(typeof DRAFT_FIELDS)[number], string>;

export interface Draft {
  /** The page it was typed in: two tabs each keep their own. */
  tab: string;
  /** The id a new post gets: it comes back with the text, so a post whose answer got lost is not made twice. */
  form: string;
  /** The tries to save it that never had an answer (mayOverwrite in src/server/studentPosts.ts). */
  tried: string[];
  /** When it was last typed in. */
  at: number;
  fields: DraftFields;
  /** The version of the post that the text was written over, and the video it had: so that somebody else's change since is not saved over. */
  version: string;
  videoSeen: string;
  /** The upload that was chosen for it, '' for none. */
  video: string;
  /**
   * Of several videos: those after the first, in order, and how they were to go
   * up (src/lib/postClips.ts). '' for one that had no id yet, here and in
   * `video`: it had not begun to send, and its place says that it is missing.
   */
  clips?: string[];
  clipsAs?: string;
  /** On a post with several clips: those after the first that the form showed, and those ticked to go. */
  clipsSeen?: string;
  dropped?: string[];
}

/** Older than this it is not offered any more. */
export const DRAFT_DAYS = 7;
/** More than a coach has open at once. */
const DRAFTS_MAX = 5;

const PREFIX = 'mra-draft:';
/** Where a form's drafts are kept: the new post's in one place, those of each edited post in another. */
export const draftKey = (postId: string): string => PREFIX + (postId || 'new');
export const isDraftKey = (key: string): boolean => key.startsWith(PREFIX);
/** Takes all of them out of a browser, and nothing else: when staff sign out, and before anybody signs in. */
export function forgetDrafts(storage: Pick<Storage, 'length' | 'key' | 'removeItem'>): void {
  const keys = Array.from({ length: storage.length }, (_, i) => storage.key(i) ?? '');
  for (const key of keys.filter(isDraftKey)) storage.removeItem(key);
}

export const sameFields = (a: DraftFields, b: DraftFields): boolean => DRAFT_FIELDS.every((name) => a[name] === b[name]);

/**
 * Whether there is anything to lose. Of a new post only what was typed or sent
 * counts, not a kind or a date that was only tried; of one that is being edited, any change.
 */
export const worthKeeping = ({ fields, video, clips, dropped }: Pick<Draft, 'fields' | 'video' | 'clips' | 'dropped'>, start: DraftFields, isNew: boolean): boolean =>
  video !== '' || Boolean(clips?.length || dropped?.length) || (isNew ? fields.title.trim() !== start.title.trim() || fields.body.trim() !== start.body.trim() : !sameFields(fields, start));

/** What the browser kept under a key, the newest first: only what is whole and not too old. */
export function readDrafts(kept: string | null, now: number): Draft[] {
  let list: unknown;
  try {
    list = JSON.parse(kept ?? '[]');
  } catch {
    return [];
  }
  if (!Array.isArray(list)) return [];
  const text = (value: unknown): value is string => typeof value === 'string';
  return (list as Partial<Draft>[])
    .filter(
      (draft): draft is Draft =>
        typeof draft?.at === 'number' &&
        now - draft.at < DRAFT_DAYS * 24 * 60 * 60 * 1000 &&
        [draft.tab, draft.form, draft.version, draft.videoSeen, draft.video].every(text) &&
        Array.isArray(draft.tried) &&
        draft.tried.every(text) &&
        [draft.clips, draft.dropped].every((ids) => ids === undefined || (Array.isArray(ids) && ids.every(text))) &&
        (draft.clipsSeen === undefined || text(draft.clipsSeen)) &&
        DRAFT_FIELDS.every((name) => text(draft.fields?.[name])),
    )
    .sort((a, b) => b.at - a.at);
}

export const withoutDraft = (drafts: Draft[], tab: string): Draft[] => drafts.filter((draft) => draft.tab !== tab);
export const withDraft = (drafts: Draft[], draft: Draft): Draft[] => [draft, ...withoutDraft(drafts, draft.tab)].slice(0, DRAFTS_MAX);

/** What has become of the video that was chosen: '' when there was none, or while it is not known. */
export type DraftVideo = '' | 'arrived' | 'waiting' | 'gone';
const VIDEO_SAID: Record<DraftVideo, string> = {
  '': '',
  arrived: ' Its video has arrived.',
  waiting: ' Its video had not finished sending: you will need to choose it again.',
  gone: ' Its video is not here any more, because one that is not posted is kept for a day: you will need to choose it again.',
};

/** What the offer says. `when` is sentLabel (src/server/time.ts) of the moment; `changed`: somebody else has saved the post since. */
export function draftSaid(draft: Draft, { isNew, when, changed, video }: { isNew: boolean; when: string; changed: boolean; video: DraftVideo }): string {
  const title = draft.fields.title.trim();
  const what = isNew
    ? `You were writing a post and did not post it${title ? `: "${title}"` : ''} (${when}).`
    : `You were changing this post and did not save it (${when}).${changed ? ' Someone else has changed the post since.' : ''}`;
  // Of several it is not said one by one: each says it in the form.
  return what + (draft.clips?.length ? ` It has ${draft.clips.length + 1} videos: those that had arrived come back with it, and it says which are missing.` : VIDEO_SAID[video]);
}
