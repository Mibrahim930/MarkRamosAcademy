# The staff area: visual system

How the pages under `/admin/` look and what to build them from. The look is `src/styles/admin.css`, loaded only by
`src/layouts/Admin.astro`. `src/pages/admin/login.astro` is the reference page. If this file and the code disagree, the code wins.

**The idea.** The site's header and black band on top, then the student area's calm: a light grey page, white surfaces,
hairlines, pill buttons, one red. Anton capitals for the page's and a section's title only; all else is Barlow in sentence case.

**What wins.** `admin.css` is in Tailwind's `components` layer: utilities beat it (`class="card mt-6 p-4"` does what it
says), and a page's own `<style>` beats both. So a page's own copy of a class listed here hides the shared one: delete the copy.

## Page skeleton
```astro
<Admin title="Closed days" section="closed" heading="Closed days" intro="Close the academy for a holiday.">
  <a slot="band" class="btn btn-outline" href="...">...</a>   <!-- optional: right end of the band -->
  {done && <Notice kind="success" title="Saved">{done}</Notice>}
  <section class="admin-section" aria-labelledby="x">
    <div class="admin-head"><h2 id="x">Coming up</h2><a class="admin-link link" href="...">See all</a></div>
    ...
  </section>
</Admin>
```
- `heading` is the page's one `h1`, in the band. Take the page's own `<h1>` and the sentence under it out; they become `heading`
  and `intro`. An intro with a link in it: `<Fragment slot="intro">...</Fragment>` instead of the prop. Notices go under the band.
- The layout gives the width (`.wrap`, 72rem), the side padding and the space above and below. Add none of your own.
- `narrow`: band and content in one 30rem column in the middle. Only for a page that is one small form.

## Vocabulary
| For | Use |
|---|---|
| Section | `admin-section` (space above), `admin-head` (title, and a link or button at the right end) |
| Form beside its list, from 64rem | `admin-cols` with two children, the form (24rem) first |
| Separate cards, two across from 64rem | `admin-cards` |
| Titles | plain `h1`, `h2` (Anton), `h3` (Barlow 600). An `h2` that is a long sentence or a name: `admin-card-title` |
| Date, facts, counts | `meta` (14px, grey, even-width figures) |
| White surface | `card`, with `admin-pad` for its padding (16px, 20px from 40rem) |
| Quiet block inside a surface | `admin-inset` (grey, bring your own padding) |
| List of many alike (there are no tables) | `<ul class="rows"><li class="card admin-pad">`: one surface, hairlines between |
| Numbers on top | `<dl class="admin-stats"><div class="card"><dt>Today</dt><dd class="admin-figure">3</dd></div></dl>` |
| Nothing there | `<p class="card empty">One plain sentence.</p>` |
| Happened, wrong, news | `<Notice kind="success / error / info" title="...">`. On your own element: `notice notice-error`, with ONE element inside |
| Status in a word | `badge`; add `is-done` (black), `is-alert` (red), `is-off` (dashed grey) |
| Fold | `<summary class="disclose flex items-center font-semibold">` |
| Views of one list | `<ul class="admin-chips"><li><a class="chip" aria-current="true">`; on a button `aria-pressed` |

**Buttons**, from loud to quiet. 44px high, pills, sentence case.
| | Class |
|---|---|
| The one job of a form or a card | `btn btn-primary` (red) |
| The next step | `btn btn-outline` |
| Tools that repeat in every row, Cancel | `btn btn-outline btn-quiet` (black while what it opens is open) |
| The press that deletes, removes or cancels for good | `btn btn-outline btn-danger` (never filled) |
| The main button at the end of a form | add `btn-main` (48px). In a row with others: `<div class="form-end">` |
- There is no smaller button: 44px is the floor. For less weight use `btn-quiet`, for a tight row less `px`.
- Busy: `aria-busy="true"` or `disabled`; the look is built in.

**Forms.** `<form class="card admin-pad admin-form">`: 20px between fields, no `mt-4` on each. A field is
`<div class="field"><label><input|select|textarea></div>`; height, corners, arrow, file button and focus are done.
Under a field: `<p class="help">`, or `<p class="field-problem" role="alert">` with `aria-invalid="true"` on the field. A tick box:
`<label class="admin-check"><input type="checkbox"><span>...</span></label>`. Large answers: `choice`, 8px apart.
A form that stands alone is at most 40rem wide (`max-w-2xl`).

**Links.** In a sentence `link`. On a line of its own `admin-link link` (44px high).

**Space.** 4 label to field, 8 buttons in a row, 12 between cards, 16 between a notice and what follows, 20 between fields,
`admin-section` between sections.

## Do not
- Edit `admin.css`, `Admin.astro` or `src/components/admin/` from a page's job. Missing something: a rule in the page's `<style>`.
- Change a form's action, a field's name, an id, a `data-*`, an `aria-*` or a class a page's script looks for.
- `border-l-4` bars, 2px black borders, `bg-surface` boxes on the grey page, square corners, or neighbours joined with `-1px`
  or `-2px` margins (use `rows`, or leave 8px between them).
- Capitals outside the titles; red for anything but the primary button, the current section, errors and deleting.
- A card's shadow inside a card, `overflow: hidden` on a card that holds a sticky bar, animation, video, the belt intro.
- Another sticky bar at the top: the header stays there. `scroll-padding` (`--header-h`) keeps anchors and focus clear of it.

## Header
From 64rem the nine sections stand in a row, which stays in view as the page scrolls; "View site" and "Sign out" are beside the
logo. Narrower, one Menu button opens them all as a panel (Escape closes it). A tenth section: check the row at 1024px.
