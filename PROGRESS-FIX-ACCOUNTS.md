# Signing in and accounts: progress

Builder's log for the lead. Branch: this worktree's. Lab: database `mra_fix_accounts` on 5546, the site on 4760; scripts in
`/tmp/claude-0/s/015569492912/scratchpad/fix-accounts/`, pictures in `.../fix-accounts-shots/`.

- [x] 1. Staying signed in: 90 days from the last visit, a new cookie once a day at most, no end from the last typed password
- [x] 2. The academy's phone number on the sign-in page
- [x] 3. A paused student is told so, after the right password only
- [x] 4. The commonest passwords, one's own name and email, and the academy's name are refused
- [x] 5. A set-up link that is tapped again
- [x] 6. The menu while signed in; the welcome note
- [x] 7. Sign out: looked at, nothing changed
- [x] 8. Staff sign-in returns to the page that was asked for
- [x] 9. Limits: staff password over all connections; opinion on the database
- [x] Browser lab at 390x700 and 1156x576, without scripts too; every way a session ends

## How it holds together now
- **A session** (`src/server/students.ts`): the cookie runs 90 days and is made anew when a page is opened and it is more than a day old
  (`sessionNeedsRenewal`). Its age is read from its end, so nothing is stored. A cookie of the old rule (30 days) is renewed at the next
  visit. A page fetched ahead (`x-fetch-ahead`), a video, a picture, a form and a public page never renew.
- **What ends it**, each seen in the browser: Sign out (this browser only), a pause, Remove, a changed password (the other devices), a
  set-up link that is USED, another `SESSION_SECRET`, another session key, 90 days away. Making a link, or correcting an email, does not
  end a session and never did: both only end an unused link.
- **A set-up link's hash now stays** when the link is used, when the password changes and on pause or resume; only its end
  (`setup_expires_at`) is taken away, and a link works only while that lies ahead. So a used link can be told from an unknown one, with
  no new column. Correcting the email still takes the hash away. Links used before this change have no hash left: they read as unknown.
- **The menu** goes by the cookie alone on public pages (`looksSignedIn`, no query, no new header on the page). A student who was paused
  still reads "Students" there until the cookie runs out; the link then leads to the sign-in page. If public pages are ever kept by a
  shared cache, this word must come from somewhere else.
- **Staff**: `?next=` on `/admin/login/`, read by `adminReturnPath`; the check is the students' own, now `safeReturnPath` in `auth.ts`.

## Not done, not proven
- Counters of wrong guesses stay in memory (item 9): not worth a table for one academy, see the report.
- Chromium only: nothing in Safari or on a real phone. An iPhone does not put the cursor in a field as a page opens; the pages were looked at
  that way too, with the cursor taken away by script.
