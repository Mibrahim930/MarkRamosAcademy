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
- **Versions**: `student_posts.version` is the id of the form that saved last (`mayOverwrite`). A form sends the version it was
  filled in from and its own id, so its own second try is not taken for somebody else's change. "Save mine anyway" (`over`) and "Post
  it anyway" (`same_day`) carry exactly what the coach was shown.
- **Uploads**: `student_videos.browser_id`, from the cookie `mra_staff_browser` (`staffBrowser.ts`).
- **What was typed**: `src/lib/postDraft.ts`, in `localStorage` under `mra-draft:new` and `mra-draft:<post>`, by form id, for 7 days.
- **Promotions**: `student_promotions`; the newest row is the rank on the student's row (`promotions.ts` changes both at once). Edit
  puts the newest right, Promote adds one, taking back removes the newest.

## Not proven
- Safari and any real phone: the drafts when iOS throws the page away, the date fields, the bar at the foot of belt day.
- A real bucket: everything ran against a folder.
- Going back to the version before this one: it does not know `deleted_at` and would show deleted posts again until they are gone.
