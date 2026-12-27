# Fixes on the staff side: builder's progress

Lab: database `mra_fix_staff` on 127.0.0.1:5546, port 4770; scripts, seed and films in the session's scratch folder
`fix-staff/` (`up.sh`, `down.sh`, `seed.mjs`, `lib.cjs` and one script per fix), pictures in `fix-staff-shots/`.

- [x] Brothers and sisters: `parent+sam@gmail.com` works, and the page says so (`test/siblings.test.ts`, `siblings.cjs`)
- [x] 3 Deleting puts a post away for 7 days
- [x] 1 Two coaches on one post
- [x] 2 Uploads belong to the browser that sent them
- [x] 6 What was typed is kept when the tab closes
- [x] 7 A second move on a day; two pinned announcements
- [x] 5 Search and kind in the staff list; "Edit this post"
- [x] 4 Promotions: one student, belt day, history, taking one back

## How it holds together
- **Deleting** (`studentPosts.ts`): `student_posts.deleted_at`. The rule "it stands" is `standsSql`; `visibleSql` (what students may
  see) has it in it. `test/deletedPosts.test.ts` reads every statement on posts in `src/server` and fails on one that asks neither,
  unless it is on the list there with its reason. Deleting for good first makes the post one that cannot be restored, then the file
  goes, then the record: `pruneDeletedPosts`, by the posts page and by the scheduler.
- **Versions**: `student_posts.version` is the id of the save that wrote the post last (`mayOverwrite`). A form sends the version it
  was filled in from, an id for this try, and the ids of its tries that had no answer. "Save mine anyway" (`over`) and "Post it
  anyway" (`same_day`) carry exactly what the coach was shown.
- **Uploads**: `student_videos.browser_id`, from the cookie `mra_staff_browser` (`staffBrowser.ts`).
- **What was typed**: `src/lib/postDraft.ts`, in `localStorage` under `mra-draft:new` and `mra-draft:<post>`, by tab, for 7 days or
  until the staff sign-in page is opened (which signing out leads to).
- **Promotions**: `student_promotions`; the newest row is the rank on the student's row (`promotions.ts` changes both at once, with
  the student locked first). Edit puts the newest right and gives it a new id, Promote adds one, taking back removes the newest.
  Where the two disagree the student's row counts (`ranksInStep.ts`).

## Not proven
- Safari and any real phone: the drafts when iOS throws the page away, the date fields, the bar at the foot of belt day.
- A real bucket: everything ran against a folder.

## Before any rollback, press Delete now on anything that must not reappear
The version before this one does not know `student_posts.deleted_at`. Started on this database it shows students every post that
was deleted in the last 7 days again, with its video (confirmed by the tester with `1bdea90`). So before going back: open
`/admin/student-posts/`, "Recently deleted", and press "Delete now" on everything that must not be seen again (a video a parent asked
to have taken down, above all). What was put away and is not deleted for good will be up again until this version runs. A belt that is
set while the older version runs is put into the history at the next start of this one.

# The tester's findings of 2026-12-27 (scripts in `test5/`, copies for this build in `fix-staff-2/`)
- [x] 1, 3, 5. A student is locked, looked at and saved in one transaction (`editStudent`); only what the coach changed is written; where
  both changed the same thing the coach is shown it and chooses. A corrected promotion gets a new id, so an older Undo misses it.
- [x] 6. Rank and history that disagree: `ranksInStep.ts` (every start, and before a rank changes); the edit form says so and Save settles it
- [x] 7. Ranks that go back or repeat are asked about once (`correctionFor`); dates stay in order past one that has none
- [x] 2. Enter on the promote form, the edit form and the post form (`EnterButton.astro` stands first in each)
- [x] 4. An older tab with the same text: every try to save has an id of its own (`save_id`), and a form may save over an own try only if its answer never came (`tried`)
- [x] 8. The words about a video that is being played when its post is deleted
- [x] 9. Sentences that were wrong (what has become of an upload, a post past its days, belts in a sentence, which move students see)
- [x] 10. Belt day names everybody a date is too early for
- [x] 11. What was typed goes at staff sign-out and sign-in
- [x] 12. Edit, Delete and Restore go back to the search or page they were pressed in
