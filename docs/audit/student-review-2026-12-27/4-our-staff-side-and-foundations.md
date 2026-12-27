**Staff side and foundations of the student section.** No code changed, nothing committed. My test students, posts and servers are removed.
Each point is marked [seen] (I did it in Chromium at phone or laptop size), [code] (read), or [mine] (my judgement or estimate).

## 1. What staff do well today

| Job | On-site taps, phone [seen] |
|---|---|
| Add a student, link ready | 6, plus Share or Copy and the coach's own Messages |
| Forgotten password | 3 |
| Pause a leaver | 3; signed out at once |
| Post a 60-second move | 6; only a title is typed (22 s in my run, mostly a 58 MB upload) |
| Announcement pinned for a week | 7 |
| Fix a typo | 3 |
| Replace a video | 6 |
| Schedule five moves | about 40; each goes up on its day |

- Pasting 25 names shows a check screen. It caught a missing email, a duplicate and an existing account.
- Uploads recover well. After a dropped connection, one tap finished the post. A video that arrived but was never posted is offered again for a day.
- "Never signed in" is covered by the filters "Needs a link" and "Waiting".

## 2. Faults and rough edges

1. **Two coaches editing one post: the later save silently erases the first one's text.** Coach A's notes were gone, with no warning. [seen]
2. **Uploads are shared but labelled "Your video".** Coach B saw A's upload and discarded it while A was still typing. A then got "The video is not on the site any more". [seen]
3. **Two siblings cannot both have accounts on one parent's email.** The second is refused, singly and in a paste. [seen] The page suggests one account per family, but an account holds one belt. Kids are 4 of the 13 weekly classes in the built-in timetable.
4. **Delete is final.** Two presses remove the post, its video file and students' notes under it. There is no undo and no record of who did it. [code]
5. **A student may choose "password" as a password.** The only rule is 8 characters. [seen]
6. **Promotion keeps the old date.** I added a stripe and "Last promoted" stayed at March. One promotion takes about 10 taps, so a belt day for 20 takes about 200. [seen]
7. **Old posts are hard to find.** A 2024 match said "Posted" but was not on the first page of the staff list. That list has no search, and viewing a post as staff offers no Edit. [seen]
8. **Staff sign-in forgets where you were going.** It always lands on Trials, and on a phone the Student posts tab is off-screen. [seen]
9. **Closing the tab mid-upload loses the video and the text**, though the browser warns first. After the video has arrived, only the text is lost. [seen]
10. **Two misleading states.** A second move on the same day is accepted without a word. Two announcements can both say "At the top until…" while students see only the newest at the top. [seen]

## 3. What is missing for staff

**Have:** revoke access, last visit per student, categories.
**Have part:** bulk add but not bulk invite; tags are position and program only; "program" is a label, not an audience, so everyone sees everything.
**Lack:** the rest, below in order of value against work. Times are estimates. [mine]

1. **Email set-up links to everyone who needs one, and let students reset their own password.**
   - Today each link is sent by hand: about 30 s each, so about 50 minutes for 100 students. Links die after 7 days.
   - Martialytics has bulk invite. Small to medium.
   - Needs the domain verified for email. Resend's free plan allows 100 emails a day (its docs).
2. **"Not here in 30 days" filter.**
   - The date is already stored; today you read every row (54,000 px of scrolling at 300 students [seen]).
   - Martialytics shows last login. Small, no weekly cost.
3. **A name for each coach.**
   - Shows "posted by" and "changed by", warns when a post changed under you, and keeps deleted posts for a week. Answers faults 1, 2 and 4.
   - Neither report mentions it. Medium; touches sign-in and posts.
4. **"Promote" button.**
   - One tap adds a stripe dated today, or tick several students on belt day. History can follow.
   - Kicksite and MyStudio keep promotion history. Small; medium with history.
5. **"Played by 14 students" on each post.**
   - Today nobody can tell whether videos are watched; nothing is recorded. [code]
   - Submeta shows coaches completion. Small to medium, no weekly cost. Show counts, not names. The privacy page needs a sentence.
6. **Weekly "new this week" email.**
   - Gymdesk, MyStudio and Glofox send push. Small to medium once email works, no staff time.
   - Over 100 students exceeds Resend's free daily limit. Needs an unsubscribe link. Push is more work, and on iPhones needs the site added to the home screen.
