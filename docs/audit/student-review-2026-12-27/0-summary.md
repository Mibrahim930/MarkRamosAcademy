# The student section: what is missing (review of 2026-12-27)

He asked: "Check on the full student section and see what is missing, have Opus agents look into
similar products for inspiration first then examine our current product." Four Opus agents: two on
similar products (files 1 and 2), then two on our own section against their findings (files 3 and
4). No code was changed. This file is the lead's merge; the four reports are beside it, unedited.

How far it goes: the research rests on makers' own pages, help articles, app-store listings and
reviews, with no access to any product from inside. Our own section was used locally in Chromium
with test data, at 390x700 and 1156x576; nothing in Safari or on a real phone, and Railway itself
(databases, bucket, backups) could not be reached. Build sizes and staff minutes are estimates.

## Where we are ahead
Slow motion, back 5 seconds and loop a part (no product checked advertises a loop); private notes;
a separate competition section; speed (home in 0.65 s on a simulated 3 Mbps line); posting a
60-second move from a phone in six taps with only a title typed; uploads that recover.

## A. Faults in what exists (fix before adding)
1. Staying signed in: a student can be signed out after about 15 days away (30-day sign-in, renewed
   only when under 15 are left; stops about 180 days after the password was last typed), and only a
   coach can fix a lost password. Login trouble was the top complaint in the app reviews read.
2. "New" disappears without being watched ("15 new", then none five hours later after one post).
3. Search is literal: nothing for "rnc", "kimora", "triangel", "knee cut" (posted as "Knee slice"),
   "darce", or "D'Arce" with the curly apostrophe an iPhone types.
4. The player remembers nothing: place, speed and loop are gone on return.
5. Videos play as the full uploaded file: a 60-second 91 MB test clip played 3.8 s in 20 on 3 Mbps.
6. Two coaches on one post: the later save silently erases the first's text; an upload is shared but
   labelled "Your video" and another coach can discard it.
7. Delete is final: two presses remove the post, its video and students' notes under it; no undo.
8. A promotion keeps the old date and overwrites the last one; a belt day for 20 is about 200 taps.
9. Two siblings cannot both have accounts on one parent's email.
10. Smaller: "password" is accepted as a password; a paused student is told the password is wrong;
    the set-up text is a dead end when tapped again; Newer/Older under a video ignore the search;
    staff sign-in forgets where you were going; old posts are hard to find in the staff list; the
    library's first section is called "Move of the day" but also holds class videos.

## B. Before real students use it
1. Database backups, with one restore tried (none exist).
2. Confirm the live site and the preview use separate databases (not checked by anyone; if shared,
   the preview's TEST posts would show live).
3. Decide the order: the real domain first, or students first. Moving the domain later signs every
   student out, and a set-up text with an up.railway.app address looks like a scam.
4. `STUDENT_AREA_OPEN` never `true` on the live site.
5. The staff password: who holds it, and what happens when a coach leaves (it also opens trial
   bookings with children's names and phone numbers).
6. Already known and open: filming children, the privacy wording (it omits competition videos and
   opponents), a second video bucket in the East, a real iPhone clip tried on Windows and Android.
Soon after: a video address already handed out plays for 6 hours with no sign-in; no export of one
student's data though the privacy page promises it; paused accounts kept for ever; an uptime alert;
`npm audit` shows 2 high advisories (not checked whether they reach the running site).

## C. Worth adding, best value first
No weekly staff time:
1. Pick up where you left off: resume with speed and loop, "Continue watching", a watched tick, and
   "New" that lasts until opened (fixes A2 and A4). Medium. Records what each student watches: say
   so on the privacy page.
2. Notes tied to a moment ("0:12" in a note, tap to jump there). Small.
3. Search that knows other names and spellings. Small; Mark checks a word list once.
4. Classes in the phone's calendar. Small.
5. Promotion history and a one-tap "Promote" (fixes A8). Small to medium.
6. "Not here in 30 days" filter for staff. Small.
7. "Played by 14 students" on each post, counts not names. Small to medium (needs item 1's record).
8. Home-screen icon and install guide. Small. Notifications after it: medium.
Needs email working first (the domain verified with the mail service):
9. Set-up links emailed to everyone who needs one, and students resetting their own password
   (fixes the worst of A1). Small to medium.
10. A weekly "new this week" email. Small to medium.
A little staff time each week:
11. "This week in class": staff pick the class when uploading (about 5 s per video). Small to medium.
12. Focus of the week (1 minute a week). Small.
13. Matches by athlete, event, year and result (about 20 s per match). Small to medium.
14. A name for each coach: "posted by", a warning when a post changed under you, deleted posts kept
    a week (fixes A6 and A7). Medium.
15. "Start here" for new students and a short list per belt, made of existing videos (one or two
    hours once). Medium. He was offered a first-month course before and did not pick it.
Larger, and Mark's decisions:
16. One parent sign-in, several children, a belt each (fixes A9). Medium to large; decide before
    kids' classes are added.
17. Seminars and tournaments with "I'm going" (shown to staff only). Medium.
18. Named parts in a video (1 to 2 minutes per video; for a chosen few). Medium.
19. Attendance and class counts (a coach confirms every class, for good). Large.

## D. Not building, and why
An open feed, comments, member chat, leaderboards and points (moderation, children, too few
people); booking and waitlists (students walk in); belt-locked videos; quizzes, flashcards,
flowcharts, AI chat, a full training journal; offline downloads (class footage would leave the
site); payments and a shop; showing staff who watched what by name.
