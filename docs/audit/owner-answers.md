# Owner's answers (2026-12-10) to apply after the polish build

1. Kids ages: unknown. State no age range.
2. Darwin: remove listed honours. Short bio: a very active competitor, winning at some of the biggest tournaments in the world, like IBJJF Worlds, ADCC Trials, Pans, and other local tournaments.
3. Parking / entrance: do not mention.
4. Combine drop-in and free week (one page; /drop-in/ redirects).
5. Google reviews (transcribed exactly from the owner's screenshots, all 5 stars, "a year ago"):

Wilbert Batista:
Training at Mark Ramos Academy has been an amazing experience. The instructors are knowledgeable, supportive, and truly care about helping everyone improve. The atmosphere is welcoming, and the training partners are respectful and encouraging, making every session both challenging and fun.

Whether you’re a beginner or experienced, this is a great place to train. Highly recommend!

Mina Ibrahim:
I wish I can give this gym more than 5 stars, honestly the best experience I’ve had at any MMA gym. Coach Mark is extremely helpful with developing students that are new to the sport while also maintaining development for more experienced athletes. He goes above and beyond with staying after class to share any knowledge and showing up to all his students competitions to help out in any way. Greatest environment combined with very skillful athletes and competitors. YOU CAN’T BEAT IT!

Dayana Jovel:
My son has been going to Marks Ramos Academy since day one and it has been phenomenal. It’s not like any other BJJ or martial arts place that if you pay you get new belts. At marks you have to earn those promotional belts. Teaches the kids discipline and patience. Two important factors you have to have when doing BJJ. The instructors are great and have patience as well with kids of all ages. I would recommend any parent Mark Ramos Academy who is seeking BJJ or martial arts for their children.

Jansel Zamora:
I just want to say this is not your regular bjj gym it’s a family. You may have heard this before thats how it really is at MRA, Mark will treat you like he’s known you forever. The environment is great, really good people in one room at all times. Out of the 2 1/2 years that i’ve been at MRA my experiences have been nothing short of stellar. The higher belts will push you to improve. Your training partners actually care for you, your health, and your progress as a jiujitsu practitioner, but more importantly they become your peers, your friends, your family. They become something you look forward to every day . The best decision Ive ever made.

6. Keep lineage style, video style and the colour switcher.
5b. Reviews: use all four, FULL names, trimmed to strongest sentences without changing words.

## Second set of answers (2026-12-10, about 16:25 UTC)

Owner's words:
- "Yes, there is a loaner gi"
- "There are changings rooms" (showers: not answered; do not mention showers)
- "YEs theres a waiver you will sign before your first class"
- "Open matt is usually run by different people" (so name no coach for the Sunday Open Mat)
- "Mark only teaches night classes" (so the coachFor() rule is right: Katherina kids, Darwin weekday mornings, Mark the evening classes; Mark must not be shown on any morning class)
- "Yes the free week covers both" (when a parent and child book as "Both of us")

Not answered yet: mat fee for drop-in visitors; which nearby towns to name; Judo photo; Google listing link.

Applied by the lead in `src/data/faqs.ts`: loaner gi line in the "What should I wear" answer; "covers both of you" in the free-week answer; two new questions (changing rooms, waiver).
STILL TO APPLY after the integration agent finishes (its files are in flux): `/free-week/` "Both of us" note at `free-week.astro:189` should say the free week covers both; check `coaches.ts`/`coachFor()` never puts Mark on a morning class and the Open Mat shows no coach; first-class page and chat assistant knowledge should mention the loaner gi, changing rooms and waiver; drop-in section: waiver line.

- (about 17:50 UTC) "Mark teaches Saturday": the Saturday 11:30am class now shows Mark (`coachFor()` in `coaches.ts`). Owner also said "push it live".
