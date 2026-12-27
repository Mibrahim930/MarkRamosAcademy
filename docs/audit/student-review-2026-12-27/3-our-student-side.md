# Student side of the student section: what is there, what is weak, what is missing

[Seen] = in the browser at 390x700 or 1156x576. [Read] = from the code or handoff. [Judgement] = mine. Besides the shared test data I used my own throwaway database with 323 videos over a year. Chromium only.

## 1. What works well
- **Study tools.** Half and quarter speed, back 5 seconds and loop all work [Seen]. Neither report found a loop in any product.
- **Also ahead of the portals researched:** private notes and a separate competition section.
- **Speed.** On a simulated 3 Mbps line, home loaded in 0.65 s and a post opened in 0.5 s [Seen].
- **Basics.** Every empty state and a missing post explain themselves. Back from a video returns to the search. An automated accessibility check found one trivial label issue [Seen].

**Against the research**
- **Have:** personal home, next classes, library by position and program, announcements, saved posts, notes, slow motion.
- **Part:** belt (current rank only), competition footage (no athlete, event or link to a move), onboarding, account (no plan or payments), phone install.
- **Lack:** resume and watched marks, video parts, timed notes, belt path, weekly topic, calendar sync, notifications, events sign-up, attendance, family accounts, quizzes, training journal, coach feedback, offline.
- **Matter most for a small academy filming on a phone:** resume, timed notes, "what did we do in class", better search [Judgement].

## 2. Faults and rough edges
1. **Staying signed in is weaker than it looks, and only a coach can fix a lost password.**
   - A sign-in lasts 30 days and renews only when under 15 are left. A student can be signed out after about 15 days away, and always after 30.
   - About 180 days after the password was last typed, renewal stops altogether [Read; renewal rules confirmed with test cookies].
   - The login page then says "ask a coach", with no phone number or link beside it [Seen].
   - Login trouble was the clearest complaint in the app reviews.
   - *Fix:* renew on every visit and allow longer (small). Resetting by email must wait until the site can email customers.
2. **"New" disappears without being watched.** Ana saw "15 new since your last visit", opened one post and came back five hours later: no count, no marks [Seen]. The line cannot be tapped, home lists only some of the 15, and an opened post keeps its "New" mark during that visit.
3. **Search is literal** [Seen].
   - Nothing found for "juji gatame", "rnc", "knee cut" (posted as "Knee slice"), "kimora", "triangel", "armbars", "nogi", "darce".
   - "D’Arce" with a curly apostrophe also fails, and iPhones often type that one.
   - A failed search offers only "Clear search".
4. **The player remembers nothing.** Place, speed and loop are gone on return; only notes stay. No list shows what was watched, saved or noted [Seen].
5. **Videos play as the full uploaded file.** My 60-second, 91 MB test clip played 3.8 seconds in 20 on a 3 Mbps line, and 15 in 20 on 10 Mbps [Seen]. There is no smaller copy [Read]. Real iPhone clips were not measured.
6. **"What did we do on Tuesday?" is only half answered.**
   - A post has a date and optional program, but not which class.
   - Searching "dec 15" finds nothing, and "tuesday" finds only titles containing the word.
   - There is no jump to a month: March was 20 presses of "Older" back [Seen].
7. **The library's first section is called "Move of the day" but also holds class videos,** and cards do not say which is which [Seen]. The name follows the owner's words, so ask him.
8. **The set-up text becomes a dead end.** Tapping it again says "This link no longer works", even while signed in [Seen]. Students will probably reuse that text.
9. **Newer and Older under a video ignore the search.** From an "armbar" search they led to "Kids: technical stand up" and "Seoi nage" [Seen].
10. **Small things.**
    - A paused student is told the password is wrong.
    - The menu says "Student Login" while signed in.
    - The welcome note mentions only the link at the bottom of the page.
    - "Sign out" is one tap, just under Menu, with no question [Seen].
    - Unsaved notes are not kept if the phone closes the page [Read].

## 3. What is missing, best value first
Sizes: small = a day or less of an agent's work.

1. **Pick up where you left off.** Videos resume with their speed and loop, home shows "Continue watching", and watched videos get a tick. "New" then lasts until opened, which fixes fault 2.
   - *Who has it:* Submeta, Grapplers Guide. *Staff:* none.
   - *Size:* medium; one new table, home, library, post page.
   - *Risk:* it records what each student watches. Say so on the privacy page and decide whether staff may see it.
2. **Notes tied to a moment.** A button adds "0:12" to the note; tapping it jumps there.
   - *Who:* Coursera, Udemy and BJJ Fanatics (bookmarks). *Staff:* none.
   - *Size:* small, no new table. *Risk:* none.
