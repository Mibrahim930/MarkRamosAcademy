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
- [ ] 4 Promotions: one student, belt day, history, taking one back