7. **One parent sign-in, several children, a belt each.**
   - Kicksite, MyStudio, BJJ-US and Kombat Evolve have it. Large; changes accounts, notes and saves.
   - Decide before adding the kids classes: converting later is harder.
8. **Going / not going on an event.**
   - Kicksite has it. Medium. About 2 minutes per event; saves counting texts.
9. **Named parts of a video.**
   - Submeta and YouTube have it. Medium. About a minute per video, which is the research's limit.
   - Try it on ten moves first and keep it optional.
10. **Assign a video to a student.**
    - Submeta has it. Small to medium, about a minute each. Little use until item 6 exists.
11. **Attendance, then promotion-ready lists.**
    - Common in martial arts products. Large. 13 classes at about a minute each is about 15 minutes every week, for good. Mark's decision.

## 4. Foundations

**Must, before going live**

1. **Database backups, with one restore tried.**
   - Losing the database loses accounts, belts, notes, titles, dates and stills, plus bookings and the timetable.
   - Video files survive in the bucket, but only under random names. [code]
   - Either Railway's paid plan or a nightly export built into the site (medium).
2. **Confirm that live and preview use separate databases.** *Not in the go-live steps.*
   - The handoff says both use one Postgres server and that nobody has checked where the live tables are.
   - If shared, preview's TEST posts would appear live with videos in the wrong bucket, and one site's clean-up would act on the other's records.
3. **Choose the order: domain or students first.** *Not listed.*
   - The sign-in cookie belongs to the address, so moving the domain later signs every student out.
   - A set-up text pointing at an `up.railway.app` address also looks like a scam. I would move the domain first. [mine]
4. **`STUDENT_AREA_OPEN` must never be `true` on the live site.** The built-in guard works only once `ALLOW_INDEXING` is on, and that is switched on last. [code]
5. **The staff password.**
   - It also opens trial bookings, including children's names and phone numbers.
   - It can only be changed in Railway, and that signs every coach out. Decide who holds it and what happens when a coach leaves. *The leaver plan is not listed.*
6. **Already listed and still open:** filming children, the privacy wording (it omits competition videos and opponents), a second bucket in the East, and one real iPhone clip tried on Windows and Android.

**Soon after**

1. **Video privacy.**
   - A paused student loses the pages at once. A video address already handed out still played with no sign-in, and works for 6 hours for anyone it is forwarded to. [seen]
   - Reasonable for technique clips. Shorten it if children are filmed.
2. **One student's data.** Remove deletes the account, saves and notes, but there is no export button, though the privacy page promises to show people their data. Small.
3. **Leavers.** Paused accounts are kept for ever. Set a period.
4. **Passwords.** Refuse the commonest ones. Limits on wrong guesses are sound, but the counts reset when the server restarts. Staff sign-in is limited per connection only. [code]
5. **An uptime alert** on `/api/health/?strict=1`. The README suggests it; the launch list does not have it.
6. **Dependencies.** `npm audit` now shows 2 high advisories (the handoff says five moderate). I did not check whether they affect the running site.

**Personal data held:** name, email, belt and promotion date, sign-in and last-visit times, saves, private notes. For a child, the child's name with a parent's email. I found no student names in the site's own log messages. [code]

**At 300 students and 1,000 videos** (tested in a separate database):
- Every page answered in under 60 ms.
- The student list is one unpaged page: about 800 KB, roughly 25 to 33 KB compressed. It works, but it is long.
- The post list becomes 40 pages with no search.
- Storage cost is **unknown** from the repo. One-minute clips alone would be roughly 60 GB, and full class videos many times that. Railway publishes its rate at docs.railway.com/storage-buckets/billing.

## 5. What I would not build

- **Payments, member chat, an open feed, leaderboards:** they need upkeep or moderation, and minors are involved.
- **Promotion-ready lists without attendance:** they would be guesses.
- **Public sign-up:** he chose that staff add each student.
- **More required fields on the post form:** six taps is its strength.
- **Showing staff who watched what by name:** counts answer the question.

## 6. What I could not check

- Railway itself: live databases, bucket, backups, real logs.
- A real iPhone: the Share sheet, choosing from Photos, uploading with the screen locked, video format.
- Upload speed on the gym's Wi-Fi, and uploads to a real bucket (I used a local folder).
- Email delivery. Whether the privacy wording meets the law on children's data needs someone qualified.
