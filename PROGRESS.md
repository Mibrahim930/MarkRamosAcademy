# Student pages, next round: progress

Builder's log for the lead. Branch: this worktree's. Lab: a local Postgres on 5545, the site on 4620, and a proxy on 4621 that
adds 35 ms to every request and can answer slowly or wrongly. "Before" is `claude/modest-carson-nybwh6`, built once and kept, on 4622/4623.

## Job 1: an answer slower than the limit was asked for twice. DONE
- The request that is on its way is kept and its answer used when it comes (`pages.ts`). Given up is only what falls silent for
  `LIMIT_MS`, now 8 s: before the first word of the answer, between its head and its end, or while its styles come.
- Why 8 s. Longest honest silence measured: 2.2 s before the answer and 2.6 s for a stylesheet (slow-2g: 2 s there and back,
  50 kbit/s); the server gives a page up itself after 5 s. 5 + 2.2 is under 8, and 8 is under the 10 s after which the bar shows
  the open page's tab again.
- An empty answer (204, 205) ends the wait at once and is not asked for again.

| Answer to a tapped tab | Before: page there / asked | After |
|---|---|---|
| after 1 s | 1.2 s / once | 1.2 s / once |
| after 3.8 s | 4.0 s / once | 4.1 s / once |
| after 5.2 s | 9.4 s / twice | 5.4 s / once |
| after 7.5 s | 11.7 s / twice | 7.7 s / once |
| starts at once, second half 5 s later | 4.2 s / twice | 5.3 s / once |
| after 12 s (the server never takes this long) | 16.2 s / twice | 20.2 s / twice |
| never (dead), well again for the next request | 4.2 s / twice | 8.2 s / twice |
| empty 204 | lens back after 10.2 s / twice | at once / once |

The price: a connection that died is noticed after 8 s instead of 4.