3. **Search that knows other names and spellings.**
   - *Who:* one vendor recommends alternate names; none seen doing it.
   - *Staff:* Mark checks a list once, about 15 minutes.
   - *Size:* small; a word list and the search. *Risk:* loose matches.
4. **"This week in class".** Staff pick the class from the timetable when uploading. Home groups videos by day, and the library gets a month list.
   - *Who:* Submeta posts filmed classes; Gymdesk ties skills to classes.
   - *Staff:* about 5 seconds per video, but only filmed classes appear.
   - *Size:* small to medium; one column, upload form, home, library. *Risk:* looks empty if filming stops.
5. **Classes in the phone's calendar,** updating with closed days.
   - *Who:* MyStudio; asked for in reviews of all four apps sampled.
   - *Staff:* none beyond the timetable they already keep.
   - *Size:* small; calendar code exists for bookings. *Risk:* calendars refresh slowly, so not for last-minute cancellations.
6. **Promotion history.** Today a new promotion overwrites the last one [Read].
   - *Who:* Kicksite, Zen Planner, MyStudio. *Staff:* nothing extra.
   - *Size:* small; one table, account page. *Risk:* none. Worth starting early, because overwritten dates are lost.
7. **Home-screen icon, then notifications.** The site's install file opens the public home page, and no guide exists [Read].
   - *Who:* Kicksite (install guide); push is common. *Staff:* none, or one tick per post.
   - *Size:* guide and icon small; notifications medium, one table. *Risk:* on iPhones, notifications need the icon installed first. A weekly email is the alternative once email works.
8. **"Start here" and a short list per belt,** made of existing videos.
   - *Who:* one academy's own site (beginners); Martialytics, MyStudio (belts).
   - *Staff:* one or two hours once, then minutes a month.
   - *Size:* medium; two tables, a staff page, home. *Risk:* ticks read as a promise of promotion. He was offered a first-month course before and did not pick it.
9. **Focus of the week,** linked to library videos.
   - *Who:* ActiveJoin, BJJ-US. *Staff:* 1 minute a week. *Size:* small.
   - *Risk:* looks abandoned if skipped. It may suit the academy better than a daily move; ask Mark.
10. **Matches by athlete, event, year and result.** Today a name is found only if it is in the title.
    - *Who:* OutlierDB, FloGrappling (partly). *Staff:* about 20 seconds per match.
    - *Size:* small to medium; new columns, library. *Risk:* children's names on footage.
11. **One sign-in for a parent, a record per child.** Today one email means one account and one belt, so two siblings need two emails [Read].
    - *Who:* Kicksite, MyStudio, BJJ-US and others. *Staff:* set-up only.
    - *Size:* medium to large; accounts, sign-in, notes, saves, belts. *Risk:* children's data. First ask Mark how many families this affects.
12. **Seminars and tournaments with "I'm going".**
    - *Who:* Kicksite, BJJ-US. *Staff:* about 2 minutes per event.
    - *Size:* medium; two tables. *Risk:* showing who is going exposes children; show it to staff only.
13. **Named parts in a video** ("grip", "finish").
    - *Who:* Submeta, BJJ Fanatics. *Staff:* 1 to 2 minutes per video, too much for every one.
    - *Size:* medium. Only for a chosen few, perhaps the belt lists.
14. **Attendance and class count.**
    - *Who:* common in martial arts products. *Staff:* a coach confirms every class, every day, the highest cost here.
    - *Size:* large. *Risk:* wrong counts cause arguments about promotion. Mark's decision.

**If he wants only three:** the fault 1 fix first, then items 1 and 2 together, then item 3. None needs weekly staff time.

## 4. What I would not build
- **Feed, comments, member chat, leaderboards, points:** moderation, children, too few people.
- **Booking and waitlists:** students can walk in to these classes [Read].
- **Belt-locked videos:** more staff sorting, less use.
- **Quizzes, flashcards, flowcharts, AI chat, a full training journal:** upkeep, or already covered by notes.
- **Offline downloads:** class footage would leave the site.
- **Payments, shop, round timer, glossary:** already left out on purpose.
- **Competition videos on Home:** his decision. The cost is that nothing tells students a new match was posted.
- **Open-ended questions to coaches under videos:** reply time has no limit. Revisit if Mark wants it.

## 5. What I could not check
- Safari or any real iPhone or Android, VoiceOver, and Add to Home Screen.
- Real class footage: its size, sound at slow speed, and whether iPhone files play on Windows or Android.
- The preview site itself; everything ran locally.
- How many students are children or share an email, and how often staff will really post. These decide items 4, 9 and 11.
- Staff minutes and build sizes are estimates.

No code was changed and nothing committed beyond the requested local merge. My servers, my database and my test note are removed. (Its screenshots were in the session's scratch folder and are gone.)
