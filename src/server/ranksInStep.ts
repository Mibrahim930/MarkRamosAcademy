// A student's rank stands in two places: on their own row (students) and as the
// newest of their promotions (student_promotions). Everything here writes both
// at once. A version of the site from before there was a history writes the row
// alone, for a moment in every deploy and for as long as it runs after going
// back to it. So where the two differ, the row is the later word, and these two
// statements bring the promotions in step with it: with every start of the site
// (db.ts, whose schema is text, hence text here) and whenever a student's rank is
// about to change (promotions.ts). `which` narrows them to some students `s`.
const newest = `(select p.belt, p.stripes from student_promotions p where p.student_id = s.id order by p.id desc limit 1)`;

/** A rank that is not the newest of the promotions becomes it. */
export const addMissingRanks = (which = 'true'): string => `
insert into student_promotions (student_id, belt, stripes, promoted_on)
select s.id, s.belt, s.stripes, s.promoted_on from students s
where s.belt is not null and ${which}
  and not exists (select 1 from ${newest} n where n.belt = s.belt and n.stripes = s.stripes)`;

/** And one that is, but with another date, gets the date of the row. */
export const putDatesRight = (which = 'true'): string => `
update student_promotions q set promoted_on = s.promoted_on from students s
where q.student_id = s.id and ${which}
  and q.id = (select max(p.id) from student_promotions p where p.student_id = s.id)
  and q.belt = s.belt and q.stripes = s.stripes and q.promoted_on is distinct from s.promoted_on`;
